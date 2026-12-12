/**
 * SnapMagic - Particle Animation Engine & Modular Effects Dispatcher
 * Integrates directly with EffectsRegistry to dynamically execute
 * whichever effect is selected for disappearance or reappearance.
 * 
 * Guarantees:
 * - 100% full-frame coverage across video panel via absolute inset positioning.
 * - Dynamic resize tracking via ResizeObserver.
 * - Crisp High-DPI rendering via devicePixelRatio scaling.
 * - Clean local-coordinate mapping [0, width] x [0, height] without viewport offsets.
 */

class MagicParticleEngine {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.container = null;
    this.videoElement = null;
    this.resizeObserver = null;
    this.registry = null;
    this.activeEffect = null;
    this.logicalWidth = 640;
    this.logicalHeight = 480;

    if (typeof window.EffectsRegistry !== 'undefined') {
      this.registry = new window.EffectsRegistry();
      this.registry.loadFromStorage();
    }
  }

  /**
   * Attach animation canvas to target container with full-frame inset
   */
  attachCanvas(container = document.body, videoElement = null) {
    if (this.canvas && this.container === container) return;

    // Clean up prior canvas if switching containers
    if (this.canvas && this.canvas.parentElement) {
      this.canvas.remove();
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }

    this.container = container;
    this.videoElement = videoElement || (container ? container.querySelector('video') : null);

    // Ensure container has positioning context for absolute positioning
    if (container && container !== document.body) {
      const computedPos = window.getComputedStyle(container).position;
      if (computedPos === 'static') {
        container.style.position = 'relative';
      }
    }

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'snapmagic-particle-canvas';
    
    // Full-frame coverage styles
    this.canvas.style.position = 'absolute';
    this.canvas.style.top = '0';
    this.canvas.style.left = '0';
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.style.pointerEvents = 'none';
    this.canvas.style.zIndex = '10000';

    container.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d');

    // Initial size
    this.syncCanvasDimensions();

    // ResizeObserver for dynamic meeting layout / tile resizing
    if (typeof ResizeObserver !== 'undefined' && container) {
      this.resizeObserver = new ResizeObserver(() => {
        this.syncCanvasDimensions();
      });
      this.resizeObserver.observe(container);
      if (this.videoElement && this.videoElement !== container) {
        this.resizeObserver.observe(this.videoElement);
      }
    }

    window.addEventListener('resize', () => this.syncCanvasDimensions());
  }

  syncCanvasDimensions() {
    if (!this.canvas || !this.container) return;

    let w = this.container.clientWidth;
    let h = this.container.clientHeight;

    // Fallback to video dimensions or viewport if container has 0 size
    if (!w || !h) {
      if (this.videoElement && this.videoElement.clientWidth) {
        w = this.videoElement.clientWidth;
        h = this.videoElement.clientHeight;
      } else {
        const rect = this.container.getBoundingClientRect();
        w = rect.width || window.innerWidth;
        h = rect.height || window.innerHeight;
      }
    }

    const dpr = window.devicePixelRatio || 1;
    this.logicalWidth = Math.max(10, Math.round(w));
    this.logicalHeight = Math.max(10, Math.round(h));

    this.canvas.width = Math.round(this.logicalWidth * dpr);
    this.canvas.height = Math.round(this.logicalHeight * dpr);
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';

    if (this.ctx) {
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  getDrawRect() {
    return {
      left: 0,
      top: 0,
      width: this.logicalWidth,
      height: this.logicalHeight,
      right: this.logicalWidth,
      bottom: this.logicalHeight
    };
  }

  setRegistry(reg) {
    this.registry = reg;
  }

  setSettings(theme, intensity) {
    if (this.registry) {
      this.registry.loadFromStorage();
    }
  }

  /**
   * Start Disappearance using selected effect from EffectsRegistry
   */
  startDisappear(videoElement, onComplete, overrideEffectId = null) {
    const parentContainer = (videoElement && videoElement.parentElement) || document.body;
    if (!this.canvas || this.container !== parentContainer) {
      this.attachCanvas(parentContainer, videoElement);
    }

    this.syncCanvasDimensions();
    const drawRect = this.getDrawRect();

    let effect = null;
    if (this.registry) {
      effect = overrideEffectId ? this.registry.getEffect(overrideEffectId) : this.registry.getActiveDisappearEffect();
    } else if (typeof window.MagicSparkleEffect !== 'undefined') {
      effect = new window.MagicSparkleEffect();
    }

    if (effect) {
      this.activeEffect = effect;
      effect.initialize(this.canvas, this.ctx);
      effect.playDisappear(drawRect, {}, () => {
        this.activeEffect = null;
        if (onComplete) onComplete();
      });
      return effect.id;
    } else {
      if (onComplete) onComplete();
      return 'none';
    }
  }

  /**
   * Start Reappearance using selected effect from EffectsRegistry
   */
  startReappear(videoElement, onComplete, overrideEffectId = null) {
    const parentContainer = (videoElement && videoElement.parentElement) || document.body;
    if (!this.canvas || this.container !== parentContainer) {
      this.attachCanvas(parentContainer, videoElement);
    }

    this.syncCanvasDimensions();
    const drawRect = this.getDrawRect();

    let effect = null;
    if (this.registry) {
      effect = overrideEffectId ? this.registry.getEffect(overrideEffectId) : this.registry.getActiveReappearEffect();
    } else if (typeof window.MagicSparkleEffect !== 'undefined') {
      effect = new window.MagicSparkleEffect();
    }

    if (effect) {
      this.activeEffect = effect;
      effect.initialize(this.canvas, this.ctx);
      effect.playAppear(drawRect, {}, () => {
        this.activeEffect = null;
        if (onComplete) onComplete();
      });
      return effect.id;
    } else {
      if (onComplete) onComplete();
      return 'none';
    }
  }

  stop() {
    if (this.activeEffect) {
      this.activeEffect.cleanup();
      this.activeEffect = null;
    }
    if (this.ctx && this.canvas) {
      this.ctx.save();
      this.ctx.setTransform(1, 0, 0, 1, 0, 0);
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      this.ctx.restore();
    }
  }
}

if (typeof window !== 'undefined') {
  window.MagicParticleEngine = MagicParticleEngine;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { MagicParticleEngine };
}
