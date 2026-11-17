# SnapMagic – Installation & Setup Guide

This guide walks you through installing and testing SnapMagic as an unpacked Google Chrome Extension.

---

## 📋 Prerequisites

- **Google Chrome** (v109 or newer recommended).
- A working webcam.
- Permissions to load unpacked developer extensions in Chrome.

---

## 🛠️ Step-by-Step Installation

### Step 1: Open Chrome Extensions Manager
1. Launch Google Chrome.
2. In the URL bar, type:
   ```text
   chrome://extensions
   ```
   and press **Enter**.

### Step 2: Enable Developer Mode
1. In the top-right corner of the Extensions page, toggle the **Developer mode** switch to **ON**.
2. A new action bar with three buttons will appear:
   - *Load unpacked*
   - *Pack extension*
   - *Update*

### Step 3: Load the SnapMagic Extension
1. Click the **Load unpacked** button.
2. Navigate to the project root directory:
   ```text
   C:\Users\ANURAG TIWARI\OneDrive\Desktop\BHAIYA\SnapMagic
   ```
3. Click **Select Folder**.
4. The **SnapMagic – Gesture Disappear & Reappear** card will appear in your installed extensions list.

---

## 🧪 Verifying the Installation

### 1. Standalone V-Gesture Testing Studio
Upon installation, SnapMagic automatically opens the **V-Gesture Studio** (`test-room/test-room.html`). If not, you can open it anytime:
1. Click the puzzle icon (Extensions) in Chrome's top bar and pin **SnapMagic**.
2. Click the SnapMagic icon to open the popup dashboard.
3. Click the **🚀 Open Gesture Studio Playground** button at the bottom.
4. Allow camera permissions when prompted.
5. Bring your hand into the webcam frame. You will see:
   - Live skeleton bones with green highlights on extended index and middle fingers.
   - Real-time kinematic tracking meters for hold progress and V-spread angle.
   - Practice showing the Two-Finger V sign (✌️)!

### 2. Testing on Google Meet
1. Open [Google Meet](https://meet.google.com).
2. Start or join an "Instant Meeting".
3. Notice the small **✨ SnapMagic** floating HUD pill attached to your self-view tile in the top-right corner.
4. Show the Two-Finger V sign (✌️) in front of your camera:
   - The selected particle burst will ignite!
   - Your local tile will smoothly fade out and display the cosmic disguise badge.
5. Lower your hand, then show the V sign again:
   - The reverse particle vortex converges and restores your video feed seamlessly.

### 3. Testing on Microsoft Teams
1. Open [Microsoft Teams Web](https://teams.microsoft.com).
2. Join a meeting or start a test call with video turned on.
3. SnapMagic will automatically attach to your local video tile.

---

## ⚙️ Keyboard Shortcut Customization

If you prefer custom hotkeys or if `Alt+Shift+D` conflicts with existing OS shortcuts:
1. In Chrome, navigate to:
   ```text
   chrome://extensions/shortcuts
   ```
2. Locate **SnapMagic – Gesture Disappear & Reappear**.
3. Reassign hotkeys for:
   - *Trigger magical disappearance*
   - *Trigger magical reappearance*
   - *Toggle gesture detection*

---

## ❓ Troubleshooting

| Issue | Resolution |
|---|---|
| **Camera denied in Test Room** | Click the lock/tune icon on the left of the Chrome address bar, ensure Camera is set to "Allow", and click "Restart Camera". |
| **Gesture not triggering easily** | Open the extension popup and increase **V-Sign Sensitivity** to 80%–90%, or decrease **Hold Duration** to 250ms. Ensure good lighting on your hand. |
| **Gesture triggering too frequently** | Increase the **Hold Duration** slider to 450ms–600ms, or increase **Gesture Cooldown** to 1.8s–2.2s. |
| **Video stays hidden after tab reload** | SnapMagic will auto-reset visibility upon meeting page refresh, or press `Alt+Shift+R` to force restore. |
