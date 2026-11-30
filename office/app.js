/* AI 오피스 — 데이터 연동 · UI */
(function () {
  'use strict';

  /* Apps Script 웹앱 주소 (배포 후 채워짐) */
  const ENDPOINT = 'https://script.google.com/macros/s/AKfycbzUz27fE2oYcAy9bdznpx9RwoJfqe2zt19cbwx4-V-8pribZeuiH7Y8omuXwaQdDoyKxQ/exec';
  const AUTO_MS = 60000;

  const ORDER = ['linda', 'vooy', 'cue', 'keyring', 'hark', 'waffi', 'gemini'];
  const ROLE = {
    linda: '과장 · 총괄',
    vooy: '시장조사 · 기획',
    cue: '영상 · 업로드',
    keyring: '카피 · 제목',
    hark: '코딩 · 검수',
    waffi: '쇼츠 제작 · 납품',
    gemini: '리서치 · 팩트체크 · 대본 초안'
  };
  const MISSION = {
    linda: '업무 분해 · 지시 · 검수 · 취합',
    vooy: '시장조사 · 1차 팩트체크 · 수익화 구조',
    cue: '영상 제작 · 업로드 · 설명란',
    keyring: '감성 카피 · 제목 · 태그',
    hark: '웹게임·도구 코딩 · 교차 검수',
    waffi: '영상 실물 제작 · 08:50 정기 납품',
    gemini: '1차 원문 리서치 · 팩트체크 · 대본 초안 (Tasks 보고)'
  };
  const COLOR = {
    linda: '#2f9e6f', vooy: '#7a63e8', cue: '#e0902f',
    keyring: '#e0568a', hark: '#3d7fd0', waffi: '#d9a63a',
    gemini: '#6b6cf0'
  };
  /* 카드·아바타 배경만 그라데이션 (글자색은 COLOR 사용) */
  const GRAD = {
    gemini: 'linear-gradient(135deg,#4f8dfd 0%,#8a5cf6 100%)'
  };
  /* 제미나이는 구글 할 일(Tasks)에 보고 → 상태 API가 아직 gemini를 주지 않을 때 최근 보고로 채움 */
  const SEED = {
    gemini: {
      source: 'tasks',
      lastKst: '11-30 21:17',
      title: '[제미나이보고] 사진용량 줄이기 훅 2안 · 창문단열 쇼츠 대본 초안',
      short: '훅 2안 · 창문단열 쇼츠 대본'
    }
  };
  const STATE_LABEL = { active: '가동 중', working: '작업 중', idle: '휴식', error: '오류' };
  const STATE_CLASS = { active: 's-active', working: 's-working', idle: 's-idle', error: 's-error' };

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
    const m = s.match(/^\[[^\]]{1,10}\]\s*/);
    const tag = m ? m[0].trim() : '';
    if (m) s = s.slice(m[0].length);
    if (tag) s = s ? s : tag;
    if (s.length > (n || 30)) s = s.slice(0, (n || 30) - 1) + '…';
    return s;
  }

  /* ---------- 상태 계산 ---------- */
  function calcState(agoMin) {
    if (agoMin == null || isNaN(agoMin)) return 'idle';
    if (agoMin <= 30) return 'active';
    if (agoMin <= 120) return 'working';
    return 'idle';
  }

  function normalize(raw) {
    const now = Date.now();
    const base = raw && raw.agents ? raw : null;
    if (!base) return null;
    const errOn = !!(raw.error && raw.error.active);
    const agents = ORDER.map((id) => {
      const a = (base.agents || []).find((x) => x.id === id) || {};
      const seed = SEED[id];
      let lastTs = typeof a.lastTs === 'number' ? a.lastTs : (a.lastKst ? parseKst(a.lastKst) : null);
      let title = a.title || null;
      let short = a.short || shortTitle(a.title, 26);
      let source = a.source || 'gmail';
      if (!lastTs && seed) {
        lastTs = parseKst(seed.lastKst);
        title = seed.title;
        short = seed.short;
        source = seed.source;
      }
      let ago = lastTs ? (now - lastTs) / 60000 : null;
      if (ago != null) ago = Math.max(0, ago);
      let state = a.state || calcState(ago);
      if (id !== 'linda' && id !== 'waffi') state = calcState(ago);
      if (state === 'active' && ago != null && ago > 30) state = 'working';
      // 60분 넘게 보고가 없으면 라운지에서 쉬는 표시(작업 중이어도)
      const resting = ago != null && ago >= 60 && state !== 'error';
      if (errOn && id === 'hark') state = 'error';
      return {
        id: id,
        name: a.name || ({ linda: '린다', vooy: '브이', cue: '큐', keyring: '키링', hark: '하크', waffi: '와피', gemini: '제미나이' })[id],
        role: a.role || ROLE[id],
        color: COLOR[id],
        grad: GRAD[id] || null,
        state: state,
        resting: resting,
        agoMin: ago,
        lastTs: lastTs,
        lastKst: a.lastKst || (lastTs ? fmtKst(lastTs) : null),
        title: title,
        short: short,
        source: source,
        mission: a.mission || MISSION[id],
        note: a.note || ''
      };
    });
    const counts = {
      active: agents.filter((a) => a.state === 'active').length,
      reports24h: (raw.counts && raw.counts.reports24h) || 0
    };
    return {
      agents: agents,
      directive: raw.directive || { active: false },
      error: raw.error || { active: false },
      counts: counts,
      kst: raw.kst || kstClock(),
      generatedTs: raw.generatedTs || now,
      demo: !!raw.demo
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
      counts: { reports24h: 9 },
      directive: { active: true, title: '[팀지시] 2026-11-30 통합 업무지시 — 전원 현실 수익화 집중 가동', kst: fmtKst(now - 70 * 60000), agoMin: 70 },
      error: { active: false },
      agents: [
        mk('linda', 44, '[팀지시] 2026-11-30 통합 업무지시 — 전원 현실 수익화 집중 가동', 'active'),
        mk('vooy', 7, '[브이보고] 11-30 블루오션 3건 · 팩트체크 2건', 'active'),
        mk('cue', 24, '[큐보고] 08:51 지시문 수령 · 업로드 채널 점검', 'active'),
        mk('keyring', 96, '[키링보고] 네일샵 릴스 대본 5편', 'working'),
        mk('hark', 18, '[하크보고] check.sh 결함 2건 수정 · 28/28 테스트', 'active'),
        mk('waffi', 101, '08:50 정기 납품 · 국내용 쇼츠 루틴', 'working'),
        mk('gemini', 5, SEED.gemini.title, 'active')
      ]
    };
  }

  async function load(force) {
    if (loading) return;
    loading = true;
    setBusy(true);
    let data = null;
    for (let attempt = 0; attempt < 2 && !data; attempt++) {
      try {
        if (ENDPOINT && ENDPOINT.indexOf('script.google.com') > 0) {
          data = await jsonp(ENDPOINT, 16000);
        }
      } catch (e) {
        data = null;
        if (attempt === 0) await new Promise((r) => setTimeout(r, 1200));
      }
    }
    if (!data || !data.agents || !data.agents.length) {
      data = demoData();
      data.demo = true;
      data.failReason = ENDPOINT && ENDPOINT.indexOf('script.google.com') > 0 ? 'live_fail' : 'no_endpoint';
    }
    const norm = normalize(data);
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
    if ($('nTotal')) $('nTotal').textContent = d.agents.length;
    $('nReports').textContent = d.counts.reports24h;
    $('updated').textContent = '갱신 ' + d.kst;
    const mode = $('mode');
    if (d.demo) {
      mode.textContent = '데모 데이터';
      mode.className = 'badge demo';
    } else {
      mode.textContent = '실시간';
      mode.className = 'badge live';
    }
    $('liveDot').style.background = d.error.active ? '#d9534f' : '#2f9e6f';

    const eb = $('errbar');
    if (d.error && d.error.active) {
      eb.hidden = false;
      $('errtext').textContent = '[팀오류] ' + shortTitle(d.error.title, 48) + (d.error.kst ? ' · ' + d.error.kst : '');
    } else eb.hidden = true;

    $('capR').textContent = d.demo ? '데모 · 60초 자동 갱신' : '지메일 실시간 · 60초 자동';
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
      return {
        id: a.id,
        name: a.name,
        state: a.resting && a.state !== 'error' ? 'idle' : a.state,
        title: a.title,
        short: linda ? (dirOn ? '지휘 중 · 팀지시 확인' : '지시 준비 중')
          : a.state === 'active' ? (a.short || shortTitle(a.title, 24) || '작업 중')
            : a.state === 'working' ? (a.short ? shortTitle(a.title, 22) : '집중 중')
              : null,
        lastTs: a.lastTs,
        bubble: linda ? (a.state === 'idle' ? '대기 중 · 지시 없음' : (dirOn ? '지휘 중 · 팀지시 확인' : '검수 중'))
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
      const label = resting ? '휴식' : STATE_LABEL[a.state];
      const cls = resting ? STATE_CLASS.idle : STATE_CLASS[a.state];
      const b = document.createElement('button');
      b.className = 'card' + (el.openId === a.id ? ' sel' : '') + (String(a.name).length >= 4 ? ' tight' : '');
      b.type = 'button';
      b.setAttribute('aria-label', a.name + ' 상세 보기');
      b.innerHTML =
        '<span class="bar" style="background:' + (a.grad || a.color) + '"></span>' +
        '<span class="who"><span class="av" style="background:' + (a.grad || a.color) + '"></span>' +
        '<span class="nm">' + esc(a.name) + '</span>' +
        '<span class="st ' + cls + '">' + label + '</span></span>' +
        '<span class="tit">' + esc(a.state === 'idle' ? (a.agoMin != null ? '마지막 보고 ' + agoText(a.agoMin) : '보고 없음') : (a.short || '보고 대기')) + '</span>' +
        '<span class="ago">' + (a.agoMin != null ? agoText(a.agoMin) : '기록 없음') + (resting ? ' · 자리 비움' : '') + '</span>';
      b.addEventListener('click', () => openSheet(a.id));
      box.appendChild(b);
    });
  }

  function renderLog(d) {
    const ul = $('log');
    const items = [];
    d.agents.forEach((a) => {
      if (a.title && a.lastTs) items.push({ ts: a.lastTs, name: a.name, color: a.color, title: a.title, state: a.state });
    });
    if (d.directive && d.directive.title && d.directive.kst) {
      const ts = parseKst(d.directive.kst);
      const linda = d.agents.find((x) => x.id === 'linda');
      const dup = linda && linda.lastTs && Math.abs(linda.lastTs - (ts || 0)) < 60000;
      if (!dup) items.push({ ts: ts || 0, name: '과장', color: COLOR.linda, title: d.directive.title, state: d.directive.active ? 'active' : 'working' });
    }
    if (d.error && d.error.active && d.error.title) {
      const ts = parseKst(d.error.kst || '');
      items.push({ ts: ts || 0, name: '팀오류', color: '#d9534f', title: d.error.title, state: 'error' });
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
    const stTxt = (a.resting && a.state === 'working' ? '휴식 (60분 이상 무보고)' : STATE_LABEL[a.state]);
    $('sheetState').innerHTML = '<b style="color:' + a.color + '">' + esc(stTxt) + '</b>';
    $('sheetTitle').textContent = a.title || (a.source === 'routine' ? '08:50 정기 루틴 (지메일 밖)' : '최근 24시간 보고 없음');
    $('sheetTime').textContent = (a.lastKst || '–') + (a.agoMin != null ? '  (' + agoText(a.agoMin) + ')' : '');
    $('sheetMission').textContent = a.mission;
    const notes = {
      gmail: '지메일 제목·시각만 읽습니다. 본문·주소는 표시하지 않습니다.',
      directive: '[팀지시] 갱신 시각을 기준으로 한 상태입니다.',
      routine: '클론 대화는 지메일에 없어 08:50 정기 루틴 시각으로 상태를 계산합니다.',
      tasks: '구글 할 일(Tasks) 보고 제목·시각만 봅니다. 본문은 표시하지 않습니다.',
      none: '최근 24시간 해당 보고 메일이 없습니다.',
      demo: '데모 데이터입니다. 연결되면 실제 보고로 바뀝니다.'
    };
    $('sheetNote').textContent = notes[a.source] || notes.gmail;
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
