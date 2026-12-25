// Runs inside YouTube's page, before the page's own scripts: makes the browser look
// like a TV, adds the desktop features and puts our name on TizenTube's menus.

(() => {
  'use strict';

  const NAME = 'YouTube TV Mode';

  let settings = {
    backgroundPlaybackEnabled: true,
    highQualityThumbnailsEnabled: true,
    keyRemappingEnabled: true
  };

  const tell = (name, detail) =>
    document.dispatchEvent(new CustomEvent(`yttvm-${name}`, { detail: JSON.stringify(detail) }));
  const listen = (name, run) =>
    document.addEventListener(`yttvm-${name}`, (event) => run(JSON.parse(event.detail)));

  const override = (object, values) => {
    for (const [key, value] of Object.entries(values)) {
      Object.defineProperty(object, key, { get: () => value, configurable: true });
    }
  };

  listen('settings', (values) => {
    settings = values;
    document.documentElement.classList.toggle('yttvm-leanback', settings.leanbackModeEnabled);
  });

  // ── Look like a TV ── The user agent matches rules.json.

  override(navigator, {
    userAgent: 'Mozilla/5.0 (Linux; Android 16) Cobalt/26.lts.30.1034958-gold (unlike Gecko) v8/12.4.254.15-jit gles Starboard/16, SAMSUNG_S95F_2025 (SAMSUNG, S95F, Wired)',
    platform: 'Linux aarch64',
    maxTouchPoints: 0
  });
  override(screen, { width: 3840, height: 2160, availWidth: 3840, availHeight: 2160 });
  override(window, { devicePixelRatio: 1 });

  // ── Background playback ──

  for (const [key, visible] of [['hidden', false], ['visibilityState', 'visible'],
    ['webkitHidden', false], ['webkitVisibilityState', 'visible']]) {
    const native = Object.getOwnPropertyDescriptor(Document.prototype, key).get;
    Object.defineProperty(document, key, {
      get: () => (settings.backgroundPlaybackEnabled ? visible : native.call(document)),
      configurable: true
    });
  }
  const nativeHasFocus = document.hasFocus;
  document.hasFocus = () => settings.backgroundPlaybackEnabled || nativeHasFocus.call(document);
  for (const type of ['visibilitychange', 'webkitvisibilitychange']) {
    window.addEventListener(type, (event) => {
      if (settings.backgroundPlaybackEnabled) event.stopImmediatePropagation();
    }, true);
  }

  // ── Keys ── Backspace goes back. Space selects, except on the watch page, where it pauses.
  // Both keep their usual job while text is being typed. The search page has no text box:
  // it reads letters straight from the keyboard, so typing there starts with a letter.

  const KEYS = {
    Backspace: { key: 'Escape', code: 'Escape', keyCode: 27 },
    Space: { key: 'Enter', code: 'Enter', keyCode: 13 }
  };
  const isTyping = () => {
    const element = document.activeElement;
    return element && (/^(INPUT|TEXTAREA|IFRAME)$/.test(element.tagName) || element.isContentEditable);
  };
  let searching = false;
  const remap = (event) => {
    if (!event.isTrusted) return;
    const to = KEYS[event.code];
    if (!to && event.type === 'keydown') searching = event.key.length === 1 && location.hash.startsWith('#/search');
    if (!to || !settings.keyRemappingEnabled || searching || isTyping()) return;
    if (event.code === 'Space' && location.hash.startsWith('#/watch')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    event.target.dispatchEvent(new KeyboardEvent(event.type, {
      ...to, which: to.keyCode, repeat: event.repeat, bubbles: true, cancelable: true
    }));
  };
  window.addEventListener('keydown', remap, true);
  window.addEventListener('keyup', remap, true);

  // ── Thumbnails ── The largest size doesn't exist for every video. YouTube then sends a
  // grey picture 120 pixels wide, so check before swapping.

  const THUMBNAIL = /https:\/\/i\.ytimg\.com\/vi\/([\w-]{11})\/(?:hq720|(?:hq|mq|sd)?default)\.jpg[^"')]*/;
  const larger = new Map();

  const findLarger = (videoId) => {
    if (!larger.has(videoId)) {
      larger.set(videoId, new Promise((resolve) => {
        const image = new Image();
        image.onload = () => resolve(image.naturalWidth > 120 ? image.src : null);
        image.onerror = () => resolve(null);
        image.src = `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`;
      }));
    }
    return larger.get(videoId);
  };

  const nativeCss = Object.getOwnPropertyDescriptor(CSSStyleDeclaration.prototype, 'cssText');
  Object.defineProperty(CSSStyleDeclaration.prototype, 'cssText', {
    ...nativeCss,
    set(value) {
      nativeCss.set.call(this, value);
      const [, videoId] = (settings.highQualityThumbnailsEnabled && String(value).match(THUMBNAIL)) || [];
      if (!videoId) return;
      const before = this.backgroundImage;
      findLarger(videoId).then((url) => {
        // The page reuses elements, so this one may show another video by now.
        if (url && this.backgroundImage === before) this.backgroundImage = before.replace(THUMBNAIL, url);
      });
    }
  });

  // ── SponsorBlock ── See content.js.

  const nativeFetch = window.fetch;
  const waiting = new Map();
  listen('fetched', ({ id, status, body }) => {
    const { resolve, reject } = waiting.get(id);
    waiting.delete(id);
    if (status) resolve(new Response(body, { status }));
    else reject(new TypeError('Failed to fetch'));
  });
  window.fetch = function (input, options) {
    if (!String(input).startsWith('https://sponsor.ajay.app/')) return nativeFetch.call(this, input, options);
    return new Promise((resolve, reject) => {
      const id = crypto.randomUUID();
      waiting.set(id, { resolve, reject });
      tell('fetch', { id, url: String(input) });
    });
  };

  // ── Menus ──
  // YouTube's TV interface describes its menus as data and opens them with a function
  // called resolveCommand. TizenTube adds its own menus the same way, so both can be
  // changed here without touching TizenTube's code.

  const OPTIONS = [
    ['autoFullscreenEnabled', 'Auto Fullscreen', 'Fill the screen when the TV interface opens'],
    ['backgroundPlaybackEnabled', 'Background Playback', 'Keep playing when this tab or window is not in front'],
    ['highQualityThumbnailsEnabled', 'High Quality Thumbnails', 'Load the largest thumbnails'],
    ['keyRemappingEnabled', 'Key Remapping', 'Backspace goes back and Space selects'],
    ['leanbackModeEnabled', 'Leanback Mode', 'Hide the cursor and ignore the mouse'],
    ['miniPlayerEnabled', 'Picture in Picture', 'Add a floating window to the player menu']
  ];

  const button = (title, subtitle, icon, secondaryIcon, action, parameters) => ({
    compactLinkRenderer: {
      title: { simpleText: title },
      subtitle: { simpleText: subtitle },
      ...(icon && { icon: { iconType: icon } }),
      ...(secondaryIcon && { secondaryIcon: { iconType: secondaryIcon } }),
      serviceEndpoint: { customAction: { action, parameters } }
    }
  });

  const back = { signalAction: { signal: 'POPUP_BACK' } };

  const optionsMenu = (selectedIndex, update) => ({
    openPopupAction: {
      popupType: 'MODAL',
      uniqueId: 'yttvm-settings',
      ...(update && { shouldMatchUniqueId: true, updateAction: true }),
      popup: {
        overlaySectionRenderer: {
          dismissalCommand: back,
          overlay: {
            overlayTwoPanelRenderer: {
              backButton: {
                buttonRenderer: { accessibilityData: { accessibilityData: { label: 'Back' } }, command: back }
              },
              actionPanel: {
                overlayPanelRenderer: {
                  header: { overlayPanelHeaderRenderer: { title: { simpleText: 'Desktop Settings' } } },
                  content: {
                    overlayPanelItemListRenderer: {
                      selectedIndex,
                      items: OPTIONS.map(([key, title, subtitle], index) => button(title, subtitle, null,
                        settings[key] ? 'CHECK_BOX' : 'CHECK_BOX_OUTLINE_BLANK', 'YTTVM_TOGGLE', { key, index }))
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  });

  const pictureInPicture = () =>
    document.querySelector('video')?.requestPictureInPicture().catch((error) => console.warn(error));

  const ACTIONS = {
    YTTVM_SETTINGS: (run) => run(optionsMenu(0, false)),
    YTTVM_TOGGLE: (run, { key, index }) => {
      settings = { ...settings, [key]: !settings[key] };
      tell('save', { [key]: settings[key] });
      run(optionsMenu(index, true));
    },
    YTTVM_PIP: (run) => {
      pictureInPicture();
      run(back);
    },
    // TizenTube's own button for this only works in its Android app.
    ENTER_PIP: pictureInPicture
  };

  // Changes the name where it is shown. Addresses, setting names and commands stay.
  const TEXT = ['simpleText', 'text', 'content', 'label'];
  function rename(node) {
    if (!node || typeof node !== 'object') return;
    for (const [key, value] of Object.entries(node)) {
      if (typeof value !== 'string') {
        if (!/command|endpoint/i.test(key)) rename(value);
      } else if (TEXT.includes(key)) {
        node[key] = value.replace(/TizenTube( Cobalt)?|\bTT\b/g, NAME);
      }
    }
  }

  // Things in TizenTube's menus that do nothing useful here: its support and social
  // pages, switching the screen off, and settings that can't work or that we replace.
  const HIDDEN = /"action":"SCREEN_OFF"|"item":"(enableDeArrowThumbnails|enableHqThumbnails)"/;
  const isHidden = (item) => {
    const link = item.compactLinkRenderer;
    const commands = link?.serviceEndpoint?.commandExecutorCommand?.commands ?? [];
    return commands.some((command) => {
      const { parameters, ...action } = command.customAction ?? {};
      return HIDDEN.test(JSON.stringify([action, command.setClientSettingEndpoint]))
        || /reisxd|tizenbrew/i.test(JSON.stringify(parameters ?? ''));
    });
  };

  function changePopup({ uniqueId = '', popup, popupType }) {
    const ours = uniqueId.startsWith('tt-');
    if (!ours && uniqueId !== 'playback-settings' && popupType !== 'TOAST') return;
    rename(popup);

    const panel = popup?.overlaySectionRenderer?.overlay?.overlayTwoPanelRenderer?.actionPanel?.overlayPanelRenderer;
    const header = panel?.header?.overlayPanelHeaderRenderer;
    if (header?.subtitle?.simpleText?.includes('reisxd')) delete header.subtitle;

    const list = panel?.content?.overlayPanelItemListRenderer;
    if (!list?.items) return;
    const selected = list.items[list.selectedIndex];
    list.items = list.items.filter((item) => !isHidden(item));
    if (selected) list.selectedIndex = Math.max(0, list.items.indexOf(selected));

    const isPip = (item) => item.compactLinkRenderer?.serviceEndpoint?.customAction?.action === 'YTTVM_PIP';
    if (uniqueId === 'playback-settings' && settings.miniPlayerEnabled && !list.items.some(isPip)) {
      list.items.splice(2, 0, button('Picture in Picture', 'Play in a floating window', 'TV', null, 'YTTVM_PIP'));
    }
  }

  const wrapResolve = (next) => function (command, ...rest) {
    const custom = command?.customAction ?? command?.signalAction?.customAction;
    if (ACTIONS[custom?.action]) {
      ACTIONS[custom.action]((other) => this.resolveCommand(other), custom.parameters);
      return true;
    }
    // TizenTube reloads the home page when it starts, which can stop that video from loading.
    if (firstVideo && command?.signalAction?.signal === 'SOFT_RELOAD_PAGE') return true;
    if (command?.openPopupAction) changePopup(command.openPopupAction);
    return next.call(this, command, ...rest);
  };

  // Opened with a link to a video, the TV interface shows the video but doesn't start it,
  // and it builds the player before TizenTube can add to it. So start on the home page
  // and open the video once TizenTube is ready.
  let firstVideo;
  if (location.hash.startsWith('#/watch?')) {
    const query = new URLSearchParams(location.hash.split('?')[1]);
    firstVideo = {
      videoId: query.get('v'),
      ...(query.has('list') && { playlistId: query.get('list') }),
      ...(query.has('t') && { startTimeSeconds: seconds(query.get('t')) })
    };
    history.replaceState(null, '', '#/');
  }

  // Reads times such as 90, 90s and 1h2m3s.
  function seconds(time) {
    const [, h = 0, m = 0, s = 0] = time.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/) ?? [];
    return h * 3600 + m * 60 + Number(s);
  }

  // TizenTube replaces resolveCommand too. Wrapping both YouTube's version and
  // TizenTube's shows us commands before and after TizenTube has changed them.
  function hookResolve(instance) {
    let current = wrapResolve(instance.resolveCommand);
    Object.defineProperty(instance, 'resolveCommand', {
      get: () => current,
      set: (next) => {
        current = wrapResolve(next);
        if (firstVideo) {
          const watchEndpoint = firstVideo;
          firstVideo = null;
          setTimeout(() => instance.resolveCommand({ watchEndpoint }));
        }
      },
      configurable: true
    });
  }

  function changeSettingsPage(page) {
    if (!page?.title?.runs || !Array.isArray(page.items)) return;
    const itemsOf = (category) => category.settingCategoryCollectionRenderer?.items;
    const opens = (item, action) => item.settingActionRenderer?.serviceEndpoint?.customAction?.action === action;
    if (!page.items.some(itemsOf)) return;

    let category = page.items.find((entry) => itemsOf(entry)?.some((item) => opens(item, 'TT_SETTINGS_SHOW')));
    if (category) {
      rename(category);
    } else {
      category = { settingCategoryCollectionRenderer: { categoryId: 'yttvm_category', items: [] } };
      page.items.unshift(category);
    }
    if (itemsOf(category).some((item) => opens(item, 'YTTVM_SETTINGS'))) return;
    itemsOf(category).push({
      settingActionRenderer: {
        title: { runs: [{ text: 'Desktop Settings' }] },
        summary: { runs: [{ text: 'Fullscreen, background playback, keys and more' }] },
        actionLabel: { runs: [{ text: 'Desktop Settings' }] },
        itemId: 'yttvm_settings',
        serviceEndpoint: { customAction: { action: 'YTTVM_SETTINGS' } }
      }
    });
  }

  const nativeParse = JSON.parse;
  function hookParse() {
    const inner = JSON.parse;
    JSON.parse = function (...args) {
      let result;
      // TizenTube's version fails on some valid JSON, such as "null".
      try { result = inner.apply(this, args); } catch { result = nativeParse.apply(this, args); }
      changeSettingsPage(result);
      return result;
    };
    // YouTube's code holds its own references to JSON.
    for (const value of Object.values(window._yttv)) {
      if (value?.JSON?.parse) value.JSON.parse = JSON.parse;
    }
  }

  // YouTube only runs scripts that carry the page's nonce and are marked as trusted.
  listen('run', (code) => {
    const script = document.createElement('script');
    script.nonce = document.querySelector('script[nonce]')?.nonce ?? '';
    const source = `{
      const tell = (result) => document.dispatchEvent(new CustomEvent('yttvm-result', { detail: JSON.stringify(result) }));
      try { ${code}\n; tell('ok'); } catch (error) { console.error(error); tell('broken'); }
    }`;
    script.text = window.trustedTypes
      ? trustedTypes.createPolicy('youtube-tv-mode', { createScript: (text) => text }).createScript(source)
      : source;
    document.head.append(script);
    script.remove();
  });

  // ── Start ── TizenTube needs YouTube's app to exist, and one of its stored values.

  const timer = setInterval(() => {
    const instance = Object.values(window._yttv ?? {}).find((value) => value?.instance?.resolveCommand)?.instance;
    if (!instance || !localStorage.getItem('yt.leanback.default::recurring_actions')) return;
    clearInterval(timer);
    hookResolve(instance);
    listen('result', (result) => { if (result === 'ok') hookParse(); });
    tell('ready');
  }, 20);
})();
