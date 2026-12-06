/* AI 오피스 — 데이터 연동 · UI
   1순위: 같은 사이트의 office/status.json (팀 10 전원 · 보고 도착 때마다 갱신)
   2순위: Apps Script 웹앱(구버전 6명분) — 있으면 최신 보고만 덮어쓴다
   둘 다 없으면 데모. */
(function () {
  'use strict';

  const ENDPOINT = 'https://script.google.com/macros/s/AKfycbzUz27fE2oYcAy9bdznpx9RwoJfqe2zt19cbwx4-V-8pribZeuiH7Y8omuXwaQdDoyKxQ/exec';
  const STATUS_JSON = 'status.json';
  const AUTO_MS = 60000;
  const FRESH_MIN = 45;   // status.json 이 이보다 오래되면 '지연' 표시

  /* 팀 10명 — 카드 순서 */
  const ORDER = ['linda', 'waffi', 'keyring', 'vooy', 'hark', 'cue', 'gemini', 'grok', 'gpt', 'manus'];
  const DEF = {
    linda: { name: '린다', role: '과장 · 총괄', mission: '업무 분해 · 지시 · 검수 · 취합' },
    waffi: { name: '와피', role: '쇼츠 제작 · 납품', mission: '영상 실물 제작 · 08:50 정기 납품' },
    keyring: { name: '키링', role: '카피 · 제목', mission: '감성 카피 · 제목 · 태그' },
    vooy: { name: '브이', role: '시장조사 · 영상 제작', mission: '시장조사 · 1차 팩트체크 · 9:16 쇼츠 MP4' },
    hark: { name: '하크', role: '코딩 · 검수', mission: '웹게임·도구 코딩 · 교차 검수' },
    cue: { name: '큐', role: '리서치 · 대본', mission: '키워드 리서치 · 대본 (영상 한도 소진 ~12/30)' },
    gemini: { name: '제미나이', role: '리서치 · 팩트체크', mission: '1차 원문 리서치 · 팩트체크 · 대본 초안' },
    grok: { name: '그록', role: '실시간 리서치 · 초안', mission: '실시간 이슈 리서치 · 유입 초안' },
    gpt: { name: 'GPT', role: '초안 · 카피 비교', mission: '초안·카피 비교 · 보완 문구' },
    manus: { name: '마누스', role: '유입 분석 · 자동화', mission: '해외·국내 유입 키워드 분석 · 자동화' }
  };
  const COLOR = {
    linda: '#2f9e6f', waffi: '#d9a63a', keyring: '#e0568a', vooy: '#7a63e8', hark: '#3d7fd0',
    cue: '#e0902f', gemini: '#6b6cf0', grok: '#3f4a5a', gpt: '#10a37f', manus: '#b4622a'
  };
  /* 카드 색띠·아바타 배경만 그라데이션 (글자색은 COLOR) */
  const GRAD = {
    gemini: 'linear-gradient(135deg,#4f8dfd 0%,#8a5cf6 100%)',
    grok: 'linear-gradient(135deg,#3f4a5a 0%,#11151c 100%)',
    gpt: 'linear-gradient(135deg,#19c37d 0%,#0b7a5b 100%)',
    manus: 'linear-gradient(135deg,#d98b4a 0%,#8a3f14 100%)'
  };
  const STATE_LABEL = { active: '가동 중', working: '작업 중', idle: '휴식', error: '오류', limit: '한도 소진', missing: '무보고' };
  /* 좁은 카드(390px 3열)에서는 두 글자로 */
  const STATE_SHORT = { active: '가동', working: '작업', idle: '휴식', error: '오류', none: '없음', limit: '한도', missing: '무보고' };
  const STATE_CLASS = { active: 's-active', working: 's-working', idle: 's-idle', error: 's-error', limit: 's-error', missing: 's-error' };

  const $ = (id) => document.getElementById(id);
  const el = {};

  let scene = null;
  let lastData = null;
  let loading = false;
  let timer = null;

  /* ---------- 시간 도우미 ---------- */
  function kstClock(d) {
    const t = d || new Date();
    const p = (n) => String(n).padStart(2, '0');
    const k = new Date(t.getTime() + (t.getTimezoneOffset() * 60000) + 9 * 3600000);
    return p(k.getHours()) + ':' + p(k.getMinutes());
  }
  function agoText(min) {
    if (min == null || isNaN(min)) return '기록 없음';
    if (min < 1) return '방금';
    if (min < 60) return Math.round(min) + '분 전';
    const h = min / 60;
    if (h < 24) return (h < 10 ? h.toFixed(1) : Math.round(h)) + '시간 전';
    return Math.round(h / 24) + '일 전';
  }
  function shortTitle(t, n) {
    if (!t) return '';
    let s = String(t).replace(/\s+/g, ' ').trim();
    s = s.replace(/^(?:\[[^\]]{1,14}\]\s*)+/, '');   // 앞의 [태그] 제거
    s = s.replace(/^\d{4}-\d{2}-\d{2}\s+/, '');      // 앞의 날짜 제거 (카드에 '몇 분 전'이 있음)
    s = s.replace(/^\d{1,2}:\d{2}\s+/, '');           // 앞의 시각도 제거
    const dt = s.match(/^\d{2}-\d{2}\s+\d{2}:\d{2}\s*/);
    if (dt) {
      const rest = s.slice(dt[0].length).trim();
      s = rest || dt[0].trim();
    }
    if (!s) return String(t).trim();
    if (/^[\d\s\-:./()~]+$/.test(s)) return '보고 도착 (' + s + ')';
    const lim = n || 30;
    if (s.length > lim) {
      let cut = s.slice(0, lim);
      const sp = cut.lastIndexOf(' ');
      if (sp >= lim * 0.6) cut = cut.slice(0, sp);
      s = cut.replace(/[\s,·\-—:]+$/, '') + '…';
    }
    return s;
  }

  /* ---------- 상태 계산 ---------- */
  function calcState(agoMin) {
    if (agoMin == null || isNaN(agoMin)) return 'idle';
    if (agoMin <= 30) return 'active';
    if (agoMin <= 120) return 'working';
    return 'idle';
  }

  function normalize(raw, meta) {
    const now = Date.now();
    const info = meta || {};
    const base = raw && raw.agents ? raw : { agents: [] };
    const errOn = !!(base.error && base.error.active);

    const agents = ORDER.map((id) => {
      const a = (base.agents || []).find((x) => x.id === id) || {};
      const def = DEF[id];
      let lastTs = typeof a.lastTs === 'number' ? a.lastTs : (a.lastKst ? parseKst(a.lastKst) : null);
      if (lastTs && lastTs > now + 6 * 3600000) lastTs = null;   // 미래 시각 방어
      const ago = lastTs ? Math.max(0, (now - lastTs) / 60000) : null;
      const title = a.title || null;
      let state = ago == null ? (a.source && a.source !== 'none' ? (a.state || 'idle') : 'none') : calcState(ago);
      // 서버가 잡은 한도 소진·무보고는 시간 계산보다 우선한다(조용히 '휴식'으로 덮지 않는다)
      if (a.state === 'limit' || a.state === 'missing') state = a.state;
      if (errOn && id === 'hark') state = 'error';
      const resting = ago != null && ago >= 60 && state !== 'error' && state !== 'none';
      return {
        id: id,
        name: a.name || def.name,
        role: def.role,
        color: COLOR[id],
        grad: GRAD[id] || null,
        state: state,
        resting: resting,
        agoMin: ago,
        lastTs: lastTs,
        lastKst: a.lastKst || (lastTs ? fmtKst(lastTs) : null),
        title: title,
        short: title ? shortTitle(title, 30) : (a.short || ''),
        source: a.source || 'none',
        mission: def.mission,
        note: a.note || '',
        failover: a.failover || null
      };
    });

    return {
      agents: agents,
      directive: base.directive || { active: false },
      error: base.error || { active: false },
      counts: {
        active: agents.filter((a) => a.state === 'active').length,
        reports24h: (base.counts && base.counts.reports24h) || 0
      },
      team: ORDER.length,
      kst: base.kst || kstClock(),
      generatedTs: base.generatedTs || now,
      demo: !!base.demo,
      failover: base.failover || null,
      jsonAge: info.jsonAge == null ? null : info.jsonAge,
      live: !!info.live
    };
  }

  function parseKst(s) {
    // "11-30 10:42" 형태 → 올해 기준 타임스탬프
    const m = String(s).match(/(\d{1,2})-(\d{1,2})\s+(\d{1,2}):(\d{2})/);
    if (!m) return null;
    const y = new Date().getFullYear();
    const d = new Date(y, +m[1] - 1, +m[2], +m[3], +m[4]);
    if (d.getTime() - Date.now() > 86400000 * 2) d.setFullYear(y - 1);
    return d.getTime();
  }
  function fmtKst(ts) {
    const d = new Date(ts);
    const k = new Date(d.getTime() + (d.getTimezoneOffset() * 60000) + 9 * 3600000);
    const p = (n) => String(n).padStart(2, '0');
    return p(k.getMonth() + 1) + '-' + p(k.getDate()) + ' ' + p(k.getHours()) + ':' + p(k.getMinutes());
  }

  /* ---------- 불러오기 ---------- */
  function jsonp(url, timeout) {
    return new Promise((resolve, reject) => {
      const cb = 'officeCB_' + Math.random().toString(36).slice(2);
      const s = document.createElement('script');
      let done = false;
      const timer = setTimeout(() => {
        if (done) return;
        done = true;
        window[cb] = function () {};
        if (s.parentNode) s.parentNode.removeChild(s);
        reject(new Error('timeout'));
      }, timeout || 15000);
      window[cb] = (data) => {
        if (done) return;
        done = true; clearTimeout(timer);
        try { delete window[cb]; } catch (e) { window[cb] = function () {}; }
        if (s.parentNode) s.parentNode.removeChild(s);
        resolve(data);
      };
      s.onerror = () => {
        if (done) return;
        done = true; clearTimeout(timer);
        window[cb] = function () {};
        if (s.parentNode) s.parentNode.removeChild(s);
        reject(new Error('network'));
      };
      s.src = url + (url.indexOf('?') >= 0 ? '&' : '?') + 'callback=' + cb + '&_=' + Date.now();
      document.head.appendChild(s);
    });
  }

  async function fetchStatus() {
    try {
      const r = await fetch(STATUS_JSON + '?t=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) return null;
      const d = await r.json();
      return d && d.agents && d.agents.length ? d : null;
    } catch (e) { return null; }
  }

  /* 두 소스를 팀원별로 합친다: 각자 더 최신 보고를 가진 쪽을 쓴다 */
  function merge(statusJson, liveJson) {
    const byId = {};
    (statusJson && statusJson.agents ? statusJson.agents : []).forEach((a) => {
      if (a && a.id) byId[a.id] = Object.assign({}, a);
    });
    (liveJson && liveJson.agents ? liveJson.agents : []).forEach((a) => {
      if (!a || !a.id) return;
      const cur = byId[a.id];
      if (!cur || (a.lastTs || 0) > (cur.lastTs || 0)) {
        byId[a.id] = Object.assign({}, cur || {}, a, {
          note: (cur && cur.note) || a.note,
          mission: (cur && cur.mission) || a.mission
        });
      }
    });
    const base = statusJson ? Object.assign({}, statusJson) : (liveJson ? Object.assign({}, liveJson) : null);
    if (!base) return null;
    base.agents = ORDER.map((id) => byId[id]).filter(Boolean);
    const pickDir = (x, y) => {
      const ax = x && typeof x.agoMin === 'number' ? x.agoMin : 99999;
      const ay = y && typeof y.agoMin === 'number' ? y.agoMin : 99999;
      return ax <= ay ? x : y;
    };
    if (liveJson) {
      const liveTs = Number(liveJson.generatedTs) || 0;
      const baseTs = statusJson ? (Number(statusJson.generatedTs) || 0) : 0;
      const liveNewer = liveTs >= baseTs;
      base.directive = pickDir(statusJson && statusJson.directive, liveJson.directive);
      /* 오류는 '지금 활성'만 뜻한다. 더 최신 소스가 활성 오류를 보지 못하면 옛 오류를 계속 붙이지 않는다. */
      const lx = (liveJson.error && typeof liveJson.error === 'object') ? liveJson.error : { active: false };
      const sx = (statusJson && statusJson.error) ? statusJson.error : { active: false };
      if (lx.active && !isDirectiveTitle(lx.title)) base.error = lx;
      else if (sx.active && typeof sx.agoMin === 'number' && sx.agoMin <= 120) base.error = sx;
      else if (sx.title && typeof sx.agoMin === 'number' && sx.agoMin <= 360) {
        base.error = Object.assign({}, sx, { active: false });   // 6시간 안의 지난 오류만 회색으로
      } else base.error = { active: false };
      if (!statusJson || liveNewer) {
        /* 보고 수는 status.json(정확 집계)이 60분 안이면 그 값을 쓰고, 오래됐을 때만 웹앱 집계로 대체한다. */
        const statusFresh = !!statusJson && (Date.now() - baseTs) <= 60 * 60000;
        if (liveJson.counts && !statusFresh) base.counts = liveJson.counts;
        if (liveJson.kst && !statusFresh) base.kst = liveJson.kst;
        if (liveJson.generatedTs && !statusFresh) base.generatedTs = liveJson.generatedTs;
        if (liveJson.team) base.team = liveJson.team;
      }
    }
    return base;
  }

  /* [팀지시] 제목에 [팀오류] 가 인용된 메일을 오류로 오인하지 않는다. */
  function isDirectiveTitle(t) {
    return /^\[\s*팀지시/.test(String(t || '').trim());
  }

  function demoData() {
    const now = Date.now();
    const mk = (id, min, title, state) => ({
      id: id, name: null, title: title,
      lastTs: now - min * 60000,
      lastKst: fmtKst(now - min * 60000),
      state: state || null, source: 'demo'
    });
    return {
      demo: true,
      kst: kstClock(),
      generatedTs: now,
      counts: { reports24h: 0 },
      directive: { active: false },
      error: { active: false },
      agents: [
        mk('linda', 44, '[팀지시] 데모 — 연결되면 실제 통합 팀지시로 바뀝니다', 'working'),
        mk('waffi', 101, '08:50 정기 납품 · 영상 루틴', 'working'),
        mk('keyring', 96, '[키링보고] 데모 카피 2안', 'working'),
        mk('vooy', 300, '[브이보고] 데모 조사 노트', 'idle'),
        mk('hark', 18, '[하크보고] 데모 검수 통과', 'active'),
        mk('cue', 240, '[큐보고] 데모 대본', 'idle'),
        mk('gemini', 90, '[제미나이보고] 데모 팩트체크', 'working'),
        mk('grok', 7, '[그록보고] 데모 실시간 리서치', 'active'),
        mk('gpt', 180, '[GPT보고] 데모 초안', 'idle'),
        mk('manus', 120, '[마누스보고] 데모 유입 분석', 'idle')
      ]
    };
  }

  async function load() {
    if (loading) return;
    loading = true;
    setBusy(true);

    const jobs = [fetchStatus()];
    if (ENDPOINT && ENDPOINT.indexOf('script.google.com') > 0) {
      jobs.push(jsonp(ENDPOINT, 26000).catch(() => null));
    } else {
      jobs.push(Promise.resolve(null));
    }
    const [statusJson, liveJson] = await Promise.all(jobs);

    let data = merge(statusJson, liveJson);
    const meta = { live: !!liveJson };
    if (statusJson && statusJson.generatedTs) {
      meta.jsonAge = Math.max(0, (Date.now() - statusJson.generatedTs) / 60000);
    }
    if (!data || !data.agents.length) {
      data = demoData();
      data.demo = true;
      data.failReason = 'no_data';
    }
    const norm = normalize(data, meta);
    norm.demo = !!data.demo;
    lastData = norm;
    apply(norm);
    loading = false;
    setBusy(false);
  }

  function setBusy(b) {
    const ico = $('refIco');
    if (!ico) return;
    ico.classList.toggle('spin', !!b);
  }

  /* ---------- 화면 반영 ---------- */
  function apply(d) {
    if (!d) return;
    $('nActive').textContent = d.counts.active;
    if ($('nTotal')) $('nTotal').textContent = d.team;
    $('nReports').textContent = d.counts.reports24h;
    if ($('foChip')) {
      const fo = d.failover;
      const on = !!(fo && fo.active);
      $('foChip').hidden = !on;
      if (on && $('nFailover')) $('nFailover').textContent = fo.count;
    }
    $('updated').textContent = '갱신 ' + d.kst;

    const mode = $('mode');
    if (d.demo) {
      mode.textContent = '연결 안 됨 · 데모';
      mode.className = 'badge demo';
    } else if (d.live) {
      mode.textContent = '실시간';
      mode.className = 'badge live';
    } else if (d.jsonAge != null && d.jsonAge <= FRESH_MIN) {
      mode.textContent = '실시간 (' + Math.round(d.jsonAge) + '분 전)';
      mode.className = 'badge live';
    } else if (d.jsonAge != null && d.jsonAge <= 360) {
      mode.textContent = '파일 갱신 ' + Math.round(d.jsonAge / 60) + '시간 전';
      mode.className = 'badge demo';
    } else {
      mode.textContent = d.jsonAge == null ? '보고 파일만' : '오래된 파일 (' + Math.round(d.jsonAge / 60) + '시간 전)';
      mode.className = 'badge demo';
    }
    $('liveDot').style.background = d.error.active ? '#d9534f' : '#2f9e6f';

    const eb = $('errbar');
    if (d.error && d.error.title) {
      eb.hidden = false;
      eb.classList.toggle('old', !d.error.active);
      $('errtext').textContent = '[팀오류] ' + shortTitle(d.error.title, 46) +
        (d.error.kst ? ' · ' + d.error.kst : '') +
        (d.error.active ? '' : ' (지난 오류)');
    } else eb.hidden = true;

    $('capR').textContent = d.demo ? '데모 · 60초 자동 갱신' : '팀 ' + d.team + '명 · 60초 자동';
    renderCards(d);
    renderLog(d);
    if (scene) scene.setData(toScene(d));
    if (el.openId) {
      const a = d.agents.find((x) => x.id === el.openId);
      if (a) fillSheet(a, d);
    }
  }

  function toScene(d) {
    const dirOn = !!(d.directive && d.directive.active);
    const agents = d.agents.map((a) => {
      const linda = a.id === 'linda';
      const st = a.state === 'none' ? 'idle' : a.state;
      return {
        id: a.id,
        name: a.name,
        state: a.resting && st !== 'error' ? 'idle' : st,
        title: a.title,
        short: linda ? (dirOn ? '지휘 중 · 팀지시 확인' : '지시 준비 중')
          : a.state === 'active' ? (a.short || '작업 중')
            : a.state === 'working' ? (a.short || '집중 중')
              : null,
        lastTs: a.lastTs,
        bubble: linda ? (dirOn ? '지휘 중 · 팀지시 확인' : '검수 중')
          : a.state === 'none' ? null
            : a.state === 'idle' ? null
              : a.state === 'error' ? '팀오류 접수 · 조치 중'
                : (a.short || (a.state === 'active' ? '작업 중' : '집중 중'))
      };
    });
    return {
      agents: agents,
      counts: d.counts,
      clock: d.kst ? d.kst.slice(-5) : kstClock(),
      directive: d.directive,
      error: d.error
    };
  }

  function renderCards(d) {
    const box = $('cards');
    box.innerHTML = '';
    d.agents.forEach((a) => {
      const resting = a.resting && a.state === 'working';
      const label = a.state === 'none' ? STATE_SHORT.none : (resting ? STATE_SHORT.idle : STATE_SHORT[a.state]);
      const cls = a.state === 'none' ? STATE_CLASS.idle : (resting ? STATE_CLASS.idle : STATE_CLASS[a.state]);
      const b = document.createElement('button');
      b.className = 'card' + (el.openId === a.id ? ' sel' : '') + (String(a.name).length >= 4 ? ' tight' : '');
      b.type = 'button';
      b.setAttribute('aria-label', a.name + ' 상세 보기');
      b.innerHTML =
        '<span class="bar" style="background:' + (a.grad || a.color) + '"></span>' +
        '<span class="who"><span class="av" style="background:' + (a.grad || a.color) + '"></span>' +
        '<span class="nm">' + esc(a.name) + '</span>' +
        '<span class="st ' + cls + '">' + label + '</span></span>' +
        '<span class="tit">' + esc(a.state === 'none' ? '아직 보고 없음'
          : (a.state === 'idle' ? (a.agoMin != null ? shortTitle(a.title, 34) || ('마지막 보고 ' + agoText(a.agoMin)) : '보고 없음')
            : (a.short || '보고 대기'))) + '</span>' +
        '<span class="ago">' + (a.agoMin != null ? agoText(a.agoMin) : '기록 없음') + (resting ? ' · 자리 비움' : '')
        + (a.failover && a.failover.active ? ' · ⇄ 대타 ' + esc(a.failover.to) : '') + '</span>';
      b.addEventListener('click', () => openSheet(a.id));
      box.appendChild(b);
    });
  }

  function renderLog(d) {
    const ul = $('log');
    const items = [];
    d.agents.forEach((a) => {
      if (a.title && a.lastTs && a.source !== 'routine') items.push({ ts: a.lastTs, name: a.name, color: a.color, title: a.title });
    });
    if (d.directive && d.directive.title && d.directive.kst) {
      const ts = parseKst(d.directive.kst);
      const linda = d.agents.find((x) => x.id === 'linda');
      const dup = linda && linda.lastTs && Math.abs(linda.lastTs - (ts || 0)) < 60000;
      if (!dup) items.push({ ts: ts || 0, name: '과장', color: COLOR.linda, title: d.directive.title });
    }
    items.sort((x, y) => (y.ts || 0) - (x.ts || 0));
    ul.innerHTML = '';
    if (!items.length) {
      ul.innerHTML = '<li class="empty">아직 표시할 보고가 없습니다.</li>';
      return;
    }
    const now = new Date();
    const todayKey = now.getFullYear() + '-' + now.getMonth() + '-' + now.getDate();
    items.slice(0, 8).forEach((it) => {
      let t = '--:--';
      if (it.ts) {
        const dt = new Date(it.ts);
        const key = dt.getFullYear() + '-' + dt.getMonth() + '-' + dt.getDate();
        const hm = fmtKst(it.ts).slice(-5);
        t = key === todayKey ? hm : fmtKst(it.ts).slice(0, 5) + ' ' + hm;
      }
      const li = document.createElement('li');
      li.innerHTML =
        '<span class="t">' + t + '</span>' +
        '<span class="nm" style="color:' + it.color + '">' + esc(it.name) + '</span>' +
        '<span class="tt">' + esc(shortTitle(it.title, 54)) + '</span>';
      ul.appendChild(li);
    });
  }

  /* ---------- 상세 시트 ---------- */
  function openSheet(id) {
    el.openId = id;
    const d = lastData;
    if (!d) return;
    const a = d.agents.find((x) => x.id === id);
    if (!a) return;
    fillSheet(a, d);
    $('sheet').hidden = false;
    if (scene) { scene.selected = id; scene.chars.forEach((c) => c.selected = (c.id === id)); }
    renderCards(d);
  }
  function closeSheet() {
    el.openId = null;
    $('sheet').hidden = true;
    if (scene) { scene.selected = null; scene.chars.forEach((c) => c.selected = false); }
    if (lastData) renderCards(lastData);
  }
  function fillSheet(a, d) {
    $('sheetAv').style.background = a.grad || a.color;
    $('sheetName').textContent = a.name;
    $('sheetRole').textContent = a.role;
    const stTxt = a.state === 'none' ? '보고 없음'
      : (a.resting && a.state === 'working' ? '휴식 (60분 이상 무보고)' : STATE_LABEL[a.state]);
    $('sheetState').innerHTML = '<b style="color:' + a.color + '">' + esc(stTxt) + '</b>';
    $('sheetTitle').textContent = a.title || (a.source === 'routine' ? '08:50 정기 루틴 (지메일 밖)' : '최근 보고 없음');
    $('sheetTime').textContent = (a.lastKst || '–') + (a.agoMin != null ? '  (' + agoText(a.agoMin) + ')' : '');
    $('sheetMission').textContent = a.mission;
    const notes = {
      gmail: '지메일 제목·시각만 읽습니다. 본문·주소는 표시하지 않습니다.',
      directive: '[팀지시] 갱신 시각을 기준으로 한 상태입니다.',
      routine: '클론 대화는 지메일에 없어 08:50 정기 루틴 시각으로 상태를 계산합니다.',
      tasks: '구글 할 일(Tasks) 보고 제목·시각만 봅니다. 본문은 표시하지 않습니다.',
      none: '최근 24시간 해당 보고가 없습니다.',
      demo: '데모 데이터입니다. 연결되면 실제 보고로 바뀝니다.'
    };
    $('sheetNote').textContent = a.note || notes[a.source] || notes.gmail;
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  /* ---------- 시작 ---------- */
  function boot() {
    el.openId = null;
    const cv = document.getElementById('scene');
    if (cv && window.OfficeScene) {
      try {
        scene = new window.OfficeScene(cv);
        window.__scene = scene;
        scene.onSelect = function (id) {
          if (id) openSheet(id); else closeSheet();
        };
      } catch (e) { scene = null; }
    }
    $('refresh').addEventListener('click', () => load(true));
    $('sheetX').addEventListener('click', closeSheet);
    $('sheetBd').addEventListener('click', closeSheet);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });
    $('updated').title = '불러온 시각';
    load(true);
    timer = setInterval(() => {
      if (!document.hidden) load(false);
    }, AUTO_MS);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) load(false);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
