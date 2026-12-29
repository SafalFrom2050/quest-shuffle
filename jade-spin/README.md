# Jade Spin

## Final profile logo

**Midnight Quest Shuffle · Spring V2 Snap** is the approved four-spell loop. It runs for 16.16 seconds and keeps all 268 frames in both animated formats.

![The violet spiral turns into a planet, a phoenix, a koi and a dragon.](exports/Midnight-Quest-Profile.gif)

| Use | File |
| --- | --- |
| Full quality | [512 × 512 animated WebP](shuffle/Midnight-Quest-Shuffle-Color-Ripple-Spring-V2-Snap.webp) |
| Compact profile upload | [144 × 144 GIF, 1.95 MB](exports/Midnight-Quest-Profile.gif) |
| Static profile upload | [512 × 512 PNG](exports/Midnight-Quest-Profile.png) |

[Create a new theme](shuffle/THEMES.md) · [Browse all Shuffle editions](shuffle/README.md) · [Agent handoff](../HANDOFF.md)

Use `npm run build:profile` from this folder to regenerate the compact GIF and opening PNG from the approved WebP.

## Original Jade Spin V2

**Sunset** is on the left and **Midnight** is on the right. Both versions follow the [original logo](reference/logo.gif) through the windup, collapse, comet and final exclamation mark. Each loop lasts **2.48 seconds**.

![The jade spiral curls into a comet and returns with a gold exclamation mark](exports/Jade-Spin-V2-Preview.gif)

## Pick a file

| Edition | 512 px GIF | 256 px GIF | 512 px animated WebP |
| --- | --- | --- | --- |
| Sunset | [Full size](exports/Jade-Spin-V2-Sunset.gif) | [Small](exports/Jade-Spin-V2-Sunset-256.gif) | [WebP](exports/Jade-Spin-V2-Sunset.webp) |
| Midnight | [Full size](exports/Jade-Spin-V2-Midnight.gif) | [Small](exports/Jade-Spin-V2-Midnight-256.gif) | [WebP](exports/Jade-Spin-V2-Midnight.webp) |

Open a file and choose **Download raw file** to save the animation. The GIFs have transparent corners. The WebPs preserve more gradient colors and a softer edge. To see both versions offline, open the [side-by-side preview](exports/Jade-Spin-V2-Preview.gif) in a browser. No install is needed for viewing.

## Earlier Midnight Quest Shuffle designs

[Color Sweep](shuffle/Midnight-Quest-Shuffle-Color-Sweep.webp) keeps the original 13.76-second Shuffle and carries the next spell’s colors across the blades during each 400 ms hold. The [earlier color version](shuffle/Midnight-Quest-Shuffle-Color.webp) changes colors on the cut.

In [Hybrid Color](shuffle/Midnight-Quest-Shuffle-Hybrid-Color.webp), the Midnight spiral takes on the next spell’s colors, folds into a starburst and unfolds into a planet, a phoenix, a koi or a dragon. [Refined Color](shuffle/Midnight-Quest-Shuffle-Refined-Color.webp) keeps the comet between the spiral and each spell. The [Shuffle folder](shuffle/README.md) includes the earlier versions and all four individual color studies.

## Motion reference

[reference/logo.gif](reference/logo.gif) is an unchanged copy of [Safal’s original black-and-white GIF](https://github.com/SafalFrom2050/safal/blob/main/public/images/logo.gif). It measures 302 × 303 px. The seven exports use all 37 frame delays from that file. The last three frames hold the same pose for a total of 400 ms before the cut back to the opening.

The renderer draws the jade blades, gold star, comet and rings from vector paths. Midnight’s star appears during the collapse and return pulses, leaving the open spiral clear. Sunset keeps the gold clasp inside the hook. The earlier [Sunset](v1/Quest-Logo-Sunset.gif) and [Midnight](v1/Quest-Logo-Midnight.gif) editions remain available as color references. Their 35 frames span 2.37 seconds.

## Continue the animation

Read the [handoff](../HANDOFF.md) for the timing map and file guide.

With Node.js 24, run these commands from the repository root. Rebuilding the exports also requires FFmpeg with the `palettegen` and `paletteuse` filters. If FFmpeg is outside your PATH, set the `FFMPEG` environment variable to the executable’s full path.

```sh
cd jade-spin
npm run verify:files
npm ci --ignore-scripts
npm test
npm run compare
```

Open `qa/Original-Sunset-Midnight.gif` to see the original and both exports on the same clock. Run `npm run compare -- --midnight` for a synchronized pair in `qa/Original-Midnight.gif`. The [Midnight outlines](midnight.cjs) follow the original silhouette at the source frame times, including the split tips and the opening inside the curl.

To inspect individual poses, render PNGs into the same folder. Times are in hundredths of a second.

```sh
node animate.cjs both 0 18 48 84 90 102 108 126 174 193 200 208
```

Run `npm run build`, `npm test` and `npm run compare` after changing the drawings. The build replaces the seven tracked files in `exports/`. Temporary renders stay under `qa/`, `sunset/` and `midnight/`.

For a smoother alternative, run `npm run build -- --smooth` and `npm test -- --smooth`. This writes 124 frames at 50 fps to `qa/smooth/` and eases through the final 100 ms. The loop length and the tracked exports stay unchanged.

[Quest desktop pet](../README.md) · [Handoff](../HANDOFF.md) · [Artwork checksums](SHA256SUMS) · [MIT license](../LICENSE)
