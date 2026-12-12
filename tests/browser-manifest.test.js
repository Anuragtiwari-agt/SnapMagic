import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('Manifest V3 & Single Admin Architecture Validation', () => {
  const rootDir = path.resolve(__dirname, '..');
  const manifestPath = path.join(rootDir, 'manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

  it('declares manifest_version 3 and single options_page', () => {
    expect(manifest.manifest_version).toBe(3);
    expect(manifest.name).toContain('SnapMagic');
    expect(manifest.version).toBeDefined();
    expect(manifest.options_page).toBe('admin/admin.html');
    expect(fs.existsSync(path.join(rootDir, 'admin/admin.html'))).toBe(true);
  });

  it('does not include redundant multi-admin pages or gesture modules', () => {
    const legacyPages = [
      'studio/studio.html',
      'test-lab/test-lab.html',
      'test-room/test-room.html',
      'onboarding/onboarding.html',
      'content/gesture-detector.js'
    ];
    for (const rel of legacyPages) {
      expect(fs.existsSync(path.join(rootDir, rel)), `${rel} should be removed`).toBe(false);
    }
  });

  it('configures MAIN-world camera interceptor at document_start', () => {
    const mainScript = manifest.content_scripts.find(cs => cs.world === 'MAIN');
    expect(mainScript).toBeDefined();
    expect(mainScript.run_at).toBe('document_start');
    expect(mainScript.js).toContain('content/camera-interceptor.js');
    expect(mainScript.matches).toContain('https://meet.google.com/*');
    expect(mainScript.matches).toContain('https://teams.microsoft.com/*');
  });

  it('configures isolated-world button-controlled coordinator without MediaPipe or gesture scripts', () => {
    const isolatedScript = manifest.content_scripts.find(cs => !cs.world || cs.world === 'ISOLATED');
    expect(isolatedScript).toBeDefined();
    expect(isolatedScript.js).toContain('content/content.js');
    expect(isolatedScript.js).toContain('content/visibility-state-manager.js');
    expect(isolatedScript.js).toContain('content/particle-engine.js');
    expect(isolatedScript.js).toContain('content/platform-adapters.js');
    expect(isolatedScript.js).not.toContain('content/gesture-detector.js');
    expect(isolatedScript.js).not.toContain('lib/mediapipe/hands.js');
  });

  it('has all declared icon files present on disk', () => {
    for (const [size, relPath] of Object.entries(manifest.icons)) {
      const fullPath = path.join(rootDir, relPath);
      expect(fs.existsSync(fullPath), `Icon ${size} at ${relPath} must exist`).toBe(true);
    }
  });

  it('exposes admin/* and required web accessible resources without mediapipe', () => {
    const war = manifest.web_accessible_resources;
    expect(war).toBeDefined();
    expect(war.length).toBeGreaterThan(0);
    const resources = war[0].resources;
    expect(resources).toContain('admin/*');
    expect(resources).toContain('content/*');
    expect(resources).not.toContain('lib/mediapipe/*');
  });

  it('has valid button/hotkey commands configured', () => {
    expect(manifest.commands).toBeDefined();
    expect(manifest.commands['disappear-trigger']).toBeDefined();
    expect(manifest.commands['reappear-trigger']).toBeDefined();
    expect(manifest.commands['toggle-disguise']).toBeDefined();
  });
});
