// Preview new palettes and creatures with the final Snap motion. Always
// draw fresh source frames so archived artwork cannot leak into a new cast.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { createCanvas } = require('@napi-rs/canvas')
const sharp = require('sharp')
const { webpBuffer, webpFrames } = require('../encode.cjs')
const { clock, paint, themes } = require('./studio.cjs')
const { withCrest } = require('./palette.cjs')
const { sweep } = require('./sweep.cjs')

function prepare({ base, draw, ...overrides }, index) {
  const label = 'Cast ' + (index + 1)
  const preset = themes.find(theme => theme.slug === base)
  assert(preset, label + ' needs a base from ' + themes.map(t => t.slug).join(', '))
  assert.equal(typeof draw, 'function', label + ' needs draw(ctx, u)')
  const counts = { ink: 1, field: 5, jade: 11, punctuation: 3, haze: 1 }
  const theme = { ...preset, draw }
  for (const [key, value] of Object.entries(overrides)) {
    assert(Object.hasOwn(counts, key), label + ' unknown setting ' + key)
    const colors = value.trim().split(/\s+/)
    assert(colors.length === counts[key] && colors.every(c => /^[a-f0-9]{6}$/i.test(c)),
      label + ' needs ' + counts[key] + ' six-digit hex colors for ' + key)
    theme[key] = colors.join(' ').toLowerCase()
  }
  return withCrest(theme)
}

async function renderTheme(recipe) {
  assert(Array.isArray(recipe) && recipe.length, 'Export an array with at least one cast')
  const sequence = recipe.map(prepare)
  const canvas = createCanvas(512, 512)
  const ctx = canvas.getContext('2d')
  // Match the 51-frame input to sweep(), including the combined final hold.
  const cycle = clock.slice(0, -2)
  const delay = cycle.map(f => f.cs * 10)
  delay[delay.length - 1] += clock.slice(-2).reduce((sum, f) => sum + f.cs * 10, 0)
  const stride = 512 * 512 * 4
  const pixels = Buffer.alloc(cycle.length * stride)
  const frames = []
  for (const theme of sequence) {
    const spells = { [theme.slug]: theme.draw }
    for (const [i, frame] of cycle.entries()) {
      paint(canvas, theme, frame, spells)
      pixels.set(ctx.getImageData(0, 0, 512, 512).data, i * stride)
    }
    frames.push(...await webpFrames(pixels, 512, 512, delay, { quality: 94 }))
  }
  const source = webpBuffer(512, 512, frames)
  const result = await sweep(source, 'original-ripple-spring-v2-snap', sequence)
  const meta = await sharp(result, { animated: true }).metadata()
  assert.deepEqual([meta.width, meta.pageHeight, meta.pages, meta.loop], [512, 512, 67 * sequence.length, 0])
  assert.equal(meta.delay.reduce((a, b) => a + b), 4040 * sequence.length)
  return result
}

async function preview(name = 'starter') {
  assert(/^[a-z0-9][a-z0-9-]*$/.test(name), 'Use a theme name like moon-garden, without a path or extension')
  const recipe = require('./themes/' + name + '.cjs')
  const result = await renderTheme(recipe)
  const dir = path.join(__dirname, '../qa/themes')
  fs.mkdirSync(dir, { recursive: true })
  const file = path.join(dir, name + '.webp')
  fs.writeFileSync(file, result)
  console.log('Preview', file, recipe.length * 67, 'frames')
}

if (require.main === module) {
  preview(process.argv[2]).catch(error => { console.error(error); process.exitCode = 1 })
}
module.exports = { prepare, renderTheme }
