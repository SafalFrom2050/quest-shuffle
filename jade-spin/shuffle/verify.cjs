const assert = require('node:assert/strict')
const { createHash } = require('node:crypto')
const fs = require('node:fs')
const sharp = require('sharp')
const { order, delays: morphDelays } = require('./morph.cjs')
const { delays: collapseDelays, colorDelays } = require('./collapse.cjs')
const { pack, unpack } = require('./original-color.cjs')
process.chdir(__dirname)
const filename = name => 'Midnight-Quest-Shuffle-Color-' + name + '.webp'
const chunks = name => unpack(fs.readFileSync(name), name).frames

function checkStudies() {
  const lines = fs.readFileSync('studies/SHA256SUMS', 'utf8').trim().split(/\r?\n/)
  assert.equal(lines.length, 5)
  for (const line of lines) {
    const [expected, file] = line.split('  ')
    const hash = createHash('sha256').update(fs.readFileSync('studies/' + file)).digest('hex')
    assert.equal(hash, expected, 'Original changed: ' + file)
  }
  console.log('OK original Shuffle and all four studies')
}

function difference(a, b) {
  let total = 0
  for (let i = 0; i < a.length; i++) total += Math.abs(a[i] - b[i])
  return total
}

function litArea(rgba) {
  let count = 0
  for (let k = 0; k < rgba.length; k += 4) {
    if (rgba[k] + rgba[k + 1] + rgba[k + 2] > 430) count++
  }
  return count / (rgba.length / 4)
}

// Measure the illuminated portion of the disc. Both new cuts must contract
// before each flash. On release, one has a small comet and one has five blades.
function checkCollapse(frame, start, edition, midnight) {
  const at = i => frame(start + i)
  const stride = at(0).length
  const area = i => litArea(at(i))
  const label = edition + ' at frame ' + start
  assert(area(15) < .7 * area(14), label + ' lost the collapse')
  assert(area(16) > .2 && area(48) > .2, label + ' missing burst')
  assert(area(45) < .025, label + ' missing return contraction')
  const colored = edition.endsWith('-Color')
  // Green has less bright area than the original jade. Compare with its
  // own opening silhouette to distinguish unfolding blades from a comet.
  const minimum = colored ? area(0) * .35 : .05
  assert(edition.startsWith('Hybrid') ? area(21) > minimum : area(21) < .025, label + ' wrong release')
  if (colored) {
    const index = start / colorDelays.length
    const samples = edition.startsWith('Hybrid') ? [0, 14, 21, 42, 50] : [0, 14, 50]
    for (const i of samples) checkPaint(at(i), order[index], label + ' + ' + i)
    checkPaint(at(56), order[(index + 1) % order.length], label + ' next palette')
    // Look for motion of the bright edges, independent of hue changes.
    for (let i = 50; i < 56; i++) {
      const a = at(i), b = at(i + 1)
      let changed = 0
      for (let k = 0; k < stride; k += 4) {
        if ((a[k] + a[k + 1] + a[k + 2] > 326) !== (b[k] + b[k + 1] + b[k + 2] > 326)) changed++
      }
      assert(changed > stride / 4 * .03, label + ' stalled recoil at ' + i)
    }
    return
  }
  if (midnight) {
    for (let i = 0; i <= 14; i++) {
      assert(at(i).equals(midnight.subarray(i * stride, (i + 1) * stride)), label + ' changed the windup')
    }
    assert(at(50).equals(midnight.subarray(34 * stride, 35 * stride)), label + ' changed the recoil')
  }
}

const colors = {
  planet: (r, g, b) => b > r && r > g + 25,
  phoenix: (r, g, b) => r > g && g > b + 25,
  koi: (r, g, b) => b > g && g > r + 25,
  dragon: (r, g, b) => g > r + 15 && g > b + 20
}

function checkPaint(pixels, spell, label, band) {
  let bright = 0, matched = 0
  for (let k = 0; k < pixels.length; k += 4) {
    const r = pixels[k], g = pixels[k + 1], b = pixels[k + 2]
    if (r + g + b < 350) continue
    if (band) {
      const radius = Math.hypot(k / 4 % 512 - 255.5, Math.floor(k / 2048) - 255.5)
      if (radius < band[0] || radius > band[1]) continue
    }
    bright++
    if (colors[spell](r, g, b)) matched++
  }
  assert(matched > .5 * bright, label + ' missing ' + spell + ' blade colors')
}

