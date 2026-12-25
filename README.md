<div align="center">

<img src="icons/icon.png" alt="YouTube TV Mode icon" width="128">

# YouTube TV Mode

*YouTube's TV interface in your desktop browser.*

[![Chrome extension](https://img.shields.io/badge/Chrome-Extension-4285F4?style=for-the-badge&logo=googlechrome&logoColor=white)](https://www.google.com/chrome/) [![Version](https://img.shields.io/github/v/release/TheTahsinShahriar/YouTubeTVMode?style=for-the-badge&label=Version&color=red)](https://github.com/TheTahsinShahriar/YouTubeTVMode/releases/latest) [![License](https://img.shields.io/badge/License-GPLv3-blue?style=for-the-badge)](LICENSE)

[Website](https://youtubetvmode.vercel.app) • [Install](#install) • [Features](#features) • [Technical notes](README+.md)

</div>

Turn on TV Mode and YouTube links open in the interface made for TVs, which you can use with only a keyboard. Most of the features come from [TizenTube](https://github.com/reisxd/TizenTube), and the extension keeps its copy up to date. It adds what a desktop needs on top.

## Install

1. Download [YouTubeTVMode.zip](https://github.com/TheTahsinShahriar/YouTubeTVMode/releases/latest/download/YouTubeTVMode.zip) and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the folder.

It also works in other Chromium browsers, such as Edge, Brave and Opera. There is a [CRX file](https://github.com/TheTahsinShahriar/YouTubeTVMode/releases/latest/download/YouTubeTVMode.crx) too, but most browsers block installing those directly.

## Use

Click the extension's icon to turn **TV Mode** on or off. To change a feature, open **Settings** in the TV interface. There are two entries:

- **YouTube TV Mode Settings** has the features from TizenTube.
- **Desktop Settings** has the ones made for this extension.

## Features

From TizenTube:

| Feature | What it does | At first |
| --- | --- | :---: |
| Ad Block | Blocks ads in videos and on the home screen | On |
| SponsorBlock | Skips sponsored parts of videos, using times sent in by viewers | On |
| Preferred Video Quality | Picks the quality you chose, or the next best | 2160p |
| Speed Controls | Adds a speed menu to the player, in steps from 0.05× to 0.50×. Your speed carries over to the next video | On |
| Mini Player | Shrinks the video to a corner of the page while you browse | In the player menu |
| Disable Sidebar Contents | Hides sidebar tabs you don't use, such as News or Sports | None hidden |

There are more in the menu, such as hiding watched videos and showing a clock.

For the desktop:

| Feature | What it does | At first |
| --- | --- | :---: |
| Auto Fullscreen | Opens fullscreen, and restores your window when you leave it | On |
| Background Playback | Keeps playing when the tab or window isn't in front | On |
| High Quality Thumbnails | Loads thumbnails at full size where there is one | On |
| Key Remapping | Backspace goes back, and Space selects. While a video plays, Space still pauses it | On |
| Leanback Mode | Hides the cursor and turns off the mouse | Off |
| Picture in Picture | Adds a floating window to the player menu | On |

If video stutters, open the speed menu and choose **Fix stuttering**. It plays at 1.0001×, which helps on some computers.

These features only run in the TV interface. With TV Mode off, YouTube works as usual.

## Updates

The extension looks for a new TizenTube when the browser starts and every 12 hours, and uses it the next time the TV interface loads. If it can't get one, it uses the copy it already has.

This means code that the TizenTube project publishes runs on YouTube in your browser, where you may be signed in, without a new version of this extension. It is downloaded from TizenTube's own [npm package](https://www.npmjs.com/package/@foxreis/tizentube). The [technical notes](README+.md#updates) explain what is checked.

The extension itself doesn't update when loaded from a folder. Download the new version to update it.

## Credits

The features listed under "From TizenTube", and much of the work of keeping up with YouTube, are by [Reis Can](https://github.com/reisxd) and the TizenTube contributors. The extension shows its own name in the menus and leaves out TizenTube's support page, so if you find this useful, please [support TizenTube](https://github.com/reisxd/TizenTube).

SponsorBlock data comes from [SponsorBlock](https://sponsor.ajay.app).

## License

By Tahsin Shahriar, under the [GNU General Public License v3.0](LICENSE). TizenTube is under the same licence, and its copy here keeps its [own notice](vendor/tizentube/NOTICE.md).
