/* AI 오피스 — 3D 대두(SD) 캐릭터 · 크리스마스 오피스
   세계 좌표 420 × 680 · 벽 y<220 · 바닥 y>=220. y가 클수록 앞(가까움). */
(function (global) {
  'use strict';

  var W = 420, H = 680, FLOOR = 220;
  var TAU = Math.PI * 2;
  var KFONT = '"Pretendard","Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif';

  /* ---------------- 기본 유틸 ---------------- */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rng(seed) {
    var s = (seed >>> 0) || 1;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }
  function rr(ctx, x, y, w, h, r) {
    var rad = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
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
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
  }
  function ell(ctx, x, y, rx, ry, fill) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(rx, 0.1), Math.max(ry, 0.1), 0, 0, TAU);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  }
  function shade(hex, amt) {
    var h = String(hex).replace('#', '');
    var r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    if (amt >= 0) { r += (255 - r) * amt; g += (255 - g) * amt; b += (255 - b) * amt; }
    else { r *= (1 + amt); g *= (1 + amt); b *= (1 + amt); }
    return 'rgb(' + Math.round(r) + ',' + Math.round(g) + ',' + Math.round(b) + ')';
  }
  function lin(ctx, x0, y0, x1, y1, stops) {
    var g = ctx.createLinearGradient(x0, y0, x1, y1);
    var n = stops.length;
    for (var i = 0; i < n; i++) g.addColorStop(i / (n - 1), stops[i]);
    return g;
  }
  function starPath(ctx, cx, cy, r, inner) {
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var rad = (i % 2) ? inner : r;
      var a = -Math.PI / 2 + i * Math.PI / 5;
      var px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }
  function sparkle(ctx, x, y, r, color) {
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x + r * 0.24, y - r * 0.24, x + r, y);
    ctx.quadraticCurveTo(x + r * 0.24, y + r * 0.24, x, y + r);
    ctx.quadraticCurveTo(x - r * 0.24, y + r * 0.24, x - r, y);
    ctx.quadraticCurveTo(x - r * 0.24, y - r * 0.24, x, y - r);
    ctx.fillStyle = color; ctx.fill();
  }
  function ball3d(ctx, cx, cy, r, color) {
    var g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.08, cx, cy, r * 1.1);
    g.addColorStop(0, shade(color, 0.65));
    g.addColorStop(0.5, color);
    g.addColorStop(1, shade(color, -0.3));
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fillStyle = g; ctx.fill();
    ctx.save(); ctx.globalAlpha = 0.55;
    ell(ctx, cx - r * 0.3, cy - r * 0.36, r * 0.26, r * 0.2, '#fff');
    ctx.restore();
  }

  /* ---------------- 배치 ---------------- */
  var WIN = { x: 14, y: 46, w: 86, h: 100 };
  var BOARD = { x: 118, y: 34, w: 192, h: 116 };
  var TREE = { x: 350, top: 118, base: 342 };
  var BULBS = [], TREE_LIGHTS = [], SNOW = [];

  var LAYOUT = {
    linda: [112, 410],
    vooy: [62, 492],
    cue: [170, 570],
    keyring: [256, 492],
    hark: [330, 570],
    waffi: [364, 418]
  };

  var STYLES = {
    linda: { skin: '#ffe2c9', hair: '#2f7d6b', hair2: '#1b5145', cloth: '#f7fcf8', accent: '#2f9e6f', style: 'bob', hat: 'santa', hatColor: '#dd4038', prop: 'clipboard', glasses: true },
    vooy: { skin: '#ffe2c9', hair: '#7b62e8', hair2: '#4e38a6', cloth: '#f8f5ff', accent: '#8b7bf7', style: 'twin', hat: 'santa', hatColor: '#7a5ce8', prop: 'magnifier', glasses: true },
    cue: { skin: '#ffdcc0', hair: '#5c4229', hair2: '#38250f', cloth: '#fff8ee', accent: '#e0902f', style: 'spiky', hat: 'reindeer', prop: 'headset' },
    keyring: { skin: '#ffe6d3', hair: '#f0618c', hair2: '#b93c63', cloth: '#fff6fa', accent: '#e0568a', style: 'pony', hat: 'santa', hatColor: '#e0568a', prop: 'key' },
    hark: { skin: '#ffdcc0', hair: '#2b3a55', hair2: '#151f31', cloth: '#f2f7ff', accent: '#3d7fd0', style: 'short', hat: 'santa', hatColor: '#3d7fd0', prop: 'wrench' },
    waffi: { skin: '#ffe9d8', hair: '#f2c14e', hair2: '#c4932a', cloth: '#fffaf0', accent: '#d9a63a', style: 'long', hat: 'reindeer', prop: 'clapper', rudolph: true }
  };
  var STATE_COLOR = { active: '#22a06b', working: '#3d7fd0', idle: '#a09a8e', error: '#d9534f' };

  /* ---------------- 배경(한 번만 그림) ---------------- */
  function paintBackground(g) {
    BULBS.length = 0; TREE_LIGHTS.length = 0; SNOW.length = 0;

    /* 벽 */
    g.fillStyle = lin(g, 0, 0, 0, FLOOR, ['#fdf7ec', '#f8edda', '#f1e2cb']);
    g.fillRect(0, 0, W, FLOOR);
    var wl = g.createRadialGradient(210, 78, 10, 210, 78, 280);
    wl.addColorStop(0, 'rgba(255,251,238,.9)');
    wl.addColorStop(1, 'rgba(255,251,238,0)');
    g.fillStyle = wl; g.fillRect(0, 0, W, FLOOR);
    /* 몰딩 */
    g.fillStyle = '#eedab9'; g.fillRect(0, 0, W, 6);
    g.fillStyle = '#dabb8e'; g.fillRect(0, 6, W, 2);
    /* 걸레받이 */
    g.fillStyle = '#e9d5b4'; g.fillRect(0, FLOOR - 7, W, 7);
    g.fillStyle = '#ccae86'; g.fillRect(0, FLOOR - 7, W, 1.4);

    /* 바닥 */
    g.fillStyle = lin(g, 0, FLOOR, 0, H, ['#e7bf92', '#d9aa77', '#c8945f']);
    g.fillRect(0, FLOOR, W, H - FLOOR);
    drawFloorPlanks(g);
    var fl = g.createRadialGradient(200, 292, 20, 200, 320, 300);
    fl.addColorStop(0, 'rgba(255,246,218,.32)');
    fl.addColorStop(1, 'rgba(255,246,218,0)');
    g.fillStyle = fl; g.fillRect(0, FLOOR, W, H - FLOOR);

    /* 러그 */
    drawRug(g, 210, 484, 172, 82);

    /* 벽 장식 */
    drawWindow(g);
    drawBoardBase(g);
    drawGarland(g);
    drawCabinet(g, 20, 254, 126);
    drawWreath(g, 54, 167, 12);
    drawTree(g);
    drawGifts(g);
    drawPlant(g, 26, 424, 1.05);
    drawPlant(g, 396, 664, 1.15);
    drawTable(g);

    /* 창밖 눈송이 좌표 */
    var r = rng(1207);
    for (var i = 0; i < 26; i++) {
      SNOW.push({
        x: 3 + r() * (WIN.w - 6),
        y0: r() * WIN.h,
        r: 0.6 + r() * 1.5,
        sp: 5 + r() * 11,
        sw: 0.4 + r() * 1.2,
        ph: r() * TAU,
        a: 0.45 + r() * 0.5
      });
    }
    /* 트리 전구 좌표 */
    var rt = rng(77);
    for (var k = 0; k < 20; k++) {
      var ty = 134 + rt() * 200;
      var wid = 8 + (ty - 126) / 216 * 60;
      TREE_LIGHTS.push({
        x: TREE.x + (rt() * 2 - 1) * wid,
        y: ty,
        c: ['#ffd98a', '#ff8f6b', '#9fd8ff', '#b6f0a8'][k % 4],
        ph: rt() * TAU
      });
    }
  }

  function drawFloorPlanks(g) {
    var r = rng(20261225);
    var y = FLOOR + 6, gap = 9, i = 0;
    while (y < H) {
      g.strokeStyle = 'rgba(130,88,48,.11)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke();
      var sx = -r() * 90, seam = 66 + i * 12;
      while (sx < W) {
        g.beginPath(); g.moveTo(sx, y); g.lineTo(sx, y + gap); g.stroke();
        sx += seam;
      }
      gap += 2.1; y += gap; i++;
    }
    g.save(); g.globalAlpha = 0.09; g.strokeStyle = '#6b3d1c'; g.lineWidth = 1;
    for (var k = 0; k < 8; k++) {
      var gy = FLOOR + 18 + k * 34;
      g.beginPath();
      g.moveTo(0, gy);
      g.bezierCurveTo(W * 0.3, gy + 2, W * 0.6, gy - 2, W, gy + 1);
      g.stroke();
    }
    g.restore();
  }

  function drawRug(g, cx, cy, rx, ry) {
    g.save();
    g.beginPath(); g.ellipse(cx, cy + 3, rx, ry, 0, 0, TAU);
    g.fillStyle = 'rgba(90,55,22,.10)'; g.fill();
    g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, TAU);
    g.fillStyle = lin(g, cx, cy - ry, cx, cy + ry, ['#d4806f', '#bf6257']);
    g.fill();
    g.beginPath(); g.ellipse(cx, cy, rx * 0.9, ry * 0.88, 0, 0, TAU);
    g.strokeStyle = 'rgba(255,246,232,.72)'; g.lineWidth = 2.6; g.stroke();
    g.beginPath(); g.ellipse(cx, cy, rx * 0.7, ry * 0.67, 0, 0, TAU);
    g.strokeStyle = 'rgba(255,246,232,.4)'; g.lineWidth = 1.4; g.stroke();
    g.restore();
  }

  /* ---------- 창문 ---------- */
  function drawWindow(g) {
    var x = WIN.x, y = WIN.y, w = WIN.w, h = WIN.h;
    g.save(); g.globalAlpha = 0.16; box(g, x + 3, y + 5, w, h, 7, '#5a3a1e'); g.restore();

    g.save();
    rr(g, x, y, w, h, 6); g.clip();
    g.fillStyle = lin(g, x, y, x, y + h, ['#1d2f52', '#33507e', '#6d8cb6']);
    g.fillRect(x, y, w, h);
    /* 달 */
    var mg = g.createRadialGradient(x + w - 22, y + 20, 1, x + w - 22, y + 20, 20);
    mg.addColorStop(0, 'rgba(255,251,225,.95)');
    mg.addColorStop(0.35, 'rgba(255,249,215,.5)');
    mg.addColorStop(1, 'rgba(255,249,215,0)');
    g.fillStyle = mg; g.beginPath(); g.arc(x + w - 22, y + 20, 20, 0, TAU); g.fill();
    ell(g, x + w - 22, y + 20, 6.5, 6.5, '#fdf7de');
    /* 별 */
    var r = rng(9);
    for (var i = 0; i < 12; i++) {
      var sx = x + 4 + r() * (w - 8), sy = y + 4 + r() * (h * 0.6);
      g.globalAlpha = 0.35 + r() * 0.55; g.fillStyle = '#fff';
      g.beginPath(); g.arc(sx, sy, 0.5 + r() * 0.7, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
    /* 눈 언덕 */
    g.fillStyle = '#dfeaf5';
    g.beginPath();
    g.moveTo(x, y + h);
    g.bezierCurveTo(x + w * 0.25, y + h - 16, x + w * 0.55, y + h - 5, x + w, y + h - 14);
    g.lineTo(x + w, y + h); g.closePath(); g.fill();
    /* 전나무 실루엣 */
    var trees = [[x + 16, y + h - 8, 10], [x + 36, y + h - 6, 14], [x + 60, y + h - 10, 9]];
    for (var ti = 0; ti < trees.length; ti++) {
      var tx = trees[ti][0], ty = trees[ti][1], th = trees[ti][2];
      g.fillStyle = '#2b4a4a';
      g.beginPath(); g.moveTo(tx, ty - th * 2.2); g.lineTo(tx + th, ty); g.lineTo(tx - th, ty); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,.5)';
      g.beginPath(); g.moveTo(tx, ty - th * 2.2); g.lineTo(tx + th * 0.45, ty - th * 0.6); g.lineTo(tx - th * 0.25, ty - th * 0.75); g.closePath(); g.fill();
    }
    /* 유리 반사 */
    g.globalAlpha = 0.1; g.fillStyle = '#fff';
    g.beginPath();
    g.moveTo(x, y + h * 0.58); g.lineTo(x + w * 0.55, y); g.lineTo(x + w * 0.8, y); g.lineTo(x, y + h * 0.92);
    g.closePath(); g.fill();
    g.globalAlpha = 1;
    g.restore();

    /* 창틀 */
    g.strokeStyle = '#f9f0e2'; g.lineWidth = 6;
    rr(g, x, y, w, h, 6); g.stroke();
    g.strokeStyle = 'rgba(150,115,75,.22)'; g.lineWidth = 1;
    rr(g, x - 3.5, y - 3.5, w + 7, h + 7, 8); g.stroke();
    g.strokeStyle = '#f9f0e2'; g.lineWidth = 3.5;
    g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h); g.stroke();
    g.beginPath(); g.moveTo(x, y + h * 0.5); g.lineTo(x + w, y + h * 0.5); g.stroke();
    /* 창턱 */
    box(g, x - 5, y + h, w + 10, 6, 3, '#f3e5ce', '#d8bf9c', 1.2);
    /* 창턱 포인세티아 */
    var px = x + w - 16, py = y + h - 1;
    box(g, px - 5, py - 6, 10, 7, 2, '#c96f4c', '#a85836', 1);
    for (var p = 0; p < 5; p++) {
      var a = p / 5 * TAU;
      ell(g, px + Math.cos(a) * 3.4, py - 8 + Math.sin(a) * 2.2, 3.2, 2.1, '#c9353a');
    }
    ell(g, px, py - 8, 1.5, 1.5, '#f2d24a');
  }

  /* ---------- 전광판 ---------- */
  function drawBoardBase(g) {
    var x = BOARD.x, y = BOARD.y, w = BOARD.w, h = BOARD.h;
    g.save(); g.globalAlpha = 0.18; box(g, x + 5, y + 7, w, h, 9, '#4a2f12'); g.restore();
    box(g, x, y, w, h, 9, lin(g, x, y, x + w, y + h, ['#9a6631', '#7b4a1c']), '#5f3a17', 2);
    box(g, x + 5, y + 5, w - 10, h - 10, 6, '#2a4a3b', '#1b3329', 2);
    g.fillStyle = lin(g, x, y + 8, x, y + h - 8, ['#254a3c', '#1c3a2f', '#17332a']);
    rr(g, x + 8, y + 8, w - 16, h - 16, 5); g.fill();
    g.save(); g.globalAlpha = 0.05; g.fillStyle = '#fff';
    g.fillRect(x + 12, y + 12, w - 24, h - 24); g.restore();
    /* 나사 */
    for (var i = 0; i < 4; i++) {
      var nx = i % 2 ? x + w - 9 : x + 9;
      var ny = i < 2 ? y + 9 : y + h - 9;
      ell(g, nx, ny, 1.8, 1.8, '#e8c88a');
    }
  }

  function drawBoardData(ctx, d, t) {
    var x = BOARD.x, y = BOARD.y, w = BOARD.w;
    var px = x + 12, py = y + 14;
    var act = (d && d.counts) ? d.counts.active : 0;
    var rep = (d && d.counts) ? d.counts.reports24h : 0;
    var clock = (d && d.clock) ? d.clock : '--:--';
    var dirOn = !!(d && d.directive && d.directive.active);
    var errOn = !!(d && d.error && d.error.active);

    ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.fillStyle = '#f4e6bd'; ctx.font = '800 11px ' + KFONT;
    ctx.fillText('OFFICE STATUS', px, py + 2);
    ctx.textAlign = 'right';
    ctx.font = '700 7.5px ' + KFONT; ctx.fillStyle = 'rgba(244,230,189,.55)';
    ctx.fillText('천장지구 팀', x + w - 12, py + 2);
    ctx.strokeStyle = 'rgba(244,230,189,.18)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(px, py + 11); ctx.lineTo(x + w - 12, py + 11); ctx.stroke();

    var c0 = px, c1 = px + 66, c2 = px + 132;
    ctx.textAlign = 'left';
    ctx.font = '700 8px ' + KFONT; ctx.fillStyle = 'rgba(244,230,189,.6)';
    ctx.fillText('가동', c0, py + 22);
    ctx.fillText('오늘 보고', c1, py + 22);
    ctx.fillText('갱신', c2, py + 22);

    ctx.fillStyle = '#8fe6b4'; ctx.font = '800 26px ' + KFONT;
    ctx.fillText(String(act), c0, py + 48);
    ctx.font = '700 11px ' + KFONT; ctx.fillStyle = 'rgba(244,230,189,.82)';
    ctx.fillText('/6', c0 + (act > 9 ? 32 : 18), py + 52);

    ctx.fillStyle = '#ffd98a'; ctx.font = '800 26px ' + KFONT;
    ctx.fillText(String(rep), c1, py + 48);
    ctx.font = '700 11px ' + KFONT; ctx.fillStyle = 'rgba(244,230,189,.82)';
    ctx.fillText('건', c1 + (rep > 9 ? 32 : 18), py + 52);

    ctx.fillStyle = '#eaf3ff'; ctx.font = '800 16px ' + KFONT;
    ctx.fillText(clock, c2, py + 46);

    ctx.font = '700 8px ' + KFONT;
    ctx.fillStyle = dirOn ? '#9ad0ff' : 'rgba(244,230,189,.4)';
    ctx.fillText(dirOn ? '\u25CF 팀지시 가동' : '\u25CB 팀지시 대기', c0, py + 76);
    ctx.textAlign = 'right';
    ctx.fillStyle = errOn ? '#ff9b96' : 'rgba(244,230,189,.4)';
    ctx.fillText(errOn ? '\u25CF 팀오류 감지' : '\u25CB 팀오류 없음', x + w - 12, py + 76);
    ctx.textAlign = 'left';
  }

  /* ---------- 가랜드 ---------- */
  function drawGarland(g) {
    var segs = 3;
    for (var s = 0; s < segs; s++) {
      var x0 = W * s / segs, x1 = W * (s + 1) / segs;
      var pts = [], i;
      for (i = 0; i <= 16; i++) {
        var u = i / 16;
        pts.push([x0 + (x1 - x0) * u, 6 + Math.sin(u * Math.PI) * 9]);
      }
      g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
      for (i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
      g.strokeStyle = '#2f6b47'; g.lineWidth = 2.2; g.stroke();
      g.strokeStyle = '#438a5b'; g.lineWidth = 1.1;
      for (i = 0; i < pts.length; i++) {
        var p = pts[i];
        g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0] - 2.6, p[1] + 4.4); g.stroke();
        g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0] + 1.6, p[1] + 4.8); g.stroke();
      }
      for (i = 0; i < 6; i++) {
        var uu = (i + 0.5) / 6;
        BULBS.push({
          x: x0 + (x1 - x0) * uu,
          y: 6 + Math.sin(uu * Math.PI) * 9 + 4.6,
          c: ['#ff6b6b', '#ffd166', '#8ecae6'][i % 3],
          ph: i * 1.7 + s
        });
      }
      /* 매듭 리본 */
      var bx = x1, by = 6;
      ell(g, bx - 2.6, by + 1, 2.8, 2, '#c9353a');
      ell(g, bx + 2.6, by + 1, 2.8, 2, '#c9353a');
      box(g, bx - 1.2, by, 2.4, 3, 1, '#a82b30');
    }
  }

  /* ---------- 트리 ---------- */
  function drawTree(g) {
    var cx = TREE.x, top = TREE.top, base = TREE.base;
    g.save(); g.globalAlpha = 0.18;
    g.beginPath(); g.ellipse(cx, base + 1, 62, 13, 0, 0, TAU);
    g.fillStyle = '#5a3a1e'; g.fill();
    g.restore();
    /* 줄기 */
    box(g, cx - 6, base - 24, 12, 26, 2, lin(g, cx - 6, 0, cx + 6, 0, ['#9a6631', '#5f3a17']));

    var tiers = [[126, 182, 30], [158, 224, 44], [190, 268, 57], [222, 336, 68]];
    for (var i = 0; i < tiers.length; i++) {
      var ay = tiers[i][0], by = tiers[i][1], hw = tiers[i][2];
      g.beginPath();
      g.moveTo(cx, ay);
      g.lineTo(cx + hw, by);
      var segs = 6;
      for (var s = 0; s < segs; s++) {
        var sx0 = cx + hw - 2 * hw * (s / segs);
        var sx1 = cx + hw - 2 * hw * ((s + 1) / segs);
        g.quadraticCurveTo((sx0 + sx1) / 2, by - 5, sx1, by);
      }
      g.closePath();
      g.fillStyle = lin(g, cx - hw, 0, cx + hw, 0, ['#5eb377', '#2f7a52', '#1c563a']);
      g.fill();
      g.strokeStyle = 'rgba(18,60,40,.22)'; g.lineWidth = 1; g.stroke();
      /* 가지 끝 눈 */
      g.save(); g.globalAlpha = 0.55;
      for (var q = 0; q < segs; q++) {
        var mx = cx + hw - 2 * hw * ((q + 0.5) / segs);
        ell(g, mx, by - 1.2, 4.2, 1.8, 'rgba(255,255,255,.85)');
      }
      g.restore();
    }
    /* 장식 볼 */
    var orn = [[-16, 196, 4.8, '#e04a45'], [16, 210, 5.2, '#f0b64a'], [-34, 244, 4.9, '#5b95df'],
      [30, 256, 5.4, '#e04a45'], [-9, 290, 5.4, '#f0b64a'], [34, 306, 4.9, '#5b95df'], [-44, 302, 4.4, '#efe9dc']];
    for (var o = 0; o < orn.length; o++) {
      var ox = cx + orn[o][0], oy = orn[o][1], orr = orn[o][2];
      ball3d(g, ox, oy, orr, orn[o][3]);
      g.strokeStyle = 'rgba(205,175,105,.9)'; g.lineWidth = 0.8;
      g.beginPath(); g.arc(ox, oy - orr - 1.2, 1.3, 0, TAU); g.stroke();
    }
  }

  function drawGifts(g) {
    gift(g, 312, 368, 28, 22, '#c9403c', '#f2d24a');
    gift(g, 346, 360, 23, 17, '#3f7bbd', '#f2d24a');
    gift(g, 374, 370, 21, 16, '#e0b03c', '#c9403c');
  }

  function gift(g, x, y, w, h, c1, ribbon) {
    g.save(); g.globalAlpha = 0.16;
    ell(g, x + w / 2, y + 2, w * 0.55, 3.2, '#4a2f12');
    g.restore();
    box(g, x, y - h, w, h, 2.4, lin(g, x, 0, x + w, 0, [shade(c1, 0.22), shade(c1, -0.2)]), 'rgba(0,0,0,.14)', 1);
    box(g, x - 2, y - h - 4, w + 4, 5, 2, lin(g, x, 0, x + w, 0, [shade(c1, 0.42), shade(c1, 0.02)]), 'rgba(0,0,0,.1)', 1);
    g.fillStyle = ribbon;
    g.fillRect(x + w / 2 - 2.2, y - h - 4, 4.4, h + 4);
    g.fillStyle = shade(ribbon, -0.08);
    g.fillRect(x, y - h + 3, w, 2.8);
    ell(g, x + w / 2 - 3.2, y - h - 6, 3.4, 2.4, ribbon);
    ell(g, x + w / 2 + 3.2, y - h - 6, 3.4, 2.4, ribbon);
  }

  /* ---------- 뒤쪽 낮은 수납장 ---------- */
  function drawCabinet(g, x, y, w) {
    var h = 66;
    g.save(); g.globalAlpha = 0.18;
    g.beginPath(); g.ellipse(x + w / 2, y + 2, w * 0.54, 9, 0, 0, TAU); g.fillStyle = '#5a3a1e'; g.fill();
    g.restore();
    /* 몸체 */
    box(g, x, y - h, w, h, 3, lin(g, x, 0, x + w, 0, ['#d29a5c', '#b87a37']), '#8d5a25', 1.6);
    /* 상판 */
    box(g, x - 3, y - h - 5, w + 6, 7, 2, lin(g, x, 0, x + w, 0, ['#e8b47c', '#c98a4b']), '#8d5a25', 1.2);
    /* 도어 */
    var dw = (w - 12) / 2;
    for (var i = 0; i < 2; i++) {
      box(g, x + 4 + i * (dw + 4), y - h + 6, dw, h - 14, 2, 'rgba(255,255,255,.10)', 'rgba(120,70,30,.25)', 1);
      ell(g, x + 4 + i * (dw + 4) + (i ? dw - 5 : 5), y - h + 6 + (h - 14) / 2, 1.6, 1.6, '#f6e2b0');
    }
    /* 상판 위 화분 */
    drawPlant(g, x + 22, y - h - 5, 0.55);
    /* 책 몇 권 */
    var cols = ['#c9403c', '#3f7bbd', '#e0b03c'];
    for (var b = 0; b < 3; b++) {
      g.fillStyle = cols[b];
      g.fillRect(x + w - 46 + b * 9, y - h - 20 + b * 1.5, 8, 15 - b * 1.5);
    }
  }

  /* ---------- 벽 리스 ---------- */
  function drawWreath(g, cx, cy, r) {
    for (var i = 0; i < 22; i++) {
      var a = i / 22 * TAU;
      var rr2 = r * (0.94 + Math.sin(i * 2.1) * 0.05);
      ball3d(g, cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2, r * 0.26, i % 3 ? '#2f7a4f' : '#48925f');
    }
    for (var b = 0; b < 5; b++) {
      var a2 = b / 5 * TAU + 0.4;
      ball3d(g, cx + Math.cos(a2) * r * 0.88, cy + Math.sin(a2) * r * 0.88, 1.8, '#e04a45');
    }
    /* 매듭 */
    ell(g, cx - 4.4, cy + r * 0.98, 4.6, 2.8, '#c9353a');
    ell(g, cx + 4.4, cy + r * 0.98, 4.6, 2.8, '#c9353a');
    ell(g, cx, cy + r * 0.98, 2, 2, '#a82b30');
  }

  /* ---------- 화분 ---------- */
  function drawPlant(g, x, y, s) {
    g.save(); g.globalAlpha = 0.16;
    g.beginPath(); g.ellipse(x, y + 2, 20 * s, 6 * s, 0, 0, TAU); g.fillStyle = '#5a3a1e'; g.fill();
    g.restore();
    box(g, x - 15 * s, y - 26 * s, 30 * s, 26 * s, 4 * s, lin(g, x - 15 * s, 0, x + 15 * s, 0, ['#d97f5a', '#a85836']), '#8d4a2c', 1);
    var leaves = [[-11, -40, 13], [0, -52, 15], [10, -40, 12], [-5, -32, 10], [7, -30, 10], [-14, -28, 9]];
    for (var i = 0; i < leaves.length; i++) {
      var lf = leaves[i];
      ball3d(g, x + lf[0] * s, y + lf[1] * s, lf[2] * s, i % 2 ? '#4e9c62' : '#66b077');
    }
  }

  /* ---------- 앞쪽 탁자 ---------- */
  function drawTable(g) {
    var x = 46, y = 660;
    g.save(); g.globalAlpha = 0.2;
    g.beginPath(); g.ellipse(x, y + 2, 36, 9, 0, 0, TAU); g.fillStyle = '#5a3a1e'; g.fill();
    g.restore();
    /* 다리 */
    g.strokeStyle = '#8a5a2b'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(x - 14, y - 24); g.lineTo(x - 16, y); g.stroke();
    g.beginPath(); g.moveTo(x + 14, y - 24); g.lineTo(x + 16, y); g.stroke();
    /* 상판 */
    ell(g, x, y - 26, 32, 11, lin(g, x, y - 34, x, y - 18, ['#e0a367', '#b87a37']));
    ell(g, x, y - 27, 32, 10.4, lin(g, x, y - 34, x, y - 18, ['#e8b07a', '#c98a4b']));
    /* 머그 */
    box(g, x - 4, y - 42, 11, 10, 2, '#f7f2e4', '#c9bda6', 1);
    g.strokeStyle = '#f7f2e4'; g.lineWidth = 1.8;
    g.beginPath(); g.arc(x + 8, y - 37, 3, -1.2, 1.2); g.stroke();
    g.fillStyle = '#6b4225'; g.fillRect(x - 2, y - 41, 7, 2);
    /* 쿠키 접시 */
    ell(g, x + 18, y - 28, 9, 4.4, '#f2ebe0');
    ell(g, x + 15, y - 29, 3.4, 2.4, '#c98a4b');
    ell(g, x + 21, y - 30, 3.2, 2.2, '#b4753c');
  }

  /* ---------------- 캐릭터 ---------------- */
  function drawBackHair(ctx, st, x, cy, r, dir) {
    var g = ctx.createLinearGradient(x - r, cy - r, x + r, cy + r * 1.4);
    g.addColorStop(0, shade(st.hair, 0.12));
    g.addColorStop(0.6, st.hair);
    g.addColorStop(1, shade(st.hair2, -0.1));
    ctx.fillStyle = g;
    if (st.style === 'long') {
      ctx.beginPath();
      ctx.moveTo(x - r * 1.0, cy - r * 0.15);
      ctx.quadraticCurveTo(x - r * 1.34, cy + r * 0.9, x - r * 0.92, cy + r * 1.48);
      ctx.lineTo(x + r * 0.92, cy + r * 1.48);
      ctx.quadraticCurveTo(x + r * 1.34, cy + r * 0.9, x + r * 1.0, cy - r * 0.15);
      ctx.closePath(); ctx.fill();
    } else if (st.style === 'bob') {
      ctx.beginPath(); ctx.ellipse(x, cy + r * 0.16, r * 1.1, r * 1.04, 0, 0, TAU); ctx.fill();
    } else if (st.style === 'pony') {
      ell(ctx, x - dir * r * 1.02, cy + r * 0.48, r * 0.36, r * 0.66, g);
    } else if (st.style === 'twin') {
      ell(ctx, x - r * 1.02, cy + r * 0.04, r * 0.36, r * 0.36, g);
      ell(ctx, x + r * 1.02, cy + r * 0.04, r * 0.36, r * 0.36, g);
    }
  }

  function drawHairFront(ctx, st, x, cy, r, dir) {
    var g = ctx.createLinearGradient(x - r, cy - r, x + r, cy + r * 0.4);
    g.addColorStop(0, shade(st.hair, 0.3));
    g.addColorStop(0.45, st.hair);
    g.addColorStop(1, shade(st.hair2, -0.05));
    ctx.fillStyle = g;

    ctx.beginPath();
    ctx.arc(x, cy, r * 1.01, Math.PI, TAU);
    ctx.quadraticCurveTo(x + r * 0.97, cy - r * 0.1, x + r * 0.74, cy - r * 0.18);
    ctx.quadraticCurveTo(x + r * 0.44, cy - r * 0.32, x + r * 0.12, cy - r * 0.22);
    ctx.quadraticCurveTo(x, cy - r * 0.18, x - r * 0.12, cy - r * 0.22);
    ctx.quadraticCurveTo(x - r * 0.44, cy - r * 0.32, x - r * 0.74, cy - r * 0.18);
    ctx.quadraticCurveTo(x - r * 0.97, cy - r * 0.1, x - r * 1.01, cy);
    ctx.closePath(); ctx.fill();

    if (st.style === 'bob') {
      [-1, 1].forEach(function (s) {
        ctx.beginPath();
        ctx.moveTo(x + s * r * 1.01, cy - r * 0.2);
        ctx.quadraticCurveTo(x + s * r * 1.14, cy + r * 0.4, x + s * r * 0.88, cy + r * 0.72);
        ctx.quadraticCurveTo(x + s * r * 0.72, cy + r * 0.4, x + s * r * 0.66, cy - r * 0.05);
        ctx.closePath(); ctx.fill();
      });
    } else if (st.style === 'long') {
      [-1, 1].forEach(function (s) {
        ctx.beginPath();
        ctx.moveTo(x + s * r * 1.0, cy - r * 0.25);
        ctx.quadraticCurveTo(x + s * r * 1.16, cy + r * 0.5, x + s * r * 0.95, cy + r * 0.95);
        ctx.quadraticCurveTo(x + s * r * 0.7, cy + r * 0.5, x + s * r * 0.62, cy - r * 0.05);
        ctx.closePath(); ctx.fill();
      });
    } else if (st.style === 'twin') {
      [-1, 1].forEach(function (s) {
        var bx = x + s * r * 1.02, by = cy + r * 0.04;
        ball3d(ctx, bx, by, r * 0.34, st.hair);
        ctx.fillStyle = '#f2c14e';
        ctx.fillRect(bx - r * 0.12, by - r * 0.42, r * 0.24, r * 0.12);
        ctx.fillStyle = g;
      });
    } else if (st.style === 'spiky') {
      ctx.fillStyle = st.hair2;
      for (var i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(x + i * r * 0.36 - r * 0.18, cy - r * 0.82);
        ctx.lineTo(x + i * r * 0.4 + dir * r * 0.1, cy - r * 1.3 + Math.abs(i) * r * 0.1);
        ctx.lineTo(x + i * r * 0.36 + r * 0.18, cy - r * 0.82);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = g;
    } else if (st.style === 'pony') {
      ctx.strokeStyle = '#f2a53c'; ctx.lineWidth = Math.max(1, r * 0.1);
      ctx.beginPath(); ctx.moveTo(x - dir * r * 0.86, cy - r * 0.24); ctx.lineTo(x - dir * r * 1.06, cy - r * 0.16); ctx.stroke();
    }

    /* 머리카락 광택 */
    ctx.save();
    ctx.globalAlpha = 0.28; ctx.strokeStyle = '#fff'; ctx.lineWidth = r * 0.1; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x - r * 0.36, cy - r * 0.14, r * 0.6, Math.PI * 1.12, Math.PI * 1.44);
    ctx.stroke();
    ctx.restore();
  }

  function drawSantaHat(ctx, x, cy, r, dir, color) {
    var bandY = cy - r * 0.74;
    var tipX = x + dir * r * 0.6, tipY = cy - r * 1.78;
    var hg = ctx.createLinearGradient(x - r * 0.9, cy - r * 1.7, x + r * 0.9, bandY);
    hg.addColorStop(0, shade(color, 0.35));
    hg.addColorStop(0.45, color);
    hg.addColorStop(1, shade(color, -0.3));
    ctx.beginPath();
    ctx.moveTo(x - r * 0.88, bandY + r * 0.12);
    ctx.quadraticCurveTo(x - r * 0.72, cy - r * 1.55, tipX, tipY);
    ctx.quadraticCurveTo(x + r * 0.18, cy - r * 1.18, x + r * 0.88, bandY + r * 0.12);
    ctx.closePath();
    ctx.fillStyle = hg; ctx.fill();
    /* 주름 그림자 */
    ctx.save(); ctx.globalAlpha = 0.18; ctx.strokeStyle = shade(color, -0.5); ctx.lineWidth = r * 0.09;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.2, cy - r * 0.9);
    ctx.quadraticCurveTo(x + dir * r * 0.1, cy - r * 1.3, x + dir * r * 0.42, cy - r * 1.55);
    ctx.stroke(); ctx.restore();

    /* 흰 밴드 */
    var bg = ctx.createLinearGradient(0, bandY - r * 0.2, 0, bandY + r * 0.22);
    bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.6, '#f6f2ea'); bg.addColorStop(1, '#ddd7cc');
    box(ctx, x - r * 1.0, bandY - r * 0.17, r * 2.0, r * 0.36, r * 0.18, bg);
    for (var i = 0; i < 5; i++) {
      ell(ctx, x - r * 0.8 + i * r * 0.4, bandY + r * 0.13, r * 0.15, r * 0.12, '#f7f4ee');
    }
    /* 폼폼 */
    ball3d(ctx, tipX, tipY, r * 0.24, '#fbf8f2');
  }

  function drawAntlers(ctx, x, cy, r) {
    ctx.lineCap = 'round';
    var saved = ctx.strokeStyle;
    [-1, 1].forEach(function (s) {
      ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = r * 0.12;
      ctx.beginPath();
      ctx.moveTo(x + s * r * 0.42, cy - r * 0.86);
      ctx.quadraticCurveTo(x + s * r * 0.78, cy - r * 1.3, x + s * r * 0.56, cy - r * 1.66);
      ctx.stroke();
      ctx.lineWidth = r * 0.09;
      ctx.beginPath(); ctx.moveTo(x + s * r * 0.62, cy - r * 1.18); ctx.lineTo(x + s * r * 0.94, cy - r * 1.26); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + s * r * 0.58, cy - r * 1.48); ctx.lineTo(x + s * r * 0.82, cy - r * 1.62); ctx.stroke();
      ell(ctx, x + s * r * 0.94, cy - r * 1.26, r * 0.07, r * 0.07, '#fffdf6');
      ell(ctx, x + s * r * 0.82, cy - r * 1.62, r * 0.06, r * 0.06, '#fffdf6');
    });
    ctx.strokeStyle = saved;
  }

  function drawHeadset(ctx, x, cy, r, accent) {
    ctx.strokeStyle = '#3d4753'; ctx.lineWidth = r * 0.12;
    ctx.beginPath(); ctx.arc(x, cy, r * 1.04, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    box(ctx, x - r * 1.16, cy - r * 0.08, r * 0.3, r * 0.46, r * 0.12, '#4d5866', '#2b333d', 1);
    box(ctx, x + r * 0.86, cy - r * 0.08, r * 0.3, r * 0.46, r * 0.12, '#4d5866', '#2b333d', 1);
    ctx.strokeStyle = '#3d4753'; ctx.lineWidth = r * 0.07;
    ctx.beginPath();
    ctx.moveTo(x - r * 1.06, cy + r * 0.34);
    ctx.quadraticCurveTo(x - r * 0.78, cy + r * 0.78, x - r * 0.4, cy + r * 0.58);
    ctx.stroke();
    ell(ctx, x - r * 0.38, cy + r * 0.58, r * 0.1, r * 0.1, accent);
  }

  function drawProp(ctx, st, x, cy, r, dir, t) {
    var px = x + dir * (r * 1.16), py = cy + r * 1.32;
    ctx.save();
    if (st.prop === 'clipboard') {
      ctx.translate(px, py); ctx.rotate(dir * -0.14);
      box(ctx, -r * 0.32, -r * 0.42, r * 0.64, r * 0.82, 2, '#c08b46', '#8d5a25', 1);
      box(ctx, -r * 0.25, -r * 0.34, r * 0.5, r * 0.64, 1.4, '#fffdf6');
      ctx.strokeStyle = '#b3c3ce'; ctx.lineWidth = 0.8;
      for (var i = 0; i < 3; i++) {
        ctx.beginPath(); ctx.moveTo(-r * 0.17, -r * 0.18 + i * r * 0.16); ctx.lineTo(r * 0.17, -r * 0.18 + i * r * 0.16); ctx.stroke();
      }
      ctx.fillStyle = '#8d5a25'; ctx.fillRect(-r * 0.12, -r * 0.48, r * 0.24, r * 0.12);
    } else if (st.prop === 'magnifier') {
      ctx.translate(px, py); ctx.rotate(dir * 0.2);
      ctx.strokeStyle = '#8d5a25'; ctx.lineWidth = r * 0.12; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, r * 0.34); ctx.lineTo(r * 0.16, r * 0.62); ctx.stroke();
      ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = r * 0.13;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, TAU); ctx.stroke();
      ctx.save(); ctx.globalAlpha = 0.5;
      ell(ctx, 0, 0, r * 0.26, r * 0.26, 'rgba(190,230,255,.85)'); ctx.restore();
    } else if (st.prop === 'key') {
      ctx.translate(px, py);
      ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(0, -r * 0.1, r * 0.16, 0, TAU); ctx.stroke();
      ctx.strokeStyle = '#b0b7bf'; ctx.lineWidth = r * 0.09;
      ctx.beginPath(); ctx.moveTo(0, r * 0.06); ctx.lineTo(0, r * 0.42); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, r * 0.34); ctx.lineTo(r * 0.14, r * 0.34); ctx.stroke();
    } else if (st.prop === 'wrench') {
      ctx.translate(px, py); ctx.rotate(dir * 0.3);
      ctx.strokeStyle = '#9aa6b5'; ctx.lineWidth = r * 0.11; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -r * 0.1); ctx.lineTo(0, r * 0.42); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -r * 0.16, r * 0.16, 0.6, TAU - 0.6); ctx.stroke();
    } else if (st.prop === 'clapper') {
      ctx.translate(px, py); ctx.rotate(dir * -0.16);
      box(ctx, -r * 0.3, -r * 0.24, r * 0.6, r * 0.46, 2, '#2b333c', '#1b2027', 1);
      ctx.fillStyle = '#f7f2e3'; ctx.fillRect(-r * 0.3, -r * 0.24, r * 0.6, r * 0.11);
    }
    ctx.restore();
  }

  function drawEffects(ctx, c, t, x, headCY, r) {
    var top = headCY - r * 1.2;
    if (c.state === 'idle') {
      ctx.save();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (var i = 0; i < 3; i++) {
        var p = ((t * 0.42 + i * 0.33) % 1);
        ctx.globalAlpha = (1 - p) * 0.8;
        ctx.font = '700 ' + (6 + i * 1.6) + 'px ' + KFONT;
        ctx.fillStyle = '#7d6a55';
        ctx.fillText('Z', x + r * 0.7 + p * r * 0.7 + Math.sin(t + i) * 1.4, top - p * r * 1.1);
      }
      ctx.restore();
    } else if (c.state === 'working') {
      ctx.save();
      ctx.globalAlpha = 0.55 + 0.2 * Math.sin(t * 5);
      ctx.fillStyle = '#3d7fd0';
      for (var k = 0; k < 3; k++) {
        ctx.beginPath(); ctx.arc(x + r * 0.78 + k * r * 0.24, top + r * 0.5, 1.1, 0, TAU); ctx.fill();
      }
      ctx.restore();
    } else if (c.state === 'error') {
      var pp = (t * 1.4) % 1;
      ctx.save();
      ctx.globalAlpha = 0.9 - pp * 0.5;
      ctx.fillStyle = '#d9534f';
      ctx.beginPath(); ctx.arc(x + r * 0.9, top + r * 0.3 - pp * r * 0.5, r * 0.34, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '800 ' + (r * 0.42) + 'px ' + KFONT;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('!', x + r * 0.9, top + r * 0.32 - pp * r * 0.5);
      ctx.restore();
    } else if (c.state === 'active') {
      for (var s = 0; s < 2; s++) {
        var q = ((t * 0.8 + s * 0.5 + c.seed) % 1);
        var sx = x + (s ? r * 1.1 : -r * 1.1) + Math.sin(t * 2.4 + s) * 2;
        var sy = headCY - r * 0.5 - q * r * 1.3;
        ctx.save(); ctx.globalAlpha = (1 - q) * 0.9;
        sparkle(ctx, sx, sy, r * (0.2 - q * 0.08), s ? '#ffd98a' : '#ffffff');
        ctx.restore();
      }
    }
    if (c.burst > 0) {
      var bp = 1 - c.burst;
      ctx.save(); ctx.globalAlpha = c.burst * 0.9;
      ctx.strokeStyle = '#f0b64a'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(x, headCY, r * 1.2 + bp * r * 1.1, 0, TAU); ctx.stroke();
      sparkle(ctx, x, headCY - r * 1.5 - bp * r * 0.8, r * 0.3, '#ffe6a8');
      ctx.restore();
    }
  }

  function drawChibi(ctx, c, t) {
    var st = STYLES[c.id] || STYLES.linda;
    var R = 28 * (c.scale || 1);
    var x = c.x, gy = c.y;
    var hop = c.hop || 0;
    var bob = c.moving ? -Math.abs(Math.sin(c.walkPhase * 2)) * 2.2 : Math.sin(t * 1.7 + c.seed) * 0.85;
    var feetY = gy - hop + bob;
    var dir = c.face >= 0 ? 1 : -1;

    /* 바닥 그림자 */
    var sa = clamp(0.30 - hop * 0.02, 0.1, 0.3);
    var sg = ctx.createRadialGradient(x, gy + 1, 1, x, gy + 1, R * 1.32);
    sg.addColorStop(0, 'rgba(74,48,22,' + sa.toFixed(3) + ')');
    sg.addColorStop(0.6, 'rgba(74,48,22,' + (sa * 0.55).toFixed(3) + ')');
    sg.addColorStop(1, 'rgba(74,48,22,0)');
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.ellipse(x, gy + 1, R * 1.32, R * 0.4, 0, 0, TAU); ctx.fill();

    /* 상태 링 */
    var sc = STATE_COLOR[c.state] || '#a09a8e';
    var pulse = c.state === 'active' ? (0.42 + 0.24 * Math.sin(t * 3.4)) : (c.state === 'error' ? 0.62 : 0.26);
    ctx.save();
    ctx.globalAlpha = pulse; ctx.strokeStyle = sc; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(x, gy + 2, R * 1.08, R * 0.32, 0, 0, TAU); ctx.stroke();
    ctx.restore();

    if (c.selected) {
      ctx.save();
      ctx.globalAlpha = 0.5 + 0.2 * Math.sin(t * 4);
      ctx.strokeStyle = '#f0b64a'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(x, gy + 2, R * 1.26, R * 0.44, 0, 0, TAU); ctx.stroke();
      ctx.restore();
    }

    var legH = R * 0.34;
    var bodyH = R * 0.86;
    var hw = R * 0.46;
    var bodyBottom = feetY - legH;
    var bodyTop = bodyBottom - bodyH;
    var headR = R;
    var headCY = bodyTop - headR * 0.66;

    /* 다리 */
    var swing = c.moving ? Math.sin(c.walkPhase * 2.2) * 2.4 : 0;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#46536a'; ctx.lineWidth = R * 0.25;
    ctx.beginPath(); ctx.moveTo(x - hw * 0.55, bodyBottom - 2); ctx.lineTo(x - hw * 0.55 + swing, feetY - R * 0.12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + hw * 0.55, bodyBottom - 2); ctx.lineTo(x + hw * 0.55 - swing, feetY - R * 0.12); ctx.stroke();
    var shoeG = lin(ctx, 0, feetY - R * 0.22, 0, feetY, ['#4d5868', '#2a313c']);
    ell(ctx, x - hw * 0.55 + swing, feetY - R * 0.09, R * 0.19, R * 0.11, shoeG);
    ell(ctx, x + hw * 0.55 - swing, feetY - R * 0.09, R * 0.19, R * 0.11, shoeG);

    /* 몸통 */
    ctx.beginPath();
    ctx.moveTo(x - hw * 0.9, bodyTop + R * 0.05);
    ctx.quadraticCurveTo(x - hw, bodyTop + R * 0.12, x - hw, bodyTop + R * 0.3);
    ctx.lineTo(x - hw * 1.04, bodyBottom - R * 0.1);
    ctx.quadraticCurveTo(x - hw * 1.04, bodyBottom, x - hw * 0.68, bodyBottom);
    ctx.lineTo(x + hw * 0.68, bodyBottom);
    ctx.quadraticCurveTo(x + hw * 1.04, bodyBottom, x + hw * 1.04, bodyBottom - R * 0.1);
    ctx.lineTo(x + hw, bodyTop + R * 0.3);
    ctx.quadraticCurveTo(x + hw, bodyTop + R * 0.12, x + hw * 0.9, bodyTop + R * 0.05);
    ctx.closePath();
    var bodyG = ctx.createLinearGradient(x - hw, bodyTop, x + hw, bodyBottom);
    bodyG.addColorStop(0, '#ffffff');
    bodyG.addColorStop(0.38, st.cloth);
    bodyG.addColorStop(1, shade(st.cloth, -0.14));
    ctx.fillStyle = bodyG; ctx.fill();
    ctx.strokeStyle = 'rgba(130,100,70,.22)'; ctx.lineWidth = 0.9; ctx.stroke();
    ctx.save(); ctx.globalAlpha = 0.5;
    ell(ctx, x - hw * 0.42, bodyTop + bodyH * 0.33, hw * 0.26, bodyH * 0.3, 'rgba(255,255,255,.9)');
    ctx.restore();
    ctx.save(); ctx.globalAlpha = 0.12;
    ell(ctx, x + hw * 0.62, bodyTop + bodyH * 0.6, hw * 0.3, bodyH * 0.42, '#4a2f14');
    ctx.restore();

    /* 팔 */
    var armY = bodyTop + R * 0.32;
    var lift = c.state === 'active' ? Math.sin(t * 3 + c.seed) * R * 0.16
      : (c.state === 'working' ? Math.sin(t * 8 + c.seed) * R * 0.07 : 0);
    ctx.strokeStyle = st.cloth; ctx.lineWidth = R * 0.23;
    ctx.beginPath(); ctx.moveTo(x - hw, armY); ctx.lineTo(x - hw - R * 0.17, armY + R * 0.34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + hw, armY); ctx.lineTo(x + hw + R * 0.17, armY + R * 0.3 - lift); ctx.stroke();
    var gloveG = ctx.createRadialGradient(x - hw - R * 0.24, armY + R * 0.28, 1, x - hw - R * 0.17, armY + R * 0.36, R * 0.17);
    gloveG.addColorStop(0, shade(st.accent, 0.42));
    gloveG.addColorStop(1, shade(st.accent, -0.16));
    ell(ctx, x - hw - R * 0.17, armY + R * 0.36, R * 0.15, R * 0.15, gloveG);
    ell(ctx, x + hw + R * 0.17, armY + R * 0.32 - lift, R * 0.15, R * 0.15, gloveG);

    /* 목도리 */
    var scarfY = bodyTop + R * 0.36;
    var scarfG = ctx.createLinearGradient(x, scarfY - R * 0.2, x, scarfY + R * 0.34);
    scarfG.addColorStop(0, shade(st.accent, 0.38));
    scarfG.addColorStop(0.55, st.accent);
    scarfG.addColorStop(1, shade(st.accent, -0.2));
    box(ctx, x - hw * 1.0, scarfY - R * 0.12, hw * 2.0, R * 0.26, R * 0.12, scarfG);
    ctx.save();
    ctx.translate(x + dir * hw * 0.6, scarfY + R * 0.1);
    ctx.rotate(dir * 0.12);
    box(ctx, -R * 0.1, 0, R * 0.26, R * 0.4, R * 0.1, scarfG);
    ctx.restore();

    /* 뒷머리 */
    drawBackHair(ctx, st, x, headCY, headR, dir);
    /* 귀 */
    var earC = shade(st.skin, -0.08);
    ell(ctx, x - headR * 0.96, headCY + headR * 0.12, headR * 0.17, headR * 0.21, earC);
    ell(ctx, x + headR * 0.96, headCY + headR * 0.12, headR * 0.17, headR * 0.21, earC);

    /* 얼굴 */
    var faceG = ctx.createRadialGradient(x - headR * 0.34, headCY - headR * 0.4, headR * 0.1, x, headCY, headR * 1.14);
    faceG.addColorStop(0, '#fff8f0');
    faceG.addColorStop(0.38, shade(st.skin, 0.16));
    faceG.addColorStop(0.78, st.skin);
    faceG.addColorStop(1, shade(st.skin, -0.24));
    ctx.beginPath(); ctx.ellipse(x, headCY, headR, headR * 0.99, 0, 0, TAU);
    ctx.fillStyle = faceG; ctx.fill();
    ctx.save(); ctx.globalAlpha = 0.45;
    ell(ctx, x - headR * 0.38, headCY - headR * 0.44, headR * 0.28, headR * 0.16, '#fff');
    ctx.restore();

    /* 눈 */
    var eo = headR * 0.37, ey = headCY + headR * 0.06;
    var erx = headR * 0.2, ery = headR * 0.25;
    var blink = c.blink > 0;
    [-1, 1].forEach(function (s) {
      var ex = x + s * eo;
      if (blink) {
        ctx.strokeStyle = '#33241f'; ctx.lineWidth = headR * 0.09; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(ex - erx * 0.9, ey); ctx.quadraticCurveTo(ex, ey + erx * 0.5, ex + erx * 0.9, ey); ctx.stroke();
      } else {
        var eg = ctx.createRadialGradient(ex - erx * 0.3, ey - ery * 0.4, erx * 0.08, ex, ey, ery * 1.2);
        eg.addColorStop(0, '#6b4a3e');
        eg.addColorStop(0.5, '#33241f');
        eg.addColorStop(1, '#1b1210');
        ctx.beginPath(); ctx.ellipse(ex, ey, erx, ery, 0, 0, TAU); ctx.fillStyle = eg; ctx.fill();
        ell(ctx, ex - erx * 0.3, ey - ery * 0.42, erx * 0.42, ery * 0.34, 'rgba(255,255,255,.95)');
        ell(ctx, ex + erx * 0.32, ey + ery * 0.42, erx * 0.2, ery * 0.16, 'rgba(255,255,255,.8)');
      }
      ctx.strokeStyle = 'rgba(40,28,24,.55)'; ctx.lineWidth = headR * 0.055; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(ex, ey + erx * 0.15, erx * 1.25, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
    });

    /* 볼터치 */
    ctx.save(); ctx.globalAlpha = 0.4;
    ell(ctx, x - headR * 0.62, headCY + headR * 0.4, headR * 0.2, headR * 0.115, '#ff9b9b');
    ell(ctx, x + headR * 0.62, headCY + headR * 0.4, headR * 0.2, headR * 0.115, '#ff9b9b');
    ctx.restore();

    /* 코 */
    if (st.rudolph) {
      var ng = ctx.createRadialGradient(x - headR * 0.05, headCY + headR * 0.27, 1, x, headCY + headR * 0.33, headR * 0.17);
      ng.addColorStop(0, '#ff8d7e'); ng.addColorStop(1, '#c62f2a');
      ell(ctx, x, headCY + headR * 0.32, headR * 0.16, headR * 0.14, ng);
      ell(ctx, x - headR * 0.05, headCY + headR * 0.27, headR * 0.05, headR * 0.04, 'rgba(255,255,255,.8)');
    } else {
      ell(ctx, x, headCY + headR * 0.3, headR * 0.055, headR * 0.04, shade(st.skin, -0.16));
    }

    /* 입 */
    ctx.strokeStyle = '#b0615a'; ctx.lineWidth = Math.max(0.9, headR * 0.07); ctx.lineCap = 'round';
    var my = headCY + headR * (st.rudolph ? 0.57 : 0.5);
    ctx.beginPath();
    if (c.state === 'idle') { ctx.moveTo(x - headR * 0.1, my); ctx.lineTo(x + headR * 0.1, my); }
    else if (c.state === 'active') { ctx.arc(x, my - headR * 0.12, headR * 0.15, 0.12 * Math.PI, 0.88 * Math.PI); }
    else { ctx.arc(x, my - headR * 0.14, headR * 0.13, 0.22 * Math.PI, 0.78 * Math.PI); }
    ctx.stroke();

    /* 안경 */
    if (st.glasses) {
      ctx.strokeStyle = 'rgba(80,60,45,.38)'; ctx.lineWidth = Math.max(0.7, headR * 0.045);
      ctx.beginPath(); ctx.arc(x - eo, ey, erx * 1.55, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.arc(x + eo, ey, erx * 1.55, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - eo + erx * 1.55, ey); ctx.lineTo(x + eo - erx * 1.55, ey); ctx.stroke();
    }

    /* 앞머리 */
    drawHairFront(ctx, st, x, headCY, headR, dir);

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

  function drawNameChip(ctx, c) {
    var fs = 9.5;
    ctx.font = '800 ' + fs + 'px ' + KFONT;
    var tw = ctx.measureText(c.name).width;
    var w = tw + 19, h = 13.5;
    var x = clamp(c.x - w / 2, 3, W - w - 3);
    var y = c.y + 4;
    ctx.save(); ctx.globalAlpha = 0.16;
    box(ctx, x + 0.8, y + 1.6, w, h, 7, '#3a2a18');
    ctx.restore();
    var sc = c.selected ? '#e2a63c' : (STATE_COLOR[c.state] || '#b99a6b');
    box(ctx, x, y, w, h, 7, 'rgba(255,252,244,.94)', sc, c.selected ? 1.8 : 1.2);
    ell(ctx, x + 6, y + h / 2, 2, 2, STATE_COLOR[c.state] || '#999');
    ctx.fillStyle = '#4a3524'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(c.name, x + 11, y + h / 2 + 0.4);
  }

  /* ---------------- 동적 요소 ---------------- */
  function drawWindowSnow(ctx, t) {
    var x = WIN.x, y = WIN.y, w = WIN.w, h = WIN.h;
    ctx.save();
    rr(ctx, x, y, w, h, 6); ctx.clip();
    for (var i = 0; i < SNOW.length; i++) {
      var f = SNOW[i];
      var yy = y + ((f.y0 + t * f.sp) % h);
      var xx = x + f.x + Math.sin(t * f.sw + f.ph) * 2.2;
      ctx.globalAlpha = f.a;
      ctx.beginPath(); ctx.arc(xx, yy, f.r, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill();
    }
    ctx.restore();
  }

  function drawGarlandLights(ctx, t) {
    for (var i = 0; i < BULBS.length; i++) {
      var b = BULBS[i];
      var a = 0.35 + 0.6 * Math.max(0, Math.sin(t * 1.9 + b.ph));
      ctx.save();
      ctx.globalAlpha = a * 0.3; ctx.fillStyle = b.c;
      ctx.beginPath(); ctx.arc(b.x, b.y, 4.6, 0, TAU); ctx.fill();
      ctx.globalAlpha = a; ctx.fillStyle = b.c;
      ctx.beginPath(); ctx.arc(b.x, b.y, 2.1, 0, TAU); ctx.fill();
      ctx.globalAlpha = a; ctx.fillStyle = '#fffef6';
      ctx.beginPath(); ctx.arc(b.x - 0.5, b.y - 0.6, 0.8, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }

  function drawTreeLights(ctx, t) {
    for (var i = 0; i < TREE_LIGHTS.length; i++) {
      var l = TREE_LIGHTS[i];
      var a = 0.3 + 0.7 * Math.max(0, Math.sin(t * 2 + l.ph));
      ctx.save();
      ctx.globalAlpha = a * 0.26; ctx.fillStyle = l.c;
      ctx.beginPath(); ctx.arc(l.x, l.y, 5, 0, TAU); ctx.fill();
      ctx.globalAlpha = a; ctx.fillStyle = l.c;
      ctx.beginPath(); ctx.arc(l.x, l.y, 1.9, 0, TAU); ctx.fill();
      ctx.globalAlpha = a; ctx.fillStyle = '#fffdf2';
      ctx.beginPath(); ctx.arc(l.x - 0.4, l.y - 0.5, 0.7, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }

  function drawStar(ctx, t) {
    var cx = TREE.x, cy = TREE.top - 6;
    var pulse = 0.72 + 0.28 * Math.sin(t * 1.8);
    ctx.save();
    var g = ctx.createRadialGradient(cx, cy, 1, cx, cy, 20);
    g.addColorStop(0, 'rgba(255,236,170,' + (0.55 * pulse).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(255,236,170,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, 20, 0, TAU); ctx.fill();
    ctx.restore();
    var sg = ctx.createLinearGradient(cx, cy - 9, cx, cy + 9);
    sg.addColorStop(0, '#fff3c4'); sg.addColorStop(0.55, '#f5c84a'); sg.addColorStop(1, '#d99a1f');
    starPath(ctx, cx, cy, 9, 4.2);
    ctx.fillStyle = sg; ctx.fill();
    ctx.strokeStyle = 'rgba(170,110,20,.45)'; ctx.lineWidth = 0.8; ctx.stroke();
  }

  /* ---------------- 장면 클래스 ---------------- */
  class OfficeScene {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.bg = document.createElement('canvas');
      this.t = 0;
      this.chars = [];
      this.data = null;
      this.selected = null;
      this.onSelect = null;
      this.last = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      this.cssW = 0; this.cssH = 0; this.k = 1;
      this.resize();
      var self = this;
      window.addEventListener('resize', function () { self.resize(); });
      if (global.ResizeObserver) {
        try {
          var holder = canvas.parentElement;
          if (holder) new global.ResizeObserver(function () { self.resize(); }).observe(holder);
        } catch (e) { /* noop */ }
      }
      this.bindTap();
      this.frame = this.frame.bind(this);
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(this.frame);
    }

    resize() {
      var holder = this.canvas.parentElement;
      var aw = Math.max(120, (holder ? holder.clientWidth : W) - 2);
      var ah = Math.max(120, (holder ? holder.clientHeight : H) - 2);
      var cssW = aw, cssH = cssW * H / W;
      if (cssH > ah) { cssH = ah; cssW = cssH * W / H; }
      cssW = Math.round(cssW); cssH = Math.round(cssH);
      if (cssW === this.cssW && cssH === this.cssH) return;
      var dpr = Math.min(global.devicePixelRatio || 1, 2.5);
      this.cssW = cssW; this.cssH = cssH;
      this.canvas.width = Math.round(cssW * dpr);
      this.canvas.height = Math.round(cssH * dpr);
      this.canvas.style.width = cssW + 'px';
      this.canvas.style.height = cssH + 'px';
      this.k = (cssW * dpr) / W;
      var b = this.bg;
      b.width = Math.round(W * this.k);
      b.height = Math.round(H * this.k);
      var g = b.getContext('2d');
      g.setTransform(this.k, 0, 0, this.k, 0, 0);
      g.clearRect(0, 0, W, H);
      paintBackground(g);
    }

    bindTap() {
      var self = this;
      var pick = function (clientX, clientY) {
        var rect = self.canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        var px = (clientX - rect.left) / rect.width * W;
        var py = (clientY - rect.top) / rect.height * H;
        var best = null, bd = 1e9;
        self.chars.forEach(function (c) {
          var dx = px - c.x, dy = py - (c.y - 38 * (c.scale || 1));
          var d = Math.sqrt(dx * dx * 0.55 + dy * dy * 1.05);
          if (d < 44 && d < bd) { bd = d; best = c; }
        });
        if (best) {
          self.selected = (self.selected === best.id) ? null : best.id;
          self.chars.forEach(function (c) { c.selected = (c.id === self.selected); });
          if (self.onSelect) self.onSelect(self.selected);
        }
      };
      /* 터치도 click으로 들어오므로 한 번만 처리한다 */
      this.canvas.addEventListener('click', function (ev) { pick(ev.clientX, ev.clientY); });
    }

    setData(data) {
      this.data = data;
      var list = (data && data.agents) || [];
      var byId = {};
      this.chars.forEach(function (c) { byId[c.id] = c; });
      var self = this;
      var next = [];
      list.forEach(function (a, i) {
        var lay = LAYOUT[a.id] || [210, 300];
        var c = byId[a.id];
        if (!c) {
          c = {
            id: a.id,
            name: a.name,
            home: [lay[0], lay[1]],
            x: lay[0], y: lay[1],
            tx: lay[0], ty: lay[1],
            face: 1, moving: false, walkPhase: Math.random() * 6,
            dwell: 1 + Math.random() * 3, baseDwell: 4,
            scale: 0.86 + (lay[1] - 410) * 0.0011,
            hop: 0, jumpT: null, blink: 0, blinkT: 1 + Math.random() * 3,
            seed: (i + 1) * 1.7, selected: false, burst: 0, prevKey: null
          };
          self.chars.push(c);
        }
        c.name = a.name || c.name;
        c.meta = a;
        var prev = c.state;
        c.state = a.state || 'idle';
        if (prev && prev !== c.state) c.dwell = 0.3;
        c.baseDwell = c.state === 'active' ? 3.2 : (c.state === 'working' ? 4.6 : 6.4);
        var key = (a.title || '') + '|' + (a.lastTs || '');
        if (c.prevKey && c.prevKey !== key) c.burst = 1;
        c.prevKey = key;
        next.push(c);
      });
      this.chars = this.chars.filter(function (c) { return next.indexOf(c) >= 0; });
    }

    frame(now) {
      var dt = Math.min((now - this.last) / 1000, 0.05);
      this.last = now;
      if (!this.hidden()) {
        this.t += dt;
        this.update(dt);
        this.draw();
      }
      requestAnimationFrame(this.frame);
    }

    hidden() {
      return typeof document !== 'undefined' && document.hidden;
    }

    update(dt) {
      var t = this.t;
      this.chars.forEach(function (c) {
        c.dwell -= dt;
        if (c.moving) {
          var dx = c.tx - c.x, dy = c.ty - c.y;
          var d = Math.sqrt(dx * dx + dy * dy);
          var sp = c.state === 'active' ? 24 : (c.state === 'working' ? 18 : 12);
          if (d < 0.8) {
            c.moving = false;
            c.dwell = c.baseDwell * (0.7 + Math.random() * 0.8);
          } else {
            var step = Math.min(d, sp * dt);
            c.x += dx / d * step;
            c.y += dy / d * step;
            c.walkPhase += dt * (sp / 8);
            if (Math.abs(dx) > 0.2) c.face = dx > 0 ? 1 : -1;
          }
        } else if (c.dwell <= 0) {
          var range = c.state === 'active' ? 10 : (c.state === 'working' ? 7 : 4);
          c.tx = clamp(c.home[0] + (Math.random() * 2 - 1) * range, 26, W - 26);
          c.ty = clamp(c.home[1] + (Math.random() * 2 - 1) * range * 0.5, FLOOR + 120, H - 24);
          c.moving = true;
          if (c.state === 'active' && Math.random() < 0.2) c.jumpT = 0;
        }
        if (c.jumpT !== null && c.jumpT !== undefined) {
          c.jumpT += dt / 0.55;
          if (c.jumpT >= 1) { c.jumpT = null; c.hop = 0; }
          else c.hop = Math.sin(c.jumpT * Math.PI) * 6;
        }
        c.blinkT -= dt;
        if (c.blinkT <= 0) { c.blink = 0.13; c.blinkT = 2.4 + Math.random() * 3.2; }
        if (c.blink > 0) c.blink -= dt;
        if (c.burst > 0) c.burst = Math.max(0, c.burst - dt * 0.9);
      });
    }

    draw() {
      var ctx = this.ctx;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      ctx.setTransform(this.k, 0, 0, this.k, 0, 0);
      ctx.drawImage(this.bg, 0, 0, W, H);

      drawWindowSnow(ctx, this.t);
      drawGarlandLights(ctx, this.t);
      drawTreeLights(ctx, this.t);
      drawStar(ctx, this.t);
      drawBoardData(ctx, this.data, this.t);

      var self = this;
      var items = [];
      this.chars.forEach(function (c) {
        items.push({ y: c.y, draw: function () { drawChibi(ctx, c, self.t); } });
      });
      items.sort(function (a, b) { return a.y - b.y; });
      for (var k = 0; k < items.length; k++) items[k].draw();

      for (var m = 0; m < this.chars.length; m++) drawNameChip(ctx, this.chars[m]);

      var vg = ctx.createRadialGradient(W / 2, H * 0.46, W * 0.36, W / 2, H * 0.46, W * 0.82);
      vg.addColorStop(0, 'rgba(60,40,20,0)');
      vg.addColorStop(1, 'rgba(60,40,20,.14)');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    }
  }

  global.OfficeScene = OfficeScene;
  global.OfficeWorld = { W: W, H: H };
})(window);
