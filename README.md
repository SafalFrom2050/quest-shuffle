<h1 align="center">Quest · Shuffle</h1>

<p align="center">A pocket-sized mage who casts four different spells while Codex works.</p>

<p align="center">
  <img src="preview/spells.gif" width="768" alt="Quest conjures a jade dragon, a tiny ringed planet, a fiery phoenix and a koi leaping out of a wave.">
</p>

<p align="center">
  <a href="#install-with-codex"><strong>Install with Codex</strong></a> ·
  <a href="https://github.com/SafalFrom2050/quest-shuffle/archive/refs/heads/main.zip">Download ZIP</a> ·
  <a href="preview/working.gif">Watch the spell changes</a> ·
  <a href="jade-spin/">Jade Spin logos</a> ·
  <a href="HANDOFF.md">Agent handoff</a> ·
  <a href="LICENSE">MIT License</a>
</p>

Watch the sword for a hint of what's coming. It lights up when Quest summons the phoenix and catches a brief glint when he spins a planet above his palm.

During continuous work, Quest changes spells every **3–7 seconds**. Each group of four casts includes every spell once. The order is baked into the animated WebP, so the 40-cast sequence repeats after about **3 minutes and 36 seconds**.

## Install with Codex

Use a desktop build that supports local version 3 pets. Paste this into Codex on the computer where you want Quest to appear.

```text
Install and select Quest · Shuffle from https://github.com/SafalFrom2050/quest-shuffle

Follow AGENTS.md on main. Keep the original animated WebP, verify both files
against SHA256SUMS and leave my other pets and preferences intact.
```

## Install it yourself

### Windows

1. [Download the ZIP](https://github.com/SafalFrom2050/quest-shuffle/archive/refs/heads/main.zip) and extract it.
2. Open PowerShell in the folder containing [Install-Quest.ps1](Install-Quest.ps1) and run the command below.

   ```powershell
   .\Install-Quest.ps1
   ```

3. In Codex, open **Settings → Pets**, select **Refresh**, then choose **Quest · Shuffle**. Use **Show pet** if the overlay is hidden.

The installer verifies both [checksums](SHA256SUMS) before and after copying. It leaves an identical installation alone. If PowerShell scripts are restricted, use the manual steps below.

### Manual install

Copy the inner [quest-shuffle](quest-shuffle/) folder to the location for your system. Create the `pets` directory if needed. If you already have a different copy of Quest there, back it up first.

| System | Destination for the two files |
| --- | --- |
| Windows | `%USERPROFILE%\.codex\pets\quest-shuffle\` |
| macOS | `~/.codex/pets/quest-shuffle/` |
| Custom Codex home | `$CODEX_HOME/pets/quest-shuffle/` |

The destination should contain [pet.json](quest-shuffle/pet.json) and [spritesheet.webp](quest-shuffle/spritesheet.webp) directly. Refresh **Settings → Pets** and select **Quest · Shuffle**.

## If Quest only casts one spell

- **Check the name.** Select the local **Quest · Shuffle** entry. The original **Quest** uses the phoenix alone.
- **Keep the WebP intact.** In testing, a cloud upload kept only the first sheet. Copy the original file from this repository to each computer.
- **Try a longer task.** Watch Quest during about 25 seconds of uninterrupted work. He uses separate animations when waiting for input, reviewing or resting.

## Update or switch back

Download a fresh ZIP or run `git pull --ff-only` in a clean clone. On Windows, run `.\Install-Quest.ps1 -Update` from that folder. The installer saves the previous Quest files under `pet-backups` in your Codex home before replacing changed files. For a manual update, back up the old pair and copy the new pair together.

Refresh the pet list after an update. If Codex still shows the old animation, reopen the app. To switch back, choose your previous pet under **Settings → Pets**.

## Jade Spin

The final profile logo is **Midnight Quest Shuffle · Spring V2 Snap**. [Watch the 512 px WebP](jade-spin/shuffle/Midnight-Quest-Shuffle-Color-Ripple-Spring-V2-Snap.webp), [get the compact profile GIF](jade-spin/exports/Midnight-Quest-Profile.gif) or [save the opening pose](jade-spin/exports/Midnight-Quest-Profile.png).

[Earlier editions](jade-spin/shuffle/) · [Original Jade Spin logos](jade-spin/) · [Create a theme](jade-spin/shuffle/THEMES.md) · [Agent handoff](HANDOFF.md)

## Credits and license

Created by [SafalFrom2050](https://github.com/SafalFrom2050) with artwork generated using OpenAI's image tools. The installer, documentation and bundled artwork are available under the [MIT License](LICENSE).
