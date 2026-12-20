// Snow Night Route 《雪夜航线》 — a chase-view flight game over a snowy,
// lantern-lit city. Thread numbered red-gold rings in sequence across three
// routes, dodge snow squalls and radio towers, manage fuel, boost and hull,
// and bring her home to a dawn runway. Everything is drawn and synthesized
// in code; the game loads nothing from the network.
//
// This module owns the game state and rules; rendering lives in world.js,
// plane.js and hud.js, input in input.js, sound in audio.js.

import { ROUTES, buildCourse } from './courses.js';
import { createInput } from './input.js';
import { FlightAudio } from './audio.js';
import { Effects } from './effects.js';
import {
  VIEW_W, VIEW_H, project, drawSky, drawCity, drawRunway,
  drawRing, drawSquall, drawTower, drawLantern, drawSnowfall,
} from './world.js';
import { drawPlane, planeScreenPos } from './plane.js';
import { drawHud, drawGuide, drawTitle, drawPause, drawEndScreen, nextRing } from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const audio = new FlightAudio();
const effects = new Effects();
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

const state = {
  mode: 'title', // title | play | pause | clear | victory | over
  routeIdx: 0,
  course: buildCourse(0),
  d: 0, x: 0, y: 0.05, vx: 0, vy: 0, bank: 0, pitch: 0,
  speed: 330, throttle: 0.55, boosting: false,
  boostEnergy: 80, fuel: 100, hull: 100, timeLeft: 60,
  score: 0, totalScore: 0, combo: 0, bestCombo: 0,
  ringsDone: 0, ringsHit: 0, perfects: 0, grazes: 0, missed: 0,
  invuln: 0, endReason: '', t: 0, shot: null,
};

function loadRoute(routeIdx, keepScore) {
  state.routeIdx = routeIdx;
  state.course = buildCourse(routeIdx);
  state.d = 0;
  state.x = 0;
  state.y = 0.05;
  state.vx = 0;
  state.vy = 0;
  state.bank = 0;
  state.pitch = 0;
  state.speed = 320;
  state.throttle = 0.55;
  state.boosting = false;
  state.boostEnergy = 80;
  state.fuel = state.course.route.fuel;
  state.hull = 100;
  state.timeLeft = state.course.route.time;
  state.combo = 0;
  state.ringsDone = 0;
  state.ringsHit = 0;
  state.perfects = 0;
  state.grazes = 0;
  state.missed = 0;
  state.invuln = 0;
  if (!keepScore) {
    state.score = 0;
    state.totalScore = 0;
    state.bestCombo = 0;
  }
}

function launch(routeIdx) {
  audio.unlock();
  audio.click();
  loadRoute(routeIdx, routeIdx > 0 && state.mode === 'clear');
  state.mode = 'play';
  effects.popup(640, 300, `${state.course.route.chinese} · ${state.course.route.name}`,
    '#ffffff', 34);
}

function endRoute(mode, reason) {
  state.mode = mode;
  state.endReason = reason || '';
  audio.update(0, false, false);
  if (mode === 'clear' || mode === 'victory') audio.fanfare();
  else audio.thud();
}

const input = createInput(canvas, (action) => {
  if (action === 'm') {
    audio.unlock();
    audio.setMuted(!audio.muted);
    return;
  }
  if (['1', '2', '3'].includes(action) && state.mode !== 'play') {
    state.routeIdx = Number(action) - 1;
    loadRoute(state.routeIdx, false);
    if (state.mode !== 'title') state.mode = 'title';
    return;
  }
  if (action === 'p' || action === 'escape') {
    if (state.mode === 'play') state.mode = 'pause';
    else if (state.mode === 'pause') state.mode = 'play';
    return;
  }
  if (action === 'r' && (state.mode === 'play' || state.mode === 'pause' || state.mode === 'over')) {
    launch(state.routeIdx);
    return;
  }
  if (action === 'enter' || action === 'click') {
    if (state.mode === 'title') launch(state.routeIdx);
    else if (state.mode === 'clear') launch(Math.min(2, state.routeIdx + 1));
    else if (state.mode === 'victory') launch(0);
    else if (state.mode === 'over') launch(state.routeIdx);
  }
});

// ---- Rules -----------------------------------------------------------------