async function checkOriginalColor() {
  const file = 'Midnight-Quest-Shuffle-Color.webp'
  const image = sharp(file, { animated: true })
  const original = sharp('studies/Midnight-Quest-Shuffle.webp', { animated: true })
  const meta = await image.metadata()
  assert.deepEqual([meta.width, meta.pageHeight, meta.pages, meta.loop], [512, 512, 204, 0])
  assert.deepEqual(meta.delay, (await original.metadata()).delay, file + ' changed timing')
  const pixels = await image.ensureAlpha().raw().toBuffer()
  const source = await original.ensureAlpha().raw().toBuffer()
  const stride = 512 * 512 * 4
  const frame = (data, i) => data.subarray(i * stride, (i + 1) * stride)
  for (const [index, spell] of order.entries()) {
    const study = await sharp('studies/' + spell + '-study.webp', { animated: true })
      .ensureAlpha().raw().toBuffer()
    for (let i = 0; i < 51; i++) {
      const page = 51 * index + i
      const logo = i < 15 || i === 50
      const expected = logo ? frame(study, i) : frame(source, page)
      assert(frame(pixels, page).equals(expected), file + ' unexpected pixels at ' + page)
      if (logo) checkPaint(expected, spell, file + ' frame ' + page)
    }
  }
  console.log('OK', file, '64 colored logo frames, 140 original frames, original timing')
  await checkSweep(pixels, meta.delay, 'Sweep')
  await checkSweep(pixels, meta.delay, 'Sweep-Motion', 'Sweep')
  const ripple = await checkSweep(pixels, meta.delay, 'Ripple', 'Sweep-Motion')
  const quick = await checkSweep(pixels, meta.delay, 'Ripple-Quick', 'Ripple')
  for (const [i, peak] of quick.entries()) {
    assert(peak.radius > ripple[i].radius + 20, 'Wave did not advance faster')
    assert(peak.contrast > ripple[i].contrast, 'Wave did not get brighter')
  }
}

// Sample the gap below the blades as the wave reaches the outer tips. Measure
// the highlight against its surroundings as the field darkens near the rim.
function wavePeak(frame) {
  const light = r => {
    let sum = 0
    for (let x = 245; x <= 266; x++) {
      const k = ((256 + r) * 512 + x) * 4
      sum += frame[k] + 2 * frame[k + 1] + frame[k + 2]
    }
    return sum / (22 * 4)
  }
  let radius = 198
  for (let r = 199; r <= 242; r++) if (light(r) > light(radius)) radius = r
  return { radius, contrast: light(radius) - (light(radius - 13) + light(radius + 13)) / 2 }
}

async function checkSweep(source, delays, edition, previous) {
  const file = filename(edition)
  const peaks = []
  if (previous) {
    const before = chunks(filename(previous))
    const after = chunks(file)
    assert.equal(before.length, after.length)
    for (let i = 0; i < before.length; i++) {
      const step = i % 57
      const intermediate = step >= 51 && step <= 55
      assert.equal(!before[i].equals(after[i]), intermediate, 'Unexpected change set at ' + i)
    }
  }
  const image = sharp(file, { animated: true })
  const meta = await image.metadata()
  assert.deepEqual([meta.width, meta.pageHeight, meta.pages, meta.loop], [512, 512, 228, 0])
  const data = await image.ensureAlpha().raw().toBuffer()
  const stride = 512 * 512 * 4
  const frame = i => data.subarray(i * stride, (i + 1) * stride)
  for (let i = 0; i < 4; i++) {
    const old = i * 51, start = i * 57
    const hold = start + 50, next = ((i + 1) % 4) * 51 + 50
    assert.deepEqual(meta.delay.slice(start, hold), delays.slice(old, old + 50))
    assert.deepEqual(meta.delay.slice(hold, hold + 7), [50, 60, 60, 60, 60, 60, 50])
    // Every original drawing, including the first instant of the hold, is identical.
    assert(data.subarray(start * stride, (hold + 1) * stride)
      .equals(source.subarray(old * stride, (old + 51) * stride)), 'Changed artwork before ' + hold)
    assert(frame(hold + 6).equals(source.subarray(next * stride, (next + 1) * stride)),
      'Sweep did not reach the next palette')
    if (edition.startsWith('Ripple')) {
      // The center changes first. The same outer band should keep its old
      // paint until the wave reaches it, including on the last-to-first join.
      const incoming = order[(i + 1) % order.length]
      checkPaint(frame(hold + 2), incoming, 'Ripple center', [0, 54])
      checkPaint(frame(hold + 2), order[i], 'Ahead of ripple', [130, 180])
      checkPaint(frame(hold + 5), incoming, 'Behind ripple', [130, 180])
      peaks.push(wavePeak(frame(hold + 5)))
    }
    const first = frame(hold)
    for (let j = 1; j <= 6; j++) {
      const current = frame(hold + j)
      assert(!current.equals(frame(hold + j - 1)), 'Stalled color sweep')
      for (let k = 3; k < stride; k += 4) {
        if (current[k] !== first[k]) throw Error('Changing transparency during sweep at ' + (hold + j))
      }
    }
  }
  console.log('OK', file, '204 original drawings, four 400 ms color sweeps')
  return peaks
}

