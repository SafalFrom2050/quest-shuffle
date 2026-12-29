# Create a Midnight Quest theme

Use [Spring V2 Snap](Midnight-Quest-Shuffle-Color-Ripple-Spring-V2-Snap.webp) as the motion reference. The [starter](themes/starter.cjs) plays Pocket Planet, Sun Phoenix, Tidal Koi and Jade Dragon. Each row pairs a palette with a drawing. You can change either one, reorder the rows or preview just one creature.

## First preview

Run these commands from `jade-spin/` with Node.js 24. Install dependencies once in a fresh checkout.

```sh
npm ci --ignore-scripts
npm run verify:files
npm run preview:theme -- starter
```

Open `qa/themes/starter.webp`. The preview draws fresh frames and uses the same Snap timing. The published WebP reuses compressed artwork from [the original studies](studies/), so small differences in gradient compression are normal.

Copy `shuffle/themes/starter.cjs` to a new file such as `shuffle/themes/moon-garden.cjs`. Run `npm run preview:theme -- moon-garden` after each edit. Use lowercase letters, numbers and hyphens in the name. The command writes only to `qa/themes/`. It needs no FFmpeg or changes to the archived studies.

## Palette and drawing

This two-cast example changes the first palette and keeps the existing artwork. Each cast takes 4.04 seconds. The last ripple always leads back to the first row.

```js
const { planet, koi } = require('../spells.cjs')

module.exports = [
  {
    base: 'planet',
    draw: planet,
    field: '3e3974 272555 171944 101433 090e24',
    jade: '101632 1c285c 28428d 3b59bb 5173d9 6e94f2 8ebcff b4dcff d1efff f1fbff ffffff',
    punctuation: 'e79150 ffd78c fffff0'
  },
  { base: 'koi', draw: koi }
]
```

Start with `planet`, `phoenix`, `koi` or `dragon` as the base. Unspecified colors come from [studio.cjs](studio.cjs). Each color is a six-digit hex value without a leading hash. Separate multiple values with spaces.

| Setting | Count | What it paints |
| --- | ---: | --- |
| `field` | 5 | Background from the center to the rim |
| `jade` | 11 | Blade material from the darkest shadow to the brightest highlight |
| `ink` | 1 | Logo outline |
| `punctuation` | 3 | Orbit marks from base to highlight |
| `haze` | 1 | Glow behind the creature |

The gold star keeps its own colors. Each creature also has its own paint inside [spells.cjs](spells.cjs). For a creature recolor, copy its function and the helpers it uses into a new module alongside the theme, then point `draw` to your copy. This keeps other versions intact.

## New creatures

Supply a function `draw(ctx, u)`. The canvas origin is already at the center of the 512 px disc. The renderer handles arrival, rotation, compression, the spring back and the ripple. Draw the creature near (0, 0) at full size, leaving space for moving tips. Use `u` from 0 to 1 to animate details such as wings, fins or eyes. Keep movement deterministic. The same function runs during the exit.

Use [theme.cjs](theme.cjs) for the preview pipeline. [palette.cjs](palette.cjs) controls the ripple, [spring-v2.cjs](spring-v2.cjs) controls the dive and creature return, and [recoil.cjs](recoil.cjs) shapes the lower fork as the logo opens.

| Frames within each cast, starting at 0 | Motion to check |
| --- | --- |
| 0–5 | Open blades catch the rebound and ease for one 60 ms beat |
| 6–14 | One windup and a tight curl |
| 15–31 | Accelerating dive, star, flash and shrinking comet |
| 32–43 | Creature entrance and full silhouette |
| 44–52 | Creature spins down to a spark |
| 53–59 | Blades spring forward into the return flash |
| 60–66 | Color moves from the center through the tips as the lower fork swings out |

## Review and save

Check the loop at profile size and full size, including the last-to-first join. Run `npm run test:shuffle` to check the renderer and existing exports. Run `npm test` and `npm run verify:files` to check the original loops and approved profile files. Review the new artwork visually as well.

For a new edition, retain its recipe, copy its reviewed WebP from `qa/themes/` to a distinct filename under `shuffle/` and link it in the [gallery](README.md). Keep the Snap master and its upload copies intact. The separate `build:profile` command reads the approved Snap WebP.
