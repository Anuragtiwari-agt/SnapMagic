/**
 * SnapMagic - Two-Finger V-Sign (Peace Sign ✌️) Gesture Recognition Engine
 * Utilizes MediaPipe Hand Landmarker to track 21 3D landmarks.
 * Recognizes the V-gesture (extended index & middle, folded ring & pinky, tucked thumb).
 * Supports Left & Right hands, Palm-facing & Back-of-hand orientations, and Tilted hands.
 * Features confidence scoring, gesture stabilization, release detection, and anti-oscillation guards.
 */

class VGestureDetector {
  constructor(options = {}) {
    this.videoElement = null;
    this.hands = null;
    this.isRunning = false;
    this.processingFrame = false;
    this.animFrameId = null;

    // Detection settings
    this.sensitivity = options.sensitivity || 75; // 1 to 100
    this.holdDurationMs = options.holdDuration || 350; // ms gesture must be held continuously
    this.cooldownMs = options.cooldown || 1200; // ms lockout after trigger
    
    // State Tracking
    // 'WAITING_FOR_HAND' | 'HAND_DETECTED' | 'V_GESTURE_HOLDING' | 'TRIGGERED' | 'WAITING_FOR_RELEASE' | 'COOLDOWN'
    this.state = 'WAITING_FOR_HAND';
    this.lastTriggerTime = -100000;
    this.gestureStartTime = 0;
    this.isHandVisible = false;
    this.hasReleasedSinceLastTrigger = true;

    // Callbacks - accept onVGesture, onGestureTrigger, or onSnap
    this.onGestureTrigger = options.onVGesture || options.onGestureTrigger || options.onSnap || (() => {});
    this.onHandStatus = options.onHandStatus || (() => {});
    this.onError = options.onError || (() => {});

    // Metrics for HUD, Test Room, and Testing Lab
    this.metrics = {
      isVGesture: false,
      confidence: 0,
      holdProgress: 0,
      vAngleDeg: 0,
      handedness: 'Unknown',
      orientation: 'Unknown',
      indexExtended: false,
      middleExtended: false,
      ringFolded: false,
      pinkyFolded: false,
      thumbTucked: false
    };

    this.lastLandmarks = null;
    this.initMediaPipe();
  }

  setSensitivity(val) {
    this.sensitivity = Math.max(1, Math.min(100, val));
  }

  setHoldDuration(ms) {
    this.holdDurationMs = Math.max(150, Math.min(1500, ms));
  }

  setCooldown(ms) {
    this.cooldownMs = Math.max(400, Math.min(4000, ms));
  }

  getHoldProgress() {
    return (this.metrics && this.metrics.holdProgress) ? this.metrics.holdProgress : 0;
  }

