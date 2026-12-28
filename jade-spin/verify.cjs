// The file check works before installing dependencies. Animation checks decode each frame.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { createHash } = require('node:crypto')
process.chdir(__dirname)

const assets = [
  ['exports/Jade-Spin-V2-Preview.gif', 530, 256],
  ...['Sunset', 'Midnight'].flatMap(theme => [
    ['exports/Jade-Spin-V2-' + theme + '.gif', 512, 512],
    ['exports/Jade-Spin-V2-' + theme + '-256.gif', 256, 256],
    ['exports/Jade-Spin-V2-' + theme + '.webp', 512, 512],
    ['v1/Quest-Logo-' + theme + '.gif', 512, 512]
  ])
]

function manifest() {
  return assets.map(([file]) =>
    createHash('sha256').update(fs.readFileSync(file)).digest('hex') + '  ' + file
  ).join('\n') + '\n'
}

async function checkAnimation(file, width, height) {
  const sharp = require('sharp')
  const image = sharp(file, { animated: true })
  const meta = await image.metadata()
  const v1 = file.startsWith('v1/')
  const delay = v1 ? [...Array(32).fill(60), 70, 80, 300] : [...Array(117).fill(20), 30]
  assert.deepEqual([meta.width, meta.pageHeight, meta.pages, meta.loop],
    [width, height, delay.length, 0], file + ' dimensions, frames or loop')
  assert.deepEqual(meta.delay, delay, file + ' frame timing')
  assert(meta.hasAlpha, file + ' missing transparency')
  const pixels = await image.ensureAlpha().raw().toBuffer()
  const stride = width * height * 4
  assert.equal(pixels.length, stride * meta.pages)
  assert.equal(pixels[3], 0, file + ' opaque corner')
  assert.equal(pixels[4 * (width * (height >> 1) + (height >> 1)) + 3], 255,
    file + ' empty center')
  for (let i = 1; i < meta.pages; i++) {
    const offset = i * stride
    assert(!pixels.subarray(offset, offset + stride).equals(pixels.subarray(offset - stride, offset)),
      file + ' repeated frame ' + i)
    for (let p = 3; p < stride; p += 4) {
      if (pixels[offset + p] !== pixels[p]) throw Error(file + ' changing alpha at frame ' + i)
    }
  }
  console.log('OK', file, meta.pages, 'frames')
}

async function main() {
  if (process.argv.includes('--files')) {
    assert.equal(fs.readFileSync('SHA256SUMS', 'utf8').replace(/\r\n/g, '\n'), manifest(),
      'Files differ from the published artwork')
    console.log('All ' + assets.length + ' asset checksums match.')
    return
  }
  const { createCanvas } = require('@napi-rs/canvas')
  const { draw } = require('./animate.cjs')
  for (const night of [false, true]) {
    const ctx = createCanvas(512, 512).getContext('2d')
    function frame(t) {
      ctx.clearRect(0, 0, 512, 512)
      draw(ctx, t, night)
      return Buffer.from(ctx.getImageData(0, 0, 512, 512).data)
    }
    assert(frame(0).equals(frame(237)), 'The loop endpoints differ')
  }
  for (const item of assets) await checkAnimation(...item)
  if (process.argv.includes('--record')) fs.writeFileSync('SHA256SUMS', manifest())
}

main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