// Track the opening between the blades. Its center of mass describes their
// rotation until the last drawing, when the opening closes into a knot.
function bladeOpening(frame) {
  let area = 0, dx = 0, dy = 0
  for (let y = 176; y < 336; y++) for (let x = 176; x < 336; x++) {
    if ((x - 255.5) ** 2 + (y - 255.5) ** 2 > 80 ** 2) continue
    const k = 4 * (512 * y + x)
    if (frame[k] + frame[k + 1] + frame[k + 2] > 360) continue
    dx += x - 255.5
    dy += y - 255.5
    area++
  }
  return { area, angle: Math.atan2(dy, dx) * 180 / Math.PI }
}

function checkFlow(before, after, pixels, index, start, count) {
  const hold = start + count + 35
  const stride = 512 * 512 * 4
  const frame = i => pixels.subarray((hold + i) * stride, (hold + i + 1) * stride)
  // Only the open spin and the first six return poses can differ. Preserve
  // the original four curling drawings, both bursts and the spell itself.
  for (let i = start; i <= hold + 6; i++) {
    const flex = i > start && i < start + count - 4
    const wave = i >= hold && i < hold + 6
    assert.equal(!before[i].equals(after[i]), flex || wave, 'Unexpected change at ' + i)
    assert.equal(after[i].readUIntLE(20, 3), before[i].readUIntLE(20, 3), 'Changed delay at ' + i)
  }
  const incoming = order[(index + 1) % order.length]
  checkPaint(frame(0), incoming, 'First pose after the return flash', [0, 54])
  checkPaint(frame(0), order[index], 'Ahead of the wave', [130, 180])
  checkPaint(frame(1), incoming, 'Halfway to the rim', [75, 115])
  checkPaint(frame(2), incoming, 'Reaching the tips', [130, 180])
  const last = frame(6)
  for (let i = 0; i < 6; i++) {
    const current = frame(i)
    assert(!current.equals(frame(i + 1)), 'Stalled blade recoil')
    for (let k = 3; k < stride; k += 4) {
      if (current[k] !== last[k]) throw Error('Unsteady ripple edge at ' + (hold + i))
    }
  }
}

async function checkSpin(edition) {
  const file = filename(edition)
  const flow = edition === 'Ripple-Flow'
  const before = chunks(filename(flow ? 'Ripple-Spin' : 'Ripple-Quick')), after = chunks(file)
  const image = sharp(file, { animated: true })
  const meta = await image.metadata()
  assert.deepEqual([meta.width, meta.pageHeight, meta.pages, meta.loop], [512, 512, 228, 0])
  assert.equal(meta.delay.reduce((a, b) => a + b), 13760)
  const pixels = await image.ensureAlpha().raw().toBuffer()
  const stride = 512 * 512 * 4
  let start = 0
  for (const [index, spell] of order.entries()) {
    const turns = index === 0 ? 2 : 1
    const count = turns * 12
    assert(after[start].equals(before[flow ? start : 57 * index]), spell + ' changed the opening pose')
    assert.deepEqual(meta.delay.slice(start, start + count), Array(count).fill(60))
    let first, previous, travel = 0
    for (let i = 0; i < count; i++) {
      const offset = (start + i) * stride
      const frame = pixels.subarray(offset, offset + stride)
      const current = bladeOpening(frame)
      if (i === 0) first = current
      for (let k = 3; k < stride; k += 4) {
        if (frame[k] !== pixels[k]) throw Error(spell + ' changing rim at ' + i)
      }
      if (i < count - 3) assert(current.area > .9 * first.area, spell + ' collapsed early')
      if (i === count - 1) {
        assert(current.area < .85 * first.area, spell + ' missed the collapse')
        break
      }
      if (previous) {
        const step = (current.angle - previous.angle + 360) % 360
        assert(step > 0 && step < 80, spell + ' reversed at ' + i)
        travel += step
      }
      if (i === 12) assert(Math.abs(travel - 360) < 5, 'First turn was incomplete')
      previous = current
    }
    assert(Math.abs(travel - turns * 360) < 65, spell + ' wrong number of turns')
    if (flow) {
      checkFlow(before, after, pixels, index, start, count)
    } else {
      for (let i = 15; i < 57; i++) {
        assert(after[start + count + i - 15].equals(before[57 * index + i]), spell + ' changed after the spin at ' + i)
      }
    }
    start += count + 42
  }
  assert.equal(start, meta.pages)
  console.log('OK', file, 'two opening turns, then one per spell, unchanged flashes and spells',
    flow ? 'with the ripple on the first return pose' : 'with the original quick ripple')
}

