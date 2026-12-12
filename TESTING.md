# SnapMagic – Sample Test Cases & Automated Verification Suite

This document contains the complete sample test cases covering SnapMagic's button-driven disappearance/reappearance controls, single unified Admin page (`admin/admin.html`), outgoing WebRTC stream transformation, and audio passthrough.

---

## Automated Test Suites

| Command | Scope | Files |
|---|---|---|
| `npm test` | Unit & JSDOM integration tests (Manifest V3, State Machine, Registry, Platform Adapters, Particle Engine) | `tests/*.test.js` |
| `npm run test:e2e` | Real Chromium MV3 browser E2E suite with fake camera/mic streams | `tests/e2e-chrome.mjs` |
| `npm run test:all` | Runs full unit + DOM + real Chromium E2E test suites | All |

---

## Sample Test Cases

### 1. Manifest V3 & Single Admin Architecture (`tests/browser-manifest.test.js`)
| ID | Scenario | Expected Result |
|---|---|---|
| **TC-MF-01** | Extension Manifest & Options Page | `manifest_version` is `3`, `options_page` points to `admin/admin.html`, and all icon files exist on disk. |
| **TC-MF-02** | Zero Legacy Multi-Pages or Gestures | Redundant `studio/`, `test-lab/`, `test-room/`, `onboarding/`, `gesture-detector.js`, and `lib/mediapipe/` are absent. |
| **TC-MF-03** | MAIN-World Camera Interceptor | `content/camera-interceptor.js` loads at `document_start` in `MAIN` world on Google Meet & Microsoft Teams. |
| **TC-MF-04** | Keyboard Shortcut Commands | `disappear-trigger` (`Alt+Shift+D`), `reappear-trigger` (`Alt+Shift+R`), and `toggle-disguise` (`Alt+Shift+S`) are registered. |

### 2. Visibility State Machine (`tests/visibility-state-manager.test.js`)
| ID | Scenario | Expected Result |
|---|---|---|
| **TC-VS-01** | Initial State | Starts in `VISIBLE`; `canDisappear()` is `true`, `canReappear()` is `false`. |
| **TC-VS-02** | Disappear Sequence | Calling `disappear()` transitions `VISIBLE -> DISAPPEARING -> HIDDEN`, triggers audio, particles, and `hideLocalVideo()`. |
| **TC-VS-03** | Duplicate Protection | Repeated `disappear()` while `DISAPPEARING` or `HIDDEN` is rejected cleanly. |
| **TC-VS-04** | Reappear Sequence | Calling `reappear()` transitions `HIDDEN -> REAPPEARING -> VISIBLE` and restores original video. |
| **TC-VS-05** | Single-Button Toggle | Calling `toggle()` switches `VISIBLE -> HIDDEN` and `HIDDEN -> VISIBLE`. |
| **TC-VS-06** | Immediate Fade & Lazy Lookup | Adds `.snapmagic-video-disappearing` immediately and resolves late-mounted video lazily via adapter. |
| **TC-VS-07** | Emergency Restore & Auto-Recovery | `emergencyRestore()` resets from any state to `VISIBLE`; `ERROR` state auto-recovers after 2.5s. |

### 3. Platform Video Detection & Masking (`tests/platform-adapters.test.js`)
| ID | Scenario | Expected Result |
|---|---|---|
| **TC-PA-01** | Ignore Internal Capture Element | `#snapmagic-raw-camera` (`data-snapmagic-source="raw-feed"`, `<30px`) is ignored. |
| **TC-PA-02** | Interceptor Tag Priority | `<video data-snapmagic-local="true">` is prioritized over remote participant videos. |
| **TC-PA-03** | Meet & Teams Selectors | Locates `div[data-self-name] video` (Google Meet) and `div[data-cid*="me"] video` (MS Teams). |
| **TC-PA-04** | Opaque Tile Masking | Hides `<video>` and non-particle `<canvas>` elements inside container (`opacity: 0 !important`) and renders opaque `.snapmagic-hidden-badge`. |
| **TC-PA-05** | Clean Video Restoration | Removes hidden classes/attributes, restores inline opacity, and hides disguise badge. |

### 4. Particle Engine & 10 Effects (`tests/particle-engine.test.js`, `tests/effects-registry.test.js`)
| ID | Scenario | Expected Result |
|---|---|---|
| **TC-PE-01** | Full-Frame Canvas Overlay | Canvas mounts with `position: absolute`, `width: 100%`, `height: 100%`, `zIndex: 10000`, `pointerEvents: none`. |
| **TC-PE-02** | Local Coordinate Normalization | `getDrawRect()` and `normalizeRect()` return `{ left: 0, top: 0, width, height }` preventing corner-offset bugs. |
| **TC-PE-03** | All 10 Effect Lifecycles | Every effect (`magic-sparkle` through `hologram`) completes `initialize()`, `playDisappear()`, `playAppear()`, and `cleanup()` without throwing. |
| **TC-ER-01** | Independent Selection & JSON Sync | Supports separate disappear/reappear effects and round-trip preset export/import. |

### 5. Real Browser E2E Scenarios (`tests/e2e-chrome.mjs`)
| ID | Scenario | Expected Result |
|---|---|---|
| **E2E-01** | Extension Service Worker Boot | Unpacked MV3 extension loads cleanly and starts `background.js`. |
| **E2E-02** | Popup Button Dashboard | Popup renders **Disappear**, **Reappear**, **Emergency Restore**, local preview buttons, and a single **Open SnapMagic Admin** button. |
| **E2E-03** | Admin Stage Webcam & Diagnostics | In `admin/admin.html`, Live Webcam fades out (`hidden`) behind the disguise overlay on **Disappear**, restores on **Reappear**, and Diagnostics passes **10/10** effects. |
| **E2E-04** | Google Meet Call Simulation | Unobstructed top-center floating pill renders inside viewport, responds to **✨ Disappear**, transforms outgoing canvas pixels to dark disguise, preserves live microphone audio, and restores on **🌟 Reappear** & **↺ Restore**. |
| **E2E-05** | Microsoft Teams Call Simulation | Detects MS Teams self-view tile, toggles local + outgoing disguise on button clicks, and restores cleanly. |
