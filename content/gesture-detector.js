/**
 * SnapMagic - Two-Finger V-Sign (Peace Sign ✌️) Gesture Recognition Engine
 * Utilizes MediaPipe Hand Landmarker to track 21 3D landmarks.
 * Recognizes the V-gesture (extended index & middle, folded ring & pinky, tucked thumb).
 * Supports palm-facing, back-of-hand-facing, and rotated orientations with
 * a hold-to-activate stabilizer and release-before-retrigger state machine.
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
    this.state = 'WAITING_FOR_HAND'; // 'WAITING_FOR_HAND' | 'HAND_DETECTED' | 'V_GESTURE_HOLDING' | 'TRIGGERED' | 'WAITING_FOR_RELEASE' | 'COOLDOWN'
    this.lastTriggerTime = 0;
    this.gestureStartTime = 0;
    this.isHandVisible = false;
    this.hasReleasedSinceLastTrigger = true;

    // Callbacks
    this.onGestureTrigger = options.onGestureTrigger || options.onSnap || (() => {});
    this.onHandStatus = options.onHandStatus || (() => {});
    this.onError = options.onError || (() => {});

    // Metrics for HUD & Test Room
    this.metrics = {
      isVGesture: false,
      holdProgress: 0,
      vAngleDeg: 0,
      indexExtended: false,
      middleExtended: false,
      ringFolded: false,
      pinkyFolded: false,
      thumbTucked: false
    };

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
      this.hasReleasedSinceLastTrigger = true; // Hand lowered resets trigger lock!
      return;
    }

    const lm = results.multiHandLandmarks[0];
    if (!this.isHandVisible) {
      this.isHandVisible = true;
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

    // Sensitivity factor (higher sensitivity allows slightly more relaxed thresholds)
    const sensFactor = this.sensitivity / 75;

    // --- CONDITION 1: INDEX FINGER EXTENDED ---
    // Tip is much farther from wrist than PIP and MCP
    const indexTipWristDist = this.dist(indexTip, wrist) / palmSize;
    const indexPIPWristDist = this.dist(indexPIP, wrist) / palmSize;
    const indexMCPWristDist = this.dist(indexMCP, wrist) / palmSize;
    const indexStraightness = this.dist(indexMCP, indexTip) / (this.dist(indexMCP, indexPIP) + this.dist(indexPIP, indexDIP) + this.dist(indexDIP, indexTip));
    const indexExtended = (indexTipWristDist > indexPIPWristDist * 1.1) && (indexTipWristDist > 1.25 / sensFactor) && (indexStraightness > 0.82);

    // --- CONDITION 2: MIDDLE FINGER EXTENDED ---
    const middleTipWristDist = this.dist(middleTip, wrist) / palmSize;
    const middlePIPWristDist = this.dist(middlePIP, wrist) / palmSize;
    const middleStraightness = this.dist(middleMCP, middleTip) / (this.dist(middleMCP, middlePIP) + this.dist(middlePIP, middleDIP) + this.dist(middleDIP, middleTip));
    const middleExtended = (middleTipWristDist > middlePIPWristDist * 1.1) && (middleTipWristDist > 1.25 / sensFactor) && (middleStraightness > 0.82);

    // --- CONDITION 3: RING FINGER FOLDED ---
    // In folded state, tip curls back towards palm/wrist: tip is closer to wrist/MCP than PIP is
    const ringTipWristDist = this.dist(ringTip, wrist) / palmSize;
    const ringPIPWristDist = this.dist(ringPIP, wrist) / palmSize;
    const ringTipMCPDist = this.dist(ringTip, ringMCP) / palmSize;
    const ringFolded = (ringTipWristDist < ringPIPWristDist * 1.08) || (ringTipMCPDist < 0.75 * sensFactor);

    // --- CONDITION 4: PINKY FINGER FOLDED ---
    const pinkyTipWristDist = this.dist(pinkyTip, wrist) / palmSize;
    const pinkyPIPWristDist = this.dist(pinkyPIP, wrist) / palmSize;
    const pinkyTipMCPDist = this.dist(pinkyTip, pinkyMCP) / palmSize;
    const pinkyFolded = (pinkyTipWristDist < pinkyPIPWristDist * 1.08) || (pinkyTipMCPDist < 0.75 * sensFactor);

    // --- CONDITION 5: THUMB TUCKED / FOLDED ---
    // Thumb should NOT be sticking straight out (which would make it a 3-finger or L-sign)
    const thumbTipRingDist = this.dist(thumbTip, ringMCP) / palmSize;
    const thumbTipMiddleDist = this.dist(thumbTip, middleMCP) / palmSize;
    const thumbTipWristDist = this.dist(thumbTip, wrist) / palmSize;
    // Thumb is considered tucked if close to palm/fingers or not excessively extended
    const thumbTucked = (thumbTipRingDist < 1.1 * sensFactor) || (thumbTipMiddleDist < 1.0 * sensFactor) || (thumbTipWristDist < 1.15 * sensFactor);

    // --- CONDITION 6: V-ANGLE & SEPARATION (Index vs Middle) ---
    // Vector from MCP to Tip for index and middle
    const vecIndex = { x: indexTip.x - indexMCP.x, y: indexTip.y - indexMCP.y, z: (indexTip.z || 0) - (indexMCP.z || 0) };
    const vecMiddle = { x: middleTip.x - middleMCP.x, y: middleTip.y - middleMCP.y, z: (middleTip.z || 0) - (middleMCP.z || 0) };
    const vAngleDeg = this.vectorAngle(vecIndex, vecMiddle);
    const fingerTipDistance = this.dist(indexTip, middleTip) / palmSize;

    // A valid V gesture has distinct divergence angle (between ~10° and ~60°) and tips separated
    const hasVSpread = (vAngleDeg >= 8 && vAngleDeg <= 65) || (fingerTipDistance >= 0.22);

    // --- AGGREGATE V-GESTURE VALIDITY ---
    const isVGesture = indexExtended && middleExtended && ringFolded && pinkyFolded && thumbTucked && hasVSpread;

    this.metrics = {
      isVGesture,
      vAngleDeg: Math.round(vAngleDeg),
      indexExtended,
      middleExtended,
      ringFolded,
      pinkyFolded,
      thumbTucked,
      holdProgress: 0
    };

    // --- GESTURE RELEASE DETECTION ---
    // If user relaxes the V gesture, mark as released so next V gesture can trigger!
    if (!isVGesture) {
      this.hasReleasedSinceLastTrigger = true;
      this.gestureStartTime = 0;
      if (this.state !== 'COOLDOWN') {
        this.state = 'HAND_DETECTED';
      }
      this.onHandStatus({ detected: true, state: this.state, metrics: this.metrics, landmarks: lm });
      return;
    }

    // Check cooldown period
    if (now - this.lastTriggerTime < this.cooldownMs) {
      this.state = 'COOLDOWN';
      this.onHandStatus({ detected: true, state: 'COOLDOWN', metrics: this.metrics, landmarks: lm });
      return;
    }

    // Must have released hand since last trigger to prevent rapid repeated firing
    if (!this.hasReleasedSinceLastTrigger) {
      this.state = 'WAITING_FOR_RELEASE';
      this.onHandStatus({ detected: true, state: 'WAITING_FOR_RELEASE', metrics: this.metrics, landmarks: lm });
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
      this.onHandStatus({ detected: true, state: 'V_GESTURE_HOLDING', metrics: this.metrics, landmarks: lm });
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
    
    this.onGestureTrigger({
      timestamp: now,
      gesture: 'two_finger_v_sign',
      sensitivity: this.sensitivity,
      landmarks
    });

    this.onHandStatus({ detected: true, state: 'TRIGGERED', metrics: this.metrics, landmarks });
  }
}

// Make accessible to all content and extension scripts
window.VGestureDetector = VGestureDetector;
window.SnapGestureDetector = VGestureDetector; // Alias for backward compatibility
