/**
 * SnapMagic - Particle Animation Engine & Modular Effects Dispatcher
 * Integrates directly with EffectsRegistry to dynamically execute
 * whichever effect is selected for disappearance or reappearance.
 */

class MagicParticleEngine {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.registry = null;
    this.activeEffect = null;

    if (typeof window.EffectsRegistry !== 'undefined') {
      this.registry = new window.EffectsRegistry();
      this.registry.loadFromStorage();
    }
  }

  attachCanvas(container = document.body) {
    if (this.canvas) return;

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'snapmagic-particle-canvas';
    this.canvas.style.position = 'fixed';
    this.canvas.style.top = '0';
    this.canvas.style.left = '0';
    this.canvas.style.width = '100vw';
    this.canvas.style.height = '100vh';
    this.canvas.style.pointerEvents = 'none';
    this.canvas.style.zIndex = '2147483640';
    container.appendChild(this.canvas);

    this.ctx = this.canvas.getContext('2d');
    this.handleResize();
    window.addEventListener('resize', () => this.handleResize());
  }

  handleResize() {
    if (!this.canvas) return;
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = window.innerWidth * dpr;
    this.canvas.height = window.innerHeight * dpr;
    if (this.ctx) {
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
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
    if (!this.canvas) this.attachCanvas();
    const rect = videoElement.getBoundingClientRect();

    let effect = null;
    if (this.registry) {
      effect = overrideEffectId ? this.registry.getEffect(overrideEffectId) : this.registry.getActiveDisappearEffect();
    } else if (typeof window.MagicSparkleEffect !== 'undefined') {
      effect = new window.MagicSparkleEffect();
    }

    if (effect) {
      this.activeEffect = effect;
      effect.initialize(this.canvas, this.ctx);
      effect.playDisappear(rect, {}, () => {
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
    if (!this.canvas) this.attachCanvas();
    const rect = videoElement.getBoundingClientRect();

    let effect = null;
    if (this.registry) {
      effect = overrideEffectId ? this.registry.getEffect(overrideEffectId) : this.registry.getActiveReappearEffect();
    } else if (typeof window.MagicSparkleEffect !== 'undefined') {
      effect = new window.MagicSparkleEffect();
    }

    if (effect) {
      this.activeEffect = effect;
      effect.initialize(this.canvas, this.ctx);
      effect.playAppear(rect, {}, () => {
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
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }
}

window.MagicParticleEngine = MagicParticleEngine;
