/* AI 오피스 — 2D 캔버스 장면 (따뜻한 오피스 + 3D 대두 SD 캐릭터)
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
  function shade(hex, amt) {
    const h = String(hex).replace('#', '');
    let r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    if (amt >= 0) { r += (255 - r) * amt; g += (255 - g) * amt; b += (255 - b) * amt; }
    else { r *= (1 + amt); g *= (1 + amt); b *= (1 + amt); }
    return 'rgb(' + Math.round(r) + ',' + Math.round(g) + ',' + Math.round(b) + ')';
  }
  function lin(ctx, x0, y0, x1, y1, stops) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    const n = stops.length;
    for (let i = 0; i < n; i++) g.addColorStop(i / (n - 1), stops[i]);
    return g;
  }
  function starPath(ctx, cx, cy, r, inner) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rad = (i % 2) ? inner : r;
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }
  function sparkle(ctx, x, y, r, color) {
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x + r * .24, y - r * .24, x + r, y);
    ctx.quadraticCurveTo(x + r * .24, y + r * .24, x, y + r);
    ctx.quadraticCurveTo(x - r * .24, y + r * .24, x - r, y);
    ctx.quadraticCurveTo(x - r * .24, y - r * .24, x, y - r);
    ctx.fillStyle = color; ctx.fill();
  }
  function ball3d(ctx, cx, cy, r, color) {
    const g = ctx.createRadialGradient(cx - r * .35, cy - r * .4, r * .08, cx, cy, r * 1.1);
    g.addColorStop(0, shade(color, .65));
    g.addColorStop(.5, color);
    g.addColorStop(1, shade(color, -.3));
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fillStyle = g; ctx.fill();
    ctx.save(); ctx.globalAlpha = .55;
    ell(ctx, cx - r * .3, cy - r * .36, r * .26, r * .2, '#fff');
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

    // 천장 펜던트 조명 (벽면 소품 뒤)
    drawPendant(ctx, 250, 300, 0);
    drawPendant(ctx, 470, 300, 1);
    drawPendant(ctx, 700, 300, 2);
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
    box(ctx, x - 31, y - 11, 62, 16, 3, '#f7f2e3', '#b99a6b', 1.5);
    ctx.fillStyle = color || '#6b4c2c';
    ctx.font = '800 11px ' + KFONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y - 2.6);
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
    box(ctx, d.x + d.w * .3 - 36, ty + 7, 72, 18, 3.5, '#f6d68a', '#b78b3c', 1.9);
    ctx.fillStyle = '#7a4d12'; ctx.font = '800 12px ' + KFONT;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('과장 린다', d.x + d.w * .3, ty + 16);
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
    box(ctx, x - 28, y - 77, 56, 17, 3.5, '#f7f2e3', '#b99a6b', 1.7);
    ctx.fillStyle = '#8a5a24'; ctx.font = '800 11.5px ' + KFONT;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('우체통', x, y - 68.2);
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
  /* ---------- 캐릭터 (3D 대두 SD · 크리스마스) ---------- */
  const STYLES = {
    linda: { skin: '#ffe2c9', hair: '#2f7d6b', hair2: '#1b5145', cloth: '#f7fcf8', accent: '#2f9e6f', style: 'bob', hat: 'santa', hatColor: '#dd4038', prop: 'clipboard', glasses: true },
    vooy: { skin: '#ffe2c9', hair: '#7b62e8', hair2: '#4e38a6', cloth: '#f8f5ff', accent: '#8b7bf7', style: 'twin', hat: 'santa', hatColor: '#7a5ce8', prop: 'magnifier', glasses: true },
    cue: { skin: '#ffdcc0', hair: '#5c4229', hair2: '#38250f', cloth: '#fff8ee', accent: '#e0902f', style: 'spiky', hat: 'reindeer', prop: 'headset' },
    keyring: { skin: '#ffe6d3', hair: '#f0618c', hair2: '#b93c63', cloth: '#fff6fa', accent: '#e0568a', style: 'pony', hat: 'santa', hatColor: '#e0568a', prop: 'key' },
    hark: { skin: '#ffdcc0', hair: '#2b3a55', hair2: '#151f31', cloth: '#f2f7ff', accent: '#3d7fd0', style: 'short', hat: 'santa', hatColor: '#3d7fd0', prop: 'wrench' },
    waffi: { skin: '#ffe9d8', hair: '#f2c14e', hair2: '#c4932a', cloth: '#fffaf0', accent: '#d9a63a', style: 'long', hat: 'reindeer', prop: 'clapper', rudolph: true },
    gemini: { skin: '#ffe6d2', hair: '#5c8bf6', hair2: '#8a5cf5', cloth: '#f5f7ff', accent: '#6b6cf0', style: 'wave', hat: 'santa', hatColor: '#5f6bf2', prop: 'sparkle', pin: '#fff2a8' },
    grok: { skin: '#ffdcc0', hair: '#232833', hair2: '#0e1016', cloth: '#eef1f6', accent: '#3f4a5a', style: 'short', hat: 'santa', hatColor: '#2b3340', prop: 'magnifier' },
    gpt: { skin: '#ffe6d2', hair: '#0f7c5f', hair2: '#0a5741', cloth: '#f2fbf7', accent: '#10a37f', style: 'bob', hat: 'reindeer', prop: 'clipboard', glasses: true },
    manus: { skin: '#ffe2c9', hair: '#a8562a', hair2: '#743416', cloth: '#fff6ef', accent: '#b4622a', style: 'wave', hat: 'santa', hatColor: '#c9702f', prop: 'sparkle', pin: '#ffd9a8' }
  };

  const STATE_COLOR = { active: '#2f9e6f', working: '#3d7fd0', idle: '#9b968c', error: '#d9534f' };

  /* 기준 머리 반지름(깊이 배율 1 기준). 전체 키 ≈ 2.86R + 모자 */
  const CH_R = 27;
  function perspOf(y) { return clamp(0.92 + (y - 420) * 0.00038, 0.88, 1.06); }
  function headTopOf(c) { return c.y - CH_R * 2.86 * perspOf(c.y) - CH_R * 0.9 * perspOf(c.y); }

  function drawBackHair(ctx, st, x, cy, r, dir) {
    const g = ctx.createLinearGradient(x - r, cy - r, x + r, cy + r * 1.4);
    g.addColorStop(0, shade(st.hair, .12));
    g.addColorStop(.6, st.hair);
    g.addColorStop(1, shade(st.hair2, -.1));
    ctx.fillStyle = g;
    if (st.style === 'long') {
      ctx.beginPath();
      ctx.moveTo(x - r * 1.0, cy - r * .15);
      ctx.quadraticCurveTo(x - r * 1.34, cy + r * .9, x - r * .92, cy + r * 1.48);
      ctx.lineTo(x + r * .92, cy + r * 1.48);
      ctx.quadraticCurveTo(x + r * 1.34, cy + r * .9, x + r * 1.0, cy - r * .15);
      ctx.closePath(); ctx.fill();
    } else if (st.style === 'bob') {
      ctx.beginPath(); ctx.ellipse(x, cy + r * .16, r * 1.1, r * 1.04, 0, 0, TAU); ctx.fill();
    } else if (st.style === 'pony') {
      ell(ctx, x - dir * r * 1.02, cy + r * .48, r * .36, r * .66, g);
    } else if (st.style === 'twin') {
      ell(ctx, x - r * 1.02, cy + r * .04, r * .36, r * .36, g);
      ell(ctx, x + r * 1.02, cy + r * .04, r * .36, r * .36, g);
    } else if (st.style === 'wave') {
      ctx.beginPath();
      ctx.moveTo(x - r * 1.03, cy - r * .1);
      ctx.quadraticCurveTo(x - r * 1.26, cy + r * .92, x - r * .84, cy + r * 1.2);
      ctx.quadraticCurveTo(x, cy + r * 1.4, x + r * .84, cy + r * 1.2);
      ctx.quadraticCurveTo(x + r * 1.26, cy + r * .92, x + r * 1.03, cy - r * .1);
      ctx.closePath(); ctx.fill();
    }
  }

  function drawHairFront(ctx, st, x, cy, r, dir) {
    const g = ctx.createLinearGradient(x - r, cy - r, x + r, cy + r * .4);
    g.addColorStop(0, shade(st.hair, .3));
    g.addColorStop(.45, st.hair);
    g.addColorStop(1, shade(st.hair2, -.05));
    ctx.fillStyle = g;

    ctx.beginPath();
    ctx.arc(x, cy, r * 1.01, Math.PI, TAU);
    ctx.quadraticCurveTo(x + r * .97, cy - r * .1, x + r * .74, cy - r * .18);
    ctx.quadraticCurveTo(x + r * .44, cy - r * .32, x + r * .12, cy - r * .22);
    ctx.quadraticCurveTo(x, cy - r * .18, x - r * .12, cy - r * .22);
    ctx.quadraticCurveTo(x - r * .44, cy - r * .32, x - r * .74, cy - r * .18);
    ctx.quadraticCurveTo(x - r * .97, cy - r * .1, x - r * 1.01, cy);
    ctx.closePath(); ctx.fill();

    if (st.style === 'bob') {
      [-1, 1].forEach(s => {
        ctx.beginPath();
        ctx.moveTo(x + s * r * 1.01, cy - r * .2);
        ctx.quadraticCurveTo(x + s * r * 1.14, cy + r * .4, x + s * r * .88, cy + r * .72);
        ctx.quadraticCurveTo(x + s * r * .72, cy + r * .4, x + s * r * .66, cy - r * .05);
        ctx.closePath(); ctx.fill();
      });
    } else if (st.style === 'long') {
      [-1, 1].forEach(s => {
        ctx.beginPath();
        ctx.moveTo(x + s * r * 1.0, cy - r * .25);
        ctx.quadraticCurveTo(x + s * r * 1.16, cy + r * .5, x + s * r * .95, cy + r * .95);
        ctx.quadraticCurveTo(x + s * r * .7, cy + r * .5, x + s * r * .62, cy - r * .05);
        ctx.closePath(); ctx.fill();
      });
    } else if (st.style === 'twin') {
      [-1, 1].forEach(s => {
        const bx = x + s * r * 1.02, by = cy + r * .04;
        ball3d(ctx, bx, by, r * .34, st.hair);
        ctx.fillStyle = '#f2c14e';
        ctx.fillRect(bx - r * .12, by - r * .42, r * .24, r * .12);
        ctx.fillStyle = g;
      });
    } else if (st.style === 'spiky') {
      ctx.fillStyle = st.hair2;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(x + i * r * .36 - r * .18, cy - r * .82);
        ctx.lineTo(x + i * r * .4 + dir * r * .1, cy - r * 1.3 + Math.abs(i) * r * .1);
        ctx.lineTo(x + i * r * .36 + r * .18, cy - r * .82);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = g;
    } else if (st.style === 'pony') {
      ctx.strokeStyle = '#f2a53c'; ctx.lineWidth = Math.max(1, r * .1);
      ctx.beginPath(); ctx.moveTo(x - dir * r * .86, cy - r * .24); ctx.lineTo(x - dir * r * 1.06, cy - r * .16); ctx.stroke();
    } else if (st.style === 'wave') {
      [-1, 1].forEach(s => {
        ctx.beginPath();
        ctx.moveTo(x + s * r * 1.02, cy - r * .22);
        ctx.quadraticCurveTo(x + s * r * 1.32, cy + r * .32, x + s * r * 1.02, cy + r * .82);
        ctx.quadraticCurveTo(x + s * r * .76, cy + r * .34, x + s * r * .64, cy - r * .04);
        ctx.closePath(); ctx.fill();
      });
    }

    /* 머리카락 광택 */
    ctx.save();
    ctx.globalAlpha = .28; ctx.strokeStyle = '#fff'; ctx.lineWidth = r * .1; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x - r * .36, cy - r * .14, r * .6, Math.PI * 1.12, Math.PI * 1.44);
    ctx.stroke();
    ctx.restore();
  }

  function drawSantaHat(ctx, x, cy, r, dir, color) {
    const bandY = cy - r * .74;
    const tipX = x + dir * r * .6, tipY = cy - r * 1.78;
    const hg = ctx.createLinearGradient(x - r * .9, cy - r * 1.7, x + r * .9, bandY);
    hg.addColorStop(0, shade(color, .35));
    hg.addColorStop(.45, color);
    hg.addColorStop(1, shade(color, -.3));
    ctx.beginPath();
    ctx.moveTo(x - r * .88, bandY + r * .12);
    ctx.quadraticCurveTo(x - r * .72, cy - r * 1.55, tipX, tipY);
    ctx.quadraticCurveTo(x + r * .18, cy - r * 1.18, x + r * .88, bandY + r * .12);
    ctx.closePath();
    ctx.fillStyle = hg; ctx.fill();
    /* 주름 그림자 */
    ctx.save(); ctx.globalAlpha = .18; ctx.strokeStyle = shade(color, -.5); ctx.lineWidth = r * .09;
    ctx.beginPath();
    ctx.moveTo(x - r * .2, cy - r * .9);
    ctx.quadraticCurveTo(x + dir * r * .1, cy - r * 1.3, x + dir * r * .42, cy - r * 1.55);
    ctx.stroke(); ctx.restore();

    /* 흰 밴드 */
    const bg = ctx.createLinearGradient(0, bandY - r * .2, 0, bandY + r * .22);
    bg.addColorStop(0, '#ffffff'); bg.addColorStop(.6, '#f6f2ea'); bg.addColorStop(1, '#ddd7cc');
    box(ctx, x - r * 1.0, bandY - r * .17, r * 2.0, r * .36, r * .18, bg);
    for (let i = 0; i < 5; i++) {
      ell(ctx, x - r * .8 + i * r * .4, bandY + r * .13, r * .15, r * .12, '#f7f4ee');
    }
    /* 폼폼 */
    ball3d(ctx, tipX, tipY, r * .24, '#fbf8f2');
  }

  function drawAntlers(ctx, x, cy, r) {
    ctx.lineCap = 'round';
    const saved = ctx.strokeStyle;
    [-1, 1].forEach(s => {
      ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = r * .12;
      ctx.beginPath();
      ctx.moveTo(x + s * r * .42, cy - r * .86);
      ctx.quadraticCurveTo(x + s * r * .78, cy - r * 1.3, x + s * r * .56, cy - r * 1.66);
      ctx.stroke();
      ctx.lineWidth = r * .09;
      ctx.beginPath(); ctx.moveTo(x + s * r * .62, cy - r * 1.18); ctx.lineTo(x + s * r * .94, cy - r * 1.26); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + s * r * .58, cy - r * 1.48); ctx.lineTo(x + s * r * .82, cy - r * 1.62); ctx.stroke();
      ell(ctx, x + s * r * .94, cy - r * 1.26, r * .08, r * .08, '#fffdf6');
      ell(ctx, x + s * r * .82, cy - r * 1.62, r * .07, r * .07, '#fffdf6');
    });
    ctx.strokeStyle = saved;
  }

  function drawHeadset(ctx, x, cy, r, accent) {
    ctx.strokeStyle = '#3d4753'; ctx.lineWidth = r * .12;
    ctx.beginPath(); ctx.arc(x, cy, r * 1.04, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    box(ctx, x - r * 1.16, cy - r * .08, r * .3, r * .46, r * .12, '#4d5866', '#2b333d', 1);
    box(ctx, x + r * .86, cy - r * .08, r * .3, r * .46, r * .12, '#4d5866', '#2b333d', 1);
    ctx.strokeStyle = '#3d4753'; ctx.lineWidth = r * .07;
    ctx.beginPath();
    ctx.moveTo(x - r * 1.06, cy + r * .34);
    ctx.quadraticCurveTo(x - r * .78, cy + r * .78, x - r * .4, cy + r * .58);
    ctx.stroke();
    ell(ctx, x - r * .38, cy + r * .58, r * .1, r * .1, accent);
  }

  function drawProp(ctx, st, x, cy, r, dir, t) {
    const px = x + dir * (r * 1.02), py = cy + r * 1.18;
    ctx.save();
    if (st.prop === 'clipboard') {
      ctx.translate(px, py); ctx.rotate(dir * -.14);
      box(ctx, -r * .32, -r * .42, r * .64, r * .82, 2, '#c08b46', '#8d5a25', 1);
      box(ctx, -r * .25, -r * .34, r * .5, r * .64, 1.4, '#fffdf6');
      ctx.strokeStyle = '#b3c3ce'; ctx.lineWidth = .8;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath(); ctx.moveTo(-r * .17, -r * .18 + i * r * .16); ctx.lineTo(r * .17, -r * .18 + i * r * .16); ctx.stroke();
      }
      ctx.fillStyle = '#8d5a25'; ctx.fillRect(-r * .12, -r * .48, r * .24, r * .12);
    } else if (st.prop === 'magnifier') {
      ctx.translate(px, py); ctx.rotate(dir * .2);
      ctx.strokeStyle = '#8d5a25'; ctx.lineWidth = r * .12; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, r * .34); ctx.lineTo(r * .16, r * .62); ctx.stroke();
      ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = r * .13;
      ctx.beginPath(); ctx.arc(0, 0, r * .3, 0, TAU); ctx.stroke();
      ctx.save(); ctx.globalAlpha = .5;
      ell(ctx, 0, 0, r * .26, r * .26, 'rgba(190,230,255,.85)'); ctx.restore();
    } else if (st.prop === 'key') {
      ctx.translate(px, py);
      ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(0, -r * .1, r * .16, 0, TAU); ctx.stroke();
      ctx.strokeStyle = '#b0b7bf'; ctx.lineWidth = r * .09;
      ctx.beginPath(); ctx.moveTo(0, r * .06); ctx.lineTo(0, r * .42); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, r * .34); ctx.lineTo(r * .14, r * .34); ctx.stroke();
    } else if (st.prop === 'wrench') {
      ctx.translate(px, py); ctx.rotate(dir * .3);
      ctx.strokeStyle = '#9aa6b5'; ctx.lineWidth = r * .11; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -r * .1); ctx.lineTo(0, r * .42); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -r * .16, r * .16, .6, TAU - .6); ctx.stroke();
    } else if (st.prop === 'clapper') {
      ctx.translate(px, py); ctx.rotate(dir * -.16);
      box(ctx, -r * .3, -r * .24, r * .6, r * .46, 2, '#2b333c', '#1b2027', 1);
      ctx.fillStyle = '#f7f2e3'; ctx.fillRect(-r * .3, -r * .24, r * .6, r * .11);
    } else if (st.prop === 'sparkle') {
      ctx.translate(px, py); ctx.rotate(dir * -.12);
      ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = Math.max(1, r * .075); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, r * .42); ctx.lineTo(0, -r * .04); ctx.stroke();
      star(ctx, 0, -r * .3, r * .28, '#7ea8ff');
      star(ctx, 0, -r * .3, r * .13, '#fffdf4');
      ctx.save(); ctx.globalAlpha = .85;
      star(ctx, dir * r * .3, -r * .06, r * .1, '#c9b8ff');
      ctx.restore();
    }
    ctx.restore();
  }

  function drawEffects(ctx, c, t, x, headCY, r) {
    const top = headCY - r * 1.2;
    if (c.state === 'idle') {
      ctx.save();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (let i = 0; i < 3; i++) {
        const p = ((t * .42 + i * .33) % 1);
        ctx.globalAlpha = (1 - p) * .8;
        ctx.font = '700 ' + (7 + i * 2) + 'px ' + KFONT;
        ctx.fillStyle = '#7d6a55';
        ctx.fillText('Z', x + r * .7 + p * r * .7 + Math.sin(t + i) * 1.4, top - p * r * 1.1);
      }
      ctx.restore();
    } else if (c.state === 'working') {
      ctx.save();
      ctx.globalAlpha = .55 + .2 * Math.sin(t * 5);
      ctx.fillStyle = '#3d7fd0';
      for (let k = 0; k < 3; k++) {
        ctx.beginPath(); ctx.arc(x + r * .78 + k * r * .24, top + r * .5, 1.3, 0, TAU); ctx.fill();
      }
      ctx.restore();
    } else if (c.state === 'error') {
      const pp = (t * 1.4) % 1;
      ctx.save();
      ctx.globalAlpha = .9 - pp * .5;
      ctx.fillStyle = '#d9534f';
      ctx.beginPath(); ctx.arc(x + r * .9, top + r * .3 - pp * r * .5, r * .34, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '800 ' + (r * .42) + 'px ' + KFONT;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('!', x + r * .9, top + r * .32 - pp * r * .5);
      ctx.restore();
    } else if (c.state === 'active') {
      for (let s = 0; s < 2; s++) {
        const q = ((t * .8 + s * .5 + c.seed) % 1);
        const sx = x + (s ? r * 1.1 : -r * 1.1) + Math.sin(t * 2.4 + s) * 2;
        const sy = headCY - r * .5 - q * r * 1.3;
        ctx.save(); ctx.globalAlpha = (1 - q) * .9;
        sparkle(ctx, sx, sy, r * (.2 - q * .08), s ? '#ffd98a' : '#ffffff');
        ctx.restore();
      }
    }
    if (c.burst > 0) {
      const bp = 1 - c.burst;
      ctx.save(); ctx.globalAlpha = c.burst * .9;
      ctx.strokeStyle = '#f0b64a'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(x, headCY, r * 1.2 + bp * r * 1.1, 0, TAU); ctx.stroke();
      sparkle(ctx, x, headCY - r * 1.5 - bp * r * .8, r * .3, '#ffe6a8');
      ctx.restore();
    }
  }

  /* 3D 대두(SD) 캐릭터 — c.x/c.y는 발 위치 */
  function drawChibi(ctx, c, t) {
    const st = STYLES[c.id] || STYLES.linda;
    const R = CH_R * perspOf(c.y);
    const x = c.x, gy = c.y;
    const hop = c.hop || 0;
    const wp = (c.walkPhase != null ? c.walkPhase : c.phase) || 0;
    const bob = c.moving ? -Math.abs(Math.sin(wp * 2)) * 2.4 : Math.sin(t * 1.7 + c.seed) * .9;
    const feetY = gy - hop + bob;
    const dir = c.face >= 0 ? 1 : -1;

    /* 바닥 그림자 */
    const sa = clamp(.30 - hop * .02, .1, .3);
    const sg = ctx.createRadialGradient(x, gy + 1, 1, x, gy + 1, R * 1.32);
    sg.addColorStop(0, 'rgba(74,48,22,' + sa.toFixed(3) + ')');
    sg.addColorStop(.6, 'rgba(74,48,22,' + (sa * .55).toFixed(3) + ')');
    sg.addColorStop(1, 'rgba(74,48,22,0)');
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.ellipse(x, gy + 1, R * 1.32, R * .4, 0, 0, TAU); ctx.fill();

    /* 상태 링 */
    const sc = STATE_COLOR[c.state] || '#a09a8e';
    const pulse = c.state === 'active' ? (.26 + .14 * Math.sin(t * 3.4)) : (c.state === 'error' ? .45 : .18);
    ctx.save();
    ctx.globalAlpha = pulse; ctx.strokeStyle = sc; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.ellipse(x, gy + 2, R * .96, R * .26, 0, 0, TAU); ctx.stroke();
    ctx.restore();

    if (c.selected) {
      ctx.save();
      ctx.globalAlpha = .5 + .2 * Math.sin(t * 4);
      ctx.strokeStyle = '#f0b64a'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.ellipse(x, gy + 2, R * 1.26, R * .44, 0, 0, TAU); ctx.stroke();
      ctx.restore();
    }

    const legH = R * .34;
    const bodyH = R * .86;
    const hw = R * .46;
    const bodyBottom = feetY - legH;
    const bodyTop = bodyBottom - bodyH;
    const headR = R;
    const headCY = bodyTop - headR * .66;

    /* 다리 */
    const swing = c.moving ? Math.sin(wp * 2.2) * 2.6 : 0;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#46536a'; ctx.lineWidth = R * .25;
    ctx.beginPath(); ctx.moveTo(x - hw * .55, bodyBottom - 2); ctx.lineTo(x - hw * .55 + swing, feetY - R * .12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + hw * .55, bodyBottom - 2); ctx.lineTo(x + hw * .55 - swing, feetY - R * .12); ctx.stroke();
    const shoeG = lin(ctx, 0, feetY - R * .22, 0, feetY, ['#4d5868', '#2a313c']);
    ell(ctx, x - hw * .55 + swing, feetY - R * .09, R * .19, R * .11, shoeG);
    ell(ctx, x + hw * .55 - swing, feetY - R * .09, R * .19, R * .11, shoeG);

    /* 몸통 */
    ctx.beginPath();
    ctx.moveTo(x - hw * .9, bodyTop + R * .05);
    ctx.quadraticCurveTo(x - hw, bodyTop + R * .12, x - hw, bodyTop + R * .3);
    ctx.lineTo(x - hw * 1.04, bodyBottom - R * .1);
    ctx.quadraticCurveTo(x - hw * 1.04, bodyBottom, x - hw * .68, bodyBottom);
    ctx.lineTo(x + hw * .68, bodyBottom);
    ctx.quadraticCurveTo(x + hw * 1.04, bodyBottom, x + hw * 1.04, bodyBottom - R * .1);
    ctx.lineTo(x + hw, bodyTop + R * .3);
    ctx.quadraticCurveTo(x + hw, bodyTop + R * .12, x + hw * .9, bodyTop + R * .05);
    ctx.closePath();
    const bodyG = ctx.createLinearGradient(x - hw, bodyTop, x + hw, bodyBottom);
    bodyG.addColorStop(0, '#ffffff');
    bodyG.addColorStop(.38, st.cloth);
    bodyG.addColorStop(1, shade(st.cloth, -.14));
    ctx.fillStyle = bodyG; ctx.fill();
    ctx.strokeStyle = 'rgba(130,100,70,.22)'; ctx.lineWidth = .9; ctx.stroke();
    ctx.save(); ctx.globalAlpha = .5;
    ell(ctx, x - hw * .42, bodyTop + bodyH * .33, hw * .26, bodyH * .3, 'rgba(255,255,255,.9)');
    ctx.restore();
    ctx.save(); ctx.globalAlpha = .12;
    ell(ctx, x + hw * .62, bodyTop + bodyH * .6, hw * .3, bodyH * .42, '#4a2f14');
    ctx.restore();

    /* 팔 */
    const armY = bodyTop + R * .32;
    const lift = c.state === 'active' ? Math.sin(t * 3 + c.seed) * R * .16
      : (c.state === 'working' ? Math.sin(t * 8 + c.seed) * R * .07 : 0);
    ctx.strokeStyle = st.cloth; ctx.lineWidth = R * .23;
    ctx.beginPath(); ctx.moveTo(x - hw, armY); ctx.lineTo(x - hw - R * .17, armY + R * .34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + hw, armY); ctx.lineTo(x + hw + R * .17, armY + R * .3 - lift); ctx.stroke();
    const gloveG = ctx.createRadialGradient(x - hw - R * .24, armY + R * .28, 1, x - hw - R * .17, armY + R * .36, R * .17);
    gloveG.addColorStop(0, shade(st.accent, .42));
    gloveG.addColorStop(1, shade(st.accent, -.16));
    ell(ctx, x - hw - R * .17, armY + R * .36, R * .15, R * .15, gloveG);
    ell(ctx, x + hw + R * .17, armY + R * .32 - lift, R * .15, R * .15, gloveG);

    /* 목도리 */
    const scarfY = bodyTop + R * .36;
    const scarfG = ctx.createLinearGradient(x, scarfY - R * .2, x, scarfY + R * .34);
    scarfG.addColorStop(0, shade(st.accent, .38));
    scarfG.addColorStop(.55, st.accent);
    scarfG.addColorStop(1, shade(st.accent, -.2));
    box(ctx, x - hw * 1.0, scarfY - R * .12, hw * 2.0, R * .26, R * .12, scarfG);
    ctx.save();
    ctx.translate(x + dir * hw * .6, scarfY + R * .1);
    ctx.rotate(dir * .12);
    box(ctx, -R * .1, 0, R * .26, R * .4, R * .1, scarfG);
    ctx.restore();

    /* 뒷머리 */
    drawBackHair(ctx, st, x, headCY, headR, dir);
    /* 귀 */
    const earC = shade(st.skin, -.08);
    ell(ctx, x - headR * .96, headCY + headR * .12, headR * .17, headR * .21, earC);
    ell(ctx, x + headR * .96, headCY + headR * .12, headR * .17, headR * .21, earC);

    /* 얼굴 */
    const faceG = ctx.createRadialGradient(x - headR * .34, headCY - headR * .4, headR * .1, x, headCY, headR * 1.14);
    faceG.addColorStop(0, '#fff8f0');
    faceG.addColorStop(.38, shade(st.skin, .16));
    faceG.addColorStop(.78, st.skin);
    faceG.addColorStop(1, shade(st.skin, -.24));
    ctx.beginPath(); ctx.ellipse(x, headCY, headR, headR * .99, 0, 0, TAU);
    ctx.fillStyle = faceG; ctx.fill();
    ctx.save(); ctx.globalAlpha = .45;
    ell(ctx, x - headR * .38, headCY - headR * .44, headR * .28, headR * .16, '#fff');
    ctx.restore();

    /* 눈 */
    const eo = headR * .37, ey = headCY + headR * .06;
    const erx = headR * .2, ery = headR * .25;
    const blink = c.blink > 0;
    [-1, 1].forEach(s => {
      const ex = x + s * eo;
      if (blink) {
        ctx.strokeStyle = '#33241f'; ctx.lineWidth = headR * .09; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(ex - erx * .9, ey); ctx.quadraticCurveTo(ex, ey + erx * .5, ex + erx * .9, ey); ctx.stroke();
      } else {
        const eg = ctx.createRadialGradient(ex - erx * .3, ey - ery * .4, erx * .08, ex, ey, ery * 1.2);
        eg.addColorStop(0, '#6b4a3e');
        eg.addColorStop(.5, '#33241f');
        eg.addColorStop(1, '#1b1210');
        ctx.beginPath(); ctx.ellipse(ex, ey, erx, ery, 0, 0, TAU); ctx.fillStyle = eg; ctx.fill();
        ell(ctx, ex - erx * .3, ey - ery * .42, erx * .42, ery * .34, 'rgba(255,255,255,.95)');
        ell(ctx, ex + erx * .32, ey + ery * .42, erx * .2, ery * .16, 'rgba(255,255,255,.8)');
      }
      ctx.strokeStyle = 'rgba(40,28,24,.55)'; ctx.lineWidth = headR * .055; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(ex, ey + erx * .15, erx * 1.25, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
    });

    /* 볼터치 */
    ctx.save(); ctx.globalAlpha = .4;
    ell(ctx, x - headR * .62, headCY + headR * .4, headR * .2, headR * .115, '#ff9b9b');
    ell(ctx, x + headR * .62, headCY + headR * .4, headR * .2, headR * .115, '#ff9b9b');
    ctx.restore();

    /* 코 */
    if (st.rudolph) {
      const ng = ctx.createRadialGradient(x - headR * .05, headCY + headR * .27, 1, x, headCY + headR * .33, headR * .17);
      ng.addColorStop(0, '#ff8d7e'); ng.addColorStop(1, '#c62f2a');
      ell(ctx, x, headCY + headR * .32, headR * .16, headR * .14, ng);
      ell(ctx, x - headR * .05, headCY + headR * .27, headR * .05, headR * .04, 'rgba(255,255,255,.8)');
    } else {
      ell(ctx, x, headCY + headR * .3, headR * .055, headR * .04, shade(st.skin, -.16));
    }

    /* 입 */
    ctx.strokeStyle = '#b0615a'; ctx.lineWidth = Math.max(.9, headR * .07); ctx.lineCap = 'round';
    const my = headCY + headR * (st.rudolph ? .57 : .5);
    ctx.beginPath();
    if (c.state === 'idle') { ctx.moveTo(x - headR * .1, my); ctx.lineTo(x + headR * .1, my); }
    else if (c.state === 'active') { ctx.arc(x, my - headR * .12, headR * .15, .12 * Math.PI, .88 * Math.PI); }
    else { ctx.arc(x, my - headR * .14, headR * .13, .22 * Math.PI, .78 * Math.PI); }
    ctx.stroke();

    /* 안경 */
    if (st.glasses) {
      ctx.strokeStyle = 'rgba(80,60,45,.38)'; ctx.lineWidth = Math.max(.7, headR * .045);
      ctx.beginPath(); ctx.arc(x - eo, ey, erx * 1.55, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.arc(x + eo, ey, erx * 1.55, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - eo + erx * 1.55, ey); ctx.lineTo(x + eo - erx * 1.55, ey); ctx.stroke();
    }

    /* 앞머리 */
    drawHairFront(ctx, st, x, headCY, headR, dir);

    /* 헤어 핀 (제미나이 ✨) */
    if (st.pin) {
      ctx.save(); ctx.globalAlpha = .95;
      star(ctx, x + dir * headR * .74, headCY - headR * .46, headR * .17, st.pin);
      star(ctx, x + dir * headR * .74, headCY - headR * .46, headR * .09, '#7ea8ff');
      ctx.restore();
    }

    /* 크리스마스 포인트 */
    if (st.hat === 'santa') drawSantaHat(ctx, x, headCY, headR, dir, st.hatColor);
    else if (st.hat === 'reindeer') drawAntlers(ctx, x, headCY, headR);

    /* 헤드셋(큐) */
    if (st.prop === 'headset') drawHeadset(ctx, x, headCY, headR, st.accent);

    /* 손 소품 */
    drawProp(ctx, st, x, headCY, headR, dir, t);

    /* 상태 이펙트 */
    drawEffects(ctx, c, t, x, headCY, headR);
  }

  /* 이름표 (가구에 가리지 않게 맨 위 패스에서) */
  function drawNameChip(ctx, c, placed) {
    const fs = 11;
    ctx.save();
    ctx.font = '800 ' + fs + 'px ' + KFONT;
    const tw = ctx.measureText(c.name).width;
    const w = tw + 22, h = 16;
    const x = clamp(c.x - w / 2, 3, W - w - 3);
    let y = c.y + 5;
    if (placed) {
      for (let att = 0; att < 2; att++) {
        let hit = false;
        for (let i = 0; i < placed.length; i++) {
          const p = placed[i];
          if (x < p.x + p.w + 3 && x + w + 3 > p.x && y < p.y + p.h + 2 && y + h + 2 > p.y) { hit = true; break; }
        }
        if (!hit) break;
        y -= h + 3;
      }
    }
    ctx.globalAlpha = .16;
    box(ctx, x + .8, y + 1.6, w, h, 8, '#3a2a18');
    ctx.globalAlpha = c.selected ? .99 : .93;
    const scol = c.selected ? '#e2a63c' : (STATE_COLOR[c.state] || '#b99a6b');
    box(ctx, x, y, w, h, 8, c.selected ? '#fff3c4' : 'rgba(255,252,244,.95)', scol, c.selected ? 1.9 : 1.3);
    ell(ctx, x + 6.5, y + h / 2, 2.3, 2.3, STATE_COLOR[c.state] || '#999');
    ctx.fillStyle = '#4a3524'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(c.name, x + 12, y + h / 2 + .4);
    ctx.restore();
    return { x: x, y: y, w: w, h: h };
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
    const maxW = 170, padX = 8, padY = 6, fs = 12.5;
    ctx.save();
    ctx.globalAlpha = c.bubbleA;
    ctx.font = '700 ' + fs + 'px ' + KFONT;
    const lines = wrapText(ctx, text, maxW - padX * 2, 2);
    let w = 0;
    lines.forEach(l => { w = Math.max(w, ctx.measureText(l).width); });
    w = Math.min(maxW, w + padX * 2);
    const h = lines.length * (fs + 2.6) + padY * 2;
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
    rr(ctx, bx, by, w, h, 10); ctx.fill(); ctx.stroke();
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
      ctx.fillText(l, bx + w / 2, by + padY + fs / 2 + i * (fs + 2.6));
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
    const act = (d && d.counts && d.counts.active) || 0;
    const rep = (d && d.counts && d.counts.reports24h) || 0;
    const total = (d && d.agents && d.agents.length) || 7;
    const errOn = !!(d && d.error && d.error.active);
    const dirOn = !!(d && d.directive && d.directive.active);
    const clock = (d && d.clock) || '--:--';
    ctx.save();
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';

    // 1줄: 표제 · 팀 이름 · 갱신 시각
    ctx.fillStyle = '#f6e7bd'; ctx.font = '800 14px ' + KFONT;
    ctx.fillText('OFFICE STATUS', x, y + 10);
    ctx.textAlign = 'left';

    // 2줄: 가동 인원 · 오늘 보고
    ctx.fillStyle = '#8fe0b8'; ctx.font = '800 30px ' + KFONT;
    ctx.fillText(String(act), x, y + 44);
    const aw = ctx.measureText(String(act)).width;
    ctx.font = '700 12px ' + KFONT; ctx.fillStyle = 'rgba(246,231,189,.85)';
    ctx.fillText('/ ' + total + ' 가동', x + aw + 5, y + 44);

    ctx.textAlign = 'right';
    ctx.font = '800 12.5px ' + KFONT; ctx.fillStyle = '#f6e7bd';
    ctx.fillText('오늘 보고', x + w, y + 18);
    ctx.font = '700 12px ' + KFONT; ctx.fillStyle = 'rgba(246,231,189,.8)';
    ctx.fillText('건', x + w, y + 46);
    ctx.font = '800 24px ' + KFONT; ctx.fillStyle = '#ffd98a';
    ctx.fillText(String(rep), x + w - 15, y + 46);
    ctx.textAlign = 'left';

    // 분필 밑줄
    ctx.strokeStyle = 'rgba(246,231,189,.26)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, y + 56); ctx.lineTo(x + w, y + 56); ctx.stroke();

    // 3줄: 팀지시 · 팀오류
    ctx.font = '700 12px ' + KFONT;
    ctx.fillStyle = dirOn ? '#9ad0ff' : 'rgba(246,231,189,.5)';
    const dirTxt = dirOn ? '● 팀지시 가동' : '○ 팀지시 대기';
    ctx.fillText(dirTxt, x, y + 78);
    const dw = ctx.measureText(dirTxt).width;
    ctx.fillStyle = errOn ? '#ff9b96' : 'rgba(246,231,189,.5)';
    ctx.fillText(errOn ? '● 팀오류 감지' : '○ 오류 없음', x + dw + 12, y + 78);
    ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(246,231,189,.72)'; ctx.font = '700 11.5px ' + KFONT;
    ctx.fillText(clock, x + w, y + 78);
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
          const dx = px - c.x, dy = py - (c.y - 42);
          const d = Math.hypot(dx * .8, dy);
          if (d < 50 && d < bd) { bd = d; best = c; }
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
        waffi: { home: [150, 800], lane: 726 },
        gemini: { home: [540, 486], lane: 560 },
        grok: { home: [300, 430], lane: 560 },
        gpt: { home: [430, 442], lane: 560 },
        manus: { home: [662, 470], lane: 560 }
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
            walkPhase: 0, hop: 0, jumpT: null, blink: 0, blinkT: 1 + Math.random() * 3,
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
        c.blinkT = (c.blinkT || 0) - dt;
        if (c.blinkT <= 0) { c.blink = .14; c.blinkT = 2.2 + Math.random() * 3.4; }
        if (c.blink > 0) c.blink -= dt;
        // 가동 중이면 가끔 깡충
        if (c.jumpT != null) {
          c.jumpT += dt / .6;
          if (c.jumpT >= 1) { c.jumpT = null; c.hop = 0; }
          else c.hop = Math.sin(c.jumpT * Math.PI) * 7;
        } else if (c.state === 'active' && !c.moving && Math.random() < dt * .35) {
          c.jumpT = 0;
        }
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
          if (d > 0.1 && d < 33) {
            const push = (33 - d) * 0.5;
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
      c.headTop = headTopOf(c);
    }

    mailSpot(c) {
      const off = { linda: 0, vooy: -46, cue: -16, keyring: 20, hark: 48, waffi: 34, gemini: 60, grok: -70, gpt: 70, manus: 86 }[c.id] || 0;
      return [392 + off, 566];
    }
    shelfSpot(c) {
      const spots = { linda: [330, 452], vooy: [588, 432], cue: [610, 424], keyring: [596, 438], hark: [620, 430], waffi: [600, 448], gemini: [552, 442], grok: [452, 430], gpt: [498, 424], manus: [512, 448] };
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
      const spots = { linda: [540, 790], vooy: [582, 792], cue: [622, 792], keyring: [662, 792], hark: [700, 792], waffi: [618, 770], gemini: [510, 788], grok: [470, 792], gpt: [430, 790], manus: [390, 788] };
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
      c.walkPhase = c.phase;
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

      this.chars.forEach(c => items.push({ y: c.y, draw: () => drawChibi(ctx, c, this.t) }));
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
      const chipRects = [];
      this.chars.forEach(c => { const r = drawNameChip(ctx, c, chipRects); if (r) chipRects.push(r); });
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
        const x1 = boss.x, y1 = boss.y - 72;
        const x2 = c.x, y2 = c.y - 72;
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
