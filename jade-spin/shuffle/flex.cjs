// Follow the fitted Midnight drawings at 0, 12 and 42 cs in reference/logo.gif.
// Take out their rotation so the spin can keep moving clockwise even when
// the lower hook springs back. The same joints drive the outline and facets.
const { Path2D } = require('@napi-rs/canvas')
const { curve, position, step } = require('../poses.cjs')
const { point } = require('../jade.cjs')
const { contour, shading } = require('../midnight.cjs')

const neutral = shading(position(0), 0)
const closed = shading(position(12), 12)
const released = shading(position(42), 42)
const edge = contour(0).toSVGString()
const rig = [
  // blade, distance along blade, delay in frames
  ['e', 0, 1.1], ['e', .52, .65], ['e', 1, 0],
  ['j', .26, .3], ['j', .5, .55], ['j', .75, .8], ['j', 1, 1.15],
  ['c', 0, 1.35], ['c', .48, .85], ['c', 1, .35],
  ['d', 0, .75], ['d', .38, .45], ['d', .65, .18],
  ['b', 0, .25], ['b', 1, 0]
].map(([name, u, delay]) => {
  const [x, y] = point(neutral[name], u, .5)
  // Tuck the free tips as they bend. Leave the central opening alone.
  const tuck = .08 * step(115, 200, Math.hypot(x - 256, y - 256))
  function offset(pose, degrees) {
    const [a, b] = point(pose[name], u, .5)
    const angle = degrees * Math.PI / 180
    const cos = Math.cos(angle), sin = Math.sin(angle)
    return [
      (a - 256) * cos - (b - 256) * sin - (x - 256) * (1 + tuck),
      (a - 256) * sin + (b - 256) * cos - (y - 256) * (1 + tuck)
    ]
  }
  return { x, y, delay, curl: offset(closed, -35), release: offset(released, 10) }
})

// The root loads before the tips. Keep a little tension through the second
// revolution and hand the silhouette back to the four original curl poses.
const double = [[0, 0], [4, .85], [9, -.46], [11.5, .04], [15, .78], [18, -.14], [20, .34]]
const single = [[0, 0], [3, .78], [5.4, -.21], [8, .38]]

function flex(i, opening) {
  const joints = rig.map(({ x, y, delay, curl, release }) => {
    const f = curve(opening ? double : single, i - delay)
    const [dx, dy] = f >= 0 ? curl : release
    return { x, y, dx: dx * Math.abs(f), dy: dy * Math.abs(f) }
  })
  // Let adjacent controls share the bend at every blade junction.
  function bend(x, y) {
    let total = 0, dx = 0, dy = 0
    for (const joint of joints) {
      const weight = 1 / (900 + (x - joint.x) ** 2 + (y - joint.y) ** 2) ** 2
      dx += weight * joint.dx
      dy += weight * joint.dy
      total += weight
    }
    return [x + dx / total, y + dy / total]
  }
  const shape = { ...neutral }
  for (const key of ['j', 'b', 'c', 'd', 'e', 'fold']) {
    const pts = neutral[key]
    shape[key] = []
    for (let k = 0; k < pts.length; k += 2) shape[key].push(...bend(pts[k], pts[k + 1]))
  }
  // The opening path uses absolute M, L, Q and C coordinate pairs.
  const outline = new Path2D(edge.replace(/(-?[\d.]+)[ ,]+(-?[\d.]+)/g,
    (_, x, y) => bend(+x, +y).join(' ')))
  return { shape, outline }
}

module.exports = { flex }
