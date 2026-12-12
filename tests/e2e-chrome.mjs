/**
 * SnapMagic - Real Google Chrome Extension E2E Test Runner
 * Launches real Chrome with the unpacked extension and fake webcam/mic streams,
 * verifying Popup, unified Admin Page, Google Meet & MS Teams floating buttons,
 * local masking, audio preservation, and outgoing WebRTC canvas stream transformation.
 */

import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const EXTENSION_DIR = path.resolve(__dirname, '..');

const results = [];

async function runCase(id, name, fn) {
  const start = Date.now();
  try {
    await fn();
    const ms = Date.now() - start;
    console.log(`  [PASS] ${id}: ${name} (${ms}ms)`);
    results.push({ id, name, status: 'PASS', ms });
  } catch (err) {
    const ms = Date.now() - start;
    console.error(`  [FAIL] ${id}: ${name} (${ms}ms)\n   -> ${err.stack || err.message}`);
    results.push({ id, name, status: 'FAIL', ms, error: err.message });
  }
}

function createMockMeetingHtml(platform) {
  const isTeams = platform === 'teams';
  const tileAttr = isTeams ? 'data-cid="roster-me"' : 'data-self-name="You"';
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${isTeams ? 'Microsoft Teams' : 'Google Meet'} - SnapMagic E2E Call</title>
  <style>
    body { margin: 0; background: #111; color: #fff; font-family: sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; }
    .tile-wrap {
      position: relative;
      width: 640px;
      height: 360px;
      overflow: hidden;
      border-radius: 12px;
      background: #222;
    }
    .mirror-inner {
      position: relative;
      width: 100%;
      height: 100%;
      transform: scaleX(-1);
    }
    video {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .meet-overlay-bar {
      position: absolute;
      top: 0; left: 0; right: 0; height: 40px;
      pointer-events: auto;
      z-index: 200;
    }
  </style>
</head>
<body>
  <div class="tile-wrap" ${tileAttr} id="self-tile">
    <div class="mirror-inner">
      <video id="call-video" autoplay playsinline muted></video>
    </div>
    <div class="meet-overlay-bar"></div>
  </div>
  <script>
    window.__e2eMedia = { stream: null, audioTracks: 0, videoTracks: 0 };
    (async () => {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 360 }, audio: true });
      window.__e2eMedia.stream = stream;
      window.__e2eMedia.audioTracks = stream.getAudioTracks().length;
      window.__e2eMedia.videoTracks = stream.getVideoTracks().length;
      const v = document.getElementById('call-video');
      v.srcObject = stream;
      await v.play();
    })();
    window.sampleCenterPixel = function() {
      const v = document.getElementById('call-video');
      if (!v || v.readyState < 2 || !v.videoWidth) return null;
      const c = document.createElement('canvas');
      c.width = 64;
      c.height = 36;
      const ctx = c.getContext('2d');
      ctx.drawImage(v, 0, 0, 64, 36);
      const corner = ctx.getImageData(2, 2, 1, 1).data;
      return { r: corner[0], g: corner[1], b: corner[2] };
    };
  </script>
