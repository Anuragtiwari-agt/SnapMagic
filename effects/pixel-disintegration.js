/**
 * SnapMagic Effect: Pixel Disintegration
 * The video rasterizes into small digital squares and voxel tiles that scatter outward in 3D perspective.
 */

var _BaseEffect = (typeof BaseMagicEffect !== 'undefined') ? BaseMagicEffect : ((typeof globalThis !== 'undefined' && globalThis.BaseMagicEffect) ? globalThis.BaseMagicEffect : null);
if (!_BaseEffect && typeof require !== 'undefined') { _BaseEffect = require('./base-effect.js').BaseMagicEffect; }
class PixelDisintegrationEffect extends _BaseEffect {
  constructor() {
    super({
      id: 'pixel-disintegration',
      name: 'Pixel Disintegration',
      category: 'Digital',
      description: 'The video breaks down into a retro-cyber grid of digital pixel squares scattering in 3D space.',
      icon: '🟩',
      defaultSettings: {
        duration: 1.2,
        density: 95,
        particleSize: 8.0,
        speed: 1.1,
        glow: 75,
        primaryColor: '#2dd4bf', // Turquoise
        secondaryColor: '#f43f5e', // Pink
        accentColor: '#facc15' // Yellow
      }
    });
    this.pixels = [];
  }

  playDisappear(rect, options = {}, onComplete) {
    this.cleanup();
    this.active = true;
    rect = this.normalizeRect(rect);
    const dur = (options.duration || this.settings.duration) * 1000;
    const blockSize = Math.max(6, Math.min(16, this.settings.particleSize * 2));
    const cols = Math.floor(rect.width / blockSize);
    const rows = Math.floor(rect.height / blockSize);
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    this.pixels = [];

    // Sample grid blocks based on density
    const step = Math.max(1, Math.round(120 / this.settings.density));
    for (let c = 0; c < cols; c += step) {
      for (let r = 0; r < rows; r += step) {
        const x = rect.left + c * blockSize;
        const y = rect.top + r * blockSize;
        const angle = Math.atan2(y - cy, x - cx) + (Math.random() - 0.5) * 0.4;
        const speed = (2.0 + Math.random() * 5.5) * this.settings.speed;

        const rnd = Math.random();
        let color = this.settings.primaryColor;
        if (rnd < 0.3) color = this.settings.secondaryColor;
        else if (rnd < 0.55) color = this.settings.accentColor;

        this.pixels.push({
          x, y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: blockSize * 0.9,
          alpha: 1.0,
          decay: (0.012 + Math.random() * 0.018) * (1200 / dur),
          color
        });
      }
    }

    const animate = () => {
      if (!this.active) return;
      this.clearCanvas();
      this.ctx.globalCompositeOperation = 'lighter';

      for (let i = this.pixels.length - 1; i >= 0; i--) {
        const p = this.pixels[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.985;
        p.vy *= 0.985;
        p.alpha -= p.decay;

        if (p.alpha <= 0) {
          this.pixels.splice(i, 1);
          continue;
        }

        this.ctx.fillStyle = this.colorWithAlpha(p.color, p.alpha);
        this.ctx.fillRect(p.x, p.y, p.size, p.size);

        this.ctx.strokeStyle = this.colorWithAlpha('#ffffff', p.alpha * 0.6);
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(p.x, p.y, p.size, p.size);
      }

      if (this.pixels.length > 0) {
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
    const blockSize = Math.max(6, Math.min(16, this.settings.particleSize * 2));
    const cols = Math.floor(rect.width / blockSize);
    const rows = Math.floor(rect.height / blockSize);

    this.pixels = [];
    const step = Math.max(1, Math.round(120 / this.settings.density));

    for (let c = 0; c < cols; c += step) {
      for (let r = 0; r < rows; r += step) {
        const targetX = rect.left + c * blockSize;
        const targetY = rect.top + r * blockSize;
        const angle = Math.random() * Math.PI * 2;
        const dist = 120 + Math.random() * 180;
        const startX = targetX + Math.cos(angle) * dist;
        const startY = targetY + Math.sin(angle) * dist;

        const rnd = Math.random();
        let color = this.settings.primaryColor;
        if (rnd < 0.3) color = this.settings.secondaryColor;
        else if (rnd < 0.55) color = this.settings.accentColor;

        this.pixels.push({
          startX, startY, targetX, targetY,
          progress: 0,
          speed: (0.018 + Math.random() * 0.02) * this.settings.speed * (1200 / dur),
          size: blockSize * 0.9,
          color
        });
      }
    }

    const animate = () => {
      if (!this.active) return;
      this.clearCanvas();
      this.ctx.globalCompositeOperation = 'lighter';

      let allArrived = true;

      for (let i = 0; i < this.pixels.length; i++) {
        const p = this.pixels[i];
        p.progress += p.speed;
        if (p.progress < 1.0) allArrived = false;

        const ease = this.easeOutCubic(Math.min(1.0, p.progress));
        const x = p.startX + (p.targetX - p.startX) * ease;
        const y = p.startY + (p.targetY - p.startY) * ease;
        const alpha = Math.min(1.0, ease * 2.5);

        this.ctx.fillStyle = this.colorWithAlpha(p.color, alpha);
        this.ctx.fillRect(x, y, p.size, p.size);

        this.ctx.strokeStyle = this.colorWithAlpha('#ffffff', alpha * 0.6);
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(x, y, p.size, p.size);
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

if (typeof window !== "undefined") { window.PixelDisintegrationEffect = PixelDisintegrationEffect; }

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { PixelDisintegrationEffect };
}
