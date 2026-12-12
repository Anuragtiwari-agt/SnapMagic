/**
 * SnapMagic - Visibility State Manager
 * Manages reliable state transitions between VISIBLE, DISAPPEARING, HIDDEN, REAPPEARING, and ERROR.
 * Prevents overlapping animations, eliminates video freezing, synchronizes outgoing video transformation,
 * and provides instant emergency restoration.
 */

const VisibilityState = {
  VISIBLE: 'VISIBLE',
  DISAPPEARING: 'DISAPPEARING',
  HIDDEN: 'HIDDEN',
  REAPPEARING: 'REAPPEARING',
  ERROR: 'ERROR'
};

class VisibilityStateManager {
  constructor(options = {}) {
    this.state = VisibilityState.VISIBLE;
    this.particles = options.particles || null;
    this.audio = options.audio || null;
    this.adapter = options.adapter || null;
    this.onStateChange = options.onStateChange || (() => {});
    this.onError = options.onError || console.error;

    this.localVideo = null;
    this.localContainer = null;
    this.activeEffectId = 'magic-sparkle';

    // Emergency auto-recovery timer
    this.errorRecoveryTimer = null;
  }

  setElements(video, container) {
    this.localVideo = video;
    this.localContainer = container;
  }

  setEngines(particles, audio, adapter) {
    this.particles = particles;
    this.audio = audio;
    this.adapter = adapter;
  }

  getState() {
    return this.state;
  }

  canDisappear() {
    return this.state === VisibilityState.VISIBLE || this.state === VisibilityState.ERROR;
  }

  canReappear() {
    return this.state === VisibilityState.HIDDEN || this.state === VisibilityState.ERROR;
  }

  isAnimating() {
    return this.state === VisibilityState.DISAPPEARING || this.state === VisibilityState.REAPPEARING;
  }

  /**
   * Trigger Disappearance
   */
  disappear(source = 'button', effectId = null, onFinished = null) {
    if (!this.canDisappear()) {
      console.warn(`[SnapMagic State] Cannot disappear from state: ${this.state}`);
      return false;
    }

    const targetEffect = effectId || this.activeEffectId;
    console.log(`[SnapMagic State] Transitioning: ${this.state} -> DISAPPEARING (Source: ${source}, Effect: ${targetEffect})`);
    
    this.state = VisibilityState.DISAPPEARING;
    this.notify();

    // 1. Post IPC command to MAIN-world camera interceptor for outgoing WebRTC transformation
    if (typeof window !== 'undefined' && typeof window.postMessage === 'function') {
      window.postMessage({
        source: 'SNAPMAGIC_CONTENT',
        action: 'TRIGGER_DISAPPEAR',
        effectId: targetEffect
      }, '*');
    }

    // 2. Play procedural sound effect
    if (this.audio) {
      this.audio.playDisappear(targetEffect);
    }

    // Refresh video detection on demand if element wasn't bound yet
    if (!this.localVideo && this.adapter && typeof this.adapter.findLocalVideo === 'function') {
      const found = this.adapter.findLocalVideo();
      if (found) {
        this.localVideo = found;
        this.localContainer = this.adapter.localTileContainer || found.parentElement;
      }
    }

    // Begin smooth visual fade of local video as particles scatter
    if (this.localVideo && this.localVideo.classList) {
      this.localVideo.classList.add('snapmagic-video-disappearing');
    }

    // 3. Run full-frame particle disappearance animation
    if (this.particles && this.localVideo) {
      try {
        this.particles.startDisappear(this.localVideo, () => {
          this.completeDisappearance(onFinished);
        }, targetEffect);
      } catch (err) {
        this.handleError('Disappearance animation failed', err);
      }
    } else {
      // Fallback if no particle canvas
      setTimeout(() => this.completeDisappearance(onFinished), 800);
    }

    return true;
  }

  completeDisappearance(onFinished) {
    if (this.state !== VisibilityState.DISAPPEARING) return;

    console.log(`[SnapMagic State] Transitioning: DISAPPEARING -> HIDDEN`);
    this.state = VisibilityState.HIDDEN;

    // Apply local disguise badge & mask
    if (this.adapter && this.localVideo) {
      this.adapter.hideLocalVideo(this.localVideo, this.localContainer);
    }

    this.notify();
    if (typeof onFinished === 'function') onFinished();
  }

