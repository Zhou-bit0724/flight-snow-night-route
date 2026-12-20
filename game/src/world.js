// The snow-night world: gradient sky, moon and dawn sun, snowy ridge line,
// a lantern-lit city sliding beneath the aircraft, the river of lights, the
// dawn runway, and every object the pilot threads or dodges — red-gold
// target rings, snow squalls, radio towers and sky-lantern pickups.

export const VIEW_W = 1280;
export const VIEW_H = 720;
const HORIZON = 452;

// Project a world point (lateral x, vertical y, metres ahead dz) to screen.
// The camera trails the plane, so the world leans as the pilot manoeuvres.
export function project(state, wx, wy, dz) {
  const s = 350 / (dz + 95);
  return {
    x: VIEW_W / 2 + (wx - state.x * 0.6) * s * 440,
    y: 402 - (wy - state.y * 0.52) * s * 238,
    s,
  };
}

function hash(n) {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}

export function drawSky(ctx, state, t) {
  const pal = state.course.route.palette;
  const grad = ctx.createLinearGradient(0, 0, 0, HORIZON + 60);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(0.55, pal.skyMid);
  grad.addColorStop(1, pal.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Stars, thinning toward the lit horizon.
  for (let i = 0; i < 150; i++) {
    const sx = hash(i * 3 + 1) * VIEW_W;
    const sy = hash(i * 7 + 2) * 360;
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * 0.7 + i));
    ctx.globalAlpha = (1 - sy / 430) * 0.85 * tw;
    ctx.fillStyle = '#dfe9ff';
    const r = hash(i * 5) < 0.12 ? 2 : 1.2;
    ctx.fillRect(sx, sy, r, r);
  }
  ctx.globalAlpha = 1;

  if (pal.moon) {
    const mx = 1058 - state.x * 26;
    const my = 108 - state.y * 10;
    const glow = ctx.createRadialGradient(mx, my, 10, mx, my, 130);
    glow.addColorStop(0, 'rgba(235,242,255,0.5)');
    glow.addColorStop(1, 'rgba(235,242,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(mx - 140, my - 140, 280, 280);
    ctx.fillStyle = '#eef3ff';
    ctx.beginPath();
    ctx.arc(mx, my, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(180,196,228,0.55)';
    for (const [cx, cy, cr] of [[-12, -6, 8], [14, 10, 6], [4, -18, 5], [-20, 14, 5]]) {
      ctx.beginPath();
      ctx.arc(mx + cx, my + cy, cr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (pal.dawn) {
    const sx = 640 - state.x * 30;
    const sy = HORIZON - 26;
    const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, 340);
    glow.addColorStop(0, 'rgba(255,190,110,0.85)');
    glow.addColorStop(0.35, 'rgba(255,140,80,0.35)');
    glow.addColorStop(1, 'rgba(255,120,70,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - 360, sy - 360, 720, 720);
    ctx.fillStyle = '#ffd9a0';
    ctx.beginPath();
    ctx.arc(sx, sy, 46, 0, Math.PI * 2);
    ctx.fill();
  }

  // Snowy ridge line on the horizon, two parallax layers.
  ridge(ctx, state, 0.16, HORIZON - 64, 'rgba(38,54,92,0.85)', 54);
  ridge(ctx, state, 0.3, HORIZON - 30, 'rgba(24,36,66,0.95)', 38);
}

function ridge(ctx, state, parallax, baseY, colour, amp) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(0, HORIZON + 4);
  const shift = state.x * 90 * parallax + state.d * 0.004 * parallax;
  for (let sx = 0; sx <= VIEW_W; sx += 32) {
    const n = hash(Math.floor((sx + shift) / 64) + parallax * 100);
    const y = baseY - n * amp - Math.sin((sx + shift) * 0.008) * 12;
    ctx.lineTo(sx, y);
    // Snow cap glint on each peak.
    ctx.lineTo(sx + 16, y + 10 + hash(sx) * 8);
  }
  ctx.lineTo(VIEW_W, HORIZON + 4);
  ctx.closePath();
  ctx.fill();
}

// The city below: street-light avenues converging to the horizon, snow-dusted
// rooftops and towers of warm windows scrolling past in perspective.
export function drawCity(ctx, state, t) {
  const pal = state.course.route.palette;
  const horizon = HORIZON - state.y * 26;
  const grad = ctx.createLinearGradient(0, horizon, 0, VIEW_H);
  grad.addColorStop(0, pal.groundFar);
  grad.addColorStop(0.4, pal.ground);
  grad.addColorStop(1, '#0a1226');
  ctx.fillStyle = grad;
  ctx.fillRect(0, horizon, VIEW_W, VIEW_H - horizon);

  // Warm city glow hugging the horizon.
  const glow = ctx.createLinearGradient(0, horizon - 30, 0, horizon + 90);
  glow.addColorStop(0, 'rgba(255,180,90,0)');
  glow.addColorStop(0.45, 'rgba(255,180,90,0.20)');
  glow.addColorStop(1, 'rgba(255,180,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, horizon - 30, VIEW_W, 120);

  if (pal.river) drawRiver(ctx, state, horizon, t);

  // Avenue light rows rushing under the plane.
  for (const lane of [-1.55, -0.78, 0, 0.78, 1.55]) {
    for (let k = 0; k < 16; k++) {
      const dz = k * 58 - (state.d % 58) + 12;
      const p = project(state, lane, -1.42, dz);
      if (p.y < horizon - 4 || p.y > VIEW_H + 20) continue;
      const r = Math.max(1, p.s * 3.4);
      ctx.globalAlpha = Math.min(0.95, p.s * 0.75);
      ctx.fillStyle = lane === 0 ? '#ffe2a8' : '#ffc45c';
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  // A carpet of warm street and window light across the snowy ground, so the
  // city glows gold beneath the aircraft instead of falling to black.
  for (let k = 0; k < 260; k++) {
    const dz = 240 + hash(k * 7 + Math.floor(state.d / 90)) * 980;
    const lane = (hash(k * 13 + Math.floor(state.d / 90) * 3) - 0.5) * 4.6;
    const p = project(state, lane, -1.42, dz);
    if (p.y < horizon + 2 || p.y > VIEW_H) continue;
    ctx.globalAlpha = 0.3 + hash(k * 19) * 0.65;
    ctx.fillStyle = hash(k * 23) < 0.3 ? '#fff3cf' : '#ffbe55';
    const r = Math.max(1, p.s * 2.6);
    ctx.fillRect(p.x - r, p.y - r * 0.5, r * 2, r);
  }
  ctx.globalAlpha = 1;

  // Buildings: deterministic blocks on both banks of the flight corridor.
  const segLen = 62;
  const firstSeg = Math.floor(state.d / segLen);
  const lanes = [-2.55, -1.85, -1.28, 1.28, 1.85, 2.55];
  for (let k = 17; k >= 0; k--) {
    const seg = firstSeg + k;
    const dz = seg * segLen - state.d + 30;
    if (dz < 4) continue;
    for (let li = 0; li < lanes.length; li++) {
      const seed = seg * 17 + li * 131;
      if (hash(seed) < 0.16) continue;
      const lane = lanes[li] + (hash(seed + 1) - 0.5) * 0.22;
      const base = project(state, lane, -1.42, dz);
      const s = base.s;
      const w = 0.5 * s * 300;
      const h = (0.55 + hash(seed + 2) * 1.15) * s * 215;
      if (base.x + w < -60 || base.x - w > VIEW_W + 60) continue;
      const top = base.y - h;
      ctx.fillStyle = pal.building;
      ctx.fillRect(base.x - w / 2, top, w, h + 4);
      // Lit side face toward the corridor.
      ctx.fillStyle = 'rgba(90,120,190,0.20)';
      const faceW = w * 0.22;
      if (lane < 0) ctx.fillRect(base.x + w / 2 - faceW, top, faceW, h + 4);
      else ctx.fillRect(base.x - w / 2, top, faceW, h + 4);
      // Snow roof.
      ctx.fillStyle = 'rgba(232,240,255,0.9)';
      ctx.fillRect(base.x - w / 2 - 2, top - Math.max(2, s * 4), w + 4, Math.max(2.5, s * 5));
      // Warm windows.
      if (s > 0.34) {
        const cols = Math.max(2, Math.floor(w / 17));
        const rows = Math.max(2, Math.floor(h / 21));
        for (let cxi = 0; cxi < cols; cxi++) {
          for (let ryi = 0; ryi < rows; ryi++) {
            if (hash(seed * 3 + cxi * 41 + ryi * 97) < 0.34) continue;
            const wx = base.x - w / 2 + 6 + cxi * ((w - 12) / Math.max(1, cols - 1 || 1));
            const wy = top + 10 + ryi * ((h - 16) / Math.max(1, rows - 1 || 1));
            ctx.fillStyle = hash(seed + cxi + ryi) < 0.25 ? '#fff3cf' : '#ffbe55';
            ctx.globalAlpha = 0.55 + hash(seed + ryi * 7) * 0.45;
            ctx.fillRect(wx, wy, Math.max(2, s * 4.6), Math.max(2.5, s * 6));
          }
        }
        ctx.globalAlpha = 1;
      }
      // Rooftop beacon on the tall ones.
      if (hash(seed + 3) > 0.72) {
        ctx.fillStyle = Math.sin(t * 3 + seed) > 0 ? '#ff4d4d' : '#7a1f1f';
        ctx.beginPath();
        ctx.arc(base.x, top - Math.max(4, s * 8), Math.max(1.6, s * 3), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawRiver(ctx, state, horizon, t) {
  // A lantern-reflecting river ribbon down the middle of the city.
  ctx.beginPath();
  const left = [];
  const right = [];
  for (let k = 0; k <= 14; k++) {
    const dz = k * 70 - (state.d % 70) + 8;
    const bend = Math.sin((state.d + dz) * 0.0016) * 0.35;
    left.push(project(state, bend - 0.52, -1.42, dz));
    right.push(project(state, bend + 0.52, -1.42, dz));
  }
  ctx.moveTo(left[0].x, Math.max(left[0].y, horizon));
  for (const p of left) ctx.lineTo(p.x, p.y);
  for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i].x, right[i].y);
  ctx.closePath();
  const grad = ctx.createLinearGradient(0, horizon, 0, VIEW_H);
  grad.addColorStop(0, '#2c5f9e');
  grad.addColorStop(1, '#173763');
  ctx.fillStyle = grad;
  ctx.fill();
  // Golden reflections shimmering on the water.
  for (let k = 0; k < 42; k++) {
    const dz = hash(k * 13) * 900 + 30;
    const bend = Math.sin((state.d + dz) * 0.0016) * 0.35;
    const p = project(state, bend + (hash(k * 29) - 0.5) * 0.8, -1.42, dz);
    if (p.y < horizon || p.y > VIEW_H) continue;
    ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(t * 2 + k * 1.7));
    ctx.fillStyle = '#ffcf7a';
    ctx.fillRect(p.x - p.s * 9, p.y, p.s * 18, Math.max(1.2, p.s * 2));
  }
  ctx.globalAlpha = 1;
}

// The dawn runway: threshold bars, centreline and edge lights growing ahead.
export function drawRunway(ctx, state, t) {
  const remaining = state.course.length - state.d;
  if (state.course.route.palette.dawn !== true || remaining > 1500) return;
  const near = project(state, 0, -1.42, Math.max(6, remaining - 620));
  const far = project(state, 0, -1.42, remaining + 60);
  const nearHalf = 0.34 * near.s * 440;
  const farHalf = 0.34 * far.s * 440;
  ctx.fillStyle = '#2a3352';
  ctx.beginPath();
  ctx.moveTo(near.x - nearHalf, near.y);
  ctx.lineTo(far.x - farHalf, far.y);
  ctx.lineTo(far.x + farHalf, far.y);
  ctx.lineTo(near.x + nearHalf, near.y);
  ctx.closePath();
  ctx.fill();
  // Edge lights and centreline dashes.
  for (let k = 0; k < 12; k++) {
    const dz = Math.max(8, remaining - 600) + k * 58;
    for (const side of [-0.34, 0.34]) {
      const p = project(state, side, -1.42, dz);
      ctx.fillStyle = '#ffe9b0';
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1.4, p.s * 3.6), 0, Math.PI * 2);
      ctx.fill();
    }
    const c = project(state, 0, -1.42, dz + 26);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(c.x - Math.max(1, c.s * 2.4), c.y, Math.max(2, c.s * 4.8), Math.max(2, c.s * 9));
  }
  // PAPI-style approach lights: two red, two white when on glidepath.
  const papi = project(state, 0.48, -1.38, Math.max(20, remaining - 120));
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i < 2 ? '#ff4747' : '#ffffff';
    ctx.beginPath();
    ctx.arc(papi.x + i * Math.max(5, papi.s * 13), papi.y, Math.max(2, papi.s * 4.5), 0, Math.PI * 2);
    ctx.fill();
  }
  void t;
}

// One numbered target ring: red outer hoop, gold inner glow, pulsing when it
// is the next gate, dimmed once threaded, greyed when missed.
export function drawRing(ctx, state, ring, isNext, t) {
  const dz = ring.z - state.d;
  if (dz < -30 || dz > 1250) return;
  const p = project(state, ring.x, ring.y, Math.max(dz, 1));
  const radius = ring.r * p.s * 440;
  if (radius < 3) return;
  const pal = state.course.route.palette;
  const passed = ring.state === 'hit' || ring.state === 'graze';
  const missed = ring.state === 'miss';
  const pulse = isNext ? 1 + Math.sin(t * 5) * 0.035 : 1;
  const r = radius * pulse;

  ctx.save();
  if (isNext) {
    const glow = ctx.createRadialGradient(p.x, p.y, r * 0.55, p.x, p.y, r * 1.45);
    glow.addColorStop(0, 'rgba(255,190,80,0)');
    glow.addColorStop(0.72, 'rgba(255,170,60,0.28)');
    glow.addColorStop(1, 'rgba(255,150,50,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 1.45, 0, Math.PI * 2);
    ctx.fill();
  }
  // Fade as the hoop rushes past the camera instead of filling the frame.
  const nearFade = dz < 140 ? Math.max(0, dz / 140) : 1;
  ctx.globalAlpha = (missed ? 0.32 : passed ? 0.45 : 1) * nearFade;
  // Outer red hoop with white segment ticks, like a festival gate.
  ctx.lineWidth = Math.max(3, r * 0.085);
  ctx.strokeStyle = missed ? '#8b93a8' : pal.ringEdge;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = Math.max(2, r * 0.05);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + t * (isNext ? 0.35 : 0);
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, a, a + 0.32);
    ctx.stroke();
  }
  // Inner gold hoop.
  ctx.lineWidth = Math.max(2.5, r * 0.055);
  ctx.strokeStyle = missed ? '#6d7488' : pal.ring;
  ctx.shadowColor = 'rgba(255,180,70,0.9)';
  ctx.shadowBlur = isNext ? 22 : 8;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r * 0.88, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  // Perfect-centre marker.
  if (isNext) {
    ctx.strokeStyle = 'rgba(255,240,200,0.75)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 7]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 0.38, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Number badge at the top of the hoop.
  const badgeR = Math.max(11, Math.min(30, r * 0.17));
  ctx.fillStyle = isNext ? '#e33b3b' : 'rgba(20,30,58,0.9)';
  ctx.beginPath();
  ctx.arc(p.x, p.y - r, badgeR, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#ffd76a';
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 ${Math.round(badgeR * 1.15)}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(ring.n), p.x, p.y - r + 1);
  ctx.restore();
}

// Snow squall cloud: a churning grey-white mass with streaking snow. Flying
// through it whites out the view, bleeds speed and dents the hull.
export function drawSquall(ctx, state, hazard, t) {
  const dz = hazard.z - state.d;
  if (dz < -40 || dz > 1100) return;
  const p = project(state, hazard.x, hazard.y, Math.max(dz, 1));
  const r = Math.min(205, hazard.r * p.s * 440);
  if (r < 6) return;
  ctx.save();
  for (let i = 0; i < 9; i++) {
    const a = hash(hazard.seed + i * 7) * Math.PI * 2;
    const dist = r * (0.25 + hash(hazard.seed + i * 13) * 0.5);
    const cx = p.x + Math.cos(a + t * 0.22) * dist;
    const cy = p.y + Math.sin(a + t * 0.18) * dist * 0.55;
    const cr = r * (0.34 + hash(hazard.seed + i * 3) * 0.3);
    const grad = ctx.createRadialGradient(cx, cy, cr * 0.1, cx, cy, cr);
    grad.addColorStop(0, 'rgba(226,234,248,0.66)');
    grad.addColorStop(0.7, 'rgba(168,184,214,0.4)');
    grad.addColorStop(1, 'rgba(150,168,205,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, cr, 0, Math.PI * 2);
    ctx.fill();
  }
  // Streaking snow inside the squall.
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = Math.max(1, r * 0.012);
  for (let i = 0; i < 16; i++) {
    const sx = p.x + (hash(hazard.seed + i * 31 + Math.floor(t * 6)) - 0.5) * r * 1.7;
    const sy = p.y + (hash(hazard.seed + i * 47 + Math.floor(t * 6)) - 0.5) * r * 0.95;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx - r * 0.09, sy + r * 0.05);
    ctx.stroke();
  }
  ctx.restore();
}

// Radio tower: a lattice mast with a blinking red beacon, rooted in the city.
export function drawTower(ctx, state, hazard, t) {
  const dz = hazard.z - state.d;
  if (dz < -30 || dz > 1100) return;
  const top = project(state, hazard.x, 0.34, Math.max(dz, 1));
  const base = project(state, hazard.x, -1.42, Math.max(dz, 1));
  const halfTop = Math.max(2, top.s * 9);
  const halfBase = Math.max(5, base.s * 30);
  ctx.save();
  ctx.strokeStyle = 'rgba(150,170,215,0.9)';
  ctx.lineWidth = Math.max(1.4, top.s * 3);
  ctx.beginPath();
  ctx.moveTo(base.x - halfBase, base.y);
  ctx.lineTo(top.x - halfTop, top.y);
  ctx.moveTo(base.x + halfBase, base.y);
  ctx.lineTo(top.x + halfTop, top.y);
  const rungs = 7;
  for (let i = 1; i < rungs; i++) {
    const k = i / rungs;
    const y = base.y + (top.y - base.y) * k;
    const half = halfBase + (halfTop - halfBase) * k;
    const cx = base.x + (top.x - base.x) * k;
    ctx.moveTo(cx - half, y);
    ctx.lineTo(cx + half, y);
    ctx.moveTo(cx - half, y);
    ctx.lineTo(cx + half, y - (base.y - top.y) / rungs);
  }
  ctx.stroke();
  // Cross arms and blinking beacon.
  ctx.beginPath();
  ctx.moveTo(top.x - halfTop * 3.2, top.y + 8 * top.s);
  ctx.lineTo(top.x + halfTop * 3.2, top.y + 8 * top.s);
  ctx.stroke();
  const blink = Math.sin(t * 4 + hazard.seed) > 0.2;
  if (blink) {
    const glow = ctx.createRadialGradient(top.x, top.y, 1, top.x, top.y, 34 * top.s + 8);
    glow.addColorStop(0, 'rgba(255,70,70,0.8)');
    glow.addColorStop(1, 'rgba(255,70,70,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(top.x - 60, top.y - 60, 120, 120);
  }
  ctx.fillStyle = blink ? '#ff5252' : '#8c2b2b';
  ctx.beginPath();
  ctx.arc(top.x, top.y, Math.max(2.4, top.s * 6), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Sky-lantern pickup: a glowing paper lantern drifting on the route.
export function drawLantern(ctx, state, pickup, t) {
  if (pickup.taken) return;
  const dz = pickup.z - state.d;
  if (dz < -20 || dz > 1000) return;
  const bob = Math.sin(t * 1.8 + pickup.seed) * 0.045;
  const p = project(state, pickup.x, pickup.y + bob, Math.max(dz, 1));
  const r = Math.min(44, Math.max(4, 0.11 * p.s * 440));
  ctx.save();
  const glow = ctx.createRadialGradient(p.x, p.y, r * 0.2, p.x, p.y, r * 2.6);
  glow.addColorStop(0, 'rgba(255,190,90,0.75)');
  glow.addColorStop(1, 'rgba(255,160,60,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r * 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff9d45';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, r * 0.78, r, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, r * 0.45, r * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(160,60,20,0.8)';
  ctx.lineWidth = Math.max(1, r * 0.07);
  for (const k of [-0.5, 0, 0.5]) {
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, Math.abs(r * 0.78 * k) + 0.5, r, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#fff6dd';
  ctx.font = `800 ${Math.max(9, r * 0.85)}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('福', p.x, p.y + 1);
  ctx.restore();
}

// Foreground snowfall, denser and faster when boosting through the night.
export function drawSnowfall(ctx, state, t, density) {
  ctx.save();
  ctx.fillStyle = '#ffffff';
  const count = Math.floor(90 * density);
  for (let i = 0; i < count; i++) {
    const speed = 60 + hash(i * 3) * 130 + state.speed * 0.22;
    const sx = ((hash(i * 11) * VIEW_W - t * (24 + state.bank * 90) - state.x * 40) % VIEW_W + VIEW_W) % VIEW_W;
    const sy = (hash(i * 17) * VIEW_H + t * speed) % VIEW_H;
    const r = 0.9 + hash(i * 23) * 2.3;
    ctx.globalAlpha = 0.25 + hash(i * 29) * 0.6;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
