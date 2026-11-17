/**
 * SnapMagic - Interactive Testing Studio Controller
 * Drives real-time webcam acquisition, hand landmark debug overlay,
 * kinematics telemetry, and particle disappearance simulation.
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
  const meterDistance = document.getElementById('meter-distance');
  const numDistance = document.getElementById('num-distance');
  const meterVelocity = document.getElementById('meter-velocity');
  const numVelocity = document.getElementById('num-velocity');
  const snapCountEl = document.getElementById('snap-count');

  const btnToggleCamera = document.getElementById('btn-toggle-camera');
  const btnSnapDisappear = document.getElementById('btn-snap-disappear');
  const btnSnapReappear = document.getElementById('btn-snap-reappear');

  const tuneSens = document.getElementById('tune-sensitivity');
  const tuneSensVal = document.getElementById('tune-sens-val');
  const tuneCool = document.getElementById('tune-cooldown');
  const tuneCoolVal = document.getElementById('tune-cool-val');
  const themePills = document.querySelectorAll('.pill-btn');

  // State
  let totalSnaps = 0;
  let isDisguised = false;
  let isAnimating = false;
  let currentStream = null;

  // Initialize Engines
  const audio = new window.MagicAudioSynthesizer();
  const particles = new window.MagicParticleEngine();
  particles.attachCanvas(document.body);

  // Initialize Detector
  let detector = null;

  // Load initial settings
  const settings = await chrome.storage.sync.get(null);
  let sensitivity = settings.sensitivity || 70;
  let cooldown = settings.cooldown || 1400;
  let theme = settings.particleTheme || 'violet';

  tuneSens.value = sensitivity;
  tuneSensVal.textContent = `${sensitivity}%`;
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
    detector = new window.SnapGestureDetector({
      sensitivity,
      cooldown,
      onSnap: handleSnap,
      onHandStatus: handleHandStatus
    });

    detector.attachVideo(video);

    // Override handleHandResults to also draw debug landmarks
    const originalHandler = detector.handleHandResults.bind(detector);
    detector.handleHandResults = (results) => {
      drawDebugLandmarks(results);
      updateTelemetry(results);
      originalHandler(results);
    };
  }

  // --- Draw Hand Skeleton and Pinch Indicator ---
  function drawDebugLandmarks(results) {
    ctx.clearRect(0, 0, landmarkCanvas.width, landmarkCanvas.height);

    if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
      return;
    }

    const landmarks = results.multiHandLandmarks[0];
    const w = landmarkCanvas.width;
    const h = landmarkCanvas.height;

    // Connections between landmarks (MediaPipe hand graph)
    const connections = [
      [0,1],[1,2],[2,3],[3,4], // Thumb
      [0,5],[5,6],[6,7],[7,8], // Index
      [0,9],[9,10],[10,11],[11,12], // Middle
      [0,13],[13,14],[14,15],[15,16], // Ring
      [0,17],[17,18],[18,19],[19,20], // Pinky
      [5,9],[9,13],[13,17] // Palm knuckles
    ];

    // Draw bones
    ctx.strokeStyle = 'rgba(139, 92, 246, 0.45)';
    ctx.lineWidth = 3;
    connections.forEach(([i, j]) => {
      ctx.beginPath();
      ctx.moveTo(landmarks[i].x * w, landmarks[i].y * h);
      ctx.lineTo(landmarks[j].x * w, landmarks[j].y * h);
      ctx.stroke();
    });

    // Draw joints
    landmarks.forEach((p, idx) => {
      ctx.fillStyle = idx === 4 || idx === 12 ? '#38bdf8' : '#a855f7';
      ctx.beginPath();
      ctx.arc(p.x * w, p.y * h, idx === 4 || idx === 12 ? 6 : 4, 0, Math.PI * 2);
      ctx.fill();
    });

    // Highlight Thumb Tip (4) and Middle Tip (12)
    const thumb = landmarks[4];
    const middle = landmarks[12];
    const tx = thumb.x * w;
    const ty = thumb.y * h;
    const mx = middle.x * w;
    const my = middle.y * h;

    // Measure distance
    const distPx = Math.hypot(tx - mx, ty - my);
    const isPinching = distPx < (w * 0.08);

    // Dynamic line between snap fingers
    ctx.strokeStyle = isPinching ? '#f43f5e' : '#38bdf8';
    ctx.lineWidth = isPinching ? 4 : 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(mx, my);
    ctx.stroke();
    ctx.setLineDash([]);

    // Glowing target halos on tips
    [thumb, middle].forEach(p => {
      ctx.strokeStyle = isPinching ? '#f43f5e' : '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x * w, p.y * h, 12, 0, Math.PI * 2);
      ctx.stroke();
    });
  }

  // --- Telemetry Updates ---
  function updateTelemetry(results) {
    if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
      kinematicState.textContent = 'NO HAND';
      kinematicState.style.color = '#94a3b8';
      hudTag.className = 'hud-tag';
      hudTag.textContent = 'WAITING FOR HAND';
      meterDistance.style.width = '0%';
      numDistance.textContent = '0.00';
      meterVelocity.style.width = '0%';
      numVelocity.textContent = '0.00';
      return;
    }

    const lm = results.multiHandLandmarks[0];
    const palm = Math.hypot(lm[0].x - lm[9].x, lm[0].y - lm[9].y);
    const dist = Math.hypot(lm[4].x - lm[12].x, lm[4].y - lm[12].y) / Math.max(0.01, palm);

    const normDist = Math.min(1.0, dist / 1.2);
    meterDistance.style.width = `${(normDist * 100).toFixed(0)}%`;
    numDistance.textContent = dist.toFixed(2);

    // Compute velocity from history if available
    if (detector && detector.history.length >= 2) {
      const h = detector.history;
      const v = Math.abs(h[h.length - 1].thumbMiddleDist - h[h.length - 2].thumbMiddleDist) * 30;
      meterVelocity.style.width = `${Math.min(100, v * 35).toFixed(0)}%`;
      numVelocity.textContent = v.toFixed(2);
    }

    if (detector) {
      kinematicState.textContent = detector.state;
      if (detector.state === 'PINCHING') {
        kinematicState.style.color = '#f43f5e';
        hudTag.className = 'hud-tag active';
        hudTag.textContent = 'PINCH READY - RELEASE RAPIDLY TO SNAP!';
      } else if (detector.state === 'COOLDOWN') {
        kinematicState.style.color = '#a855f7';
        hudTag.className = 'hud-tag';
        hudTag.textContent = 'SNAP COOLDOWN...';
      } else {
        kinematicState.style.color = '#38bdf8';
        hudTag.className = 'hud-tag active';
        hudTag.textContent = 'HAND DETECTED';
      }
    }
  }

  function handleHandStatus(status) {
    // Hand enter / exit handled in updateTelemetry
  }

  // --- Snap Triggered ---
  function handleSnap(data) {
    if (isAnimating) return;
    totalSnaps++;
    snapCountEl.textContent = totalSnaps;

    hudTag.className = 'hud-tag snapped';
    hudTag.textContent = '⚡ SNAP DETECTED!';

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
          <div class="snapmagic-badge-icon">✨</div>
          <div class="snapmagic-badge-text">SnapMagic Disguise Active</div>
          <div class="snapmagic-badge-hint">Snap fingers in front of camera to reappear</div>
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