async function checkDouble() {
  const file = filename('Ripple-Double')
  const quick = chunks(filename('Ripple-Quick'))
  const flow = chunks(filename('Ripple-Flow'))
  const actual = chunks(file)
  const meta = await sharp(file, { animated: true }).metadata()
  assert.deepEqual([meta.width, meta.pageHeight, meta.pages, meta.loop], [512, 512, 228, 0])
  let flowStart = 0
  for (const [index, spell] of order.entries()) {
    const start = 57 * index
    const flowFlash = flowStart + (index === 0 ? 24 : 12)
    // Compare all encoded drawings, including their delays. The return
    // flash belongs to both sequences and anchors the first ripple frame.
    for (let i = 0; i < 57; i++) {
      const frame = actual[start + i]
      if (i < 50) assert(frame.equals(quick[start + i]), spell + ' changed the original motion at ' + i)
      if (i >= 15) assert(frame.equals(flow[flowFlash + i - 15]), spell + ' changed the spell or ripple at ' + i)
    }
    assert.equal(meta.delay.slice(start, start + 57).reduce((a, b) => a + b), 3440)
    flowStart = flowFlash + 42
  }
  console.log('OK', file, 'four original two-beat windups and four identical Ripple Flow returns')
}

async function checkPulse() {
  const file = filename('Ripple-Pulse')
  const source = sharp(filename('Ripple-Double'), { animated: true })
  const pulse = sharp(file, { animated: true })
  const old = await source.metadata(), meta = await pulse.metadata()
  assert.deepEqual([meta.width, meta.pageHeight, meta.pages, meta.loop], [512, 512, 210, 0])
  assert.equal(meta.delay.reduce((a, b) => a + b), 12680)
  // Compare decoded pixels so the three new lossless starting poses and
  // every partial WebP drawing that depends on them are covered.
  const before = await source.ensureAlpha().raw().toBuffer()
  const after = await pulse.ensureAlpha().raw().toBuffer()
  const stride = 512 * 512 * 4
  const frame = (data, i) => data.subarray(i * stride, (i + 1) * stride)
  let page = 0
  for (const [index, spell] of order.entries()) {
    for (let i = index ? 6 : 0; i < 57; i++, page++) {
      const original = index * 57 + i
      const a = frame(before, original), b = frame(after, page)
      assert.equal(meta.delay[page], old.delay[original], 'Changed timing at ' + page)
      if (i < 50 || i > 52) {
        assert(a.equals(b), spell + ' changed outside the ripple at ' + page)
        continue
      }
      for (let k = 3; k < stride; k += 4) {
        if (a[k] !== b[k]) throw Error('Changed transparency at ' + page)
      }
      const next = order[(index + 1) % order.length]
      checkPaint(b, next, spell + ' ripple', [[0, 54], [75, 115], [130, 180]][i - 50])
      if (i === 50) checkPaint(b, spell, 'Ahead of the ripple', [130, 180])
      if (i === 52) {
        const previous = wavePeak(a), peak = wavePeak(b)
        assert(Math.abs(peak.radius - previous.radius) <= 4, spell + ' ripple moved')
        assert(peak.contrast > 2 * previous.contrast, spell + ' ripple lost its bright edge')
      }
    }
  }
  assert.equal(page, meta.pages)
  console.log('OK', file, 'two opening beats, three single windups, 198 matching frames and four stronger ripples')
  await checkGlide(after, meta.delay)
}

