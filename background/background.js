/**
 * SnapMagic - Background Service Worker (Manifest V3)
 * Manages extension lifecycle, keyboard shortcuts, extension state, and tab coordination.
 */

const DEFAULT_SETTINGS = {
  enabled: true,
  particleIntensity: 80, // 30 to 150
  particleTheme: 'violet', // 'violet', 'cyan', 'gold', 'emerald'
  selectedDisappearEffect: 'magic-sparkle',
  selectedReappearEffect: 'magic-sparkle',
  effectsFavorites: ['magic-sparkle', 'fire-disintegration', 'teleportation'],
  soundEnabled: true,
  soundVolume: 75, // 0 to 100
  state: 'visible' // 'visible' | 'hidden' | 'animating'
};

// Initialize settings on install
chrome.runtime.onInstalled.addListener(async (details) => {
  console.log('[SnapMagic Background] Extension installed/updated:', details.reason);

  const current = await chrome.storage.sync.get(null);
  const updated = { ...DEFAULT_SETTINGS, ...current };
  await chrome.storage.sync.set(updated);

  updateBadge(updated.enabled);

  // Open unified single Admin page on first install
  if (details.reason === 'install') {
    const adminUrl = chrome.runtime.getURL('admin/admin.html');
    chrome.tabs.create({ url: adminUrl });
  }
});

// Update extension icon badge
function updateBadge(enabled, state = 'visible') {
  if (!enabled) {
    chrome.action.setBadgeText({ text: 'OFF' });
    chrome.action.setBadgeBackgroundColor({ color: '#4B5563' });
  } else if (state === 'HIDDEN' || state === 'hidden') {
    chrome.action.setBadgeText({ text: 'HIDE' });
    chrome.action.setBadgeBackgroundColor({ color: '#E50925' });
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

  const settings = await chrome.storage.sync.get(['enabled']);
  if (!settings.enabled) {
    console.log('[SnapMagic Background] Extension disabled, ignoring command.');
    return;
  }

  switch (command) {
    case 'disappear-trigger':
      chrome.tabs.sendMessage(activeTab.id, { action: 'TRIGGER_DISAPPEAR', source: 'shortcut' })
        .catch(() => {});
      break;

    case 'reappear-trigger':
      chrome.tabs.sendMessage(activeTab.id, { action: 'TRIGGER_REAPPEAR', source: 'shortcut' })
        .catch(() => {});
      break;

    case 'toggle-disguise':
      chrome.tabs.sendMessage(activeTab.id, { action: 'TOGGLE_DISGUISE', source: 'shortcut' })
        .catch(() => {});
      break;
  }
});

// Listen for messages from content scripts or popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'STATE_CHANGED') {
    updateBadge(message.enabled, message.visibilityState);
    sendResponse({ success: true });
  } else if (message.action === 'OPEN_ADMIN') {
    const adminUrl = chrome.runtime.getURL('admin/admin.html');
    chrome.tabs.create({ url: adminUrl });
    sendResponse({ success: true });
  } else if (message.action === 'GET_ACTIVE_TAB_INFO') {
    chrome.tabs.query({ active: true, currentWindow: true }).then(([tab]) => {
      sendResponse({ tab });
    });
    return true;
  }
});
