<div align="center">

<img src="icons/icon.png" alt="YouTube TV Mode icon" width="96">

# YouTube TV Mode: technical notes

[← Back to the README](README.md)

[How it works](#how-it-works) • [Updates](#updates) • [Settings](#settings) • [Questions](#questions) • [Files](#files)

</div>

## How it works

YouTube only serves its TV interface at `youtube.com/tv` to devices it takes for a TV. The extension sends YouTube links there and makes the browser look like one.

1. `background.js` redirects YouTube pages to `/tv` as soon as they start loading. `routes.js` works out the matching TV address.
2. `rules.json` changes the browser's User-Agent to a Samsung TV's for those pages.
3. `page.js` runs inside the page before YouTube's own code. It makes the browser look like a TV and adds the desktop features.
4. `content.js` runs beside the page. Once YouTube's app exists, it has `page.js` run the [TizenTube](https://github.com/reisxd/TizenTube) user script.

### Links

Videos, Shorts, live streams, searches, playlists and channels open at the same place in the TV interface. The TV interface only knows channels by their ID, so for addresses such as `/@name` the extension reads the ID from the channel's normal page. Pages with no TV version, such as `/activate`, are left alone.

A link straight to a video starts on the home page, and the video opens once TizenTube is ready. Otherwise the TV interface shows the video but doesn't play it.

### Running TizenTube

YouTube's security policy only allows scripts that carry the page's own code, called a nonce. `page.js` adds TizenTube in a script tag with that nonce. If this is ever refused, `background.js` runs the copy in `vendor/tizentube/` with `chrome.scripting` instead, which the policy doesn't affect.

If a downloaded version fails as it starts, the extension remembers that version, reloads the page and uses the bundled copy until a newer one is out.

The policy also stops the page from reaching SponsorBlock, so `content.js` makes those requests. It only does so for `sponsor.ajay.app`.

### Menus and names

The TV interface runs its actions through a function called `resolveCommand`, found in `window._yttv`. TizenTube wraps it to add its menus. `page.js` wraps it again to add Desktop Settings and Picture in Picture, and to put this extension's name where TizenTube's is shown. It changes text only, not setting names, commands or addresses.

It also takes out menu items that do nothing useful here: turning the screen off, TizenTube's support and social pages, its own thumbnail setting, which High Quality Thumbnails replaces, and DeArrow thumbnails, which YouTube's policy blocks.

### Thumbnails

`page.js` looks for the `maxresdefault` version of each thumbnail and swaps it in. Not every video has one, so it checks first.

### Fullscreen

A page that goes fullscreen by itself loses the Escape key, which the TV interface needs. The extension makes the browser window fullscreen instead, as F11 does. It remembers the window's size and position and puts them back afterwards. Tabs opened in the background wait until you look at them.

### Keys

`page.js` catches Backspace and Space before YouTube does and sends Escape and Enter in their place. It leaves both alone while you type.

### Leanback Mode

YouTube's security policy blocks added inline styles, so the cursor is hidden with a stylesheet loaded from the extension.

## Updates

`updater.js` runs when the extension is installed, when the browser starts and every 12 hours. **Check now** in the popup runs it too.

1. It asks the npm registry for the latest version of `@foxreis/tizentube`.
2. If that is new, it downloads the package and compares it with the SHA-512 checksum the registry gives.
3. It takes out `dist/userScript.js`, checks that it looks like the script it expects, and saves it in `chrome.storage.local`.

Everything goes over HTTPS, and nothing else is downloaded to run. The checksum shows that the download is what the registry lists. It can't show that the code is safe, so using this extension means trusting the TizenTube project.

The Chrome Web Store doesn't allow extensions to download code like this. A store version would have to use only the bundled copy.

## Settings

The extension's own settings are kept in `chrome.storage.local`:

```javascript
{
  "tvModeEnabled": true,
  "autoFullscreenEnabled": true,
  "backgroundPlaybackEnabled": true,
  "highQualityThumbnailsEnabled": true,
  "keyRemappingEnabled": true,
  "leanbackModeEnabled": false,
  "miniPlayerEnabled": true // Picture in Picture
}
```

TizenTube keeps its settings in the page's `localStorage`, under `ytaf-configuration`. The first time it runs, `content.js` fills them from the version 1 settings for ads, resolution, speed and the sidebar.

## Questions

**Do I need to reload after changing a setting?**
Not for Desktop Settings, though High Quality Thumbnails only affects thumbnails loaded after the change. Some of TizenTube's settings may need a reload.

**How does it keep playing in the background?**
YouTube pauses when the page says it's hidden. The extension makes the page always report that it's visible.

**Does it change normal YouTube?**
With TV Mode on, YouTube links go to the TV interface. The features themselves only run there.

## Files

| File | Job |
| --- | --- |
| `background.js` | Redirects, fullscreen and the update timer |
| `routes.js` | Turns YouTube addresses into TV ones and back |
| `updater.js` | Downloads and checks new versions of TizenTube |
| `content.js` | Reads settings, starts TizenTube and passes messages |
| `page.js` | The TV disguise, desktop features and menus |
| `tv.css` | Leanback Mode |
| `rules.json` | The User-Agent rule |
| `vendor/tizentube/` | The bundled copy of TizenTube, unchanged, with its licence |
| `popup/` | The toolbar popup |
| `docs/` | The website |

A new version is released by [a workflow](.github/workflows/release.yml) when the version in `manifest.json` changes on `main`.

## Credits

[TizenTube](https://github.com/reisxd/TizenTube) by Reis Can and contributors does most of the work, under the GNU General Public License v3.0. The bundled version and a link to its source are in [its notice](vendor/tizentube/NOTICE.md).
