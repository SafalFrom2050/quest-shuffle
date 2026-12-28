# Jade Spin V2 handoff

The current work is the animated profile logo in [jade-spin/](jade-spin/). Start by watching [Sunset and Midnight together](jade-spin/exports/Jade-Spin-V2-Preview.gif). The finished exports and editable V2 renderer are on `main`. Both colorways are active. No V3 direction has been chosen.

## Pick up on another computer

```text
Open https://github.com/SafalFrom2050/quest-shuffle on main.
Read AGENTS.md, HANDOFF.md and jade-spin/README.md.
Show me the Jade Spin V2 preview and verify the existing files.
Use the V2 renderer for my next change. Preserve both colorways
and the 2.37-second loop unless I ask for a different direction.
```

For a fresh checkout, run the commands below. In an existing clean checkout, use `git pull --ff-only` on `main` and enter `jade-spin/`. Inspect any local edits before updating.

```sh
git clone https://github.com/SafalFrom2050/quest-shuffle.git
cd quest-shuffle/jade-spin
node verify.cjs --files
```

Viewing the GIFs needs only a browser. The checksum command uses Node’s built-in modules. The [build guide](jade-spin/README.md#continue-the-animation) covers the optional editing tools.

## Design brief

The silhouette and rhythm come from a personal mark used for four years. Keep the hooked spiral, split tips, orbiting punctuation, collapse, burst and final recoil recognizable at small sizes. The gold clasp and jade facets tie it to Quest. Sunset has a warm coral edge. Midnight keeps the dark circular field and makes the light trails easier to see.

V1 is the 35-frame reference, available in [Sunset](jade-spin/v1/Quest-Logo-Sunset.gif) and [Midnight](jade-spin/v1/Quest-Logo-Midnight.gif). V2 redraws five curved blades at every exposure. Reflections follow their surfaces. A spark settles into the dot of the exclamation mark at the end.

## Where to edit

| File | Responsibility |
| --- | --- |
| [poses.cjs](jade-spin/poses.cjs) | Bézier control points, winding, counter-swing, recoil and velocity through the loop boundary |
| [jade.cjs](jade-spin/jade.cjs) | Ink, jade facets and traveling reflections |
| [magic.cjs](jade-spin/magic.cjs) | Background palettes, clasp, orbit paths, spark trails and exclamation mark |
| [animate.cjs](jade-spin/animate.cjs) | Scene timing, spell circle, comets, pulse, return bounce and frame rendering |
| [build.cjs](jade-spin/build.cjs) | Circular mask, smaller renders, GIF palette, animated WebP and paired preview |
| [verify.cjs](jade-spin/verify.cjs) | Checksums, timing, decoded frames, alpha stability and loop endpoints |

The time argument is in hundredths of a second. Inspect the opening at 0, the curl at 18, the counter-swing at 48, the collapse at 84, the comets at 126, the seal at 174, the bright pulse at 196 and the recoil at 210. Check the transition from 234 to 0 at normal speed. The drawing at 237 must equal the opening and is excluded from the export.

## Validation and next iteration

1. From `jade-spin/`, run `npm ci --ignore-scripts` and `npm test`. The current build was exercised with Node.js 24.2, FFmpeg 7.1 and the locked dependencies on Windows. A clean rebuild reproduced all seven V2 files byte for byte. Different platform encoders can produce different bytes.
2. Use `node animate.cjs both 0 18 48 84 126 174 210 234` for quick stills. Use `npm run build` to regenerate the GIFs, WebPs and combined preview. It overwrites the tracked V2 exports. A full build redraws the source frames. The optional `--encode-only` flag reuses existing raw frames and will miss drawing edits.
3. Run `npm test` again. V2 has 117 frames at 20 ms and a last frame at 30 ms, with infinite repeat and transparent corners. Review the two themes at full size and at profile size. Look for a jump at the seam, patches in the sunset gradient or a flickering rim. The fixed GIF palette and shared circular mask address these issues.
4. For an intentional artwork update, review the changed files first. Run `node verify.cjs --record` to test and refresh [the logo checksums](jade-spin/SHA256SUMS), then `npm run verify:files`. Keep the V1 references and any unrelated local work intact.

## Repository boundaries

The desktop pet is a separate project in [quest-shuffle/](quest-shuffle/). Its installer and root `SHA256SUMS` cover the pet only. Logo work needs no desktop setup, account access or sync service. Keep local configuration, raw scratch files, personal references and chat history out of this public repository.
