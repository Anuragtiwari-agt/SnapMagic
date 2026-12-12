/**
 * SnapMagic - Effects Registry & Module Loader
 * Central registry managing all standard and custom effects,
 * independent selection for disappear and reappear, favorites, and settings import/export.
 */

class EffectsRegistry {
  constructor() {
    this.effects = new Map();
    this.selectedDisappearId = 'magic-sparkle';
    this.selectedReappearId = 'magic-sparkle';
    this.favorites = ['magic-sparkle', 'fire-disintegration', 'teleportation'];
    this.customSettingsMap = {};

    this.registerStandardEffects();
  }

  registerStandardEffects() {
    const list = [
      new window.MagicSparkleEffect(),
      new window.FireDisintegrationEffect(),
      new window.IceFreezeEffect(),
      new window.DigitalGlitchEffect(),
      new window.SmokeEffect(),
      new window.BlackHoleEffect(),
      new window.TeleportationEffect(),
      new window.PixelDisintegrationEffect(),
      new window.GoldenDustEffect(),
      new window.HologramEffect()
    ];

    list.forEach(effect => {
      this.effects.set(effect.id, effect);
    });
  }

  registerCustomEffect(effectInstance) {
    if (!effectInstance || !effectInstance.id) return false;
    this.effects.set(effectInstance.id, effectInstance);
    return true;
  }

  getEffect(id) {
    return this.effects.get(id) || this.effects.get('magic-sparkle');
  }

  getAllEffects() {
    return Array.from(this.effects.values());
  }

  getCategories() {
    const cats = new Set(['All', 'Favorites']);
    for (const effect of this.effects.values()) {
      cats.add(effect.category);
    }
    return Array.from(cats);
  }

  getActiveDisappearEffect() {
    return this.getEffect(this.selectedDisappearId);
  }

  getActiveReappearEffect() {
    return this.getEffect(this.selectedReappearId);
  }

  setDisappearEffect(id) {
    if (this.effects.has(id)) {
      this.selectedDisappearId = id;
      this.saveToStorage();
    }
  }

  setReappearEffect(id) {
    if (this.effects.has(id)) {
      this.selectedReappearId = id;
      this.saveToStorage();
    }
  }

  isFavorite(id) {
    return this.favorites.includes(id);
  }

  toggleFavorite(id) {
    const idx = this.favorites.indexOf(id);
    if (idx >= 0) {
      this.favorites.splice(idx, 1);
    } else {
      this.favorites.push(id);
    }
    this.saveToStorage();
    return this.isFavorite(id);
  }

  updateEffectSettings(id, newSettings) {
    const effect = this.effects.get(id);
    if (effect) {
      effect.updateSettings(newSettings);
      this.customSettingsMap[id] = { ...(this.customSettingsMap[id] || {}), ...newSettings };
      this.saveToStorage();
    }
  }

  resetEffectSettings(id) {
    const effect = this.effects.get(id);
    if (effect) {
      effect.resetSettings();
      delete this.customSettingsMap[id];
      this.saveToStorage();
    }
  }

  // --- Export and Import Configurations ---
  exportConfiguration() {
    const payload = {
      version: '1.0',
      timestamp: new Date().toISOString(),
      selectedDisappearId: this.selectedDisappearId,
      selectedReappearId: this.selectedReappearId,
      favorites: this.favorites,
      customSettingsMap: this.customSettingsMap
    };
    return JSON.stringify(payload, null, 2);
  }

  exportSettingsJSON() {
    return this.exportConfiguration();
  }

  importConfiguration(jsonStr) {
    try {
      const data = typeof jsonStr === 'string' ? JSON.parse(jsonStr) : jsonStr;
      if (data.selectedDisappearId && this.effects.has(data.selectedDisappearId)) {
        this.selectedDisappearId = data.selectedDisappearId;
      }
      if (data.selectedReappearId && this.effects.has(data.selectedReappearId)) {
        this.selectedReappearId = data.selectedReappearId;
      }
      if (Array.isArray(data.favorites)) {
        this.favorites = data.favorites;
      }
      if (data.customSettingsMap) {
        this.customSettingsMap = data.customSettingsMap;
        for (const [id, settings] of Object.entries(this.customSettingsMap)) {
          const effect = this.effects.get(id);
          if (effect) effect.updateSettings(settings);
        }
      }
      this.saveToStorage();
      return { success: true };
    } catch (err) {
      console.error('[SnapMagic Registry] Error importing config:', err);
      return { success: false, error: err.message };
    }
  }

  importSettingsJSON(jsonStr) {
    return this.importConfiguration(jsonStr).success;
  }

  // --- Chrome Storage Sync ---
  async loadFromStorage() {
    try {
      if (typeof chrome === 'undefined' || !chrome.storage || !chrome.storage.sync) return;
      const stored = await chrome.storage.sync.get([
        'selectedDisappearEffect',
        'selectedReappearEffect',
        'effectsFavorites',
        'effectsCustomSettings'
      ]);

      if (stored.selectedDisappearEffect && this.effects.has(stored.selectedDisappearEffect)) {
        this.selectedDisappearId = stored.selectedDisappearEffect;
      }
      if (stored.selectedReappearEffect && this.effects.has(stored.selectedReappearEffect)) {
        this.selectedReappearId = stored.selectedReappearEffect;
      }
      if (Array.isArray(stored.effectsFavorites)) {
        this.favorites = stored.effectsFavorites;
      }
      if (stored.effectsCustomSettings) {
        this.customSettingsMap = stored.effectsCustomSettings;
        for (const [id, settings] of Object.entries(this.customSettingsMap)) {
          const effect = this.effects.get(id);
          if (effect) effect.updateSettings(settings);
        }
      }
    } catch (err) {
      console.warn('[SnapMagic Registry] Could not load from storage:', err);
    }
  }

  async saveToStorage() {
    try {
      if (typeof chrome === 'undefined' || !chrome.storage || !chrome.storage.sync) return;
      await chrome.storage.sync.set({
        selectedDisappearEffect: this.selectedDisappearId,
        selectedReappearEffect: this.selectedReappearId,
        effectsFavorites: this.favorites,
        effectsCustomSettings: this.customSettingsMap
      });
    } catch (err) {
      console.warn('[SnapMagic Registry] Could not save to storage:', err);
    }
  }
}

if (typeof window !== 'undefined') {
  window.EffectsRegistry = EffectsRegistry;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { EffectsRegistry };
}