function crossRing(ring) {
  state.ringsDone++;
  const dist = Math.hypot(state.x - ring.x, state.y - ring.y);
  const pos = planeScreenPos(state);
  if (dist <= ring.r * 0.38) {
    ring.state = 'hit';
    state.ringsHit++;
    state.perfects++;
    state.combo = Math.min(8, state.combo + 1);
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    const points = 500 * Math.max(1, state.combo);
    state.score += points;
    state.timeLeft += 3;
    state.boostEnergy = clamp(state.boostEnergy + 16, 0, 100);
    effects.popup(pos.x, pos.y - 210, `PERFECT +${points}`, '#ffd76a', 40);
    const p = project(state, ring.x, ring.y, 40);
    effects.burst(p.x, p.y, '#ffcf5e', 34);
    audio.ringChime(state.combo, true);
  } else if (dist <= ring.r) {
    ring.state = 'hit';
    state.ringsHit++;
    state.combo = Math.min(8, state.combo + 1);
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    const points = 300 * Math.max(1, state.combo);
    state.score += points;
    state.timeLeft += 2;
    state.boostEnergy = clamp(state.boostEnergy + 10, 0, 100);
    effects.popup(pos.x, pos.y - 210, `+${points}`, '#ffe2a8', 36);
    audio.ringChime(state.combo, false);
  } else if (dist <= ring.r * 1.38) {
    ring.state = 'graze';
    state.grazes++;
    const points = 120;
    state.score += points;
    effects.popup(pos.x, pos.y - 210, `GRAZE +${points}`, '#ff9d45', 32);
    audio.graze();
  } else {
    ring.state = 'miss';
    state.missed++;
    state.combo = 0;
    effects.popup(pos.x, pos.y - 210, 'MISSED', '#ff8a7a', 34);
    audio.miss();
  }
}

function hitHazard(hazard) {
  if (hazard.hit || state.invuln > 0) return;
  const dist = Math.hypot(state.x - hazard.x, state.y - hazard.y);
  if (hazard.kind === 'tower') {
    // A tower is a vertical mast: lateral closeness below its beacon hurts.
    if (Math.abs(state.x - hazard.x) > 0.17 || state.y > 0.42) return;
  } else if (dist > hazard.r * 0.82) {
    return;
  }
  hazard.hit = true;
  state.invuln = 1.1;
  state.combo = 0;
  const pos = planeScreenPos(state);
  if (hazard.kind === 'cloud') {
    state.hull -= 13;
    state.speed = Math.max(190, state.speed - 85);
    state.fuel = Math.max(0, state.fuel - 4);
    effects.squall();
    effects.popup(pos.x, pos.y - 215, 'SNOW SQUALL! HULL -13', '#dfe9ff', 32);
  } else {
    state.hull -= 24;
    effects.damage(14);
    effects.popup(pos.x, pos.y - 215, 'TOWER STRIKE! HULL -24', '#ff8a7a', 34);
    effects.burst(pos.x, pos.y - 60, '#ff9d45', 30);
  }
  audio.thud();
  if (state.hull <= 0) {
    state.hull = 0;
    endRoute('over', 'Hull gone — she limps down into the snow');
  }
}

function collectLantern(pickup) {
  if (pickup.taken) return;
  const dist = Math.hypot(state.x - pickup.x, state.y - pickup.y);
  if (dist > 0.36) return;
  pickup.taken = true;
  state.fuel = clamp(state.fuel + 20, 0, 100);
  state.boostEnergy = clamp(state.boostEnergy + 34, 0, 100);
  state.score += 150;
  const pos = planeScreenPos(state);
  effects.popup(pos.x, pos.y - 215, 'LANTERN +150 · FUEL +20', '#ffd98a', 30);
  effects.burst(pos.x, pos.y - 120, '#ffb84d', 22);
  audio.lantern();
}

function finishRoute() {
  const timeBonus = Math.round(Math.max(0, state.timeLeft)) * 25;
  const hullBonus = Math.round(state.hull) * 12;
  const ringBonus = state.ringsHit * 100;
  state.score += timeBonus + hullBonus + ringBonus;
  const pos = planeScreenPos(state);
  effects.popup(pos.x, pos.y - 230,
    `BONUS +${timeBonus + hullBonus + ringBonus}`, '#ffd76a', 38);
  effects.burst(640, 330, '#ffd76a', 60);
  if (state.routeIdx >= ROUTES.length - 1) {
    endRoute('victory');
  } else {
    endRoute('clear');
  }
}

