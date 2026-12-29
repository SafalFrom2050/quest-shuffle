// Spring V2. Keep Spring's 60 ms spacing and give the shrinking shapes
// more rotation to cover between drawings. Angles in the tables are degrees.
const { webpFrames } = require('../encode.cjs')
const { contour, shading } = require('../midnight.cjs')
const { vanes } = require('../jade.cjs')
const { position } = require('../poses.cjs')
const { backing, glow, gem, orbits, polish } = require('../magic.cjs')
const { flash, rays, rings } = require('../burst.cjs')
const { comet } = require('../comet.cjs')
const { brush, flares } = require('./studio.cjs')
const { crest } = require('./collapse.cjs')
const { drawTurn, transform } = require('./spring.cjs')
const spells = require('./spells.cjs')
const rad = Math.PI / 180

// The single-windup edition stays open between the identical silhouettes
// at 0 and 36 cs. Ease through the middle two intervals in 120 ms while
// the highlights and orbit marks keep moving. The actual spin is untouched.
// Blade angle, scale, stretch, orbit angle, orbit scale.
const settle = [
  [1.90, 1.021, 1.008, -4.8, 1.010],
  [2.95, 1.034, 1.003, -8.4, 1.018],
  [3.30, 1.038,  .998, -9.6, 1.017],
  [3.15, 1.033,  .993, -8.2, 1.009],
  [2.20, 1.020,  .992, -5.0, 1.001]
]

// Carry the overshoot across the loop seam, catch the blades slightly
// inside their resting size, then ease for one beat between poses 3 and 4.
const rebound = [
  [-3.50,  .965, 1.016, -6.5, 1.005],
  [-1.20,  .986, 1.009, -9.5, 1.011],
  [ 2.89, 1.024, 1.000, -9.6, 1.017],
  ...settle.slice(3)
]

function settleOpen(c, i, snap = false) {
  const [angle, size, stretch, orbitAngle, radius] = (snap ? rebound : settle)[i - 1]
  const pose = shading(position(0), 0)
  c.save()
  c.lineCap = c.lineJoin = 'round'
  backing(c, true)
  for (const front of [false, true]) {
    c.save()
    transform(c, radius, orbitAngle * rad)
    orbits(c, 0, true, front, true)
    c.restore()
    if (!front) {
      c.save()
      transform(c, size, angle * rad, stretch)
      vanes(c, pose, i * 6, true, contour(0))
      polish(c, pose, i * 6)
      c.restore()
    }
  }
  c.restore()
}

// One clockwise turn into the flash. The step increases from 29° to 90°
// even as the blades reverse depth. The orbit marks keep spiralling in.
// Scale, rotation, orbit radius, orbit rotation, star, stretch.
const wind = [
  [.91,  29, .947,  -52,  0, 1.028],
  [.69,  70, .825, -110,  0, 1.068],
  [.39, 123, .611, -174,  0, 1.082],
  [.14, 190, .344, -244,  6,  .820],
  [.34, 270, .164, -320, 12, 1.135],
  [.74, 360, .055, -402, 31, 1.064]
]

// Lead into the original 102 cs curl from closer to the viewer.
// The four steps get longer until the original fast comet takes over.
const follow = [
  [1.650, -260, 1.076],
  [1.560, -212, 1.046],
  [1.416, -154,  .980],
  [1.212,  -83,  .965]
]

// Scale, rotation, stretch. Lean back once, then accelerate through
// a full revolution while the wings, fins and orbit keep moving.
const retreat = [
  [1.023,  -7,  .966],
  [ .966,   8, 1.021],
  [ .839,  30, 1.064],
  [ .720,  62, 1.078],
  [ .586, 104, 1.068],
  [ .447, 156, 1.065],
  [ .315, 218, 1.083],
  [ .188, 290, 1.048],
  [ .091, 372,  .817]
]

// The star bridges the tiny creature and the curled blades. Unwind
// towards the viewer and compress once more just before the blast.
const rise = [
  [.184, -397, 1.025,  9],
  [.395, -304, 1.113, 18],
  [.658, -216, 1.066, 22],
  [.824, -134, 1.009, 26],
  [.713,  -55,  .905, 33]
]

// Short tapered arcs follow the bright tips. They show the direction of
// travel even where the small silhouette rotates almost 90° per frame.
function trails(c, theme, angle, radius, length, strength) {
  c.save()
  c.translate(256, 256)
  c.rotate(angle * rad)
  const paint = [[16, .2, '#' + theme.crest[2]], [6, .76, '#' + theme.crest[3]], [2, .97, '#fffedd']]
  for (const [offset, scale, weight] of [[-.53, 1, 1], [2.78, .91, .69], [1.02, .83, .36]]) {
    c.save()
    c.rotate(offset)
    for (const [width, opacity, color] of paint) {
      const edge = (u, side) => {
        const a = length * weight * (u - 1)
        const taper = 2.6 * u * Math.sqrt(1 - u)
        const r = radius * scale + 33 * (1 - u) + side * width * taper
        c.lineTo(r * Math.cos(a), r * Math.sin(a))
      }
      c.beginPath()
      for (let i = 0; i <= 24; i++) edge(i / 24, 1)
      for (let i = 23; i >= 0; i--) edge(i / 24, -1)
      c.closePath()
      c.globalAlpha = strength * opacity * weight
      c.fillStyle = color
      c.fill()
    }
    c.restore()
  }
  c.restore()
}

