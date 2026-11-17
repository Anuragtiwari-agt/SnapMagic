# SnapMagic – System Architecture & Technical Specifications

This document provides a comprehensive technical overview of the SnapMagic architecture, detailing the data flow, computer vision kinematics, canvas rendering engine, platform adapters, and WebRTC preservation strategy.

---

## 🏛️ High-Level System Architecture

```mermaid
graph TD
    subgraph Browser Context
        MeetTeams["Video Meeting Platform (Google Meet / MS Teams)"]
        LocalVideo["Local Self-View <video> Element"]
    end

    subgraph Content Script Layer
        Adapter["MeetingPlatformAdapter\n(Multi-tier Selector & Observer)"]
        Detector["SnapGestureDetector\n(MediaPipe Hands 21 Landmarks)"]
        Kinematics["Kinematics Engine\n(Friction Contact & Velocity Slide)"]
        Audio["MagicAudioSynthesizer\n(Web Audio API)"]
        Particles["MagicParticleEngine\n(60 FPS HTML5 Canvas)"]
        Coordinator["Content Coordinator\n(content.js)"]
        HUD["Floating HUD Pill & Aura Disguise"]
    end

    subgraph Background & Extension UI
        Worker["Background Service Worker\n(background.js)"]
        Storage["chrome.storage.sync\n(User Preferences)"]
        Popup["Popup Dashboard\n(Canvas FX Preview & Controls)"]
        Shortcuts["Chrome Commands API\n(Alt+Shift+D / Alt+Shift+R)"]
    end

    MeetTeams -->|Mutation Observer| Adapter
    Adapter -->|Mirrored Video Element| LocalVideo
    LocalVideo -->|Direct Frame Stream| Detector
    Detector --> Kinematics
    Kinematics -->|Snap Event| Coordinator
    Coordinator --> Particles
    Coordinator --> Audio
    Coordinator --> HUD
    Coordinator -->|Safe Mask / Unmask| LocalVideo

    Storage <-->|Sync| Coordinator
    Storage <-->|Sync| Popup
    Shortcuts --> Worker
    Worker -->|Message Passing| Coordinator
    Popup -->|Manual Override| Coordinator
```

---

## 1. Gesture Kinematics & Biomechanical Modeling

Finger snapping is fundamentally different from a simple hand wave, pinch, or fist clench. A true finger snap relies on three distinct physical phases:

### A. Friction Preparation (Pinch Phase)
- The user presses the palmar pad of the thumb tip (**Landmark 4**) against the middle finger tip (**Landmark 12**).
- The normalized Euclidean distance between landmark 4 and landmark 12 is calculated relative to palm scale $S_{palm}$:
  $$S_{palm} = \text{distance}(\text{Wrist}_0, \text{MiddleKnuckle}_9)$$
  $$D_{norm}(t) = \frac{\text{distance}(\text{Thumb}_4(t), \text{Middle}_{12}(t))}{S_{palm}}$$
- When $D_{norm}(t) < \text{threshold}_{pinch}$ ($\approx 0.28$) for at least two consecutive frames, the state machine transitions from `IDLE` to `PINCHING`.

### B. High-Velocity Release & Palm Impact (Snap Phase)
- Under pressure, the middle finger slides off the thumb pad at high velocity.
- The separation velocity $V_{sep}(t)$ is computed over the recent sliding window:
  $$V_{sep}(t) = \frac{D_{norm}(t) - D_{norm}(t - \Delta t)}{\Delta t}$$
- Crucial Differentiating Signature: As the middle finger snaps off the thumb, the middle finger tip accelerates downward directly towards the fleshy thenar eminence / thumb base (**Landmark 2**) and wrist (**Landmark 0**):
  $$\text{distance}(\text{Middle}_{12}, \text{ThumbBase}_2) \searrow \text{decreases sharply}$$
- This retraction check prevents false positives from simply opening a pinched hand or pointing a finger outward.

