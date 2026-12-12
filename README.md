<p align="center">
  <img src="assets/branding/previews/readme-header.svg" alt="SnapMagic – Button-Controlled Disappearance & Reappearance Chrome Extension" width="100%" />
</p>

<p align="center">
  <a href="#-1-minute-product-commercial"><strong>🎬 Watch 1-Minute Commercial</strong></a>
  &nbsp;•&nbsp;
  <a href="#-key-highlights"><strong>✨ Features</strong></a>
  &nbsp;•&nbsp;
  <a href="#-10-cinematic-effects"><strong>🎨 10 Effects</strong></a>
  &nbsp;•&nbsp;
  <a href="#-quick-start-chrome-installation"><strong>🚀 Install in Chrome</strong></a>
  &nbsp;•&nbsp;
  <a href="TESTING.md"><strong>🧪 Test Cases</strong></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Manifest-V3-E50925?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Manifest V3" />
  <img src="https://img.shields.io/badge/Google_Meet-Supported-10B981?style=for-the-badge" alt="Google Meet" />
  <img src="https://img.shields.io/badge/Microsoft_Teams-Supported-38BDF8?style=for-the-badge" alt="Microsoft Teams" />
  <img src="https://img.shields.io/badge/Automated_Tests-28_Unit_+_5_E2E_Passed-22C55E?style=for-the-badge" alt="Tests Passing" />
</p>

---

**SnapMagic** is a modern Chrome Extension (Manifest V3) that lets you **disappear and reappear with a single button click** during live Google Meet and Microsoft Teams calls — turning your camera tile into cinematic particles on your screen while sending a calm, minimal **"Stepped Away"** view to other participants, with **100% live microphone audio** and **zero cloud uploads**.

---

## 🎬 1-Minute Product Commercial

