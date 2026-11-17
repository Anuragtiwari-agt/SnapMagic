/**
 * SnapMagic Effect: Black Hole
 * Gravitational singularity pulls video into a cosmic vortex with a glowing relativistic accretion disk.
 */

var _BaseEffect = (typeof BaseMagicEffect !== 'undefined') ? BaseMagicEffect : ((typeof globalThis !== 'undefined' && globalThis.BaseMagicEffect) ? globalThis.BaseMagicEffect : null);
if (!_BaseEffect && typeof require !== 'undefined') { _BaseEffect = require('./base-effect.js').BaseMagicEffect; }
class BlackHoleEffect extends _BaseEffect {
  constructor() {
    super({
      id: 'black-hole',
      name: 'Black Hole',
      category: 'Sci-Fi',
      description: 'A gravitational vortex opens, swallowing pixels into an event horizon surrounded by an accretion ring.',
      icon: '🕳️',
      defaultSettings: {
        duration: 1.4,
        density: 110,
        particleSize: 3.5,
        speed: 1.2,
        glow: 95,
        primaryColor: '#8b5cf6', // Cosmic Purple
        secondaryColor: '#f59e0b', // Accretion Amber
        accentColor: '#38bdf8' // Photon Ring Cyan
      }
    });
    this.infallingParticles = [];
  }

