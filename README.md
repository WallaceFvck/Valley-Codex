![Valley Codex — an owl reading above a farm at sunset](docs/assets/banner.png)

# Valley Codex

Plan your day in Stardew Valley, find supplies across your farm and keep a short task list on screen while you play. The diary, farm search and local Owl work offline.

**[Download 3.0.0 for Windows x64](https://github.com/WallaceFvck/Valley-Codex/releases/download/v3.0.0/ValleyCodex-3.0.0.zip)** · [All releases](https://github.com/WallaceFvck/Valley-Codex/releases) · [Report a bug](https://github.com/WallaceFvck/Valley-Codex/issues/new)

## Your first morning

1. Press **F6** and choose **My farm**. Check the daily report for deadlines, animals that need attention and machines ready to collect.
2. Open **Owl Diary**, type a task and press **Enter**. Star it to pin it on screen. Click the pinned task to finish it or right-click to postpone it until tomorrow.
3. Switch to **Advanced** for recurring chores, scheduled reminders and automatic progress tracking. Both modes share your tasks. The diary remembers your choice for each character.

## Inside Valley Codex 3.0

![Owl Diary in Simple mode with a checklist and starred tasks](docs/screenshots/diary.png)

| My farm | Crops |
| :---: | :---: |
| ![Morning priorities and suggested chores](docs/screenshots/farm.png) | ![Harvest dates and watering reminders](docs/screenshots/crops.png) |
| **Stock** | **Economy** |
| ![Available supplies and reserved gold](docs/screenshots/stock.png) | ![Daily income, spending and available gold](docs/screenshots/economy.png) |
| **Animals** | **Machines** |
| ![Animal care and hay supply](docs/screenshots/animals.png) | ![Finished batches and estimated processing times](docs/screenshots/machines.png) |

*Captured in the English panel with sample farm data. Select an image to see it at full size.*

## Can I sell these pumpkins?

Point at a stack in your backpack or a chest and press **Ctrl + F8**. Check how many you have, where they are and how many are left after reservations. You can set some aside for a project without moving or locking any items.

| What you want to do | Where to look |
| --- | --- |
| Plant before the season ends | Use the crop calculator to estimate harvest dates and seed costs. |
| Save up for a barn | Reserve materials and gold in a building task. Check the final cost with the builder. |
| Find a birthday gift | Search for a villager and compare gift ideas with your stock. |
| Finish a collection | Review missing bundles, museum donations and Perfection goals, then add tasks to the diary. |
| Look up an item | Press **Shift + F8** over it to open the wiki. Star an article to save it for later. |

Choose **Refresh** after you harvest, move supplies or make donations. Forecasts depend on the current farm snapshot and can vary with weather, watering and other mods.

| Browse the wiki guides | Check growing times and prices |
| :---: | :---: |
| ![Valley Codex home screen](docs/screenshots/home.png) | ![Pumpkin article with navigation and infobox](docs/screenshots/pumpkin.png) |

## Installation

You’ll need **Stardew Valley 1.6** on Windows x64, [SMAPI 4.1.0 or later](https://smapi.io/), the [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/) and internet access for the wiki and optional online Owl requests.

1. Download `ValleyCodex-3.0.0.zip` from the [release](https://github.com/WallaceFvck/Valley-Codex/releases/tag/v3.0.0). Skip the source code archives.
2. Extract the entire **ValleyCodex** folder into **Mods**. Check for `Mods/ValleyCodex/manifest.json` and keep the **Panel** folder alongside it.
3. Launch through SMAPI, load your farm and press **F6**.

### Pixel font and upgrades

This build includes **Jersey 10** for the wiki, Owl and toolbar. It works on a clean install without Almanaque do Vale or a system font installation. Characters outside the font’s coverage use a system fallback.

To upgrade, close Stardew Valley, back up **Mods/ValleyCodex**, replace the folder and restore your **config.json**. If you already use a custom **ValeLocal.ttf**, move it into `%LOCALAPPDATA%\ValleyCodex` before removing the older mod. Restart the game to apply it. Rename that file to return to Jersey 10.

Jersey 10 is distributed under the [SIL Open Font License 1.1](src/Panel/Jersey10-OFL.txt). The original Stardew Valley font is not included.

## Controls

<img src="docs/assets/icon.png" width="140" align="right" alt="The Valley Owl reading a codex">

| Shortcut | Action |
| --- | --- |
| <kbd>F6</kbd> | Open Valley Codex |
| <kbd>Shift</kbd> + <kbd>F8</kbd> | Look up the cursor target directly on the wiki |
| <kbd>F8</kbd> | Draft a question about the target |
| <kbd>Ctrl</kbd> + <kbd>F8</kbd> | Check stock and reservations for the targeted item |
| <kbd>Ctrl</kbd> + <kbd>L</kbd> | Focus the search box |
| <kbd>Ctrl</kbd> + <kbd>D</kbd> | Add or remove a favorite |
| <kbd>Alt</kbd> + <kbd>←</kbd> / <kbd>→</kbd> | Browse page history |
| <kbd>Esc</kbd> | Return to your farm |

Use [Generic Mod Config Menu](https://www.nexusmods.com/stardewvalley/mods/5098) to rebind the two main keys. Both Shift and Ctrl follow the new Owl key.

## Languages

The diary and farm tools use English or Portuguese. For wiki navigation, Valley Codex checks your game language whenever you open the panel. It selects the matching [official wiki](https://stardewvalleywiki.com/Stardew_Valley_Wiki) and uses **English** for unsupported languages. Changing languages starts a fresh panel session. Each language keeps its own favorites.

English · Deutsch · Español · Français · Italiano · 日本語 · 한국어 · Magyar · Português · Русский · Türkçe · 中文

## Privacy and compatibility

- Diary entries are stored per farm and player under `%LOCALAPPDATA%\ValleyCodex\Diaries`, separately from your saves. Back up this folder when moving to another PC.
- **F8** drafts a question about the target under your cursor. Local questions stay on your computer. Selecting **Use Online Owl this time** and sending shares the question with an external service. Online planning requests may include farm details. Review the text before sending.
- Wiki searches and article requests go to the wiki. Favorites are stored locally by language. Custom menus and modded items can be harder to identify.

## Repository layout

- [src/Mod](src/Mod) contains the SMAPI entry point, game data readers and in-game overlay.
- [src/Panel](src/Panel) contains the Windows interface and its web assets. [src/Shared](src/Shared) holds language support for both projects.
- [tests](tests) contains calculation tests and sample farm data.
- [docs](docs) contains the [installation guide](docs/INSTALL.txt), [Portuguese guide](docs/assistente.md) and [screenshots](docs/screenshots).

<details>
<summary>Build and test on Windows</summary>

Install the .NET SDK with .NET 6 targeting support and the .NET Framework 4.8 developer pack. Set the `GamePath` environment variable to your SMAPI-enabled game folder if you use a custom install. Run `./build.ps1` in PowerShell from the repository root. The installable ZIP appears in **bin**.

Run `node --test tests/*.test.js` for local calculations. Run `Panel.exe test pt diary` and `Panel.exe test pt progress` from the Release output for local WebView2 checks.

Run `./src/Panel/bin/Release/net48/Panel.exe test en` to check the English panel. Tests use live websites and write screenshots and a log to the working directory.

</details>

---

Independent fan project for Stardew Valley by ConcernedApe. Article preview adapted from [Pumpkin](https://stardewvalleywiki.com/Pumpkin) by Stardew Valley Wiki contributors. See the [wiki's licensing terms](https://stardewvalleywiki.com/Stardew_Valley_Wiki:Copyrights).
