/**
 * SnapMagic - Effects Studio Dashboard Controller
 * Drives the interactive FX simulator, effect cards grid, search/filtering,
 * side tuning inspector, presets import/export, and live webcam integration.
 */

document.addEventListener('DOMContentLoaded', async () => {
  // Initialize Core Engines
  const registry = new window.EffectsRegistry();
  await registry.loadFromStorage();

  const audio = new window.MagicAudioSynthesizer();

  // Stage Elements
  const stageViewport = document.getElementById('stage-viewport');
  const stageCanvas = document.getElementById('stage-canvas');
  const stageAvatar = document.getElementById('stage-avatar-feed');
  const stageCamera = document.getElementById('stage-camera-feed');
  const stageCtx = stageCanvas.getContext('2d');

  const btnOpenTestLab = document.getElementById('btn-open-test-lab');
  if (btnOpenTestLab) {
    btnOpenTestLab.addEventListener('click', () => {
      chrome.tabs.create({ url: chrome.runtime.getURL('test-lab/test-lab.html') });
    });
  }

  const btnUseAvatar = document.getElementById('btn-use-avatar');
  const btnUseCamera = document.getElementById('btn-use-camera');
  const btnStageDisappear = document.getElementById('btn-stage-disappear');
  const btnStageReappear = document.getElementById('btn-stage-reappear');
  const btnStageLoop = document.getElementById('btn-stage-loop');
  const loopIcon = document.getElementById('loop-icon');
  const loopText = document.getElementById('loop-text');

  const activeDisappearName = document.getElementById('active-disappear-name');
  const activeReappearName = document.getElementById('active-reappear-name');

  // Library & Filter Elements
  const effectsGrid = document.getElementById('effects-grid');
  const searchInput = document.getElementById('effect-search-input');
  const sortSelect = document.getElementById('sort-select');
  const catPills = document.querySelectorAll('.cat-pill');

  // Drawer Elements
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

  // Export / Import Elements
  const btnExportConfig = document.getElementById('btn-export-config');
  const btnImportConfig = document.getElementById('btn-import-config');
  const fileImportInput = document.getElementById('file-import-input');
  const btnResetAll = document.getElementById('btn-reset-all');

  // State
  let currentCategory = 'All';
  let searchQuery = '';
  let activeDrawerEffectId = null;
  let isLooping = false;
  let loopTimeout = null;
  let isDisguisedOnStage = false;
  let cameraStream = null;

  // Sync Canvas Resolution
  function resizeStageCanvas() {
    const dpr = window.devicePixelRatio || 1;
    stageCanvas.width = stageViewport.clientWidth * dpr;
    stageCanvas.height = stageViewport.clientHeight * dpr;
    stageCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeStageCanvas();
  window.addEventListener('resize', resizeStageCanvas);

  function updateActivePills() {
    activeDisappearName.textContent = registry.getActiveDisappearEffect().name;
    activeReappearName.textContent = registry.getActiveReappearEffect().name;
  }
  updateActivePills();

  // --- Render Effects Cards Grid ---
  function renderEffectsGrid() {
    effectsGrid.innerHTML = '';
    let list = registry.getAllEffects();

    // 1. Filter Category
    if (currentCategory === 'Favorites') {
      list = list.filter(e => registry.isFavorite(e.id));
    } else if (currentCategory !== 'All') {
      list = list.filter(e => e.category === currentCategory);
    }

    // 2. Search Text
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(e => 
        e.name.toLowerCase().includes(q) || 
        e.category.toLowerCase().includes(q) || 
        e.description.toLowerCase().includes(q)
      );
    }

    // 3. Sort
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
          <button class="btn-card btn-preview-effect">
            ▶ Preview Animation
          </button>
          <button class="btn-card btn-tune-effect" style="grid-column: span 2;">
            ⚙️ Customize Parameters
          </button>
        </div>
      `;

      // Event Listeners on Card
      const btnFav = card.querySelector('.btn-fav');
      btnFav.addEventListener('click', (e) => {
        e.stopPropagation();
        registry.toggleFavorite(effect.id);
        renderEffectsGrid();
      });

      const btnSetDis = card.querySelector('.btn-set-disappear');
      btnSetDis.addEventListener('click', () => {
        registry.setDisappearEffect(effect.id);
        updateActivePills();
        renderEffectsGrid();
      });

      const btnSetRe = card.querySelector('.btn-set-reappear');
      btnSetRe.addEventListener('click', () => {
        registry.setReappearEffect(effect.id);
        updateActivePills();
        renderEffectsGrid();
      });

      const btnPrev = card.querySelector('.btn-preview-effect');
      btnPrev.addEventListener('click', () => {
        playSingleEffectPreview(effect.id);
      });

      const btnTune = card.querySelector('.btn-tune-effect');
      btnTune.addEventListener('click', () => {
        openTuningDrawer(effect.id);
      });

      effectsGrid.appendChild(card);
    });
  }

  // Initial Grid Render
  renderEffectsGrid();

  // Filter Buttons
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

  sortSelect.addEventListener('change', () => {
    renderEffectsGrid();
  });

  // --- Stage Animation Playback ---
  function getStageTargetRect() {
    const el = stageCamera.style.display !== 'none' ? stageCamera : stageAvatar;
    return el.getBoundingClientRect();
  }

  function playStageDisappear(overrideId = null, onDone = null) {
    const effectId = overrideId || registry.selectedDisappearId;
    const effect = registry.getEffect(effectId);
    if (!effect) return;

    audio.playDisappear(effectId);
    effect.initialize(stageCanvas, stageCtx);
    const rect = getStageTargetRect();

    effect.playDisappear(rect, {}, () => {
      stageAvatar.classList.add('hidden');
      isDisguisedOnStage = true;
      if (onDone) onDone();
    });
  }

  function playStageReappear(overrideId = null, onDone = null) {
    const effectId = overrideId || registry.selectedReappearId;
    const effect = registry.getEffect(effectId);
    if (!effect) return;

    audio.playReappear(effectId);
    effect.initialize(stageCanvas, stageCtx);
    const rect = getStageTargetRect();

    effect.playAppear(rect, {}, () => {
      stageAvatar.classList.remove('hidden');
      isDisguisedOnStage = false;
      if (onDone) onDone();
    });
  }

  function playSingleEffectPreview(effectId) {
    if (isLooping) stopLoop();
    // If hidden, reveal first or run appear; otherwise disappear
    if (isDisguisedOnStage) {
      playStageReappear(effectId);
    } else {
      playStageDisappear(effectId);
    }
  }

  btnStageDisappear.addEventListener('click', () => {
    if (isLooping) stopLoop();
    playStageDisappear();
  });

  btnStageReappear.addEventListener('click', () => {
    if (isLooping) stopLoop();
    playStageReappear();
  });

  // Continuous Auto-Loop Demo
  function startLoop() {
    isLooping = true;
    btnStageLoop.classList.add('btn-magic');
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
            }, 1200);
          });
        }, 1200);
      });
    }

    runLoopCycle();
  }

  function stopLoop() {
    isLooping = false;
    if (loopTimeout) clearTimeout(loopTimeout);
    btnStageLoop.classList.remove('btn-magic');
    loopIcon.textContent = '🔄';
    loopText.textContent = 'Auto-Loop Demo';
  }

  btnStageLoop.addEventListener('click', () => {
    if (isLooping) {
      stopLoop();
    } else {
      startLoop();
    }
  });

  // --- Live Camera Toggle ---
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
    } catch (err) {
      console.warn('Could not acquire camera in studio:', err);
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
  });

  // --- Slide-out Tuning Drawer Controller ---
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

  // Live slider updates inside drawer
  fieldDuration.addEventListener('input', () => { valDuration.textContent = `${fieldDuration.value}s`; });
  fieldDensity.addEventListener('input', () => { valDensity.textContent = fieldDensity.value; });
  fieldSize.addEventListener('input', () => { valSize.textContent = `${fieldSize.value}px`; });
  fieldSpeed.addEventListener('input', () => { valSpeed.textContent = `${fieldSpeed.value}x`; });
  fieldGlow.addEventListener('input', () => { valGlow.textContent = `${fieldGlow.value}%`; });

  btnSaveDrawer.addEventListener('click', () => {
    if (!activeDrawerEffectId) return;
    const custom = {
      duration: parseFloat(fieldDuration.value),
      density: parseInt(fieldDensity.value, 10),
      particleSize: parseFloat(fieldSize.value),
      speed: parseFloat(fieldSpeed.value),
      glow: parseInt(fieldGlow.value, 10),
      primaryColor: fieldColorPrimary.value,
      secondaryColor: fieldColorSecondary.value,
      accentColor: fieldColorAccent.value,
      soundEnabled: fieldSoundEnabled.checked
    };
    registry.updateEffectSettings(activeDrawerEffectId, custom);
    closeTuningDrawer();
    playSingleEffectPreview(activeDrawerEffectId);
  });

  btnResetDrawer.addEventListener('click', () => {
    if (!activeDrawerEffectId) return;
    registry.resetEffectSettings(activeDrawerEffectId);
    openTuningDrawer(activeDrawerEffectId);
  });

  // --- Export and Import Configurations ---
  btnExportConfig.addEventListener('click', () => {
    const jsonStr = registry.exportConfiguration();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `snapmagic-effects-presets-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  btnImportConfig.addEventListener('click', () => {
    fileImportInput.click();
  });

  fileImportInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const res = registry.importConfiguration(evt.target.result);
      if (res.success) {
        updateActivePills();
        renderEffectsGrid();
        alert('✨ Effects presets successfully imported!');
      } else {
        alert('❌ Error importing configuration: ' + res.error);
      }
    };
    reader.readAsText(file);
    fileImportInput.value = '';
  });

  btnResetAll.addEventListener('click', () => {
    if (confirm('Are you sure you want to restore all effects to factory defaults?')) {
      const all = registry.getAllEffects();
      all.forEach(e => registry.resetEffectSettings(e.id));
      registry.setDisappearEffect('magic-sparkle');
      registry.setReappearEffect('magic-sparkle');
      updateActivePills();
      renderEffectsGrid();
    }
  });
});
