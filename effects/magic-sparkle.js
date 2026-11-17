/**
 * SnapMagic Effect: Magic Sparkle
 * Glowing purple, blue, and white particles scattering outward and converging inward.
 */

var _BaseEffect = (typeof BaseMagicEffect !== 'undefined') ? BaseMagicEffect : ((typeof globalThis !== 'undefined' && globalThis.BaseMagicEffect) ? globalThis.BaseMagicEffect : null);
if (!_BaseEffect && typeof require !== 'undefined') { _BaseEffect = require('./base-effect.js').BaseMagicEffect; }
class MagicSparkleEffect extends _BaseEffect {
  constructor() {
    super({
      id: 'magic-sparkle',
      name: 'Magic Sparkle',
      category: 'Magic',
      description: 'Classic mystical disappearance with glowing purple, blue, and starlight sparkles.',
      icon: '✨',
      defaultSettings: {
        duration: 1.2,
        density: 100,
        particleSize: 3.5,
        speed: 1.0,
        glow: 80,
        primaryColor: '#a855f7',
        secondaryColor: '#38bdf8',
        accentColor: '#ffffff'
      }
    });
    this.particles = [];
    this.sparkles = [];
  }

  playDisappear(rect, options = {}, onComplete) {
    this.cleanup();
    this.active = true;
    rect = this.normalizeRect(rect);
    const dur = (options.duration || this.settings.duration) * 1000;
    const count = Math.floor(Math.max(60, Math.min(400, (rect.width * rect.height * 0.003) * (this.settings.density / 80))));
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    this.particles = [];
    this.sparkles = [];

    for (let i = 0; i < count; i++) {
      const originX = rect.left + Math.random() * rect.width;
      const originY = rect.top + Math.random() * rect.height;
      const angle = Math.atan2(originY - cy, originX - cx) + (Math.random() - 0.5) * 0.9;
      const speed = (2.0 + Math.random() * 5.0) * this.settings.speed;

      const r = Math.random();
      let color = this.settings.primaryColor;
      if (r < 0.3) color = this.settings.accentColor;
      else if (r < 0.65) color = this.settings.secondaryColor;

      this.particles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.0,
        swirl: (Math.random() - 0.5) * 0.08,
        size: (1.5 + Math.random() * this.settings.particleSize),
        alpha: 1.0,
        decay: (0.012 + Math.random() * 0.018) * (1200 / dur),
        color
      });
    }

    for (let i = 0; i < 30; i++) {
      this.sparkles.push({
        x: rect.left + Math.random() * rect.width,
        y: rect.top + Math.random() * rect.height,
        vx: (Math.random() - 0.5) * 2.5,
        vy: (Math.random() - 0.5) * 2.5 - 0.8,
        radius: 3 + Math.random() * 6,
        alpha: 1.0,
        decay: 0.025 * (1200 / dur),
        color: this.settings.accentColor
      });
    }

    const animate = () => {
      if (!this.active) return;
      this.clearCanvas();
      this.ctx.globalCompositeOperation = 'lighter';

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        const vxOld = p.vx;
        p.vx = p.vx * Math.cos(p.swirl) - p.vy * Math.sin(p.swirl);
        p.vy = vxOld * Math.sin(p.swirl) + p.vy * Math.cos(p.swirl);
        p.vx *= 0.985;
        p.vy *= 0.985;
        p.vy -= 0.03;
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= p.decay;

        if (p.alpha <= 0) {
          this.particles.splice(i, 1);
          continue;
        }

        const grad = this.ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 2);
        grad.addColorStop(0, this.colorWithAlpha(p.color, p.alpha));
        grad.addColorStop(0.5, this.colorWithAlpha(p.color, p.alpha * 0.4));
        grad.addColorStop(1, this.colorWithAlpha(p.color, 0));
        this.ctx.fillStyle = grad;
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, p.size * 2, 0, Math.PI * 2);
        this.ctx.fill();

        this.ctx.fillStyle = this.colorWithAlpha(this.settings.accentColor, p.alpha * 0.9);
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, p.size * 0.4, 0, Math.PI * 2);
        this.ctx.fill();
      }

      for (let i = this.sparkles.length - 1; i >= 0; i--) {
        const s = this.sparkles[i];
        s.x += s.vx;
        s.y += s.vy;
        s.alpha -= s.decay;
        if (s.alpha <= 0) {
          this.sparkles.splice(i, 1);
          continue;
        }
        this.drawStar(s.x, s.y, s.radius, s.alpha, s.color);
      }

      if (this.particles.length > 0 || this.sparkles.length > 0) {
        this.animId = requestAnimationFrame(animate);
      } else {
        this.cleanup();
        if (onComplete) onComplete();
      }
    };

    this.animId = requestAnimationFrame(animate);
  }

  playAppear(rect, options = {}, onComplete) {
    this.cleanup();
    this.active = true;
    rect = this.normalizeRect(rect);
    const dur = (options.duration || this.settings.duration) * 1000;
    const count = Math.floor(Math.max(70, Math.min(420, (rect.width * rect.height * 0.0035) * (this.settings.density / 80))));
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const radius = Math.max(rect.width, rect.height) * 0.85;

    this.particles = [];
    this.sparkles = [];

    for (let i = 0; i < count; i++) {
      const targetX = rect.left + Math.random() * rect.width;
      const targetY = rect.top + Math.random() * rect.height;
      const theta = Math.random() * Math.PI * 2;
      const r = radius + Math.random() * 100;
      const startX = cx + Math.cos(theta) * r;
      const startY = cy + Math.sin(theta) * r;

      const rVal = Math.random();
      let color = this.settings.primaryColor;
      if (rVal < 0.3) color = this.settings.accentColor;
      else if (rVal < 0.65) color = this.settings.secondaryColor;

      this.particles.push({
        startX, startY, targetX, targetY,
        progress: 0,
        speed: (0.016 + Math.random() * 0.02) * this.settings.speed * (1200 / dur),
        size: 1.5 + Math.random() * this.settings.particleSize,
        color
      });
    }

    let burstDone = false;

    const animate = () => {
      if (!this.active) return;
      this.clearCanvas();
      this.ctx.globalCompositeOperation = 'lighter';

      let allArrived = true;

      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        p.progress += p.speed;
        if (p.progress < 1.0) allArrived = false;

        const ease = this.easeOutCubic(Math.min(1.0, p.progress));
        const x = p.startX + (p.targetX - p.startX) * ease;
        const y = p.startY + (p.targetY - p.startY) * ease;
        const alpha = Math.min(1.0, ease * 2.8) * (1.1 - ease * 0.25);

        const grad = this.ctx.createRadialGradient(x, y, 0, x, y, p.size * 2);
        grad.addColorStop(0, this.colorWithAlpha(p.color, alpha));
        grad.addColorStop(0.6, this.colorWithAlpha(p.color, alpha * 0.35));
        grad.addColorStop(1, this.colorWithAlpha(p.color, 0));
        this.ctx.fillStyle = grad;
        this.ctx.beginPath();
        this.ctx.arc(x, y, p.size * 2, 0, Math.PI * 2);
        this.ctx.fill();

        this.ctx.fillStyle = this.colorWithAlpha(this.settings.accentColor, alpha * 0.9);
        this.ctx.beginPath();
        this.ctx.arc(x, y, p.size * 0.4, 0, Math.PI * 2);
        this.ctx.fill();
      }

      if (!burstDone && this.particles.every(p => p.progress >= 0.8)) {
        burstDone = true;
        for (let i = 0; i < 35; i++) {
          this.sparkles.push({
            x: rect.left + Math.random() * rect.width,
            y: rect.top + Math.random() * rect.height,
            vx: (Math.random() - 0.5) * 3,
            vy: (Math.random() - 0.5) * 3,
            radius: 3 + Math.random() * 7,
            alpha: 1.0,
            decay: 0.035,
            color: this.settings.accentColor
          });
        }
      }

      for (let i = this.sparkles.length - 1; i >= 0; i--) {
        const s = this.sparkles[i];
        s.x += s.vx;
        s.y += s.vy;
        s.alpha -= s.decay;
        if (s.alpha <= 0) {
          this.sparkles.splice(i, 1);
          continue;
        }
        this.drawStar(s.x, s.y, s.radius, s.alpha, s.color);
      }

      if (!allArrived || this.sparkles.length > 0) {
        this.animId = requestAnimationFrame(animate);
      } else {
        this.cleanup();
        if (onComplete) onComplete();
      }
    };

    this.animId = requestAnimationFrame(animate);
  }
}

if (typeof window !== "undefined") { window.MagicSparkleEffect = MagicSparkleEffect; }

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { MagicSparkleEffect };
}
