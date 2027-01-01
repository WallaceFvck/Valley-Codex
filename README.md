<p align="center">
  <img src="docs/assets/banner.png" width="100%" alt="Valley Codex — an owl reading by the river at sunset">
</p>

<h1 align="center">Keep the detours. Remember the wood.</h1>

<p align="center">
  A farm planner, pocket wiki and very patient owl for <strong>Stardew Valley</strong>.<br>
  Pin a few chores on screen, find what you’ve tucked away in chests and see what needs you today.
</p>

<p align="center">
  <strong><a href="https://github.com/WallaceFvck/Valley-Codex/releases/download/v3.0.0/ValleyCodex-3.0.0.zip">🌱 Download Valley Codex 3.0.0</a></strong>
  &nbsp; · &nbsp; <a href="#installation">Installation</a>
  &nbsp; · &nbsp; <a href="https://github.com/WallaceFvck/Valley-Codex/releases/latest">Release notes</a><br>
  <sub>Windows x64 &nbsp; · &nbsp; Stardew Valley 1.6 &nbsp; · &nbsp; SMAPI 4.1.0+</sub>
</p>

## A little help before the rooster crows

You went out for wood. Then the bubbles appeared in the river, Linus needed a leek, and suddenly it’s 11 PM. You’ve got a backpack full of fish and Robin’s still waiting on that barn.

Press **F6** over your morning coffee. **My farm** shows you which animals need care, what’s ready to collect and which chores can wait. Pick a few for your **Owl Diary** and star the ones you want to see while you play.

| ☀️ My farm | 🦉 Owl Diary |
| :---: | :---: |
| ![Morning report with feeding reminders, hay supplies and a machine ready to collect](docs/screenshots/farm.png) | ![A short checklist with starred tasks and progress for the day](docs/screenshots/diary.png) |
| See what needs you first. | Keep your plans in sight, even at the fishing spot. |

Click a pinned task to check it off. Right-click to leave it for tomorrow. **The fish are biting, after all.**

## Before you toss it in the shipping bin…

<img src="docs/assets/icon.png" align="right" width="112" alt="The Valley Owl with an open book">

**“Didn’t I need that pumpkin?”** Hover over it in your backpack or a chest and press **Ctrl + F8**. See where the rest are stored and how many are left after your reservations. You decide what to sell.

**“Can I squeeze in one more harvest?”** Try the planting calculator before you spend your last gold at Pierre’s. Check the expected harvest date and what the seeds will cost.

**“It’s Abigail’s birthday. What do I have?”** Look up gift ideas against your stock. Curious about an item? Point at it and press **F8** to ask the Owl or **Shift + F8** to open its wiki page.

Working toward Perfection? Turn missing bundles, museum donations and other goals into diary tasks. Switch to **Advanced** for recurring chores and automatic progress tracking. Your list comes with you.

## Installation

You’ll need **Stardew Valley 1.6** on **Windows x64**, [SMAPI 4.1.0 or later](https://smapi.io/) and the [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/).

1. [Download ValleyCodex-3.0.0.zip](https://github.com/WallaceFvck/Valley-Codex/releases/download/v3.0.0/ValleyCodex-3.0.0.zip) and close the game.
2. Extract the entire `ValleyCodex` folder into `Mods`. You should see `Mods/ValleyCodex/manifest.json` alongside the `Panel` folder.
3. Launch through SMAPI, load your farm and press **F6**. Open **Owl Diary**, type your first task and press **Enter**.

**Upgrading?** Back up your old mod folder, replace it with the new one and restore your `config.json`.

The diary, farm tools and local Owl work **offline** in English and Portuguese. Wiki navigation supports **12 languages**. The wiki and optional online questions require internet access.

<details>
<summary>Keyboard shortcuts and custom controls</summary>

| Shortcut | Action |
| --- | --- |
| **F6** | Open Valley Codex |
| **F8** | Draft a question about what’s under your cursor |
| **Ctrl + F8** | Check stock and reservations |
| **Shift + F8** | Look up the target on the wiki |
| **Ctrl + L** | Focus the search box |
| **Ctrl + D** | Add or remove a favorite |
| **Alt + ← / →** | Go back or forward |
| **Esc** | Return to your farm |

Use [Generic Mod Config Menu](https://www.nexusmods.com/stardewvalley/mods/5098) to rebind the two main keys. Shift and Ctrl follow your new Owl key.

</details>

<details>
<summary>Farm data, privacy and languages</summary>

- Select **Refresh** after moving supplies, harvesting or donating. Forecasts use the latest farm snapshot. Weather, watering and other mods can affect estimates. Reservations never move or lock items.
- Your diary lives in `%LOCALAPPDATA%\ValleyCodex\Diaries`, separate from your saves and organized by farm and player. Copy this folder when moving to another PC.
- Local questions stay on your computer. Selecting **Use Online Owl this time** and sending shares your question with an external service. Online planning requests can include farm details. Review the text before sending.
- The wiki receives searches and page requests. Valley Codex selects the wiki edition from your game language, falling back to English. Each language keeps its own favorites. Custom menus and modded items can be harder to identify.

**Wiki languages** · English · Deutsch · Español · Français · Italiano · 日本語 · 한국어 · Magyar · Português · Русский · Türkçe · 中文

</details>

<details>
<summary>Custom fonts, source code and testing</summary>

The panel includes Jersey 10 under the [SIL Open Font License 1.1](src/Panel/Jersey10-OFL.txt). To use your own font, place `ValeLocal.ttf` in `%LOCALAPPDATA%\ValleyCodex` and restart the game. Rename the file to switch back.

The [SMAPI mod](src/Mod) and [Windows panel](src/Panel) share [language support](src/Shared). The [tests](tests) include sample farm data.

Install the .NET SDK with .NET 6 targeting support and the .NET Framework 4.8 developer pack. For a custom installation, set `GamePath` to your SMAPI-enabled game folder. Run `./build.ps1` in PowerShell from the repository root to create the ZIP in `bin`.

Run `node --test tests/*.test.js` for local calculations. From `src/Panel/bin/Release/net48`, run `./Panel.exe test pt diary` and `./Panel.exe test pt progress` for local WebView2 checks. Use `./Panel.exe test en` for the live English wiki check. Panel tests write screenshots and a log to the working directory.

</details>

---

<p align="center">
  <a href="docs/assistente.md">Guia em português</a> · <a href="docs/screenshots">More screenshots</a> · <a href="https://github.com/WallaceFvck/Valley-Codex/issues/new">Report a bug</a><br>
  <sub>Valley Codex is an independent fan project for Stardew Valley by ConcernedApe. <a href="https://stardewvalleywiki.com/Stardew_Valley_Wiki:Copyrights">Wiki credits and licensing</a></sub>
</p>
