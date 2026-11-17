/**
 * SnapMagic Effect: Fire Disintegration
 * The video disintegrates into crackling fire sparks, flames, and rising golden embers.
 */

var _BaseEffect = (typeof BaseMagicEffect !== 'undefined') ? BaseMagicEffect : ((typeof globalThis !== 'undefined' && globalThis.BaseMagicEffect) ? globalThis.BaseMagicEffect : null);
if (!_BaseEffect && typeof require !== 'undefined') { _BaseEffect = require('./base-effect.js').BaseMagicEffect; }
class FireDisintegrationEffect extends _BaseEffect {
  constructor() {
    super({
      id: 'fire-disintegration',
      name: 'Fire Disintegration',
      category: 'Fire & Ice',
      description: 'Incinerate the video feed into crackling fire sparks, flames, and rising golden embers.',
      icon: '🔥',
      defaultSettings: {
        duration: 1.3,
        density: 120,
        particleSize: 4.0,
        speed: 1.1,
        glow: 90,
        primaryColor: '#f97316', // Orange
        secondaryColor: '#ef4444', // Red
        accentColor: '#facc15' // Golden Yellow
      }
    });
    this.embers = [];
    this.heatWaves = [];
  }

  playDisappear(rect, options = {}, onComplete) {
    this.cleanup();
    this.active = true;
    rect = this.normalizeRect(rect);
    const dur = (options.duration || this.settings.duration) * 1000;
    const count = Math.floor(Math.max(80, Math.min(450, (rect.width * rect.height * 0.0035) * (this.settings.density / 80))));
    
    this.embers = [];

    // Create rising flame embers
    for (let i = 0; i < count; i++) {
      const originX = rect.left + Math.random() * rect.width;
      const originY = rect.top + Math.random() * rect.height;
      const upwardSpeed = (2.5 + Math.random() * 6.0) * this.settings.speed;
      const horizontalWiggle = (Math.random() - 0.5) * 2.0;

      const r = Math.random();
      let color = this.settings.primaryColor;
      if (r < 0.25) color = '#ffffff'; // white-hot core
      else if (r < 0.55) color = this.settings.accentColor; // golden
      else if (r < 0.8) color = this.settings.secondaryColor; // crimson

      this.embers.push({
        x: originX,
        y: originY,
        vx: horizontalWiggle,
        vy: -upwardSpeed,
        wobble: Math.random() * Math.PI * 2,
        wobbleSpeed: 0.1 + Math.random() * 0.15,
        size: 2.0 + Math.random() * this.settings.particleSize,
        alpha: 1.0,
        decay: (0.01 + Math.random() * 0.016) * (1300 / dur),
        color
      });
    }

    const animate = () => {
      if (!this.active) return;
      this.clearCanvas();
      this.ctx.globalCompositeOperation = 'lighter';

      for (let i = this.embers.length - 1; i >= 0; i--) {
        const p = this.embers[i];
        p.wobble += p.wobbleSpeed;
        p.x += p.vx + Math.sin(p.wobble) * 1.2;
        p.y += p.vy;
        p.vy -= 0.04; // accelerate upward (buoyancy)
        p.alpha -= p.decay;
        p.size = Math.max(0.5, p.size * 0.992);

        if (p.alpha <= 0 || p.y < -50) {
          this.embers.splice(i, 1);
          continue;
        }

        // Fire glow
        const grad = this.ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 2.5);
        grad.addColorStop(0, this.colorWithAlpha(p.color, p.alpha));
        grad.addColorStop(0.4, this.colorWithAlpha(this.settings.primaryColor, p.alpha * 0.6));
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        this.ctx.fillStyle = grad;
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, p.size * 2.5, 0, Math.PI * 2);
        this.ctx.fill();

        // Hot center
        this.ctx.fillStyle = this.colorWithAlpha('#ffffff', p.alpha * 0.9);
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, p.size * 0.4, 0, Math.PI * 2);
        this.ctx.fill();
      }

      if (this.embers.length > 0) {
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
    const count = Math.floor(Math.max(90, Math.min(480, (rect.width * rect.height * 0.0035) * (this.settings.density / 80))));
    
    this.embers = [];

    // Falling flames condensing into the video tile
    for (let i = 0; i < count; i++) {
      const targetX = rect.left + Math.random() * rect.width;
      const targetY = rect.top + Math.random() * rect.height;
      const startX = targetX + (Math.random() - 0.5) * 160;
      const startY = rect.top - 80 - Math.random() * 140; // descend from above

      const r = Math.random();
      let color = this.settings.primaryColor;
      if (r < 0.3) color = '#ffffff';
      else if (r < 0.6) color = this.settings.accentColor;
      else color = this.settings.secondaryColor;

      this.embers.push({
        startX, startY, targetX, targetY,
        progress: 0,
        speed: (0.018 + Math.random() * 0.02) * this.settings.speed * (1300 / dur),
        wobble: Math.random() * Math.PI * 2,
        size: 2.0 + Math.random() * this.settings.particleSize,
        color
      });
    }

    const animate = () => {
      if (!this.active) return;
      this.clearCanvas();
      this.ctx.globalCompositeOperation = 'lighter';

      let allArrived = true;

      for (let i = 0; i < this.embers.length; i++) {
        const p = this.embers[i];
        p.progress += p.speed;
        if (p.progress < 1.0) allArrived = false;

        const ease = this.easeOutCubic(Math.min(1.0, p.progress));
        const x = p.startX + (p.targetX - p.startX) * ease + Math.sin(p.wobble + ease * 4) * 8;
        const y = p.startY + (p.targetY - p.startY) * ease;
        const alpha = Math.min(1.0, ease * 3.0) * (1.1 - ease * 0.2);

        const grad = this.ctx.createRadialGradient(x, y, 0, x, y, p.size * 2.5);
        grad.addColorStop(0, this.colorWithAlpha(p.color, alpha));
        grad.addColorStop(0.5, this.colorWithAlpha(this.settings.secondaryColor, alpha * 0.4));
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        this.ctx.fillStyle = grad;
        this.ctx.beginPath();
        this.ctx.arc(x, y, p.size * 2.5, 0, Math.PI * 2);
        this.ctx.fill();

        this.ctx.fillStyle = this.colorWithAlpha('#ffffff', alpha * 0.9);
        this.ctx.beginPath();
        this.ctx.arc(x, y, p.size * 0.5, 0, Math.PI * 2);
        this.ctx.fill();
      }

      if (!allArrived) {
        this.animId = requestAnimationFrame(animate);
      } else {
        this.cleanup();
        if (onComplete) onComplete();
      }
    };

    this.animId = requestAnimationFrame(animate);
  }
}

if (typeof window !== "undefined") { window.FireDisintegrationEffect = FireDisintegrationEffect; }

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { FireDisintegrationEffect };
}
