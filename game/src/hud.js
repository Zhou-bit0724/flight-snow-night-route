// Flight instruments and screens: the ALT / SPD / HDG panel that never
// leaves the frame, compass tape, ring progress, hull/fuel/boost gauges,
// course minimap, and the title / pause / clear / game-over overlays.

import { ROUTES } from './courses.js';

const FONT = '"Segoe UI", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';

function panel(ctx, x, y, w, h, alpha = 0.62) {
  ctx.fillStyle = `rgba(8,14,32,${alpha})`;
  ctx.strokeStyle = 'rgba(255,196,92,0.45)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();
}

function label(ctx, text, x, y, size, colour, align = 'left', weight = 700) {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

export function altitudeOf(state) {
  return Math.round(state.course.route.altBase + state.y * 430 + 420);
}
export function headingOf(state) {
  const h = state.course.route.heading + state.bank * 42 + state.vx * 16;
  return Math.round(((h % 360) + 360) % 360);
}

export function drawHud(ctx, state) {
  const route = state.course.route;
  // --- Primary flight panel: ALT / SPD / HDG, big enough to read shrunk.
  panel(ctx, 22, 20, 356, 96);
  const cells = [
    ['ALT · m', `${altitudeOf(state)}`],
    ['SPD · km/h', `${Math.round(state.speed)}`],
    ['HDG', `${String(headingOf(state)).padStart(3, '0')}°`],
  ];
  cells.forEach(([name, value], i) => {
    const cx = 44 + i * 118;
    label(ctx, name, cx, 42, 15, '#ffc45c');
    label(ctx, value, cx, 80, 37, '#ffffff', 'left', 900);
    if (i > 0) {
      ctx.strokeStyle = 'rgba(159,182,221,0.35)';
      ctx.beginPath();
      ctx.moveTo(cx - 14, 34);
      ctx.lineTo(cx - 14, 102);
      ctx.stroke();
    }
  });

  // --- Compass tape under the route name, top centre.
  panel(ctx, 440, 20, 400, 62);
  label(ctx, `${route.chinese} · ${route.name}`, 640, 38, 19, '#ffe2a8', 'center', 900);
  const heading = headingOf(state);
  ctx.save();
  ctx.beginPath();
  ctx.rect(452, 50, 376, 26);
  ctx.clip();
  for (let deg = -60; deg <= 60; deg += 15) {
    const shown = ((heading + deg) % 360 + 360) % 360;
    const x = 640 + deg * 3.1;
    const cardinalDeg = [0, 90, 180, 270].find(
      (c) => Math.min(Math.abs(shown - c), 360 - Math.abs(shown - c)) <= 7);
    const cardinal = cardinalDeg === undefined
      ? null : { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[cardinalDeg];
    label(ctx, cardinal || String(Math.round(shown / 10)), x, 64, cardinal ? 17 : 13,
      cardinal ? '#ffd76a' : '#9fb6dd', 'center', cardinal ? 900 : 600);
  }
  ctx.restore();
  ctx.fillStyle = '#ff5252';
  ctx.beginPath();
  ctx.moveTo(640, 50);
  ctx.lineTo(632, 40);
  ctx.lineTo(648, 40);
  ctx.closePath();
  ctx.fill();

  // --- Score and combo, top right.
  panel(ctx, 902, 20, 356, 96);
  label(ctx, 'SCORE', 926, 42, 16, '#ffc45c');
  label(ctx, state.score.toLocaleString('en-US'), 926, 80, 37, '#ffffff', 'left', 900);
  const comboColour = state.combo >= 5 ? '#ff9d45' : state.combo >= 2 ? '#ffd76a' : '#9fb6dd';
  label(ctx, `COMBO ×${Math.max(1, state.combo)}`, 1234, 42, 19, comboColour, 'right', 900);
  const timeColour = state.timeLeft < 12 ? '#ff6b6b' : '#dfe9ff';
  label(ctx, `⏱ ${Math.max(0, Math.ceil(state.timeLeft))}s`, 1234, 80, 28, timeColour, 'right', 900);

  // --- Ring progress pips beneath the compass.
  const rings = state.course.rings;
  const pipGap = Math.min(26, 380 / rings.length);
  const startX = 640 - (rings.length - 1) * pipGap / 2;
  rings.forEach((ring, i) => {
    const x = startX + i * pipGap;
    ctx.beginPath();
    ctx.arc(x, 104, ring.state === 'wait' && ring === nextRing(state) ? 8.5 : 6.5, 0, Math.PI * 2);
    ctx.fillStyle = ring.state === 'hit' ? '#ffd76a'
      : ring.state === 'graze' ? '#ff9d45'
        : ring.state === 'miss' ? '#5a6480' : 'rgba(16,28,56,0.85)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = ring === nextRing(state) ? '#ff5252' : 'rgba(255,215,106,0.75)';
    ctx.stroke();
  });
  label(ctx, `RING ${Math.min(state.ringsDone + 1, rings.length)} / ${rings.length}`,
    640, 128, 15, '#dfe9ff', 'center', 800);

  drawGauges(ctx, state);
  drawMinimap(ctx, state);
}

export function nextRing(state) {
  return state.course.rings.find((ring) => ring.state === 'wait') || null;
}

function gauge(ctx, x, y, w, name, value, colour, warn) {
  label(ctx, name, x, y, 15, warn ? '#ff6b6b' : '#ffc45c');
  ctx.fillStyle = 'rgba(20,32,62,0.9)';
  ctx.beginPath();
  ctx.roundRect(x + 62, y - 8, w, 16, 8);
  ctx.fill();
  const fill = Math.max(0, Math.min(1, value / 100));
  ctx.fillStyle = warn ? '#ff5252' : colour;
  if (fill > 0.01) {
    ctx.beginPath();
    ctx.roundRect(x + 62, y - 8, w * fill, 16, 8);
    ctx.fill();
  }
  label(ctx, `${Math.round(value)}`, x + 70 + w, y, 15, '#ffffff', 'left', 800);
}

function drawGauges(ctx, state) {
  panel(ctx, 22, 586, 372, 112);
  gauge(ctx, 40, 612, 218, 'HULL', state.hull, '#7ee2a0', state.hull < 30);
  gauge(ctx, 40, 644, 218, 'FUEL', state.fuel, '#ffc45c', state.fuel < 24);
  gauge(ctx, 40, 676, 218, 'BOOST', state.boostEnergy, '#6fc3ff', false);
}

function drawMinimap(ctx, state) {
  const x = 966;
  const y = 552;
  const w = 292;
  const h = 146;
  panel(ctx, x, y, w, h);
  label(ctx, 'ROUTE', x + 16, y + 20, 14, '#ffc45c');
  const rings = state.course.rings;
  const px = (ring) => x + 24 + (ring.z / state.course.length) * (w - 48);
  const py = (ring) => y + 92 - ring.y * 44;
  ctx.strokeStyle = 'rgba(255,215,106,0.55)';
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  rings.forEach((ring, i) => {
    if (i === 0) ctx.moveTo(px(ring), py(ring));
    else ctx.lineTo(px(ring), py(ring));
  });
  ctx.stroke();
  ctx.setLineDash([]);
  for (const ring of rings) {
    ctx.beginPath();
    ctx.arc(px(ring), py(ring), ring === nextRing(state) ? 6 : 4.2, 0, Math.PI * 2);
    ctx.fillStyle = ring.state === 'hit' ? '#ffd76a'
      : ring.state === 'miss' ? '#5a6480' : '#ff5252';
    ctx.fill();
  }
  // Aircraft marker sweeping along the route.
  const ax = x + 24 + Math.min(1, state.d / state.course.length) * (w - 48);
  const ay = y + 92 - state.y * 44;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(ax + 9, ay);
  ctx.lineTo(ax - 7, ay - 6);
  ctx.lineTo(ax - 3, ay);
  ctx.lineTo(ax - 7, ay + 6);
  ctx.closePath();
  ctx.fill();
  label(ctx, state.course.route.goal, x + w / 2, y + h - 16, 13.5, '#c9d8f5', 'center', 600);
}

// Guide beam and off-centre arrow toward the next ring.
export function drawGuide(ctx, state, ringScreen, planePos) {
  if (!ringScreen) return;
  const dx = ringScreen.x - planePos.x;
  const dy = ringScreen.y - (planePos.y - 120);
  const dist = Math.hypot(dx, dy);
  if (dist < 150) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,215,106,0.4)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([4, 12]);
  ctx.beginPath();
  ctx.moveTo(planePos.x, planePos.y - 150);
  ctx.lineTo(ringScreen.x, ringScreen.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function bigTitle(ctx, text, x, y, size, colour) {
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = size / 9;
  ctx.strokeStyle = 'rgba(8,14,36,0.88)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
}

export function drawTitle(ctx, state, t) {
  // The autopilot flies behind; the title sits in the sky above the plane.
  const bob = Math.sin(t * 1.6) * 4;
  bigTitle(ctx, '《雪夜航线》', 640, 158 + bob, 88, '#ffffff');
  ctx.save();
  ctx.shadowColor = 'rgba(255,170,60,0.85)';
  ctx.shadowBlur = 24;
  label(ctx, 'S N O W   N I G H T   R O U T E', 640, 220 + bob, 32, '#ffd76a', 'center', 900);
  ctx.restore();
  label(ctx, 'Thread the red-gold rings over a lantern-lit city in the snow',
    640, 252, 19, '#dfe9ff', 'center', 600);

  // Route cards; the selected route glows.
  ROUTES.forEach((route, i) => {
    const x = 250 + i * 272;
    const selected = i === state.routeIdx;
    panel(ctx, x, 268, 252, 104, selected ? 0.82 : 0.55);
    if (selected) {
      ctx.strokeStyle = '#ffd76a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(x, 268, 252, 104, 12);
      ctx.stroke();
    }
    label(ctx, `${i + 1} · ${route.chinese}`, x + 126, 296, 23,
      selected ? '#ffd76a' : '#ffffff', 'center', 900);
    label(ctx, route.name, x + 126, 326, 16, '#dfe9ff', 'center', 700);
    label(ctx, `${route.rings} rings · ${route.time}s`, x + 126, 350, 15, '#9fb6dd', 'center', 600);
  });

  const pulse = 0.75 + Math.sin(t * 4) * 0.25;
  ctx.globalAlpha = pulse;
  label(ctx, '▶  Press ENTER or click to take off', 640, 640, 27, '#ffffff', 'center', 900);
  ctx.globalAlpha = 1;
  label(ctx, 'WASD / mouse steer · SHIFT boost · Q/E throttle · P pause · M mute',
    724, 678, 16, '#c9d8f5', 'center', 600);
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(5,9,24,0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  bigTitle(ctx, 'PAUSED', 640, 300, 64, '#ffffff');
  label(ctx, 'P to resume · R to restart route · M mute', 640, 366, 21, '#dfe9ff', 'center', 700);
}

export function drawEndScreen(ctx, state) {
  ctx.fillStyle = 'rgba(5,9,24,0.52)';
  ctx.fillRect(0, 0, 1280, 720);
  const route = state.course.route;
  if (state.mode === 'clear') {
    bigTitle(ctx, '航线完成', 640, 196, 72, '#ffd76a');
    label(ctx, `${route.name} clear — next route unlocked`, 640, 258, 24, '#ffffff', 'center', 800);
  } else if (state.mode === 'victory') {
    bigTitle(ctx, '黎明着陆成功', 640, 196, 72, '#ffd76a');
    label(ctx, 'Touchdown at dawn — Snow Night Route complete!', 640, 258, 24, '#ffffff', 'center', 800);
  } else {
    bigTitle(ctx, '航班结束', 640, 196, 72, '#ff8a7a');
    label(ctx, state.endReason || 'The night wins this time', 640, 258, 24, '#ffffff', 'center', 800);
  }
  panel(ctx, 440, 300, 400, 208, 0.78);
  const rows = [
    ['Score', state.score.toLocaleString('en-US')],
    ['Rings threaded', `${state.ringsHit} / ${state.course.rings.length}`],
    ['Perfect centres', `${state.perfects}`],
    ['Best combo', `×${Math.max(1, state.bestCombo)}`],
    ['Hull remaining', `${Math.max(0, Math.round(state.hull))}%`],
  ];
  rows.forEach(([name, value], i) => {
    label(ctx, name, 480, 336 + i * 38, 19, '#9fb6dd');
    label(ctx, value, 800, 336 + i * 38, 21, '#ffffff', 'right', 900);
  });
  const prompt = state.mode === 'clear'
    ? 'ENTER — fly the next route'
    : state.mode === 'victory'
      ? 'ENTER — fly the whole night again'
      : 'ENTER — retry this route';
  label(ctx, prompt, 640, 566, 25, '#ffd76a', 'center', 900);
  label(ctx, '1 / 2 / 3 choose route · M mute', 640, 606, 16, '#c9d8f5', 'center', 600);
}
