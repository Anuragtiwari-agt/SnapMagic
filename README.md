# SnapMagic ✨
> **Button-Controlled Disappearance & Reappearance Chrome Extension with Unified Admin Control Center for Google Meet & Microsoft Teams**

SnapMagic is a modern Google Chrome Extension (Manifest V3) that empowers users to disappear and reappear smoothly during Google Meet and Microsoft Teams calls using instant one-click buttons (on the meeting video tile or toolbar popup) and keyboard shortcuts.

---

## 🌟 Key Highlights

- **Button-Driven Controls (Zero Gesture Overhead)**: Trigger disappearance and reappearance effortlessly via the floating **✨ Disappear / 🌟 Reappear** button on your video tile, the extension popup, or keyboard shortcuts.
- **Single Unified Admin Page (`admin/admin.html`)**: Everything in one place—browse & tune all 10 cinematic FX in the **Effects Studio** tab, configure global controls in **Settings**, and validate video pipelines in **Diagnostics**.
- **Outgoing WebRTC Stream Transformation**: `content/camera-interceptor.js` runs in `MAIN` world (`document_start`) to transform your outgoing camera stream (`canvas.captureStream(30)`), ensuring remote participants see the particle disappearance and disguise while microphone audio remains 100% untouched.
- **10 Cinematic Disappearance & Matching Reappearance Effects**:
  1. ✨ **Magic Sparkle**
  2. 🔥 **Fire Disintegration**
  3. ❄️ **Ice Freeze**
  4. 👾 **Digital Glitch**
  5. 💨 **Smoke Disappearance**
  6. 🕳️ **Black Hole**
  7. ⚡ **Teleportation**
  8. 🟩 **Pixel Disintegration**
  9. 🌟 **Golden Dust**
  10. 🌐 **Hologram Fade**
- **Independent Effect Pairing**: Choose different disappearance and reappearance effects independently.
- **Reliable Visibility State Machine**: `VISIBLE` $\to$ `DISAPPEARING` $\to$ `HIDDEN` $\to$ `REAPPEARING` $\to$ `VISIBLE`, with instant **Emergency Restore (`↺`)** recovery.

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action | Description |
|---|---|---|
| `Alt + Shift + D` | **Disappear** | Triggers active disappearance effect |
| `Alt + Shift + R` | **Reappear** | Triggers active reappearance effect |
| `Alt + Shift + S` | **Toggle** | Toggles between visible and disguised states |

---

## 📁 Project Architecture

```
SnapMagic/
├── manifest.json                     # Chrome Extension Manifest V3 configuration
├── background/
│   └── background.js                 # Service worker, command router & lifecycle
├── content/
│   ├── camera-interceptor.js         # MAIN-world getUserMedia & WebRTC stream transformer
│   ├── audio-effects.js              # Procedural Web Audio API sound synthesizer
│   ├── particle-engine.js            # Modular effects dispatcher & full-frame Canvas engine
│   ├── platform-adapters.js          # Google Meet & MS Teams self-view adapters
│   ├── visibility-state-manager.js   # Deterministic state machine & emergency restore
│   ├── content.js                    # Coordinator & floating meeting action buttons
│   └── content.css                   # Floating button bar & video disguise styles
├── effects/
│   ├── base-effect.js                # Base class and normalized rect utilities
│   ├── magic-sparkle.js ... hologram.js # 10 modular canvas effects
│   └── effects-registry.js           # Modular effect registry, loader & JSON sync
├── admin/
│   ├── admin.html                    # Single unified Admin page (Studio, Settings, Diagnostics)
│   ├── admin.css                     # Admin dashboard styling
│   └── admin.js                      # Studio, Settings & Diagnostics controller
├── popup/
│   ├── popup.html                    # Toolbar quick buttons & preview
│   ├── popup.css                     # Toolbar popup styling
│   └── popup.js                      # Settings sync & single Admin launcher
├── assets/
│   └── branding/                     # Brand logos, icons, badges & animations
├── icons/                            # Extension icons (16, 32, 48, 128)
└── tests/                            # Automated Vitest test suite
```

---

## 🚀 Quick Start

1. Open Google Chrome and navigate to `chrome://extensions`.
2. Enable **Developer mode** (top right switch).
3. Click **Load unpacked** and select the `SnapMagic` directory.
4. Click **SnapMagic** in your Chrome toolbar to use quick controls or launch the single **SnapMagic Admin** page.
