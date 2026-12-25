<div align="center">

<img src="icons/icon.png" alt="YouTube TV Mode icon" width="96">

# YouTube TV Mode: technical notes

[← Back to the README](README.md)

[How it works](#how-it-works) • [Settings](#settings) • [Questions](#questions) • [Files](#files)

</div>

## How it works

YouTube only serves its TV interface at `youtube.com/tv` to devices it takes for a TV. The extension sends YouTube links there and makes the browser look like one.

1. `background.js` redirects YouTube pages to `/tv` as soon as they start loading.
2. `rules.json` changes the browser's User-Agent to a Samsung TV's for those pages.
3. `content.js` runs before the page and adds the scripts in `features/`.

### Settings menu and player menu

The TV interface runs its actions through a function called `resolveCommand`, found in `window._yttv`. `settingsIntegration.js` wraps that function, adds the extension's own actions and builds its menus from YouTube's own menu parts.

### Ads and the sidebar

The interface is drawn from JSON that YouTube sends. `adblock.js` and `hideGuide.js` wrap `JSON.parse` and remove ads and hidden tabs before anything is drawn.

### Thumbnails

`highQualityThumbnails.js` rewrites image addresses to their `maxresdefault` version before they load.

### Fullscreen

A page that goes fullscreen by itself loses the Escape key, which the TV interface needs. The extension makes the browser window fullscreen instead, as F11 does. It remembers the window's size and position and puts them back afterwards.

### Keys

`keyRemapping.js` catches Backspace and Space before YouTube does and sends Escape and Enter in their place. It leaves both alone in text boxes.

### Leanback Mode

YouTube's security policy blocks added inline styles, so the cursor is hidden with a stylesheet loaded from the extension.

## Settings

Settings are kept in `chrome.storage.local`. `content.js` passes them to the scripts in the page with `window.postMessage`.

```javascript
{
  "tvModeEnabled": true,
  "adBlockEnabled": true,
  "forceResolutionEnabled": true,
  "autoFullscreenEnabled": true,
  "backgroundPlaybackEnabled": true,
  "leanbackModeEnabled": false,
  "highQualityThumbnailsEnabled": true,
  "keyRemappingEnabled": true,
  "playbackSpeedEnabled": true,
  "speedIncrement": 0.25,
  "playbackSpeed": 1.5,
  "miniPlayerEnabled": false,
  "disabledSidebarContents": ["YOUTUBE_MUSIC", "NEWS"]
}
```

## Questions

**Why does the page reload when I change some settings?**
Ad Blocker, Force Highest Resolution, Background Playback, High Quality Thumbnails, Key Remapping and TV Mode itself have to start with the page. The others apply at once.

**How does it keep playing in the background?**
YouTube pauses when the page says it's hidden. The extension makes the page always report that it's visible.

**Does it change normal YouTube?**
With TV Mode on, YouTube links go to the TV interface. The features themselves only run there.

## Files

| File | Job |
| --- | --- |
| `background.js` | Redirects and fullscreen |
| `content.js` | Adds the features and passes settings along |
| `settingsIntegration.js` | The settings and player menus |
| `features/deviceSpoof.js` | Makes the browser look like a TV |
| `features/adblock.js` | Ad Blocker |
| `features/forceResolution.js` | Force Highest Resolution |
| `features/backgroundPlayback.js` | Background Playback |
| `features/leanbackMode.js`, `styles/leanback.css` | Leanback Mode |
| `features/highQualityThumbnails.js` | High Quality Thumbnails |
| `features/keyRemapping.js` | Key Remapping |
| `features/playbackSpeed.js` | Keeps your speed between videos |
| `features/hideGuide.js` | Hide Sidebar Contents |
| `rules.json` | The User-Agent rule |
| `popup/` | The toolbar popup |
| `docs/` | The website |

A new version is released by [a workflow](.github/workflows/release.yml) when the version in `manifest.json` changes on `main`.

## Credits

The ad blocker is adapted from [TizenTube](https://github.com/reisxd/TizenTube), and other parts follow its approach.