  /**
   * Trigger Reappearance
   */
  reappear(source = 'button', effectId = null, onFinished = null) {
    if (!this.canReappear()) {
      console.warn(`[SnapMagic State] Cannot reappear from state: ${this.state}`);
      return false;
    }

    const targetEffect = effectId || this.activeEffectId;
    console.log(`[SnapMagic State] Transitioning: ${this.state} -> REAPPEARING (Source: ${source}, Effect: ${targetEffect})`);

    this.state = VisibilityState.REAPPEARING;
    this.notify();

    // 1. Post IPC command to MAIN-world camera interceptor
    if (typeof window !== 'undefined' && typeof window.postMessage === 'function') {
      window.postMessage({
        source: 'SNAPMAGIC_CONTENT',
        action: 'TRIGGER_REAPPEAR',
        effectId: targetEffect
      }, '*');
    }

    // 2. Play procedural sound effect
    if (this.audio) {
      this.audio.playReappear(targetEffect);
    }

    // 3. Run full-frame particle reappearance animation
    if (this.particles && this.localVideo) {
      try {
        this.particles.startReappear(this.localVideo, () => {
          this.completeReappearance(onFinished);
        }, targetEffect);
      } catch (err) {
        this.handleError('Reappearance animation failed', err);
      }
    } else {
      setTimeout(() => this.completeReappearance(onFinished), 1000);
    }

    return true;
  }

  completeReappearance(onFinished) {
    if (this.state !== VisibilityState.REAPPEARING) return;

    console.log(`[SnapMagic State] Transitioning: REAPPEARING -> VISIBLE`);
    this.state = VisibilityState.VISIBLE;

    // Restore local video
    if (this.adapter && this.localVideo) {
      this.adapter.restoreLocalVideo(this.localVideo, this.localContainer);
    }

    this.notify();
    if (typeof onFinished === 'function') onFinished();
  }

  /**
   * Toggle between Disappear and Reappear based on current visibility state
   */
  toggle(source = 'button', disappearEffectId = null, reappearEffectId = null, onFinished = null) {
    if (this.state === VisibilityState.VISIBLE) {
      return this.disappear(source, disappearEffectId, onFinished);
    }
    if (this.state === VisibilityState.HIDDEN) {
      return this.reappear(source, reappearEffectId, onFinished);
    }
    if (this.state === VisibilityState.ERROR) {
      this.emergencyRestore(`${source}_error_reset`);
      return true;
    }
    return false;
  }

  /**
   * Emergency Restore Button: Instantly force visible state
   */
  emergencyRestore(reason = 'user_emergency_restore') {
    console.log(`[SnapMagic State] Emergency restore triggered (Reason: ${reason})`);

    if (this.errorRecoveryTimer) {
      clearTimeout(this.errorRecoveryTimer);
      this.errorRecoveryTimer = null;
    }

    // 1. Cancel running particle animation
    if (this.particles) {
      this.particles.stop();
    }

    // 2. Notify MAIN world interceptor
    if (typeof window !== 'undefined' && typeof window.postMessage === 'function') {
      window.postMessage({
        source: 'SNAPMAGIC_CONTENT',
        action: 'EMERGENCY_RESTORE'
      }, '*');
    }

    // 3. Restore local video styles immediately
    if (this.adapter && this.localVideo) {
      this.adapter.restoreLocalVideo(this.localVideo, this.localContainer);
    }

    this.state = VisibilityState.VISIBLE;
    this.notify();
  }

  handleError(msg, err) {
    console.error(`[SnapMagic State Error] ${msg}:`, err);
    this.state = VisibilityState.ERROR;
    this.onError(msg, err);
    this.notify();

    // Auto-recover after 2.5s if stuck in ERROR
    this.errorRecoveryTimer = setTimeout(() => {
      console.log('[SnapMagic State] Auto-recovering from ERROR to VISIBLE...');
      this.emergencyRestore('auto_recovery');
    }, 2500);
  }

  notify() {
    this.onStateChange(this.state);
  }
}

if (typeof window !== 'undefined') {
  window.VisibilityState = VisibilityState;
  window.VisibilityStateManager = VisibilityStateManager;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { VisibilityState, VisibilityStateManager };
}