  /**
   * Initialize MediaPipe Hands using locally bundled assets
   */
  async initMediaPipe() {
    try {
      if (typeof window.Hands === 'undefined') {
        console.warn('[SnapMagic V-Detector] MediaPipe Hands script not yet available on window.');
        return;
      }

      const locateFile = (file) => {
        if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getURL) {
          return chrome.runtime.getURL(`lib/mediapipe/${file}`);
        }
        return `../lib/mediapipe/${file}`;
      };

      this.hands = new window.Hands({ locateFile });
      this.hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 1,
        minDetectionConfidence: 0.55,
        minTrackingConfidence: 0.55
      });

      this.hands.onResults((results) => this.handleHandResults(results));
      console.log('[SnapMagic V-Detector] MediaPipe Hand Landmarker initialized.');
    } catch (err) {
      console.error('[SnapMagic V-Detector] Failed to initialize MediaPipe Hands:', err);
      this.onError(err);
    }
  }

  /**
   * Attach video element for tracking
   */
  attachVideo(video) {
    if (!video) return;
    if (this.videoElement === video && this.isRunning) return;
    this.videoElement = video;
    if (this.videoElement && !this.isRunning) {
      this.start();
    }
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    console.log('[SnapMagic V-Detector] V-Gesture detection loop started.');
    this.loop();
  }

  stop() {
    this.isRunning = false;
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
    this.state = 'WAITING_FOR_HAND';
    console.log('[SnapMagic V-Detector] Detection stopped.');
  }

  async loop() {
    if (!this.isRunning) return;

    if (this.videoElement && !this.videoElement.paused && this.videoElement.readyState >= 2 && !this.processingFrame) {
      if (this.hands) {
        this.processingFrame = true;
        try {
          await this.hands.send({ image: this.videoElement });
        } catch (e) {
          // Frame error or format change, non-fatal
        } finally {
          this.processingFrame = false;
        }
      }
    }

    this.animFrameId = requestAnimationFrame(() => this.loop());
  }

  /**
   * 3D Euclidean distance helper
   */
  dist(p1, p2) {
    if (!p1 || !p2) return 0;
    const dx = p1.x - p2.x;
    const dy = p1.y - p2.y;
    const dz = (p1.z || 0) - (p2.z || 0);
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  /**
   * Angle between two 2D/3D vectors in degrees
   */
  vectorAngle(v1, v2) {
    const dot = v1.x * v2.x + v1.y * v2.y + (v1.z || 0) * (v2.z || 0);
    const mag1 = Math.sqrt(v1.x * v1.x + v1.y * v1.y + (v1.z || 0) * (v1.z || 0));
    const mag2 = Math.sqrt(v2.x * v2.x + v2.y * v2.y + (v2.z || 0) * (v2.z || 0));
    if (mag1 === 0 || mag2 === 0) return 0;
    const cosTheta = Math.max(-1, Math.min(1, dot / (mag1 * mag2)));
    return (Math.acos(cosTheta) * 180) / Math.PI;
  }

  /**
   * Main Hand Analysis & Two-Finger V Sign Validation
   */
  handleHandResults(results) {
    const now = performance.now();

    if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
      if (this.isHandVisible) {
        this.isHandVisible = false;
        this.onHandStatus({ detected: false, state: 'WAITING_FOR_HAND' });
      }
      this.state = 'WAITING_FOR_HAND';
      this.gestureStartTime = 0;
      this.metrics.isVGesture = false;
      this.metrics.holdProgress = 0;
      this.metrics.confidence = 0;
      this.hasReleasedSinceLastTrigger = true; // Hand leaving frame resets trigger lock!
      return;
    }

    const lm = results.multiHandLandmarks[0];
    this.lastLandmarks = lm;
    if (!this.isHandVisible) {
      this.isHandVisible = true;
    }

    // Determine Handedness & Orientation
    let handedness = 'Right';
    if (results.multiHandedness && results.multiHandedness[0] && results.multiHandedness[0].label) {
      handedness = results.multiHandedness[0].label;
    }

    // Key landmarks
    const wrist = lm[0];
    const thumbMCP = lm[2];
    const thumbIP = lm[3];
    const thumbTip = lm[4];

    const indexMCP = lm[5];
    const indexPIP = lm[6];
    const indexDIP = lm[7];
    const indexTip = lm[8];

    const middleMCP = lm[9];
    const middlePIP = lm[10];
    const middleDIP = lm[11];
    const middleTip = lm[12];

    const ringMCP = lm[13];
    const ringPIP = lm[14];
    const ringDIP = lm[15];
    const ringTip = lm[16];

    const pinkyMCP = lm[17];
    const pinkyPIP = lm[18];
    const pinkyDIP = lm[19];
    const pinkyTip = lm[20];

    // Compute palm scale (distance between Wrist and Middle Knuckle MCP)
    const palmSize = Math.max(0.01, this.dist(wrist, middleMCP));

    // Palm normal estimation: vector cross product (IndexMCP - Wrist) x (PinkyMCP - Wrist)
    const v1 = { x: indexMCP.x - wrist.x, y: indexMCP.y - wrist.y, z: (indexMCP.z || 0) - (wrist.z || 0) };
    const v2 = { x: pinkyMCP.x - wrist.x, y: pinkyMCP.y - wrist.y, z: (pinkyMCP.z || 0) - (wrist.z || 0) };
    const normalZ = v1.x * v2.y - v1.y * v2.x;
    const isPalmFacing = handedness === 'Right' ? normalZ > 0 : normalZ < 0;
    const orientation = isPalmFacing ? 'Palm Facing' : 'Back of Hand';

    // Sensitivity factor: 70 is baseline (1.0). Higher sensitivity (e.g. 90) expands thresholds.
    const sensFactor = Math.max(0.6, Math.min(1.5, this.sensitivity / 70));

    // --- CONDITION 1: INDEX FINGER EXTENDED ---
    const indexTipWristDist = this.dist(indexTip, wrist) / palmSize;
    const indexPIPWristDist = this.dist(indexPIP, wrist) / palmSize;
    const indexTipMCPDist = this.dist(indexTip, indexMCP) / palmSize;
    const indexSegmentSum = this.dist(indexMCP, indexPIP) + this.dist(indexPIP, indexDIP) + this.dist(indexDIP, indexTip);
    const indexStraightness = this.dist(indexMCP, indexTip) / Math.max(0.01, indexSegmentSum);
    
    const indexExtended = (
      (indexTipWristDist > indexPIPWristDist * (1.02 / sensFactor)) &&
      (indexTipMCPDist > 0.85 / sensFactor) &&
      (indexStraightness > 0.72)
    );

    // --- CONDITION 2: MIDDLE FINGER EXTENDED ---
    const middleTipWristDist = this.dist(middleTip, wrist) / palmSize;
    const middlePIPWristDist = this.dist(middlePIP, wrist) / palmSize;
    const middleTipMCPDist = this.dist(middleTip, middleMCP) / palmSize;
    const middleSegmentSum = this.dist(middleMCP, middlePIP) + this.dist(middlePIP, middleDIP) + this.dist(middleDIP, middleTip);
    const middleStraightness = this.dist(middleMCP, middleTip) / Math.max(0.01, middleSegmentSum);

    const middleExtended = (
      (middleTipWristDist > middlePIPWristDist * (1.02 / sensFactor)) &&
      (middleTipMCPDist > 0.85 / sensFactor) &&
      (middleStraightness > 0.72)
    );

    // --- CONDITION 3: RING FINGER FOLDED ---
    const ringTipWristDist = this.dist(ringTip, wrist) / palmSize;
    const ringPIPWristDist = this.dist(ringPIP, wrist) / palmSize;
    const ringTipMCPDist = this.dist(ringTip, ringMCP) / palmSize;
    const ringFolded = (
      (ringTipWristDist < ringPIPWristDist * (1.15 * sensFactor)) ||
      (ringTipMCPDist < 0.85 * sensFactor)
    );

    // --- CONDITION 4: PINKY FINGER FOLDED ---
    const pinkyTipWristDist = this.dist(pinkyTip, wrist) / palmSize;
    const pinkyPIPWristDist = this.dist(pinkyPIP, wrist) / palmSize;
    const pinkyTipMCPDist = this.dist(pinkyTip, pinkyMCP) / palmSize;
    const pinkyFolded = (
      (pinkyTipWristDist < pinkyPIPWristDist * (1.15 * sensFactor)) ||
      (pinkyTipMCPDist < 0.85 * sensFactor)
    );

    // --- CONDITION 5: THUMB TUCKED / FOLDED ---
    const thumbTipIndexMCP = this.dist(thumbTip, indexMCP) / palmSize;
    const thumbTipMiddleMCP = this.dist(thumbTip, middleMCP) / palmSize;
    const thumbTipRingMCP = this.dist(thumbTip, ringMCP) / palmSize;
    const thumbTipWrist = this.dist(thumbTip, wrist) / palmSize;
    
    // In peace sign, thumb is across fingers or close to palm
    const thumbTucked = (
      (thumbTipIndexMCP < 1.15 * sensFactor) ||
      (thumbTipMiddleMCP < 1.15 * sensFactor) ||
      (thumbTipRingMCP < 1.25 * sensFactor) ||
      (thumbTipWrist < 1.30 * sensFactor)
    );

    // --- CONDITION 6: V-ANGLE & SEPARATION (Index vs Middle) ---
    const vecIndex = { x: indexTip.x - indexMCP.x, y: indexTip.y - indexMCP.y, z: (indexTip.z || 0) - (indexMCP.z || 0) };
    const vecMiddle = { x: middleTip.x - middleMCP.x, y: middleTip.y - middleMCP.y, z: (middleTip.z || 0) - (middleMCP.z || 0) };
    const vAngleDeg = this.vectorAngle(vecIndex, vecMiddle);
    const fingerTipDistance = this.dist(indexTip, middleTip) / palmSize;

    // Distinct V separation angle (between 6° and 75°) and tip separation
    const hasVSpread = (
      (vAngleDeg >= 6 && vAngleDeg <= 75) ||
      (fingerTipDistance >= 0.18)
    );

    // Aggregate V gesture check
    const isVGesture = indexExtended && middleExtended && ringFolded && pinkyFolded && thumbTucked && hasVSpread;

    // Compute continuous confidence score (0 to 100%)
    let confidence = 0;
    if (isVGesture) {
      const extScore = ((indexStraightness + middleStraightness) / 2) * 40;
      const spreadScore = Math.min(30, (vAngleDeg / 35) * 30);
      const foldScore = 30;
      confidence = Math.min(100, Math.round(extScore + spreadScore + foldScore));
    } else {
      let partial = 0;
      if (indexExtended) partial += 20;
      if (middleExtended) partial += 20;
      if (ringFolded) partial += 15;
      if (pinkyFolded) partial += 15;
      if (thumbTucked) partial += 10;
      confidence = Math.round(partial);
    }

    this.metrics = {
      isVGesture,
      confidence,
      vAngleDeg: Math.round(vAngleDeg),
      handedness,
      orientation,
      indexExtended,
      middleExtended,
      ringFolded,
      pinkyFolded,
      thumbTucked,
      holdProgress: 0
    };

    // --- GESTURE RELEASE DETECTION ---
    if (!isVGesture) {
      this.hasReleasedSinceLastTrigger = true;
      this.gestureStartTime = 0;
      if (this.state !== 'COOLDOWN') {
        this.state = 'HAND_DETECTED';
      }
      this.onHandStatus({
        detected: true,
        state: this.state,
        metrics: this.metrics,
        landmarks: lm
      });
      return;
    }

    // Cooldown lockout
    if (now - this.lastTriggerTime < this.cooldownMs) {
      this.state = 'COOLDOWN';
      this.onHandStatus({
        detected: true,
        state: 'COOLDOWN',
        metrics: this.metrics,
        landmarks: lm
      });
      return;
    }

    // Release guard: holding continuously never fires twice
    if (!this.hasReleasedSinceLastTrigger) {
      this.state = 'WAITING_FOR_RELEASE';
      this.onHandStatus({
        detected: true,
        state: 'WAITING_FOR_RELEASE',
        metrics: this.metrics,
        landmarks: lm
      });
      return;
    }

    // --- GESTURE STABILIZATION & HOLD DURATION ---
    if (this.gestureStartTime === 0) {
      this.gestureStartTime = now;
      this.state = 'V_GESTURE_HOLDING';
    }

    const heldElapsed = now - this.gestureStartTime;
    const progress = Math.min(1.0, heldElapsed / this.holdDurationMs);
    this.metrics.holdProgress = progress;

    if (progress >= 1.0) {
      // Gesture confirmed & held for full duration! TRIGGER!
      this.triggerGesture(now, lm);
    } else {
      this.state = 'V_GESTURE_HOLDING';
      this.onHandStatus({
        detected: true,
        state: 'V_GESTURE_HOLDING',
        metrics: this.metrics,
        landmarks: lm
      });
    }
  }

  /**
   * Fire V-Gesture Trigger Event
   */
  triggerGesture(now, landmarks) {
    this.lastTriggerTime = now;
    this.gestureStartTime = 0;
    this.hasReleasedSinceLastTrigger = false; // Lock until user lowers hand or relaxes fingers!
    this.state = 'TRIGGERED';
    this.metrics.holdProgress = 1.0;

    console.log('[SnapMagic V-Detector] ✌️ Two-Finger V-Sign Confirmed & Activated!');
    
    const eventData = {
      timestamp: now,
      gesture: 'two_finger_v_sign',
      confidence: this.metrics.confidence,
      metrics: { ...this.metrics },
      landmarks
    };

    if (typeof this.onGestureTrigger === 'function') {
      this.onGestureTrigger(eventData);
    }

    this.onHandStatus({
      detected: true,
      state: 'TRIGGERED',
      metrics: this.metrics,
      landmarks
    });
  }

  /**
   * Manual test trigger: allows Testing Lab and manual test buttons to fire
   * gesture trigger events independently of webcam hardware or lighting.
   */
  triggerManual(source = 'manual_test') {
    const now = performance.now();
    this.lastTriggerTime = now;
    this.gestureStartTime = 0;
    this.hasReleasedSinceLastTrigger = true;
    this.state = 'TRIGGERED';
    this.metrics.holdProgress = 1.0;
    this.metrics.confidence = 100;
    this.metrics.isVGesture = true;

    console.log(`[SnapMagic V-Detector] Manual trigger invoked (Source: ${source})`);

    const eventData = {
      timestamp: now,
      gesture: 'two_finger_v_sign',
      confidence: 100,
      source,
      metrics: { ...this.metrics }
    };

    if (typeof this.onGestureTrigger === 'function') {
      this.onGestureTrigger(eventData);
    }

    this.onHandStatus({
      detected: true,
      state: 'TRIGGERED',
      metrics: this.metrics
    });
  }
}

// Make accessible to all content and extension scripts
if (typeof window !== 'undefined') {
  window.VGestureDetector = VGestureDetector;
  window.SnapGestureDetector = VGestureDetector; // Backward compatibility alias
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { VGestureDetector };
}
