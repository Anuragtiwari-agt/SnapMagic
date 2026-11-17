/**
 * SnapMagic - Popup Dashboard Controller
 * Synchronizes user settings, drives interactive canvas effect preview,
 * queries live tab status, and provides manual override buttons.
 */

document.addEventListener('DOMContentLoaded', async () => {
  // DOM Elements
  const masterToggle = document.getElementById('master-toggle');
  const platformVal = document.getElementById('platform-val');
  const feedVal = document.getElementById('feed-val');
  const gestureVal = document.getElementById('gesture-val');
  const visibilityVal = document.getElementById('visibility-val');
  const outgoingStreamVal = document.getElementById('outgoing-stream-val');

  const previewCanvas = document.getElementById('preview-canvas');
  const previewAvatar = document.getElementById('preview-avatar');
  const btnPreviewDisappear = document.getElementById('btn-preview-disappear');
  const btnPreviewReappear = document.getElementById('btn-preview-reappear');

  const sliderSensitivity = document.getElementById('slider-sensitivity');
  const valSensitivity = document.getElementById('val-sensitivity');
  const sliderHold = document.getElementById('slider-hold');
  const valHold = document.getElementById('val-hold');
  const sliderCooldown = document.getElementById('slider-cooldown');
  const valCooldown = document.getElementById('val-cooldown');
  const sliderIntensity = document.getElementById('slider-intensity');
  const valIntensity = document.getElementById('val-intensity');

  const themeBtns = document.querySelectorAll('.theme-btn');
  const toggleSound = document.getElementById('toggle-sound');
  const volumeRow = document.getElementById('volume-row');
  const sliderVolume = document.getElementById('slider-volume');
  const valVolume = document.getElementById('val-volume');

  const btnLiveDisappear = document.getElementById('btn-live-disappear');
  const btnLiveReappear = document.getElementById('btn-live-reappear');
  const btnEmergencyRestore = document.getElementById('btn-emergency-restore');
  const btnSimulateVgesture = document.getElementById('btn-simulate-vgesture');
  const btnOpenTestRoom = document.getElementById('btn-open-test-room');
  const btnOpenTestLab = document.getElementById('btn-open-test-lab');
  const btnOpenEffectsStudio = document.getElementById('btn-open-effects-studio');
  const btnOpenEffectsStudioFooter = document.getElementById('btn-open-effects-studio-footer');
  const activeDisappearTag = document.getElementById('active-disappear-tag');
  const activeReappearTag = document.getElementById('active-reappear-tag');

  function formatEffectName(id) {
    if (!id) return 'Magic Sparkle';
    return id.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  }

  // Preview Audio Synthesizer
  const audio = new window.MagicAudioSynthesizer();

  // Load and apply saved settings
  const settings = await chrome.storage.sync.get(null);
  
  if (activeDisappearTag) activeDisappearTag.textContent = formatEffectName(settings.selectedDisappearEffect);
  if (activeReappearTag) activeReappearTag.textContent = formatEffectName(settings.selectedReappearEffect);

  if (settings.enabled !== undefined) masterToggle.checked = settings.enabled;
  if (settings.sensitivity) {
    sliderSensitivity.value = settings.sensitivity;
    valSensitivity.textContent = `${settings.sensitivity}%`;
  }
  if (settings.holdDuration && sliderHold) {
    sliderHold.value = settings.holdDuration;
    valHold.textContent = `${settings.holdDuration}ms`;
  }
  if (settings.cooldown) {
    sliderCooldown.value = settings.cooldown;
    valCooldown.textContent = `${(settings.cooldown / 1000).toFixed(1)}s`;
  }
  if (settings.particleIntensity) {
    sliderIntensity.value = settings.particleIntensity;
    valIntensity.textContent = settings.particleIntensity;
  }
  if (settings.particleTheme) {
    themeBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.theme === settings.particleTheme);
    });
  }
  if (settings.soundEnabled !== undefined) {
    toggleSound.checked = settings.soundEnabled;
    volumeRow.style.display = settings.soundEnabled ? 'block' : 'none';
  }
  if (settings.soundVolume !== undefined) {
    sliderVolume.value = settings.soundVolume;
    valVolume.textContent = `${settings.soundVolume}%`;
  }

  audio.setSettings(toggleSound.checked, parseInt(sliderVolume.value, 10));

  // --- Active Tab Status Query ---
  let activeTabId = null;
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && tab.id) {
      activeTabId = tab.id;
      chrome.tabs.sendMessage(tab.id, { action: 'GET_STATUS' }, (response) => {
        if (chrome.runtime.lastError || !response) {
          // Tab is not a supported meeting page
          platformVal.textContent = 'None / Standby';
          feedVal.innerHTML = '<span class="status-dot standby"></span> Standby';
          gestureVal.innerHTML = '<span class="status-dot standby"></span> Inactive';
          visibilityVal.textContent = 'Standby';
          return;
        }

        platformVal.textContent = response.platform;
        
        if (response.hasVideo) {
          feedVal.innerHTML = '<span class="status-dot ready"></span> Connected';
        } else {
          feedVal.innerHTML = '<span class="status-dot standby"></span> Searching';
        }

        if (response.detectorRunning) {
          gestureVal.innerHTML = '<span class="status-dot active"></span> Tracking';
        } else {
          gestureVal.innerHTML = '<span class="status-dot ready"></span> Ready';
        }

        if (outgoingStreamVal) {
          if (response.outgoingTransformed) {
            outgoingStreamVal.textContent = 'Transformed (Canvas Stream)';
            outgoingStreamVal.style.color = 'var(--accent-cyan)';
          } else {
            outgoingStreamVal.textContent = response.outgoingLabel || 'Local Masking Only';
            outgoingStreamVal.style.color = 'var(--text-muted)';
          }
        }
      });
    }
  } catch (e) {
    console.warn('Could not query active tab:', e);
  }

  // --- Settings Change Listeners ---
  masterToggle.addEventListener('change', async () => {
    const enabled = masterToggle.checked;
    await chrome.storage.sync.set({ enabled });
    if (activeTabId) {
      chrome.tabs.sendMessage(activeTabId, { action: 'SET_GESTURE_STATE', gestureEnabled: enabled }).catch(() => {});
    }
    chrome.runtime.sendMessage({ action: 'STATE_CHANGED', enabled, visibilityState: 'visible' }).catch(() => {});
  });

  sliderSensitivity.addEventListener('input', () => {
    valSensitivity.textContent = `${sliderSensitivity.value}%`;
  });
  sliderSensitivity.addEventListener('change', async () => {
    await chrome.storage.sync.set({ sensitivity: parseInt(sliderSensitivity.value, 10) });
  });

  if (sliderHold) {
    sliderHold.addEventListener('input', () => {
      valHold.textContent = `${sliderHold.value}ms`;
    });
    sliderHold.addEventListener('change', async () => {
      await chrome.storage.sync.set({ holdDuration: parseInt(sliderHold.value, 10) });
    });
  }

  sliderCooldown.addEventListener('input', () => {
    valCooldown.textContent = `${(sliderCooldown.value / 1000).toFixed(1)}s`;
  });
  sliderCooldown.addEventListener('change', async () => {
    await chrome.storage.sync.set({ cooldown: parseInt(sliderCooldown.value, 10) });
  });

  sliderIntensity.addEventListener('input', () => {
    valIntensity.textContent = sliderIntensity.value;
  });
  sliderIntensity.addEventListener('change', async () => {
    await chrome.storage.sync.set({ particleIntensity: parseInt(sliderIntensity.value, 10) });
  });

  themeBtns.forEach(btn => {
    btn.addEventListener('click', async () => {
      themeBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const theme = btn.dataset.theme;
      await chrome.storage.sync.set({ particleTheme: theme });
    });
  });

  toggleSound.addEventListener('change', async () => {
    const soundEnabled = toggleSound.checked;
    volumeRow.style.display = soundEnabled ? 'block' : 'none';
    audio.setSettings(soundEnabled, parseInt(sliderVolume.value, 10));
    await chrome.storage.sync.set({ soundEnabled });
  });

  sliderVolume.addEventListener('input', () => {
    valVolume.textContent = `${sliderVolume.value}%`;
    audio.setSettings(toggleSound.checked, parseInt(sliderVolume.value, 10));
  });
  sliderVolume.addEventListener('change', async () => {
    await chrome.storage.sync.set({ soundVolume: parseInt(sliderVolume.value, 10) });
  });

  // --- Manual Override Live Actions ---
  btnLiveDisappear.addEventListener('click', () => {
    if (activeTabId) {
      chrome.tabs.sendMessage(activeTabId, { action: 'TRIGGER_DISAPPEAR', source: 'popup' })
        .then(() => {
          visibilityVal.textContent = 'Disguised';
          visibilityVal.style.color = 'var(--accent-purple)';
        })
        .catch(() => {});
    }
  });

  btnLiveReappear.addEventListener('click', () => {
    if (activeTabId) {
      chrome.tabs.sendMessage(activeTabId, { action: 'TRIGGER_REAPPEAR', source: 'popup' })
        .then(() => {
          visibilityVal.textContent = 'Visible';
          visibilityVal.style.color = 'var(--accent-cyan)';
        })
        .catch(() => {});
    }
  });

  if (btnEmergencyRestore) {
    btnEmergencyRestore.addEventListener('click', () => {
      if (activeTabId) {
        chrome.tabs.sendMessage(activeTabId, { action: 'EMERGENCY_RESTORE', source: 'popup' })
          .then(() => {
            visibilityVal.textContent = 'Visible';
            visibilityVal.style.color = 'var(--accent-cyan)';
          })
          .catch(() => {});
      }
    });
  }

  if (btnSimulateVgesture) {
    btnSimulateVgesture.addEventListener('click', () => {
      if (activeTabId) {
        chrome.tabs.sendMessage(activeTabId, { action: 'TRIGGER_MANUAL_GESTURE', source: 'popup_simulation' })
          .catch(() => {});
      }
    });
  }

  const openEffectsStudio = () => {
    const studioUrl = chrome.runtime.getURL('studio/studio.html');
    chrome.tabs.create({ url: studioUrl });
  };
  if (btnOpenEffectsStudio) btnOpenEffectsStudio.addEventListener('click', openEffectsStudio);
  if (btnOpenEffectsStudioFooter) btnOpenEffectsStudioFooter.addEventListener('click', openEffectsStudio);

  btnOpenTestRoom.addEventListener('click', () => {
    const testRoomUrl = chrome.runtime.getURL('test-room/test-room.html');
    chrome.tabs.create({ url: testRoomUrl });
  });

  if (btnOpenTestLab) {
    btnOpenTestLab.addEventListener('click', () => {
      const testLabUrl = chrome.runtime.getURL('test-lab/test-lab.html');
      chrome.tabs.create({ url: testLabUrl });
    });
  }

  // --- Live Interactive Canvas FX Preview ---
  const ctx = previewCanvas.getContext('2d');
  let previewParticles = [];
  let previewAnimId = null;

  function getActiveThemeColors() {
    const activeBtn = document.querySelector('.theme-btn.active');
    const themeKey = activeBtn ? activeBtn.dataset.theme : 'violet';
    const palettes = {
      violet: { p: 'rgba(168, 85, 247, ', s: 'rgba(99, 102, 241, ', c: 'rgba(255, 255, 255, ' },
      cyan: { p: 'rgba(6, 182, 212, ', s: 'rgba(59, 130, 246, ', c: 'rgba(255, 255, 255, ' },
      gold: { p: 'rgba(245, 158, 11, ', s: 'rgba(251, 191, 36, ', c: 'rgba(255, 255, 255, ' },
      emerald: { p: 'rgba(16, 185, 129, ', s: 'rgba(20, 184, 166, ', c: 'rgba(255, 255, 255, ' }
    };
    return palettes[themeKey] || palettes.violet;
  }

  btnPreviewDisappear.addEventListener('click', () => {
    audio.playDisappear();
    runPreviewDisappear();
  });

  btnPreviewReappear.addEventListener('click', () => {
    audio.playReappear();
    runPreviewReappear();
  });

  function runPreviewDisappear() {
    if (previewAnimId) cancelAnimationFrame(previewAnimId);
    previewAvatar.classList.add('hidden');

    const pal = getActiveThemeColors();
    const cx = previewCanvas.width / 2;
    const cy = previewCanvas.height / 2;
    previewParticles = [];

    for (let i = 0; i < 90; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.5 + Math.random() * 4.5;
      previewParticles.push({
        x: cx + (Math.random() - 0.5) * 40,
        y: cy + (Math.random() - 0.5) * 40,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.8,
        size: 1.5 + Math.random() * 3,
        alpha: 1.0,
        decay: 0.02 + Math.random() * 0.02,
        color: Math.random() > 0.4 ? pal.p : (Math.random() > 0.5 ? pal.s : pal.c)
      });
    }

    function render() {
      ctx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
      ctx.globalCompositeOperation = 'lighter';

      for (let i = previewParticles.length - 1; i >= 0; i--) {
        const p = previewParticles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= p.decay;
        p.vx *= 0.98;
        p.vy *= 0.98;

        if (p.alpha <= 0) {
          previewParticles.splice(i, 1);
          continue;
        }

        ctx.fillStyle = p.color + p.alpha + ')';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      if (previewParticles.length > 0) {
        previewAnimId = requestAnimationFrame(render);
      } else {
        ctx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
      }
    }

    previewAnimId = requestAnimationFrame(render);
  }

  function runPreviewReappear() {
    if (previewAnimId) cancelAnimationFrame(previewAnimId);
    const pal = getActiveThemeColors();
    const cx = previewCanvas.width / 2;
    const cy = previewCanvas.height / 2;
    previewParticles = [];

    for (let i = 0; i < 90; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 60 + Math.random() * 60;
      previewParticles.push({
        startX: cx + Math.cos(angle) * dist,
        startY: cy + Math.sin(angle) * dist,
        targetX: cx + (Math.random() - 0.5) * 36,
        targetY: cy + (Math.random() - 0.5) * 36,
        progress: 0,
        speed: 0.025 + Math.random() * 0.02,
        size: 1.5 + Math.random() * 3,
        color: Math.random() > 0.4 ? pal.p : (Math.random() > 0.5 ? pal.s : pal.c)
      });
    }

    function render() {
      ctx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
      ctx.globalCompositeOperation = 'lighter';

      let allArrived = true;
      for (const p of previewParticles) {
        p.progress += p.speed;
        if (p.progress < 1.0) allArrived = false;

        const t = Math.min(1.0, p.progress);
        const ease = 1 - Math.pow(1 - t, 3);
        const x = p.startX + (p.targetX - p.startX) * ease;
        const y = p.startY + (p.targetY - p.startY) * ease;
        const alpha = Math.min(1.0, ease * 2.5);

        ctx.fillStyle = p.color + alpha + ')';
        ctx.beginPath();
        ctx.arc(x, y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!allArrived) {
        previewAnimId = requestAnimationFrame(render);
      } else {
        ctx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
        previewAvatar.classList.remove('hidden');
      }
    }

    previewAnimId = requestAnimationFrame(render);
  }
});
