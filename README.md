# SnapMagic ✌️✨
> **Two-Finger V-Gesture Disappearance & Reappearance Chrome Extension with Dedicated Effects Studio for Google Meet & Microsoft Teams**

SnapMagic is a modern Google Chrome Extension (Manifest V3) that empowers users to control their appearance during online video meetings with a natural **Two-Finger V gesture (Peace Sign ✌️)** in front of their webcam.

Attending a video call and need to step away or make a dramatic exit? Show the V sign: your video feed instantly disintegrates into a sparkling, glowing cloud of celestial particles, blazing fire embers, or a cosmic black hole and vanishes behind a magical disguise. Show the V sign again: the animation reverses and reconstitutes your video feed in real time.

---

## 🌟 Key Highlights

- **Natural Two-Finger V Gesture (Peace Sign ✌️)**: Real-time hand recognition powered by locally bundled MediaPipe Hands tracking 21 3D landmarks. Accurately verifies index and middle finger extension, ring and pinky folding, and thumb tucking.
- **Robust Invariance**: Operates seamlessly with palm facing the camera OR back of the hand facing the camera, and tolerates hand rotation, tilt, and varying camera distances.
- **Dedicated Effects Studio**: A full-page visual dashboard (`studio/studio.html`) where users can browse, search, filter, preview, favorite, and tune 10 distinct disappearance and reappearance animations.
- **10 Cinematic Disappearance & Matching Reappearance Effects**:
  1. ✨ **Magic Sparkle**: Classic glowing purple, blue, and starlight particles scattering outward and converging inward.
  2. 🔥 **Fire Disintegration**: Video breaks into blazing fire sparks, flames, and rising golden embers.
  3. ❄️ **Ice Freeze**: Glacial frost spreads across the video, shattering into crystalline ice shards.
  4. 👾 **Digital Glitch**: Cyberpunk RGB chromatic splitting, slice displacement, and matrix corruption.
  5. 💨 **Smoke Disappearance**: Volumetric puffs of billowy smoke envelop the video tile and dissipate.
  6. 🕳️ **Black Hole**: Gravitational singularity opens, swallowing pixels with a glowing relativistic accretion disk.
  7. ⚡ **Teleportation**: Dazzling vertical quantum energy beam vaporizes the video with high-speed light rays.
  8. 🟩 **Pixel Disintegration**: Retro-cyber grid of digital pixel squares scattering in 3D perspective.
  9. 🌟 **Golden Dust**: Luxurious cinematic stardust with sparkling champagne halos and celestial dispersion.
  10. 🌐 **Hologram Fade**: Futuristic holographic scanlines, projection jitter, and light-beam dematerialization.
- **Independent Effect Pairing**: Choose different disappearance and reappearance effects independently (e.g. disappear with *Fire* and return with *Teleportation*).
- **Reliable Gesture State Machine**:
  - `WAITING_FOR_HAND` $\to$ `HAND_DETECTED` $\to$ `V_GESTURE_HOLDING` $\to$ `TRIGGERED` $\to$ `WAITING_FOR_RELEASE` $\to$ `COOLDOWN`.
  - Holding the gesture indefinitely will **never** rapidly oscillate or multi-trigger.
  - Requires hand lowering or finger relaxation to re-arm for the next trigger.
- **Meeting Stream Integrity**: Never breaks WebRTC peer connections or disconnects camera hardware. Masks only the local presentation tile while keeping frames decoding for instant reappearance.
- **Procedural Audio Synthesizer**: Built-in Web Audio API sound generator that crafts custom audio profiles for each effect (crackling fire, ice shatter, glitch chirps, sub-bass vortex, quantum beams).
- **Interactive V-Gesture Studio**: Dedicated built-in test laboratory (`test-room/test-room.html`) with real-time hand skeleton overlay, hold progress arcs, and V-spread angle meters.
- **Independent Keyboard Controls**: Seamless fallback via standard browser shortcuts (`Alt+Shift+D`, `Alt+Shift+R`, `Alt+Shift+S`).

---

## ✌️ How It Works

### The Two-Finger V Gesture Kinematics
1. **Extend Index & Middle**: Point your index finger (landmarks 5-8) and middle finger (landmarks 9-12) upward in a 'V' shape.
2. **Fold Ring, Pinky & Thumb**: Fold your ring finger (landmarks 13-16), little finger (landmarks 17-20), and thumb across your palm.
3. **Hold Steady (~0.35s)**: Hold the gesture steady in front of the webcam. The hold progress meter charges and activates the selected disappearance effect!
4. **Lower Hand to Reset**: Lower your hand or relax your fingers. When you show the V sign again, your video feed reappears!

