/* AI 오피스 — 2D 캔버스 장면 (마비노기풍 SD 오피스)
   세계 좌표 760 x 860. 바닥 y=300부터. y가 클수록 앞(가까움). */
(function (global) {
  'use strict';

  const W = 760, H = 860, FLOOR = 300;

  /* ---------- 작은 유틸 ---------- */
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const TAU = Math.PI * 2;
  function rng(seed) {
    let s = seed >>> 0;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }
  function rr(ctx, x, y, w, h, r) {
    const rad = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }
  function box(ctx, x, y, w, h, r, fill, stroke, lw) {
    rr(ctx, x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2; ctx.stroke(); }
  }
  function ell(ctx, x, y, rx, ry, fill) {
    ctx.beginPath(); ctx.ellipse(x, y, Math.max(rx, .1), Math.max(ry, .1), 0, 0, TAU);
    ctx.fillStyle = fill; ctx.fill();
  }
  function shadow(ctx, x, y, rx, ry, a) {
    ctx.save(); ctx.globalAlpha = a == null ? .20 : a;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rx);
    g.addColorStop(0, 'rgba(74,48,22,.85)'); g.addColorStop(1, 'rgba(74,48,22,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  const KFONT = '"Pretendard","Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif';
  const EFONT = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';

  /* ---------- 정적 배경 ---------- */
  function paintBackground(ctx) {
    // 벽
    let g = ctx.createLinearGradient(0, 0, 0, FLOOR);
    g.addColorStop(0, '#f8ecd2'); g.addColorStop(.55, '#f4e2c1'); g.addColorStop(1, '#ecd4ac');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, FLOOR);

    // 벽지 세로 줄무늬
    ctx.save(); ctx.globalAlpha = .18;
    for (let x = 0; x < W; x += 38) {
      ctx.fillStyle = '#e6c899'; ctx.fillRect(x, 0, 12, FLOOR);
    }
    ctx.restore();

    // 상단 몰딩
    ctx.fillStyle = '#e9cfa3'; ctx.fillRect(0, 0, W, 16);
    ctx.fillStyle = '#d9b781'; ctx.fillRect(0, 16, W, 5);

    // 걸레받이
    ctx.fillStyle = '#e2c295'; ctx.fillRect(0, FLOOR - 16, W, 16);
    ctx.fillStyle = '#cfae80'; ctx.fillRect(0, FLOOR - 4, W, 4);

    // 바닥 (나무 마루)
    g = ctx.createLinearGradient(0, FLOOR, 0, H);
    g.addColorStop(0, '#c98a52'); g.addColorStop(.35, '#cf9159'); g.addColorStop(1, '#b97b45');
    ctx.fillStyle = g; ctx.fillRect(0, FLOOR, W, H - FLOOR);

    const rand = rng(20261130);
    let y = FLOOR + 10;
    let idx = 0;
    while (y < H) {
      const bandH = 26 + (idx % 3) * 6;
      ctx.save();
      ctx.fillStyle = idx % 2 ? 'rgba(255,255,255,.05)' : 'rgba(90,50,20,.05)';
      ctx.fillRect(0, y, W, bandH);
      ctx.restore();
      // 판자 이음선
      ctx.strokeStyle = 'rgba(96,56,24,.30)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      // 세로 이음
      let sx = -rand() * 120;
      while (sx < W) {
        const len = 120 + rand() * 110;
        ctx.strokeStyle = 'rgba(96,56,24,.22)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(sx, y); ctx.lineTo(sx, y + bandH); ctx.stroke();
        sx += len;
      }
      // 나뭇결
      ctx.save(); ctx.globalAlpha = .10; ctx.strokeStyle = '#6b3d1c';
      for (let k = 0; k < 3; k++) {
        const gy = y + 6 + rand() * (bandH - 12);
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.bezierCurveTo(W * .3, gy + 3, W * .6, gy - 3, W, gy + 1);
        ctx.stroke();
      }
      ctx.restore();
      y += bandH; idx++;
    }

    // 바닥 원근 그늘
    g = ctx.createLinearGradient(0, FLOOR, 0, FLOOR + 70);
    g.addColorStop(0, 'rgba(90,55,22,.20)'); g.addColorStop(1, 'rgba(90,55,22,0)');
    ctx.fillStyle = g; ctx.fillRect(0, FLOOR, W, 70);

    // 창문
    drawWindow(ctx);
    // 벽 책장(자료 책장)
    drawWallShelf(ctx);
    // 벽 전광판 틀 (내용은 매 프레임)
    drawBoardFrame(ctx);
    // 벽시계
    drawClockFace(ctx);
    // 벽 액자
    drawFramed(ctx, 262, 196, 58, 44, '#bfe3cb');
    // 코르크 보드 · 벽 선반 · 포스터
    drawCorkboard(ctx, 336, 188, 104, 74);
    drawWallShelfSmall(ctx, 456, 206, 118);
    drawPoster(ctx, 596, 196, 62, 74);
    // 천장 펜던트 조명
    drawPendant(ctx, 250, 300, 0);
    drawPendant(ctx, 470, 300, 1);
    drawPendant(ctx, 700, 300, 2);
    // 러그
    drawRug(ctx, 350, 700, 250, 110);
    drawRug(ctx, 620, 838, 120, 40);
    // 카펫 위 그림자
    ctx.save(); ctx.globalAlpha = .10; ctx.fillStyle = '#5c3a1a';
    ctx.fillRect(0, 0, W, H); ctx.restore();
  }

  function drawCorkboard(ctx, x, y, w, h) {
    box(ctx, x, y, w, h, 4, '#c08b46', '#8a5a24', 3);
    box(ctx, x + 4, y + 4, w - 8, h - 8, 2, '#d9b483');
    const notes = [[x + 12, y + 10, '#f6e28a', -4], [x + 48, y + 14, '#a8d8f0', 3], [x + 26, y + 40, '#f7b8cd', 2], [x + 66, y + 46, '#c8e6b0', -3]];
    notes.forEach(([nx, ny, col, rot]) => {
      ctx.save(); ctx.translate(nx + 12, ny + 10); ctx.rotate(rot * Math.PI / 180);
      ctx.fillStyle = col; ctx.fillRect(-12, -10, 24, 20);
      ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(-12, -10, 24, 3);
      ctx.strokeStyle = 'rgba(120,100,70,.35)'; ctx.lineWidth = 1;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-8, -3 + i * 5); ctx.lineTo(8, -3 + i * 5); ctx.stroke(); }
      ell(ctx, 0, -12, 2, 2, '#d9534f');
      ctx.restore();
    });
  }

  function drawWallShelfSmall(ctx, x, y, w) {
    box(ctx, x, y + 20, w, 7, 2, '#c08b46', '#8a5a24', 2);
    const cols = ['#e0574f', '#f0a53c', '#5aa76b', '#4b8bd6', '#9a6ad6'];
    cols.forEach((c, i) => {
      const bw = 8 + (i % 3) * 3, bh = 16 + (i % 4) * 4;
      ctx.fillStyle = c; ctx.fillRect(x + 6 + i * 13, y + 20 - bh, bw, bh);
    });
    box(ctx, x + w - 30, y - 2, 18, 20, 3, '#d97f5a', '#a85836', 1.6);
    ell(ctx, x + w - 21, y - 5, 9, 6, '#7fb069');
  }

  function drawPoster(ctx, x, y, w, h) {
    box(ctx, x, y, w, h, 2, '#f7f2e3', '#b99a6b', 2);
    ctx.fillStyle = '#8fd3e8';
    ctx.beginPath(); ctx.moveTo(x + 4, y + h - 6); ctx.lineTo(x + w * .45, y + h * .35); ctx.lineTo(x + w * .75, y + h - 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f2c14e'; ell(ctx, x + w * .72, y + h * .28, 7, 7, '#f2c14e');
    ctx.fillStyle = '#6b4c2c'; ctx.font = '700 7px ' + KFONT; ctx.textAlign = 'center';
    ctx.fillText('TEAM 2026', x + w / 2, y + h - 4);
  }

  function drawPendant(ctx, x, baseY, i) {
    ctx.strokeStyle = '#8d5a25'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, baseY - 190); ctx.stroke();
    const cy = baseY - 190;
    ctx.fillStyle = '#2f6f63';
    ctx.beginPath();
    ctx.moveTo(x - 22, cy + 14); ctx.quadraticCurveTo(x - 24, cy - 14, x, cy - 16);
    ctx.quadraticCurveTo(x + 24, cy - 14, x + 22, cy + 14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f6e2b0';
    ctx.beginPath(); ctx.ellipse(x, cy + 12, 13, 5, 0, 0, TAU); ctx.fill();
    ctx.save(); ctx.globalAlpha = .12;
    const g = ctx.createRadialGradient(x, cy + 20, 4, x, cy + 20, 70);
    g.addColorStop(0, '#fff3c4'); g.addColorStop(1, 'rgba(255,243,196,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, cy + 20, 70, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawWindow(ctx) {
    const x = 28, y = 34, w = 214, h = 156;
    // 창틀 그림자
    ctx.save(); ctx.globalAlpha = .14; box(ctx, x + 6, y + 8, w, h, 8, '#5c3a1a'); ctx.restore();
    // 하늘
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, '#9fd8f4'); g.addColorStop(.62, '#cfeefc'); g.addColorStop(1, '#f4f7dc');
    box(ctx, x, y, w, h, 8, g);
    ctx.save(); rr(ctx, x, y, w, h, 8); ctx.clip();
    // 해
    ell(ctx, x + w - 46, y + 34, 17, 17, 'rgba(255,245,190,.95)');
    ell(ctx, x + w - 46, y + 34, 26, 26, 'rgba(255,245,190,.28)');
    // 구름
    const cl = [[x + 40, y + 44, 1], [x + 120, y + 26, .8], [x + 92, y + 96, .7]];
    cl.forEach(([cx, cy, s]) => {
      ctx.fillStyle = 'rgba(255,255,255,.92)';
      ell(ctx, cx, cy, 22 * s, 12 * s, 'rgba(255,255,255,.92)');
      ell(ctx, cx + 16 * s, cy + 3 * s, 16 * s, 10 * s, 'rgba(255,255,255,.92)');
      ell(ctx, cx - 15 * s, cy + 4 * s, 13 * s, 8 * s, 'rgba(255,255,255,.92)');
    });
    // 먼 언덕
    ctx.fillStyle = '#a9d59a'; ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.bezierCurveTo(x + 40, y + h - 44, x + 90, y + h - 20, x + 130, y + h - 40);
    ctx.bezierCurveTo(x + 170, y + h - 58, x + 200, y + h - 26, x + w, y + h - 34);
    ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8dc581'; ctx.beginPath();
    ctx.moveTo(x, y + h); ctx.bezierCurveTo(x + 60, y + h - 22, x + 140, y + h - 26, x + w, y + h - 8);
    ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
    ctx.restore();
    // 창틀
    box(ctx, x, y, w, h, 8, null, '#b9823f', 7);
    ctx.strokeStyle = '#b9823f'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, y + h * .52); ctx.lineTo(x + w, y + h * .52); ctx.stroke();
    // 창턱
    box(ctx, x - 8, y + h, w + 16, 12, 5, '#d9a869', '#b9823f', 3);
    // 커튼
    ctx.save(); ctx.globalAlpha = .92;
    ['left', 'right'].forEach(side => {
      const cx0 = side === 'left' ? x - 16 : x + w + 16;
      const dir = side === 'left' ? 1 : -1;
      ctx.fillStyle = '#f6c9b2';
      ctx.beginPath();
      ctx.moveTo(cx0, y - 12);
      ctx.bezierCurveTo(cx0 + dir * 20, y + 40, cx0 + dir * 10, y + h - 20, cx0 + dir * 24, y + h + 4);
      ctx.lineTo(cx0 - dir * 4, y + h + 4);
      ctx.lineTo(cx0 - dir * 4, y - 12);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(180,110,80,.35)'; ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx0 + dir * 6, y); ctx.quadraticCurveTo(cx0 + dir * 10, y + h * .5, cx0 + dir * 12, y + h);
      ctx.stroke();
    });
    ctx.restore();
  }

  function drawWallShelf(ctx) {
    const x = 622, w = 122, top = 56;
    // 책장 본체
    box(ctx, x, top, w, 236, 6, '#a9702f', '#7d4f1d', 3);
    box(ctx, x + 5, top + 5, w - 10, 226, 4, '#8f5b25');
    const rows = [top + 8, top + 62, top + 116, top + 170];
    const rand = rng(77);
    const cols = ['#e0574f', '#f0a53c', '#5aa76b', '#4b8bd6', '#9a6ad6', '#f2789f', '#f2e0b3', '#57bcc4'];
    rows.forEach((ry, ri) => {
      // 책
      let bx = x + 10;
      let i = 0;
      while (bx < x + w - 12) {
        const bw = 7 + rand() * 6;
        const bh = 30 + rand() * 16;
        ctx.fillStyle = cols[(i + ri * 3) % cols.length];
        ctx.fillRect(bx, ry + (46 - bh), bw, bh);
        ctx.fillStyle = 'rgba(255,255,255,.35)';
        ctx.fillRect(bx + 1, ry + (46 - bh) + 4, bw - 2, 2);
        bx += bw + 2; i++;
      }
      // 선반
      box(ctx, x + 6, ry + 46, w - 12, 8, 2, '#c08b46', '#7d4f1d', 2);
    });
    // 화분
    ctx.fillStyle = '#7fb069';
    ell(ctx, x + 34, top + 48, 12, 9, '#7fb069');
    ell(ctx, x + 26, top + 44, 8, 6, '#8ec279');
    box(ctx, x + 24, top + 46, 20, 14, 3, '#d97f5a', '#a85836', 2);
  }

  function drawBoardFrame(ctx) {
    const x = 330, y = 40, w = 268, h = 132;
    ctx.save(); ctx.globalAlpha = .16; box(ctx, x + 6, y + 8, w, h, 8, '#4a2f12'); ctx.restore();
    box(ctx, x, y, w, h, 8, '#7b4a1c', '#5d3612', 3);
    box(ctx, x + 7, y + 7, w - 14, h - 14, 5, '#2f3a37');
    // 나뭇결
    ctx.save(); ctx.globalAlpha = .25; ctx.strokeStyle = '#3b2a13'; ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x + 2, y + 14 + i * 30); ctx.lineTo(x + w - 2, y + 14 + i * 30); ctx.stroke(); }
    ctx.restore();
    // 못
    [[x + 10, y + 10], [x + w - 10, y + 10], [x + 10, y + h - 10], [x + w - 10, y + h - 10]].forEach(([px, py]) => {
      ell(ctx, px, py, 2.6, 2.6, '#e8c88a');
    });
    // 분필 자국
    ctx.save(); ctx.globalAlpha = .06; ctx.fillStyle = '#fff';
    ctx.fillRect(x + 16, y + 16, w - 32, h - 32); ctx.restore();
  }

  function drawClockFace(ctx) {
    const cx = 286, cy = 68, r = 25;
    ctx.save(); ctx.globalAlpha = .18; ell(ctx, cx + 3, cy + 4, r, r, '#4a2f12'); ctx.restore();
    ell(ctx, cx, cy, r, r, '#f4e2c1');
    ctx.strokeStyle = '#8a5a24'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke();
    ctx.strokeStyle = '#a9855a'; ctx.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r - 6), cy + Math.sin(a) * (r - 6));
      ctx.lineTo(cx + Math.cos(a) * (r - 3), cy + Math.sin(a) * (r - 3));
      ctx.stroke();
    }
  }

  function drawFramed(ctx, x, y, w, h, inner) {
    box(ctx, x, y, w, h, 4, '#c08b46', '#8a5a24', 3);
    box(ctx, x + 5, y + 5, w - 10, h - 10, 2, inner);
    // 작은 그림(나무)
    ctx.fillStyle = '#5f9e57';
    ell(ctx, x + w * .5, y + h * .45, 11, 10, '#5f9e57');
    ctx.fillStyle = '#8a5a24'; ctx.fillRect(x + w * .5 - 2, y + h * .45, 4, 14);
  }

  function drawRug(ctx, cx, cy, rx, ry) {
    ctx.save();
    ctx.globalAlpha = .85;
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU);
    ctx.fillStyle = '#e8b98e'; ctx.fill();
    ctx.strokeStyle = '#c99764'; ctx.lineWidth = 5; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx, cy, rx * .8, ry * .76, 0, 0, TAU);
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx, cy, rx * .55, ry * .5, 0, 0, TAU);
    ctx.strokeStyle = 'rgba(201,151,100,.55)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  }

  /* ---------- 가구 ---------- */
  // 책상: base (x, y) = 앞면 아래 중앙
  function drawDesk(ctx, d, t) {
    const { x, y, w } = d, h = 26, dep = 34;
    shadow(ctx, x, y + 4, w * .55, 12, .22);
    // 다리
    ctx.fillStyle = '#8d5a25';
    ctx.fillRect(x - w / 2 + 8, y - h, 8, h);
    ctx.fillRect(x + w / 2 - 16, y - h, 8, h);
    // 앞면(서랍)
    ctx.fillStyle = '#b87a37';
    ctx.fillRect(x - w / 2, y - h - 6, w, h + 6);
    ctx.strokeStyle = '#8d5a25'; ctx.lineWidth = 2.2;
    ctx.strokeRect(x - w / 2, y - h - 6, w, h + 6);
    // 서랍 손잡이
    ctx.fillStyle = '#e8c88a';
    [0.32, 0.68].forEach(p => { rr(ctx, x - w / 2 + w * p - 9, y - h + 2, 18, 5, 2); ctx.fill(); });
    // 상판
    const g = ctx.createLinearGradient(0, y - h - dep - 6, 0, y - h - 6);
    g.addColorStop(0, '#e0a367'); g.addColorStop(1, '#c98a4b');
    box(ctx, x - w / 2 - 4, y - h - dep - 6, w + 8, dep + 4, 5, g, '#8d5a25', 2.4);
    // 상판 결
    ctx.save(); ctx.globalAlpha = .18; ctx.strokeStyle = '#7a4a1b'; ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const yy = y - h - dep - 6 + (dep) * i / 4;
      ctx.beginPath(); ctx.moveTo(x - w / 2, yy); ctx.lineTo(x + w / 2, yy); ctx.stroke();
    }
    ctx.restore();
    return { topY: y - h - dep - 6, w: w };
  }

  function drawMonitor(ctx, x, y, w, h, screen, glow) {
    // 받침
    ctx.fillStyle = '#5c6470'; ctx.fillRect(x - 4, y, 8, h * .12);
    ell(ctx, x, y + h * .12, 13, 3.5, '#4c545f');
    // 몸체
    box(ctx, x - w / 2, y - h, w, h, 4, '#3b424c', '#252b33', 2);
    box(ctx, x - w / 2 + 4, y - h + 4, w - 8, h - 8, 2, screen || '#8fd3e8');
    // 화면 반사
    ctx.save(); ctx.globalAlpha = .35; ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(x - w / 2 + 6, y - h + 6); ctx.lineTo(x - w / 2 + 18, y - h + 6);
    ctx.lineTo(x - w / 2 + 8, y - 8); ctx.lineTo(x - w / 2 + 6, y - 8);
    ctx.closePath(); ctx.fill(); ctx.restore();
    if (glow) { ctx.save(); ctx.globalAlpha = .18 + .08 * Math.sin(glow * 3); ell(ctx, x, y - h / 2, w * .7, h * .7, '#9fd8f4'); ctx.restore(); }
  }

  function drawMug(ctx, x, y, color) {
    box(ctx, x - 5, y - 10, 10, 10, 2, color || '#f6f1e4', '#c9bda6', 1.4);
    ctx.strokeStyle = color || '#f6f1e4'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x + 6, y - 5, 3.4, -1.2, 1.2); ctx.stroke();
    // 김
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x - 1, y - 12); ctx.quadraticCurveTo(x - 3, y - 17, x, y - 21); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 3, y - 12); ctx.quadraticCurveTo(x + 5, y - 16, x + 2, y - 19); ctx.stroke();
  }

  function drawPapers(ctx, x, y) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(-.08);
    box(ctx, -11, -8, 22, 16, 1.5, '#fffdf4', '#dccdb2', 1);
    ctx.strokeStyle = '#cfd8dd'; ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-7, -4 + i * 4); ctx.lineTo(7, -4 + i * 4); ctx.stroke(); }
    ctx.restore();
  }

  function drawNameplate(ctx, x, y, text, color) {
    box(ctx, x - 26, y - 9, 52, 13, 2.5, '#f7f2e3', '#b99a6b', 1.4);
    ctx.fillStyle = color || '#6b4c2c';
    ctx.font = '700 9px ' + KFONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y - 2.2);
  }

  function drawWorkDesk(ctx, d, t) {
    const info = drawDesk(ctx, d, t);
    const ty = info.topY;
    // 모니터 (왼쪽으로 비켜 얼굴 가리지 않게)
    drawMonitor(ctx, d.x - d.w * .24, ty + 6, 40, 28, d.screen, d.glow ? t : 0);
    // 서류·머그
    drawPapers(ctx, d.x + d.w * .3, ty + 10);
    drawMug(ctx, d.x + 10, ty + 6, d.mug);
    // 명패
    drawNameplate(ctx, d.x + d.w * .31, ty + 18, d.name, d.color);
    // 작은 화분
    box(ctx, d.x + d.w * .42, ty - 12, 11, 10, 2, '#d97f5a', '#a85836', 1.4);
    ctx.fillStyle = '#6fa963';
    ell(ctx, d.x + d.w * .42 + 5, ty - 16, 6, 4.5, '#6fa963');
  }

  function drawManagerDesk(ctx, d, t) {
    const info = drawDesk(ctx, d, t);
    const ty = info.topY;
    // 모니터는 왼쪽 끝으로 비켜 얼굴을 가리지 않게
    drawMonitor(ctx, d.x - d.w * .33, ty + 6, 44, 30, '#bfe8d2', t);
    drawPapers(ctx, d.x + 36, ty + 12);
    drawMug(ctx, d.x + d.w * .12, ty + 8, '#f2c2a0');
    // 명패 (금색)
    box(ctx, d.x + d.w * .3 - 30, ty + 8, 60, 15, 3, '#f6d68a', '#b78b3c', 1.8);
    ctx.fillStyle = '#7a4d12'; ctx.font = '800 10px ' + KFONT;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('과장 린다', d.x + d.w * .3, ty + 15.6);
    // 파일 트레이
    ctx.fillStyle = '#7fa6c9'; ctx.fillRect(d.x - d.w * .44, ty - 2, 26, 6);
    ctx.fillStyle = '#a8c8e0'; ctx.fillRect(d.x - d.w * .44, ty - 8, 26, 6);
  }

  function drawMailbox(ctx, x, y, t) {
    shadow(ctx, x, y + 3, 26, 9, .25);
    // 기둥
    ctx.fillStyle = '#8d5a25'; ctx.fillRect(x - 5, y - 70, 10, 70);
    ctx.fillStyle = '#a9702f'; ctx.fillRect(x - 8, y - 4, 16, 6);
    // 함
    box(ctx, x - 30, y - 118, 60, 50, 8, '#d9534f', '#a83b38', 2.6);
    box(ctx, x - 30, y - 118, 60, 14, 8, '#e86662', '#a83b38', 2);
    // 투입구
    box(ctx, x - 20, y - 100, 40, 6, 3, '#5f2320');
    // 편지
    ctx.save(); ctx.translate(x - 8, y - 104); ctx.rotate(-.18);
    box(ctx, -9, -7, 18, 13, 1.5, '#fffdf4', '#dccdb2', 1); ctx.restore();
    ctx.save(); ctx.translate(x + 8, y - 106); ctx.rotate(.14);
    box(ctx, -9, -7, 18, 13, 1.5, '#e8f2ff', '#bcccdc', 1); ctx.restore();
    // 깃발
    const wave = Math.sin(t * 2) * 2;
    ctx.strokeStyle = '#8d5a25'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x + 30, y - 112); ctx.lineTo(x + 30, y - 132); ctx.stroke();
    ctx.fillStyle = '#f2b23e';
    ctx.beginPath();
    ctx.moveTo(x + 30, y - 132); ctx.lineTo(x + 48 + wave, y - 127); ctx.lineTo(x + 30, y - 120);
    ctx.closePath(); ctx.fill();
    // 간판
    box(ctx, x - 24, y - 74, 48, 14, 3, '#f7f2e3', '#b99a6b', 1.6);
    ctx.fillStyle = '#8a5a24'; ctx.font = '800 9.5px ' + KFONT;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('우체통', x, y - 66.6);
  }

  function drawServerRack(ctx, x, y, t) {
    shadow(ctx, x, y + 4, 62, 12, .26);
    // 캐비닛 2대
    [0, 1].forEach(i => {
      const cx = x - 30 + i * 60;
      box(ctx, cx - 26, y - 168, 52, 168, 5, '#3a4450', '#232a33', 2.6);
      box(ctx, cx - 22, y - 162, 44, 150, 3, '#2b333c');
      // LED 줄
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 4; c++) {
          const on = Math.sin(t * (1.5 + r * .3) + r * 1.7 + c + i) > .2;
          ctx.fillStyle = on ? (c === 0 ? '#5ce27e' : c === 1 ? '#67c8f0' : c === 2 ? '#f2d24a' : '#e06666') : '#2b3a33';
          ctx.fillRect(cx - 16 + c * 9, y - 154 + r * 17, 5, 4);
        }
      }
      // 배기구
      ctx.strokeStyle = 'rgba(255,255,255,.10)'; ctx.lineWidth = 1.2;
      for (let r = 0; r < 3; r++) {
        ctx.beginPath(); ctx.moveTo(cx - 18, y - 22 + r * 5); ctx.lineTo(cx + 18, y - 22 + r * 5); ctx.stroke();
      }
    });
    // 케이블
    ctx.strokeStyle = '#1f2730'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 46, y - 4);
    ctx.bezierCurveTo(x - 60, y - 26, x - 20, y - 12, x - 30, y + 2);
    ctx.stroke();
    // 램프 글로우
    ctx.save(); ctx.globalAlpha = .12 + .04 * Math.sin(t * 2);
    ell(ctx, x, y - 90, 70, 90, '#67c8f0'); ctx.restore();
  }

  function drawStudio(ctx, t) {
    // 배경지 (그린 스크린)
    const x = 42, y = 628, w = 176, h = 112;
    box(ctx, x, y, w, h, 4, '#2f7a55', '#215639', 2.4);
    ctx.save(); ctx.globalAlpha = .10; ctx.fillStyle = '#fff';
    for (let i = 0; i < 6; i++) ctx.fillRect(x + 10 + i * 28, y + 8, 12, h - 16);
    ctx.restore();
    // 상단 걸이
    ctx.strokeStyle = '#8d5a25'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.stroke();
    // 스탠드 조명 (좌측 외곽)
    ctx.strokeStyle = '#4c545f'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x - 14, y + 44); ctx.lineTo(x - 14, y + h + 6); ctx.stroke();
    for (let i = -1; i <= 1; i += 2) {
      ctx.beginPath(); ctx.moveTo(x - 14, y + h + 2); ctx.lineTo(x - 14 + i * 12, y + h + 14); ctx.stroke();
    }
    ctx.save(); ctx.translate(x - 14, y + 30); ctx.rotate(-.26);
    box(ctx, -17, -15, 34, 28, 4, '#f2f6ff', '#9aa6b5', 2);
    ctx.restore();
    ctx.save(); ctx.globalAlpha = .20 + .04 * Math.sin(t * 2);
    ctx.beginPath(); ctx.moveTo(x - 24, y + 34); ctx.lineTo(x + 20, y + h + 56); ctx.lineTo(x + 80, y + h + 30); ctx.closePath();
    ctx.fillStyle = '#fff8d0'; ctx.fill(); ctx.restore();
    // 삼각대 카메라 (우)
    const cx = x + w + 32, cy = y + h;
    ctx.strokeStyle = '#4c545f'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(cx, cy - 34); ctx.lineTo(cx - 16, cy + 16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, cy - 34); ctx.lineTo(cx + 16, cy + 16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, cy - 34); ctx.lineTo(cx, cy + 14); ctx.stroke();
    box(ctx, cx - 20, cy - 58, 40, 26, 4, '#39424d', '#232a33', 2);
    ell(ctx, cx + 10, cy - 45, 11, 11, '#1b2027');
    ell(ctx, cx + 10, cy - 45, 6, 6, '#67c8f0');
    ctx.save(); ctx.globalAlpha = .5; ell(ctx, cx + 10, cy - 45, 3, 3, '#eaffff'); ctx.restore();
    // 클래퍼보드 (카메라 옆)
    ctx.save(); ctx.translate(cx + 26, cy + 22); ctx.rotate(-.14);
    box(ctx, -16, -6, 32, 12, 2, '#2b333c', '#1b2027', 1.4);
    ctx.fillStyle = '#f7f2e3'; ctx.fillRect(-16, -6, 32, 3.4);
    ctx.restore();
  }

  function drawSofa(ctx, x, y, w, t) {
    shadow(ctx, x, y + 4, w * .58, 13, .24);
    // 등받이
    box(ctx, x - w / 2, y - 62, w, 34, 12, '#7fa9b8', '#5d8494', 2.4);
    // 팔걸이
    box(ctx, x - w / 2 - 6, y - 46, 20, 44, 9, '#8fb8c6', '#5d8494', 2.2);
    box(ctx, x + w / 2 - 14, y - 46, 20, 44, 9, '#8fb8c6', '#5d8494', 2.2);
    // 방석
    box(ctx, x - w / 2 + 8, y - 36, w - 16, 34, 10, '#a7cbd6', '#5d8494', 2.2);
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x, y - 34); ctx.lineTo(x, y - 6); ctx.stroke();
    // 쿠션
    ctx.save(); ctx.translate(x - w * .3, y - 44); ctx.rotate(-.2);
    box(ctx, -11, -9, 22, 18, 5, '#f2c2a0', '#c99a78', 1.6); ctx.restore();
    ctx.save(); ctx.translate(x + w * .28, y - 44); ctx.rotate(.16);
    box(ctx, -11, -9, 22, 18, 5, '#f6e2b0', '#c9b184', 1.6); ctx.restore();
    // 다리
    ctx.fillStyle = '#8d5a25';
    ctx.fillRect(x - w / 2 + 6, y - 6, 7, 10);
    ctx.fillRect(x + w / 2 - 13, y - 6, 7, 10);
  }

  function drawCoffeeCart(ctx, x, y, t) {
    shadow(ctx, x, y + 3, 26, 8, .22);
    // 수납장
    box(ctx, x - 22, y - 40, 44, 40, 4, '#b87a37', '#8d5a25', 2.2);
    box(ctx, x - 18, y - 36, 36, 12, 2, '#e0a367');
    // 머신
    box(ctx, x - 15, y - 84, 30, 46, 4, '#39424d', '#232a33', 2);
    box(ctx, x - 10, y - 78, 20, 9, 2, '#67c8f0');
    ell(ctx, x, y - 58, 5, 4.4, '#2b333c');
    ctx.fillStyle = '#f7f2e3'; ctx.fillRect(x - 5, y - 50, 10, 7);
    // 컵 쌓기
    ctx.fillStyle = '#fffdf4';
    for (let i = 0; i < 3; i++) ctx.fillRect(x + 14, y - 10 - i * 5, 7, 4);
    // 간판
    box(ctx, x - 20, y - 104, 40, 13, 3, '#f7f2e3', '#b99a6b', 1.4);
    ctx.fillStyle = '#8a5a24'; ctx.font = '800 8px ' + KFONT;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('COFFEE', x, y - 97.4);
    // 김
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.3;
    for (let i = 0; i < 2; i++) {
      const o = Math.sin(t * 2 + i * 2) * 2;
      ctx.beginPath(); ctx.moveTo(x - 3 + i * 7, y - 87); ctx.quadraticCurveTo(x - 5 + o + i * 7, y - 95, x - 1 + i * 7, y - 101); ctx.stroke();
    }
  }

  function drawPlant(ctx, x, y, s) {
    s = s || 1;
    shadow(ctx, x, y + 2, 16 * s, 6 * s, .2);
    box(ctx, x - 13 * s, y - 22 * s, 26 * s, 22 * s, 4, '#d97f5a', '#a85836', 2);
    ctx.fillStyle = '#c96f4c'; ctx.fillRect(x - 13 * s, y - 22 * s, 26 * s, 5 * s);
    const leaves = [[-10, -34, 12], [0, -44, 14], [10, -34, 11], [-5, -28, 9], [6, -26, 9]];
    leaves.forEach(([lx, ly, r], i) => {
      ell(ctx, x + lx * s, y + ly * s, r * s, r * .82 * s, i % 2 ? '#6fa963' : '#84b977');
    });
  }

  function drawFloorLamp(ctx, x, y) {
    ctx.strokeStyle = '#8d5a25'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 74); ctx.stroke();
    ctx.fillStyle = '#8d5a25';
    ctx.beginPath(); ctx.ellipse(x, y - 2, 11, 4, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#f2d79a';
    ctx.beginPath();
    ctx.moveTo(x - 8, y - 92); ctx.lineTo(x + 8, y - 92);
    ctx.lineTo(x + 20, y - 68); ctx.lineTo(x - 20, y - 68);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 2; ctx.stroke();
    ctx.save(); ctx.globalAlpha = .16;
    const g = ctx.createRadialGradient(x, y - 70, 4, x, y - 70, 60);
    g.addColorStop(0, '#fff1bd'); g.addColorStop(1, 'rgba(255,241,189,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 70, 60, 0, TAU); ctx.fill();
    ctx.restore();
  }

  /* ---------- 캐릭터 ---------- */
  const STYLE = {
    linda: { hair: '#2e6f63', hair2: '#245a50', cloth: '#ffffff', accent: '#2f9e6f', skin: '#ffe3c9', style: 'bob', prop: 'clipboard', glasses: true },
    vooy: { hair: '#7a63e8', hair2: '#5f4bc4', cloth: '#f6f3ff', accent: '#8b7bf7', skin: '#ffe3c9', style: 'twin', prop: 'magnifier', glasses: true },
    cue: { hair: '#6b5136', hair2: '#55402a', cloth: '#fff6ea', accent: '#e0902f', skin: '#ffdcc0', style: 'spiky', prop: 'headset', hat: 'cap' },
    keyring: { hair: '#f1648f', hair2: '#c94a72', cloth: '#fff3f7', accent: '#e0568a', skin: '#ffe6d2', style: 'pony', prop: 'keyring', hat: 'beret' },
    hark: { hair: '#2b3a55', hair2: '#1e2a3f', cloth: '#eef4ff', accent: '#3d7fd0', skin: '#ffdcc0', style: 'short', prop: 'wrench', hat: 'cap' },
    waffi: { hair: '#f2c14e', hair2: '#d9a63a', cloth: '#fffaf0', accent: '#d9a63a', skin: '#ffe8d6', style: 'long', prop: 'clapper', hat: 'none' }
  };

  const STATE_COLOR = { active: '#2f9e6f', working: '#3d7fd0', idle: '#9b968c', error: '#d9534f' };

  function drawCharacter(ctx, c, t) {
    const st = STYLE[c.style] || STYLE.linda;
    const shake = c.state === 'error' ? Math.sin(t * 26) * 1.7 : 0;
    const x = c.x + shake, y = c.y;
    const moving = c.moving;
    const ph = c.phase;
    const bob = moving ? Math.abs(Math.sin(ph * 2.2)) * 3.2 : Math.sin(t * 1.8 + c.seed) * 1.1;
    const yb = y - bob;
    const face = c.face >= 0 ? 1 : -1;
    const back = c.dirUp && !moving ? true : false;

    shadow(ctx, x, y + 1, 22, 7.5, c.state === 'idle' ? .12 : .20);

    // 상태 링
    const ringA = c.state === 'active' ? .55 + .2 * Math.sin(t * 4) : c.state === 'error' ? .6 : .34;
    ctx.save();
    ctx.globalAlpha = ringA;
    ctx.strokeStyle = STATE_COLOR[c.state] || '#999';
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.ellipse(x, y + 2, 21, 8, 0, 0, TAU); ctx.stroke();
    if (c.state === 'active') {
      ctx.globalAlpha = .35 + .15 * Math.sin(t * 4);
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.ellipse(x, y + 2, 24, 10, 0, 0, TAU); ctx.stroke();
    }
    ctx.restore();

    const legH = 22;
    const swing = moving ? Math.sin(ph * 6) * 6 : 0;
    const hipY = yb - legH - 4;

    // 다리
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#4b5563'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(x - 5.5, hipY); ctx.lineTo(x - 5.5 + swing, yb - 3); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 5.5, hipY); ctx.lineTo(x + 5.5 - swing, yb - 3); ctx.stroke();
    // 신발
    ctx.fillStyle = '#39424d';
    ell(ctx, x - 5.5 + swing, yb - 2.4, 5.4, 3.4, '#39424d');
    ell(ctx, x + 5.5 - swing, yb - 2.4, 5.4, 3.4, '#39424d');

    // 몸통
    const bodyW = 25, bodyH = 31;
    const g = ctx.createLinearGradient(x, hipY - bodyH, x, hipY + 4);
    g.addColorStop(0, st.cloth); g.addColorStop(1, '#efe6d8');
    box(ctx, x - bodyW / 2, hipY - bodyH, bodyW, bodyH + 6, 8, g, 'rgba(120,95,65,.35)', 1.6);
    // 앞치마/조끼
    box(ctx, x - bodyW / 2 + 3, hipY - bodyH + 8, bodyW - 6, bodyH - 2, 5, st.accent, 'rgba(0,0,0,.14)', 1.2);
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.fillRect(x - 2.4, hipY - bodyH + 8, 4.8, bodyH - 2);
    // 목
    ctx.fillStyle = st.skin; ctx.fillRect(x - 4, hipY - bodyH - 5, 8, 6);
    // 사원증
    box(ctx, x + 3, hipY - bodyH + 11, 8, 10, 1.6, '#fffdf4', 'rgba(0,0,0,.2)', 1);

    // 팔
    const armSwing = moving ? Math.sin(ph * 6 + Math.PI) * 7 : (c.state === 'working' ? Math.sin(t * 9 + c.seed) * 4 : Math.sin(t * 1.6 + c.seed) * 1.4);
    ctx.strokeStyle = st.cloth; ctx.lineWidth = 6.4;
    ctx.beginPath(); ctx.moveTo(x - bodyW / 2 + 2, hipY - bodyH + 8); ctx.lineTo(x - bodyW / 2 - 1 + (moving ? armSwing * .4 : 0), hipY - 6 - (moving ? 0 : 0)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + bodyW / 2 - 2, hipY - bodyH + 8); ctx.lineTo(x + bodyW / 2 + 1 - (moving ? armSwing * .4 : 0), hipY - 6 - (c.state === 'working' ? 4 + Math.sin(t * 9) * 3 : 0)); ctx.stroke();
    // 손
    const handY = c.state === 'working' ? hipY - 12 : hipY - 6;
    ell(ctx, x - bodyW / 2 - 1, hipY - 6, 3.4, 3.4, st.skin);
    ell(ctx, x + bodyW / 2 + 1, handY, 3.4, 3.4, st.skin);

    // 머리
    const headR = 24;
    const headY = hipY - bodyH - headR + 4;
    ell(ctx, x, headY, headR, headR * 1.02, st.skin);
    // 귀
    ell(ctx, x - headR + 1, headY + 3, 4.2, 5.4, st.skin);
    ell(ctx, x + headR - 1, headY + 3, 4.2, 5.4, st.skin);

    // 얼굴
    if (!back) {
      const blink = c.blink || (c.state === 'idle');
      const ex = 8.4 * face, ey = headY + 2;
      ctx.fillStyle = '#3b2b20';
      if (blink) {
        ctx.strokeStyle = '#3b2b20'; ctx.lineWidth = 2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x + ex - 3.4, ey); ctx.lineTo(x + ex + 3.4, ey); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x - ex - 3.4, ey); ctx.lineTo(x - ex + 3.4, ey); ctx.stroke();
      } else {
        ell(ctx, x + ex, ey, 2.5, 3.1, '#3b2b20');
        ell(ctx, x - ex, ey, 2.5, 3.1, '#3b2b20');
        ctx.save(); ctx.globalAlpha = .85;
        ell(ctx, x + ex + .9, ey - 1, .95, .95, '#fff');
        ell(ctx, x - ex + .9, ey - 1, .95, .95, '#fff');
        ctx.restore();
      }
      // 볼
      ctx.save(); ctx.globalAlpha = .38;
      ell(ctx, x + 13.5 * face, headY + 9, 4.6, 2.6, '#f2907f');
      ell(ctx, x - 13.5 * face, headY + 9, 4.6, 2.6, '#f2907f');
      ctx.restore();
      // 입
      ctx.strokeStyle = '#a8654f'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
      const mouth = c.state === 'idle' ? 0 : (c.mood === 'happy' ? 2.2 : 1.2);
      ctx.beginPath();
      if (c.state === 'idle') { ctx.moveTo(x - 2.6, headY + 12.6); ctx.lineTo(x + 2.6, headY + 12.6); }
      else { ctx.arc(x, headY + 11, 3.2, .18 * Math.PI, .82 * Math.PI); }
      ctx.stroke();
      // 안경
      if (st.glasses) {
        ctx.strokeStyle = 'rgba(70,55,40,.75)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(x + ex, ey, 6.4, 0, TAU); ctx.stroke();
        ctx.beginPath(); ctx.arc(x - ex, ey, 6.4, 0, TAU); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x + ex - 6.4, ey); ctx.lineTo(x - ex + 6.4, ey); ctx.stroke();
      }
    }

    // 머리카락
    drawHair(ctx, st, x, headY, headR, face, back);

    // 모자
    if (st.hat === 'cap' || st.hat === 'cap2') {
      const capCol = st.hat === 'cap2' ? '#3d7fd0' : st.accent;
      ctx.fillStyle = capCol;
      ctx.beginPath();
      ctx.arc(x, headY - 4, headR + 1.5, Math.PI * 1.02, Math.PI * 1.98);
      ctx.closePath(); ctx.fill();
      box(ctx, x - headR - 2, headY - 6, headR * 1.5, 5.5, 3, capCol, 'rgba(0,0,0,.15)', 1);
      ell(ctx, x, headY - 24, 3, 3, 'rgba(255,255,255,.75)');
    }
    if (st.hat === 'beret') {
      ctx.fillStyle = '#d95f8a';
      ctx.beginPath(); ctx.ellipse(x - 2, headY - 16, headR * .92, 10, -.14, 0, TAU); ctx.fill();
      ell(ctx, x + 5, headY - 26, 3.6, 3.6, '#d95f8a');
    }

    // 소품
    drawProp(ctx, st.prop, x, hipY, headY, face, t, c);

    // 감정 팝업 / 이펙트
    drawEffects(ctx, c, t, x, headY, headR);
  }

  /* 이름표 (가구에 가리지 않게 맨 위 패스에서) */
  function drawNameChip(ctx, c) {
    const x = c.x, y = c.y;
    const nw = Math.max(30, c.name.length * 9 + 12);
    ctx.save();
    ctx.globalAlpha = c.selected ? .99 : .9;
    box(ctx, x - nw / 2, y + 6, nw, 13, 4, c.selected ? '#fff3c4' : 'rgba(255,250,240,.94)', STATE_COLOR[c.state] || '#b99a6b', 1.6);
    ctx.fillStyle = '#5c4327'; ctx.font = '800 9px ' + KFONT;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(c.name, x, y + 12.8);
    ctx.restore();
  }

  function drawHair(ctx, st, x, headY, r, face, back) {
    ctx.fillStyle = st.hair;
    if (back) {
      // 뒷모습
      ctx.beginPath(); ctx.arc(x, headY, r + 1.5, 0, TAU); ctx.fill();
      ctx.fillStyle = st.hair2;
      ctx.beginPath(); ctx.arc(x, headY + 2, r - 3, .1, Math.PI - .1); ctx.fill();
      ctx.save(); ctx.globalAlpha = .28; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.lineCap = 'round';
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(x + i * 7, headY - r * .7);
        ctx.quadraticCurveTo(x + i * 9, headY, x + i * 6, headY + r * .6);
        ctx.stroke();
      }
      ctx.restore();
      // 묶은 머리
      if (st.style === 'pony' || st.style === 'twin') {
        ell(ctx, x - r - 4, headY + 6, 8, 11, st.hair);
        ell(ctx, x + r + 4, headY + 6, 8, 11, st.hair);
      }
      // 목덜미
      ctx.fillStyle = st.skin;
      ctx.fillRect(x - 5, headY + r - 4, 10, 6);
      return;
    }
    switch (st.style) {
      case 'bob':
        ctx.beginPath();
        ctx.arc(x, headY - 3, r + 1, Math.PI * 1.02, Math.PI * 1.98);
        ctx.lineTo(x + r + 1, headY + 12);
        ctx.quadraticCurveTo(x + r - 4, headY + 4, x + r - 6, headY - 4);
        ctx.lineTo(x - r + 6, headY - 4);
        ctx.quadraticCurveTo(x - r + 4, headY + 4, x - r - 1, headY + 12);
        ctx.closePath(); ctx.fill();
        // 앞머리
        ctx.beginPath();
        ctx.moveTo(x - r + 2, headY - 2);
        ctx.quadraticCurveTo(x - 6, headY - 10, x + 12, headY - 8);
        ctx.quadraticCurveTo(x + 2, headY - 2, x - r + 2, headY - 2);
        ctx.fill();
        break;
      case 'twin':
        ctx.beginPath(); ctx.arc(x, headY - 3, r + 1, Math.PI * .98, Math.PI * 2.02); ctx.fill();
        ctx.beginPath(); ctx.arc(x - r - 4, headY + 4, 9.5, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.arc(x + r + 4, headY + 4, 9.5, 0, TAU); ctx.fill();
        ctx.fillStyle = '#f2b23e';
        ctx.fillRect(x - r - 8, headY - 2, 8, 3.4);
        ctx.fillRect(x + r, headY - 2, 8, 3.4);
        break;
      case 'spiky':
        ctx.beginPath(); ctx.arc(x, headY - 2, r + .5, Math.PI, TAU); ctx.fill();
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          ctx.moveTo(x + i * 9 - 5, headY - 20);
          ctx.lineTo(x + i * 9, headY - 34 - Math.abs(i) * 2);
          ctx.lineTo(x + i * 9 + 5, headY - 20);
          ctx.closePath(); ctx.fill();
        }
        break;
      case 'pony':
        ctx.beginPath(); ctx.arc(x, headY - 3, r + 1, Math.PI * .98, Math.PI * 2.02); ctx.fill();
        ctx.beginPath(); ctx.ellipse(x - r - 6, headY + 8, 7.5, 13, .35, 0, TAU); ctx.fill();
        ctx.fillStyle = '#f2b23e'; ctx.fillRect(x - r - 4, headY - 4, 7, 4);
        break;
      case 'long':
        ctx.beginPath();
        ctx.arc(x, headY - 2, r + 1.4, Math.PI * .98, Math.PI * 2.02);
        ctx.lineTo(x + r + 1.4, headY + 20);
        ctx.quadraticCurveTo(x + r - 2, headY + 6, x + r - 7, headY);
        ctx.lineTo(x - r + 7, headY);
        ctx.quadraticCurveTo(x - r + 2, headY + 6, x - r - 1.4, headY + 20);
        ctx.closePath(); ctx.fill();
        break;
      default:
        ctx.beginPath(); ctx.arc(x, headY - 3, r + 1, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
    }
    // 하이라이트
    ctx.save(); ctx.globalAlpha = .35; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x - 6, headY - 8, 12, Math.PI * 1.15, Math.PI * 1.45); ctx.stroke();
    ctx.restore();
  }

  function drawProp(ctx, prop, x, hipY, headY, face, t, c) {
    const hx = x + 15 * face, hy = hipY - 12;
    switch (prop) {
      case 'clipboard':
        ctx.save(); ctx.translate(hx - 4 * face, hy + 2); ctx.rotate(-.12 * face);
        box(ctx, -9, -12, 18, 24, 2.4, '#c08b46', '#8d5a25', 1.6);
        box(ctx, -7, -10, 14, 19, 1.6, '#fffdf4');
        ctx.strokeStyle = '#a9bcc9'; ctx.lineWidth = 1;
        for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-5, -6 + i * 4); ctx.lineTo(5, -6 + i * 4); ctx.stroke(); }
        ctx.fillStyle = '#8d5a25'; ctx.fillRect(-4, -14, 8, 4);
        ctx.restore();
        break;
      case 'magnifier':
        ctx.strokeStyle = '#8d5a25'; ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(hx + 2, hy + 6); ctx.lineTo(hx + 9, hy + 14); ctx.stroke();
        ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 3.4;
        ctx.beginPath(); ctx.arc(hx + 1, hy - 2, 7.5, 0, TAU); ctx.stroke();
        ctx.save(); ctx.globalAlpha = .5; ell(ctx, hx + 1, hy - 2, 7, 7, 'rgba(190,230,255,.55)'); ctx.restore();
        break;
      case 'headset':
        ctx.strokeStyle = '#39424d'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(x, headY - 2, 25, Math.PI * 1.05, Math.PI * 1.75); ctx.stroke();
        box(ctx, x - 27, headY - 4, 6, 12, 3, '#39424d');
        ctx.strokeStyle = '#39424d'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(x - 24, headY + 6); ctx.quadraticCurveTo(x - 14, headY + 16, x - 6, headY + 13); ctx.stroke();
        ell(ctx, x - 6, headY + 13, 2.6, 2.6, '#e0902f');
        break;
      case 'keyring':
        ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(hx, hy + 4, 4.6, 0, TAU); ctx.stroke();
        const keys = [[-3, 10], [2, 11], [6, 9]];
        keys.forEach(([kx, ky]) => {
          ctx.strokeStyle = '#b0b7bf'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(hx, hy + 8); ctx.lineTo(hx + kx, hy + ky); ctx.stroke();
          ell(ctx, hx + kx, hy + ky, 2.6, 2.6, '#d9c07a');
        });
        break;
      case 'wrench':
        ctx.save(); ctx.translate(hx + 2, hy + 4); ctx.rotate(.35);
        ctx.strokeStyle = '#9aa6b5'; ctx.lineWidth = 3.6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, 8); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, -12, 4.2, .5, TAU - .5); ctx.stroke();
        ctx.restore();
        break;
      case 'clapper':
        ctx.save(); ctx.translate(hx, hy + 2); ctx.rotate(-.2);
        box(ctx, -10, -8, 20, 15, 2, '#2b333c', '#1b2027', 1.2);
        ctx.fillStyle = '#f7f2e3'; ctx.fillRect(-10, -8, 20, 4);
        ctx.restore();
        break;
    }
  }
  /* 상태별 감정/이펙트 */
  function drawEffects(ctx, c, t, x, headY, r) {
    const top = headY - r - 12;
    // Zzz
    if (c.state === 'idle') {
      ctx.save();
      ctx.font = '700 13px ' + KFONT; ctx.fillStyle = 'rgba(110,100,88,.85)';
      for (let i = 0; i < 3; i++) {
        const p = ((t * .45 + i * .34) % 1);
        ctx.globalAlpha = (1 - p) * .9;
        ctx.font = (10 + i * 2.5) + 'px ' + KFONT;
        ctx.fillText('Z', x + 12 + p * 16 + Math.sin(t + i) * 2, top + 6 - p * 30);
      }
      ctx.restore();
      // 커피
      if (Math.sin(t * .6 + c.seed) > -.2) {
        ctx.save(); ctx.globalAlpha = .85;
        ctx.font = '13px ' + EFONT; ctx.textAlign = 'center';
        ctx.fillText('☕', x + 26, headY + 6);
        ctx.restore();
      }
    }
    // 오류 !
    if (c.state === 'error') {
      const p = (t * 1.6) % 1;
      ctx.save();
      ctx.globalAlpha = .9 - p * .5;
      ctx.fillStyle = '#d9534f';
      ctx.beginPath(); ctx.arc(x, top + 2 - p * 6, 9, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '800 12px ' + KFONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('!', x, top + 2.5 - p * 6);
      ctx.restore();
    }
    // 활발: 반짝이 + 감정 이모지
    if (c.state === 'active') {
      for (let i = 0; i < 2; i++) {
        const p = ((t * .9 + i * .5 + c.seed) % 1);
        const sx = x + (i ? 20 : -20) + Math.sin(t * 3 + i) * 3;
        const sy = headY - 6 - p * 22;
        ctx.save(); ctx.globalAlpha = (1 - p) * .85;
        star(ctx, sx, sy, 4.2 * (1 - p * .4), i ? '#f2d24a' : '#8fe0b8');
        ctx.restore();
      }
      const cyc = Math.floor(t / 4.5 + c.seed) % 2;
      const em = cyc ? '🔥' : '⚡';
      const pulse = Math.max(0, Math.sin(t * 2.2)) ;
      ctx.save(); ctx.globalAlpha = .35 + pulse * .55;
      ctx.font = '15px ' + EFONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(em, x + 26, headY - 14 - pulse * 4);
      ctx.restore();
    }
    // 작업 중: 작은 타이핑 표시 + 가끔 물방울
    if (c.state === 'working') {
      ctx.save(); ctx.globalAlpha = .55 + .25 * Math.sin(t * 6);
      ctx.fillStyle = '#3d7fd0';
      for (let i = 0; i < 3; i++) ctx.fillRect(x - 8 + i * 6, headY + r + 4, 3, 3);
      ctx.restore();
      if (Math.sin(t * .8 + c.seed * 2) > .93) {
        ctx.save(); ctx.globalAlpha = .8; ctx.font = '12px ' + EFONT; ctx.textAlign = 'center';
        ctx.fillText('💦', x + 24, headY - 6); ctx.restore();
      }
    }
    // 새 보고 버스트
    if (c.burst > 0) {
      const p = 1 - c.burst;
      ctx.save(); ctx.globalAlpha = c.burst;
      ctx.strokeStyle = '#f2b23e'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, headY, r + 10 + p * 26, 0, TAU); ctx.stroke();
      ctx.font = '18px ' + EFONT; ctx.textAlign = 'center';
      ctx.fillText('✨', x, headY - r - 16 - p * 12);
      ctx.restore();
    }
  }

  function star(ctx, x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x + r * .22, y - r * .22, x + r, y);
    ctx.quadraticCurveTo(x + r * .22, y + r * .22, x, y + r);
    ctx.quadraticCurveTo(x - r * .22, y + r * .22, x - r, y);
    ctx.quadraticCurveTo(x - r * .22, y - r * .22, x, y - r);
    ctx.fill();
  }

  /* 말풍선 */
  function drawBubble(ctx, c, t, placed) {
    if (!c.bubble || c.bubbleA <= .01) return null;
    const text = c.bubble;
    const maxW = 138, padX = 7, padY = 5, fs = 10;
    ctx.save();
    ctx.globalAlpha = c.bubbleA;
    ctx.font = '700 ' + fs + 'px ' + KFONT;
    const lines = wrapText(ctx, text, maxW - padX * 2, 2);
    let w = 0;
    lines.forEach(l => { w = Math.max(w, ctx.measureText(l).width); });
    w = Math.min(maxW, w + padX * 2);
    const h = lines.length * (fs + 2.4) + padY * 2;
    let bx = clamp(c.x - w / 2, 6, W - w - 6);
    let by = c.headTop - h - 10;
    // 겹치면 한 번만 위로 밀고, 그래도 안 되면 이번 프레임은 숨김
    let ok = true;
    for (let attempt = 0; attempt < 2; attempt++) {
      ok = true;
      for (let i = 0; i < placed.length; i++) {
        const p = placed[i];
        if (bx < p.x + p.w + 4 && bx + w + 4 > p.x && by < p.y + p.h + 3 && by + h + 3 > p.y) { ok = false; break; }
      }
      if (ok) break;
      if (attempt === 0) by -= h * .9;
    }
    if (!ok || by < 6) { ctx.restore(); return null; }
    // 꼬리
    ctx.fillStyle = '#fffdf6';
    ctx.strokeStyle = 'rgba(150,110,60,.55)';
    ctx.lineWidth = 1.6;
    rr(ctx, bx, by, w, h, 9); ctx.fill(); ctx.stroke();
    const tailX = clamp(c.x, bx + 10, bx + w - 10);
    ctx.beginPath();
    ctx.moveTo(tailX - 5, by + h - 1);
    ctx.lineTo(tailX + 1, by + h + 7);
    ctx.lineTo(tailX + 6, by + h - 1);
    ctx.closePath(); ctx.fillStyle = '#fffdf6'; ctx.fill();
    ctx.strokeStyle = 'rgba(150,110,60,.55)';
    ctx.beginPath(); ctx.moveTo(tailX - 5, by + h - 1); ctx.lineTo(tailX + 1, by + h + 7); ctx.lineTo(tailX + 6, by + h - 1); ctx.stroke();
    // 글자
    ctx.fillStyle = '#4a3524'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    lines.forEach((l, i) => {
      ctx.fillText(l, bx + w / 2, by + padY + fs / 2 + i * (fs + 2.4));
    });
    ctx.restore();
    return { x: bx, y: by, w: w, h: h };
  }

  function wrapText(ctx, text, maxW, maxLines) {
    const chars = Array.from(text);
    const lines = [];
    let cur = '';
    for (let i = 0; i < chars.length; i++) {
      const test = cur + chars[i];
      if (ctx.measureText(test).width > maxW && cur) {
        lines.push(cur);
        cur = chars[i];
        if (lines.length === maxLines) break;
      } else cur = test;
    }
    if (lines.length < maxLines && cur) lines.push(cur);
    if (lines.length === maxLines) {
      const last = lines[maxLines - 1];
      if (cur && lines.join('').length < chars.length) {
        let l = last;
        while (l.length > 2 && ctx.measureText(l + '…').width > maxW) l = l.slice(0, -1);
        lines[maxLines - 1] = l + '…';
      }
    }
    return lines;
  }

  /* ---------- 동적 벽면 요소 ---------- */
  function drawBoardLive(ctx, d, t) {
    const x = 344, y = 55, w = 240;
    ctx.save();
    // 제목
    ctx.fillStyle = '#f6e7bd'; ctx.font = '800 12px ' + KFONT;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('OFFICE STATUS', x, y + 6);
    ctx.font = '700 9px ' + KFONT; ctx.fillStyle = 'rgba(246,231,189,.55)';
    ctx.fillText('천장지구 팀', x + 106, y + 6);
    // 가동 인원
    ctx.fillStyle = '#8fe0b8'; ctx.font = '800 26px ' + KFONT;
    const act = (d && d.counts && d.counts.active) || 0;
    ctx.fillText(String(act), x, y + 38);
    ctx.font = '700 10px ' + KFONT; ctx.fillStyle = 'rgba(246,231,189,.8)';
    ctx.fillText('/ 6 가동', x + (act > 9 ? 34 : 18), y + 44);
    // 오늘 보고
    ctx.fillStyle = '#f6e7bd'; ctx.font = '800 12px ' + KFONT;
    ctx.fillText('오늘 보고', x + 108, y + 32);
    ctx.fillStyle = '#ffd98a'; ctx.font = '800 22px ' + KFONT;
    ctx.fillText(String((d && d.counts && d.counts.reports24h) || 0), x + 108, y + 54);
    ctx.fillStyle = 'rgba(246,231,189,.7)'; ctx.font = '700 10px ' + KFONT;
    ctx.fillText('건 (24시간)', x + 108 + 34, y + 56);
    // 팀오류
    const errOn = !!(d && d.error && d.error.active);
    ctx.fillStyle = errOn ? '#ff9b96' : 'rgba(246,231,189,.45)';
    ctx.font = '700 10px ' + KFONT;
    ctx.fillText(errOn ? '● 팀오류 감지' : '○ 팀오류 없음', x + 108, y + 74);
    // 팀지시
    const dirOn = !!(d && d.directive && d.directive.active);
    ctx.fillStyle = dirOn ? '#9ad0ff' : 'rgba(246,231,189,.45)';
    ctx.fillText(dirOn ? '● 팀지시 가동' : '○ 팀지시 대기', x, y + 74);
    // 갱신 시각
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(246,231,189,.65)'; ctx.font = '700 10px ' + KFONT;
    ctx.fillText('갱신 ' + ((d && d.clock) || '--:--'), x + w, y + 74);
    // 분필 밑줄
    ctx.strokeStyle = 'rgba(246,231,189,.25)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, y + 62); ctx.lineTo(x + w, y + 62); ctx.stroke();
    ctx.restore();
  }

  function drawClockHands(ctx, t) {
    const cx = 286, cy = 68;
    const now = new Date();
    const hh = (now.getHours() % 12) + now.getMinutes() / 60;
    const mm = now.getMinutes() + now.getSeconds() / 60;
    const ha = hh / 12 * TAU - Math.PI / 2;
    const ma = mm / 60 * TAU - Math.PI / 2;
    ctx.strokeStyle = '#6b4c2c'; ctx.lineCap = 'round';
    ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ha) * 11, cy + Math.sin(ha) * 11); ctx.stroke();
    ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ma) * 17, cy + Math.sin(ma) * 17); ctx.stroke();
    ell(ctx, cx, cy, 2.6, 2.6, '#6b4c2c');
  }

  /* ---------- 장면 클래스 ---------- */
  class OfficeScene {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.bg = document.createElement('canvas');
      this.bg.width = W; this.bg.height = H;
      const bgc = this.bg.getContext('2d');
      paintBackground(bgc);
      this.t = 0;
      this.chars = [];
      this.data = null;
      this.selected = null;
      this.dust = new Array(26).fill(0).map((_, i) => {
        const r = rng(i * 37 + 5);
        return { x: r() * W, y: FLOOR + r() * (H - FLOOR), r: .8 + r() * 2, sp: .4 + r() * 1.2, ph: r() * TAU };
      });
      this.onSelect = null;
      this.tapAt = null;
      this.bindTap();
      this.resize();
      window.addEventListener('resize', () => this.resize());
      this.last = performance.now();
      this.frame = this.frame.bind(this);
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(this.frame);
    }

    resize() {
      const holder = this.canvas.parentElement;
      const col = (holder && holder.parentElement) || holder;
      const maxW = Math.max(240, (col ? col.clientWidth : 360) - 6);
      const vh = window.innerHeight || 800;
      let cssW = maxW;
      if (window.innerWidth >= 720) cssW = Math.min(maxW, vh * 0.72 * W / H);
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const cssH = Math.round(cssW * H / W);
      this.canvas.width = Math.round(cssW * dpr);
      this.canvas.height = Math.round(cssH * dpr);
      this.canvas.style.width = Math.round(cssW) + 'px';
      this.canvas.style.height = cssH + 'px';
      if (holder) {
        holder.style.width = Math.round(cssW + 4) + 'px';
        holder.style.marginLeft = 'auto';
        holder.style.marginRight = 'auto';
      }
      this.k = (cssW * dpr) / W;
      this.cssW = cssW; this.cssH = cssH; this.dpr = dpr;
    }

    bindTap() {
      const pick = (ev) => {
        const rect = this.canvas.getBoundingClientRect();
        const px = (ev.clientX - rect.left) / rect.width * W;
        const py = (ev.clientY - rect.top) / rect.height * H;
        let best = null, bd = 1e9;
        this.chars.forEach(c => {
          const dx = px - c.x, dy = py - (c.y - 45);
          const d = Math.hypot(dx * .8, dy);
          if (d < 46 && d < bd) { bd = d; best = c; }
        });
        if (best) {
          this.selected = this.selected === best.id ? null : best.id;
          this.chars.forEach(c => c.selected = (c.id === this.selected));
          if (this.onSelect) this.onSelect(this.selected);
        }
      };
      this.canvas.addEventListener('click', pick);
      this.canvas.addEventListener('touchend', (ev) => {
        if (ev.changedTouches && ev.changedTouches[0]) {
          const t0 = ev.changedTouches[0];
          pick({ clientX: t0.clientX, clientY: t0.clientY });
        }
      }, { passive: true });
    }

    static layout(slot) {
      const L = {
        linda: { home: [172, 410], desk: null, lane: 560 },
        vooy: { home: [120, 606], lane: 560 },
        cue: { home: [320, 674], lane: 620 },
        keyring: { home: [505, 610], lane: 560 },
        hark: { home: [648, 604], lane: 620 },
        waffi: { home: [150, 800], lane: 726 }
      };
      return L[slot] || { home: [380, 640], lane: 560 };
    }

    setData(data) {
      this.data = data;
      const list = (data && data.agents) || [];
      // 기존 캐릭터 유지
      const byId = {};
      this.chars.forEach(c => { byId[c.id] = c; });
      const next = [];
      list.forEach((a, i) => {
        const lay = OfficeScene.layout(a.id);
        let c = byId[a.id];
        if (!c) {
          c = {
            id: a.id, name: a.name, seed: (i + 1) * 1.37,
            x: lay.home[0], y: lay.home[1], home: lay.home, lane: lay.lane,
            face: 1, moving: false, phase: Math.random() * 6, dirUp: false,
            bubble: null, bubbleA: 0, bubbleHold: 0, burst: 0,
            path: [], dwell: 1 + Math.random() * 2, mode: 'work',
            prevTitle: null, prevKey: null, chatter: 0, headTop: lay.home[1] - 95
          };
          this.chars.push(c);
        }
        c.name = a.name; c.meta = a; c.style = a.id;
        c.state = a.state || 'idle';
        // 새 보고 감지
        const key = (a.title || '') + '|' + (a.lastTs || '');
        if (c.prevKey && key !== c.prevKey && a.title) c.burst = 1;
        if (key !== c.prevKey) { c.prevKey = key; c.bubble = null; c.bubbleHold = 0; }
        c.bubbleText = a.bubble || a.title || '';
        next.push(c);
      });
      // 사라진 캐릭터 정리
      this.chars = this.chars.filter(c => next.indexOf(c) >= 0);
    }

    frame(now) {
      const dt = Math.min((now - this.last) / 1000, .05);
      this.last = now;
      if (!document.hidden) {
        this.t += dt;
        this.update(dt);
        this.draw();
      }
      requestAnimationFrame(this.frame);
    }

    update(dt) {
      const t = this.t;
      const activeIds = this.chars.filter(c => c.state === 'active').map(c => c.id);
      this.chars.forEach(c => {
        if (c.burst > 0) c.burst = Math.max(0, c.burst - dt * .8);
        this.think(c, dt, t);
        this.move(c, dt);
        // 말풍선 알파
        const want = (c.bubble && c.bubbleHold > 0) ? 1 : 0;
        c.bubbleA = lerp(c.bubbleA, want, Math.min(1, dt * 6));
        if (c.bubbleHold > 0) c.bubbleHold -= dt;
        // 깜빡임
        c.blinkT = (c.blinkT || 0) + dt;
        c.blink = c.state === 'idle' ? true : (Math.sin(t * 1.3 + c.seed * 3) > .985);
      });

      // 협업 한마디: 가까운 active 두 명
      if (activeIds.length >= 2) {
        for (let i = 0; i < this.chars.length; i++) {
          for (let j = i + 1; j < this.chars.length; j++) {
            const a = this.chars[i], b = this.chars[j];
            if (a.state !== 'active' || b.state !== 'active') continue;
            if (a.chatter > 0 || b.chatter > 0) continue;
            if (Math.hypot(a.x - b.x, a.y - b.y) < 105) {
              a.bubble = pick(['초안 올렸어!', '이거 검수 부탁!', '링크 확인해줘']);
              b.bubble = pick(['검수 중!', '확인했어 👍', '좋아, 반영할게']);
              a.bubbleHold = 2.6; b.bubbleHold = 2.6;
              a.chatter = 12; b.chatter = 12;
            }
          }
        }
      }
      this.chars.forEach(c => { if (c.chatter > 0) c.chatter -= dt; });

      // 서로 너무 가까우면 살짝 벌리기 (겹침 방지)
      for (let i = 0; i < this.chars.length; i++) {
        for (let j = i + 1; j < this.chars.length; j++) {
          const a = this.chars[i], b = this.chars[j];
          const dx = b.x - a.x, dy = b.y - a.y;
          const d = Math.hypot(dx, dy);
          if (d > 0.1 && d < 30) {
            const push = (30 - d) * 0.5;
            const nx = dx / d, ny = dy / d;
            a.x -= nx * push; b.x += nx * push;
            a.y -= ny * push * .5; b.y += ny * push * .5;
          }
        }
      }
    }

    /* 캐릭터 두뇌: 상태에 따라 목적지·말풍선 */
    think(c, dt, t) {
      c.dwell -= dt;
      const m = c.meta || {};      // 상태별 말풍선 텍스트
      if (c.bubbleHold <= 0 && c.bubbleA < .1) {
        let b = null;
        if (c.state === 'active') {
          b = m.short || '작업 중';
        } else if (c.state === 'working') {
          b = c.dwell > 1.2 ? (m.short || '작업 중') : pick(['집중 중', '정리 중', '다음 보고 준비']);
        } else if (c.state === 'idle') {
          b = null;   // 휴식 중에는 말풍선 없이 Zzz·☕로만 표시
        } else if (c.state === 'error') {
          b = '팀오류 접수 · 조치 중';
        }
        if (b && (c.bubble !== b || c.bubbleA < .05)) {
          c.bubble = b; c.bubbleHold = 4.5 + Math.random() * 2;
        }
      }

      if (!c.path.length && c.dwell <= 0) {
        // 다음 행선지
        let target = null;
        if (c.state === 'active') {
          if (c.id === 'linda') {
            // 과장은 자기 자리 중심, 가끔 우체통·책상 옆 확인
            target = Math.random() < .28 ? [300, 476] : [c.home[0] + (Math.random() - .5) * 18, c.home[1] + 18];
          } else {
            target = pick([c.home, this.mailSpot(c), this.mailSpot(c), c.home, this.collabSpot(c), this.shelfSpot(c)]);
          }
          c.dwell = 2.4 + Math.random() * 3;
        } else if (c.state === 'working') {
          if (c.id === 'linda') {
            target = [c.home[0] + (Math.random() - .5) * 16, c.home[1] + (Math.random() - .5) * 10];
          } else if (Math.random() < .4) {
            target = pick([c.home, this.shelfSpot(c), this.mailSpot(c)]);
          } else {
            target = [c.home[0] + (Math.random() - .5) * 26, c.home[1] + (Math.random() - .5) * 12];
          }
          c.dwell = 5 + Math.random() * 6;
        } else if (c.state === 'idle') {
          target = pick([this.loungeSpot(c), this.loungeSpot(c), this.loungeSpot(c), this.coffeeSpot()]);
          c.dwell = 8 + Math.random() * 8;
        } else if (c.state === 'error') {
          target = c.home;
          c.dwell = 3 + Math.random() * 3;
        }
        if (target) this.goTo(c, target[0], target[1]);
      }
      c.headTop = c.y - 96;
    }

    mailSpot(c) {
      const off = { linda: 0, vooy: -46, cue: -16, keyring: 20, hark: 48, waffi: 34 }[c.id] || 0;
      return [392 + off, 566];
    }
    shelfSpot(c) {
      const spots = { linda: [330, 452], vooy: [588, 432], cue: [610, 424], keyring: [596, 438], hark: [620, 430], waffi: [600, 448] };
      return spots[c.id] || [600, 432];
    }
    collabSpot(c) {
      const others = this.chars.filter(o => o.id !== c.id && o.state === 'active');
      if (!others.length) return [340, 726];
      const o = pick(others);
      const lane = o.home[1] > 600 ? 726 : 560;
      return [clamp(o.home[0] + (c.home[0] < o.home[0] ? -54 : 54), 40, 720), lane];
    }
    loungeSpot(c) {
      const spots = { linda: [540, 790], vooy: [582, 792], cue: [622, 792], keyring: [662, 792], hark: [700, 792], waffi: [618, 770] };
      return spots[c.id] || [600, 792];
    }
    coffeeSpot() { return [700, 762]; }

    goTo(c, x, y) {
      // 길(레인)을 따라 이동
      const lane = y > 660 ? 726 : (c.y > 660 ? 726 : 560);
      const pts = [];
      if (Math.abs(c.y - lane) > 12) pts.push([c.x, lane]);
      if (Math.abs(c.x - x) > 6) pts.push([x, lane]);
      pts.push([x, y]);
      c.path = pts;
    }

    move(c, dt) {
      if (!c.path.length) { c.moving = false; return; }
      const [tx, ty] = c.path[0];
      const dx = tx - c.x, dy = ty - c.y;
      const d = Math.hypot(dx, dy);
      const speed = c.state === 'active' ? 90 : c.state === 'working' ? 62 : 46;
      if (d < 2.2) { c.path.shift(); if (!c.path.length) c.dwell = Math.max(c.dwell, .6); return; }
      const step = Math.min(d, speed * dt);
      c.x += dx / d * step;
      c.y += dy / d * step;
      c.moving = step > .05;
      if (Math.abs(dx) > 1.2) c.face = dx > 0 ? 1 : -1;
      c.dirUp = Math.abs(dy) > Math.abs(dx) * 2.2 && dy < 0;
      c.phase += dt * (c.state === 'active' ? 4.4 : 3.2);
      if (c.moving) c.dwell = Math.max(c.dwell, 0);
    }

    draw() {
      const ctx = this.ctx;
      const k = this.k || 1;
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(this.bg, 0, 0);

      // 벽면 동적 요소
      drawBoardLive(ctx, this.data, this.t);
      drawClockHands(ctx, this.t);

      // 연결선 (과장 ↔ 부하)
      this.drawLinks(ctx);

      // 가구 + 캐릭터 깊이 정렬
      const items = [];
      items.push({ y: 470, draw: () => drawManagerDesk(ctx, { x: 172, y: 470, w: 196 }, this.t) });
      items.push({ y: 540, draw: () => drawMailbox(ctx, 392, 540, this.t) });
      items.push({ y: 560, draw: () => drawServerRack(ctx, 700, 560, this.t) });
      items.push({
        y: 660, draw: () => drawWorkDesk(ctx, {
          x: 120, y: 660, w: 146, name: '브이', color: '#7a63e8', screen: '#e9e3ff', mug: '#cbb8ff', glow: false
        }, this.t)
      });
      items.push({
        y: 700, draw: () => drawWorkDesk(ctx, {
          x: 320, y: 700, w: 146, name: '큐', color: '#c47a12', screen: '#fff0d6', mug: '#f6cf9b', glow: true
        }, this.t)
      });
      items.push({
        y: 660, draw: () => drawWorkDesk(ctx, {
          x: 505, y: 660, w: 146, name: '키링', color: '#c94a72', screen: '#ffe6ef', mug: '#f7b8cd', glow: false
        }, this.t)
      });
      items.push({ y: 628, draw: () => drawStudio(ctx, this.t) });
      items.push({ y: 806, draw: () => drawSofa(ctx, 620, 806, 176, this.t) });
      items.push({ y: 748, draw: () => drawCoffeeCart(ctx, 734, 748, this.t) });
      items.push({ y: 336, draw: () => drawPlant(ctx, 38, 336, .95) });
      items.push({ y: 352, draw: () => drawPlant(ctx, 742, 352, 1.05) });

      this.chars.forEach(c => items.push({ y: c.y, draw: () => drawCharacter(ctx, c, this.t) }));
      items.sort((a, b) => a.y - b.y);
      items.forEach(it => it.draw());

      // 부유 먼지
      ctx.save();
      this.dust.forEach(d => {
        const y = ((d.y - this.t * 6 * d.sp) % (H - FLOOR) + (H - FLOOR)) % (H - FLOOR) + FLOOR;
        const a = .18 + .12 * Math.sin(this.t * 1.4 + d.ph);
        ctx.globalAlpha = a;
        ell(ctx, d.x + Math.sin(this.t * .6 + d.ph) * 6, y, d.r, d.r, '#fff6df');
      });
      ctx.restore();

      // 창문 빛살
      ctx.save();
      ctx.globalAlpha = .10;
      const g = ctx.createLinearGradient(60, 120, 420, 700);
      g.addColorStop(0, '#fff8d8'); g.addColorStop(1, 'rgba(255,248,216,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(40, 170); ctx.lineTo(240, 150); ctx.lineTo(470, 700); ctx.lineTo(150, 760);
      ctx.closePath(); ctx.fill();
      ctx.restore();

      // 말풍선 (맨 위) — 겹치면 우선순위 높은 쪽만
      this.chars.forEach(c => drawNameChip(ctx, c));
      const placed = [];
      const prio = { error: 3, active: 2, working: 1, idle: 0 };
      this.chars.slice().sort((a, b) => (prio[b.state] || 0) - (prio[a.state] || 0)).forEach(c => {
        const r = drawBubble(ctx, c, this.t, placed);
        if (r) placed.push(r);
      });

      // 은은한 비네트
      const vg = ctx.createRadialGradient(W / 2, H / 2, W * .38, W / 2, H / 2, W * .82);
      vg.addColorStop(0, 'rgba(60,40,20,0)'); vg.addColorStop(1, 'rgba(60,40,20,.16)');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    }

    drawLinks(ctx) {
      const d = this.data;
      if (!d || !d.directive || !d.directive.active) return;
      const boss = this.chars.find(c => c.id === 'linda');
      if (!boss) return;
      const t = this.t;
      this.chars.forEach(c => {
        if (c.id === 'linda') return;
        if (c.state !== 'active') return;
        const x1 = boss.x, y1 = boss.y - 62;
        const x2 = c.x, y2 = c.y - 62;
        const mx = (x1 + x2) / 2 + Math.sin(t * .8 + c.seed) * 14;
        const my = Math.min(y1, y2) - 46 + Math.cos(t * .7 + c.seed) * 8;
        ctx.save();
        ctx.globalAlpha = .26;
        ctx.strokeStyle = '#f2c14e';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 7]);
        ctx.lineDashOffset = -t * 26;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(mx, my, x2, y2);
        ctx.stroke();
        ctx.restore();
        // 빛 입자
        const p = (t * .55 + c.seed) % 1;
        const px = (1 - p) * (1 - p) * x1 + 2 * (1 - p) * p * mx + p * p * x2;
        const py = (1 - p) * (1 - p) * y1 + 2 * (1 - p) * p * my + p * p * y2;
        ctx.save(); ctx.globalAlpha = .8;
        star(ctx, px, py, 2.6, '#fff2b8');
        ctx.restore();
      });
    }
  }

  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  global.OfficeScene = OfficeScene;
  global.OfficeWorld = { W, H };
})(window);