</body>
</html>`;
}

async function main() {
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'snapmagic-e2e-'));
  console.log(`\nLaunching Playwright Chromium with SnapMagic extension...\nExtension: ${EXTENSION_DIR}`);

  const context = await chromium.launchPersistentContext(userDataDir, {
    channel: 'chromium',
    headless: true,
    args: [
      '--headless=new',
      `--disable-extensions-except=${EXTENSION_DIR}`,
      `--load-extension=${EXTENSION_DIR}`,
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
      '--no-sandbox'
    ],
    viewport: { width: 1280, height: 800 }
  });

  try {
    // Route simulated Google Meet and Microsoft Teams URLs
    await context.route('https://meet.google.com/snapmagic-e2e-call', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: createMockMeetingHtml('meet')
      });
    });

    await context.route('https://teams.microsoft.com/snapmagic-e2e-call', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: createMockMeetingHtml('teams')
      });
    });

    let extensionId = null;

    await runCase('E2E-01', 'Manifest V3 extension & background service worker boot', async () => {
      let [sw] = context.serviceWorkers();
      if (!sw) {
        sw = await context.waitForEvent('serviceworker', { timeout: 10000 });
      }
      const swUrl = sw.url();
      const match = swUrl.match(/chrome-extension:\/\/([^/]+)\//);
      assert.ok(match && match[1], `Invalid service worker URL: ${swUrl}`);
      extensionId = match[1];
    });

    await runCase('E2E-02', 'Popup renders button controls, single Admin launcher, and preview with zero errors', async () => {
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', err => errors.push(err.message));

      await page.goto(`chrome-extension://${extensionId}/popup/popup.html`, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#btn-live-disappear');
      await page.waitForSelector('#btn-live-reappear');
      await page.waitForSelector('#btn-emergency-restore');
      await page.waitForSelector('#btn-open-admin');

      const adminButtonsCount = await page.locator('footer button').count();
      assert.equal(adminButtonsCount, 1, 'Footer should contain exactly ONE Admin launcher button');

      // Test local popup preview animation button
      await page.click('#btn-preview-disappear');
      await page.waitForTimeout(200);
      const avatarHidden = await page.locator('#preview-avatar.hidden').count();
      assert.equal(avatarHidden, 1, 'Popup preview avatar should hide when clicking Preview Disappear');
      await page.click('#btn-preview-reappear');

      assert.deepEqual(errors, [], `Popup runtime errors: ${errors.join('; ')}`);
      await page.close();
    });

    await runCase('E2E-03', 'Unified Admin page: Webcam disappear/reappear, Settings sync & 10-effect diagnostics', async () => {
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', err => errors.push(err.message));

      await page.goto(`chrome-extension://${extensionId}/admin/admin.html`, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#effects-grid .effect-card');
      const cardCount = await page.locator('#effects-grid .effect-card').count();
      assert.equal(cardCount, 10, 'Admin Effects Studio must display all 10 effects');

      // Switch stage to Live Webcam mode (fake camera stream)
      await page.click('#btn-use-camera');
      await page.waitForFunction(() => {
        const v = document.getElementById('stage-camera-feed');
        return v && v.style.display === 'block' && v.readyState >= 2 && v.videoWidth > 0;
      }, { timeout: 8000 });

      // Click Disappear in Admin stage -> webcam video must hide and disguise overlay appear
      await page.click('#btn-stage-disappear');
      await page.waitForSelector('#stage-camera-feed.hidden', { timeout: 6000 });
      await page.waitForSelector('#stage-disguise-overlay.visible', { timeout: 6000 });

      // Click Reappear -> webcam returns
      await page.click('#btn-stage-reappear');
      await page.waitForFunction(() => {
        const v = document.getElementById('stage-camera-feed');
        const d = document.getElementById('stage-disguise-overlay');
        return v && !v.classList.contains('hidden') && d && !d.classList.contains('visible');
      }, { timeout: 6000 });

      // Test Diagnostics tab & 10-effect sequential suite
      await page.click('.admin-tab[data-tab="tab-diagnostics"]');
      await page.click('#btn-test-all-effects');
      await page.waitForFunction(() => {
        const b = document.getElementById('benchmark-badge');
        return b && b.textContent.includes('10/10 Passed');
      }, { timeout: 5000 });

      assert.deepEqual(errors, [], `Admin page runtime errors: ${errors.join('; ')}`);
      await page.close();
    });

    await runCase('E2E-04', 'Google Meet simulation: floating button unobstructed, clickable, hides local & outgoing video, preserves audio', async () => {
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', err => errors.push(err.message));

      await page.goto('https://meet.google.com/snapmagic-e2e-call', { waitUntil: 'domcontentloaded' });

      // Wait for fake stream & MAIN-world srcObject hook tagging + HUD pill
      await page.waitForFunction(() => {
        const v = document.getElementById('call-video');
        return v && v.readyState >= 2 && v.getAttribute('data-snapmagic-local') === 'true' && window.__e2eMedia?.videoTracks === 1;
      }, { timeout: 10000 });

      const hudPill = page.locator('.snapmagic-hud-pill');
      await hudPill.waitFor({ state: 'visible', timeout: 6000 });

      // Verify floating button bar is NOT clipped offscreen
      const box = await hudPill.boundingBox();
      assert.ok(box && box.width > 120 && box.x > 0 && box.x + box.width < 1280, `HUD bar clipped or malformed: ${JSON.stringify(box)}`);

      const toggleBtn = page.locator('#snapmagic-hud-toggle-btn');
      assert.ok((await toggleBtn.textContent()).includes('Disappear'), 'Initial HUD button should read Disappear');

      // Sample pixel from outgoing canvas stream BEFORE clicking Disappear
      const pixelBefore = await page.evaluate(() => window.sampleCenterPixel());
      assert.ok(pixelBefore !== null, 'Should capture frame pixel from intercepted outgoing stream');

      // Click the in-call Disappear button
      await toggleBtn.click();

      // Wait for transition to HIDDEN
      await page.waitForFunction(() => {
        const btn = document.getElementById('snapmagic-hud-toggle-btn');
        const badge = document.querySelector('.snapmagic-hidden-badge');
        const v = document.getElementById('call-video');
        return btn && btn.textContent.includes('Reappear') &&
               badge && getComputedStyle(badge).display !== 'none' &&
               v && getComputedStyle(v).opacity === '0';
      }, { timeout: 6000 });

      // Verify outgoing canvas stream transformed to dark obsidian disguise background (#050507 - #151622 at corner)
      await page.waitForTimeout(200);
      const pixelHidden = await page.evaluate(() => window.sampleCenterPixel());
      assert.ok(pixelHidden && pixelHidden.r < 35 && pixelHidden.g < 35 && pixelHidden.b < 45,
        `Outgoing video corner pixel should be dark disguise, got ${JSON.stringify(pixelHidden)}`);

      // Verify microphone audio track stayed live and enabled
      const audioLive = await page.evaluate(() => {
        const tracks = window.__e2eMedia.stream.getAudioTracks();
        return tracks.length === 1 && tracks[0].readyState === 'live' && tracks[0].enabled === true;
      });
      assert.equal(audioLive, true, 'Original audio track must remain live and unmuted while disguised');

      // Click Reappear button on the call
      await toggleBtn.click();
      await page.waitForFunction(() => {
        const btn = document.getElementById('snapmagic-hud-toggle-btn');
        const v = document.getElementById('call-video');
        const badge = document.querySelector('.snapmagic-hidden-badge');
        return btn && btn.textContent.includes('Disappear') &&
               v && !v.hasAttribute('data-snapmagic-hidden') &&
               (!badge || badge.style.display === 'none');
      }, { timeout: 6000 });

      // Test Emergency Restore button while hidden
      await toggleBtn.click();
      await page.waitForSelector('#snapmagic-hud-toggle-btn.is-hidden', { timeout: 6000 });
      await page.click('#snapmagic-hud-restore-btn');
      await page.waitForFunction(() => {
        const btn = document.getElementById('snapmagic-hud-toggle-btn');
        const v = document.getElementById('call-video');
        return btn && btn.textContent.includes('Disappear') && !v.hasAttribute('data-snapmagic-hidden');
      }, { timeout: 4000 });

      assert.deepEqual(errors, [], `Google Meet simulation errors: ${errors.join('; ')}`);
      await page.close();
    });

    await runCase('E2E-05', 'Microsoft Teams simulation: local detection, Disappear & Reappear button flow', async () => {
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', err => errors.push(err.message));

      await page.goto('https://teams.microsoft.com/snapmagic-e2e-call', { waitUntil: 'domcontentloaded' });

      await page.waitForFunction(() => {
        const v = document.getElementById('call-video');
        return v && v.readyState >= 2 && v.getAttribute('data-snapmagic-local') === 'true';
      }, { timeout: 10000 });

      const toggleBtn = page.locator('#snapmagic-hud-toggle-btn');
      await toggleBtn.waitFor({ state: 'visible', timeout: 6000 });
      await toggleBtn.click();

      await page.waitForFunction(() => {
        const btn = document.getElementById('snapmagic-hud-toggle-btn');
        const v = document.getElementById('call-video');
        return btn && btn.textContent.includes('Reappear') && getComputedStyle(v).opacity === '0';
      }, { timeout: 6000 });

      await toggleBtn.click();
      await page.waitForFunction(() => {
        const btn = document.getElementById('snapmagic-hud-toggle-btn');
        const v = document.getElementById('call-video');
        return btn && btn.textContent.includes('Disappear') && !v.hasAttribute('data-snapmagic-hidden');
      }, { timeout: 6000 });

      assert.deepEqual(errors, [], `MS Teams simulation errors: ${errors.join('; ')}`);
      await page.close();
    });
  } finally {
    await context.close();
    fs.rmSync(userDataDir, { recursive: true, force: true });
  }

  const passed = results.filter(r => r.status === 'PASS').length;
  const failed = results.filter(r => r.status === 'FAIL').length;
  console.log(`\nChrome E2E Summary: ${passed}/${results.length} passed, ${failed} failed.\n`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error('Fatal E2E runner error:', err);
  process.exit(1);
});
