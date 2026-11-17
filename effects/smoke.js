/**
 * SnapMagic Effect: Smoke Disappearance
 * Soft volumetric smoke puffs billow outward with fluid turbulence and dissolve into thin air.
 */

var _BaseEffect = (typeof BaseMagicEffect !== 'undefined') ? BaseMagicEffect : ((typeof globalThis !== 'undefined' && globalThis.BaseMagicEffect) ? globalThis.BaseMagicEffect : null);
if (!_BaseEffect && typeof require !== 'undefined') { _BaseEffect = require('./base-effect.js').BaseMagicEffect; }
class SmokeEffect extends _BaseEffect {
  constructor() {
    super({
      id: 'smoke',
      name: 'Smoke Disappearance',
      category: 'Nature',
      description: 'Volumetric puffs of billowy smoke envelop the video tile and dissipate smoothly.',
      icon: '💨',
      defaultSettings: {
        duration: 1.4,
        density: 75,
        particleSize: 18.0,
        speed: 0.9,
        glow: 60,
        primaryColor: '#94a3b8', // Slate Smoke
        secondaryColor: '#cbd5e1', // Light Smoke
        accentColor: '#64748b' // Deep Shadow
      }
    });
    this.smokePuffs = [];
  }

  playDisappear(rect, options = {}, onComplete) {
    this.cleanup();
    this.active = true;
    rect = this.normalizeRect(rect);
    const dur = (options.duration || this.settings.duration) * 1000;
    const count = Math.floor(Math.max(40, Math.min(120, (rect.width * rect.height * 0.0008) * (this.settings.density / 80))));
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    this.smokePuffs = [];

    for (let i = 0; i < count; i++) {
      const originX = rect.left + Math.random() * rect.width;
      const originY = rect.top + Math.random() * rect.height;
      const angle = Math.atan2(originY - cy, originX - cx) + (Math.random() - 0.5) * 1.2;
      const speed = (1.2 + Math.random() * 3.5) * this.settings.speed;

      this.smokePuffs.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.5,
        size: 15 + Math.random() * this.settings.particleSize * 2,
        growth: 0.2 + Math.random() * 0.3,
        alpha: 0.65,
        decay: (0.008 + Math.random() * 0.012) * (1400 / dur),
        color: Math.random() > 0.4 ? this.settings.primaryColor : this.settings.secondaryColor
      });
    }

    const animate = () => {
      if (!this.active) return;
      this.clearCanvas();
      this.ctx.globalCompositeOperation = 'source-over';

      for (let i = this.smokePuffs.length - 1; i >= 0; i--) {
        const p = this.smokePuffs[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.98;
        p.vy *= 0.98;
        p.size += p.growth;
        p.alpha -= p.decay;

        if (p.alpha <= 0) {
          this.smokePuffs.splice(i, 1);
          continue;
        }

        const grad = this.ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
        grad.addColorStop(0, this.colorWithAlpha(p.color, p.alpha * 0.55));
        grad.addColorStop(0.6, this.colorWithAlpha(this.settings.accentColor, p.alpha * 0.25));
        grad.addColorStop(1, 'rgba(0,0,0,0)');

        this.ctx.fillStyle = grad;
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        this.ctx.fill();
      }

      if (this.smokePuffs.length > 0) {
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
    const count = Math.floor(Math.max(45, Math.min(130, (rect.width * rect.height * 0.0009) * (this.settings.density / 80))));
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const outerR = Math.max(rect.width, rect.height) * 0.75;

    this.smokePuffs = [];

    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const startX = cx + Math.cos(theta) * (outerR + Math.random() * 80);
      const startY = cy + Math.sin(theta) * (outerR + Math.random() * 80);
      const targetX = rect.left + Math.random() * rect.width;
      const targetY = rect.top + Math.random() * rect.height;

      this.smokePuffs.push({
        startX, startY, targetX, targetY,
        progress: 0,
        speed: (0.015 + Math.random() * 0.018) * this.settings.speed * (1400 / dur),
        size: 16 + Math.random() * this.settings.particleSize * 1.8,
        color: Math.random() > 0.4 ? this.settings.primaryColor : this.settings.secondaryColor
      });
    }

    const animate = () => {
      if (!this.active) return;
      this.clearCanvas();
      this.ctx.globalCompositeOperation = 'source-over';

      let allDone = true;

      for (let i = 0; i < this.smokePuffs.length; i++) {
        const p = this.smokePuffs[i];
        p.progress += p.speed;
        if (p.progress < 1.0) allDone = false;

        const ease = this.easeOutCubic(Math.min(1.0, p.progress));
        const x = p.startX + (p.targetX - p.startX) * ease;
        const y = p.startY + (p.targetY - p.startY) * ease;
        
        // Smoke fades out as it condenses into the center
        const alpha = Math.max(0, Math.sin(ease * Math.PI) * 0.6);

        const grad = this.ctx.createRadialGradient(x, y, 0, x, y, p.size);
        grad.addColorStop(0, this.colorWithAlpha(p.color, alpha * 0.5));
        grad.addColorStop(0.6, this.colorWithAlpha(this.settings.accentColor, alpha * 0.2));
        grad.addColorStop(1, 'rgba(0,0,0,0)');

        this.ctx.fillStyle = grad;
        this.ctx.beginPath();
        this.ctx.arc(x, y, p.size, 0, Math.PI * 2);
        this.ctx.fill();
      }

      if (!allDone) {
        this.animId = requestAnimationFrame(animate);
      } else {
        this.cleanup();
        if (onComplete) onComplete();
      }
    };

    this.animId = requestAnimationFrame(animate);
  }
}

if (typeof window !== "undefined") { window.SmokeEffect = SmokeEffect; }

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { SmokeEffect };
}