```
       [Index Tip] 8 ●           ● 12 [Middle Tip]
                      \         /
                       ●       ●   (V-Spread Angle: 8° - 65°)
                        \     /
                         ● - ● 9 [Knuckle]
                         5   |
                             ● 0 [Wrist]
               (Ring & Pinky tightly folded into palm)
```

---

## 🎨 Opening the Effects Studio

1. Click the **SnapMagic** extension icon in your Chrome toolbar.
2. Click the **🎨 Open Effects Studio** button.
3. Browse all 10 effects across categories (*Magic*, *Nature*, *Fire & Ice*, *Sci-Fi*, *Digital*, *Premium*).
4. Click **▶ Preview Animation** to test on the live interactive simulator.
5. Click **Set Disappear** and **Set Reappear** on any cards to assign them to your gesture.
6. Click **⚙️ Customize Parameters** to tune colors, speed, density, and duration.
7. Click **💾 Export Presets** to save your customized configuration.

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action | Description |
|---|---|---|
| `Alt + Shift + D` | **Force Disappear** | Triggers active disappearance effect manually |
| `Alt + Shift + R` | **Force Reappear** | Triggers active reappearance effect manually |
| `Alt + Shift + S` | **Toggle Gesture** | Enables or pauses hand gesture tracking |

---

## 📁 Project Architecture

```
SnapMagic/
├── manifest.json                     # Chrome Extension Manifest V3 configuration
├── background/
│   └── background.js                 # Service worker, command router & lifecycle
├── content/
│   ├── audio-effects.js              # Procedural Web Audio API sound synthesizer
│   ├── particle-engine.js            # Modular effects dispatcher & Canvas engine
│   ├── gesture-detector.js           # Two-Finger V-Sign recognition & state machine
│   ├── platform-adapters.js          # Google Meet & MS Teams self-view adapters
│   ├── content.js                    # Content coordinator & floating HUD manager
│   └── content.css                   # Glassmorphic HUD & video disguise styles
├── effects/
│   ├── base-effect.js                # Base class and shared mathematical utilities
│   ├── magic-sparkle.js              # Effect 1: Magic Sparkle
│   ├── fire-disintegration.js        # Effect 2: Fire Disintegration
│   ├── ice-freeze.js                 # Effect 3: Ice Freeze
│   ├── digital-glitch.js             # Effect 4: Digital Glitch
│   ├── smoke.js                      # Effect 5: Smoke Disappearance
│   ├── black-hole.js                 # Effect 6: Black Hole
│   ├── teleportation.js              # Effect 7: Teleportation
│   ├── pixel-disintegration.js       # Effect 8: Pixel Disintegration
│   ├── golden-dust.js                # Effect 9: Golden Dust
│   ├── hologram.js                   # Effect 10: Hologram Fade
│   └── effects-registry.js           # Modular effect registry, loader & JSON sync
├── studio/
│   ├── studio.html                   # Effects Studio full-page dashboard
│   ├── studio.css                    # Futuristic dark-theme styling & layout
│   └── studio.js                     # Studio interactive controller & tuning inspector
├── popup/
│   ├── popup.html                    # Dashboard layout, V-gesture instructions & preview
│   ├── popup.css                     # Futuristic dark UI styling with red accents
│   └── popup.js                      # Settings sync & interactive canvas controller
├── test-room/
│   ├── test-room.html                # V-Gesture Testing Studio & telemetry lab
│   ├── test-room.css                 # Telemetry dashboard styles
│   └── test-room.js                  # Real-time skeleton overlay & kinematics analyzer
├── onboarding/
│   ├── onboarding.html               # Branded step-by-step introduction wizard
│   ├── onboarding.css                # Onboarding layout & animations
│   └── onboarding.js                 # Interactive permission, gesture test & effects picker
├── assets/
│   └── branding/                     # Brand logos, icons, badges & animations
├── lib/
│   └── mediapipe/                    # Vendored offline MediaPipe Hands WASM assets
├── icons/                            # High-res extension icons (16, 32, 48, 128)
├── INSTALLATION.md                   # Quick-start installation instructions
├── ARCHITECTURE.md                   # In-depth architectural & kinematic specifications
└── TESTING.md                        # Comprehensive 15-scenario testing guide
```

---

## 🚀 Quick Start

1. Clone or download this repository.
2. Open Google Chrome and navigate to `chrome://extensions`.
3. Enable **Developer mode** (top right switch).
4. Click **Load unpacked** and select the `SnapMagic` directory.
5. SnapMagic will automatically launch the onboarding wizard and **V-Gesture Testing Studio** so you can practice your V gesture before your next meeting!
