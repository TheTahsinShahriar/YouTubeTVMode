// Runs beside the page: reads settings, starts TizenTube and talks to the extension.
// page.js does the work inside the page. The two talk through events.

const DEFAULTS = {
  autoFullscreenEnabled: true,
  backgroundPlaybackEnabled: true,
  highQualityThumbnailsEnabled: true,
  keyRemappingEnabled: true,
  leanbackModeEnabled: false,
  miniPlayerEnabled: true
};

const tell = (name, detail) =>
  document.dispatchEvent(new CustomEvent(`yttvm-${name}`, { detail: JSON.stringify(detail) }));
const listen = (name, run) =>
  document.addEventListener(`yttvm-${name}`, (event) => run(event.detail && JSON.parse(event.detail)));
// Fails when the extension was reloaded or updated while the page stayed open.
const send = (message) => chrome.runtime?.id && chrome.runtime.sendMessage(message);

// ── Settings ──

const stored = chrome.storage.local.get(null);

async function sendSettings() {
  tell('settings', await chrome.storage.local.get(DEFAULTS));
}
stored.then(sendSettings);
chrome.storage.onChanged.addListener((changes) => {
  if (Object.keys(changes).some((key) => key in DEFAULTS)) sendSettings();
});

listen('save', (settings) => {
  for (const [key, value] of Object.entries(settings)) {
    if (key in DEFAULTS) chrome.storage.local.set({ [key]: value === true });
  }
});

// ── TizenTube ──

const CONFIG = 'ytaf-configuration';
const SIDEBAR_IDS = {
  SEARCH: 'search',
  WHAT_TO_WATCH: 'FEtopics',
  TROPHY: 'FEtopics_sports',
  NEWS: 'FEtopics_news',
  YOUTUBE_MUSIC: 'FEtopics_music',
  BROADCAST: 'FEtopics_podcasts',
  CLAPPERBOARD: 'FEtopics_movies',
  LIVE: 'FEtopics_live',
  GAMING: 'FEtopics_gaming',
  SUBSCRIPTIONS: 'FEsubscriptions',
  TAB_LIBRARY: 'FElibrary',
  TAB_MORE: 'FEtopics_more'
};

// TizenTube keeps its own settings. The first time, fill them from the settings that
// version 1 of this extension had for the same features.
function fillConfig(old) {
  if (localStorage.getItem(CONFIG)) return;
  localStorage.setItem(CONFIG, JSON.stringify({
    enableAdBlock: old.adBlockEnabled !== false,
    preferredVideoQuality: old.forceResolutionEnabled !== false ? '2160p' : 'auto',
    enableSpeedControlsButton: old.playbackSpeedEnabled !== false,
    speedSettingsIncrement: old.speedIncrement || 0.25,
    videoSpeed: old.playbackSpeed || 1,
    disabledSidebarContents: (old.disabledSidebarContents ?? []).map((icon) => SIDEBAR_IDS[icon]).filter(Boolean)
  }));
}

// page.js runs the saved copy. If YouTube's security policy ever stops it from doing so,
// the bundled copy runs instead: Chrome lets an extension run its own files regardless.
listen('ready', async () => {
  const { script, badVersion, ...old } = await stored;
  fillConfig(old);

  let result = 'refused';
  listen('result', (value) => { result = value; });
  if (script && script.version !== badVersion) tell('run', script.code);

  if (result === 'refused') {
    send('run-bundled');
  } else if (result === 'broken') {
    await chrome.storage.local.set({ badVersion: script.version });
    location.reload();
  }
});

// YouTube's security policy stops the page from reaching SponsorBlock, so page.js
// passes those requests here.
listen('fetch', async ({ id, url }) => {
  if (new URL(url).origin !== 'https://sponsor.ajay.app') return;
  try {
    const response = await fetch(url, { credentials: 'omit' });
    tell('fetched', { id, status: response.status, body: await response.text() });
  } catch {
    tell('fetched', { id });
  }
});

// ── Window ──

// Animation frames only run in a visible tab, so a tab opened in the background waits.
const reloaded = performance.getEntriesByType('navigation')[0]?.type === 'reload';
if (!reloaded) requestAnimationFrame(() => send('shown'));

let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(send, 100, 'resized');
});