### C. Cooldown Period
- Upon confirmation of the snap kinematics signature, the event `SNAP_DETECTED` is emitted.
- The detector enters `COOLDOWN` for $1400\text{ms}$ (user adjustable between $600\text{ms}$ and $3000\text{ms}$) to prevent rebound or multi-triggering from a single gesture.

---

## 2. WebRTC Stream & Camera Hardware Preservation

A critical engineering requirement of SnapMagic is that **it must never disrupt the actual camera or WebRTC peer stream**.

### Why Traditional Camera Muting Fails
- Toggling the browser camera button stops the media track (`track.enabled = false` or `track.stop()`), which causes the meeting software to signal other participants that the user turned off their camera.
- In many browsers and OSs (especially Windows), calling secondary `navigator.mediaDevices.getUserMedia` fails with an exclusive camera lock error if Google Meet or Teams has already claimed the camera.

### The SnapMagic Non-Destructive Invariant
1. SnapMagic reads the video frames directly from the existing local `<video>` element on the webpage.
2. When the user "disappears", SnapMagic applies a specialized CSS class:
   ```css
   .snapmagic-video-hidden {
     opacity: 0 !important;
     visibility: hidden !important;
     pointer-events: none !important;
   }
   ```
3. Because the `<video>` element remains in the DOM and its underlying `MediaStreamTrack` remains in the `live` state:
   - WebRTC packets continue flowing without reconnection hiccups.
   - The video decoder continues updating internal frame buffers in memory.
   - MediaPipe Hands continues analyzing incoming frames even while visually masked!
   - When the user performs the second snap, the detector immediately recognizes the gesture and restores visibility instantly with zero video initialization lag!

---

## 3. Magical Particle Animation Engine

The particle engine runs on an isolated, hardware-accelerated full-screen HTML5 Canvas overlay (`z-index: 2147483640`) using `requestAnimationFrame`.

### Disappearance Physics
1. Bounding box coordinates of the target video are measured via `getBoundingClientRect()`.
2. $N$ particles ($N = 80 \dots 650$, scaled by user intensity) are spawned uniformly across the video area.
3. Each particle is assigned:
   - Position $(x_0, y_0)$ within video bounds.
   - Outward radial velocity $\vec{v}$ directed away from the video center with vortex curl angular velocity $\omega$:
     $$\vec{v}' = R(\omega) \vec{v}$$
   - Buoyant vertical float ($\Delta y < 0$) simulating hot celestial embers.
   - Twinkle alpha decay $\alpha(t) = \alpha_0 - \delta_{decay} \cdot t$.
4. Drawn with `globalCompositeOperation = 'lighter'` creating glowing additive light trails and diamond stars.

### Reappearance Physics
1. Particles spawn on an elliptical outer perimeter ring outside the video boundaries.
2. Trajectories follow an inward cubic easing curve with spiral curvature:
   $$\text{ease}(t) = 1 - (1 - t)^3$$
3. As the inward stream reaches $80\%$ completion, an arrival starburst is ignited with rapid outward sparkling diamond glints.
4. The local video element is unmasked synchronously as the arrival burst reaches maximum luminosity, creating the illusion that the user was reconstituted from the magical particles.

---

## 4. Procedural Audio Synthesizer (Web Audio API)

No external `.mp3` or `.wav` assets are used. All sounds are synthesized dynamically:
- **Snap Transient**: A triangular oscillator with exponential pitch drop ($1400\text{Hz} \to 120\text{Hz}$ in $40\text{ms}$) simulating the physical snap percussion.
- **Dissolving Shimmer**: White noise generated into an `AudioBuffer`, passed through a sweeping high-Q bandpass filter ($3200\text{Hz} \to 800\text{Hz}$).
- **Magical Chimes**: Parallel sine oscillators tuned to an ethereal C# pentatonic scale ($1108\text{Hz}, 1318\text{Hz}, 1661\text{Hz}, 2217\text{Hz}, 2637\text{Hz}, 3322\text{Hz}$) with staggered attack and exponential decay.
- **Reverse Vortex**: Inward frequency sweep from $220\text{Hz} \to 1480\text{Hz}$ with resonance crescendo followed by a crystalline bell chord.

