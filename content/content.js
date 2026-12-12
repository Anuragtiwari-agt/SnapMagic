/**
 * SnapMagic - Main Content Script Coordinator
 * Button-controlled disappearance & reappearance coordinator.
 * Integrates canvas particle engine, procedural audio, platform adapters,
 * VisibilityStateManager, in-meeting floating buttons, and extension messaging.
 */

(function () {
  console.log('[SnapMagic] Initializing button-controlled coordinator on:', window.location.href);

  let settings = {
    enabled: true,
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
  });

  // Listen for settings changes from popup, admin page, or background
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

    // Never leave the video hidden if the extension is turned off
    if (!settings.enabled && stateManager.getState() !== window.VisibilityState.VISIBLE) {
      stateManager.emergencyRestore('extension_disabled');
    }

    updateHud();
  }

  function handleVisibilityStateChange() {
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

  // Mount global unobstructed floating control bar immediately
  attachHud();

  // --- Video Discovery & Disguise Sync ---
  adapter.startWatching(
    (video, container) => {
      localVideo = video;
      localContainer = container;
      stateManager.setElements(video, container);
      console.log('[SnapMagic] Attached to video stream.');
      attachHud();
      if (stateManager.getState() === window.VisibilityState.HIDDEN) {
        adapter.hideLocalVideo(video, container);
      }
    },
    () => {
      localVideo = null;
      localContainer = null;
      stateManager.setElements(null, null);
    }
  );

  function attachHud() {
    const mountTarget = document.body || document.documentElement;
    if (!mountTarget) return;
    if (hudPill && document.contains(hudPill)) return;
    if (hudPill) {
      hudPill.remove();
      hudPill = null;
    }

    hudPill = document.createElement('div');
    hudPill.className = 'snapmagic-hud-pill';
    hudPill.innerHTML = `
      <span class="snapmagic-hud-dot" title="SnapMagic Status"></span>
      <button type="button" class="snapmagic-hud-action-btn" id="snapmagic-hud-toggle-btn" title="Disappear / Reappear">
        ✨ Disappear
      </button>
      <button type="button" class="snapmagic-hud-restore-btn" id="snapmagic-hud-restore-btn" title="Emergency Restore Video">
        ↺
      </button>
    `;

    // Prevent Google Meet / Teams capture listeners from interfering with pill clicks
    ['mousedown', 'pointerdown'].forEach(evtName => {
      hudPill.addEventListener(evtName, (e) => e.stopPropagation());
    });

    const toggleBtn = hudPill.querySelector('#snapmagic-hud-toggle-btn');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!settings.enabled) return;
        stateManager.toggle(
          'hud_button',
          settings.selectedDisappearEffect,
          settings.selectedReappearEffect
        );
      });
    }

    const restoreBtn = hudPill.querySelector('#snapmagic-hud-restore-btn');
    if (restoreBtn) {
      restoreBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        stateManager.emergencyRestore('hud_restore_click');
      });
    }

    hudPill.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      e.stopPropagation();
      stateManager.emergencyRestore('hud_context_menu');
    });

    mountTarget.appendChild(hudPill);
    updateHud();
  }

  function updateHud() {
    if (!hudPill) return;
    const dot = hudPill.querySelector('.snapmagic-hud-dot');
    const toggleBtn = hudPill.querySelector('#snapmagic-hud-toggle-btn');
    if (!dot || !toggleBtn) return;

    const curr = stateManager.getState();

    if (!settings.enabled) {
      dot.className = 'snapmagic-hud-dot disabled';
      toggleBtn.textContent = 'Paused';
      toggleBtn.disabled = true;
      toggleBtn.classList.remove('is-hidden');
    } else if (stateManager.isAnimating()) {
      dot.className = 'snapmagic-hud-dot snapped';
      toggleBtn.textContent = curr === window.VisibilityState.DISAPPEARING ? '⏳ Vanishing...' : '⏳ Returning...';
      toggleBtn.disabled = true;
    } else if (curr === window.VisibilityState.HIDDEN) {
      dot.className = 'snapmagic-hud-dot snapped';
      toggleBtn.textContent = '🌟 Reappear';
      toggleBtn.disabled = false;
      toggleBtn.classList.add('is-hidden');
    } else if (curr === window.VisibilityState.ERROR) {
      dot.className = 'snapmagic-hud-dot error';
      toggleBtn.textContent = '⚠ Reset';
      toggleBtn.disabled = false;
      toggleBtn.classList.remove('is-hidden');
    } else {
      dot.className = 'snapmagic-hud-dot';
      toggleBtn.textContent = '✨ Disappear';
      toggleBtn.disabled = false;
      toggleBtn.classList.remove('is-hidden');
    }
  }

  // --- Chrome Runtime Message Listener (Popup, Shortcuts, Admin Page) ---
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
          settings
        });
        break;
      }

      case 'TRIGGER_DISAPPEAR': {
        if (!settings.enabled) {
          sendResponse({ success: false, reason: 'disabled', visibilityState: stateManager.getState() });
          break;
        }
        const eff = request.effectId || settings.selectedDisappearEffect;
        const ok = stateManager.disappear(request.source || 'button', eff);
        sendResponse({ success: ok, visibilityState: stateManager.getState() });
        break;
      }

      case 'TRIGGER_REAPPEAR': {
        const eff = request.effectId || settings.selectedReappearEffect;
        const ok = stateManager.reappear(request.source || 'button', eff);
        sendResponse({ success: ok, visibilityState: stateManager.getState() });
        break;
      }

      case 'TOGGLE_DISGUISE': {
        if (!settings.enabled && stateManager.getState() === window.VisibilityState.VISIBLE) {
          sendResponse({ success: false, reason: 'disabled', visibilityState: stateManager.getState() });
          break;
        }
        const ok = stateManager.toggle(
          request.source || 'button',
          request.effectId || settings.selectedDisappearEffect,
          request.effectId || settings.selectedReappearEffect
        );
        sendResponse({ success: ok, visibilityState: stateManager.getState() });
        break;
      }

      case 'EMERGENCY_RESTORE': {
        stateManager.emergencyRestore(request.source || 'popup_restore');
        sendResponse({ success: true, visibilityState: stateManager.getState() });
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
