// The aircraft: a big twin-engine airliner seen from chase view, painted
// entirely in code — swept wings with red tips, glass canopy, window line,
// gold cheatline, glowing engines, blinking nav lights and contrails.
// It banks, pitches and flares its exhaust with the pilot's inputs.

export function planeScreenPos(state) {
  return {
    x: 640 + state.x * 175,
    y: 468 - state.y * 148,
  };
}

export function drawPlane(ctx, state, t) {
  const pos = planeScreenPos(state);
  const boost = state.boosting && state.mode === 'play';
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.rotate(state.bank * 0.52);
  const pitchScale = 1 - state.pitch * 0.06;
  ctx.scale(1, pitchScale);

  drawContrails(ctx, state, t, boost);
  drawWing(ctx, -1, state, t);
  drawWing(ctx, 1, state, t);
  drawTailplane(ctx, -1);
  drawTailplane(ctx, 1);
  drawFuselage(ctx, state, t);
  drawFin(ctx);
  drawEngine(ctx, -128, 34, boost, t);
  drawEngine(ctx, 128, 34, boost, t);
  if (boost) drawBoostFlames(ctx, t);

  ctx.restore();
  return pos;
}

function drawContrails(ctx, state, t, boost) {
  for (const side of [-1, 1]) {
    const tipX = side * 292;
    const tipY = 58;
    const grad = ctx.createLinearGradient(tipX, tipY, tipX + side * 30, tipY + 190);
    grad.addColorStop(0, boost ? 'rgba(255,220,170,0.55)' : 'rgba(220,232,255,0.4)');
    grad.addColorStop(1, 'rgba(220,232,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(tipX - 5, tipY);
    ctx.quadraticCurveTo(
      tipX + side * (16 + Math.sin(t * 3 + side) * 5), tipY + 95,
      tipX + side * 34, tipY + 195,
    );
    ctx.quadraticCurveTo(tipX + side * 4, tipY + 95, tipX + 6, tipY + 4);
    ctx.closePath();
    ctx.fill();
  }
  void state;
}

function drawWing(ctx, side, state, t) {
  // Swept main wing, root at the fuselage, red winglet at the tip.
  const flex = Math.sin(t * 2.2) * 2.5 + Math.abs(state.bank) * 7;
  const rootX = side * 34;
  const tipX = side * 298;
  const tipY = 62 - flex;
  const grad = ctx.createLinearGradient(rootX, 0, tipX, tipY);
  grad.addColorStop(0, '#e8edf7');
  grad.addColorStop(0.55, '#b9c6de');
  grad.addColorStop(1, '#7e92b8');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(rootX, -38);
  ctx.quadraticCurveTo(side * 170, -6 - flex * 0.4, tipX, tipY - 14);
  ctx.lineTo(tipX - side * 6, tipY + 16);
  ctx.quadraticCurveTo(side * 165, 44, rootX, 58);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(40,58,96,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Gold cheatline sweeping along the wing.
  ctx.strokeStyle = '#e8a93c';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(rootX + side * 8, 6);
  ctx.quadraticCurveTo(side * 170, 22 - flex * 0.4, tipX - side * 26, tipY + 2);
  ctx.stroke();

  // Panel lines and flap hinges.
  ctx.strokeStyle = 'rgba(52,72,112,0.4)';
  ctx.lineWidth = 1.6;
  for (const k of [0.34, 0.58, 0.8]) {
    const px = rootX + (tipX - rootX) * k;
    const py = -20 + (tipY + 20) * k;
    ctx.beginPath();
    ctx.moveTo(px, py - 12);
    ctx.lineTo(px - side * 8, py + 26);
    ctx.stroke();
  }

  // Red winglet.
  ctx.fillStyle = '#d92b2b';
  ctx.beginPath();
  ctx.moveTo(tipX - side * 4, tipY + 14);
  ctx.lineTo(tipX + side * 4, tipY - 30);
  ctx.lineTo(tipX + side * 20, tipY - 22);
  ctx.lineTo(tipX + side * 8, tipY + 16);
  ctx.closePath();
  ctx.fill();

  // Navigation light: red port, green starboard, strobing.
  const strobe = (t * 1.4 + (side < 0 ? 0 : 0.5)) % 1 < 0.12;
  ctx.fillStyle = side < 0 ? '#ff4040' : '#38e07a';
  ctx.shadowColor = ctx.fillStyle;
  ctx.shadowBlur = strobe ? 26 : 10;
  ctx.beginPath();
  ctx.arc(tipX + side * 8, tipY - 4, strobe ? 6 : 4.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
}

function drawTailplane(ctx, side) {
  const grad = ctx.createLinearGradient(0, 96, side * 128, 128);
  grad.addColorStop(0, '#dfe7f4');
  grad.addColorStop(1, '#8fa3c4');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(side * 16, 92);
  ctx.quadraticCurveTo(side * 78, 104, side * 132, 126);
  ctx.lineTo(side * 124, 142);
  ctx.quadraticCurveTo(side * 64, 132, side * 14, 128);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(40,58,96,0.5)';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = '#d92b2b';
  ctx.beginPath();
  ctx.moveTo(side * 118, 122);
  ctx.lineTo(side * 132, 126);
  ctx.lineTo(side * 124, 142);
  ctx.lineTo(side * 110, 138);
  ctx.closePath();
  ctx.fill();
}

function drawFuselage(ctx, state, t) {
  // Long body from nose (away, up-screen) to tail cone (near, down-screen).
  const grad = ctx.createLinearGradient(-46, 0, 46, 0);
  grad.addColorStop(0, '#93a7c8');
  grad.addColorStop(0.28, '#f2f5fb');
  grad.addColorStop(0.52, '#ffffff');
  grad.addColorStop(0.78, '#c3d0e6');
  grad.addColorStop(1, '#7e92b8');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, -168);
  ctx.bezierCurveTo(30, -150, 44, -96, 46, -30);
  ctx.bezierCurveTo(47, 40, 40, 104, 22, 138);
  ctx.quadraticCurveTo(0, 150, -22, 138);
  ctx.bezierCurveTo(-40, 104, -47, 40, -46, -30);
  ctx.bezierCurveTo(-44, -96, -30, -150, 0, -168);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(40,58,96,0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Red belly band and gold cheatlines running the length of the hull.
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#c92424';
  ctx.fillRect(-48, 74, 96, 80);
  ctx.fillStyle = '#e8a93c';
  ctx.fillRect(-48, 66, 96, 8);
  const shade = ctx.createLinearGradient(-48, 0, 48, 0);
  shade.addColorStop(0, 'rgba(30,48,86,0.4)');
  shade.addColorStop(0.35, 'rgba(30,48,86,0)');
  shade.addColorStop(0.7, 'rgba(30,48,86,0)');
  shade.addColorStop(1, 'rgba(30,48,86,0.45)');
  ctx.fillStyle = shade;
  ctx.fillRect(-48, -172, 96, 326);
  ctx.restore();

  // Glass canopy with a moonlit glint.
  const canopy = ctx.createLinearGradient(-24, -150, 24, -96);
  canopy.addColorStop(0, '#9fd4ff');
  canopy.addColorStop(0.45, '#2c5f96');
  canopy.addColorStop(1, '#122c52');
  ctx.fillStyle = canopy;
  ctx.beginPath();
  ctx.ellipse(0, -122, 25, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.ellipse(-9, -136, 7, 15, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(16,34,66,0.8)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, -154);
  ctx.lineTo(0, -92);
  ctx.stroke();

  // Lit cabin windows down both sides.
  for (let i = 0; i < 9; i++) {
    const wy = -74 + i * 17;
    const inset = 33 - Math.abs(i - 4) * 1.1;
    for (const side of [-1, 1]) {
      ctx.fillStyle = (i + (side > 0 ? 1 : 0)) % 4 === 0 ? '#8fb6dd' : '#ffd98a';
      ctx.beginPath();
      ctx.ellipse(side * inset, wy, 4.6, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Airline titles and registration, read over the wing.
  ctx.fillStyle = '#17325e';
  ctx.font = '900 19px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('雪夜航空', 0, -52);
  ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fillText('SNOW-07', 0, 112);

  // Anti-collision beacon pulsing on the spine.
  const beacon = Math.sin(t * 5.2) > 0.55;
  ctx.fillStyle = beacon ? '#ff5252' : '#a33';
  ctx.shadowColor = '#ff4040';
  ctx.shadowBlur = beacon ? 20 : 4;
  ctx.beginPath();
  ctx.arc(0, 22, 4.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  void state;
}

function drawFin(ctx) {
  // Vertical stabiliser rising toward the camera at the tail.
  const grad = ctx.createLinearGradient(0, 52, 0, 150);
  grad.addColorStop(0, '#e03434');
  grad.addColorStop(1, '#9c1616');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, 46);
  ctx.quadraticCurveTo(15, 92, 13, 140);
  ctx.lineTo(-13, 140);
  ctx.quadraticCurveTo(-15, 92, 0, 46);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,10,10,0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Gold lantern roundel on the fin.
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.arc(0, 104, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b01c1c';
  ctx.font = '900 13px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('雪', 0, 105);
}

function drawEngine(ctx, cx, cy, boost, t) {
  // Pylon and nacelle slung under each wing, intake facing away.
  ctx.fillStyle = '#aebdd6';
  ctx.fillRect(cx - 5, cy - 42, 10, 30);
  const grad = ctx.createLinearGradient(cx - 26, cy, cx + 26, cy);
  grad.addColorStop(0, '#7e92b8');
  grad.addColorStop(0.4, '#eef2fa');
  grad.addColorStop(1, '#6d82a8');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 27, 40, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(40,58,96,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#c92424';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 24, 24, 15, 0, 0, Math.PI);
  ctx.fill();
  // Exhaust core: idle amber, boost white-hot with flicker.
  const flicker = boost ? 0.85 + Math.random() * 0.3 : 1;
  const core = ctx.createRadialGradient(cx, cy + 30, 1, cx, cy + 30, 17 * flicker);
  core.addColorStop(0, boost ? '#ffffff' : '#ffe9b0');
  core.addColorStop(0.45, boost ? '#ffb84d' : '#ff9d45');
  core.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(cx, cy + 30, 17 * flicker, 0, Math.PI * 2);
  ctx.fill();
  void t;
}

function drawBoostFlames(ctx, t) {
  for (const cx of [-128, 128]) {
    const len = 96 + Math.sin(t * 42 + cx) * 18 + Math.random() * 22;
    const grad = ctx.createLinearGradient(0, 66, 0, 66 + len);
    grad.addColorStop(0, 'rgba(255,246,220,0.95)');
    grad.addColorStop(0.35, 'rgba(255,170,70,0.8)');
    grad.addColorStop(1, 'rgba(255,90,40,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(cx - 13, 64);
    ctx.quadraticCurveTo(cx, 66 + len, cx + 13, 64);
    ctx.quadraticCurveTo(cx, 84, cx - 13, 64);
    ctx.closePath();
    ctx.fill();
  }
}