function updatePlay(dt, now) {
  const axes = input.axes(now);
  if (axes.throttleUp) state.throttle = clamp(state.throttle + dt * 0.55, 0.08, 1);
  if (axes.throttleDown) state.throttle = clamp(state.throttle - dt * 0.55, 0.08, 1);

  state.boosting = axes.boost && state.boostEnergy > 1 && state.fuel > 0;
  if (state.boosting) state.boostEnergy = Math.max(0, state.boostEnergy - dt * 26);
  else state.boostEnergy = clamp(state.boostEnergy + dt * 4.5, 0, 100);

  const targetSpeed = 205 + state.throttle * 235 + (state.boosting ? 135 : 0);
  state.speed += (targetSpeed - state.speed) * Math.min(1, dt * 1.7);

  // Steering: keyboard velocity, or chase the pointer's sky position.
  const agility = 1.55 - (state.speed - 200) / 900;
  if (axes.mouseTarget) {
    const tx = clamp(axes.mouseTarget.x, -1.18, 1.18);
    const ty = clamp(axes.mouseTarget.y, -0.82, 0.92);
    state.vx += ((tx - state.x) * 3.4 - state.vx) * Math.min(1, dt * 5);
    state.vy += ((ty - state.y) * 3.1 - state.vy) * Math.min(1, dt * 5);
  } else {
    state.vx += (axes.steerX * agility - state.vx) * Math.min(1, dt * (axes.steerX ? 4.2 : 2.6));
    state.vy += (axes.steerY * agility * 0.82 - state.vy) * Math.min(1, dt * (axes.steerY ? 4.2 : 2.6));
  }
  state.x = clamp(state.x + state.vx * dt, -1.22, 1.22);
  state.y = clamp(state.y + state.vy * dt, -0.86, 0.96);
  state.bank += (clamp(state.vx * 0.85, -1, 1) - state.bank) * Math.min(1, dt * 6);
  state.pitch += (clamp(state.vy, -1, 1) - state.pitch) * Math.min(1, dt * 5);

  const prevD = state.d;
  state.d += (state.speed / 3.6) * dt;
  state.timeLeft -= dt;
  state.fuel -= dt * (0.92 + state.throttle * 0.55 + (state.boosting ? 1.5 : 0));
  state.invuln = Math.max(0, state.invuln - dt);

  for (const ring of state.course.rings) {
    if (ring.state === 'wait' && prevD < ring.z && state.d >= ring.z) crossRing(ring);
  }
  for (const hazard of state.course.hazards) {
    if (prevD < hazard.z && state.d >= hazard.z) hitHazard(hazard);
  }
  for (const pickup of state.course.pickups) {
    if (prevD < pickup.z && state.d >= pickup.z) collectLantern(pickup);
  }

  if (state.mode !== 'play') return; // a hazard may have ended the route
  if (state.d >= state.course.length) finishRoute();
  else if (state.timeLeft <= 0) endRoute('over', 'Out of time — the rings go dark');
  else if (state.fuel <= 0) {
    state.fuel = 0;
    endRoute('over', 'Tanks dry over the snow — catch more lanterns');
  }
  audio.update(state.speed, state.boosting, state.mode === 'play');
}

// Attract mode behind the title: the autopilot weaves through route one.
function updateTitle(dt) {
  state.d += 62 * dt;
  const ring = nextRing(state);
  if (ring) {
    state.x += (clamp(ring.x, -0.8, 0.8) - state.x) * Math.min(1, dt * 0.9);
    state.y += (clamp(ring.y, -0.4, 0.55) - state.y) * Math.min(1, dt * 0.9);
    if (state.d >= ring.z) ring.state = 'hit';
  }
  state.bank = Math.sin(state.t * 0.9) * 0.34;
  state.pitch = Math.cos(state.t * 0.7) * 0.22;
  state.speed = 348 + Math.sin(state.t * 0.5) * 26;
  if (state.d > state.course.length - 300) {
    const keep = state.routeIdx;
    loadRoute(keep, false);
  }
}

// ---- Rendering -------------------------------------------------------------

