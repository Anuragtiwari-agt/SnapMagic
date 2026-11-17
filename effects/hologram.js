/**
 * SnapMagic Effect: Hologram Fade
 * Futuristic holographic emitter projection, CRT horizontal scanlines, and laser beam de-rezzing.
 */

var _BaseEffect = (typeof BaseMagicEffect !== 'undefined') ? BaseMagicEffect : ((typeof globalThis !== 'undefined' && globalThis.BaseMagicEffect) ? globalThis.BaseMagicEffect : null);
if (!_BaseEffect && typeof require !== 'undefined') { _BaseEffect = require('./base-effect.js').BaseMagicEffect; }
class HologramEffect extends _BaseEffect {
  constructor() {
    super({
      id: 'hologram',
      name: 'Hologram Fade',
      category: 'Sci-Fi',
      description: 'Futuristic holographic scanlines, projection jitter, and light-beam dematerialization.',
      icon: '🌐',
      defaultSettings: {
        duration: 1.2,
        density: 85,
        particleSize: 2.5,
        speed: 1.1,
        glow: 85,
        primaryColor: '#06b6d4', // Hologram Cyan
        secondaryColor: '#38bdf8', // Neon Sky
        accentColor: '#ffffff' // Laser Core
      }
    });
    this.scanlineOffset = 0;
  }

  playDisappear(rect, options = {}, onComplete) {
    this.cleanup();
    this.active = true;
    rect = this.normalizeRect(rect);
    const dur = (options.duration || this.settings.duration) * 1000;
    const startTime = performance.now();

    const animate = (currentTime) => {
      if (!this.active) return;
      const elapsed = currentTime - startTime;
      const progress = Math.min(1.0, elapsed / dur);

      this.clearCanvas();
      this.ctx.globalCompositeOperation = 'lighter';

      const alpha = (1 - progress);
      const jitter = (Math.random() - 0.5) * 8 * progress;

      // 1. Hologram Scanline Sweeps
      const lineSpacing = 6;
      this.scanlineOffset = (this.scanlineOffset + 3) % lineSpacing;
      this.ctx.strokeStyle = this.colorWithAlpha(this.settings.primaryColor, alpha * 0.4);
      this.ctx.lineWidth = 1.2;

      for (let y = rect.top; y < rect.bottom; y += lineSpacing) {
        this.ctx.beginPath();
        this.ctx.moveTo(rect.left + jitter, y + this.scanlineOffset);
        this.ctx.lineTo(rect.right + jitter, y + this.scanlineOffset);
        this.ctx.stroke();
      }

      // 2. Cyan Hologram Ambient Wash
      this.ctx.fillStyle = this.colorWithAlpha(this.settings.primaryColor, alpha * 0.22);
      this.ctx.fillRect(rect.left + jitter, rect.top, rect.width, rect.height);

      // 3. High-Intensity Moving Laser Scan Bar
      const scanBarY = rect.top + (progress * rect.height * 1.5) % rect.height;
      const barGrad = this.ctx.createLinearGradient(0, scanBarY - 12, 0, scanBarY + 12);
      barGrad.addColorStop(0, 'rgba(0,0,0,0)');
      barGrad.addColorStop(0.5, this.colorWithAlpha(this.settings.accentColor, alpha * 0.85));
      barGrad.addColorStop(1, 'rgba(0,0,0,0)');
      this.ctx.fillStyle = barGrad;
      this.ctx.fillRect(rect.left - 10, scanBarY - 12, rect.width + 20, 24);

      // 4. Projection Cone collapsing to base
      if (progress > 0.6) {
        const coneProg = (progress - 0.6) / 0.4;
        const bottomMid = rect.left + rect.width / 2;
        this.ctx.strokeStyle = this.colorWithAlpha(this.settings.primaryColor, (1 - coneProg) * 0.7);
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.moveTo(bottomMid, rect.bottom + 20);
        this.ctx.lineTo(rect.left + (rect.width * 0.5 * coneProg), rect.top + (rect.height * coneProg));
        this.ctx.moveTo(bottomMid, rect.bottom + 20);
        this.ctx.lineTo(rect.right - (rect.width * 0.5 * coneProg), rect.top + (rect.height * coneProg));
        this.ctx.stroke();
      }

      if (progress < 1.0) {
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
    const startTime = performance.now();

    const animate = (currentTime) => {
      if (!this.active) return;
      const elapsed = currentTime - startTime;
      const progress = Math.min(1.0, elapsed / dur);

      this.clearCanvas();
      this.ctx.globalCompositeOperation = 'lighter';

      const alpha = Math.min(1.0, progress * 1.5);
      const jitter = (Math.random() - 0.5) * 6 * (1 - progress);

      // 1. Holographic Projector Cone from bottom
      const bottomMid = rect.left + rect.width / 2;
      this.ctx.strokeStyle = this.colorWithAlpha(this.settings.primaryColor, (1 - progress * 0.5) * 0.6);
      this.ctx.lineWidth = 1.8;
      this.ctx.beginPath();
      this.ctx.moveTo(bottomMid, rect.bottom + 25);
      this.ctx.lineTo(rect.left, rect.top);
      this.ctx.moveTo(bottomMid, rect.bottom + 25);
      this.ctx.lineTo(rect.right, rect.top);
      this.ctx.stroke();

      // 2. Scanline grid sweeping in
      const lineSpacing = 6;
      this.scanlineOffset = (this.scanlineOffset + 3) % lineSpacing;
      this.ctx.strokeStyle = this.colorWithAlpha(this.settings.primaryColor, alpha * 0.4);
      this.ctx.lineWidth = 1.2;

      for (let y = rect.top; y < rect.bottom; y += lineSpacing) {
        this.ctx.beginPath();
        this.ctx.moveTo(rect.left + jitter, y + this.scanlineOffset);
        this.ctx.lineTo(rect.right + jitter, y + this.scanlineOffset);
        this.ctx.stroke();
      }

      // 3. Horizontal Laser Calibration Bar
      const scanBarY = rect.bottom - (progress * rect.height);
      const barGrad = this.ctx.createLinearGradient(0, scanBarY - 14, 0, scanBarY + 14);
      barGrad.addColorStop(0, 'rgba(0,0,0,0)');
      barGrad.addColorStop(0.5, this.colorWithAlpha(this.settings.accentColor, (1 - progress * 0.3) * 0.9));
      barGrad.addColorStop(1, 'rgba(0,0,0,0)');
      this.ctx.fillStyle = barGrad;
      this.ctx.fillRect(rect.left - 10, scanBarY - 14, rect.width + 20, 28);

      if (progress < 1.0) {
        this.animId = requestAnimationFrame(animate);
      } else {
        this.cleanup();
        if (onComplete) onComplete();
      }
    };

    this.animId = requestAnimationFrame(animate);
  }
}

if (typeof window !== "undefined") { window.HologramEffect = HologramEffect; }

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { HologramEffect };
}
