# Quest Shuffle and Jade Spin

For the animated profile logo, start with [HANDOFF.md](HANDOFF.md) and work in [jade-spin](jade-spin/). Its source and exports are independent of the pet. The instructions below apply to the desktop pet.

## Quest installation guide for Codex

Use these steps when the user asks to install, select or update Quest on a computer. Reading this repository alone requires no changes to the computer.

## Install or update

1. Use the current `main` branch of `SafalFrom2050/quest-shuffle`. Keep the checkout outside the Codex pet directory. If using the GitHub connector, obtain the original binary WebP. A rendered preview or a text representation cannot replace it.
2. Locate the active Codex home for the desktop user. Respect `CODEX_HOME` if configured. On Windows, use the real user's profile directory if a sandbox redirects paths. Target only `pets/quest-shuffle` inside that home.
3. Check the source files against `SHA256SUMS`. On Windows, run `.\Install-Quest.ps1` from the checkout. The optional `-CodexHome` argument takes an absolute path. For an update requested by the user, use `-Update` to back up existing Quest files first.
4. For a manual installation, copy only `quest-shuffle/pet.json` and `quest-shuffle/spritesheet.webp` byte for byte. Leave identical files alone. If an existing manifest belongs to another pet, stop. Back up any changed Quest pair outside the pets directory before a requested update. Do not overwrite unrelated files or follow unexpected links.
5. Check the installed files against `SHA256SUMS` again. The manifest should identify `quest-shuffle`, use sprite version 3 and point to `spritesheet.webp`. The distributed WebP measures 1536 × 3536 and contains 40 frames. It needs a desktop build with local version 3 pet support.

## Select and verify

When the user asks to select Quest, refresh **Settings → Pets** and select **Quest · Shuffle** if the desktop controls are available. This is the local pet. Leave the user's cloud pet untouched.

If the desktop controls are unavailable and the installed version supports the same local preference, update only `selected-avatar-id` in the existing `[desktop]` section of the active `config.toml` to `"custom:quest-shuffle"`. Preserve all other preferences including avatar size, avoid duplicate keys, and verify the result. If that setting is unavailable or ambiguous, give the user the picker instructions in the README.

Report which files were verified and whether the selection was confirmed. Distinguish a saved setting from observing the overlay. Let the user decide when to restart Codex if needed. A full cycle through the first four spells takes about 23 seconds of continuous work.

## Scope

Keep the animation local. Use the two original files. No cloud upload, account changes, background sync, scheduled task or extra dependency is needed. Keep local credentials, machine-specific settings and chat data out of Git.