function dive(c, pen, theme, i) {
  const [size, angle, orbit, counter, star, stretch] = wind[i]
  const length = [.53, .91, 1.33, 1.83, 1.94, 1.45][i]
  const light = [.36, .7, .85, 1, 1, .65][i]
  trails(c, theme, angle, 179 * size + 10, length, light)
  drawTurn(pen, [size, angle * rad, orbit, counter * rad, star, stretch], i === wind.length - 1)
}

function recede(c, pen, theme, i) {
  const [size, angle, stretch] = follow[i]
  trails(c, theme, angle + 105, 95 * size, 1.27 + .16 * i, .91 - .13 * i)
  c.save()
  transform(c, size, angle * rad, stretch)
  comet(pen, 102, true, contour(102))
  c.restore()
}

function star(pen, radius, angle) {
  glow(pen, 255, 258, radius * 4 + 22, '#ffdf35', .55)
  gem(pen, 255, 258, radius, angle, .96)
}

function tuck(c, pen, theme, i) {
  const [size, angle, stretch] = retreat[i]
  // Continue the last five creature poses from the study's twelfth pose.
  const u = (12 + 5 * (1 - ((8 - i) / 9) ** 2)) / 17
  glow(c, 256, 256, 112 + 165 * size, '#' + theme.haze, .08 + .34 * size)
  if (i < 4) {
    c.save()
    c.translate(256, 256)
    flares(c, u, '#' + theme.punctuation.split(' ')[1])
    c.restore()
  }
  if (i >= 2) {
    c.save()
    c.globalAlpha = i === 2 ? .48 : 1
    rays(pen, i < 4 ? 126 + 3 * (i - 2) : 132 + 6 * (i - 4), true)
    c.restore()
  }
  if (i > 0) trails(c, theme, angle, 203 * size, Math.min(2, .05 + .36 * i), Math.min(.92, .09 + .18 * i))
  c.save()
  c.translate(256, 256)
  c.rotate(angle * rad)
  c.scale(size / stretch, size * stretch)
  const drawSpell = theme.draw ?? spells[theme.slug]
  drawSpell(c, u)
  c.restore()
  if (i >= 6) star(pen, [3, 8, 12][i - 6], i * .42)
}

function launch(c, pen, theme, i) {
  const [size, angle, stretch, radius] = rise[i]
  const t = 162 + 6 * i
  rays(pen, t, true)
  rings(pen, t, true)
  trails(c, theme, angle, 181 * size + 9, 1.97 - i * .13, .88)
  c.save()
  transform(c, size, angle * rad, stretch)
  vanes(pen, shading(position(84), 84), 84, true, contour(84))
  c.restore()
  if (i === rise.length - 1) flash(pen, 191.2, true)
  star(pen, radius, .42 * (i - 4))
}

// Move both color layers together inside the existing radial wave. The
// last four glide poses can then take over at their original size and angle.
function landCrest(pen, i) {
  const [size, angle] = [[.89, -11], [1.023, 3.8], [.986, 2.9]][i]
  pen.save()
  pen.lineCap = pen.lineJoin = 'round'
  transform(pen, size, angle * rad)
  crest(pen, 208)
  pen.restore()
}

async function spinThrough(spell, c, theme, drawings) {
  const pen = brush(c, theme)
  const added = wind.length + follow.length
  const returning = retreat.length + rise.length
  // The spell slice starts at the first flash. Its frame 19 is the first
  // creature exit pose. Retain every delay, including the 70 ms ring.
  const exit = 19
  const delays = Array(added).fill(60).concat(
    spell.slice(exit, exit + returning).map(frame => frame.readUIntLE(20, 3))
  )
  const pixels = drawings(delays.length, n => {
    const i = n - 1
    c.save()
    c.lineJoin = c.lineCap = 'round'
    backing(pen, true)
    if (i < wind.length) dive(c, pen, theme, i)
    else if (i < added) recede(c, pen, theme, i - wind.length)
    else if (i < added + retreat.length) tuck(c, pen, theme, i - added)
    else launch(c, pen, theme, i - added - retreat.length)
    c.restore()
  })
  const frames = await webpFrames(pixels, 512, 512, delays, { quality: 94 })
  spell.splice(exit, returning, ...frames.slice(added))
  spell.splice(2, 0, ...frames.slice(wind.length, added))
  spell.unshift(...frames.slice(0, wind.length))
}

module.exports = { spinThrough, landCrest, settleOpen }
