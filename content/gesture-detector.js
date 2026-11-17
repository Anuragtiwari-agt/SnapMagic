/**
 * SnapMagic - Real-time Hand Gesture Recognition Engine
 * Utilizes MediaPipe Hands to track 21 3D hand landmarks and analyzes
 * the biomechanical kinematics of a finger snap (friction contact & high-velocity release).
 */

class SnapGestureDetector {
  constructor(options = {}) {
    this.videoElement = null;
    this.hands = null;
    this.isRunning = false;
    this.processingFrame = false;
    this.animFrameId = null;

    // Detection settings
    this.sensitivity = options.sensitivity || 70; // 1 to 100
    this.cooldownMs = options.cooldown || 1400; // ms
    this.lastSnapTime = 0;
    this.lastHandDetectedTime = 0;
    this.isHandVisible = false;

    // Kinematic history buffer (stores last 12 frames)
    this.history = [];
    this.maxHistory = 12;

    // State machine: 'IDLE' | 'PINCHING' | 'SNAPPING' | 'COOLDOWN'
    this.state = 'IDLE';
    this.pinchFramesCount = 0;

    // Callbacks
    this.onSnap = options.onSnap || (() => {});
    this.onHandStatus = options.onHandStatus || (() => {});
    this.onError = options.onError || (() => {});

    // Offscreen sampling canvas for reading video frames
    this.sampleCanvas = document.createElement('canvas');
    this.sampleCtx = this.sampleCanvas.getContext('2d', { willReadFrequently: true });
    this.sampleCanvas.width = 320;
    this.sampleCanvas.height = 240;

    this.initMediaPipe();
  }

  setSensitivity(val) {
    this.sensitivity = Math.max(1, Math.min(100, val));
  }

  setCooldown(ms) {
    this.cooldownMs = Math.max(500, Math.min(4000, ms));
  }

  /**
   * Initialize MediaPipe Hands using locally bundled assets
   */
  async initMediaPipe() {
    try {
      if (typeof window.Hands === 'undefined') {
        console.warn('[SnapMagic Detector] MediaPipe Hands script not yet available on window.');
        return;
      }

      const locateFile = (file) => {
        return chrome.runtime.getURL(`lib/mediapipe/${file}`);
      };

      this.hands = new window.Hands({ locateFile });
      this.hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 1,
        minDetectionConfidence: 0.55,
        minTrackingConfidence: 0.55
      });

