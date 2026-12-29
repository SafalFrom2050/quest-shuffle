// The four old windups used 4 × 15 exposures. Spend those same 60 drawings
// on five clockwise turns, saving the extra open turn for the planet.
const { position, curve } = require('../poses.cjs')
const { contour, shading } = require('../midnight.cjs')
const { vanes } = require('../jade.cjs')
const { backing, orbits, polish } = require('../magic.cjs')
const { ease } = require('./studio.cjs')
const { flex } = require('./flex.cjs')

const lap = 12
const rad = Math.PI / 180
// The last four Midnight drawings already curl clockwise while the orbit
// marks turn the other way. Offset both so the tips and the lead arc follow
// one continuous turn through the contraction.
const curl = [
  { t: 0,  blades: 0,  marks: 0 },
  { t: 66, blades: 14, marks: 24 },
  { t: 72, blades: 35, marks: 44 },
  { t: 78, blades: 56, marks: 94 },
  { t: 84, blades: 74, marks: 151 }
]

function spinPose(i, n) {
  const degrees = n === 2 * lap
    ? curve([[0, 0, 12], [4, 96, 33], [lap, 360, 33], [n - 1, 720, 35]], i)
    : curve([[0, 0, 14], [3, 71, 31], [7, 209, 36], [n - 1, 360, 39]], i)
  const pose = curl[Math.max(0, i - n + curl.length)]
  const scale = 1 + .045 * ease(0, 5, i) * ease(n - 1, n - 5, i)
  const lead = 10 * Math.sin(Math.PI * i / (n - 1))
  return {
    t: pose.t, light: 84 * i / (n - 1), scale,
    blades: (degrees - pose.blades) * rad,
    marks: (degrees + pose.marks + lead) * rad
  }
}

function rotate(c, angle, scale = 1) {
  c.translate(256, 256)
  c.rotate(angle)
  c.scale(scale, scale)
  c.translate(-256, -256)
}

function drawSpin(c, i, n, flexible = false) {
  const { t, light, scale, blades, marks } = spinPose(i, n)
  const { shape, outline } = flexible && t === 0
    ? flex(i, n === 2 * lap)
    : { shape: shading(position(t), t), outline: contour(t) }
  c.save()
  c.lineCap = c.lineJoin = 'round'
  backing(c, true)
  c.save()
  rotate(c, marks)
  orbits(c, t, true, false, true)
  c.restore()
  c.save()
  rotate(c, blades, scale)
  vanes(c, shape, light, true, outline)
  polish(c, shape, light)
  c.restore()
  rotate(c, marks)
  orbits(c, t, true, true, true)
  c.restore()
}

module.exports = { drawSpin, lap }
