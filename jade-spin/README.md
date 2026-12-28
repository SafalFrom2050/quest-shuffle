# Jade Spin

Two animated profile logos inspired by Quest’s jade scarf and gold star. **Sunset** is on the left and **Midnight** is on the right. The pulse, star trails and final bounce stay in sync.

![Jade Spin in Sunset and Midnight, with a gold spark that lands as the dot of an exclamation mark](exports/Jade-Spin-V2-Preview.gif)

## Pick a file

| Edition | 512 px GIF | 256 px GIF | 512 px animated WebP |
| --- | --- | --- | --- |
| Sunset | [Full size](exports/Jade-Spin-V2-Sunset.gif) | [Small](exports/Jade-Spin-V2-Sunset-256.gif) | [WebP](exports/Jade-Spin-V2-Sunset.webp) |
| Midnight | [Full size](exports/Jade-Spin-V2-Midnight.gif) | [Small](exports/Jade-Spin-V2-Midnight-256.gif) | [WebP](exports/Jade-Spin-V2-Midnight.webp) |

Open a file and choose **Download raw file** to save the animation. The GIFs have transparent corners. The WebPs preserve more gradient colors and a softer edge. To see both versions offline, open the [side-by-side preview](exports/Jade-Spin-V2-Preview.gif) in a browser. No install is needed for viewing.

The first edition is available in [Sunset](v1/Quest-Logo-Sunset.gif) and [Midnight](v1/Quest-Logo-Midnight.gif). V1 uses 35 frames. V2 draws 118 frames over the same 2.37 seconds.

## Continue the animation

Read the [handoff](../HANDOFF.md) for the design brief, timing map and checks. Everything needed to draw V2 is in this folder. The V1 files are visual references.

With Node.js 24 and FFmpeg 7.1 available, run these commands from the repository root. FFmpeg needs the `palettegen` and `paletteuse` filters. If it is outside your PATH, set the `FFMPEG` environment variable to the executable’s full path.

```sh
cd jade-spin
npm run verify:files
npm ci --ignore-scripts
npm test
```

To inspect specific poses, render PNGs into the ignored `qa/` folder. Times are in hundredths of a second.

```sh
node animate.cjs both 0 18 48 84 90 126 174 196 210 234
```

To rebuild, run `npm run build` in this folder, followed by `npm test`. The build replaces the seven tracked files in `exports/`. It writes temporary renders under `qa/`, `sunset/` and `midnight/`. Open the preview and check the actual loop before committing changes.

[Quest desktop pet](../README.md) · [Handoff](../HANDOFF.md) · [Artwork checksums](SHA256SUMS) · [MIT license](../LICENSE)
