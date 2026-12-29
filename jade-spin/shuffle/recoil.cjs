// Four in-betweens from the last lit ripple to the first spin drawing.
const { Path2D, PathOp } = require('@napi-rs/canvas')
const { position } = require('../poses.cjs')
const { duration, recoil: recoilTime } = require('../timing.cjs')
const { contour, shading } = require('../midnight.cjs')
const { transform } = require('./spring.cjs')
const { vanes } = require('../jade.cjs')
const { orbits, polish } = require('../magic.cjs')
const { open, recoil } = require('./crest.cjs')
const { align, between, shell } = require('./ribbon.cjs')
const { ease } = require('./studio.cjs')

// Keep the swinging fork on an arc. Move its paint and its outline by
// the same amount, tapering the displacement to zero at the root.
function bendTip(points, bend, weights) {
  if (!bend) return points
  return points.map((v, i) => v + (i % 2 ? .86 : -1) * bend * weights[Math.floor(i / 2)])
}

function outlineAt(d, bend = 0) {
  // Pair the recoil and opening Bézier controls at the same landmarks.
  // The lower fork and hook share one contour so the root stays connected
  // as the long downward point swings out to the left.
  const mix = (a, b) => a.map((v, i) => v + (b[i] - v) * d)
  const tip = (a, b, weights) => bendTip(mix(a, b), bend, weights)
  const hook = new Path2D()
  hook.moveTo(...mix([401,246], [444,216]))
  hook.bezierCurveTo(...mix([395,309,379,360,348,400], [443,306,341,431,230,417]))
  hook.bezierCurveTo(...mix([286,445,202,426,179,354], [153,401,140,321,185,278]))
  hook.bezierCurveTo(...tip([182,396,202,443,216,484], [139,288,105,332,84,349], [.14,.65,1]))
  hook.quadraticCurveTo(...tip([198,478,177,442], [82,333,99,312], [1,.87]))
  hook.lineTo(...tip([187,491], [70,332], [1]))
  hook.bezierCurveTo(...tip([154,471,129,367,142,300], [68,305,160,239,199,244], [1,.38,0]))
  hook.bezierCurveTo(...mix([144,288,164,263,180,253], [216,246,229,256,241,267]))
  hook.quadraticCurveTo(...mix([185,272,193,291], [221,267,210,273]))
  hook.bezierCurveTo(...mix([216,347,290,391,350,328], [188,325,219,389,293,378]))
  hook.quadraticCurveTo(...mix([367,315,380,292], [328,367,360,327]))
  hook.quadraticCurveTo(...mix([393,270,401,246], [385,297,391,281]))
  hook.quadraticCurveTo(...mix([401,246,401,246], [420,241,436,211]))
  hook.lineTo(...mix([401,246], [434,229]))
  hook.closePath()

  // The short blade peels away from the hook as its split tip closes.
  const inner = new Path2D()
  inner.moveTo(...mix([44,287], [189,222]))
  inner.quadraticCurveTo(...mix([103,196,240,191], [199,198,241,194]))
  inner.quadraticCurveTo(...mix([269,206,276,235], [303,188,306,240]))
  inner.quadraticCurveTo(...mix([321,249,326,320], [313,275,306,300]))
  inner.bezierCurveTo(...mix([236,246,140,245,49,303], [288,251,234,224,189,222]))
  inner.lineTo(...mix([68,275], [189,222]))
  inner.closePath()
  hook.op(inner, PathOp.Union)
  for (const key of ['c', 'd']) {
    const start = recoil[key]
    hook.op(shell(between(start, align(start, open[key]), d)), PathOp.Union)
  }
  return hook
}

function drawRecoil(c, frame, wideArc) {
  // The dragon-to-planet release uses the wider arc. Double Glide V2
  // follows that same rotation and blade opening on all four returns.
  const degrees = wideArc ? [2.55, -.3, -4.6, -6.35] : [3.55, 3.8, 3.85, 3.4]
  const k = (frame + 1) / 5 - (wideArc ? 0 : .04)
  const t = duration - 10 * (1 - k)
  const pose = position(t)
  const outline = outlineAt(.42 * k + .58 * ease(0, 1, k))
  c.save()
  c.lineCap = c.lineJoin = 'round'
  c.translate(256, 256)
  c.rotate(degrees[frame] * Math.PI / 180)
  c.translate(-256, -256)
  orbits(c, t, true, false)
  vanes(c, pose, t, true, outline)
  polish(c, pose, t)
  orbits(c, t, true, true)
  c.restore()
}

// Fit the two sides of the hanging fork to the same control points as
// the open drawing. This keeps the highlight on each half as it swings.
const hanging = shading(position(recoilTime), recoilTime)
hanging.e = [187,491, 154,471,129,367,142,300, 144,288,164,263,180,253,
             171,398,159,343,168,300, 172,281,176,266,180,253]
hanging.fold = [216,484, 145,417,150,276,180,253, 181,419,178,350,180,253]
const resting = shading(position(0), 0)

function springPose(d, bend) {
  const pose = {}
  for (const key of ['j', 'b', 'c', 'd', 'e', 'fold', 'fork']) {
    pose[key] = hanging[key].map((v, i) => v + (resting[key][i] - v) * d)
  }
  pose.e = bendTip(pose.e, bend, [1,1,.38,0,0,0,0,.78,.33,0,0,0,0])
  pose.fold = bendTip(pose.fold, bend, [1,.73,.04,0,.64,.1,0])
  return pose
}

// Start on the last lit ripple. Open quickly through the compression,
// then let the orbit marks follow the blades past the resting angle.
// Blade opening, orbit progress, angle, scale, stretch, orbit angle.
const snap = [
  [.119, .16,  .6,  .963,  .970, 1.0],
  [.422, .41, 1.1,  .918,  .965, 2.0],
  [.735, .69, 5.2,  .989, 1.025, 3.5],
  [.967, .90, 9.2, 1.072, 1.018, 5.4],
  [   1,   1, 5.8, 1.048,  .997, 6.7]
]

function drawSnap(c, i) {
  const [d, orbit, angle, size, stretch, spin] = snap[i]
  const t = duration - 10 * (1 - orbit)
  const bend = 21 * 4 * d * (1 - d)
  const pose = springPose(d, bend)
  const outline = d === 1 ? contour(0) : outlineAt(d, bend)
  c.save()
  c.lineCap = c.lineJoin = 'round'
  for (const front of [false, true]) {
    c.save()
    transform(c, 1, spin * Math.PI / 180)
    orbits(c, d === 1 ? 0 : t, true, front, d === 1)
    c.restore()
    if (!front) {
      c.save()
      transform(c, size, angle * Math.PI / 180, stretch)
      vanes(c, pose, d === 1 ? 0 : t, true, outline)
      polish(c, pose, t)
      c.restore()
    }
  }
  c.restore()
}

module.exports = { drawRecoil, drawSnap }
