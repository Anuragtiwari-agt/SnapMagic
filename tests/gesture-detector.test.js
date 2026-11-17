import { describe, it, expect, beforeEach, vi } from 'vitest';
import { VGestureDetector } from '../content/gesture-detector.js';

describe('VGestureDetector Unit Tests', () => {
  let detector;
  let triggerCallback;

  // Helper to create synthetic 21 3D landmarks
  function createLandmarks({ indexExt = true, middleExt = true, ringFold = true, pinkyFold = true, thumbTuck = true, spread = true }) {
    const lm = Array(21).fill(null).map(() => ({ x: 0.5, y: 0.5, z: 0 }));

    // Wrist
    lm[0] = { x: 0.5, y: 0.85, z: 0 };

    // Index Finger (5, 6, 7, 8)
    lm[5] = { x: 0.47, y: 0.60, z: 0 };
    if (indexExt) {
      lm[6] = { x: 0.45, y: 0.45, z: 0 };
      lm[7] = { x: 0.43, y: 0.32, z: 0 };
      lm[8] = { x: 0.41, y: 0.18, z: 0 }; // Extended upward
    } else {
      lm[6] = { x: 0.47, y: 0.65, z: 0 };
      lm[7] = { x: 0.48, y: 0.70, z: 0 };
      lm[8] = { x: 0.48, y: 0.68, z: 0 }; // Curled in
    }

    // Middle Finger (9, 10, 11, 12)
    lm[9] = { x: 0.53, y: 0.58, z: 0 };
    if (middleExt) {
      lm[10] = { x: 0.55, y: 0.43, z: 0 };
      lm[11] = { x: 0.57, y: 0.30, z: 0 };
      lm[12] = spread ? { x: 0.60, y: 0.16, z: 0 } : { x: 0.43, y: 0.18, z: 0 }; // Extended upward with V divergence
    } else {
      lm[10] = { x: 0.54, y: 0.64, z: 0 };
      lm[11] = { x: 0.55, y: 0.69, z: 0 };
      lm[12] = { x: 0.54, y: 0.67, z: 0 };
    }

    // Ring Finger (13, 14, 15, 16)
    lm[13] = { x: 0.58, y: 0.62, z: 0 };
    if (ringFold) {
      lm[14] = { x: 0.59, y: 0.68, z: 0 };
      lm[15] = { x: 0.58, y: 0.73, z: 0 };
      lm[16] = { x: 0.56, y: 0.70, z: 0 }; // Folded close to palm
    } else {
      lm[14] = { x: 0.61, y: 0.47, z: 0 };
      lm[15] = { x: 0.63, y: 0.35, z: 0 };
      lm[16] = { x: 0.65, y: 0.22, z: 0 }; // Extended
    }

    // Pinky Finger (17, 18, 19, 20)
    lm[17] = { x: 0.63, y: 0.65, z: 0 };
    if (pinkyFold) {
      lm[18] = { x: 0.64, y: 0.70, z: 0 };
      lm[19] = { x: 0.63, y: 0.75, z: 0 };
      lm[20] = { x: 0.61, y: 0.72, z: 0 }; // Folded close to palm
    } else {
      lm[18] = { x: 0.66, y: 0.52, z: 0 };
      lm[19] = { x: 0.68, y: 0.42, z: 0 };
      lm[20] = { x: 0.70, y: 0.30, z: 0 }; // Extended
    }

    // Thumb (1, 2, 3, 4)
    lm[1] = { x: 0.44, y: 0.78, z: 0 };
    lm[2] = { x: 0.41, y: 0.72, z: 0 };
    lm[3] = { x: 0.44, y: 0.68, z: 0 };
    lm[4] = thumbTuck ? { x: 0.50, y: 0.66, z: 0 } : { x: 0.30, y: 0.60, z: 0 }; // Tucked vs sticking out

    return lm;
  }

  beforeEach(() => {
    triggerCallback = vi.fn();
    detector = new VGestureDetector({
      sensitivity: 75,
      holdDuration: 200,
      cooldown: 500,
      onVGesture: triggerCallback
    });
  });

  it('validates a correct Two-Finger V-Sign (peace sign)', () => {
    const validLm = createLandmarks({});
    detector.handleHandResults({
      multiHandLandmarks: [validLm],
      multiHandedness: [{ label: 'Right' }]
    });

    expect(detector.metrics.isVGesture).toBe(true);
    expect(detector.metrics.indexExtended).toBe(true);
    expect(detector.metrics.middleExtended).toBe(true);
    expect(detector.metrics.ringFolded).toBe(true);
    expect(detector.metrics.pinkyFolded).toBe(true);
    expect(detector.metrics.confidence).toBeGreaterThan(60);
  });

  it('rejects an open palm (all 5 fingers extended)', () => {
    const openPalmLm = createLandmarks({ ringFold: false, pinkyFold: false });
    detector.handleHandResults({
      multiHandLandmarks: [openPalmLm],
      multiHandedness: [{ label: 'Right' }]
    });

    expect(detector.metrics.isVGesture).toBe(false);
    expect(detector.metrics.ringFolded).toBe(false);
    expect(detector.metrics.pinkyFolded).toBe(false);
  });

  it('rejects a closed fist (all fingers folded)', () => {
    const fistLm = createLandmarks({ indexExt: false, middleExt: false });
    detector.handleHandResults({
      multiHandLandmarks: [fistLm],
      multiHandedness: [{ label: 'Right' }]
    });

    expect(detector.metrics.isVGesture).toBe(false);
    expect(detector.metrics.indexExtended).toBe(false);
    expect(detector.metrics.middleExtended).toBe(false);
  });

  it('rejects a thumbs-up (only thumb extended, fingers curled)', () => {
    const thumbsUpLm = createLandmarks({ indexExt: false, middleExt: false, thumbTuck: false });
    detector.handleHandResults({
      multiHandLandmarks: [thumbsUpLm],
      multiHandedness: [{ label: 'Right' }]
    });

    expect(detector.metrics.isVGesture).toBe(false);
  });

  it('supports Left-hand recognition with palm normal calculation', () => {
    const leftLm = createLandmarks({});
    detector.handleHandResults({
      multiHandLandmarks: [leftLm],
      multiHandedness: [{ label: 'Left' }]
    });

    expect(detector.metrics.handedness).toBe('Left');
    expect(detector.metrics.isVGesture).toBe(true);
  });

  it('enforces hold duration before triggering', () => {
    const validLm = createLandmarks({});
    
    // First frame: should be HOLDING, not triggered yet
    detector.handleHandResults({
      multiHandLandmarks: [validLm]
    });
    expect(detector.state).toBe('V_GESTURE_HOLDING');
    expect(triggerCallback).not.toHaveBeenCalled();

    // Advance time past hold duration (200ms)
    vi.spyOn(performance, 'now').mockReturnValue(performance.now() + 250);

    detector.handleHandResults({
      multiHandLandmarks: [validLm]
    });
    expect(detector.state).toBe('TRIGGERED');
    expect(triggerCallback).toHaveBeenCalledTimes(1);
  });

  it('prevents multi-triggering while holding gesture continuously (anti-oscillation)', () => {
    const validLm = createLandmarks({});
    vi.spyOn(performance, 'now').mockReturnValue(1000);
    detector.handleHandResults({ multiHandLandmarks: [validLm] });

    vi.spyOn(performance, 'now').mockReturnValue(1250);
    detector.handleHandResults({ multiHandLandmarks: [validLm] });
    expect(triggerCallback).toHaveBeenCalledTimes(1);

    // Keep holding for 2 seconds
    vi.spyOn(performance, 'now').mockReturnValue(2000);
    detector.handleHandResults({ multiHandLandmarks: [validLm] });
    expect(detector.state).toBe('WAITING_FOR_RELEASE');
    expect(triggerCallback).toHaveBeenCalledTimes(1); // STILL 1! Never fires repeatedly!
  });

  it('re-arms trigger only after hand relaxes or leaves view', () => {
    const validLm = createLandmarks({});
    vi.spyOn(performance, 'now').mockReturnValue(1000);
    detector.handleHandResults({ multiHandLandmarks: [validLm] });

    vi.spyOn(performance, 'now').mockReturnValue(1250);
    detector.handleHandResults({ multiHandLandmarks: [validLm] });
    expect(triggerCallback).toHaveBeenCalledTimes(1);

    // Lower hand (no landmarks)
    detector.handleHandResults({ multiHandLandmarks: [] });
    expect(detector.hasReleasedSinceLastTrigger).toBe(true);

    // Advance time past cooldown
    vi.spyOn(performance, 'now').mockReturnValue(2500);

    // Show V sign again
    detector.handleHandResults({ multiHandLandmarks: [validLm] });
    vi.spyOn(performance, 'now').mockReturnValue(2800);
    detector.handleHandResults({ multiHandLandmarks: [validLm] });
    expect(triggerCallback).toHaveBeenCalledTimes(2); // Successfully triggered second time!
  });

  it('allows manual trigger independent of webcam hardware', () => {
    detector.triggerManual('test_runner');
    expect(triggerCallback).toHaveBeenCalledWith(expect.objectContaining({
      source: 'test_runner',
      confidence: 100
    }));
    expect(detector.state).toBe('TRIGGERED');
  });
});
