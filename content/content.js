/**
 * SnapMagic - Main Content Script Coordinator
 * Integrates V-Gesture detection, canvas particle engine, procedural audio,
 * platform adapters, VisibilityStateManager, and extension communication.
 */

(function () {
  console.log('[SnapMagic] Initializing on:', window.location.href);

  // Core settings
  let settings = {
    enabled: true,
    gestureEnabled: true,
    sensitivity: 70,
    holdDuration: 350,
    cooldown: 1400,
    particleIntensity: 80,
    particleTheme: 'violet',
    soundEnabled: true,
    soundVolume: 75,
    selectedDisappearEffect: 'magic-sparkle',
    selectedReappearEffect: 'magic-sparkle'
  };

  let localVideo = null;
  let localContainer = null;
  let hudPill = null;

  // Instantiate sub-engines
  const audio = new window.MagicAudioSynthesizer();
  const particles = new window.MagicParticleEngine();
  const adapter = new window.MeetingPlatformAdapter();
  let detector = null;

  // Instantiate VisibilityStateManager
  const stateManager = new window.VisibilityStateManager({
    particles,
    audio,
    adapter,
    onStateChange: handleVisibilityStateChange,
    onError: (msg, err) => console.error('[SnapMagic Coordinator Error]', msg, err)
  });

  // Load initial settings from chrome.storage
  chrome.storage.sync.get(null, (stored) => {
    if (stored) {
      settings = { ...settings, ...stored };
      applySettings();
    }
    initializeDetector();
  });

  // Listen for settings changes from popup or background
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'sync') {
      for (const [key, change] of Object.entries(changes)) {
        settings[key] = change.newValue;
      }
      applySettings();
    }
  });

  function applySettings() {
    audio.setSettings(settings.soundEnabled, settings.soundVolume);
    particles.setSettings(settings.particleTheme, settings.particleIntensity);

    if (settings.selectedDisappearEffect) {
      stateManager.activeEffectId = settings.selectedDisappearEffect;
    }

    if (detector) {
      detector.setSensitivity(settings.sensitivity);
      detector.setCooldown(settings.cooldown);
      if (settings.holdDuration && detector.setHoldDuration) {
        detector.setHoldDuration(settings.holdDuration);
      }
      if (!settings.enabled || !settings.gestureEnabled) {
        detector.stop();
      } else {
        const videoSource = adapter.getRawCameraElement() || localVideo;
        if (videoSource && !detector.isRunning) {
          detector.attachVideo(videoSource);
        }
      }
    }

    updateHud();
  }

  function initializeDetector() {
    detector = new window.VGestureDetector({
      sensitivity: settings.sensitivity,
      holdDuration: settings.holdDuration || 350,
      cooldown: settings.cooldown,
      onVGesture: handleVGestureDetected,
      onHandStatus: handleHandStatus,
      onError: (err) => console.warn('[SnapMagic V-Detector] Warning:', err)
    });

    if (settings.enabled && settings.gestureEnabled) {
      const videoSource = adapter.getRawCameraElement() || localVideo;
      if (videoSource) {
        detector.attachVideo(videoSource);
      }
    }
  }

  // --- V-Sign Gesture Event Handlers ---
  function handleVGestureDetected(data) {
    if (!settings.enabled || !settings.gestureEnabled) return;
    if (stateManager.isAnimating()) return;

    flashHudVGesture();

    const curr = stateManager.getState();
    if (curr === window.VisibilityState.VISIBLE) {
      const eff = settings.selectedDisappearEffect || 'magic-sparkle';
      stateManager.disappear('v_gesture', eff);
    } else if (curr === window.VisibilityState.HIDDEN) {
      const eff = settings.selectedReappearEffect || 'magic-sparkle';
      stateManager.reappear('v_gesture', eff);
    }
  }

  function handleHandStatus(status) {
    if (!hudPill) return;
    const dot = hudPill.querySelector('.snapmagic-hud-dot');
    const label = hudPill.querySelector('.snapmagic-hud-text');
    if (!dot || !label) return;

    if (status.detected) {
      dot.className = 'snapmagic-hud-dot hand-detected';
      if (status.state === 'V_GESTURE_HOLDING') {
        const pct = Math.round((status.metrics ? status.metrics.holdProgress : 0) * 100);
        label.textContent = `✌️ Hold ${pct}%`;
      } else if (status.state === 'TRIGGERED') {
        label.textContent = '✌️ V-Sign!';
      } else if (status.state === 'WAITING_FOR_RELEASE') {
        label.textContent = 'Lower Hand';
      } else {
        label.textContent = 'Hand Seen';
      }
    } else {
      dot.className = 'snapmagic-hud-dot';
      const curState = stateManager.getState();
      label.textContent = curState === window.VisibilityState.HIDDEN ? 'Disguised' : 'Ready (✌️)';
    }
  }

  function handleVisibilityStateChange(newState) {
    updateHud();
    notifyStateChanged();
  }

  function notifyStateChanged() {
    const outgoingInfo = adapter.getOutgoingStatus();
    chrome.runtime.sendMessage({
      action: 'STATE_CHANGED',
      enabled: settings.enabled,
      visibilityState: stateManager.getState(),
      outgoingTransformed: outgoingInfo.transformed,
      platform: adapter.getPlatformName()
    }).catch(() => {});
  }

  // --- Video Discovery & HUD Attachment ---
  adapter.startWatching(
    (video, container) => {
      localVideo = video;
      localContainer = container;
      stateManager.setElements(video, container);
      console.log('[SnapMagic] Attached to video stream.');

      // Attach detector to unmasked raw feed if available, otherwise local video
      if (detector && settings.enabled && settings.gestureEnabled) {
        const videoSource = adapter.getRawCameraElement() || localVideo;
        detector.attachVideo(videoSource);
      }

      attachHud(container);
    },
    () => {
      localVideo = null;
      localContainer = null;
      stateManager.setElements(null, null);
      if (detector) detector.stop();
      if (hudPill) {
        hudPill.remove();
        hudPill = null;
      }
    }
  );

  function attachHud(container) {
    if (!container || hudPill) return;

    hudPill = document.createElement('div');
    hudPill.className = 'snapmagic-hud-pill';
    hudPill.title = 'SnapMagic: Click to toggle disguise | Right-click for emergency restore';
    hudPill.innerHTML = `
      <span class="snapmagic-hud-dot"></span>
      <span class="snapmagic-hud-text">SnapMagic</span>
      <span class="snapmagic-hud-btn" id="snapmagic-hud-restore-btn" title="Emergency Restore">↺</span>
    `;

    // Click on HUD acts as a manual fail-safe recovery toggle
    hudPill.addEventListener('click', (e) => {
      e.stopPropagation();
      const curr = stateManager.getState();
      if (curr === window.VisibilityState.VISIBLE) {
        stateManager.disappear('hud_click', settings.selectedDisappearEffect);
      } else if (curr === window.VisibilityState.HIDDEN) {
        stateManager.reappear('hud_click', settings.selectedReappearEffect);
      }
    });

    // Emergency restore on button click or right click
    const restoreBtn = hudPill.querySelector('#snapmagic-hud-restore-btn');
    if (restoreBtn) {
      restoreBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        stateManager.emergencyRestore('hud_restore_click');
      });
    }

    hudPill.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      e.stopPropagation();
      stateManager.emergencyRestore('hud_context_menu');
    });

    container.style.position = container.style.position || 'relative';
    container.appendChild(hudPill);
    updateHud();
  }

  function updateHud() {
    if (!hudPill) return;
    const dot = hudPill.querySelector('.snapmagic-hud-dot');
    const label = hudPill.querySelector('.snapmagic-hud-text');
    if (!dot || !label) return;

    const curr = stateManager.getState();

    if (!settings.enabled || !settings.gestureEnabled) {
      dot.className = 'snapmagic-hud-dot disabled';
      label.textContent = 'Paused';
    } else if (curr === window.VisibilityState.HIDDEN) {
      dot.className = 'snapmagic-hud-dot snapped';
      label.textContent = 'Disguised';
    } else if (stateManager.isAnimating()) {
      dot.className = 'snapmagic-hud-dot snapped';
      label.textContent = 'Casting...';
    } else if (curr === window.VisibilityState.ERROR) {
      dot.className = 'snapmagic-hud-dot error';
      label.textContent = 'Error (Click to Reset)';
    } else {
      dot.className = 'snapmagic-hud-dot';
      label.textContent = 'Ready (✌️)';
    }
  }

  function flashHudVGesture() {
    if (!hudPill) return;
    const dot = hudPill.querySelector('.snapmagic-hud-dot');
    const label = hudPill.querySelector('.snapmagic-hud-text');
    if (dot && label) {
      dot.className = 'snapmagic-hud-dot snapped';
      label.textContent = '✌️ V-SIGN!';
      setTimeout(() => updateHud(), 900);
    }
  }

  // --- Chrome Runtime Message Listener (Popup, Shortcuts, Test Lab) ---
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    switch (request.action) {
      case 'GET_STATUS': {
        const outStatus = adapter.getOutgoingStatus();
        sendResponse({
          platform: adapter.getPlatformName(),
          hasVideo: !!localVideo,
          visibilityState: stateManager.getState(),
          outgoingTransformed: outStatus.transformed,
          outgoingLabel: outStatus.label,
          detectorRunning: detector ? detector.isRunning : false,
          detectorMetrics: detector ? detector.metrics : null,
          settings
        });
        break;
      }

      case 'TRIGGER_DISAPPEAR': {
        const eff = request.effectId || settings.selectedDisappearEffect;
        const ok = stateManager.disappear(request.source || 'popup', eff);
        sendResponse({ success: ok, visibilityState: stateManager.getState() });
        break;
      }

      case 'TRIGGER_REAPPEAR': {
        const eff = request.effectId || settings.selectedReappearEffect;
        const ok = stateManager.reappear(request.source || 'popup', eff);
        sendResponse({ success: ok, visibilityState: stateManager.getState() });
        break;
      }

      case 'EMERGENCY_RESTORE': {
        stateManager.emergencyRestore(request.source || 'popup_restore');
        sendResponse({ success: true, visibilityState: stateManager.getState() });
        break;
      }

      case 'SET_GESTURE_STATE': {
        settings.gestureEnabled = request.gestureEnabled;
        applySettings();
        sendResponse({ success: true });
        break;
      }

      case 'TRIGGER_MANUAL_GESTURE': {
        if (detector) {
          detector.triggerManual(request.source || 'manual_test');
          sendResponse({ success: true });
        } else {
          sendResponse({ success: false, reason: 'detector_not_initialized' });
        }
        break;
      }

      case 'TEST_PREVIEW_EFFECT': {
        if (localVideo) {
          const eff = request.effectId || settings.selectedDisappearEffect;
          if (request.mode === 'reappear') {
            particles.startReappear(localVideo, null, eff);
            audio.playReappear(eff);
          } else {
            particles.startDisappear(localVideo, null, eff);
            audio.playDisappear(eff);
          }
        }
        sendResponse({ success: true });
        break;
      }
    }
    return true;
  });
})();
