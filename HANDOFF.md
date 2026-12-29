# Jade Spin handoff

The approved profile animation is [Midnight Quest Shuffle · Spring V2 Snap](jade-spin/shuffle/Midnight-Quest-Shuffle-Color-Ripple-Spring-V2-Snap.webp). Use this WebP as the visual reference for future variations. The [profile GIF](jade-spin/exports/Midnight-Quest-Profile.gif) and [PNG](jade-spin/exports/Midnight-Quest-Profile.png) come from this file. The [earlier editions](jade-spin/shuffle/README.md) and [original motion reference](jade-spin/reference/logo.gif) remain available.

The 512 × 512 master runs for 16.16 seconds, with 268 frames and four equal casts. Preserve one windup, the accelerating collapse, the spring back from the creature, the bright center-out ripple and the quick release from the exclamation pose. The lower fork overshoots on a curved path before one quiet 60 ms beat. Keep the gold star out of the open spin.

## Start a new theme

Follow [the theme guide](jade-spin/shuffle/THEMES.md). Copy [starter.cjs](jade-spin/shuffle/themes/starter.cjs) to a new name in that folder. The preview command draws the new palette and creature through the whole sequence, including the return. Drafts go into ignored `qa/themes/` so the final and previous editions stay intact.

Run these from `jade-spin/` with Node.js 24. The checksum check also works before installation.

```sh
npm run verify:files
npm ci --ignore-scripts
npm run preview:theme -- starter
npm run test:shuffle
```

To reproduce the approved master, run `npm run build:shuffle -- original-ripple-spring-v2-snap`. To export just the upload copies, run `npm run build:profile`. Those commands replace the corresponding tracked files. Verify intentional changes with `npm test`, `npm run test:shuffle` and `npm run verify:files`. Use `npm run compare:shuffle -- spring-v2-snap` to review Single on the left and Snap on the right. The full and transition-only previews go to `qa/`.

## Pick up on another computer

```text
Open https://github.com/SafalFrom2050/quest-shuffle on main.
Read AGENTS.md, HANDOFF.md and jade-spin/shuffle/THEMES.md.
Verify the files and show me the final Spring V2 Snap loop.
Use a new theme file for experiments. Preserve the approved Snap
motion and the earlier editions unless I ask for a different direction.
```

For a fresh checkout, run the commands below. In an existing clean checkout, use `git pull --ff-only` on `main` and enter `jade-spin/`. Inspect any local edits before updating.

```sh
git clone https://github.com/SafalFrom2050/quest-shuffle.git
cd quest-shuffle/jade-spin
node verify.cjs --files
```

Viewing the GIFs needs only a browser. The checksum command uses Node’s built-in modules. The [build guide](jade-spin/README.md#continue-the-animation) covers the optional editing tools.

## Original 2.48-second Jade Spin pair

The sections below describe [Sunset and Midnight](jade-spin/exports/Jade-Spin-V2-Preview.gif). These short loops supply many of the underlying drawings. Run `npm run compare` to see them alongside the original GIF.

The silhouette and rhythm come from a personal mark used for four years. Keep the hooked spiral, split tips, orbiting punctuation, collapse, burst and final recoil recognizable at small sizes. The gold clasp and jade facets tie it to Quest. Sunset has a warm coral edge. Midnight keeps the dark circular field and makes the rays easier to see.

Use [reference/logo.gif](jade-spin/reference/logo.gif) for motion. The copy matches the [original in the portfolio repository](https://github.com/SafalFrom2050/safal/blob/main/public/images/logo.gif), Git blob `280a4da903047c18625a1315937d337b86b87e98`. The earlier [Sunset](jade-spin/v1/Quest-Logo-Sunset.gif) and [Midnight](jade-spin/v1/Quest-Logo-Midnight.gif) GIFs are color references. Preserve all three source files.

### Where to edit the original loops

| File | Responsibility |
| --- | --- |
| [timing.cjs](jade-spin/timing.cjs) | Original frame delays and optional 50 fps sampling |
| [poses.cjs](jade-spin/poses.cjs) | Bézier control points, winding, counter-swing, recoil and interpolation |
| [midnight.cjs](jade-spin/midnight.cjs) | Midnight silhouettes, facet adjustments and orbit marks at the original frame times |
| [jade.cjs](jade-spin/jade.cjs) | Ink, jade facets and traveling reflections |
| [magic.cjs](jade-spin/magic.cjs) | Background palettes, clasp, orbit paths and exclamation mark |
| [comet.cjs](jade-spin/comet.cjs) | Curl, four tail tips and shrinking ember |
| [burst.cjs](jade-spin/burst.cjs) | Two flashes, expanding rings and four groups of speed lines |
| [animate.cjs](jade-spin/animate.cjs) | Scene timing, clasp size, held pose and frame rendering |
| [build.cjs](jade-spin/build.cjs) | V2 renders, GIF palette and paired preview |
| [encode.cjs](jade-spin/encode.cjs) | Circular mask, half-size renders and animated WebP for V2 and Shuffle |
| [verify.cjs](jade-spin/verify.cjs) | Checksums, timing, decoded frames, alpha stability and loop endpoints |
| [compare.cjs](jade-spin/compare.cjs) | Synchronized preview of all three animations or just the original and Midnight with `npm run compare -- --midnight` |

The time argument is in hundredths of a second. Inspect the opening at 0, the curl at 18, the counter-swing at 48, the collapse at 84, the flash at 90, the small spiral at 102 and the comet at 108. The last rays clear at 168. The ring expands from 174 through 186. Watch the second flash at 193 and 200, then the recoil at 208. The final drawing holds through 247. The cut to 0 at 248 is intentional.

### Validate the original loops

1. From `jade-spin/`, run `npm ci --ignore-scripts` and `npm test`. The current build was tested with Node.js 24.12 and FFmpeg 9.0.2 on Windows. Different encoders can produce different bytes.
2. Use `node animate.cjs both 0 18 48 84 102 126 174 200 208` for quick stills. Use `npm run build` to regenerate the GIFs, WebPs and combined preview. It overwrites the tracked V2 exports. The optional `--encode-only` flag reuses existing raw frames and will miss drawing edits.
3. Run `npm test` and `npm run compare`. Review `qa/Original-Sunset-Midnight.gif` at full size and at profile size. All seven exports match the 37 source delays and the 400 ms hold. Check the sunset gradient and the circular rim. For an interpolated version, use `npm run build -- --smooth` and `npm test -- --smooth`. This version lives in `qa/smooth/`.
4. For an intentional artwork update, review the changed files first. Run `node verify.cjs --record` to test and refresh [the logo checksums](jade-spin/SHA256SUMS), then `npm run verify:files`. This manifest covers Snap and both upload files too. Check its diff before committing.

## Repository boundaries

The desktop pet is a separate project in [quest-shuffle/](quest-shuffle/). Its installer and root `SHA256SUMS` cover the pet only. Logo work needs no desktop setup, account access or sync service. Keep local configuration, raw scratch files and chat history out of this public repository.
