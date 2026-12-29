const { webpFrames } = require('../encode.cjs')
const { draw } = require('../animate.cjs')
const { backing, gem, glow, orbits } = require('../magic.cjs')
const { position } = require('../poses.cjs')
const { contour, shading } = require('../midnight.cjs')
const { vanes } = require('../jade.cjs')
const { flash } = require('../burst.cjs')

// Continue the last curled silhouette at 84 cs. The orbit marks keep
// falling inward while the blades squash, reverse depth and spring out.
// Blade scale and angle, orbit scale and angle, star radius, axial stretch.
const turn = [
  [.80,  .43, .93,  -.56,  0, 1.035],
  [.49, 1.07, .74, -1.09,  0, 1.075],
  [.246, 1.9, .50, -1.62,  0,  .970],
  [.20, 2.62, .31, -2.06,  6,  .890],
  [.39, 3.25, .18, -2.39, 14, 1.045],
  [.66, 3.72, .09, -2.60, 31, 1.055]
]

function transform(c, size, angle, stretch = 1) {
  c.translate(256, 256)
  c.rotate(angle)
  c.scale(size / stretch, size * stretch)
  c.translate(-256, -256)
}

function drawTurn(c, pose, ignite) {
  const [size, angle, radius, orbitAngle, star, stretch] = pose
  c.save()
  c.lineCap = c.lineJoin = 'round'
  for (const front of [false, true]) {
    c.save()
    transform(c, radius, orbitAngle)
    orbits(c, 84, true, front, true)
    c.restore()
    if (!front) {
      c.save()
      transform(c, size, angle, stretch)
      vanes(c, shading(position(84), 84), 84, true, contour(84))
      c.restore()
    }
  }
  if (ignite) flash(c, 86.2, true)
  if (star) {
    glow(c, 255, 258, star * 4 + 22, '#ffdf35', .55)
    gem(c, 255, 258, star, 0, .96)
  }
  c.restore()
}

// The spell starts with the flash at 90 cs. The original comet drawings
// at 102, 108, 114 and 120 cs are full replacements, so we can interleave
// new samples of the same motion without re-encoding any existing frame.
const comet = [[3, 104], [3, 106], [4, 111], [5, 117]]
async function extendCollapse(spell, c, drawings) {
  const count = turn.length + comet.length
  const pixels = drawings(count, n => {
    const i = n - 1
    backing(c, true)
    if (i < turn.length) drawTurn(c, turn[i], i === turn.length - 1)
    else draw(c, comet[i - turn.length][1], true)
  })
  const extra = await webpFrames(pixels, 512, 512, Array(count).fill(60), { quality: 94 })
  for (let i = comet.length - 1; i >= 0; i--) {
    spell.splice(comet[i][0], 0, extra[turn.length + i])
  }
  spell.unshift(...extra.slice(0, turn.length))
}

module.exports = { extendCollapse, drawTurn, transform }
