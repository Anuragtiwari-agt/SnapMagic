# SnapMagic – System Architecture & Technical Specifications

This document provides a comprehensive technical overview of the SnapMagic architecture, detailing the data flow, computer vision kinematics, Two-Finger V Gesture recognition algorithms, canvas rendering engine, platform adapters, and WebRTC preservation strategy.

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
        Detector["VGestureDetector\n(MediaPipe Hands 21 Landmarks)"]
        Kinematics["V-Sign Kinematics Engine\n(Invariance & Spread Angle Geometry)"]
        Audio["MagicAudioSynthesizer\n(Web Audio API)"]
        Particles["MagicParticleEngine\n(60 FPS HTML5 Canvas)"]
        Coordinator["Content Coordinator\n(content.js)"]
        HUD["Floating HUD Pill & Aura Disguise"]
    end

    subgraph Background & Extension UI
        Worker["Background Service Worker\n(background.js)"]
        Storage["chrome.storage.sync\n(User Preferences)"]
        Popup["Popup Dashboard\n(V-Gesture Guide, Hold Slider & FX)"]
        Studio["Effects Studio\n(10 Effects Library & Presets)"]
        Shortcuts["Chrome Commands API\n(Alt+Shift+D / Alt+Shift+R)"]
    end

    MeetTeams -->|Mutation Observer| Adapter
    Adapter -->|Mirrored Video Element| LocalVideo
    LocalVideo -->|Direct Frame Stream| Detector
    Detector --> Kinematics
    Kinematics -->|Stable V-Gesture Event| Coordinator
    Coordinator --> Particles
    Coordinator --> Audio
    Coordinator --> HUD
    Coordinator -->|Safe Mask / Unmask| LocalVideo

    Storage <-->|Sync| Coordinator
    Storage <-->|Sync| Popup
    Storage <-->|Sync| Studio
    Shortcuts --> Worker
    Worker -->|Message Passing| Coordinator
    Popup -->|Manual Override| Coordinator
