/**
 * SnapMagic - Background Service Worker (Manifest V3)
 * Manages extension lifecycle, keyboard shortcuts, extension state, and tab coordination.
 */

const DEFAULT_SETTINGS = {
  enabled: true,
  gestureEnabled: true,
  sensitivity: 70, // 1 to 100
  holdDuration: 350, // ms hold duration for V-gesture (200 to 900ms)
  cooldown: 1400, // ms between gesture triggers
  particleIntensity: 80, // 20 to 150
  particleTheme: 'violet', // 'violet', 'cyan', 'gold', 'emerald'
  selectedDisappearEffect: 'magic-sparkle',
  selectedReappearEffect: 'magic-sparkle',
  effectsFavorites: ['magic-sparkle', 'fire-disintegration', 'teleportation'],
  soundEnabled: true,
  soundVolume: 75, // 0 to 100
  cameraPermissionGranted: false,
  state: 'visible' // 'visible' | 'hidden' | 'animating'
};

// Initialize settings on install
chrome.runtime.onInstalled.addListener(async (details) => {
  console.log('[SnapMagic Background] Extension installed/updated:', details.reason);
  
  const current = await chrome.storage.sync.get(null);
  const updated = { ...DEFAULT_SETTINGS, ...current };
  await chrome.storage.sync.set(updated);

  // Set initial badge
  updateBadge(updated.enabled);

  // Open branded onboarding wizard on first installation
  if (details.reason === 'install') {
    const onboardingUrl = chrome.runtime.getURL('onboarding/onboarding.html');
    chrome.tabs.create({ url: onboardingUrl });
  }
});

// Update extension icon badge
function updateBadge(enabled, state = 'visible') {
  if (!enabled) {
    chrome.action.setBadgeText({ text: 'OFF' });
    chrome.action.setBadgeBackgroundColor({ color: '#4B5563' });
  } else if (state === 'hidden') {
    chrome.action.setBadgeText({ text: 'HIDE' });
    chrome.action.setBadgeBackgroundColor({ color: '#8B5CF6' });
  } else {
    chrome.action.setBadgeText({ text: 'ON' });
    chrome.action.setBadgeBackgroundColor({ color: '#3B82F6' });
  }
}

// Listen for keyboard commands
chrome.commands.onCommand.addListener(async (command) => {
  console.log('[SnapMagic Background] Command received:', command);
  
  const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!activeTab || !activeTab.id) return;

  const settings = await chrome.storage.sync.get(['enabled', 'gestureEnabled']);
  if (!settings.enabled && command !== 'toggle-detection') {
    console.log('[SnapMagic Background] Extension disabled, ignoring command.');
    return;
  }

  switch (command) {
    case 'disappear-trigger':
      chrome.tabs.sendMessage(activeTab.id, { action: 'TRIGGER_DISAPPEAR', source: 'shortcut' })
        .catch(() => {/* tab might not be a supported meeting page */});
      break;

    case 'reappear-trigger':
      chrome.tabs.sendMessage(activeTab.id, { action: 'TRIGGER_REAPPEAR', source: 'shortcut' })
        .catch(() => {/* tab might not be a supported meeting page */});
      break;

    case 'toggle-detection': {
      const nextState = !settings.gestureEnabled;
      await chrome.storage.sync.set({ gestureEnabled: nextState });
      chrome.tabs.sendMessage(activeTab.id, { action: 'SET_GESTURE_STATE', gestureEnabled: nextState })
        .catch(() => {});
      break;
    }
  }
});

// Listen for messages from content scripts or popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'STATE_CHANGED') {
    updateBadge(message.enabled, message.visibilityState);
    sendResponse({ success: true });
  } else if (message.action === 'OPEN_TEST_ROOM') {
    const testRoomUrl = chrome.runtime.getURL('test-room/test-room.html');
    chrome.tabs.create({ url: testRoomUrl });
    sendResponse({ success: true });
  } else if (message.action === 'OPEN_EFFECTS_STUDIO') {
    const studioUrl = chrome.runtime.getURL('studio/studio.html');
    chrome.tabs.create({ url: studioUrl });
    sendResponse({ success: true });
  } else if (message.action === 'GET_ACTIVE_TAB_INFO') {
    chrome.tabs.query({ active: true, currentWindow: true }).then(([tab]) => {
      sendResponse({ tab });
    });
    return true; // Keep channel open for async response
  }
});
