/**
 * SnapMagic - Main World Camera & Outgoing WebRTC Stream Interceptor
 * Runs in the page's MAIN execution world at document_start.
 * Intercepts navigator.mediaDevices.getUserMedia to route the camera through
 * an offscreen processing canvas with canvas.captureStream().
 * 
 * Features:
 * - Transforms outgoing video stream so remote participants see the disappearance & reappearance.
 * - Preserves 100% of original microphone audio tracks.
 * - Keeps raw camera stream available via a hidden DOM video for smooth offscreen canvas rendering.
 * - Provides fallback emergency restore and zero-renegotiation frame rendering.
 */

(function () {
  'use strict';

  // Prevent double-initialization
  if (window.__snapmagic_interceptor_loaded) return;
  window.__snapmagic_interceptor_loaded = true;

  console.log('[SnapMagic Interceptor] MAIN world camera interceptor initializing...');

  let isInternalCall = false;
  let activeProcessor = null;
  const trackedVideoIds = new Set();

  // Interceptor State: 'VISIBLE' | 'DISAPPEARING' | 'HIDDEN' | 'REAPPEARING' | 'ERROR'
  let currentState = 'VISIBLE';
  let activeEffectId = 'magic-sparkle';
  let animationStartTime = 0;
  let animationDuration = 1200; // ms
  let effectParticles = [];

  // Hook HTMLMediaElement.srcObject so we can tag the exact local <video> displaying our outgoing stream
  try {
    const srcObjDesc = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'srcObject');
    if (srcObjDesc && srcObjDesc.set && srcObjDesc.get) {
      Object.defineProperty(HTMLMediaElement.prototype, 'srcObject', {
        configurable: true,
        enumerable: true,
        get() {
          return srcObjDesc.get.call(this);
        },
        set(stream) {
          srcObjDesc.set.call(this, stream);
          try {
            if (this instanceof HTMLVideoElement && this.id !== 'snapmagic-raw-camera') {
              const hasOurs = stream && typeof stream.getVideoTracks === 'function' &&
                stream.getVideoTracks().some(t => trackedVideoIds.has(t.id));
              if (hasOurs) {
                this.setAttribute('data-snapmagic-local', 'true');
              } else {
                this.removeAttribute('data-snapmagic-local');
              }
            }
          } catch (_) {}
        }
      });
    }
  } catch (e) {
    console.warn('[SnapMagic Interceptor] Could not hook srcObject:', e);
  }

  // Hook MediaStreamTrack.clone so cloned outgoing tracks preserve tracking IDs
  try {
    const origTrackClone = MediaStreamTrack.prototype.clone;
    MediaStreamTrack.prototype.clone = function () {
      const cloned = origTrackClone.call(this);
      if (trackedVideoIds.has(this.id) && cloned && cloned.id) {
        trackedVideoIds.add(cloned.id);
      }
      return cloned;
    };
  } catch (_) {}

  // Cache original getUserMedia
  const originalGetUserMedia = navigator.mediaDevices && navigator.mediaDevices.getUserMedia
    ? navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
    : null;

  if (!originalGetUserMedia) {
    console.warn('[SnapMagic Interceptor] navigator.mediaDevices.getUserMedia not found on page.');
    return;
  }

  /**
   * Outgoing Video Processor
   */
  class OutgoingVideoProcessor {
    constructor(realStream, constraints) {
      this.realStream = realStream;
      this.constraints = constraints;
      this.realVideoTrack = realStream.getVideoTracks()[0];
      this.realAudioTracks = realStream.getAudioTracks();

      // Settings & Resolution
      const trackSettings = this.realVideoTrack.getSettings ? this.realVideoTrack.getSettings() : {};
      this.width = trackSettings.width || 1280;
      this.height = trackSettings.height || 720;

      // 1. Raw Hidden Video for continuous offscreen canvas frame capture
      this.initRawVideoElement();

      // 2. Offscreen Processing Canvas
      this.initProcessingCanvas();

      // 3. Processed Stream via canvas.captureStream
      this.initProcessedStream();

      // 4. Start Render Loop
      this.startLoop();

      console.log(`[SnapMagic Interceptor] Outgoing video pipeline established (${this.width}x${this.height})`);
    }

    initRawVideoElement() {
      let rawEl = document.getElementById('snapmagic-raw-camera');
      if (!rawEl) {
        rawEl = document.createElement('video');
        rawEl.id = 'snapmagic-raw-camera';
        rawEl.autoplay = true;
        rawEl.playsInline = true;
        rawEl.muted = true;
        rawEl.setAttribute('data-snapmagic-source', 'raw-feed');
        rawEl.style.cssText = 'position:fixed;bottom:0;right:0;width:2px;height:2px;opacity:0.001;pointer-events:none;z-index:-1;';
        
        const mount = document.body || document.documentElement;
        if (mount) {
          mount.appendChild(rawEl);
        } else {
          window.addEventListener('DOMContentLoaded', () => {
            (document.body || document.documentElement).appendChild(rawEl);
          });
        }
      }

      rawEl.srcObject = new MediaStream([this.realVideoTrack]);
      rawEl.play().catch(() => {});
      this.rawVideo = rawEl;
    }

    initProcessingCanvas() {
      let canvas = document.getElementById('snapmagic-outgoing-canvas');
      if (!canvas) {
        canvas = document.createElement('canvas');
        canvas.id = 'snapmagic-outgoing-canvas';
        canvas.style.display = 'none';
        const mount = document.body || document.documentElement;
        if (mount) mount.appendChild(canvas);
        else window.addEventListener('DOMContentLoaded', () => (document.body || document.documentElement).appendChild(canvas));
      }
      canvas.width = this.width;
      canvas.height = this.height;
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: false, desynchronized: true });
    }

    initProcessedStream() {
      // 30 FPS stream from canvas
      this.processedStream = this.canvas.captureStream ? this.canvas.captureStream(30) : this.canvas.mozCaptureStream(30);
      this.processedVideoTrack = this.processedStream.getVideoTracks()[0];

      // Register track ID so srcObject hook recognizes any <video> displaying it
      if (this.processedVideoTrack) {
        trackedVideoIds.add(this.processedVideoTrack.id);
        // Forward stop event
        const origStop = this.processedVideoTrack.stop.bind(this.processedVideoTrack);
        this.processedVideoTrack.stop = () => {
          console.log('[SnapMagic Interceptor] Processed track stopped by meeting.');
          origStop();
          this.destroy();
        };

        // Forward mute state
        this.realVideoTrack.addEventListener('mute', () => {
          if (this.processedVideoTrack.dispatchEvent) {
            this.processedVideoTrack.dispatchEvent(new Event('mute'));
          }
        });
        this.realVideoTrack.addEventListener('unmute', () => {
          if (this.processedVideoTrack.dispatchEvent) {
            this.processedVideoTrack.dispatchEvent(new Event('unmute'));
          }
        });
        this.realVideoTrack.addEventListener('ended', () => {
          this.destroy();
        });
      }

      // Final composite stream: original microphone audio + processed video
      this.outgoingStream = new MediaStream([
        ...this.realAudioTracks,
        this.processedVideoTrack
      ]);
    }

    startLoop() {
      this.animLoopId = null;
      const render = () => {
        if (this.destroyed) return;
        this.renderFrame();
        this.animLoopId = requestAnimationFrame(render);
      };
      this.animLoopId = requestAnimationFrame(render);
    }

    renderFrame() {
      if (!this.ctx || !this.rawVideo) return;
      const ctx = this.ctx;
      const w = this.canvas.width;
      const h = this.canvas.height;
      const now = performance.now();

      if (currentState === 'VISIBLE') {
        // Normal state: render real camera video
        if (this.rawVideo.readyState >= 2) {
          ctx.drawImage(this.rawVideo, 0, 0, w, h);
        } else {
          ctx.fillStyle = '#0B0B0D';
          ctx.fillRect(0, 0, w, h);
        }
      } else if (currentState === 'DISAPPEARING') {
        // Disappearing: draw camera video + active particle explosion
        const elapsed = now - animationStartTime;
        const progress = Math.min(1.0, elapsed / animationDuration);

        // Draw video with progressive alpha dissolve
        if (this.rawVideo.readyState >= 2) {
          ctx.globalAlpha = Math.max(0, 1.0 - progress * 1.2);
          ctx.drawImage(this.rawVideo, 0, 0, w, h);
          ctx.globalAlpha = 1.0;
        }

        // Render particle explosion
        this.renderDisappearParticles(ctx, w, h, progress);

        if (progress >= 1.0) {
          currentState = 'HIDDEN';
          notifyState('HIDDEN');
        }
      } else if (currentState === 'HIDDEN') {
        // Hidden state: render magical disguise directly onto outgoing stream!
        this.renderDisguiseAura(ctx, w, h, now);
      } else if (currentState === 'REAPPEARING') {
        // Reappearing: reverse particle vortex converging to video
        const elapsed = now - animationStartTime;
        const progress = Math.min(1.0, elapsed / animationDuration);

        // Progressive reveal of camera feed
        if (this.rawVideo.readyState >= 2) {
          ctx.globalAlpha = Math.min(1.0, progress * 1.2);
          ctx.drawImage(this.rawVideo, 0, 0, w, h);
          ctx.globalAlpha = 1.0;
        }

        // Render converging particles
        this.renderReappearParticles(ctx, w, h, progress);

        if (progress >= 1.0) {
          currentState = 'VISIBLE';
          notifyState('VISIBLE');
        }
      }
    }

    renderDisappearParticles(ctx, w, h, progress) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const cx = w / 2;
      const cy = h / 2;

      for (let i = effectParticles.length - 1; i >= 0; i--) {
        const p = effectParticles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.98;
        p.vy *= 0.98;
        p.alpha = Math.max(0, 1.0 - progress * 1.1);

        if (p.alpha <= 0) continue;

        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    renderReappearParticles(ctx, w, h, progress) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (let i = 0; i < effectParticles.length; i++) {
        const p = effectParticles[i];
        // Move towards target
        const curX = p.startX + (p.targetX - p.startX) * progress;
        const curY = p.startY + (p.targetY - p.startY) * progress;
        const alpha = Math.min(1.0, (1.0 - progress) * 1.5);

        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.beginPath();
        ctx.arc(curX, curY, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    renderDisguiseAura(ctx, w, h, now) {
      ctx.save();

      // 1. Clean matte dark background (minimal, calm, distraction-free)
      ctx.fillStyle = '#0B0B0D';
      ctx.fillRect(0, 0, w, h);

      const cx = w / 2;
      const cy = h / 2;
      const minDim = Math.min(w, h);
      const breath = 0.5 + 0.5 * Math.sin(now * 0.002);
      const radius = minDim * (0.095 + breath * 0.008);

      // 2. Subtle hairline ring
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = Math.max(1.5, minDim * 0.003);
      ctx.beginPath();
      ctx.arc(cx, cy - minDim * 0.02, radius, 0, Math.PI * 2);
      ctx.stroke();

      // 3. Minimal slow-sweeping accent arc
      const arcStart = (now * 0.0012) % (Math.PI * 2);
      ctx.strokeStyle = 'rgba(229, 9, 37, 0.65)';
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy - minDim * 0.02, radius, arcStart, arcStart + Math.PI * 0.45);
      ctx.stroke();

      // 4. Quiet center breathing dot
      const dotR = Math.max(3, minDim * (0.009 + breath * 0.003));
      ctx.fillStyle = `rgba(255, 255, 255, ${0.45 + breath * 0.3})`;
      ctx.beginPath();
      ctx.arc(cx, cy - minDim * 0.02, dotR, 0, Math.PI * 2);
      ctx.fill();

      // 5. Minimal status label for remote participants
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = `500 ${Math.max(12, Math.round(minDim * 0.026))}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Stepped Away', cx, cy + radius + minDim * 0.045);

      ctx.restore();
    }

    destroy() {
      this.destroyed = true;
      if (this.animLoopId) {
        cancelAnimationFrame(this.animLoopId);
        this.animLoopId = null;
      }
      if (this.realStream) {
        this.realStream.getTracks().forEach(t => t.stop());
      }
      if (activeProcessor === this) {
        activeProcessor = null;
      }
      console.log('[SnapMagic Interceptor] Outgoing video processor destroyed.');
    }
  }

  function spawnDisappearParticles(w, h, effectId) {
    effectParticles = [];
    const cx = w / 2;
    const cy = h / 2;
    const count = 180;

    const colors = effectId.includes('fire')
      ? ['#f97316', '#ef4444', '#fbbf24', '#ffffff']
      : effectId.includes('ice')
      ? ['#38bdf8', '#0284c7', '#e0f2fe', '#ffffff']
      : effectId.includes('glitch')
      ? ['#22c55e', '#38bdf8', '#ef4444', '#ffffff']
      : ['#a855f7', '#38bdf8', '#e50925', '#ffffff'];

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2.0 + Math.random() * 7.0;
      effectParticles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.5,
        size: 2.0 + Math.random() * 4.5,
        alpha: 1.0,
        color: colors[Math.floor(Math.random() * colors.length)]
      });
    }
  }

  function spawnReappearParticles(w, h, effectId) {
    effectParticles = [];
    const cx = w / 2;
    const cy = h / 2;
    const count = 180;
    const spawnR = Math.max(w, h) * 0.7;

    const colors = effectId.includes('fire')
      ? ['#f97316', '#ef4444', '#fbbf24', '#ffffff']
      : effectId.includes('ice')
      ? ['#38bdf8', '#0284c7', '#e0f2fe', '#ffffff']
      : ['#a855f7', '#38bdf8', '#e50925', '#ffffff'];

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const startX = cx + Math.cos(angle) * spawnR;
      const startY = cy + Math.sin(angle) * spawnR;
      effectParticles.push({
        startX,
        startY,
        targetX: Math.random() * w,
        targetY: Math.random() * h,
        size: 2.0 + Math.random() * 4.0,
        color: colors[Math.floor(Math.random() * colors.length)]
      });
    }
  }

  // --- Patch navigator.mediaDevices.getUserMedia ---
  navigator.mediaDevices.getUserMedia = async function (constraints) {
    if (isInternalCall || !constraints || !constraints.video) {
      return originalGetUserMedia(constraints);
    }

    console.log('[SnapMagic Interceptor] Intercepting getUserMedia video request:', constraints);

    try {
      isInternalCall = true;
      const realStream = await originalGetUserMedia(constraints);
      isInternalCall = false;

      // Cleanly replace any prior processor instance
      if (activeProcessor) {
        activeProcessor.destroy();
      }
      // Create new OutgoingVideoProcessor
      activeProcessor = new OutgoingVideoProcessor(realStream, constraints);

      // Notify isolated content script that interceptor is active
      notifyState(currentState, {
        outgoingTransformed: true,
        width: activeProcessor.width,
        height: activeProcessor.height
      });

      return activeProcessor.outgoingStream;
    } catch (err) {
      isInternalCall = false;
      console.error('[SnapMagic Interceptor] getUserMedia interception failed, passing through:', err);
      return originalGetUserMedia(constraints);
    }
  };

  function notifyState(state, extra = {}) {
    window.postMessage({
      source: 'SNAPMAGIC_INTERCEPTOR',
      action: 'STATE_CHANGED',
      state,
      outgoingTransformed: !!activeProcessor,
      ...extra
    }, '*');
  }

  // --- IPC Listener for commands from content.js ---
  window.addEventListener('message', (event) => {
    if (!event.data || event.data.source !== 'SNAPMAGIC_CONTENT') return;
    const { action, effectId, duration } = event.data;

    console.log(`[SnapMagic Interceptor] Command received from content script: ${action}`);

    if (action === 'TRIGGER_DISAPPEAR') {
      if (currentState !== 'VISIBLE' && currentState !== 'ERROR') return;
      activeEffectId = effectId || 'magic-sparkle';
      animationDuration = duration || 1200;
      animationStartTime = performance.now();
      currentState = 'DISAPPEARING';

      if (activeProcessor) {
        spawnDisappearParticles(activeProcessor.width, activeProcessor.height, activeEffectId);
      }
      notifyState('DISAPPEARING');
    } else if (action === 'TRIGGER_REAPPEAR') {
      if (currentState !== 'HIDDEN' && currentState !== 'ERROR') return;
      activeEffectId = effectId || 'magic-sparkle';
      animationDuration = duration || 1200;
      animationStartTime = performance.now();
      currentState = 'REAPPEARING';

      if (activeProcessor) {
        spawnReappearParticles(activeProcessor.width, activeProcessor.height, activeEffectId);
      }
      notifyState('REAPPEARING');
    } else if (action === 'EMERGENCY_RESTORE') {
      console.log('[SnapMagic Interceptor] Emergency restore invoked.');
      currentState = 'VISIBLE';
      notifyState('VISIBLE');
    } else if (action === 'QUERY_STATUS') {
      notifyState(currentState, {
        outgoingTransformed: !!activeProcessor,
        width: activeProcessor ? activeProcessor.width : 0,
        height: activeProcessor ? activeProcessor.height : 0
      });
    }
  });

  console.log('[SnapMagic Interceptor] Ready and listening for media requests.');
})();
