// The file check works before installing dependencies. Animation checks decode each frame.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { createHash } = require('node:crypto')
const { duration, recoil, exposures, smoothExposures } = require('./timing.cjs')
const { master, gif, png, checkProfile } = require('./shuffle/profile.cjs')
process.chdir(__dirname)

const reference = 'reference/logo.gif'
const assets = [
  [reference, 302, 303],
  ['exports/Jade-Spin-V2-Preview.gif', 530, 256],
  ...['Sunset', 'Midnight'].flatMap(theme => [
    ['exports/Jade-Spin-V2-' + theme + '.gif', 512, 512],
    ['exports/Jade-Spin-V2-' + theme + '-256.gif', 256, 256],
    ['exports/Jade-Spin-V2-' + theme + '.webp', 512, 512],
    ['v1/Quest-Logo-' + theme + '.gif', 512, 512]
  ])
]

const files = [...assets.map(([file]) => file), master, gif, png]
function manifest() {
  return files.map(file =>
    createHash('sha256').update(fs.readFileSync(file)).digest('hex') + '  ' + file
  ).join('\n') + '\n'
}

async function checkAnimation(file, width, height, sourceDelay) {
  const sharp = require('sharp')
  const image = sharp(file, { animated: true })
  const meta = await image.metadata()
  const v1 = file.startsWith('v1/')
  const smooth = file.startsWith('qa/smooth/')
  const delay = v1 ? [...Array(32).fill(60), 70, 80, 300] :
    smooth ? smoothExposures.map(e => e.cs * 10) : sourceDelay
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
  if (file.includes('V2-Midnight')) {
    // At the clasp position the navy background and the closing jade
    // blades both have more blue than red. The gold star reverses that.
    const { position } = require('./poses.cjs')
    const sample = value => Math.floor(value * width / 512)
    const frames = smooth ? smoothExposures : exposures
    for (const [i, { t }] of frames.entries()) {
      const open = t < 84 || t >= recoil
      if (!open && t !== 90 && t !== 200) continue
      const [x, y] = open ? position(smooth ? t : Math.min(t, recoil)).star : [t === 90 ? 255 : 260, 258]
      const p = i * stride + 4 * (sample(y) * width + sample(x))
      if (open) assert(pixels[p] < pixels[p + 2], file + ' star in the open spiral at ' + t + ' cs')
      else assert(pixels[p] > 180, file + ' missing bright pulse at ' + t + ' cs')
    }
  }
  for (let i = 1; i < meta.pages; i++) {
    const offset = i * stride
    const repeat = pixels.subarray(offset, offset + stride).equals(pixels.subarray(offset - stride, offset))
    // The final 100, 200 and 100 ms exposures of the source hold one pose.
    const held = !v1 && !smooth && i >= sourceDelay.length - 2
    assert.equal(repeat, held, file + ' unexpected motion or hold at frame ' + i)
    // Some speed lines in the original extend outside its black circle.
    if (file === reference) continue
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
    console.log('All ' + files.length + ' asset checksums match.')
    return
  }
  const { createCanvas } = require('@napi-rs/canvas')
  const { draw } = require('./animate.cjs')
  const { delay } = await require('sharp')(reference, { animated: true }).metadata()
  assert.equal(duration, 248)
  assert.equal(duration - recoil, 40)
  assert.deepEqual(exposures.map(e => e.cs * 10), delay, 'Renderer timing differs from logo.gif')
  assert.equal(smoothExposures.reduce((sum, e) => sum + e.cs, 0), duration)
  for (const night of [false, true]) {
    const ctx = createCanvas(512, 512).getContext('2d')
    function frame(t, smooth = false) {
      ctx.clearRect(0, 0, 512, 512)
      draw(ctx, t, night, smooth)
      return Buffer.from(ctx.getImageData(0, 0, 512, 512).data)
    }
    assert(frame(0).equals(frame(duration)), 'The loop endpoints differ')
    assert(frame(recoil).equals(frame(duration - 1)), 'The last pose should hold until the cut')
    assert(!frame(recoil).equals(frame(0)), 'Missing recoil')
    assert(!frame(recoil, true).equals(frame(duration - 2, true)), 'Missing smooth release')
  }
  for (const [file, width, height] of assets) {
    await checkAnimation(file, width, height, delay)
    if (process.argv.includes('--smooth') && file.startsWith('exports/')) {
      await checkAnimation(file.replace('exports/', 'qa/smooth/'), width, height, delay)
    }
  }
  await checkProfile(fs.readFileSync(gif), fs.readFileSync(png))
  if (process.argv.includes('--record')) fs.writeFileSync('SHA256SUMS', manifest())
}

main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
