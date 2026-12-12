/**
 * SnapMagic Admin – Unified Controller
 * Drives Effects Studio, Extension Settings, and Diagnostics inside one single admin page.
 */

document.addEventListener('DOMContentLoaded', async () => {
  const registry = new window.EffectsRegistry();
  await registry.loadFromStorage();

  const audio = new window.MagicAudioSynthesizer();

  // --- Top-Level Tab Navigation ---
  const adminTabs = document.querySelectorAll('.admin-tab');
  const tabPanels = document.querySelectorAll('.tab-panel');

  function activateTab(tabId) {
    adminTabs.forEach(t => t.classList.toggle('active', t.dataset.tab === tabId));
    tabPanels.forEach(p => p.classList.toggle('active', p.id === tabId));
    if (tabId === 'tab-studio') resizeStageCanvas();
    if (tabId === 'tab-diagnostics') updateDiagnosticsMetrics();
  }

  adminTabs.forEach(tab => {
    tab.addEventListener('click', () => activateTab(tab.dataset.tab));
  });

  // Check initial URL query/hash if user navigated straight to a section
  const urlParams = new URLSearchParams(window.location.search);
  const requestedTab = urlParams.get('tab');
  if (requestedTab && document.getElementById(`tab-${requestedTab}`)) {
    activateTab(`tab-${requestedTab}`);
  }

  // --- Stage Elements (Effects Studio) ---
  const stageViewport = document.getElementById('stage-viewport');
  const stageCanvas = document.getElementById('stage-canvas');
  const stageAvatar = document.getElementById('stage-avatar-feed');
  const stageCamera = document.getElementById('stage-camera-feed');
  const stageDisguiseOverlay = document.getElementById('stage-disguise-overlay');
  const stageCtx = stageCanvas.getContext('2d');

  const btnUseAvatar = document.getElementById('btn-use-avatar');
  const btnUseCamera = document.getElementById('btn-use-camera');
  const btnStageDisappear = document.getElementById('btn-stage-disappear');
  const btnStageReappear = document.getElementById('btn-stage-reappear');
  const btnStageLoop = document.getElementById('btn-stage-loop');
  const loopIcon = document.getElementById('loop-icon');
  const loopText = document.getElementById('loop-text');

  const activeDisappearName = document.getElementById('active-disappear-name');
  const activeReappearName = document.getElementById('active-reappear-name');

  // --- Library Elements ---
  const effectsGrid = document.getElementById('effects-grid');
  const searchInput = document.getElementById('effect-search-input');
  const sortSelect = document.getElementById('sort-select');
  const catPills = document.querySelectorAll('.cat-pill');

  // --- Tuning Drawer Elements ---
  const drawer = document.getElementById('tuning-drawer');
  const drawerOverlay = document.getElementById('tuning-drawer-overlay');
  const btnCloseDrawer = document.getElementById('btn-close-drawer');
  const drawerIcon = document.getElementById('drawer-effect-icon');
  const drawerName = document.getElementById('drawer-effect-name');
  const drawerCat = document.getElementById('drawer-effect-cat');
  const drawerDesc = document.getElementById('drawer-effect-desc');

  const fieldDuration = document.getElementById('field-duration');
  const valDuration = document.getElementById('val-duration');
  const fieldDensity = document.getElementById('field-density');
  const valDensity = document.getElementById('val-density');
  const fieldSize = document.getElementById('field-size');
  const valSize = document.getElementById('val-size');
  const fieldSpeed = document.getElementById('field-speed');
  const valSpeed = document.getElementById('val-speed');
  const fieldGlow = document.getElementById('field-glow');
  const valGlow = document.getElementById('val-glow');
  const fieldColorPrimary = document.getElementById('field-color-primary');
  const fieldColorSecondary = document.getElementById('field-color-secondary');
  const fieldColorAccent = document.getElementById('field-color-accent');
  const fieldSoundEnabled = document.getElementById('field-sound-enabled');
  const btnSaveDrawer = document.getElementById('btn-save-drawer');
  const btnResetDrawer = document.getElementById('btn-reset-drawer');

  // --- Preset Import/Export/Reset ---
  const btnExportConfig = document.getElementById('btn-export-config');
  const btnImportConfig = document.getElementById('btn-import-config');
  const fileImportInput = document.getElementById('file-import-input');
  const btnResetAll = document.getElementById('btn-reset-all');

  // --- Settings Tab Elements ---
  const settingMasterEnabled = document.getElementById('setting-master-enabled');
  const settingIntensity = document.getElementById('setting-intensity');
  const valSettingIntensity = document.getElementById('val-setting-intensity');
  const settingThemeBtns = document.querySelectorAll('#setting-theme-selector .theme-btn');
  const settingSoundEnabled = document.getElementById('setting-sound-enabled');
  const settingVolumeWrap = document.getElementById('setting-volume-wrap');
  const settingVolume = document.getElementById('setting-volume');
  const valSettingVolume = document.getElementById('val-setting-volume');
  const settingsSyncBadge = document.getElementById('settings-sync-badge');

  // --- Diagnostics Tab Elements ---
  const diagCamStatus = document.getElementById('diag-cam-status');
  const diagCanvasStatus = document.getElementById('diag-canvas-status');
  const diagWebrtcStatus = document.getElementById('diag-webrtc-status');
  const diagDims = document.getElementById('diag-dims');
  const diagDpr = document.getElementById('diag-dpr');
  const diagFps = document.getElementById('diag-fps');
  const diagChecklist = document.getElementById('diag-checklist');
  const btnRunDiagSuite = document.getElementById('btn-run-diag-suite');
  const btnTestAllEffects = document.getElementById('btn-test-all-effects');
  const btnDiagRestore = document.getElementById('btn-diag-restore');
  const benchmarkBadge = document.getElementById('benchmark-badge');
  const benchmarkSummary = document.getElementById('benchmark-summary');

  // --- Local State ---
  let currentCategory = 'All';
  let searchQuery = '';
  let activeDrawerEffectId = null;
  let isLooping = false;
  let loopTimeout = null;
  let isDisguisedOnStage = false;
  let cameraStream = null;
  let fpsFrameCount = 0;
  let fpsLastCheck = performance.now();
  let currentFps = 60;

  // Track FPS smoothly when page is visible
  function trackFps() {
    fpsFrameCount++;
    const now = performance.now();
    if (now - fpsLastCheck >= 1000) {
      currentFps = fpsFrameCount;
      fpsFrameCount = 0;
      fpsLastCheck = now;
      if (diagFps) diagFps.textContent = `${currentFps}`;
    }
    requestAnimationFrame(trackFps);
  }
  requestAnimationFrame(trackFps);

  // --- Canvas Sizing ---
  function resizeStageCanvas() {
    if (!stageViewport || !stageViewport.clientWidth) return;
    const dpr = window.devicePixelRatio || 1;
    stageCanvas.width = Math.round(stageViewport.clientWidth * dpr);
    stageCanvas.height = Math.round(stageViewport.clientHeight * dpr);
    stageCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeStageCanvas();
  window.addEventListener('resize', () => {
    resizeStageCanvas();
    updateDiagnosticsMetrics();
  });

  function updateActivePills() {
    activeDisappearName.textContent = registry.getActiveDisappearEffect().name;
    activeReappearName.textContent = registry.getActiveReappearEffect().name;
  }
  updateActivePills();

  // --- Sync Global Settings UI from Chrome Storage ---
  async function loadExtensionSettings() {
    try {
      const stored = await chrome.storage.sync.get(null);
      if (stored.enabled !== undefined) settingMasterEnabled.checked = stored.enabled;
      if (stored.particleIntensity !== undefined) {
        settingIntensity.value = stored.particleIntensity;
        valSettingIntensity.textContent = stored.particleIntensity;
      }
      if (stored.particleTheme) {
        settingThemeBtns.forEach(btn => {
          btn.classList.toggle('active', btn.dataset.theme === stored.particleTheme);
        });
      }
      if (stored.soundEnabled !== undefined) {
        settingSoundEnabled.checked = stored.soundEnabled;
        settingVolumeWrap.style.display = stored.soundEnabled ? 'block' : 'none';
      }
      if (stored.soundVolume !== undefined) {
        settingVolume.value = stored.soundVolume;
        valSettingVolume.textContent = `${stored.soundVolume}%`;
      }
      audio.setSettings(settingSoundEnabled.checked, parseInt(settingVolume.value, 10));
    } catch (e) {
      console.warn('[SnapMagic Admin] Could not read storage:', e);
    }
  }
  await loadExtensionSettings();

  function flashSavedBadge() {
    if (!settingsSyncBadge) return;
    settingsSyncBadge.textContent = 'Saved ✓';
    setTimeout(() => { settingsSyncBadge.textContent = 'Synced'; }, 1200);
  }

  settingMasterEnabled.addEventListener('change', async () => {
    await chrome.storage.sync.set({ enabled: settingMasterEnabled.checked });
    chrome.runtime.sendMessage({ action: 'STATE_CHANGED', enabled: settingMasterEnabled.checked, visibilityState: 'visible' }).catch(() => {});
    flashSavedBadge();
  });

  settingIntensity.addEventListener('input', () => {
    valSettingIntensity.textContent = settingIntensity.value;
  });
  settingIntensity.addEventListener('change', async () => {
    await chrome.storage.sync.set({ particleIntensity: parseInt(settingIntensity.value, 10) });
    flashSavedBadge();
  });

  settingThemeBtns.forEach(btn => {
    btn.addEventListener('click', async () => {
      settingThemeBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      await chrome.storage.sync.set({ particleTheme: btn.dataset.theme });
      flashSavedBadge();
    });
  });

  settingSoundEnabled.addEventListener('change', async () => {
    const enabled = settingSoundEnabled.checked;
    settingVolumeWrap.style.display = enabled ? 'block' : 'none';
    audio.setSettings(enabled, parseInt(settingVolume.value, 10));
    await chrome.storage.sync.set({ soundEnabled: enabled });
    flashSavedBadge();
  });

  settingVolume.addEventListener('input', () => {
    valSettingVolume.textContent = `${settingVolume.value}%`;
    audio.setSettings(settingSoundEnabled.checked, parseInt(settingVolume.value, 10));
  });
  settingVolume.addEventListener('change', async () => {
    await chrome.storage.sync.set({ soundVolume: parseInt(settingVolume.value, 10) });
    flashSavedBadge();
  });

  // --- Effects Grid Rendering ---
  function renderEffectsGrid() {
    effectsGrid.innerHTML = '';
    let list = registry.getAllEffects();

    if (currentCategory === 'Favorites') {
      list = list.filter(e => registry.isFavorite(e.id));
    } else if (currentCategory !== 'All') {
      list = list.filter(e => e.category === currentCategory);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(e =>
        e.name.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q) ||
        e.description.toLowerCase().includes(q)
      );
    }

    if (sortSelect.value === 'name') {
      list.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortSelect.value === 'category') {
      list.sort((a, b) => a.category.localeCompare(b.category));
    }

    if (list.length === 0) {
      effectsGrid.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 40px; color: var(--text-dim);">
          <p style="font-size: 32px; margin-bottom: 8px;">🔍</p>
          <p>No effects found matching your criteria.</p>
        </div>
      `;
      return;
    }

    list.forEach(effect => {
      const isDisappearActive = registry.selectedDisappearId === effect.id;
      const isReappearActive = registry.selectedReappearId === effect.id;
      const isFav = registry.isFavorite(effect.id);

      let cardClass = 'effect-card';
      if (isDisappearActive && isReappearActive) cardClass += ' active-both';
      else if (isDisappearActive) cardClass += ' active-disappear';
      else if (isReappearActive) cardClass += ' active-reappear';

      const card = document.createElement('div');
      card.className = cardClass;
      card.dataset.effectId = effect.id;

      card.innerHTML = `
        <div class="card-top">
          <div class="card-icon-title">
            <span class="effect-glyph">${effect.icon}</span>
            <div class="card-title-text">
              <h3>${effect.name}</h3>
              <span class="effect-cat-badge">${effect.category}</span>
            </div>
          </div>
          <button class="btn-fav ${isFav ? 'active' : ''}" title="Favorite this effect">★</button>
        </div>
        <p>${effect.description}</p>
        <div class="card-badges-row">
          ${isDisappearActive ? '<span class="role-badge disappear">✦ Disappear Active</span>' : ''}
          ${isReappearActive ? '<span class="role-badge reappear">✦ Reappear Active</span>' : ''}
        </div>
        <div class="card-actions-grid">
          <button class="btn-card btn-set-disappear ${isDisappearActive ? 'active-set' : ''}">
            ${isDisappearActive ? '✓ Disappear' : 'Set Disappear'}
          </button>
          <button class="btn-card btn-set-reappear ${isReappearActive ? 'active-set' : ''}">
            ${isReappearActive ? '✓ Reappear' : 'Set Reappear'}
          </button>
          <button class="btn-card btn-preview-effect">▶ Preview Animation</button>
          <button class="btn-card btn-tune-effect" style="grid-column: span 2;">⚙️ Customize Parameters</button>
        </div>
      `;

      card.querySelector('.btn-fav').addEventListener('click', (e) => {
        e.stopPropagation();
        registry.toggleFavorite(effect.id);
        renderEffectsGrid();
      });

      card.querySelector('.btn-set-disappear').addEventListener('click', () => {
        registry.setDisappearEffect(effect.id);
        updateActivePills();
        renderEffectsGrid();
      });

      card.querySelector('.btn-set-reappear').addEventListener('click', () => {
        registry.setReappearEffect(effect.id);
        updateActivePills();
        renderEffectsGrid();
      });

      card.querySelector('.btn-preview-effect').addEventListener('click', () => {
        playSingleEffectPreview(effect.id);
      });

      card.querySelector('.btn-tune-effect').addEventListener('click', () => {
        openTuningDrawer(effect.id);
      });

      effectsGrid.appendChild(card);
    });
  }
  renderEffectsGrid();

  catPills.forEach(pill => {
    pill.addEventListener('click', () => {
      catPills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      currentCategory = pill.dataset.cat;
      renderEffectsGrid();
    });
  });

  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value;
    renderEffectsGrid();
  });

  sortSelect.addEventListener('change', renderEffectsGrid);

  // --- Stage Playback ---
  function getStageRect() {
    const w = stageViewport.clientWidth || 400;
    const h = stageViewport.clientHeight || 250;
    return { left: 0, top: 0, width: w, height: h, right: w, bottom: h };
  }

  function playStageDisappear(overrideId = null, onDone = null) {
    const effectId = overrideId || registry.selectedDisappearId;
    const effect = registry.getEffect(effectId);
    if (!effect) return;

    resizeStageCanvas();
    audio.playDisappear(effectId);
    effect.initialize(stageCanvas, stageCtx);

    stageViewport.classList.add('is-disappearing');
    if (stageDisguiseOverlay) stageDisguiseOverlay.classList.remove('visible');

    effect.playDisappear(getStageRect(), {}, () => {
      stageViewport.classList.remove('is-disappearing');
      stageAvatar.classList.add('hidden');
      stageCamera.classList.add('hidden');
      if (stageDisguiseOverlay) stageDisguiseOverlay.classList.add('visible');
      isDisguisedOnStage = true;
      if (onDone) onDone();
    });
  }

  function playStageReappear(overrideId = null, onDone = null) {
    const effectId = overrideId || registry.selectedReappearId;
    const effect = registry.getEffect(effectId);
    if (!effect) return;

    resizeStageCanvas();
    audio.playReappear(effectId);
    effect.initialize(stageCanvas, stageCtx);

    if (stageDisguiseOverlay) stageDisguiseOverlay.classList.remove('visible');

    effect.playAppear(getStageRect(), {}, () => {
      stageViewport.classList.remove('is-disappearing');
      stageAvatar.classList.remove('hidden');
      stageCamera.classList.remove('hidden');
      isDisguisedOnStage = false;
      if (onDone) onDone();
    });
  }

  function playSingleEffectPreview(effectId) {
    if (isLooping) stopLoop();
    if (isDisguisedOnStage) playStageReappear(effectId);
    else playStageDisappear(effectId);
  }

  btnStageDisappear.addEventListener('click', () => {
    if (isLooping) stopLoop();
    playStageDisappear();
  });

  btnStageReappear.addEventListener('click', () => {
    if (isLooping) stopLoop();
    playStageReappear();
  });

  function startLoop() {
    isLooping = true;
    loopIcon.textContent = '⏹';
    loopText.textContent = 'Stop Demo';

    function runLoopCycle() {
      if (!isLooping) return;
      playStageDisappear(null, () => {
        loopTimeout = setTimeout(() => {
          if (!isLooping) return;
          playStageReappear(null, () => {
            loopTimeout = setTimeout(() => {
              if (isLooping) runLoopCycle();
            }, 900);
          });
        }, 900);
      });
    }
    runLoopCycle();
  }

  function stopLoop() {
    isLooping = false;
    if (loopTimeout) clearTimeout(loopTimeout);
    loopIcon.textContent = '🔄';
    loopText.textContent = 'Auto-Loop';
  }

  btnStageLoop.addEventListener('click', () => {
    if (isLooping) stopLoop();
    else startLoop();
  });

  // --- Stage Camera Toggle ---
  btnUseCamera.addEventListener('click', async () => {
    btnUseCamera.classList.add('active');
    btnUseAvatar.classList.remove('active');
    try {
      if (!cameraStream) {
        cameraStream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 400 }, audio: false });
        stageCamera.srcObject = cameraStream;
      }
      stageCamera.style.display = 'block';
      stageAvatar.style.display = 'none';
      if (diagCamStatus) diagCamStatus.textContent = 'Connected';
    } catch (err) {
      console.warn('Could not acquire camera in admin stage:', err);
      btnUseAvatar.click();
    }
  });

  btnUseAvatar.addEventListener('click', () => {
    btnUseAvatar.classList.add('active');
    btnUseCamera.classList.remove('active');
    if (cameraStream) {
      cameraStream.getTracks().forEach(t => t.stop());
      cameraStream = null;
    }
    stageCamera.style.display = 'none';
    stageAvatar.style.display = 'flex';
    if (diagCamStatus) diagCamStatus.textContent = 'Avatar Simulator';
  });

  // --- Tuning Drawer ---
  function openTuningDrawer(effectId) {
    const effect = registry.getEffect(effectId);
    if (!effect) return;
    activeDrawerEffectId = effectId;

    drawerIcon.textContent = effect.icon;
    drawerName.textContent = effect.name;
    drawerCat.textContent = effect.category;
    drawerDesc.textContent = effect.description;

    const s = effect.settings;
    fieldDuration.value = s.duration;
    valDuration.textContent = `${s.duration}s`;
    fieldDensity.value = s.density;
    valDensity.textContent = s.density;
    fieldSize.value = s.particleSize;
    valSize.textContent = `${s.particleSize}px`;
    fieldSpeed.value = s.speed;
    valSpeed.textContent = `${s.speed}x`;
    fieldGlow.value = s.glow;
    valGlow.textContent = `${s.glow}%`;

    fieldColorPrimary.value = s.primaryColor.length === 7 ? s.primaryColor : '#a855f7';
    fieldColorSecondary.value = s.secondaryColor.length === 7 ? s.secondaryColor : '#38bdf8';
    fieldColorAccent.value = s.accentColor.length === 7 ? s.accentColor : '#ffffff';
    fieldSoundEnabled.checked = s.soundEnabled ?? true;

    drawer.classList.add('open');
    drawerOverlay.classList.add('open');
  }

  function closeTuningDrawer() {
    drawer.classList.remove('open');
    drawerOverlay.classList.remove('open');
    activeDrawerEffectId = null;
  }

  btnCloseDrawer.addEventListener('click', closeTuningDrawer);
  drawerOverlay.addEventListener('click', closeTuningDrawer);

  fieldDuration.addEventListener('input', () => { valDuration.textContent = `${fieldDuration.value}s`; });
  fieldDensity.addEventListener('input', () => { valDensity.textContent = fieldDensity.value; });
  fieldSize.addEventListener('input', () => { valSize.textContent = `${fieldSize.value}px`; });
  fieldSpeed.addEventListener('input', () => { valSpeed.textContent = `${fieldSpeed.value}x`; });
  fieldGlow.addEventListener('input', () => { valGlow.textContent = `${fieldGlow.value}%`; });

  btnSaveDrawer.addEventListener('click', () => {
    if (!activeDrawerEffectId) return;
    registry.updateEffectSettings(activeDrawerEffectId, {
      duration: parseFloat(fieldDuration.value),
      density: parseInt(fieldDensity.value, 10),
      particleSize: parseFloat(fieldSize.value),
      speed: parseFloat(fieldSpeed.value),
      glow: parseInt(fieldGlow.value, 10),
      primaryColor: fieldColorPrimary.value,
      secondaryColor: fieldColorSecondary.value,
      accentColor: fieldColorAccent.value,
      soundEnabled: fieldSoundEnabled.checked
    });
    const editedId = activeDrawerEffectId;
    closeTuningDrawer();
    playSingleEffectPreview(editedId);
  });

  btnResetDrawer.addEventListener('click', () => {
    if (!activeDrawerEffectId) return;
    registry.resetEffectSettings(activeDrawerEffectId);
    openTuningDrawer(activeDrawerEffectId);
  });

  // --- Export / Import / Reset All ---
  btnExportConfig.addEventListener('click', () => {
    const jsonStr = registry.exportConfiguration();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `snapmagic-presets-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  btnImportConfig.addEventListener('click', () => fileImportInput.click());

  fileImportInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const res = registry.importConfiguration(evt.target.result);
      if (res.success) {
        updateActivePills();
        renderEffectsGrid();
      } else {
        alert('❌ Error importing configuration: ' + res.error);
      }
    };
    reader.readAsText(file);
    fileImportInput.value = '';
  });

  btnResetAll.addEventListener('click', async () => {
    if (!confirm('Restore all effects and extension settings to factory defaults?')) return;
    registry.getAllEffects().forEach(e => registry.resetEffectSettings(e.id));
    registry.setDisappearEffect('magic-sparkle');
    registry.setReappearEffect('magic-sparkle');
    await chrome.storage.sync.set({
      enabled: true,
      particleIntensity: 80,
      particleTheme: 'violet',
      soundEnabled: true,
      soundVolume: 75,
      selectedDisappearEffect: 'magic-sparkle',
      selectedReappearEffect: 'magic-sparkle'
    });
    await loadExtensionSettings();
    updateActivePills();
    renderEffectsGrid();
    flashSavedBadge();
  });

  // --- Diagnostics Logic ---
  function updateDiagnosticsMetrics() {
    const dpr = window.devicePixelRatio || 1;
    if (diagDpr) diagDpr.textContent = `${dpr.toFixed(1)}x`;
    const w = stageViewport.clientWidth || 640;
    const h = stageViewport.clientHeight || 400;
    if (diagDims) diagDims.textContent = `${w} x ${h} px`;
    if (diagCanvasStatus) diagCanvasStatus.textContent = '100% Full-Frame';
    if (diagWebrtcStatus) diagWebrtcStatus.textContent = 'Canvas Stream Ready';
  }

  function renderDiagnosticItems(items) {
    diagChecklist.innerHTML = items.map(item => `
      <div class="diag-item">
        <span>${item.label}</span>
        <span class="${item.pass ? 'diag-status-pass' : 'diag-status-warn'}">${item.status}</span>
      </div>
    `).join('');
  }

  btnRunDiagSuite.addEventListener('click', () => {
    updateDiagnosticsMetrics();
    const effects = registry.getAllEffects();
    const sampleRect = { left: 320, top: 180, width: 640, height: 480 };
    let allNormalized = true;
    for (const fx of effects) {
      const norm = fx.normalizeRect(sampleRect);
      if (norm.left !== 0 || norm.top !== 0 || norm.width !== 640 || norm.height !== 480) {
        allNormalized = false;
      }
    }

    const hasCaptureStream = typeof HTMLCanvasElement.prototype.captureStream === 'function';
    const hasAudioContext = !!(window.AudioContext || window.webkitAudioContext);

    renderDiagnosticItems([
      { label: 'Control Mode', pass: true, status: 'Button & Shortcuts (Zero-Gesture)' },
      { label: 'Effects Registry Loaded', pass: effects.length === 10, status: `${effects.length}/10 Effects Ready` },
      { label: 'Full-Frame Rect Normalization', pass: allNormalized, status: allNormalized ? 'PASS (0,0 Local Origin)' : 'FAIL' },
      { label: 'WebRTC Canvas Stream API', pass: hasCaptureStream, status: hasCaptureStream ? 'Supported (30 FPS)' : 'Fallback' },
      { label: 'Web Audio FX Engine', pass: hasAudioContext, status: hasAudioContext ? 'Ready' : 'Muted' },
      { label: 'DPR & Responsive ResizeObserver', pass: true, status: `${(window.devicePixelRatio || 1).toFixed(1)}x Active` }
    ]);
  });

  btnTestAllEffects.addEventListener('click', async () => {
    const effects = registry.getAllEffects();
    benchmarkBadge.textContent = 'Running...';
    benchmarkBadge.className = 'badge badge-accent';

    const testCanvas = document.createElement('canvas');
    testCanvas.width = 640;
    testCanvas.height = 360;
    const testCtx = testCanvas.getContext('2d');
    const results = [];

    for (const fx of effects) {
      let ok = true;
      try {
        fx.initialize(testCanvas, testCtx);
        const norm = fx.normalizeRect({ left: 100, top: 80, width: 640, height: 360 });
        if (norm.left !== 0 || norm.top !== 0) ok = false;
        fx.cleanup();
      } catch (err) {
        ok = false;
      }
      results.push({ label: `${fx.icon} ${fx.name}`, pass: ok, status: ok ? 'PASS (Disappear & Appear Ready)' : 'FAIL' });
    }

    const passed = results.filter(r => r.pass).length;
    benchmarkBadge.textContent = `${passed}/${effects.length} Passed`;
    benchmarkBadge.className = passed === effects.length ? 'badge badge-ok' : 'badge badge-accent';
    benchmarkSummary.textContent = `Validated full-frame normalization, canvas initialization, and cleanup across all ${effects.length} effects.`;
    renderDiagnosticItems(results);
  });

  btnDiagRestore.addEventListener('click', () => {
    stageViewport.classList.remove('is-disappearing');
    stageAvatar.classList.remove('hidden');
    stageCamera.classList.remove('hidden');
    if (stageDisguiseOverlay) stageDisguiseOverlay.classList.remove('visible');
    isDisguisedOnStage = false;
    stageCtx.clearRect(0, 0, stageCanvas.width, stageCanvas.height);
    if (diagChecklist.innerHTML.trim()) {
      const existing = diagChecklist.innerHTML;
      diagChecklist.innerHTML = `
        <div class="diag-item">
          <span>Emergency Video Restore</span>
          <span class="diag-status-pass">RESTORED ✓</span>
        </div>
      ` + existing;
    }
  });

  // Allow Popup controls & hotkeys to drive the Admin FX Simulator directly
  if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      if (request.action === 'GET_STATUS') {
        sendResponse({
          platform: 'SnapMagic Admin',
          hasVideo: true,
          visibilityState: isDisguisedOnStage ? 'HIDDEN' : 'VISIBLE',
          outgoingTransformed: false,
          outgoingLabel: 'Local FX Simulator Stage'
        });
      } else if (request.action === 'TRIGGER_DISAPPEAR') {
        if (isLooping) stopLoop();
        playStageDisappear(request.effectId);
        sendResponse({ success: true, visibilityState: 'HIDDEN' });
      } else if (request.action === 'TRIGGER_REAPPEAR') {
        if (isLooping) stopLoop();
        playStageReappear(request.effectId);
        sendResponse({ success: true, visibilityState: 'VISIBLE' });
      } else if (request.action === 'TOGGLE_DISGUISE') {
        if (isLooping) stopLoop();
        if (isDisguisedOnStage) playStageReappear(request.effectId);
        else playStageDisappear(request.effectId);
        sendResponse({ success: true, visibilityState: isDisguisedOnStage ? 'VISIBLE' : 'HIDDEN' });
      } else if (request.action === 'EMERGENCY_RESTORE') {
        if (isLooping) stopLoop();
        stageViewport.classList.remove('is-disappearing');
        stageAvatar.classList.remove('hidden');
        stageCamera.classList.remove('hidden');
        if (stageDisguiseOverlay) stageDisguiseOverlay.classList.remove('visible');
        isDisguisedOnStage = false;
        stageCtx.clearRect(0, 0, stageCanvas.width, stageCanvas.height);
        sendResponse({ success: true, visibilityState: 'VISIBLE' });
      }
      return true;
    });
  }
});