      this.hands.onResults((results) => this.handleHandResults(results));
      console.log('[SnapMagic Detector] MediaPipe Hands initialized successfully.');
    } catch (err) {
      console.error('[SnapMagic Detector] Failed to initialize MediaPipe Hands:', err);
      this.onError(err);
    }
  }

  /**
   * Attach video element for tracking
   */
  attachVideo(video) {
    if (this.videoElement === video && this.isRunning) return;
    this.videoElement = video;
    if (this.videoElement && !this.isRunning) {
      this.start();
    }
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    console.log('[SnapMagic Detector] Gesture detection loop started.');
    this.loop();
  }

  stop() {
    this.isRunning = false;
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
    console.log('[SnapMagic Detector] Gesture detection stopped.');
  }

  /**
   * Main video processing loop
   * Runs at optimal rate for MediaPipe processing
   */
  async loop() {
    if (!this.isRunning) return;

    if (this.videoElement && !this.videoElement.paused && this.videoElement.readyState >= 2 && !this.processingFrame) {
      if (this.hands) {
        this.processingFrame = true;
        try {
          // Send video element to MediaPipe
          await this.hands.send({ image: this.videoElement });
        } catch (e) {
          // Frame error or format change, non-fatal
        } finally {
          this.processingFrame = false;
        }
      }
    }

    // Schedule next frame (~30 FPS rate)
    this.animFrameId = requestAnimationFrame(() => this.loop());
  }

  /**
   * Calculate 3D or 2D Euclidean distance between two landmarks
   */
  distance(p1, p2) {
    const dx = p1.x - p2.x;
    const dy = p1.y - p2.y;
    const dz = (p1.z || 0) - (p2.z || 0);
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  /**
   * Process landmarks and detect finger snap kinematics
   */
  handleHandResults(results) {
    const now = performance.now();

    if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
      if (this.isHandVisible) {
        this.isHandVisible = false;
        this.onHandStatus({ detected: false });
      }
      this.state = 'IDLE';
      this.pinchFramesCount = 0;
      return;
    }

    const landmarks = results.multiHandLandmarks[0];
    this.lastHandDetectedTime = now;
    if (!this.isHandVisible) {
      this.isHandVisible = true;
      this.onHandStatus({ detected: true, landmarks });
    }

    // Key hand landmarks:
    // 0: Wrist
    // 2: Thumb MCP (base of thumb)
    // 4: Thumb Tip
    // 8: Index Tip
    // 9: Middle MCP (knuckle)
    // 12: Middle Tip
    // 16: Ring Tip
    const wrist = landmarks[0];
    const thumbBase = landmarks[2];
    const thumbTip = landmarks[4];
    const indexTip = landmarks[8];
    const middleKnuckle = landmarks[9];
    const middleTip = landmarks[12];
    const ringTip = landmarks[16];

    // Compute normalized scale of the palm (invariant to camera distance)
    const palmSize = Math.max(0.01, this.distance(wrist, middleKnuckle));

    // Normalized distances
    const thumbMiddleDist = this.distance(thumbTip, middleTip) / palmSize;
    const thumbIndexDist = this.distance(thumbTip, indexTip) / palmSize;
    const middleBaseDist = this.distance(middleTip, thumbBase) / palmSize;
    const middleWristDist = this.distance(middleTip, wrist) / palmSize;

    // Sensitivity normalization (sensitivity 1-100 maps to pinch threshold)
    // Higher sensitivity makes detection easier to trigger
    const sensFactor = this.sensitivity / 70;
    const pinchThreshold = 0.28 * sensFactor;
    const snapDistanceThreshold = 0.42 / sensFactor;

    // Snapshot of current kinematics
    const frame = {
      timestamp: now,
      thumbMiddleDist,
      thumbIndexDist,
      middleBaseDist,
      middleWristDist
    };

    this.history.push(frame);
    if (this.history.length > this.maxHistory) {
      this.history.shift();
    }

    // Check cooldown
    if (now - this.lastSnapTime < this.cooldownMs) {
      this.state = 'COOLDOWN';
      return;
    }

    // --- SNAP KINEMATICS ANALYSIS ---
    // A finger snap has two phases:
    // 1. Pinch / Pressure build: Thumb & Middle tip pressed firmly together
    // 2. Snap / Release: Middle finger slides rapidly off thumb down into the palm/thumb base

    const isCurrentlyPinched = thumbMiddleDist < pinchThreshold;

    if (isCurrentlyPinched) {
      this.pinchFramesCount++;
      if (this.pinchFramesCount >= 2) {
        this.state = 'PINCHING';
      }
    } else if (this.state === 'PINCHING' && this.history.length >= 3) {
      // Finger just released from pinch! Look at velocity over last 1-3 frames
      const prevFrame = this.history[this.history.length - 2];
      const olderFrame = this.history[Math.max(0, this.history.length - 4)];

      const distDelta = thumbMiddleDist - olderFrame.thumbMiddleDist;
      const timeDelta = (now - olderFrame.timestamp) / 1000; // seconds
      const separationVelocity = distDelta / Math.max(0.001, timeDelta);

      // Check if middle finger moved down towards palm / thumb base
      const movedTowardsPalm = middleBaseDist < 0.65 || (olderFrame.middleBaseDist - middleBaseDist) > 0.05;

      // Validate snap signature:
      // - Rapid thumb-middle separation velocity
      // - High final distance
      // - Middle finger ended up retracted / striking palm
      const isRapidSeparation = separationVelocity > (1.8 * (100 - this.sensitivity * 0.4) / 60);
      const isDistanceSufficient = thumbMiddleDist > snapDistanceThreshold;

      if ((isRapidSeparation || thumbMiddleDist > 0.5) && movedTowardsPalm) {
        this.triggerSnap(now, 'primary_middle_snap');
        return;
      }

      // Also check Index finger snap variant (thumb + index)
      const isIndexSnap = thumbIndexDist > 0.48 && olderFrame.thumbIndexDist < pinchThreshold;
      if (isIndexSnap) {
        this.triggerSnap(now, 'secondary_index_snap');
        return;
      }

      // Reset pinch count if released without snap velocity
      this.pinchFramesCount = 0;
      this.state = 'IDLE';
    } else {
      this.pinchFramesCount = 0;
      this.state = 'IDLE';
    }
  }

  /**
   * Fire snap detected event with cooldown lock
   */
  triggerSnap(now, variant = 'snap') {
    this.lastSnapTime = now;
    this.state = 'COOLDOWN';
    this.pinchFramesCount = 0;
    this.history = [];

    console.log(`[SnapMagic Detector] ⚡ Snap detected! [${variant}]`);
    this.onSnap({
      timestamp: now,
      variant,
      sensitivity: this.sensitivity
    });
  }
}

// Make accessible to other content scripts
window.SnapGestureDetector = SnapGestureDetector;
