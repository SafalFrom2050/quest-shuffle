// Render only the requested edition. The approved studies stay read-only.
const path = require('node:path')
const { createCanvas } = require('@napi-rs/canvas')
const sharp = require('sharp')
const { webp, circle, halfsize } = require('../encode.cjs')
const mode = process.argv[2] || 'morph'
const editions = {
  morph: 'Morph', hybrid: 'Hybrid', refined: 'Refined',
  'hybrid-color': 'Hybrid-Color', 'refined-color': 'Refined-Color',
  'original-color': 'Color', 'original-sweep': 'Color-Sweep',
  'original-settle': 'Color-Sweep-Motion', 'original-ripple': 'Color-Ripple',
  'original-ripple-quick': 'Color-Ripple-Quick',
  'original-ripple-spin': 'Color-Ripple-Spin',
  'original-ripple-flow': 'Color-Ripple-Flow',
  'original-ripple-double': 'Color-Ripple-Double',
  'original-ripple-pulse': 'Color-Ripple-Pulse',
  'original-ripple-glide': 'Color-Ripple-Glide',
  'original-ripple-double-glide': 'Color-Ripple-Double-Glide',
  'original-ripple-double-glide-v2': 'Color-Ripple-Double-Glide-V2',
  'original-ripple-spring': 'Color-Ripple-Spring',
  'original-ripple-spring-v2': 'Color-Ripple-Spring-V2',
  'original-ripple-spring-v2-single': 'Color-Ripple-Spring-V2-Single',
  'original-ripple-spring-v2-snap': 'Color-Ripple-Spring-V2-Snap'
}
if (!Object.hasOwn(editions, mode)) throw Error('Choose ' + Object.keys(editions).join(', '))
const scene = mode === 'morph' ? require('./morph.cjs') : require('./collapse.cjs')
const { renderer, order } = scene
const delays = mode.endsWith('-color') ? scene.colorDelays : scene.delays

const dest = path.join(__dirname, 'Midnight-Quest-Shuffle-' + editions[mode])
const timing = { loop: 0, delay: order.flatMap(() => delays.map(cs => cs * 10)) }
const count = timing.delay.length
const raw = size => ({ width: size, height: size * count, pageHeight: size, channels: 4 })

async function build() {
  if (mode.startsWith('original-')) {
    const { originalColor } = require('./original-color.cjs')
    const original = originalColor(order)
    const data = mode === 'original-color' ? original :
      await require('./sweep.cjs').sweep(original, mode)
    require('node:fs').writeFileSync(dest + '.webp', data)
    console.log('Exported', dest + '.webp')
    return
  }
  const ctx = createCanvas(512, 512).getContext('2d')
  const render = renderer(mode)
  const stride = 512 * 512 * 4
  const pixels = Buffer.alloc(stride * count)

  let offset = 0
  for (const name of order) {
    for (let i = 0; i < delays.length; i++) {
      render(ctx, name, i)
      pixels.set(ctx.getImageData(0, 0, 512, 512).data, offset)
      offset += stride
    }
    console.log('Rendered', name)
  }

  circle(pixels)
  await webp(pixels, 512, 512, dest + '.webp', timing.delay)
  await sharp(halfsize(pixels), { raw: raw(256) })
    .gif({ ...timing, effort: 5, dither: .52, keepDuplicateFrames: true, interPaletteMaxError: 0, interFrameMaxError: 0 })
    .toFile(dest + '.gif')
  console.log('Exported', count, 'frames to', dest + '.webp and .gif')
}

build().catch(error => { console.error(error); process.exitCode = 1 })
