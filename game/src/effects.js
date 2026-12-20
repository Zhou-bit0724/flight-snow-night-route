// Juice: floating score popups, ring-burst sparkles, contrail puffs and the
// damage flash/shake bookkeeping. Pure presentation — no gameplay rules here.

export class Effects {
  constructor() {
    this.popups = [];
    this.sparks = [];
    this.shake = 0;
    this.flash = 0;
    this.whiteout = 0;
  }

  popup(x, y, text, colour = '#ffd76a', size = 34) {
    this.popups.push({ x, y, text, colour, size, age: 0, life: 1.25 });
  }

  burst(x, y, colour = '#ffcf5e', count = 26) {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.3;
      const speed = 90 + Math.random() * 240;
      this.sparks.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        age: 0,
        life: 0.55 + Math.random() * 0.5,
        colour,
        r: 2 + Math.random() * 3.2,
      });
    }
  }

  damage(amount) {
    this.shake = Math.min(16, this.shake + amount);
    this.flash = Math.min(0.55, this.flash + 0.34);
  }

  squall() {
    this.whiteout = 0.85;
    this.shake = Math.min(12, this.shake + 7);
  }

  update(dt) {
    for (const p of this.popups) { p.age += dt; p.y -= 46 * dt; }
    this.popups = this.popups.filter((p) => p.age < p.life);
    for (const s of this.sparks) {
      s.age += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 260 * dt;
      s.vx *= 1 - dt * 1.6;
    }
    this.sparks = this.sparks.filter((s) => s.age < s.life);
    this.shake = Math.max(0, this.shake - dt * 42);
    this.flash = Math.max(0, this.flash - dt * 1.5);
    this.whiteout = Math.max(0, this.whiteout - dt * 0.55);
  }

  // Random offset for the whole scene while shaking.
  shakeOffset() {
    if (this.shake <= 0.1) return { x: 0, y: 0 };
    return {
      x: (Math.random() - 0.5) * 2 * this.shake,
      y: (Math.random() - 0.5) * 2 * this.shake,
    };
  }

  draw(ctx, viewW, viewH) {
    for (const s of this.sparks) {
      ctx.globalAlpha = Math.max(0, 1 - s.age / s.life);
      ctx.fillStyle = s.colour;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const p of this.popups) {
      const k = p.age / p.life;
      const scale = p.age < 0.14 ? 0.7 + (p.age / 0.14) * 0.45 : 1.15 - k * 0.15;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(scale, scale);
      ctx.globalAlpha = k > 0.65 ? 1 - (k - 0.65) / 0.35 : 1;
      ctx.font = `900 ${p.size}px "Segoe UI", system-ui, sans-serif`;
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(10,16,36,0.85)';
      ctx.strokeText(p.text, 0, 0);
      ctx.fillStyle = p.colour;
      ctx.fillText(p.text, 0, 0);
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    if (this.flash > 0.01) {
      ctx.fillStyle = `rgba(230,45,45,${this.flash.toFixed(3)})`;
      ctx.fillRect(0, 0, viewW, viewH);
    }
    if (this.whiteout > 0.01) {
      ctx.fillStyle = `rgba(238,244,255,${(this.whiteout * 0.8).toFixed(3)})`;
      ctx.fillRect(0, 0, viewW, viewH);
    }
  }
}