function render() {
  const t = state.t;
  const offset = effects.shakeOffset();
  ctx.save();
  ctx.translate(offset.x, offset.y);

  drawSky(ctx, state, t);
  drawCity(ctx, state, t);
  drawRunway(ctx, state, t);

  // Course objects far-to-near so nearer gates paint over farther ones.
  const objects = [];
  for (const ring of state.course.rings) objects.push({ z: ring.z, kind: 'ring', obj: ring });
  for (const hazard of state.course.hazards) objects.push({ z: hazard.z, kind: hazard.kind, obj: hazard });
  for (const pickup of state.course.pickups) objects.push({ z: pickup.z, kind: 'lantern', obj: pickup });
  objects.sort((a, b) => b.z - a.z);
  const upcoming = nextRing(state);
  for (const item of objects) {
    if (item.kind === 'ring') drawRing(ctx, state, item.obj, item.obj === upcoming, t);
    else if (item.kind === 'cloud') drawSquall(ctx, state, item.obj, t);
    else if (item.kind === 'tower') drawTower(ctx, state, item.obj, t);
    else drawLantern(ctx, state, item.obj, t);
  }

  const pos = planeScreenPos(state);
  if (state.mode === 'play' && upcoming) {
    const dz = upcoming.z - state.d;
    if (dz > 0 && dz < 1100) {
      drawGuide(ctx, state, project(state, upcoming.x, upcoming.y, dz), pos);
    }
  }

  drawPlane(ctx, state, t);
  drawSnowfall(ctx, state, t, state.boosting ? 1.5 : 1);

  // Soft vignette to seat the instruments.
  const vignette = ctx.createRadialGradient(640, 360, 430, 640, 360, 820);
  vignette.addColorStop(0, 'rgba(4,8,20,0)');
  vignette.addColorStop(1, 'rgba(4,8,20,0.42)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  ctx.restore();

  if (state.mode !== 'title') drawHud(ctx, state);
  else drawHud(ctx, state);
  effects.draw(ctx, VIEW_W, VIEW_H);

  if (state.mode === 'title') drawTitle(ctx, state, t);
  else if (state.mode === 'pause') drawPause(ctx);
  else if (state.mode === 'clear' || state.mode === 'victory' || state.mode === 'over') {
    drawEndScreen(ctx, state);
  }
}

// ---- Staged screenshots ------------------------------------------------------
// ?shot=cover|river|dawn|title parks the game in a representative moment so
// screenshots are real renders of exactly the scene a pilot would see.

function stageShot(name) {
  state.shot = name;
  const presets = {
    cover: { route: 0, ring: 2, dz: 292, score: 4850, combo: 5, hull: 86, fuel: 72, boost: 64, speed: 392, bank: -0.34, dx: -0.2, dy: -0.06 },
    river: { route: 1, ring: 4, dz: 308, score: 9200, combo: 6, hull: 78, fuel: 58, boost: 47, speed: 408, bank: 0.3, dx: 0.16, dy: 0.1 },
    dawn: { route: 2, ring: 15, dz: 272, score: 14850, combo: 7, hull: 82, fuel: 44, boost: 58, speed: 356, bank: -0.18, dx: -0.1, dy: 0.05 },
    title: { route: 0, ring: 3, dz: 265, score: 0, combo: 0, hull: 100, fuel: 100, boost: 80, speed: 348, bank: 0.22, dx: -0.28, dy: -0.12 },
  };
  const preset = presets[name] || presets.cover;
  loadRoute(preset.route, false);
  const ring = state.course.rings[preset.ring];
  state.d = ring.z - preset.dz;
  state.x = clamp(ring.x + preset.dx, -1.1, 1.1);
  state.y = clamp(ring.y + preset.dy, -0.8, 0.9);
  state.bank = preset.bank;
  state.pitch = 0.12;
  state.speed = preset.speed;
  state.score = preset.score;
  state.combo = preset.combo;
  state.bestCombo = preset.combo;
  state.hull = preset.hull;
  state.fuel = preset.fuel;
  state.boostEnergy = preset.boost;
  state.boosting = name === 'cover';
  // Earlier rings read as threaded; the staged ring is the next gate.
  state.course.rings.forEach((r, i) => {
    if (i < preset.ring) r.state = i === preset.ring - 2 ? 'graze' : 'hit';
  });
  state.ringsDone = preset.ring;
  state.ringsHit = Math.max(0, preset.ring - 1);
  state.perfects = Math.max(0, preset.ring - 2);
  state.timeLeft = state.course.route.time - preset.ring * 3.4;
  state.mode = name === 'title' ? 'title' : 'play';
  if (name === 'cover') effects.popup(640, 250, 'PERFECT ×5', '#ffd76a', 42);
  if (name === 'river') effects.popup(640, 250, '江灯航线 · COMBO ×6', '#ffe2a8', 36);
  if (name === 'dawn') effects.popup(640, 250, 'FINAL APPROACH', '#ffd76a', 38);
}

const shotParam = new URLSearchParams(window.location.search).get('shot');
if (shotParam) stageShot(shotParam);
else loadRoute(0, false);

// Debug/testing handle: a read-only snapshot for scripted play checks.
window.__snowNight = {
  state,
  snapshot() {
    return {
      mode: state.mode,
      route: state.routeIdx,
      score: state.score,
      ringsHit: state.ringsHit,
      ringsDone: state.ringsDone,
      combo: state.combo,
      hull: Math.round(state.hull),
      fuel: Math.round(state.fuel),
      speed: Math.round(state.speed),
      x: Number(state.x.toFixed(3)),
      y: Number(state.y.toFixed(3)),
      d: Math.round(state.d),
      muted: audio.muted,
    };
  },
};

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - lastTime) / 1000);
  lastTime = now;
  state.t += dt;
  if (state.shot) {
    // Staged scene: snow and beacons animate, the flight itself is parked.
    effects.update(dt * 0.25);
  } else if (state.mode === 'play') {
    updatePlay(dt, now);
    effects.update(dt);
  } else if (state.mode === 'title') {
    updateTitle(dt);
    effects.update(dt);
  } else {
    effects.update(dt);
  }
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
