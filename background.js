import { route } from './routes.js';
import { update, status, runBundled } from './updater.js';

const getSetting = async (key) => (await chrome.storage.local.get({ [key]: true }))[key];

// ── TV Mode ──

async function redirect(tabId, address) {
  if (!address) return;
  const target = await route(address, await getSetting('tvModeEnabled'));
  if (target) chrome.tabs.update(tabId, { url: target });
}

chrome.tabs.onUpdated.addListener((tabId, change, tab) => {
  if (change.status === 'loading' || change.url) redirect(tabId, tab.url);
});

chrome.storage.onChanged.addListener(async (changes) => {
  if (!changes.tvModeEnabled) return;
  for (const tab of await chrome.tabs.query({ url: '*://*.youtube.com/*' })) {
    redirect(tab.id, tab.url);
    if (!changes.tvModeEnabled.newValue) leaveFullscreen(tab.windowId);
  }
});

// ── Fullscreen ──
// The window goes fullscreen, not the page, so that Escape still reaches the page.
// What the window was like before is kept in session storage, because Chrome stops
// this worker when it is idle.

const windowKey = (id) => `window${id}`;

async function enterFullscreen(windowId) {
  if (!(await getSetting('autoFullscreenEnabled'))) return;
  const { state, top, left, width, height } = await chrome.windows.get(windowId);
  if (state === 'fullscreen') return;
  await chrome.storage.session.set({
    [windowKey(windowId)]: state === 'maximized' ? { state } : { state: 'normal', top, left, width, height }
  });
  await chrome.windows.update(windowId, { state: 'fullscreen' });
}

async function restoreWindow(windowId) {
  const key = windowKey(windowId);
  const saved = (await chrome.storage.session.get(key))[key];
  if (!saved || (await chrome.windows.get(windowId)).state === 'fullscreen') return;
  await chrome.storage.session.remove(key);
  await chrome.windows.update(windowId, saved);
}

async function leaveFullscreen(windowId) {
  const key = windowKey(windowId);
  if (!(await chrome.storage.session.get(key))[key]) return;
  await chrome.windows.update(windowId, { state: 'normal' });
  await restoreWindow(windowId);
}

chrome.windows.onRemoved.addListener((id) => chrome.storage.session.remove(windowKey(id)));

// ── Messages ──

chrome.runtime.onMessage.addListener((message, { tab }, reply) => {
  switch (message) {
    case 'shown':
      enterFullscreen(tab.windowId);
      break;
    case 'resized':
      restoreWindow(tab.windowId);
      break;
    case 'run-bundled':
      runBundled(tab.id);
      break;
    case 'status':
      status().then(reply);
      return true;
    case 'update':
      update().then(status).then(reply);
      return true;
  }
});

// ── Updates ──

chrome.runtime.onInstalled.addListener(async () => {
  // A new version of the extension may bring a newer bundled copy than the saved one.
  await chrome.storage.local.remove('script');
  chrome.alarms.create('update', { periodInMinutes: 12 * 60 });
  update();
});
chrome.runtime.onStartup.addListener(update);
chrome.alarms.onAlarm.addListener(update);
