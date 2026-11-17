import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('Manifest V3 & Browser Integration Validation', () => {
  const manifestPath = path.resolve(__dirname, '../manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

  it('declares manifest_version 3', () => {
    expect(manifest.manifest_version).toBe(3);
    expect(manifest.name).toContain('SnapMagic');
    expect(manifest.version).toBeDefined();
  });

  it('configures MAIN-world camera interceptor at document_start', () => {
    const mainScript = manifest.content_scripts.find(cs => cs.world === 'MAIN');
    expect(mainScript).toBeDefined();
    expect(mainScript.run_at).toBe('document_start');
    expect(mainScript.js).toContain('content/camera-interceptor.js');
    expect(mainScript.matches).toContain('https://meet.google.com/*');
    expect(mainScript.matches).toContain('https://teams.microsoft.com/*');
  });

  it('configures isolated-world coordinator content scripts', () => {
    const isolatedScript = manifest.content_scripts.find(cs => !cs.world || cs.world === 'ISOLATED');
    expect(isolatedScript).toBeDefined();
    expect(isolatedScript.js).toContain('content/content.js');
    expect(isolatedScript.js).toContain('content/gesture-detector.js');
    expect(isolatedScript.js).toContain('content/visibility-state-manager.js');
    expect(isolatedScript.js).toContain('content/particle-engine.js');
    expect(isolatedScript.js).toContain('content/platform-adapters.js');
  });

  it('has all declared icon files present on disk', () => {
    for (const [size, relPath] of Object.entries(manifest.icons)) {
      const fullPath = path.resolve(__dirname, '..', relPath);
      expect(fs.existsSync(fullPath), `Icon ${size} at ${relPath} must exist`).toBe(true);
    }
  });

  it('exposes required web accessible resources', () => {
    const war = manifest.web_accessible_resources;
    expect(war).toBeDefined();
    expect(war.length).toBeGreaterThan(0);
    const resources = war[0].resources;
    expect(resources).toContain('lib/mediapipe/*');
    expect(resources).toContain('content/*');
    expect(resources).toContain('test-lab/*');
  });

  it('has valid keyboard shortcut commands configured', () => {
    expect(manifest.commands).toBeDefined();
    expect(manifest.commands['disappear-trigger']).toBeDefined();
    expect(manifest.commands['reappear-trigger']).toBeDefined();
    expect(manifest.commands['toggle-detection']).toBeDefined();
  });
});