async function checkGlide(pulse, delays) {
  const file = filename('Ripple-Glide')
  const image = sharp(file, { animated: true })
  const meta = await image.metadata()
  assert.deepEqual([meta.width, meta.pageHeight, meta.pages, meta.loop], [512, 512, 210, 0])
  assert.deepEqual(meta.delay, delays, 'Changed Ripple Pulse timing')
  const glide = await image.ensureAlpha().raw().toBuffer()
  const before = chunks(filename('Ripple-Pulse')), after = chunks(file)
  const stride = 512 * 512 * 4
  const frame = (data, i) => data.subarray((i % meta.pages) * stride, (i % meta.pages + 1) * stride)
  const motion = (data, i) => difference(frame(data, i), frame(data, i + 1))
  let start = 0
  for (const [index, spell] of order.entries()) {
    const end = start + (index === 0 ? 57 : 51)
    for (let i = start; i < end; i++) {
      assert.equal(!before[i].equals(after[i]), i >= end - 4, 'Unexpected change at ' + i)
      if (i < end - 4) continue
      const a = frame(pulse, i), b = frame(glide, i)
      for (let k = 3; k < stride; k += 4) {
        if (a[k] !== b[k]) throw Error('Changed transparency at ' + i)
      }
    }
    // Spread the old jump over the four drawings, including the loop seam.
    for (let i = end - 4; i < end - 1; i++) {
      assert(motion(glide, i) > 1.4 * motion(pulse, i), spell + ' stalled after ripple')
    }
    assert(motion(glide, end - 1) < .7 * motion(pulse, end - 1), spell + ' abrupt spin entry')
    start = end
  }
  console.log('OK', file, 'four moving transitions, 194 unchanged exposures and identical delays')
}

async function checkDoubleGlide() {
  const file = filename('Ripple-Double-Glide')
  const double = chunks(filename('Ripple-Double'))
  const glide = chunks(filename('Ripple-Glide'))
  const actual = chunks(file)
  const meta = await sharp(file, { animated: true }).metadata()
  assert.deepEqual([meta.width, meta.pageHeight, meta.pages, meta.loop], [512, 512, 228, 0])
  let glideEnd = 0
  for (const [index, spell] of order.entries()) {
    const start = index * 57
    glideEnd += index === 0 ? 57 : 51
    // Keep the full two-beat sequence through the flash, then all three
    // lit ripple frames and all four moving return poses from Glide.
    for (let i = 0; i < 57; i++) {
      const expected = i < 50 ? double[start + i] : glide[glideEnd - 57 + i]
      assert(actual[start + i].equals(expected), spell + ' unexpected drawing or delay at ' + i)
    }
    assert.equal(meta.delay.slice(start, start + 57).reduce((a, b) => a + b), 3440)
  }
  console.log('OK', file, 'four double windups and four unchanged Glide transitions')
  await checkDoubleGlideV2(actual, meta.delay)
}

async function checkDoubleGlideV2(previous, delays) {
  const file = filename('Ripple-Double-Glide-V2')
  const frames = chunks(file)
  const image = sharp(file, { animated: true })
  const meta = await image.metadata()
  assert.deepEqual([meta.width, meta.pageHeight, meta.pages, meta.loop], [512, 512, 228, 0])
  assert.deepEqual(meta.delay, delays, 'Changed Double Glide timing')
  for (let i = 0; i < frames.length; i++) {
    const changed = i < 3 * 57 && i % 57 >= 53
    assert.equal(!frames[i].equals(previous[i]), changed, 'Unexpected change at ' + i)
  }
  // Compare silhouettes across palettes. Each return drawing should look
  // closest to the corresponding pose in the unchanged dragon-to-planet turn.
  const rgba = await image.ensureAlpha().raw().toBuffer()
  function silhouette(i) {
    const mask = Buffer.alloc(512 * 512)
    const start = i * mask.length * 4
    for (let j = 0, k = start; j < mask.length; j++, k += 4) {
      if (rgba[k + 3] > 100 && Math.max(rgba[k], rgba[k + 1], rgba[k + 2]) > 150) mask[j] = 1
    }
    return mask
  }
  const reference = [53, 54, 55, 56].map(i => silhouette(3 * 57 + i))
  for (let phase = 0; phase < 3; phase++) {
    for (let k = 0; k < 4; k++) {
      const pose = silhouette(phase * 57 + 53 + k)
      const scores = reference.map(target => difference(pose, target))
      assert.equal(scores.indexOf(Math.min(...scores)), k, order[phase] + ' mismatched glide pose')
    }
  }
  console.log('OK', file, 'four matching transitions and 216 unchanged frames')
}

