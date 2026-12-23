# Quest · Shuffle

A local Codex desktop pet with four working spells. Quest summons a jade dragon, a tiny ringed planet, a sun phoenix and a tidal koi.

![Quest showing each of his working spells in a short preview](preview/working.gif)

The preview changes spells faster than the desktop pet. The installed animation changes every 3–7 seconds during continuous work. It plays 40 pre-shuffled turns over 3 minutes and 36 seconds, then repeats. Each set of four includes every spell once.

## Ask Codex on the home PC

Sign in to a GitHub account with access to this private repository. Paste this request into Codex on the home PC.

> Install and select Quest · Shuffle from https://github.com/SafalFrom2050/quest-shuffle on this PC. Read AGENTS.md and README.md, install the two pet files from main, and verify both checksums. Keep my other pets and preferences intact. Use the local animated WebP.

## Install on Windows

1. Clone the repo into a normal project folder, or download and extract the [ZIP from GitHub](https://github.com/SafalFrom2050/quest-shuffle/archive/refs/heads/main.zip).
2. Open PowerShell in the folder containing this README and run `.\Install-Quest.ps1`. If scripts are restricted, use the manual steps below.
3. In Codex, open **Settings → Pets**, refresh the list and choose **Quest · Shuffle**. If the entry is missing, reopen Codex. Turn on **Show pet** if the overlay is hidden.

The installer checks both files against [SHA256SUMS](SHA256SUMS). An identical installation is left alone. Selecting the pet is a separate step.

### Manual install

Copy the [quest-shuffle](quest-shuffle/) folder directly into the `pets` directory under the active Codex home folder. Create `pets` if it is missing. Codex normally uses `%USERPROFILE%\.codex` on Windows and `~/.codex` on macOS. If `CODEX_HOME` is set, use that folder instead.

The result should have this layout.

```text
pets/
└── quest-shuffle/
    ├── pet.json
    └── spritesheet.webp
```

Keep the WebP intact. Cloud upload flattened this particular animation to a single sheet in testing. Select the local **Quest · Shuffle** entry. The original **Quest** has the phoenix-only working loop.

## Update later

GitHub keeps a versioned copy. Updates are on demand. Pull the latest `main` with `git pull --ff-only` in a clean clone or download the ZIP again. Run `.\Install-Quest.ps1 -Update` and refresh the pet list. The installer backs up a changed Quest under `pet-backups` in the Codex home directory before replacing either file. It refuses a different pet with the same folder name.

To switch back, select your previous pet under **Settings → Pets**. No sync service or GitHub token is stored in the pet folder.