> Click the animated showcase below to play/download the full **60-second HD Commercial Video with Stereo Audio** ([`assets/promo/snapmagic-ad.mp4`](https://github.com/Anuragtiwari-agt/SnapMagic/raw/master/assets/promo/snapmagic-ad.mp4)).

<p align="center">
  <a href="https://github.com/Anuragtiwari-agt/SnapMagic/raw/master/assets/promo/snapmagic-ad.mp4" title="Watch the full 1-Minute SnapMagic Commercial (1280×720 HD MP4 with Audio)">
    <img src="assets/promo/snapmagic-ad-preview.gif" alt="SnapMagic 1-Minute Product Commercial Showcase" width="88%" />
  </a>
</p>

<p align="center">
  <a href="https://github.com/Anuragtiwari-agt/SnapMagic/raw/master/assets/promo/snapmagic-ad.mp4">
    <img src="https://img.shields.io/badge/▶_Play_Full_60s_HD_Commercial_(MP4_+_Audio)-E50925?style=for-the-badge" alt="Play Full 60s Commercial Video" />
  </a>
</p>

<details>
<summary><strong>📽️ Commercial Walkthrough Chapters (0:00 – 1:00)</strong></summary>

| Timestamp | Scene | What It Explains |
|---|---|---|
| `0:00 – 0:06` | **The Hook** | Stepping away on a live video call without dropping the meeting or scrambling for camera covers |
| `0:06 – 0:12` | **Meet SnapMagic** | One-click disappearance & reappearance built for Google Meet & Microsoft Teams |
| `0:12 – 0:28` | **Live Call Flow** | Click **✨ Disappear** on the top-center bar $\to$ local particles burst $\to$ remote callers see minimal *"Stepped Away"* while mic audio stays live $\to$ click **🌟 Reappear** |
| `0:28 – 0:32` | **Privacy & WebRTC** | Local `canvas.captureStream(30)` stream transformation + instant **↺ Emergency Restore** |
| `0:32 – 0:47` | **Single Admin Studio** | Unified `admin/admin.html` with 10 customizable FX, Settings, and 10/10 Diagnostics |
| `0:47 – 0:54` | **Popup & Hotkeys** | Compact toolbar dashboard and global shortcuts (`Alt+Shift+D`, `Alt+Shift+R`, `Alt+Shift+S`) |
| `0:54 – 1:00` | **Call to Action** | Open-source Manifest V3 extension ready to load unpacked in Chrome |

</details>

---

## 🌟 Key Highlights

- **Unobstructed In-Call Button Bar**: Renders a sleek, fixed top-center pill (**✨ Disappear** / **🌟 Reappear** / **↺ Restore**) above meeting tiles so it is never clipped or covered by Meet/Teams UI overlays.
- **Minimal Remote Participant View**: While you see full-frame particles locally, remote participants see a clean, calm matte dark **"Stepped Away"** canvas (`renderDisguiseAura()` via `canvas.captureStream(30)`).
- **100% Live Audio Passthrough**: Original microphone tracks are piped straight through untouched — never muted, detached, or interrupted.
- **One Single Unified Admin Page (`admin/admin.html`)**: Combines **Effects Studio** (Live Webcam/Avatar FX Simulator + Custom Parameter Drawer + JSON Import/Export), **Settings & Controls**, and **Diagnostics** in one unified dashboard.
- **100% Local & Private**: Everything runs locally in your browser with zero external servers or telemetry.

---

## 🎨 10 Cinematic Effects

Every effect renders cleanly at **100% full-frame coverage** across your video tile using normalized `(0,0)` canvas coordinates and dynamic `ResizeObserver` scaling:

| # | Effect | Category | Disappearance & Reappearance Behavior |
|---:|---|---|---|
| 1 | ✨ **Magic Sparkle** | Magic | Glowing purple, cyan, and starlight sparkles scatter and reconverge |
| 2 | 🔥 **Fire Disintegration** | Fire & Ice | Blazing embers and flame sparks rise and reassemble |
| 3 | ❄️ **Ice Freeze** | Fire & Ice | Frost spreads and shatters into icy crystalline fragments |
| 4 | 👾 **Digital Glitch** | Digital | RGB chromatic split, slice displacement, and cyber reconstruction |
| 5 | 💨 **Smoke Disappearance** | Nature | Soft volumetric smoke billows outward and clears back into focus |
| 6 | 🕳️ **Black Hole** | Sci-Fi | Relativistic accretion vortex pulls pixels inward and expands back |
| 7 | ⚡ **Teleportation** | Sci-Fi | Vertical quantum energy beams dematerialize and materialize |
| 8 | 🟩 **Pixel Disintegration** | Digital | Mosaic pixel tiles scatter in depth and snap cleanly back into place |
| 9 | 🌟 **Golden Dust** | Premium | Champagne gold stardust drifts cleanly across the tile |
| 10 | 🌐 **Hologram Fade** | Sci-Fi | Futuristic scanlines jitter and project the feed back |

---

## ⌨️ Controls & Keyboard Shortcuts

| Control / Shortcut | Action | Description |
|---|---|---|
| **In-Call Top Pill (`✨ Disappear` / `🌟 Reappear`)** | **Toggle Disguise** | Toggles between visible video and disguised state right inside Google Meet / MS Teams |
| **In-Call `↺` Button** | **Emergency Restore** | Instantly cancels animations and restores your original camera feed |
| `Alt + Shift + D` | **Disappear** | Triggers active disappearance effect |
| `Alt + Shift + R` | **Reappear** | Triggers active reappearance effect |
| `Alt + Shift + S` | **Toggle** | Toggles between visible and disguised states |

---

## 🚀 Quick Start (Chrome Installation)

1. Clone this repository:
   ```bash
   git clone https://github.com/Anuragtiwari-agt/SnapMagic.git
   ```
2. Open Google Chrome and go to `chrome://extensions/`.
3. Enable **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select the `SnapMagic` folder.
5. Open [Google Meet](https://meet.google.com) or [Microsoft Teams](https://teams.microsoft.com) (refresh any already-open call tab once after installing) and click **✨ Disappear**!

---

## 📁 Project Architecture

```
SnapMagic/
├── manifest.json                     # Chrome Extension Manifest V3 configuration
├── background/
│   └── background.js                 # Service worker, keyboard commands & lifecycle
├── content/
│   ├── camera-interceptor.js         # MAIN-world getUserMedia & WebRTC stream transformer
│   ├── audio-effects.js              # Procedural Web Audio API sound synthesizer
│   ├── particle-engine.js            # Modular effects dispatcher & full-frame Canvas engine
│   ├── platform-adapters.js          # Google Meet & MS Teams self-view adapters
│   ├── visibility-state-manager.js   # Deterministic state machine & emergency restore
│   ├── content.js                    # Coordinator & unobstructed top-center action pill
│   └── content.css                   # Floating button bar, opaque disguise & transition styles
├── effects/
│   ├── base-effect.js                # Base class and normalized rect utilities
│   ├── magic-sparkle.js ... hologram.js # 10 modular canvas effects
│   └── effects-registry.js           # Registry, storage sync & preset JSON export/import
├── admin/
│   ├── admin.html                    # Single unified Admin page (Studio, Settings, Diagnostics)
│   ├── admin.css                     # Admin UI styling
│   └── admin.js                      # Studio stage, settings sync & diagnostics controller
├── popup/
│   ├── popup.html                    # Toolbar quick buttons, FX preview & Admin launcher
│   ├── popup.css                     # Dark toolbar UI styling
│   └── popup.js                      # Settings sync & active tab controls
├── assets/
│   ├── branding/                     # Logos, icons & animated SVG README header/footer
│   └── promo/                        # 60s HD Commercial (MP4) & README animated GIF preview
└── tests/                            # Vitest unit/JSDOM suites & Playwright Chromium E2E
```

---

## 🧪 Automated Verification

Run the unit/DOM integration suite and the real Chromium Manifest V3 E2E test suite:

```bash
npm install
npm test        # 28 Unit & JSDOM integration tests across 5 suites
npm run test:e2e # 5 Real Chromium E2E tests (Popup, Admin, Mocked Meet & MS Teams)
npm run test:all # Run everything
```

See [TESTING.md](TESTING.md) for the complete sample test case matrix.

---

<p align="center">
  <img src="assets/branding/previews/readme-footer.svg" alt="SnapMagic Animated Footer" width="100%" />
</p>
