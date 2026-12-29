// Make upload copies from the approved WebP, preserving every exposure.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const master = 'shuffle/Midnight-Quest-Shuffle-Color-Ripple-Spring-V2-Snap.webp'
const gif = 'exports/Midnight-Quest-Profile.gif'
const png = 'exports/Midnight-Quest-Profile.png'
const size = 144

async function checkProfile(animation, still) {
  const sharp = require('sharp')
  const source = sharp(master, { animated: true })
  const meta = await source.metadata()
  assert.deepEqual([meta.width, meta.pageHeight, meta.pages, meta.loop], [512, 512, 268, 0])
  assert.equal(meta.delay.reduce((a, b) => a + b), 16160)
  const file = sharp(animation, { animated: true })
  const out = await file.metadata()
  assert.deepEqual([out.format, out.width, out.pageHeight, out.loop], ['gif', size, size, 0])
  assert.deepEqual(out.delay, meta.delay, 'Profile animation lost frames or changed timing')
  assert(animation.length < 2000000, 'Profile GIF exceeded the 2 MB export target')
  const pixels = await file.ensureAlpha().raw().toBuffer()
  const stride = size * size * 4
  const frame = i => pixels.subarray(i * stride, (i + 1) * stride)
  assert.equal(pixels[3], 0)
  assert.equal(pixels[(size * size / 2 + size / 2) * 4 + 3], 255)
  for (let i = 0; i < out.pages; i++) {
    const current = frame(i)
    assert(!current.equals(frame((i + 1) % out.pages)), 'Duplicate profile pose at ' + i)
    for (let k = 3; k < stride; k += 4) {
      if (current[k] !== pixels[k]) throw Error('Changing profile rim at ' + i)
    }
  }
  const first = await sharp(master).ensureAlpha().raw().toBuffer()
  assert(first.equals(await sharp(still).ensureAlpha().raw().toBuffer()), 'Wrong profile still')
  console.log('OK profile GIF and PNG', animation.length, 'bytes for all 268 GIF frames')
}

async function build() {
  const sharp = require('sharp')
  const image = sharp(master, { animated: true })
  const { pages, delay } = await image.metadata()
  const pixels = await image.resize(size, size).ensureAlpha().raw().toBuffer()
  const stride = size * size * 4
  assert.equal(pixels.length, pages * stride)
  // GIF has one bit of transparency. Use a single circular mask even
  // when a bright ring lights the antialiased rim of the WebP.
  for (let k = 3; k < stride; k += 4) {
    const alpha = pixels[k] > 127 ? 255 : 0
    for (let p = k; p < pixels.length; p += stride) pixels[p] = alpha
  }
  const raw = { width: size, height: size * pages, channels: 4, pageHeight: size }
  const animation = await sharp(pixels, { raw }).gif({
    delay, loop: 0, colours: 128, effort: 5, dither: .08,
    interFrameMaxError: 16, interPaletteMaxError: 0, keepDuplicateFrames: true
  }).toBuffer()
  const still = await sharp(master).png({ compressionLevel: 9 }).toBuffer()
  await checkProfile(animation, still)
  fs.writeFileSync(gif, animation)
  fs.writeFileSync(png, still)
}

if (require.main === module) {
  process.chdir(path.join(__dirname, '..'))
  build().catch(error => { console.error(error); process.exitCode = 1 })
}

module.exports = { master, gif, png, checkProfile }
