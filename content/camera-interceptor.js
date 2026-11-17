/**
 * SnapMagic - Main World Camera & Outgoing WebRTC Stream Interceptor
 * Runs in the page's MAIN execution world at document_start.
 * Intercepts navigator.mediaDevices.getUserMedia to route the camera through
 * an offscreen processing canvas with canvas.captureStream().
 * 
 * Features:
 * - Transforms outgoing video stream so remote participants see the disappearance & reappearance.
 * - Preserves 100% of original microphone audio tracks.
 * - Keeps raw camera stream available via a hidden DOM video for MediaPipe gesture detection.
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

  // Interceptor State: 'VISIBLE' | 'DISAPPEARING' | 'HIDDEN' | 'REAPPEARING' | 'ERROR'
  let currentState = 'VISIBLE';
  let activeEffectId = 'magic-sparkle';
  let animationStartTime = 0;
  let animationDuration = 1200; // ms
  let effectParticles = [];
  let animLoopId = null;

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

      // 1. Raw Hidden Video for continuous MediaPipe frame analysis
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
        rawEl.style.cssText = 'position:fixed;top:-9999px;left:-9999px;width:1px;height:1px;opacity:0;pointer-events:none;z-index:-1;';
        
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

      // Mirror settings & mute handling
      if (this.processedVideoTrack) {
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
      const render = () => {
        this.renderFrame();
        animLoopId = requestAnimationFrame(render);
      };
      animLoopId = requestAnimationFrame(render);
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
      // 1. Deep obsidian radial gradient
      const bgGrad = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, Math.max(w, h) * 0.75);
      bgGrad.addColorStop(0, '#151622');
      bgGrad.addColorStop(0.6, '#0B0B0D');
      bgGrad.addColorStop(1, '#050507');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // 2. Animated glowing celestial aura ring
      const cx = w / 2;
      const cy = h / 2;
      const pulse = 1.0 + Math.sin(now * 0.003) * 0.06;
      const radius = Math.min(w, h) * 0.22 * pulse;

      ctx.globalCompositeOperation = 'lighter';
      const ringGrad = ctx.createRadialGradient(cx, cy, radius * 0.7, cx, cy, radius * 1.2);
      ringGrad.addColorStop(0, 'rgba(229, 9, 37, 0.45)');
      ringGrad.addColorStop(0.5, 'rgba(168, 85, 247, 0.3)');
      ringGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = ringGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.3, 0, Math.PI * 2);
      ctx.fill();

      // 3. Central Starburst
      ctx.fillStyle = '#FFFFFF';
      ctx.globalAlpha = 0.9;
      this.drawStar(ctx, cx, cy, 14 * pulse);

      // 4. Subtle ambient stars/particles
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      for (let i = 0; i < 18; i++) {
        const angle = (i / 18) * Math.PI * 2 + now * 0.0005;
        const orbitR = radius * (0.9 + (i % 3) * 0.25);
        const px = cx + Math.cos(angle) * orbitR;
        const py = cy + Math.sin(angle) * orbitR;
        ctx.beginPath();
        ctx.arc(px, py, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // 5. High-contrast Disguise Badge Label
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1.0;
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `bold ${Math.round(Math.min(w, h) * 0.038)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SnapMagic Disguise Active ✌️', cx, cy + radius + 42);

      ctx.fillStyle = '#9E9EA7';
      ctx.font = `${Math.round(Math.min(w, h) * 0.024)}px sans-serif`;
      ctx.fillText('Show V sign (✌️) to reappear', cx, cy + radius + 70);

      ctx.restore();
    }

    drawStar(ctx, x, y, r) {
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
        ctx.lineTo(x + Math.cos(a + Math.PI / 4) * (r * 0.28), y + Math.sin(a + Math.PI / 4) * (r * 0.28));
      }
      ctx.closePath();
      ctx.fill();
    }

    destroy() {
      if (animLoopId) {
        cancelAnimationFrame(animLoopId);
        animLoopId = null;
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
