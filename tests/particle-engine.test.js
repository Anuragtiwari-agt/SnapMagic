// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { MagicParticleEngine } from '../content/particle-engine.js';
import { BaseMagicEffect } from '../effects/base-effect.js';
import { MagicSparkleEffect } from '../effects/magic-sparkle.js';
import { FireDisintegrationEffect } from '../effects/fire-disintegration.js';
import { IceFreezeEffect } from '../effects/ice-freeze.js';
import { DigitalGlitchEffect } from '../effects/digital-glitch.js';
import { SmokeEffect } from '../effects/smoke.js';
import { BlackHoleEffect } from '../effects/black-hole.js';
import { TeleportationEffect } from '../effects/teleportation.js';
import { PixelDisintegrationEffect } from '../effects/pixel-disintegration.js';
import { GoldenDustEffect } from '../effects/golden-dust.js';
import { HologramEffect } from '../effects/hologram.js';
import { EffectsRegistry } from '../effects/effects-registry.js';

function createMockCtx() {
  const grad = { addColorStop: vi.fn() };
  return {
    save: vi.fn(),
    restore: vi.fn(),
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    scale: vi.fn(),
    createRadialGradient: vi.fn(() => grad),
    createLinearGradient: vi.fn(() => grad),
    fillStyle: '#fff',
    strokeStyle: '#fff',
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    lineWidth: 1
  };
}

describe('MagicParticleEngine & Canvas Rendering Sample Test Cases', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    global.window = window;
    window.BaseMagicEffect = BaseMagicEffect;
    window.MagicSparkleEffect = MagicSparkleEffect;
    window.FireDisintegrationEffect = FireDisintegrationEffect;
    window.IceFreezeEffect = IceFreezeEffect;
    window.DigitalGlitchEffect = DigitalGlitchEffect;
    window.SmokeEffect = SmokeEffect;
    window.BlackHoleEffect = BlackHoleEffect;
    window.TeleportationEffect = TeleportationEffect;
    window.PixelDisintegrationEffect = PixelDisintegrationEffect;
    window.GoldenDustEffect = GoldenDustEffect;
    window.HologramEffect = HologramEffect;
    window.EffectsRegistry = EffectsRegistry;

    HTMLCanvasElement.prototype.getContext = vi.fn(() => createMockCtx());
  });

  it('TC-PE-01: attaches canvas with full-frame inset positioning and z-index above disguise badge', () => {
    const container = document.createElement('div');
    Object.defineProperty(container, 'clientWidth', { value: 640, configurable: true });
    Object.defineProperty(container, 'clientHeight', { value: 360, configurable: true });
    const video = document.createElement('video');
    container.appendChild(video);
    document.body.appendChild(container);

    const engine = new MagicParticleEngine();
    engine.attachCanvas(container, video);

    expect(engine.canvas).not.toBeNull();
    expect(engine.canvas.style.position).toBe('absolute');
    expect(engine.canvas.style.width).toBe('100%');
    expect(engine.canvas.style.height).toBe('100%');
    expect(engine.canvas.style.pointerEvents).toBe('none');
    expect(engine.canvas.style.zIndex).toBe('10000');
  });

  it('TC-PE-02: computes normalized local drawRect starting at (0,0) regardless of screen offsets', () => {
    const container = document.createElement('div');
    Object.defineProperty(container, 'clientWidth', { value: 800, configurable: true });
    Object.defineProperty(container, 'clientHeight', { value: 450, configurable: true });
    document.body.appendChild(container);

    const engine = new MagicParticleEngine();
    engine.attachCanvas(container);
    const drawRect = engine.getDrawRect();

    expect(drawRect).toEqual({
      left: 0,
      top: 0,
      width: 800,
      height: 450,
      right: 800,
      bottom: 450
    });
  });

  it('TC-PE-03: runs initialize, playDisappear, playAppear, and cleanup cleanly for all 10 effects', () => {
    const registry = new EffectsRegistry();
    const mockCanvas = document.createElement('canvas');
    mockCanvas.width = 640;
    mockCanvas.height = 360;
    const mockCtx = createMockCtx();

    for (const fx of registry.getAllEffects()) {
      expect(() => {
        fx.initialize(mockCanvas, mockCtx);
        fx.playDisappear({ left: 200, top: 100, width: 640, height: 360 });
        fx.cleanup();
        fx.playAppear({ left: 200, top: 100, width: 640, height: 360 });
        fx.cleanup();
      }, `Effect ${fx.id} failed lifecycle`).not.toThrow();
    }
  });
});