async function checkSpring() {
  const file = filename('Ripple-Spring')
  const before = chunks(filename('Ripple-Double-Glide-V2')), after = chunks(file)
  const image = sharp(file, { animated: true })
  const meta = await image.metadata()
  assert.deepEqual([meta.width, meta.pageHeight, meta.pages, meta.loop], [512, 512, 268, 0])
  const pixels = await image.ensureAlpha().raw().toBuffer()
  const stride = 512 * 512 * 4
  const frame = i => pixels.subarray(i * stride, (i + 1) * stride)
  const added = new Set([15, 16, 17, 18, 19, 20, 24, 25, 27, 29])
  let source = 0
  for (const [index, spell] of order.entries()) {
    const start = index * 67
    assert.equal(meta.delay.slice(start, start + 67).reduce((a, b) => a + b), 4040)
    for (let i = 0; i < 67; i++) {
      const page = start + i
      if (!added.has(i)) {
        assert(after[page].equals(before[source++]), spell + ' changed drawing or timing at ' + i)
        continue
      }
      assert.equal(meta.delay[page], 60)
      const current = frame(page)
      assert(!current.equals(frame(page - 1)) && !current.equals(frame(page + 1)), spell + ' held at ' + i)
      for (let k = 3; k < stride; k += 4) {
        if (current[k] !== pixels[k]) throw Error(spell + ' changing rim at ' + i)
      }
    }
    // The spiral keeps getting smaller until the star appears, then
    // rebounds on both drawings leading into the original flash.
    const area = i => litArea(frame(start + i))
    for (let i = 15; i <= 18; i++) assert(area(i) < area(i - 1), spell + ' lost the retreat at ' + i)
    assert(area(18) < .1 * area(14), spell + ' shallow collapse')
    assert(area(19) > 2 * area(18) && area(20) > 2 * area(19), spell + ' missing rebound')
  }
  assert.equal(source, before.length)
  console.log('OK', file, 'four spring returns, 40 new drawings and 228 unchanged exposures')
  await checkSpringV2(pixels, meta.delay)
}

// The comet curl is asymmetric. Track its illuminated center to measure
// how far it actually rotates on each successive 60 ms drawing.
function curlAngle(pixels) {
  let x = 0, y = 0
  for (let k = 0; k < pixels.length; k += 4) {
    if (pixels[k + 3] < 200 || pixels[k] + pixels[k + 1] + pixels[k + 2] <= 430) continue
    x += k / 4 % 512 - 255.5
    y += Math.floor(k / 2048) - 255.5
  }
  return Math.atan2(y, x) * 180 / Math.PI
}

async function checkSpringV2(spring, delays) {
  const file = filename('Ripple-Spring-V2')
  const image = sharp(file, { animated: true })
  const meta = await image.metadata()
  assert.deepEqual([meta.width, meta.pageHeight, meta.pages, meta.loop], [512, 512, 268, 0])
  assert.deepEqual(meta.delay, delays, 'Changed Spring timing')
  const pixels = await image.ensureAlpha().raw().toBuffer()
  const stride = 512 * 512 * 4
  for (const [index, spell] of order.entries()) {
    const frame = (i, data = pixels) => {
      const offset = (index * 67 + i) * stride
      return data.subarray(offset, offset + stride)
    }
    for (let i = 0; i < 67; i++) {
      // The comet now runs at its original cadence after the longer dive.
      const source = i >= 27 && i <= 29 ? [23, 26, 28][i - 27] : i
      const edited = (i >= 15 && i <= 20) || (i >= 23 && i <= 26) ||
        (i >= 44 && i <= 57) || (i >= 60 && i <= 62)
      const current = frame(i)
      assert.equal(!current.equals(frame(source, spring)), edited, spell + ' unexpected change at ' + i)
      if (!edited) continue
      assert(!current.equals(frame(i - 1)), spell + ' stalled at ' + i)
      for (let k = 3; k < stride; k += 4) {
        if (current[k] !== pixels[k]) throw Error(spell + ' changing rim at ' + i)
      }
    }
    const area = i => litArea(frame(i))
    for (const [start, end] of [[14, 18], [23, 27], [44, 52]]) {
      for (let i = start + 1; i <= end; i++) {
        assert(area(i) < area(i - 1), spell + ' interrupted retreat at ' + i)
      }
    }
    assert(area(20) > 6 * area(18) && area(56) > 5 * area(52), spell + ' lost the bounce')
    let angle = curlAngle(frame(23)), step = 0
    for (let i = 24; i <= 27; i++) {
      const next = curlAngle(frame(i))
      const delta = (next - angle + 360) % 360
      assert(delta > step && delta < 100, spell + ' stopped accelerating at ' + i)
      angle = next
      step = delta
    }
    assert(step > 70, spell + ' slow comet')
    checkPaint(frame(60), order[(index + 1) % order.length], spell + ' ripple center', [0, 54])
    checkPaint(frame(60), spell, spell + ' ahead of the ripple', [130, 180])
  }
  console.log('OK', file, 'unchanged timing, accelerating curls, four spring landings and 160 matching drawings')
}

