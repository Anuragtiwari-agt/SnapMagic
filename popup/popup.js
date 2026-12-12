/**
 * SnapMagic - Popup Dashboard Controller
 * Synchronizes user settings, drives interactive canvas effect preview,
 * queries live tab status, provides button controls, and opens the unified Admin page.
 */

document.addEventListener('DOMContentLoaded', async () => {
  const masterToggle = document.getElementById('master-toggle');
  const platformVal = document.getElementById('platform-val');
  const feedVal = document.getElementById('feed-val');
  const controlVal = document.getElementById('control-val');
  const visibilityVal = document.getElementById('visibility-val');
  const outgoingStreamVal = document.getElementById('outgoing-stream-val');

  const previewCanvas = document.getElementById('preview-canvas');
  const previewAvatar = document.getElementById('preview-avatar');
  const btnPreviewDisappear = document.getElementById('btn-preview-disappear');
  const btnPreviewReappear = document.getElementById('btn-preview-reappear');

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
  const btnOpenAdmin = document.getElementById('btn-open-admin');
  const activeDisappearTag = document.getElementById('active-disappear-tag');
  const activeReappearTag = document.getElementById('active-reappear-tag');

  function formatEffectName(id) {
    if (!id) return 'Magic Sparkle';
    return id.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  }

  const audio = new window.MagicAudioSynthesizer();
  const settings = await chrome.storage.sync.get(null);

  if (activeDisappearTag) activeDisappearTag.textContent = formatEffectName(settings.selectedDisappearEffect);
  if (activeReappearTag) activeReappearTag.textContent = formatEffectName(settings.selectedReappearEffect);

  if (settings.enabled !== undefined) masterToggle.checked = settings.enabled;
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
          const isMeetOrTeams = tab.url && (tab.url.includes('meet.google.com') || tab.url.includes('teams.microsoft.com') || tab.url.includes('teams.live.com'));
          platformVal.textContent = isMeetOrTeams ? 'Reload Tab Required' : 'None / Standby';
          feedVal.innerHTML = `<span class="status-dot standby"></span> ${isMeetOrTeams ? 'Refresh Page' : 'Standby'}`;
          controlVal.innerHTML = '<span class="status-dot standby"></span> Inactive';
          visibilityVal.textContent = isMeetOrTeams ? 'Refresh Tab' : 'Standby';
          if (outgoingStreamVal && isMeetOrTeams) {
            outgoingStreamVal.textContent = 'Reload Google Meet / Teams tab once after install';
            outgoingStreamVal.style.color = '#fbbf24';
          }
          return;
        }

        platformVal.textContent = response.platform;
        feedVal.innerHTML = response.hasVideo
          ? '<span class="status-dot ready"></span> Connected'
          : '<span class="status-dot standby"></span> Searching';

        controlVal.innerHTML = settings.enabled !== false
          ? '<span class="status-dot active"></span> Button Active'
          : '<span class="status-dot standby"></span> Paused';

        if (response.visibilityState === 'HIDDEN') {
          visibilityVal.textContent = 'Disguised';
          visibilityVal.style.color = 'var(--accent-purple)';
        } else {
          visibilityVal.textContent = 'Visible';
          visibilityVal.style.color = 'var(--accent-cyan)';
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
    controlVal.innerHTML = enabled
      ? '<span class="status-dot active"></span> Button Active'
      : '<span class="status-dot standby"></span> Paused';
    chrome.runtime.sendMessage({ action: 'STATE_CHANGED', enabled, visibilityState: 'visible' }).catch(() => {});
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
      await chrome.storage.sync.set({ particleTheme: btn.dataset.theme });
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

  // --- Live Meeting Control Buttons ---
  btnLiveDisappear.addEventListener('click', () => {
    if (!activeTabId) return;
    chrome.tabs.sendMessage(activeTabId, { action: 'TRIGGER_DISAPPEAR', source: 'popup_button' })
      .then((res) => {
        if (res && res.success) {
          visibilityVal.textContent = 'Disguised';
          visibilityVal.style.color = 'var(--accent-purple)';
        } else if (res && res.reason === 'disabled') {
          visibilityVal.textContent = 'Paused (Turn ON)';
          visibilityVal.style.color = '#fbbf24';
        }
      })
      .catch(() => {
        visibilityVal.textContent = 'Open/Reload Meet Tab';
        visibilityVal.style.color = '#fbbf24';
      });
  });

  btnLiveReappear.addEventListener('click', () => {
    if (!activeTabId) return;
    chrome.tabs.sendMessage(activeTabId, { action: 'TRIGGER_REAPPEAR', source: 'popup_button' })
      .then((res) => {
        if (res && res.success) {
          visibilityVal.textContent = 'Visible';
          visibilityVal.style.color = 'var(--accent-cyan)';
        }
      })
      .catch(() => {
        visibilityVal.textContent = 'Open/Reload Meet Tab';
        visibilityVal.style.color = '#fbbf24';
      });
  });

  btnEmergencyRestore.addEventListener('click', () => {
    if (!activeTabId) return;
    chrome.tabs.sendMessage(activeTabId, { action: 'EMERGENCY_RESTORE', source: 'popup_restore' })
      .then(() => {
        visibilityVal.textContent = 'Visible';
        visibilityVal.style.color = 'var(--accent-cyan)';
      })
      .catch(() => {});
  });

  // --- Single Admin Page Launcher ---
  btnOpenAdmin.addEventListener('click', () => {
    const adminUrl = chrome.runtime.getURL('admin/admin.html');
    chrome.tabs.create({ url: adminUrl });
  });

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
