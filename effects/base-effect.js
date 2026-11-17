/**
 * SnapMagic - Base Effect Class
 * Common foundation for all modular disappearance and reappearance animations.
 * Provides DPR-immune full-frame clearing and normalized bounding rect calculations.
 */

class BaseMagicEffect {
  constructor(meta = {}) {
    this.id = meta.id || 'unnamed-effect';
    this.name = meta.name || 'Unnamed Effect';
    this.category = meta.category || 'Magic';
    this.description = meta.description || '';
    this.icon = meta.icon || '✨';
    this.author = meta.author || 'SnapMagic Core';
    
    // Default configurable parameters
    this.defaultSettings = {
      duration: 1.2,          // seconds
      density: 80,            // 20 - 250
      particleSize: 3,        // px (1 - 10)
      speed: 1.0,             // 0.5 - 2.5 multiplier
      glow: 75,               // 0 - 100%
      direction: 'outward',   // 'outward' | 'inward' | 'upward' | 'downward' | 'spiral' | 'chaos'
      primaryColor: '#a855f7',
      secondaryColor: '#38bdf8',
      accentColor: '#ffffff',
      soundEnabled: true,
      soundProfile: 'magic'
    };

    this.settings = { ...this.defaultSettings, ...(meta.defaultSettings || {}) };

    this.canvas = null;
    this.ctx = null;
    this.animId = null;
    this.active = false;
  }

  initialize(canvas, ctx) {
    this.canvas = canvas;
    this.ctx = ctx;
  }

  updateSettings(newSettings) {
    if (!newSettings) return;
    this.settings = { ...this.settings, ...newSettings };
  }

  resetSettings() {
    this.settings = { ...this.defaultSettings };
  }

  /**
   * Normalizes bounding rect so all particles are mapped into the local canvas
   * coordinate space [0, width] x [0, height], preventing coordinate offsets and
   * ensuring 100% full-frame coverage.
   */
  normalizeRect(rect) {
    let w = 640;
    let h = 480;

    if (this.canvas) {
      const dpr = window.devicePixelRatio || 1;
      // If canvas has CSS width/height, use logical pixels, else canvas.width / dpr
      if (this.canvas.clientWidth && this.canvas.clientHeight) {
        w = this.canvas.clientWidth;
        h = this.canvas.clientHeight;
      } else if (this.canvas.width) {
        w = Math.round(this.canvas.width / dpr);
        h = Math.round(this.canvas.height / dpr);
      }
    } else if (rect && rect.width && rect.height) {
      w = rect.width;
      h = rect.height;
    }

    return {
      left: 0,
      top: 0,
      width: Math.max(10, Math.round(w)),
      height: Math.max(10, Math.round(h)),
      right: Math.max(10, Math.round(w)),
      bottom: Math.max(10, Math.round(h))
    };
  }

  /**
   * Guaranteed full-frame canvas clear immune to DPR scaling and transforms
   */
  clearCanvas() {
    if (!this.ctx || !this.canvas) return;
    this.ctx.save();
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.ctx.restore();
  }

  // --- Common Graphic Utilities ---

  drawStar(x, y, radius, alpha, color) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = this.colorWithAlpha(color, alpha);
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      ctx.lineTo(Math.cos((i * Math.PI) / 2) * radius, Math.sin((i * Math.PI) / 2) * radius);
      ctx.lineTo(
        Math.cos((i * Math.PI) / 2 + Math.PI / 4) * (radius * 0.25),
        Math.sin((i * Math.PI) / 2 + Math.PI / 4) * (radius * 0.25)
      );
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  colorWithAlpha(color, alpha) {
    alpha = Math.max(0, Math.min(1, alpha));
    if (!color) return `rgba(255, 255, 255, ${alpha})`;
    if (color.startsWith('#')) {
      const r = parseInt(color.slice(1, 3), 16) || 0;
      const g = parseInt(color.slice(3, 5), 16) || 0;
      const b = parseInt(color.slice(5, 7), 16) || 0;
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
    if (color.startsWith('rgba')) {
      return color.replace(/[\d.]+\)$/, `${alpha})`);
    }
    if (color.startsWith('rgb')) {
      return color.replace('rgb', 'rgba').replace(')', `, ${alpha})`);
    }
    return color;
  }

  easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  easeInCubic(t) {
    return t * t * t;
  }

  easeInOutQuad(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  cleanup() {
    if (this.animId) {
      cancelAnimationFrame(this.animId);
      this.animId = null;
    }
    this.clearCanvas();
    this.active = false;
  }

  // To be implemented by subclasses
  playDisappear(rect, options, onComplete) {
    throw new Error(`playDisappear() must be implemented by ${this.id}`);
  }

  playAppear(rect, options, onComplete) {
    throw new Error(`playAppear() must be implemented by ${this.id}`);
  }
}

// Make accessible globally
if (typeof window !== 'undefined') {
  window.BaseMagicEffect = BaseMagicEffect;
}
if (typeof globalThis !== 'undefined') {
  globalThis.BaseMagicEffect = BaseMagicEffect;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { BaseMagicEffect };
}
