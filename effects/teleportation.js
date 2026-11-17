/**
 * SnapMagic Effect: Teleportation
 * Hyper-energy sci-fi light column flashes as vertical quantum beam particles disintegrate the video.
 */

var _BaseEffect = (typeof BaseMagicEffect !== 'undefined') ? BaseMagicEffect : ((typeof globalThis !== 'undefined' && globalThis.BaseMagicEffect) ? globalThis.BaseMagicEffect : null);
if (!_BaseEffect && typeof require !== 'undefined') { _BaseEffect = require('./base-effect.js').BaseMagicEffect; }
class TeleportationEffect extends _BaseEffect {
  constructor() {
    super({
      id: 'teleportation',
      name: 'Teleportation',
      category: 'Sci-Fi',
      description: 'A dazzling vertical quantum energy beam vaporizes the video with high-speed ascending light rays.',
      icon: '⚡',
      defaultSettings: {
        duration: 1.1,
        density: 100,
        particleSize: 3.0,
        speed: 1.4,
        glow: 95,
        primaryColor: '#00e5ff', // Laser Cyan
        secondaryColor: '#3b82f6', // Quantum Blue
        accentColor: '#ffffff' // Pure White Light
      }
    });
    this.rays = [];
  }

  playDisappear(rect, options = {}, onComplete) {
    this.cleanup();
    this.active = true;
    rect = this.normalizeRect(rect);
    const dur = (options.duration || this.settings.duration) * 1000;
    const count = Math.floor(Math.max(60, Math.min(260, (rect.width * 0.4) * (this.settings.density / 80))));
    const startTime = performance.now();

    this.rays = [];

    // Ascending vertical laser streaks
    for (let i = 0; i < count; i++) {
      this.rays.push({
        x: rect.left + Math.random() * rect.width,
        y: rect.top + Math.random() * rect.height,
        len: 15 + Math.random() * 45,
        speedY: (8 + Math.random() * 16) * this.settings.speed,
        w: 1.5 + Math.random() * this.settings.particleSize,
        color: Math.random() > 0.3 ? this.settings.primaryColor : this.settings.accentColor,
        alpha: 1.0,
        decay: 0.02 * (1100 / dur)
      });
    }

    const animate = (currentTime) => {
      if (!this.active) return;
      const elapsed = currentTime - startTime;
      const progress = Math.min(1.0, elapsed / dur);

      this.clearCanvas();
      this.ctx.globalCompositeOperation = 'lighter';

      // 1. Vertical Energy Beam Core
      const beamAlpha = Math.sin(progress * Math.PI) * 0.8;
      const beamGrad = this.ctx.createLinearGradient(rect.left, 0, rect.right, 0);
      beamGrad.addColorStop(0, 'rgba(0,0,0,0)');
      beamGrad.addColorStop(0.3, this.colorWithAlpha(this.settings.secondaryColor, beamAlpha * 0.4));
      beamGrad.addColorStop(0.5, this.colorWithAlpha(this.settings.accentColor, beamAlpha * 0.85));
      beamGrad.addColorStop(0.7, this.colorWithAlpha(this.settings.primaryColor, beamAlpha * 0.4));
      beamGrad.addColorStop(1, 'rgba(0,0,0,0)');
      this.ctx.fillStyle = beamGrad;
      this.ctx.fillRect(rect.left - 20, 0, rect.width + 40, this.canvas.height);

      // 2. Rising Photon Rays
      for (let i = this.rays.length - 1; i >= 0; i--) {
        const r = this.rays[i];
        r.y -= r.speedY;
        r.alpha -= r.decay;

        if (r.alpha <= 0 || r.y < -100) {
          this.rays.splice(i, 1);
          continue;
        }

        const rayGrad = this.ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.len);
        rayGrad.addColorStop(0, this.colorWithAlpha('#ffffff', r.alpha));
        rayGrad.addColorStop(1, this.colorWithAlpha(r.color, 0));
        this.ctx.strokeStyle = rayGrad;
        this.ctx.lineWidth = r.w;
        this.ctx.beginPath();
        this.ctx.moveTo(r.x, r.y);
        this.ctx.lineTo(r.x, r.y + r.len);
        this.ctx.stroke();
      }

      if (progress < 1.0 || this.rays.length > 0) {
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
    const count = Math.floor(Math.max(60, Math.min(260, (rect.width * 0.4) * (this.settings.density / 80))));
    const startTime = performance.now();

    this.rays = [];

    // Descending vertical laser streaks
    for (let i = 0; i < count; i++) {
      this.rays.push({
        x: rect.left + Math.random() * rect.width,
        y: -50 - Math.random() * 200,
        targetY: rect.top + Math.random() * rect.height,
        len: 20 + Math.random() * 50,
        speedY: (10 + Math.random() * 18) * this.settings.speed,
        w: 1.5 + Math.random() * this.settings.particleSize,
        color: Math.random() > 0.3 ? this.settings.primaryColor : this.settings.accentColor
      });
    }

    const animate = (currentTime) => {
      if (!this.active) return;
      const elapsed = currentTime - startTime;
      const progress = Math.min(1.0, elapsed / dur);

      this.clearCanvas();
      this.ctx.globalCompositeOperation = 'lighter';

      // Descending beam flash
      const beamAlpha = Math.sin(progress * Math.PI) * 0.85;
      const beamGrad = this.ctx.createLinearGradient(rect.left, 0, rect.right, 0);
      beamGrad.addColorStop(0, 'rgba(0,0,0,0)');
      beamGrad.addColorStop(0.3, this.colorWithAlpha(this.settings.secondaryColor, beamAlpha * 0.4));
      beamGrad.addColorStop(0.5, this.colorWithAlpha(this.settings.accentColor, beamAlpha * 0.85));
      beamGrad.addColorStop(0.7, this.colorWithAlpha(this.settings.primaryColor, beamAlpha * 0.4));
      beamGrad.addColorStop(1, 'rgba(0,0,0,0)');
      this.ctx.fillStyle = beamGrad;
      this.ctx.fillRect(rect.left - 20, 0, rect.width + 40, this.canvas.height);

      let allLanded = true;

      for (let i = 0; i < this.rays.length; i++) {
        const r = this.rays[i];
        if (r.y < r.targetY) {
          r.y += r.speedY;
          allLanded = false;
        }

        const rayGrad = this.ctx.createLinearGradient(r.x, r.y, r.x, r.y - r.len);
        rayGrad.addColorStop(0, this.colorWithAlpha('#ffffff', 0.9));
        rayGrad.addColorStop(1, this.colorWithAlpha(r.color, 0));
        this.ctx.strokeStyle = rayGrad;
        this.ctx.lineWidth = r.w;
        this.ctx.beginPath();
        this.ctx.moveTo(r.x, r.y);
        this.ctx.lineTo(r.x, r.y - r.len);
        this.ctx.stroke();
      }

      if (progress < 1.0 || !allLanded) {
        this.animId = requestAnimationFrame(animate);
      } else {
        this.cleanup();
        if (onComplete) onComplete();
      }
    };

    this.animId = requestAnimationFrame(animate);
  }
}

if (typeof window !== "undefined") { window.TeleportationEffect = TeleportationEffect; }

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { TeleportationEffect };
}