---

## 5. Platform DOM Adapters

Meeting platforms dynamically inject, re-parent, and re-render participant tiles during layout changes.

### Google Meet Adapter
- Inspects selectors:
  - `div[data-self-name] video`
  - `div[data-allocation-index] video`
  - `div[aria-label*="you" i] video`
  - `video.Gv1Thf`
- Heuristic fallback: Evaluates `transform` computed styles for `scaleX(-1)` or `matrix(-1, 0, ...)` (Google Meet mirrors local video by default; remote participants are never mirrored).

### Microsoft Teams Adapter
- Inspects selectors:
  - `video[id*="local" i]`
  - `video[id*="self" i]`
  - `div[data-cid*="me" i] video`
  - `div[id*="local-video" i] video`
  - `div[aria-label*="me" i] video`

### Dynamic Observation
A persistent `MutationObserver` on `document.body` monitors subtree additions and attribute changes (`data-participant-id`, `class`, `style`). If Meet or Teams destroys and recreates the self-view element during a layout switch, SnapMagic automatically re-binds within one tick.

---

## 6. Modular Effects Architecture (SnapMagic Effects Studio)

The effects engine is decoupled from the gesture recognition pipeline using a modular plug-and-play architecture.

```mermaid
graph LR
    Registry["EffectsRegistry"]
    Base["BaseMagicEffect Interface"]
    
    E1["Magic Sparkle"]
    E2["Fire Disintegration"]
    E3["Ice Freeze"]
    E4["Digital Glitch"]
    E5["Smoke"]
    E6["Black Hole"]
    E7["Teleportation"]
    E8["Pixel Disintegration"]
    E9["Golden Dust"]
    E10["Hologram Fade"]
    ECustom["Custom Effects..."]

    Base --> E1
    Base --> E2
    Base --> E3
    Base --> E4
    Base --> E5
    Base --> E6
    Base --> E7
    Base --> E8
    Base --> E9
    Base --> E10
    Base --> ECustom

    E1 --> Registry
    E2 --> Registry
    E3 --> Registry
    E4 --> Registry
    E5 --> Registry
    E6 --> Registry
    E7 --> Registry
    E8 --> Registry
    E9 --> Registry
    E10 --> Registry
    ECustom --> Registry

    Registry -->|Dispatch Disappear| Engine["MagicParticleEngine"]
    Registry -->|Dispatch Reappear| Engine
```

### Common Interface Contract
Every effect class extends `BaseMagicEffect` and implements five standardized lifecycle methods:
- `initialize(canvas, ctx)`: Attaches the target rendering context and calculates resolution scaling.
- `playDisappear(rect, options, onComplete)`: Executes the progressive visual disintegration of the target bounding box and invokes `onComplete` upon animation termination.
- `playAppear(rect, options, onComplete)`: Executes the inward convergent reconstruction of the target bounding box.
- `updateSettings(customSettings)`: Overrides default duration, particle density, size, speed, glow, or palette colors.
- `cleanup()`: Cancels any active `requestAnimationFrame` IDs and clears canvas frame buffers.

### Adding New Custom Effects
Developers can add custom effects without modifying gesture detection or platform adapters by simply implementing a new subclass of `BaseMagicEffect`:

```javascript
class MatrixRainEffect extends BaseMagicEffect {
  constructor() {
    super({
      id: 'matrix-rain',
      name: 'Matrix Rain',
      category: 'Sci-Fi',
      icon: '🟩'
    });
  }

  playDisappear(rect, options, onComplete) {
    // Custom canvas animation loop
  }

  playAppear(rect, options, onComplete) {
    // Custom canvas appearance loop
  }
}

// Register into registry
effectsRegistry.registerCustomEffect(new MatrixRainEffect());
```
