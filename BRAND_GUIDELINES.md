# SnapMagic – Official Brand Guidelines & Identity Specifications

---

## 1. Brand Identity Overview

**SnapMagic** is a gesture-controlled Chrome extension that allows users to disappear and reappear during Google Meet and Microsoft Teams calls with a Two-Finger V gesture (Peace Sign ✌️).

The brand identity communicates:
- **Magic & Mystery**: Cosmic energy, transformation, and celestial sparkles.
- **Gesture Kinetic Motion**: Dynamic vortex aperture, celestial starburst, and energy arcs.
- **Technology & Innovation**: Clean geometric sans typography, precision vectors, and pure functional minimalism.
- **Authority & Speed**: Bold high-contrast red, deep black, and pure white palette.

---

## 2. Brand Color Palette

The official SnapMagic identity is strictly built on a 3-color palette:

| Color Role | Hex | RGB | Purpose |
|---|---|---|---|
| **Deep Black** | `#0B0B0D` | `rgb(11, 11, 13)` | Obsidian surfaces, background canvas, typography on light surfaces |
| **Premium Red** | `#E50925` | `rgb(229, 9, 37)` | Energy arc, action buttons, active states, ignition sparks |
| **Pure White** | `#FFFFFF` | `rgb(255, 255, 255)` | Center celestial starburst, high-contrast headings, icons |
| *Red Light (Hover)* | `#FF1F3A` | `rgb(255, 31, 58)` | Interactive button hover and particle highlights |
| *Surface Dark* | `#121217` | `rgb(18, 18, 23)` | Elevated cards and floating panels |

---

## 3. Logo Anatomy & Construction

The SnapMagic symbol is constructed on a **$256 \times 256$ square grid**:
1. **The Kinetic Snap Arc**: An outer aperture loop sweeping clockwise from $(64, 128)$ with curvature $R=92$, representing the kinetic motion of a finger snap.
2. **The Opposing Tension Trigger**: An upper-right arc representing thumb pressure before the release.
3. **The Celestial Starburst**: A 4-point diamond star in pure white (`#FFFFFF`) at the focal center $(132, 128)$, representing the magical energy release.
4. **The Quantum Transition Particles**: Five discrete orbital particles along the vortex path $(r=6, 5, 4, 3.5, 3)$ symbolizing digital dematerialization.

---

## 4. Logo Variations Collection

All production vector files are located in `assets/branding/logo/`:

- **Primary Logo Lockup** (`snapmagic-logo.svg` / `snapmagic-horizontal.svg`):
  - Symbol mark on the left + "Snap" in white + "Magic" in red on the right.
  - Used in headers, navigation bars, and marketing banners.
- **Symbol-Only Mark** (`snapmagic-symbol.svg`):
  - Standalone squircle mark on deep black background.
  - Used for Chrome browser toolbar, app icons, and compact interfaces.
- **Vertical / Stacked Logo** (`snapmagic-vertical.svg`):
  - Centered symbol above wordmark with uppercase subtitle `GESTURE VIDEO CONTROLS`.
  - Used for splash screens, onboarding, and promotional media.
- **White Monochrome** (`snapmagic-white.svg`):
  - 100% pure white silhouette on transparent background for dark surfaces.
- **Black Monochrome** (`snapmagic-black.svg`):
  - 100% deep black silhouette on transparent background for light/print surfaces.
- **Red Monochrome** (`snapmagic-red.svg`):
  - 100% crimson red silhouette on transparent background.

---

## 5. Chrome Extension Icon Suite

Located in both `icons/` and `assets/branding/icons/`:

- `icon16.png` ($16 \times 16\text{ px}$): Optimized for browser extension toolbar.
- `icon32.png` ($32 \times 32\text{ px}$): High-DPI Windows taskbar and tabs.
- `icon48.png` ($48 \times 48\text{ px}$): Extension management page (`chrome://extensions`).
- `icon128.png` ($128 \times 128\text{ px}$): Chrome Web Store listing icon.
- `icon512.png` ($512 \times 512\text{ px}$): Hi-res promotional and store asset.
- `favicon.ico` ($16, 32, 48\text{ px}$ multi-resolution): Web dashboards and test rooms.

---

## 6. Logo Particle Assembly Animation

- **CSS Keyframes**: `assets/branding/animation/logo-animation.css`
- **JavaScript Engine**: `assets/branding/animation/logo-animation.js`
- **Behavior**:
  1. Spawns 55 orbital red and white particles on the perimeter.
  2. Particles accelerate inward with cubic easing towards the symbol contour.
  3. A radial sparkle flare burst ignites at the center.
  4. The settled SnapMagic symbol smoothly materializes with breathing glow.
  5. The canvas loop terminates cleanly to ensure 0 background CPU usage.

---

## 7. Design System & Tokens

Centrally managed in:
- `styles/design-tokens.css`: Standard CSS custom properties for brand colors, surfaces, typography, shadows, radii, and timings.
- `styles/branding.css`: Utility classes for `.sm-brand-lockup`, `.sm-btn-brand`, `.sm-btn-secondary`, `.sm-badge-pro`, etc.

---

## 8. Quality Assurance & Verification Report

- **SVG Geometry Audit**: Evaluated with `svg_audit.py` $\to$ Score: **99/100**. Clean vector paths, 0 rasters, 0 live text dependencies, 0 incompatible filters.
- **Scaling Validation**: Tested across the size ladder (16px, 32px, 48px, 128px, 512px). The kinetic arc and white starburst remain crisp and recognizable down to 16px.
- **Background Contrast**: Validated on pure black (`#0B0B0D`), deep gray (`#121217`), and pure white (`#FFFFFF`).
- **Interactive Verification Board**: Accessible directly at `assets/branding/previews/brand-showcase.html`.
