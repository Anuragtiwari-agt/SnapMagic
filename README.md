<p align="center">
  <img src="assets/branding/previews/readme-header.svg" alt="SnapMagic – Button-Controlled Disappearance & Reappearance Chrome Extension" width="100%" />
</p>

<p align="center">
  <strong>One-Click Disappearance &amp; Reappearance for Google Meet and Microsoft Teams</strong><br />
  <sub>Cinematic particle animations for you. A calm, minimal "Stepped Away" screen for everyone else. Microphone audio 100% live.</sub>
</p>

<p align="center">
  <a href="#-1-minute-product-commercial">🎬 Watch 1-Min Video</a>
  &nbsp;&nbsp;|&nbsp;&nbsp;
  <a href="#-how-it-works">🔄 How It Works</a>
  &nbsp;&nbsp;|&nbsp;&nbsp;
  <a href="#-10-cinematic-effects">🎨 10 Effects</a>
  &nbsp;&nbsp;|&nbsp;&nbsp;
  <a href="#-quick-start-chrome-installation">🚀 Install</a>
  &nbsp;&nbsp;|&nbsp;&nbsp;
  <a href="TESTING.md">🧪 Tests</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Chrome_Extension-Manifest_V3-E50925?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Manifest V3" />
  <img src="https://img.shields.io/badge/Google_Meet-Supported-10B981?style=for-the-badge" alt="Google Meet" />
  <img src="https://img.shields.io/badge/Microsoft_Teams-Supported-38BDF8?style=for-the-badge" alt="Microsoft Teams" />
  <img src="https://img.shields.io/badge/Tests-28_Unit_%2B_5_E2E_Passed-22C55E?style=for-the-badge" alt="Tests Passing" />
</p>

---

## 🎬 1-Minute Product Commercial

Watch **SnapMagic** in action with an animated avatar on a live video call — disappearing into particles, switching remote callers to a minimal *"Stepped Away"* screen while keeping microphone audio active, browsing all 10 FX inside the unified Admin panel, and reappearing on click.

<p align="center">
  <a href="https://github.com/Anuragtiwari-agt/SnapMagic/raw/master/assets/promo/snapmagic-ad.mp4" title="Play Full 60s HD Commercial Video (MP4 with Audio)">
    <img src="assets/promo/snapmagic-ad-preview.gif" alt="SnapMagic 1-Minute Product Commercial Showcase" width="88%" />
  </a>
</p>

<p align="center">
  <a href="https://github.com/Anuragtiwari-agt/SnapMagic/raw/master/assets/promo/snapmagic-ad.mp4">
    <img src="https://img.shields.io/badge/▶_Watch_Full_60s_HD_Commercial_(MP4_+_Audio)-E50925?style=for-the-badge" alt="Watch Full 60s Commercial MP4" />
  </a>
</p>

<details>
<summary><strong>📽️ Commercial Video Chapters (0:00 – 1:00)</strong></summary>

| Time | Scene | Highlights |
|---|---|---|
| `0:00 – 0:06` | **The Problem** | Need to step away on a live video call without dropping or muting awkwardly |
| `0:06 – 0:12` | **Meet SnapMagic** | Instant one-click control for Google Meet & Microsoft Teams |
| `0:12 – 0:28` | **Live Call Demo** | Click **✨ Disappear** on the top pill → avatar vanishes into particles → remote view shows minimal *"Stepped Away"* → click **🌟 Reappear** |
| `0:28 – 0:32` | **WebRTC & Privacy** | Local `canvas.captureStream(30)` stream transformation with 100% untouched audio |
| `0:32 – 0:47` | **Unified Admin Page** | Single `admin/admin.html` with 10 FX Studio, Settings, and 10/10 Diagnostics |
| `0:47 – 0:54` | **Popup & Hotkeys** | Quick toolbar dashboard and shortcuts (`Alt+Shift+D`, `Alt+Shift+R`, `Alt+Shift+S`) |
| `0:54 – 1:00` | **Get Started** | Open-source Manifest V3 Chrome Extension ready in seconds |

</details>

---

## 🔄 How It Works

SnapMagic splits your meeting experience cleanly between **your screen** and **what other participants see**:

| Stage | What You See Locally | What Other Participants See | Microphone Audio |
|---|---|---|---|
| **Normal Call (`VISIBLE`)** | Normal live camera feed + top-center `✨ Disappear` pill | Normal live video feed | 🎙️ 100% Live |
| **On Disappear (`DISAPPEARING`)** | Full-frame particle effect plays across your video tile | Outgoing canvas dissolves into subtle particles | 🎙️ 100% Live |
| **While Away (`HIDDEN`)** | Dark *"SnapMagic Disguise Active"* overlay (`↺` & `🌟 Reappear` ready) | Minimal matte *"Stepped Away"* screen with subtle breathing ring | 🎙️ 100% Live |
| **On Reappear (`REAPPEARING`)** | Reverse particles converge to rebuild your live feed | Outgoing video fades smoothly back to live camera | 🎙️ 100% Live |

---

## ✨ Key Highlights

- **Unobstructed Floating Control Bar**: Fixed top-center pill (`✨ Disappear` / `🌟 Reappear` / `↺`) stays visible and clickable over Google Meet and Microsoft Teams tiles.
- **Minimal Outgoing Disguise**: Keeps remote attendees distraction-free with a calm matte `#0B0B0D` *"Stepped Away"* screen via `MAIN`-world `getUserMedia` interception (`canvas.captureStream(30)`).
- **100% Audio Preservation**: Original microphone tracks pass straight through untouched and are never muted or disconnected.
- **One Unified Admin Page**: [admin/admin.html](admin/admin.html) houses **Effects Studio** (Avatar/Webcam Live Simulator, Parameter Tuning Drawer, JSON Import/Export), **Settings & Controls**, and **Diagnostics** in one dashboard.
- **Emergency Recovery**: Clicking **`↺`** on the floating pill (or in the toolbar popup) immediately cancels any transition and restores your live video.
- **100% Local Processing**: No external API calls, tracking, or video uploads.

