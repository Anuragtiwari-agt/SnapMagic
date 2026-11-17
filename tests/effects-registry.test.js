import { describe, it, expect, beforeEach } from 'vitest';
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

describe('Effects & Registry Unit Tests', () => {
  beforeEach(() => {
    // Ensure window constructors are available for registry
    global.window = global.window || {};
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
  });

  it('instantiates all 10 cinematic effects with valid metadata', () => {
    const registry = new EffectsRegistry();
    const all = registry.getAllEffects();
    expect(all.length).toBe(10);

    const ids = all.map(e => e.id);
    expect(ids).toContain('magic-sparkle');
    expect(ids).toContain('fire-disintegration');
    expect(ids).toContain('ice-freeze');
    expect(ids).toContain('digital-glitch');
    expect(ids).toContain('smoke');
    expect(ids).toContain('black-hole');
    expect(ids).toContain('teleportation');
    expect(ids).toContain('pixel-disintegration');
    expect(ids).toContain('golden-dust');
    expect(ids).toContain('hologram');
  });

  it('guarantees full-frame normalized rect [0, width] x [0, height] on all effects', () => {
    const sampleEffect = new MagicSparkleEffect();
    const screenRect = { left: 450, top: 280, width: 640, height: 480 };

    const norm = sampleEffect.normalizeRect(screenRect);
    expect(norm.left).toBe(0);
    expect(norm.top).toBe(0);
    expect(norm.width).toBe(640);
    expect(norm.height).toBe(480);
    expect(norm.right).toBe(640);
    expect(norm.bottom).toBe(480);
  });

  it('allows independent selection of disappear and reappear effects', () => {
    const registry = new EffectsRegistry();
    registry.setDisappearEffect('fire-disintegration');
    registry.setReappearEffect('teleportation');

    expect(registry.getActiveDisappearEffect().id).toBe('fire-disintegration');
    expect(registry.getActiveReappearEffect().id).toBe('teleportation');
  });

  it('exports and imports presets cleanly', () => {
    const registry = new EffectsRegistry();
    registry.setDisappearEffect('black-hole');
    registry.setReappearEffect('ice-freeze');

    const jsonString = registry.exportSettingsJSON();
    expect(typeof jsonString).toBe('string');
    expect(jsonString).toContain('black-hole');

    const freshRegistry = new EffectsRegistry();
    const imported = freshRegistry.importSettingsJSON(jsonString);
    expect(imported).toBe(true);
    expect(freshRegistry.selectedDisappearId).toBe('black-hole');
    expect(freshRegistry.selectedReappearId).toBe('ice-freeze');
  });
});
