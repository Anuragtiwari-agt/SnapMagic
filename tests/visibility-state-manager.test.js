import { describe, it, expect, beforeEach, vi } from 'vitest';
import { VisibilityState, VisibilityStateManager } from '../content/visibility-state-manager.js';

describe('VisibilityStateManager Unit Tests', () => {
  let manager;
  let mockParticles;
  let mockAudio;
  let mockAdapter;
  let stateChanges;

  beforeEach(() => {
    stateChanges = [];
    mockParticles = {
      startDisappear: vi.fn((video, onComplete) => onComplete && onComplete()),
      startReappear: vi.fn((video, onComplete) => onComplete && onComplete()),
      stop: vi.fn()
    };
    mockAudio = {
      playDisappear: vi.fn(),
      playReappear: vi.fn()
    };
    mockAdapter = {
      hideLocalVideo: vi.fn(),
      restoreLocalVideo: vi.fn()
    };

    manager = new VisibilityStateManager({
      particles: mockParticles,
      audio: mockAudio,
      adapter: mockAdapter,
      onStateChange: (state) => stateChanges.push(state)
    });
    manager.setElements({ style: {} }, { appendChild: vi.fn() });
  });

  it('initializes in VISIBLE state', () => {
    expect(manager.getState()).toBe(VisibilityState.VISIBLE);
    expect(manager.canDisappear()).toBe(true);
    expect(manager.canReappear()).toBe(false);
  });

  it('transitions VISIBLE -> DISAPPEARING -> HIDDEN on disappear()', () => {
    const success = manager.disappear('test_gesture', 'magic-sparkle');
    expect(success).toBe(true);
    expect(mockAudio.playDisappear).toHaveBeenCalledWith('magic-sparkle');
    expect(mockParticles.startDisappear).toHaveBeenCalled();
    expect(mockAdapter.hideLocalVideo).toHaveBeenCalled();
    expect(manager.getState()).toBe(VisibilityState.HIDDEN);
    expect(stateChanges).toEqual([VisibilityState.DISAPPEARING, VisibilityState.HIDDEN]);
  });

  it('rejects duplicate disappear calls when already disappearing or hidden', () => {
    manager.disappear('first');
    expect(manager.getState()).toBe(VisibilityState.HIDDEN);

    const secondTry = manager.disappear('second');
    expect(secondTry).toBe(false);
    expect(manager.getState()).toBe(VisibilityState.HIDDEN);
  });

  it('transitions HIDDEN -> REAPPEARING -> VISIBLE on reappear()', () => {
    manager.disappear('setup');
    expect(manager.getState()).toBe(VisibilityState.HIDDEN);

    const success = manager.reappear('test_gesture', 'magic-sparkle');
    expect(success).toBe(true);
    expect(mockAudio.playReappear).toHaveBeenCalledWith('magic-sparkle');
    expect(mockParticles.startReappear).toHaveBeenCalled();
    expect(mockAdapter.restoreLocalVideo).toHaveBeenCalled();
    expect(manager.getState()).toBe(VisibilityState.VISIBLE);
  });

  it('rejects reappear when already visible', () => {
    const tryReappear = manager.reappear('invalid');
    expect(tryReappear).toBe(false);
    expect(manager.getState()).toBe(VisibilityState.VISIBLE);
  });

  it('executes emergency restore immediately from any state', () => {
    manager.state = VisibilityState.DISAPPEARING;
    manager.emergencyRestore('panic_button');

    expect(mockParticles.stop).toHaveBeenCalled();
    expect(mockAdapter.restoreLocalVideo).toHaveBeenCalled();
    expect(manager.getState()).toBe(VisibilityState.VISIBLE);
  });

  it('auto-recovers from ERROR state to VISIBLE', async () => {
    vi.useFakeTimers();
    manager.handleError('Simulated GPU crash', new Error('WebGL context lost'));
    expect(manager.getState()).toBe(VisibilityState.ERROR);

    vi.advanceTimersByTime(2600);
    expect(manager.getState()).toBe(VisibilityState.VISIBLE);
    vi.useRealTimers();
  });
});