```

---

## 1. Two-Finger V Gesture (Peace Sign ✌️) Biomechanical Modeling

The Two-Finger V Sign (Peace Sign) is characterized by extended index and middle fingers, folded ring and little fingers, and a tucked thumb. SnapMagic detects this gesture accurately while rejecting random hand waving, open palms, fists, thumbs-up, and single pointing fingers.

### A. Coordinate Scale Normalization
To achieve distance-invariance (working whether the hand is close to or far from the webcam), all Euclidean measurements are normalized by the palm scale $S_{palm}$:
$$S_{palm} = \text{distance}(\text{Wrist}_0, \text{MiddleKnuckle}_9)$$

### B. Invariant Finger Extension Check
Unlike naive algorithms that check if landmark $y$ coordinates are smaller than knuckle $y$ coordinates (which fails if the hand is tilted or inverted), SnapMagic checks the straightness ratio and the extension distance:
1. **Index Finger**:
   $$\text{extensionRatio}_{index} = \frac{\text{dist}(\text{MCP}_5, \text{Tip}_8)}{\text{dist}(\text{MCP}_5, \text{PIP}_6) + \text{dist}(\text{PIP}_6, \text{DIP}_7) + \text{dist}(\text{DIP}_7, \text{Tip}_8)}$$
   $$\text{distFromWrist}_{norm} = \frac{\text{dist}(\text{Wrist}_0, \text{Tip}_8)}{S_{palm}} \ge 1.15$$
   The finger is classified as extended if $\text{extensionRatio} \ge 0.78$ and $\text{distFromWrist}_{norm} \ge 1.15$.
2. **Middle Finger**:
   Calculated identically for landmarks $\text{MCP}_9 \to \text{Tip}_{12}$.

### C. Invariant Finger Folding Check
1. **Ring Finger**:
   $$\text{distFromWrist}_{norm} = \frac{\text{dist}(\text{Wrist}_0, \text{Tip}_{16})}{S_{palm}} \le 1.10$$
   $$\text{distFromMCP}_{norm} = \frac{\text{dist}(\text{MCP}_{13}, \text{Tip}_{16})}{S_{palm}} \le 0.70$$
2. **Pinky Finger**:
   $$\text{distFromWrist}_{norm} = \frac{\text{dist}(\text{Wrist}_0, \text{Tip}_{20})}{S_{palm}} \le 1.05$$
   $$\text{distFromMCP}_{norm} = \frac{\text{dist}(\text{MCP}_{17}, \text{Tip}_{20})}{S_{palm}} \le 0.65$$
3. **Thumb Folding**:
   $$\text{dist}(\text{Tip}_4, \text{IndexMCP}_5) / S_{palm} \le 0.85 \quad\text{or}\quad \text{dist}(\text{Tip}_4, \text{RingMCP}_{13}) / S_{palm} \le 0.85$$

### D. V-Shape Geometry & Angular Separation
To ensure the index and middle fingers form a distinct 'V' rather than being pressed together (which would resemble a salute or two-finger point):
1. **Angular Spread $\theta_V$**:
   $$\vec{v}_{index} = \text{Tip}_8 - \text{MCP}_5, \quad \vec{v}_{middle} = \text{Tip}_{12} - \text{MCP}_9$$
   $$\theta_V = \arccos\left(\frac{\vec{v}_{index} \cdot \vec{v}_{middle}}{\|\vec{v}_{index}\| \|\vec{v}_{middle}\|}\right)$$
   $$\text{Valid V range: } 8^\circ \le \theta_V \le 65^\circ$$
2. **Fingertip Separation**:
   $$\frac{\text{dist}(\text{Tip}_8, \text{Tip}_{12})}{S_{palm}} \ge 0.22$$

### E. Orientation Invariance (Palm-Facing & Back-Facing)
By computing the cross product between the palm vectors:
$$\vec{u} = \text{IndexMCP}_5 - \text{Wrist}_0, \quad \vec{v} = \text{PinkyMCP}_{17} - \text{Wrist}_0$$
$$\vec{N}_{palm} = \vec{u} \times \vec{v}$$
The $z$-component of $\vec{N}_{palm}$ indicates whether the palm or the back of the hand is facing the camera. The extension and fold constraints are symmetric under reflection and operate accurately regardless of palm facing direction.

---

## 2. Gesture State Machine & Release-to-Retrigger Invariant

To satisfy the requirement that a single hold does not rapidly oscillate, and that disappearing and reappearing requires distinct intentional actions, SnapMagic implements a 5-state automaton:

```mermaid
stateDiagram-v2
    [*] --> WAITING_FOR_HAND
    WAITING_FOR_HAND --> HAND_DETECTED : Hand landmark visible
    HAND_DETECTED --> WAITING_FOR_HAND : Hand leaves frame
    HAND_DETECTED --> V_GESTURE_HOLDING : Valid V-Sign detected
    V_GESTURE_HOLDING --> HAND_DETECTED : V-Sign broken before hold duration
    V_GESTURE_HOLDING --> TRIGGERED : Hold duration elapsed (~350ms)
    TRIGGERED --> WAITING_FOR_RELEASE : Action dispatched (Disappear/Reappear)
    WAITING_FOR_RELEASE --> COOLDOWN : Hand lowered / fingers relaxed
    COOLDOWN --> WAITING_FOR_HAND : Cooldown period elapsed (1.4s)
```

- **`WAITING_FOR_RELEASE`**: Crucial guard state. Even if the user keeps their fingers in a perfect V shape for 10 minutes, the state machine will **never** trigger a second time until the user lowers their hand or relaxes their fingers into an invalid gesture for at least 150ms.
- **Configurable Hold Duration**: Users can configure the hold duration in the popup between 200ms and 900ms (default 350ms) to match their personal cadence.

---

## 3. WebRTC Stream & Camera Hardware Preservation

A critical engineering requirement of SnapMagic is that **it must never disrupt the actual camera or WebRTC peer stream**.

### The SnapMagic Non-Destructive Invariant
1. SnapMagic reads video frames directly from the existing local `<video>` element on the meeting webpage.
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
   - When the user performs the second V gesture, the detector immediately recognizes the gesture and restores visibility instantly with zero video initialization lag!

---

## 4. Visual Particle Engine & Procedural Sound Synthesizer

- **Rendering Layer**: High-performance HTML5 `<canvas>` positioned over the meeting self-view tile with hardware-accelerated 2D context.
- **Particle System**: 10 distinct particle simulations running at 60 FPS.
- **Audio Synthesizer**: Web Audio API oscillator, noise buffer, and biquad filter nodes synthesize custom audio for each effect without external audio assets.
- **Fail-Safe Mechanism**: The floating HUD pill and keyboard shortcuts (`Alt+Shift+D`, `Alt+Shift+R`, `Alt+Shift+S`) provide instant manual overrides.