async function checkSingleWindup() {
  const file = filename('Ripple-Spring-V2-Single')
  const old = filename('Ripple-Spring-V2')
  const before = chunks(old)
  const { header, frames } = unpack(fs.readFileSync(file), file)
  const meta = await sharp(file, { animated: true }).metadata()
  assert.deepEqual([meta.width, meta.pageHeight, meta.pages, meta.loop], [512, 512, 268, 0])
  assert.deepEqual(meta.delay, (await sharp(old, { animated: true }).metadata()).delay)
  const stride = 512 * 512 * 4
  for (const [index, spell] of order.entries()) {
    const start = index * 67
    // The new frame 6 is lossless and the old one depends on the first
    // curl. Compare the decoded join, then all remaining compressed frames.
    const opening = sequence => sharp(pack([header, ...sequence.slice(start, start + 7)]),
      { animated: true }).ensureAlpha().raw().toBuffer()
    const previous = await opening(before), pixels = await opening(frames)
    const at = (i, data = pixels) => data.subarray(i * stride, (i + 1) * stride)
    for (const i of [0, 6]) assert(at(i).equals(at(i, previous)), spell + ' changed join at ' + i)
    for (let i = 7; i < 67; i++) {
      assert(frames[start + i].equals(before[start + i]), spell + ' changed after the settle at ' + i)
    }
    const motion = i => difference(at(i), at(i + 1))
    for (let i = 1; i <= 5; i++) {
      assert(!at(i).equals(at(i, previous)) && motion(i) > 0, spell + ' missing settle at ' + i)
      assert(litArea(at(i)) >= .95 * litArea(at(0)), spell + ' curled early at ' + i)
      const current = at(i)
      for (let k = 3; k < stride; k += 4) {
        if (current[k] !== pixels[k]) throw Error(spell + ' changing rim at ' + i)
      }
    }
    assert(Math.max(motion(2), motion(3)) < .5 * Math.min(motion(0), motion(5)),
      spell + ' missing 120 ms easing')
  }
  console.log('OK', file, 'four single windups, 248 matching drawings and unchanged Spring V2 delays')
}

// Follow the lower fork in the left part of the disc, clear of the
// circular hook, the exclamation mark and the small orbiting dot.
function forkHeight(frame) {
  for (let y = 465; y > 286; y--) for (let x = 46; x < 146; x++) {
    const k = 4 * (y * 512 + x)
    if (frame[k + 3] > 160 && frame[k] + frame[k + 1] + frame[k + 2] > 430) return y
  }
  throw Error('Missing lower fork')
}

async function checkSnap() {
  const file = filename('Ripple-Spring-V2-Snap')
  const old = filename('Ripple-Spring-V2-Single')
  const before = chunks(old)
  const { header, frames } = unpack(fs.readFileSync(file), file)
  const meta = await sharp(file, { animated: true }).metadata()
  assert.deepEqual([meta.width, meta.pageHeight, meta.pages, meta.loop], [512, 512, 268, 0])
  assert.deepEqual(meta.delay, (await sharp(old, { animated: true }).metadata()).delay)
  for (let i = 0; i < frames.length; i++) {
    const step = i % 67
    const changed = step >= 62 || (step >= 1 && step <= 3)
    assert.equal(!frames[i].equals(before[i]), changed, 'Unexpected change at ' + i)
  }
  const stride = 512 * 512 * 4
  for (const [index, spell] of order.entries()) {
    // Decode just the join, starting at the return ripple and wrapping
    // from the last spell to the first in exactly the same way.
    const end = (index + 1) * 67, next = end % frames.length
    const join = pack([header, ...frames.slice(end - 7, end), ...frames.slice(next, next + 7)])
    const pixels = await sharp(join, { animated: true }).ensureAlpha().raw().toBuffer()
    const at = i => pixels.subarray(i * stride, (i + 1) * stride)
    const motion = i => difference(at(i), at(i + 1))
    for (let i = 2; i <= 12; i++) {
      const current = at(i)
      assert(!current.equals(at(i - 1)), spell + ' return stalled at ' + i)
      for (let k = 3; k < stride; k += 4) {
        if (current[k] !== pixels[k]) throw Error(spell + ' changing rim at ' + i)
      }
    }
    // The fork passes the open pose before the seam, then springs back.
    const resting = forkHeight(at(7))
    assert(forkHeight(at(4)) > resting + 25 && forkHeight(at(6)) < resting - 8, spell + ' late release')
    assert(forkHeight(at(8)) > resting + 4, spell + ' missing rebound')
    assert(motion(9) > 2 * motion(10) && motion(10) < motion(11), spell + ' missing short pause')
  }
  console.log('OK', file, 'four early releases, one beat of easing and 236 unchanged drawings')
}

