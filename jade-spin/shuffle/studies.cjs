// Render fresh copies of the original designs in qa. Never overwrite the archive.
const fs = require('node:fs')
const path = require('node:path')
const sharp = require('sharp')
const { createCanvas } = require('@napi-rs/canvas')
const { draw } = require('../animate.cjs')
const { themes, clock, paint } = require('./studio.cjs')
const { order } = require('./morph.cjs')
const spells = require('./spells.cjs')

async function studies() {
  const dir = path.join(__dirname, '../qa/studies')
  fs.mkdirSync(dir, { recursive: true })
  const canvas = createCanvas(512, 512)
  const ctx = canvas.getContext('2d')
  const stride = 512 * 512 * 4
  // The original Shuffle combined the final three holds into a single exposure.
  const cycle = clock.slice(0, -2)
  const loop = Buffer.alloc(order.length * cycle.length * stride)
  async function write(file, pixels, delay, quality) {
    const raw = { width: 512, height: delay.length * 512, pageHeight: 512, channels: 4 }
    await sharp(pixels, { raw }).webp({ quality, delay, loop: 0, smartSubsample: true, effort: 3 })
      .toFile(path.join(dir, file))
  }
  for (const [j, name] of order.entries()) {
    const theme = themes.find(th => th.slug === name)
    const solo = Buffer.alloc(stride * clock.length)
    for (const [i, frame] of clock.entries()) {
      paint(canvas, theme, frame, spells)
      solo.set(ctx.getImageData(0, 0, 512, 512).data, i * stride)
      if (i >= cycle.length) continue
      if (frame.t < 90 || frame.t >= 208) {
        ctx.clearRect(0, 0, 512, 512)
        draw(ctx, frame.t, true)
      }
      loop.set(ctx.getImageData(0, 0, 512, 512).data, (j * cycle.length + i) * stride)
    }
    await write(name + '-study.webp', solo, clock.map(f => f.cs * 10), 94)
  }
  const delay = cycle.map(f => f.cs * 10)
  delay[delay.length - 1] += clock.slice(-2).reduce((ms, f) => ms + f.cs * 10, 0)
  await write('Midnight-Quest-Shuffle.webp', loop, order.flatMap(() => delay), 91)
  console.log('Rendered the five original designs in', dir)
}

studies().catch(error => { console.error(error); process.exitCode = 1 })
