/**
 * SnapMagic - Interactive V-Gesture Testing Studio Controller
 * Drives real-time webcam acquisition, hand landmark debug overlay,
 * V-sign kinematics telemetry, and particle disappearance simulation.
 */

window.isSnapMagicTestRoom = true;

document.addEventListener('DOMContentLoaded', async () => {
  // DOM Elements
  const video = document.getElementById('webcam-video');
  const landmarkCanvas = document.getElementById('landmark-canvas');
  const ctx = landmarkCanvas.getContext('2d');
  const tileContainer = document.getElementById('meeting-tile-container');
  const cameraBadge = document.getElementById('camera-status-badge');
  const hudTag = document.getElementById('hud-state-tag');

  const kinematicState = document.getElementById('kinematic-state');
  const meterHold = document.getElementById('meter-hold');
  const numHold = document.getElementById('num-hold');
  const meterAngle = document.getElementById('meter-angle');
  const numAngle = document.getElementById('num-angle');
  const fingerExtendedVal = document.getElementById('finger-extended-val');
  const fingerFoldedVal = document.getElementById('finger-folded-val');
  const gestureCountEl = document.getElementById('gesture-count');

  const btnToggleCamera = document.getElementById('btn-toggle-camera');
  const btnSnapDisappear = document.getElementById('btn-snap-disappear');
  const btnSnapReappear = document.getElementById('btn-snap-reappear');

  const tuneSens = document.getElementById('tune-sensitivity');
  const tuneSensVal = document.getElementById('tune-sens-val');
  const tuneHold = document.getElementById('tune-hold');
  const tuneHoldVal = document.getElementById('tune-hold-val');
  const tuneCool = document.getElementById('tune-cooldown');
  const tuneCoolVal = document.getElementById('tune-cool-val');
  const themePills = document.querySelectorAll('.pill-btn');

  // State
  let totalGestures = 0;
  let isDisguised = false;
  let isAnimating = false;
  let currentStream = null;

  // Initialize Engines
  const audio = new window.MagicAudioSynthesizer();
  const particles = new window.MagicParticleEngine();
  particles.attachCanvas(tileContainer, video);

  // Initialize Detector
  let detector = null;

  // Load initial settings
  const settings = await chrome.storage.sync.get(null);
  let sensitivity = settings.sensitivity || 70;
  let holdDuration = settings.holdDuration || 350;
  let cooldown = settings.cooldown || 1400;
  let theme = settings.particleTheme || 'violet';

  tuneSens.value = sensitivity;
  tuneSensVal.textContent = `${sensitivity}%`;
  if (tuneHold) {
    tuneHold.value = holdDuration;
    tuneHoldVal.textContent = `${holdDuration}ms`;
  }
  tuneCool.value = cooldown;
  tuneCoolVal.textContent = `${(cooldown / 1000).toFixed(1)}s`;
  particles.setSettings(theme, settings.particleIntensity || 80);
  audio.setSettings(settings.soundEnabled ?? true, settings.soundVolume || 75);

  themePills.forEach(pill => {
    pill.classList.toggle('active', pill.dataset.theme === theme);
  });

  // Setup Canvas Sizing
  function syncCanvasSize() {
    landmarkCanvas.width = video.videoWidth || 1280;
    landmarkCanvas.height = video.videoHeight || 720;
  }
  video.addEventListener('loadedmetadata', syncCanvasSize);
  window.addEventListener('resize', syncCanvasSize);

  // Camera Acquisition
  async function startWebcam() {
    if (currentStream) {
      currentStream.getTracks().forEach(t => t.stop());
    }

    cameraBadge.textContent = 'Camera: Requesting...';
    cameraBadge.style.color = '#38bdf8';

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
        audio: false
      });
      currentStream = stream;
      video.srcObject = stream;
      await video.play();

      cameraBadge.textContent = 'Camera: Streaming';
      cameraBadge.style.color = '#10b981';

      initDetector();
    } catch (err) {
      console.error('Camera access error:', err);
      cameraBadge.textContent = 'Camera: Permission Denied';
      cameraBadge.style.color = '#ef4444';
      hudTag.textContent = 'ALLOW CAMERA ACCESS TO TEST GESTURES';
    }
  }

  function initDetector() {
    const DetectorClass = window.VGestureDetector || window.SnapGestureDetector;
    detector = new DetectorClass({
      sensitivity,
      holdDuration,
      cooldown,
      onVGesture: handleGestureTrigger,
      onHandStatus: handleHandStatus
    });

    detector.attachVideo(video);

    // Override handleHandResults to also draw debug landmarks and update live telemetry
    const originalHandler = detector.handleHandResults.bind(detector);
    detector.handleHandResults = (results) => {
      drawDebugLandmarks(results);
      updateTelemetry(results);
      originalHandler(results);
    };
  }

  // --- Draw Hand Skeleton and V-Sign Indicators ---
  function drawDebugLandmarks(results) {
    ctx.clearRect(0, 0, landmarkCanvas.width, landmarkCanvas.height);

    if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
      return;
    }

    const landmarks = results.multiHandLandmarks[0];
    const w = landmarkCanvas.width;
    const h = landmarkCanvas.height;

    // Landmark connections
    const bones = {
      thumb: [[0,1],[1,2],[2,3],[3,4]],
      index: [[0,5],[5,6],[6,7],[7,8]],
      middle: [[0,9],[9,10],[10,11],[11,12]],
      ring: [[0,13],[13,14],[14,15],[15,16]],
      pinky: [[0,17],[17,18],[18,19],[19,20]],
      palm: [[5,9],[9,13],[13,17]]
    };

    const val = detector ? (detector.metrics || detector.lastValidation) : null;
    const isVActive = val && (val.isValid || val.isVGesture);

    // Draw non-V bones (thumb, ring, pinky, palm)
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.45)';
    [...bones.thumb, ...bones.ring, ...bones.pinky, ...bones.palm].forEach(([i, j]) => {
      ctx.beginPath();
      ctx.moveTo(landmarks[i].x * w, landmarks[i].y * h);
      ctx.lineTo(landmarks[j].x * w, landmarks[j].y * h);
      ctx.stroke();
    });

    // Draw Index & Middle bones (highlighted green when extended)
    ctx.lineWidth = isVActive ? 6 : 4;
    ctx.strokeStyle = (val && val.indexExtended) ? '#10b981' : 'rgba(168, 85, 247, 0.6)';
    bones.index.forEach(([i, j]) => {
      ctx.beginPath();
      ctx.moveTo(landmarks[i].x * w, landmarks[i].y * h);
      ctx.lineTo(landmarks[j].x * w, landmarks[j].y * h);
      ctx.stroke();
    });

    ctx.strokeStyle = (val && val.middleExtended) ? '#10b981' : 'rgba(168, 85, 247, 0.6)';
    bones.middle.forEach(([i, j]) => {
      ctx.beginPath();
      ctx.moveTo(landmarks[i].x * w, landmarks[i].y * h);
      ctx.lineTo(landmarks[j].x * w, landmarks[j].y * h);
      ctx.stroke();
    });

    // Draw joints
    landmarks.forEach((p, idx) => {
      const isVTip = idx === 8 || idx === 12;
      ctx.fillStyle = isVTip ? (isVActive ? '#10b981' : '#38bdf8') : '#c084fc';
      ctx.beginPath();
      ctx.arc(p.x * w, p.y * h, isVTip ? 7 : 4, 0, Math.PI * 2);
      ctx.fill();
    });

    // If both index & middle are extended, draw the V-spread angle line and arc
    if (val && val.indexExtended && val.middleExtended) {
      const tip8 = landmarks[8];
      const tip12 = landmarks[12];
      const mcp9 = landmarks[9];

      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(tip8.x * w, tip8.y * h);
      ctx.lineTo(tip12.x * w, tip12.y * h);
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw V-Angle text
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      const angleMidX = (tip8.x + tip12.x) * 0.5 * w;
      const angleMidY = ((tip8.y + tip12.y) * 0.5 * h) - 14;
      ctx.fillText(`${val.vAngle.toFixed(1)}° ✌️`, angleMidX, angleMidY);

      // Glowing halos on Index & Middle tips
      [tip8, tip12].forEach(p => {
        ctx.strokeStyle = isVActive ? '#10b981' : '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.x * w, p.y * h, 14, 0, Math.PI * 2);
        ctx.stroke();
      });
    }

    // Draw Hold Progress Arc around hand palm if holding
    if (detector && detector.state === 'V_GESTURE_HOLDING') {
      const progress = detector.getHoldProgress();
      const palmCenter = landmarks[9];
      const px = palmCenter.x * w;
      const py = palmCenter.y * h;
      const radius = Math.max(35, Math.hypot(landmarks[0].x - landmarks[9].x, landmarks[0].y - landmarks[9].y) * w * 0.45);

      ctx.beginPath();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 6;
      ctx.arc(px, py, radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 6;
      ctx.arc(px, py, radius, -Math.PI / 2, (-Math.PI / 2) + (Math.PI * 2 * progress));
      ctx.stroke();
    }
  }

  // --- Telemetry Updates ---
  function updateTelemetry(results) {
    if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
      kinematicState.textContent = 'NO HAND';
      kinematicState.style.color = '#94a3b8';
      hudTag.className = 'hud-tag';
      hudTag.textContent = 'WAITING FOR HAND';
      meterHold.style.width = '0%';
      numHold.textContent = '0%';
      meterAngle.style.width = '0%';
      numAngle.textContent = '0°';
      fingerExtendedVal.textContent = 'Index: ✗ | Mid: ✗';
      fingerFoldedVal.textContent = 'Ring: ✗ | Pinky: ✗';
      return;
    }

    if (!detector) return;

    const val = detector.metrics || detector.lastValidation;
    if (val) {
      // Extended fingers
      const idxStr = val.indexExtended ? '✓' : '✗';
      const midStr = val.middleExtended ? '✓' : '✗';
      fingerExtendedVal.textContent = `Index: ${idxStr} | Mid: ${midStr}`;
      fingerExtendedVal.style.color = (val.indexExtended && val.middleExtended) ? '#10b981' : '#f59e0b';

      // Folded fingers
      const ringStr = val.ringFolded ? '✓' : '✗';
      const pinkyStr = val.pinkyFolded ? '✓' : '✗';
      fingerFoldedVal.textContent = `Ring: ${ringStr} | Pinky: ${pinkyStr}`;
      fingerFoldedVal.style.color = (val.ringFolded && val.pinkyFolded) ? '#a855f7' : '#ef4444';

      // V-Angle meter (0° to 70°)
      const anglePercent = Math.min(100, Math.max(0, (val.vAngle / 65) * 100));
      meterAngle.style.width = `${anglePercent.toFixed(0)}%`;
      numAngle.textContent = `${val.vAngle.toFixed(1)}°`;
    }

    // Hold Progress
    const holdProg = detector.getHoldProgress();
    meterHold.style.width = `${(holdProg * 100).toFixed(0)}%`;
    numHold.textContent = `${(holdProg * 100).toFixed(0)}%`;

    // State display
    kinematicState.textContent = detector.state;
    if (detector.state === 'V_GESTURE_HOLDING') {
      kinematicState.style.color = '#10b981';
      hudTag.className = 'hud-tag active';
      hudTag.textContent = `✌️ V-SIGN HOLDING (${(holdProg * 100).toFixed(0)}%)`;
    } else if (detector.state === 'TRIGGERED') {
      kinematicState.style.color = '#f59e0b';
      hudTag.className = 'hud-tag snapped';
      hudTag.textContent = '⚡ ✌️ V-GESTURE TRIGGERED!';
    } else if (detector.state === 'WAITING_FOR_RELEASE') {
      kinematicState.style.color = '#c084fc';
      hudTag.className = 'hud-tag';
      hudTag.textContent = 'LOWER HAND TO RESET FOR NEXT TRIGGER';
    } else if (detector.state === 'COOLDOWN') {
      kinematicState.style.color = '#a855f7';
      hudTag.className = 'hud-tag';
      hudTag.textContent = 'GESTURE COOLDOWN...';
    } else {
      kinematicState.style.color = '#38bdf8';
      hudTag.className = 'hud-tag active';
      hudTag.textContent = 'HAND DETECTED';
    }
  }

  function handleHandStatus(status) {
    // Hand enter / exit handled in updateTelemetry
  }

  // --- Gesture Triggered ---
  function handleGestureTrigger(data) {
    if (isAnimating) return;
    totalGestures++;
    gestureCountEl.textContent = totalGestures;

    hudTag.className = 'hud-tag snapped';
    hudTag.textContent = '⚡ ✌️ V-SIGN ACTIVATED!';

    if (!isDisguised) {
      disappear();
    } else {
      reappear();
    }
  }

  function disappear() {
    if (isAnimating) return;
    isAnimating = true;
    const disappearId = particles.registry ? particles.registry.selectedDisappearId : 'magic-sparkle';
    audio.playDisappear(disappearId);

    particles.startDisappear(video, () => {
      video.classList.add('snapmagic-video-hidden');
      createDisguiseBadge();
      isDisguised = true;
      isAnimating = false;
    });
  }

  function reappear() {
    if (isAnimating) return;
    isAnimating = true;
    const reappearId = particles.registry ? particles.registry.selectedReappearId : 'magic-sparkle';
    audio.playReappear(reappearId);

    particles.startReappear(video, () => {
      video.classList.remove('snapmagic-video-hidden');
      removeDisguiseBadge();
      isDisguised = false;
      isAnimating = false;
    });
  }

  function createDisguiseBadge() {
    if (!tileContainer.querySelector('.snapmagic-hidden-badge')) {
      const badge = document.createElement('div');
      badge.className = 'snapmagic-hidden-badge';
      badge.innerHTML = `
        <div class="snapmagic-badge-content">
          <div class="snapmagic-badge-icon">✌️</div>
          <div class="snapmagic-badge-text">SnapMagic Disguise Active</div>
          <div class="snapmagic-badge-hint">Show V sign (✌️) in front of camera to reappear</div>
        </div>
      `;
      tileContainer.appendChild(badge);
    }
  }

  function removeDisguiseBadge() {
    const b = tileContainer.querySelector('.snapmagic-hidden-badge');
    if (b) b.remove();
  }

  // Button actions
  btnToggleCamera.addEventListener('click', () => startWebcam());
  btnSnapDisappear.addEventListener('click', () => disappear());
  btnSnapReappear.addEventListener('click', () => reappear());

  // Live Tuning
  tuneSens.addEventListener('input', () => {
    sensitivity = parseInt(tuneSens.value, 10);
    tuneSensVal.textContent = `${sensitivity}%`;
    if (detector) detector.setSensitivity(sensitivity);
    chrome.storage.sync.set({ sensitivity });
  });

  if (tuneHold) {
    tuneHold.addEventListener('input', () => {
      holdDuration = parseInt(tuneHold.value, 10);
      tuneHoldVal.textContent = `${holdDuration}ms`;
      if (detector) detector.setHoldDuration(holdDuration);
      chrome.storage.sync.set({ holdDuration });
    });
  }

  tuneCool.addEventListener('input', () => {
    cooldown = parseInt(tuneCool.value, 10);
    tuneCoolVal.textContent = `${(cooldown / 1000).toFixed(1)}s`;
    if (detector) detector.setCooldown(cooldown);
    chrome.storage.sync.set({ cooldown });
  });

  themePills.forEach(pill => {
    pill.addEventListener('click', () => {
      themePills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      theme = pill.dataset.theme;
      particles.setSettings(theme);
      chrome.storage.sync.set({ particleTheme: theme });
    });
  });

  // Keyboard Shortcuts on page
  window.addEventListener('keydown', (e) => {
    if (e.altKey && e.shiftKey) {
      if (e.code === 'KeyD') {
        e.preventDefault();
        disappear();
      } else if (e.code === 'KeyR') {
        e.preventDefault();
        reappear();
      } else if (e.code === 'KeyS') {
        e.preventDefault();
        if (detector && detector.isRunning) {
          detector.stop();
          hudTag.textContent = 'DETECTION PAUSED';
        } else if (detector) {
          detector.start();
          hudTag.textContent = 'DETECTION ACTIVE';
        }
      }
    }
  });

  // Start initial webcam
  startWebcam();
});
