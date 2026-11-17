/**
 * SnapMagic Effect: Digital Glitch
 * Cyberpunk chromatic aberration, horizontal scan slice displacement, and matrix block corruption.
 */

var _BaseEffect = (typeof BaseMagicEffect !== 'undefined') ? BaseMagicEffect : ((typeof globalThis !== 'undefined' && globalThis.BaseMagicEffect) ? globalThis.BaseMagicEffect : null);
if (!_BaseEffect && typeof require !== 'undefined') { _BaseEffect = require('./base-effect.js').BaseMagicEffect; }
class DigitalGlitchEffect extends _BaseEffect {
  constructor() {
    super({
      id: 'digital-glitch',
      name: 'Digital Glitch',
      category: 'Digital',
      description: 'Futuristic RGB chromatic split, slice displacement, and cybernetic pixel corruption.',
      icon: '👾',
      defaultSettings: {
        duration: 1.1,
        density: 85,
        particleSize: 8.0,
        speed: 1.2,
        glow: 80,
        primaryColor: '#00f0ff', // Cyber Cyan
        secondaryColor: '#ff007f', // Neon Magenta
        accentColor: '#39ff14' // Matrix Green
      }
    });
    this.slices = [];
    this.blocks = [];
  }

  playDisappear(rect, options = {}, onComplete) {
    this.cleanup();
    this.active = true;
    rect = this.normalizeRect(rect);
    const dur = (options.duration || this.settings.duration) * 1000;
    const startTime = performance.now();

    const blockCount = Math.floor(Math.max(50, Math.min(220, (rect.width * rect.height * 0.002) * (this.settings.density / 80))));
    this.blocks = [];

    for (let i = 0; i < blockCount; i++) {
      this.blocks.push({
        x: rect.left + Math.random() * rect.width,
        y: rect.top + Math.random() * rect.height,
        w: 6 + Math.random() * 24,
        h: 4 + Math.random() * 12,
        vx: (Math.random() - 0.5) * 8 * this.settings.speed,
        vy: (Math.random() - 0.5) * 4 * this.settings.speed,
        color: Math.random() > 0.5 ? this.settings.primaryColor : this.settings.secondaryColor,
        alpha: 1.0,
        decay: (0.015 + Math.random() * 0.02) * (1100 / dur)
      });
    }

    const animate = (currentTime) => {
      if (!this.active) return;
      const elapsed = currentTime - startTime;
      const progress = Math.min(1.0, elapsed / dur);

      this.clearCanvas();
      this.ctx.globalCompositeOperation = 'lighter';

      // 1. Draw horizontal glitch scan slices across video rect
      const numSlices = 5 + Math.floor(Math.random() * 6);
      for (let s = 0; s < numSlices; s++) {
        const sliceY = rect.top + Math.random() * rect.height;
        const sliceH = 2 + Math.random() * 18;
        const xOffset = (Math.random() - 0.5) * 45 * (1 + progress * 2);

        // Cyan channel slice
        this.ctx.fillStyle = this.colorWithAlpha(this.settings.primaryColor, (1 - progress) * 0.4);
        this.ctx.fillRect(rect.left + xOffset, sliceY, rect.width, sliceH);

        // Magenta channel slice with opposite offset
        this.ctx.fillStyle = this.colorWithAlpha(this.settings.secondaryColor, (1 - progress) * 0.4);
        this.ctx.fillRect(rect.left - xOffset * 0.8, sliceY + (Math.random() - 0.5) * 3, rect.width, sliceH);
      }

      // 2. Draw flying digital voxel blocks
      for (let i = this.blocks.length - 1; i >= 0; i--) {
        const b = this.blocks[i];
        b.x += b.vx;
        b.y += b.vy;
        b.alpha -= b.decay;

        if (b.alpha <= 0) {
          this.blocks.splice(i, 1);
          continue;
        }

        this.ctx.fillStyle = this.colorWithAlpha(b.color, b.alpha * 0.85);
        this.ctx.fillRect(b.x, b.y, b.w, b.h);

        // Sub-pixel grid highlight
        this.ctx.strokeStyle = this.colorWithAlpha(this.settings.accentColor, b.alpha * 0.5);
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(b.x, b.y, b.w, b.h);
      }

      if (progress < 1.0 || this.blocks.length > 0) {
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

    const blockCount = Math.floor(Math.max(60, Math.min(240, (rect.width * rect.height * 0.002) * (this.settings.density / 80))));
    this.blocks = [];

    for (let i = 0; i < blockCount; i++) {
      const targetX = rect.left + Math.random() * rect.width;
      const targetY = rect.top + Math.random() * rect.height;
      const startX = targetX + (Math.random() - 0.5) * 180;
      const startY = targetY + (Math.random() - 0.5) * 120;

      this.blocks.push({
        startX, startY, targetX, targetY,
        progress: 0,
        speed: (0.02 + Math.random() * 0.025) * this.settings.speed * (1100 / dur),
        w: 6 + Math.random() * 20,
        h: 4 + Math.random() * 10,
        color: Math.random() > 0.5 ? this.settings.primaryColor : this.settings.secondaryColor
      });
    }

    const animate = (currentTime) => {
      if (!this.active) return;
      const elapsed = currentTime - startTime;
      const globalProgress = Math.min(1.0, elapsed / dur);

      this.clearCanvas();
      this.ctx.globalCompositeOperation = 'lighter';

      let allArrived = true;

      // Draw horizontal stabilizing glitch lines
      if (globalProgress > 0.5 && globalProgress < 0.95) {
        const jitter = (1 - globalProgress) * 20;
        this.ctx.fillStyle = this.colorWithAlpha(this.settings.primaryColor, 0.25);
        this.ctx.fillRect(rect.left + (Math.random() - 0.5) * jitter, rect.top, rect.width, rect.height);
      }

      for (let i = 0; i < this.blocks.length; i++) {
        const b = this.blocks[i];
        b.progress += b.speed;
        if (b.progress < 1.0) allArrived = false;

        const ease = this.easeOutCubic(Math.min(1.0, b.progress));
        const x = b.startX + (b.targetX - b.startX) * ease;
        const y = b.startY + (b.targetY - b.startY) * ease;
        const alpha = Math.min(1.0, ease * 2.5);

        this.ctx.fillStyle = this.colorWithAlpha(b.color, alpha * 0.85);
        this.ctx.fillRect(x, y, b.w, b.h);

        this.ctx.strokeStyle = this.colorWithAlpha(this.settings.accentColor, alpha * 0.6);
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(x, y, b.w, b.h);
      }

      if (!allArrived || globalProgress < 1.0) {
        this.animId = requestAnimationFrame(animate);
      } else {
        this.cleanup();
        if (onComplete) onComplete();
      }
    };

    this.animId = requestAnimationFrame(animate);
  }
}

if (typeof window !== "undefined") { window.DigitalGlitchEffect = DigitalGlitchEffect; }

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { DigitalGlitchEffect };
}