  playDisappear(rect, options = {}, onComplete) {
    this.cleanup();
    this.active = true;
    rect = this.normalizeRect(rect);
    const dur = (options.duration || this.settings.duration) * 1000;
    const count = Math.floor(Math.max(90, Math.min(450, (rect.width * rect.height * 0.003) * (this.settings.density / 80))));
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const startTime = performance.now();

    this.infallingParticles = [];

    for (let i = 0; i < count; i++) {
      const x = rect.left + Math.random() * rect.width;
      const y = rect.top + Math.random() * rect.height;
      const r = Math.hypot(x - cx, y - cy);
      const theta = Math.atan2(y - cy, x - cx);

      this.infallingParticles.push({
        r,
        theta,
        speedR: (r / (dur * 0.001)) * (0.015 + Math.random() * 0.01) * this.settings.speed,
        speedTheta: 0.06 + Math.random() * 0.08,
        size: 1.5 + Math.random() * this.settings.particleSize,
        color: Math.random() > 0.4 ? this.settings.primaryColor : this.settings.secondaryColor
      });
    }

    const animate = (currentTime) => {
      if (!this.active) return;
      const elapsed = currentTime - startTime;
      const progress = Math.min(1.0, elapsed / dur);

      this.clearCanvas();
      this.ctx.globalCompositeOperation = 'lighter';

      // 1. Accretion Disk Ring
      const ringRadius = Math.max(10, (1 - progress) * (rect.width * 0.4));
      const ringGrad = this.ctx.createRadialGradient(cx, cy, ringRadius * 0.6, cx, cy, ringRadius * 1.4);
      ringGrad.addColorStop(0, 'rgba(0,0,0,0)');
      ringGrad.addColorStop(0.5, this.colorWithAlpha(this.settings.secondaryColor, (1 - progress) * 0.7));
      ringGrad.addColorStop(0.8, this.colorWithAlpha(this.settings.primaryColor, (1 - progress) * 0.5));
      ringGrad.addColorStop(1, 'rgba(0,0,0,0)');
      this.ctx.fillStyle = ringGrad;
      this.ctx.beginPath();
      this.ctx.arc(cx, cy, ringRadius * 1.4, 0, Math.PI * 2);
      this.ctx.fill();

      // 2. Black Hole Event Horizon (Dark Void Core)
      this.ctx.globalCompositeOperation = 'source-over';
      this.ctx.fillStyle = '#000000';
      this.ctx.beginPath();
      this.ctx.arc(cx, cy, Math.max(0, ringRadius * 0.7), 0, Math.PI * 2);
      this.ctx.fill();

      // 3. Infalling Spiraling Particles
      this.ctx.globalCompositeOperation = 'lighter';
      for (let i = this.infallingParticles.length - 1; i >= 0; i--) {
        const p = this.infallingParticles[i];
        p.r -= p.speedR;
        p.theta += p.speedTheta;

        if (p.r <= 6) {
          this.infallingParticles.splice(i, 1);
          continue;
        }

        const px = cx + Math.cos(p.theta) * p.r;
        const py = cy + Math.sin(p.theta) * p.r;
        const alpha = Math.min(1.0, p.r / 30);

        this.ctx.fillStyle = this.colorWithAlpha(p.color, alpha);
        this.ctx.beginPath();
        this.ctx.arc(px, py, p.size, 0, Math.PI * 2);
        this.ctx.fill();
      }

      if (progress < 1.0 && (this.infallingParticles.length > 0 || ringRadius > 12)) {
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
    const count = Math.floor(Math.max(90, Math.min(450, (rect.width * rect.height * 0.003) * (this.settings.density / 80))));
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const startTime = performance.now();

    this.infallingParticles = [];

    // Expelling from singularity out into rect
    for (let i = 0; i < count; i++) {
      const targetX = rect.left + Math.random() * rect.width;
      const targetY = rect.top + Math.random() * rect.height;
      const finalR = Math.hypot(targetX - cx, targetY - cy);
      const finalTheta = Math.atan2(targetY - cy, targetX - cx);

      this.infallingParticles.push({
        targetX, targetY,
        finalR, finalTheta,
        progress: 0,
        speed: (0.016 + Math.random() * 0.02) * this.settings.speed * (1400 / dur),
        size: 1.5 + Math.random() * this.settings.particleSize,
        color: Math.random() > 0.4 ? this.settings.primaryColor : this.settings.secondaryColor
      });
    }

    const animate = (currentTime) => {
      if (!this.active) return;
      const elapsed = currentTime - startTime;
      const globalProgress = Math.min(1.0, elapsed / dur);

      this.clearCanvas();
      this.ctx.globalCompositeOperation = 'lighter';

      // Accretion flare
      const flareRadius = globalProgress * (rect.width * 0.5);
      const flareGrad = this.ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(10, flareRadius));
      flareGrad.addColorStop(0, this.colorWithAlpha(this.settings.secondaryColor, (1 - globalProgress) * 0.6));
      flareGrad.addColorStop(0.7, this.colorWithAlpha(this.settings.primaryColor, (1 - globalProgress) * 0.4));
      flareGrad.addColorStop(1, 'rgba(0,0,0,0)');
      this.ctx.fillStyle = flareGrad;
      this.ctx.beginPath();
      this.ctx.arc(cx, cy, Math.max(10, flareRadius), 0, Math.PI * 2);
      this.ctx.fill();

      let allArrived = true;

      for (let i = 0; i < this.infallingParticles.length; i++) {
        const p = this.infallingParticles[i];
        p.progress += p.speed;
        if (p.progress < 1.0) allArrived = false;

        const ease = this.easeOutCubic(Math.min(1.0, p.progress));
        const currentR = p.finalR * ease;
        const currentTheta = p.finalTheta + (1 - ease) * 3; // unwind rotation
        const px = cx + Math.cos(currentTheta) * currentR;
        const py = cy + Math.sin(currentTheta) * currentR;
        const alpha = Math.min(1.0, ease * 2.5);

        this.ctx.fillStyle = this.colorWithAlpha(p.color, alpha);
        this.ctx.beginPath();
        this.ctx.arc(px, py, p.size, 0, Math.PI * 2);
        this.ctx.fill();
      }

      if (!allArrived || globalProgress < 0.95) {
        this.animId = requestAnimationFrame(animate);
      } else {
        this.cleanup();
        if (onComplete) onComplete();
      }
    };

    this.animId = requestAnimationFrame(animate);
  }
}

if (typeof window !== "undefined") { window.BlackHoleEffect = BlackHoleEffect; }

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { BlackHoleEffect };
}
