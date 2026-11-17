/**
 * SnapMagic - Main Content Script Coordinator
 * Integrates gesture detection, canvas particle engine, procedural audio,
 * platform adapters, and extension communication.
 */

(function () {
  console.log('[SnapMagic] Initializing on:', window.location.href);

  // Core state
  let settings = {
    enabled: true,
    gestureEnabled: true,
    sensitivity: 70,
    cooldown: 1400,
    particleIntensity: 80,
    particleTheme: 'violet',
    soundEnabled: true,
    soundVolume: 75
  };

  let visibilityState = 'visible'; // 'visible' | 'hidden' | 'animating'
  let localVideo = null;
  let localContainer = null;
  let hudPill = null;

  // Instantiate sub-engines
  const audio = new window.MagicAudioSynthesizer();
  const particles = new window.MagicParticleEngine();
  const adapter = new window.MeetingPlatformAdapter();
  let detector = null;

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

    if (detector) {
      detector.setSensitivity(settings.sensitivity);
      detector.setCooldown(settings.cooldown);
      if (settings.holdDuration && detector.setHoldDuration) {
        detector.setHoldDuration(settings.holdDuration);
      }
      if (!settings.enabled || !settings.gestureEnabled) {
        detector.stop();
      } else if (localVideo && !detector.isRunning) {
        detector.start();
      }
    }

    updateHud();
  }

  function initializeDetector() {
    detector = new window.VGestureDetector({
      sensitivity: settings.sensitivity,
      holdDuration: settings.holdDuration || 350,
      cooldown: settings.cooldown,
      onGestureTrigger: handleVGestureDetected,
      onHandStatus: handleHandStatus,
      onError: (err) => console.warn('[SnapMagic V-Detector] Warning:', err)
    });

    if (settings.enabled && settings.gestureEnabled && localVideo) {
      detector.attachVideo(localVideo);
    }
  }

  // --- V-Sign Gesture Event Handlers ---
  function handleVGestureDetected(data) {
    if (!settings.enabled || !settings.gestureEnabled) return;
    if (visibilityState === 'animating') return;

    flashHudVGesture();

    if (visibilityState === 'visible') {
      triggerDisappearance('v_gesture');
    } else if (visibilityState === 'hidden') {
      triggerReappearance('v_gesture');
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
        label.textContent = '✌️ Holding...';
      } else if (status.state === 'TRIGGERED') {
        label.textContent = '✌️ V-Sign!';
      } else {
        label.textContent = 'Hand Seen';
      }
    } else {
      dot.className = 'snapmagic-hud-dot';
      label.textContent = visibilityState === 'hidden' ? 'Disguised' : 'Ready (✌️)';
    }
  }

  // --- Disappearance & Reappearance Workflows ---
  function triggerDisappearance(source = 'manual') {
    if (!localVideo) {
      console.warn('[SnapMagic] Cannot disappear: No local video element detected.');
      return;
    }
    if (visibilityState !== 'visible') return;

    console.log(`[SnapMagic] ✨ Triggering magical disappearance (Source: ${source})`);
    visibilityState = 'animating';
    updateHud();

    // 1. Play procedural audio for selected effect
    const disappearId = particles.registry ? particles.registry.selectedDisappearId : 'magic-sparkle';
    audio.playDisappear(disappearId);

    // 2. Start particle explosion
    particles.startDisappear(localVideo, () => {
      // 3. Mask video locally
      adapter.hideLocalVideo(localVideo, localContainer);
      visibilityState = 'hidden';
      updateHud();
      notifyStateChanged();
    });
  }

  function triggerReappearance(source = 'manual') {
    if (!localVideo) {
      console.warn('[SnapMagic] Cannot reappear: No local video element detected.');
      return;
    }
    if (visibilityState !== 'hidden') return;

    console.log(`[SnapMagic] 🌟 Triggering magical reappearance (Source: ${source})`);
    visibilityState = 'animating';
    updateHud();

    // 1. Play procedural audio for selected effect
    const reappearId = particles.registry ? particles.registry.selectedReappearId : 'magic-sparkle';
    audio.playReappear(reappearId);

    // 2. Start reverse particle vortex
    particles.startReappear(localVideo, () => {
      // 3. Unmask video
      adapter.restoreLocalVideo(localVideo, localContainer);
      visibilityState = 'visible';
      updateHud();
      notifyStateChanged();
    });
  }

  function notifyStateChanged() {
    chrome.runtime.sendMessage({
      action: 'STATE_CHANGED',
      enabled: settings.enabled,
      visibilityState,
      platform: adapter.getPlatformName()
    }).catch(() => {});
  }

  // --- Video Discovery & HUD Attachment ---
  adapter.startWatching(
    (video, container) => {
      localVideo = video;
      localContainer = container;
      console.log('[SnapMagic] Attached to video stream.');

      if (detector && settings.enabled && settings.gestureEnabled) {
        detector.attachVideo(localVideo);
      }

      attachHud(container);
    },
    () => {
      localVideo = null;
      localContainer = null;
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
    hudPill.title = 'SnapMagic: Click to toggle disguise manually';
    hudPill.innerHTML = `
      <span class="snapmagic-hud-dot"></span>
      <span class="snapmagic-hud-text">SnapMagic</span>
    `;

    // Click on HUD acts as a manual fail-safe recovery toggle
    hudPill.addEventListener('click', (e) => {
      e.stopPropagation();
      if (visibilityState === 'visible') {
        triggerDisappearance('hud_click');
      } else if (visibilityState === 'hidden') {
        triggerReappearance('hud_click');
      }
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

    if (!settings.enabled || !settings.gestureEnabled) {
      dot.className = 'snapmagic-hud-dot disabled';
      label.textContent = 'Paused';
    } else if (visibilityState === 'hidden') {
      dot.className = 'snapmagic-hud-dot snapped';
      label.textContent = 'Disguised';
    } else if (visibilityState === 'animating') {
      dot.className = 'snapmagic-hud-dot snapped';
      label.textContent = 'Casting...';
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

  // --- Chrome Runtime Message Listener (Popup & Shortcuts) ---
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    switch (request.action) {
      case 'GET_STATUS':
        sendResponse({
          platform: adapter.getPlatformName(),
          hasVideo: !!localVideo,
          visibilityState,
          detectorRunning: detector ? detector.isRunning : false,
          settings
        });
        break;

      case 'TRIGGER_DISAPPEAR':
        triggerDisappearance(request.source || 'popup');
        sendResponse({ success: true, visibilityState: 'hidden' });
        break;

      case 'TRIGGER_REAPPEAR':
        triggerReappearance(request.source || 'popup');
        sendResponse({ success: true, visibilityState: 'visible' });
        break;

      case 'SET_GESTURE_STATE':
        settings.gestureEnabled = request.gestureEnabled;
        applySettings();
        sendResponse({ success: true });
        break;

      case 'TEST_PREVIEW_EFFECT':
        if (localVideo) {
          if (request.effect === 'disappear') {
            particles.startDisappear(localVideo);
            audio.playDisappear();
          } else {
            particles.startReappear(localVideo);
            audio.playReappear();
          }
        }
        sendResponse({ success: true });
        break;
    }
    return true;
  });
})();
