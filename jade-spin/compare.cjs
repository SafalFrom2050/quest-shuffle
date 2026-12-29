// Place the animations on one clock. Separate browser tabs can drift
// even when the files have exactly the same frame delays.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const sharp = require('sharp')
process.chdir(__dirname)

async function compare() {
  const midnight = process.argv.includes('--midnight')
  const file = midnight ? 'Midnight-256' : 'Preview'
  const logo = sharp('reference/logo.gif', { animated: true })
  const artwork = sharp('exports/Jade-Spin-V2-' + file + '.gif', { animated: true })
  const { delay, pages, loop } = await logo.metadata()
  const { width, pageHeight, delay: artworkDelay } = await artwork.metadata()
  assert.deepEqual(artworkDelay, delay, 'Build Jade Spin with the original timing first')

  // Each animated input decodes to a vertical strip of frames.
  const strip = await logo.resize(pageHeight, pageHeight, { fit: 'fill' }).ensureAlpha().raw().toBuffer()
  const height = pages * pageHeight
  const gap = midnight ? 18 : width - 2 * pageHeight
  const out = midnight ? 'qa/Original-Midnight.gif' : 'qa/Original-Sunset-Midnight.gif'
  fs.mkdirSync('qa', { recursive: true })
  await artwork.extend({ left: pageHeight + gap, background: '#00000000' })
    .composite([{ input: strip, raw: { width: pageHeight, height, channels: 4 }, left: 0, top: 0 }])
    .gif({ delay, loop, keepDuplicateFrames: true, dither: .6 }).toFile(out)
  const result = await sharp(out, { animated: true }).metadata()
  assert.deepEqual(result.delay, delay)
  console.log(out)
}

compare().catch(error => {
  console.error(error)
  process.exitCode = 1
})
