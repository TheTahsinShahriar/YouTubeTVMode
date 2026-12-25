<div align="center">

<img src="icons/icon.png" alt="YouTube TV Mode icon" width="128">

# YouTube TV Mode

*YouTube's TV interface in your desktop browser.*

[![Chrome extension](https://img.shields.io/badge/Chrome-Extension-4285F4?style=for-the-badge&logo=googlechrome&logoColor=white)](https://www.google.com/chrome/) [![Version](https://img.shields.io/github/v/release/TheTahsinShahriar/YouTubeTVMode?style=for-the-badge&label=Version&color=red)](https://github.com/TheTahsinShahriar/YouTubeTVMode/releases/latest) [![License](https://img.shields.io/badge/License-GPLv3-blue?style=for-the-badge)](LICENSE)

[Website](https://youtubetvmode.vercel.app) • [Install](#install) • [Features](#features) • [Technical notes](README+.md)

</div>

Turn on TV Mode and YouTube links open in the interface made for TVs, which you can use with only a keyboard. The extension adds its own settings to that interface.

## Install

1. Download [YouTubeTVMode.zip](https://github.com/TheTahsinShahriar/YouTubeTVMode/releases/latest/download/YouTubeTVMode.zip) and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the folder.

It also works in other Chromium browsers, such as Edge, Brave and Opera. There is a [CRX file](https://github.com/TheTahsinShahriar/YouTubeTVMode/releases/latest/download/YouTubeTVMode.crx) too, but most browsers block installing those directly.

## Use

Click the extension's icon to turn **TV Mode** on or off. To change a feature, open **Settings** in the TV interface, then **Extension Settings**.

## Features

| Feature | What it does | At first |
| --- | --- | :---: |
| Ad Blocker | Blocks ads in videos and on the home screen | On |
| Force Highest Resolution | Picks the best quality the video has | On |
| Auto Fullscreen | Opens fullscreen, and restores your window when you leave it | On |
| Background Playback | Keeps playing when the tab or window isn't in front | On |
| High Quality Thumbnails | Loads thumbnails at full size | On |
| Key Remapping | Backspace goes back, and Space selects. While a video plays, Space still pauses it | On |
| Speed Controls | Adds a speed menu to the player, in steps from 0.05× to 0.50×. Your speed carries over to the next video | On |
| Leanback Mode | Hides the cursor and turns off the mouse | Off |
| Mini Player | Adds picture-in-picture to the player menu | Off |
| Hide Sidebar Contents | Hides sidebar tabs you don't use, such as News or Sports | None hidden |

If video stutters, open the speed menu and choose **Fix Stuttering**. It plays at 1.0001×, which helps on some computers.

These features only run in the TV interface. With TV Mode off, YouTube works as usual.

## License

By Tahsin Shahriar, under the [GNU General Public License v3.0](LICENSE). Parts are adapted from [TizenTube](https://github.com/reisxd/TizenTube).