---

## 🎨 10 Cinematic Effects

Every effect scales dynamically with `ResizeObserver` and normalized `(0,0)` canvas bounds for **100% full-frame coverage**:

| # | Effect | Category | Disappearance & Reappearance |
|---:|---|---|---|
| 1 | ✨ **Magic Sparkle** | Magic | Glowing purple, cyan, and starlight sparkles scatter and reconverge |
| 2 | 🔥 **Fire Disintegration** | Fire & Ice | Blazing embers and flame sparks rise and reassemble |
| 3 | ❄️ **Ice Freeze** | Fire & Ice | Frost spreads across the tile and shatters into icy shards |
| 4 | 👾 **Digital Glitch** | Digital | RGB chromatic split, scan displacement, and cyber reconstruction |
| 5 | 💨 **Smoke Disappearance** | Nature | Soft volumetric smoke billows outward and clears back into focus |
| 6 | 🕳️ **Black Hole** | Sci-Fi | Relativistic accretion vortex pulls pixels inward and expands back |
| 7 | ⚡ **Teleportation** | Sci-Fi | Vertical quantum energy beams dematerialize and materialize |
| 8 | 🟩 **Pixel Disintegration** | Digital | Mosaic pixel tiles scatter in depth and snap back into place |
| 9 | 🌟 **Golden Dust** | Premium | Champagne gold stardust drifts smoothly across the frame |
| 10 | 🌐 **Hologram Fade** | Sci-Fi | Holographic scanlines jitter and project the video back |

---

## ⌨️ Controls & Keyboard Shortcuts

| Control / Shortcut | Action | Description |
|---|---|---|
| **Top-Center Call Pill (`✨ Disappear` / `🌟 Reappear`)** | Toggle Disguise | Disappear or reappear with one click inside Google Meet or MS Teams |
| **Top-Center Call Pill (`↺`)** | Emergency Restore | Instantly restores normal video visibility from any state |
| `Alt + Shift + D` | Disappear | Triggers the selected disappearance effect |
| `Alt + Shift + R` | Reappear | Triggers the selected reappearance effect |
| `Alt + Shift + S` | Toggle | Switches between visible and disguised states |

---

## 🚀 Quick Start (Chrome Installation)

1. **Clone the repository**
   ```bash
   git clone https://github.com/Anuragtiwari-agt/SnapMagic.git
   ```
2. **Open Chrome Extensions**
   Navigate to `chrome://extensions/` and turn **Developer mode** ON (top right).
3. **Load Unpacked**
   Click **Load unpacked** and select the `SnapMagic` root directory.
4. **Join a Call**
   Open [Google Meet](https://meet.google.com) or [Microsoft Teams](https://teams.microsoft.com) (refresh any already-open meeting tab once after loading) and click **✨ Disappear**.

---

## 📁 Project Architecture

```
SnapMagic/
├── manifest.json                     # Chrome Extension Manifest V3 configuration
├── background/
│   └── background.js                 # Service worker, keyboard shortcuts & badge state
├── content/
│   ├── camera-interceptor.js         # MAIN-world getUserMedia & WebRTC stream transformer
│   ├── audio-effects.js              # Procedural Web Audio API sound synthesizer
│   ├── particle-engine.js            # Full-frame Canvas overlay & ResizeObserver engine
│   ├── platform-adapters.js          # Google Meet & MS Teams tile detection/masking
│   ├── visibility-state-manager.js   # State machine (VISIBLE / DISAPPEARING / HIDDEN / REAPPEARING / ERROR)
│   ├── content.js                    # Floating call control bar & message coordinator
│   └── content.css                   # Control bar & opaque disguise overlay styles
├── effects/
│   ├── base-effect.js                # Shared base class & normalized coordinate helpers
│   ├── magic-sparkle.js ... hologram.js # 10 independent disappearance/reappearance modules
│   └── effects-registry.js           # Registry, storage sync & preset JSON export/import
├── admin/
│   ├── admin.html                    # Single unified Admin page (Studio, Settings, Diagnostics)
│   ├── admin.css                     # Dark Red/Black/White admin styles
│   └── admin.js                      # Studio simulator, settings sync & diagnostic runner
├── popup/
│   ├── popup.html                    # Toolbar quick actions, live preview & Admin launcher
│   ├── popup.css                     # Popup styling
│   └── popup.js                      # Tab status & storage sync controller
├── assets/
│   ├── branding/                     # Logos, extension icons & animated SVG header/footer
│   └── promo/                        # 60s HD Commercial (MP4) & README preview GIF
└── tests/                            # Vitest unit/JSDOM suites & Playwright Chromium E2E
```

---

## 🧪 Automated Verification

```bash
npm install
npm test         # 28 Unit & JSDOM integration tests across 5 suites
npm run test:e2e # 5 Chromium E2E scenarios (Popup, Admin, Mocked Meet & MS Teams)
npm run test:all # Run full test suite
```

Full sample test case documentation is available in [TESTING.md](TESTING.md).

---

<p align="center">
  <img src="assets/branding/previews/readme-footer.svg" alt="SnapMagic Animated Footer" width="100%" />
</p>
