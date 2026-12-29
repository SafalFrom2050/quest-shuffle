// Keep both versions on one clock even though the return exposures differ.
const fs = require('node:fs')
const assert = require('node:assert/strict')
const sharp = require('sharp')
process.chdir(__dirname)

const color = process.argv[2] === 'color'
const hybrid = color || process.argv[2] === 'hybrid'
const snap = process.argv[2] === 'spring-v2-snap'
const single = snap || process.argv[2] === 'spring-v2-single'
const synchronized = hybrid || single
const suffix = color ? '-Color' : ''
const size = synchronized ? 224 : 192
const width = 2 * size + 16

async function read(file) {
  const image = sharp(file, { animated: true })
  const { delay } = await image.metadata()
  const frames = await image.resize(size, size).ensureAlpha().raw().toBuffer()
  const changes = new Map()
  let t = 0
  for (const [i, duration] of delay.entries()) {
    // Refined and Hybrid share exact delays. The earlier pair needs rounding
    // to avoid single-centisecond frames when merging different timelines.
    changes.set(synchronized ? t : Math.round(t / 20) * 20, i)
    t += duration
  }
  return { frames, changes, duration: t }
}

async function compareWindups(pixels, delay) {
  const { webp } = require('../encode.cjs')
  const { pack, unpack } = require('./original-color.cjs')
  const full = snap ? '../qa/Spring-V2-Single-vs-Snap.webp' : '../qa/Spring-V2-Double-vs-Single.webp'
  const short = snap ? '../qa/Spring-V2-Returns.webp' : '../qa/Spring-V2-Windups.webp'
  assert.equal(delay.length, 4 * 67)
  await webp(pixels, width, size, full, delay)
  assert.deepEqual((await sharp(full, { animated: true }).metadata()).delay, delay)

  // Each comparison frame is independent. Cut from the first flash to
  // the ripple so the four openings can also be replayed back to back.
  const { header, frames } = unpack(fs.readFileSync(full), full)
  const opening = (_, i) => i % 67 <= 22 || i % 67 >= 60
  function replay(sequence) {
    const cut = sequence.filter(opening)
    // Start the return comparison on the exclamation pose, including
    // the movement across the loop boundary into the violet logo.
    return snap ? [...cut.slice(-7), ...cut.slice(0, -7)] : cut
  }
  fs.writeFileSync(short, pack([header, ...replay(frames)]))
  assert.deepEqual((await sharp(short, { animated: true }).metadata()).delay, replay(delay))
  console.log(snap ? 'Single left, Snap right' : 'Spring V2 left, single windup right', full, short)
}

async function compare() {
  const pair = snap ? ['Color-Ripple-Spring-V2-Single', 'Color-Ripple-Spring-V2-Snap']
    : single ? ['Color-Ripple-Spring-V2', 'Color-Ripple-Spring-V2-Single']
    : hybrid ? ['Refined' + suffix, 'Hybrid' + suffix] : [null, 'Morph']
  const readEdition = name => read(name ? 'Midnight-Quest-Shuffle-' + name + '.webp' : 'studies/Midnight-Quest-Shuffle.webp')
  const before = await readEdition(pair[0])
  const after = await readEdition(pair[1])
  assert.equal(before.duration, after.duration)
  if (synchronized) assert.deepEqual(before.changes, after.changes)
  const starts = [...new Set([...before.changes.keys(), ...after.changes.keys()])].sort((a, b) => a - b)
  const delay = starts.map((t, i) => (starts[i + 1] ?? after.duration) - t)
  const raw = { width, height: size * starts.length, channels: 4, pageHeight: size }
  const pixels = Buffer.alloc(width * raw.height * 4)
  for (const [side, { frames, changes }] of [before, after].entries()) {
    let index = 0
    for (const [page, t] of starts.entries()) {
      index = changes.get(t) ?? index
      for (let row = 0; row < size; row++) {
        const start = (index * size + row) * size * 4
        const out = ((page * size + row) * width + side * (size + 16)) * 4
        frames.copy(pixels, out, start, start + size * 4)
      }
    }
  }
  fs.mkdirSync('../qa', { recursive: true })
  if (single) return compareWindups(pixels, delay)
  const dest = hybrid ? '../qa/Shuffle-Refined-Hybrid' + suffix + '.gif' : '../qa/Shuffle-Before-After.gif'
  await sharp(pixels, { raw }).gif({ delay, loop: 0, dither: .5, keepDuplicateFrames: true }).toFile(dest)
  assert.deepEqual((await sharp(dest, { animated: true }).metadata()).delay, delay)
  console.log(hybrid ? 'Refined left, Hybrid right' : 'Original left, Morph right', dest)
}

compare().catch(error => { console.error(error); process.exitCode = 1 })
