// Render the 400 ms color change and optional forward spin.
// Copy the exposures from both bursts intact.
const assert = require('node:assert/strict')
const { createCanvas } = require('@napi-rs/canvas')
const sharp = require('sharp')
const { webpFrames } = require('../encode.cjs')
const { pack, unpack } = require('./original-color.cjs')
const { palettes, handoff, ripples } = require('./palette.cjs')
const { drawSpin, lap } = require('./spin.cjs')
const { drawRecoil, drawSnap } = require('./recoil.cjs')
const { extendCollapse } = require('./spring.cjs')
const { spinThrough, landCrest, settleOpen } = require('./spring-v2.cjs')
const { brush } = require('./studio.cjs')
const { crest } = require('./collapse.cjs')
const { recoil } = require('../timing.cjs')

function heldCrest(c, theme, i, settle = false) {
  c.save()
  c.lineCap = c.lineJoin = 'round'
  if (settle) {
    // Give the turn and the recoil different peaks so the tip keeps moving
    // as it changes direction. Both paint layers use the same transform.
    const phase = Math.PI * i / 6
    const angle = 3.6 * Math.PI / 180 * Math.sin(phase)
    const scale = 1 + .012 * Math.sin(2 * phase)
    c.translate(256, 256)
    c.rotate(angle)
    c.scale(scale, scale)
    c.translate(-256, -256)
  }
  crest(brush(c, theme), recoil)
  c.restore()
}

function endpoint(frame) {
  const copy = Buffer.from(frame)
  assert.equal(copy.readUIntLE(20, 3), 400, 'Expected the original 400 ms hold')
  copy.writeUIntLE(50, 20, 3)
  return copy
}

// WebP can store just the pixels that changed since the previous frame.
// Decode the last drawing in context before changing its predecessor.
async function independentFrame(header, sequence) {
  const source = pack([header, ...sequence])
  const pose = await sharp(source, { page: sequence.length - 1 }).ensureAlpha().raw().toBuffer()
  const delay = sequence.at(-1).readUIntLE(20, 3)
  const [key] = await webpFrames(pose, 512, 512, [delay], { lossless: true, exact: true })
  return key
}

// Skip the first curl and release. Frame 6 returns to the open pose.
async function singleWindup(header, frames, start) {
  const first = start + 6
  const key = await independentFrame(header, frames.slice(start, first + 1))
  return [key, ...frames.slice(first + 1, start + 15)]
}

async function sweep(original, mode = 'original-sweep', sequence = palettes) {
  const { header, frames } = unpack(original, 'Original Shuffle in color')
  const output = [header]
  const settle = mode !== 'original-sweep'
  const flow = mode === 'original-ripple-flow'
  const spin = flow || mode === 'original-ripple-spin'
  const spring = mode === 'original-ripple-spring'
  const snap = mode === 'original-ripple-spring-v2-snap'
  const singleSpring = snap || mode === 'original-ripple-spring-v2-single'
  const springV2 = singleSpring || mode === 'original-ripple-spring-v2'
  const uniformGlide = spring || springV2 || mode === 'original-ripple-double-glide-v2'
  const glide = uniformGlide || mode === 'original-ripple-glide' || mode === 'original-ripple-double-glide'
  const singleBetween = mode === 'original-ripple-pulse' || mode === 'original-ripple-glide'
  const ripple = ripples[glide ? 'original-ripple-pulse' : mode]
  const fromBlast = ripple?.fromBlast
  const change = handoff((c, theme, i) => {
    if (snap && i >= 2) drawSnap(brush(c, theme), i - 2)
    else if (glide && i >= 3) drawRecoil(brush(c, theme), i - 3, uniformGlide || theme === palettes[0])
    else if (springV2) landCrest(brush(c, theme), i)
    else heldCrest(c, theme, i, settle)
  }, ripple, sequence)
  const layer = createCanvas(512, 512)
  const paint = layer.getContext('2d')
  const c = createCanvas(512, 512).getContext('2d')
  const stride = 512 * 512 * 4
  const raw = { width: 512, height: 5 * 512, pageHeight: 512, channels: 4 }
  const delay = fromBlast ? [50, 60, 60, 60, 60, 60] : [60, 60, 60, 60, 60]
  if (glide) delay.push(50) // Animate the final exposure instead of copying the still pose.

  function drawings(count, draw) {
    const pixels = Buffer.alloc(count * stride)
    for (let i = 1; i <= count; i++) {
      draw(i)
      // Clip once after all lighting, including the outermost orbit glows.
      c.clearRect(0, 0, 512, 512)
      c.save()
      c.beginPath()
      c.arc(256, 256, 255.92, 0, 2 * Math.PI)
      c.clip()
      c.drawImage(layer, 0, 0)
      c.restore()
      pixels.set(c.getImageData(0, 0, 512, 512).data, (i - 1) * stride)
    }
    return pixels
  }

  for (const [index, theme] of sequence.entries()) {
    const start = index * 51
    const next = (start + 51) % frames.length
    if (spin) {
      // Keep the study's opening pose. Its first flash at frame 15 is a
      // full replacement, independent of the length of the new windup.
      const n = index === 0 ? 2 * lap : lap
      const pen = brush(paint, theme)
      const windup = drawings(n - 1, i => drawSpin(pen, i, n, flow))
      output.push(frames[start], ...await webpFrames(windup, 512, 512, Array(n - 1).fill(60), { quality: 94 }))
    } else if (singleSpring) {
      const pen = brush(paint, theme)
      const open = drawings(5, i => settleOpen(pen, i, snap))
      const lead = await webpFrames(open, 512, 512, Array(5).fill(60), { quality: 94 })
      output.push(frames[start], ...lead, ...await singleWindup(header, frames, start))
    } else if (singleBetween && index > 0) {
      output.push(...await singleWindup(header, frames, start))
    } else {
      output.push(...frames.slice(start, start + 15))
    }
    const spell = frames.slice(start + 15, start + 50)
    if (spring) await extendCollapse(spell, brush(paint, theme), drawings)
    if (springV2) {
      // The first return flash borrows its outer two columns from the ring.
      spell[spell.length - 2] = await independentFrame(header, spell.slice(0, -1))
      await spinThrough(spell, paint, theme, drawings)
    }
    output.push(...spell)
    if (!fromBlast) output.push(endpoint(frames[start + 50]))
    // The return flash at frame 49 launches the wave. Use its actual WebP
    // duration so the color is already moving when the crest reappears.
    let elapsed = fromBlast ? frames[start + 49].readUIntLE(20, 3) : 60
    const pixels = drawings(delay.length, i => {
      change(paint, theme, fromBlast ? i - 1 : i, elapsed)
      elapsed += delay[i - 1]
    })
    if (ripple) {
      // With a stationary outer field, optimized WebP deltas can blend
      // the translucent rim twice. Replace each ripple frame in full.
      output.push(...await webpFrames(pixels, 512, 512, delay, { quality: 94 }))
    } else {
      const segment = await sharp(pixels, { raw }).webp({
        delay, loop: 0, quality: 94, alphaQuality: 100, smartSubsample: true
      }).toBuffer()
      const middle = unpack(segment, theme.slug).frames
      assert.equal(middle.length, 5)
      output.push(...middle)
    }
    if (!glide) output.push(endpoint(frames[next + 50]))
  }
  return pack(output)
}

module.exports = { sweep }