async function checkTheme() {
  const { prepare, renderTheme } = require('./theme.cjs')
  const draw = c => {
    c.fillStyle = '#ff0099'
    c.fillRect(-40, -40, 80, 80)
  }
  assert.throws(() => prepare({ base: 'planet', draw, jade: 'ffffff' }, 0), /11 six-digit/)
  // A one-cast loop must use its own artwork again on the way out and
  // return to its own field color when the ripple reaches the rim.
  const data = await renderTheme([{ base: 'planet', draw, field: '004233 '.repeat(5) }])
  const image = sharp(data, { animated: true })
  const snap = await sharp(filename('Ripple-Spring-V2-Snap'), { animated: true }).metadata()
  assert.deepEqual((await image.metadata()).delay, snap.delay.slice(0, 67))
  const pixels = await image.ensureAlpha().raw().toBuffer()
  function sample(i, x, y, rgb) {
    const k = ((i * 512 + y) * 512 + x) * 4
    assert(difference(pixels.subarray(k, k + 3), rgb) < 20, 'Wrong theme at frame ' + i)
  }
  for (const i of [39, 44]) sample(i, 256, 256, [255, 0, 153])
  for (const i of [0, 64]) sample(i, 200, 42, [0, 66, 51])
  console.log('OK theme preview, custom artwork, return palette and Snap timing')
}

async function checkAnimation(edition, ext, width, midnight) {
  const file = 'Midnight-Quest-Shuffle-' + edition + '.' + ext
  const colored = edition.endsWith('-Color')
  const delays = colored ? colorDelays : edition === 'Morph' ? morphDelays : collapseDelays
  const image = sharp(file, { animated: true })
  const meta = await image.metadata()
  assert.deepEqual([meta.width, meta.pageHeight, meta.pages, meta.loop], [width, width, colored ? 228 : 220, 0], file)
  if (colored) assert(Math.max(...meta.delay) <= 70, file + ' extended hold')
  assert.deepEqual(meta.delay, order.flatMap(() => delays.map(cs => cs * 10)), file + ' timing')
  assert.equal(meta.delay.reduce((a, b) => a + b), 13760)
  const data = await image.ensureAlpha().raw().toBuffer()
  const stride = width * width * 4
  const frame = i => data.subarray(i * stride, (i + 1) * stride)
  assert.equal(data.length, stride * meta.pages)
  assert.equal(data[3], 0, 'Opaque corner')
  assert.equal(data[4 * (width * width / 2 + width / 2) + 3], 255, 'Empty center')
  for (let i = 0; i < meta.pages; i++) {
    const current = frame(i)
    const next = frame((i + 1) % meta.pages)
    assert(!current.equals(next), 'Duplicate exposure at ' + i)
    for (let k = 3; k < stride; k += 4) {
      if (current[k] !== data[k]) throw Error(file + ' changing rim at ' + i)
    }
    // Each return, including the last one, should settle more gently
    // into the opening drawing than the first beat of the actual spin.
    if ((i + 1) % delays.length === 0) {
      if (edition !== 'Morph') checkCollapse(frame, i + 1 - delays.length, edition, midnight)
      assert(difference(current, next) < difference(next, frame((i + 2) % meta.pages)),
        file + ' hard cut at ' + i)
    }
  }
  console.log('OK', file, meta.pages, 'frames, fixed rim, four smooth joins')
}

async function main() {
  checkStudies()
  assert.deepEqual(order, ['planet', 'phoenix', 'koi', 'dragon'])
  await checkOriginalColor()
  await checkSpin('Ripple-Spin')
  await checkSpin('Ripple-Flow')
  await checkDouble()
  await checkPulse()
  await checkDoubleGlide()
  await checkSpring()
  await checkSingleWindup()
  await checkSnap()
  await checkTheme()
  const midnight = await sharp('../exports/Jade-Spin-V2-Midnight.webp', { animated: true })
    .ensureAlpha().raw().toBuffer()
  for (const edition of ['Morph', 'Refined', 'Hybrid', 'Refined-Color', 'Hybrid-Color']) {
    await checkAnimation(edition, 'webp', 512, midnight)
    await checkAnimation(edition, 'gif', 256)
  }
}

main().catch(error => { console.error(error); process.exitCode = 1 })
