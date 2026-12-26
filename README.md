![Valley Codex — an owl reading above a farm at sunset](docs/banner.png)

<div align="center">

**Explore the Stardew Valley Wiki in your game language, right from your farm.**

[![Download Valley Codex](https://img.shields.io/badge/Download-v1.0.2-126559?style=for-the-badge)](https://github.com/WallaceFvck/Valley-Codex/releases/download/v1.0.2/ValleyCodex-1.0.2.zip)
![Windows x64](https://img.shields.io/badge/Windows-x64-29385B?style=for-the-badge)
![SMAPI](https://img.shields.io/badge/SMAPI-4.1.0+-884821?style=for-the-badge)

[Installation](#installation) · [Controls](#controls) · [Languages](#languages) · [Release notes](https://github.com/WallaceFvck/Valley-Codex/releases) · [Report a bug](https://github.com/WallaceFvck/Valley-Codex/issues/new)

</div>

## Will those pumpkins be ready by the 28th?

Hover over the seeds in your chest and press **Shift + F8** to check growing times. Star the article to keep it handy next fall. For a quick question about an item, villager or crop, press **F8** to ask the Valley Owl.

| Browse six topics and your favorites | Check growing times and prices |
| :---: | :---: |
| ![Valley Codex home screen](docs/home.png) | ![Pumpkin article with navigation and infobox](docs/pumpkin.png) |

## Installation

You’ll need **Stardew Valley 1.6** on Windows x64, [SMAPI 4.1.0 or later](https://smapi.io/), the [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/) and internet access.

1. [Download ValleyCodex-1.0.2.zip](https://github.com/WallaceFvck/Valley-Codex/releases/download/v1.0.2/ValleyCodex-1.0.2.zip).
2. Extract the entire **ValleyCodex** folder into **Mods**. Check for `Mods/ValleyCodex/manifest.json` and keep the **Panel** folder alongside it.
3. Launch through SMAPI, load your farm and press **F6**.

### Pixel font and upgrades

Version 1.0.2 includes **[Jersey 10](https://github.com/google/fonts/tree/main/ofl/jersey10)** for the wiki, Owl and toolbar. It works on a clean install without Almanaque do Vale or a system font installation. Characters outside the font’s coverage use a system fallback.

To upgrade, close Stardew Valley, replace the files inside **Mods/ValleyCodex** and keep your **config.json**. If you already use a custom **ValeLocal.ttf**, move it into `%LOCALAPPDATA%\ValleyCodex` before removing the older mod. Restart the game to apply it. Rename that file to return to Jersey 10.

Jersey 10 is distributed under the [SIL Open Font License 1.1](Panel/Jersey10-OFL.txt). The original Stardew Valley font is not included.

## Controls

<img src="docs/icon.png" width="140" align="right" alt="The Valley Owl reading a codex">

| Shortcut | Action |
| --- | --- |
| <kbd>F6</kbd> | Open Valley Codex |
| <kbd>Shift</kbd> + <kbd>F8</kbd> | Look up the cursor target directly on the wiki |
| <kbd>F8</kbd> | Ask the Owl about the target |
| <kbd>Ctrl</kbd> + <kbd>L</kbd> | Focus the search box |
| <kbd>Ctrl</kbd> + <kbd>D</kbd> | Add or remove a favorite |
| <kbd>Alt</kbd> + <kbd>←</kbd> / <kbd>→</kbd> | Browse page history |
| <kbd>Esc</kbd> | Return to your farm |

Use [Generic Mod Config Menu](https://www.nexusmods.com/stardewvalley/mods/5098) to rebind the two main keys. Shift follows the new Owl key.

## Languages

Valley Codex checks your game language whenever you open the panel. It selects the matching [official wiki](https://stardewvalleywiki.com/Stardew_Valley_Wiki) and uses **English** for unsupported languages. Changing languages starts a fresh panel session. Each language keeps its own favorites.

English · Deutsch · Español · Français · Italiano · 日本語 · 한국어 · Magyar · Português · Русский · Türkçe · 中文

## Privacy and compatibility

- **Shift + F8** sends your search to the wiki without submitting a question to Google. The panel loads online services when opened.
- **F8** sends Google AI Mode a text question including the target name, category and detected mod name. The mod sends no save files or screenshots. External services apply their own data policies.
- The Owl uses a private WebView2 session. Closing the panel preserves the conversation until you quit the game or switch languages. Availability and answer language depend on Google.
- Up to 100 favorites per language are stored under `%LOCALAPPDATA%\ValleyCodex`. The last six articles stay in memory. Custom menus and modded items may be harder to identify.

<details>
<summary>Build and test on Windows</summary>

Install the .NET SDK with .NET 6 targeting support and the .NET Framework 4.8 developer pack. Set the GamePath environment variable to your SMAPI-enabled game folder if you use a custom install. Run `./build.ps1` in PowerShell from the repository root. The installable ZIP appears in **bin**.

Run `./Panel/bin/Release/net48/Panel.exe test en` to check the English panel. Tests use live websites and write screenshots and a log to the working directory.

</details>

---

Independent fan project for Stardew Valley by ConcernedApe. Article preview adapted from [Pumpkin](https://stardewvalleywiki.com/Pumpkin) by Stardew Valley Wiki contributors. See the [wiki's licensing terms](https://stardewvalleywiki.com/Stardew_Valley_Wiki:Copyrights).
