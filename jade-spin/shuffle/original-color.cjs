// The original Shuffle and the solo studies have the same exposure times.
// Keep their compressed WebP frames intact, including the 400 ms final pose.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

function read(file) {
  return unpack(fs.readFileSync(path.join(__dirname, 'studies', file)), file)
}

function unpack(bytes, file) {
  assert.equal(bytes.toString('ascii', 8, 12), 'WEBP')
  const frames = []
  let header
  for (let p = 12; p < bytes.length;) {
    const size = bytes.readUInt32LE(p + 4)
    const end = p + 8 + size + size % 2
    assert(end <= bytes.length, 'Truncated WebP chunk in ' + file)
    if (bytes.toString('ascii', p, p + 4) === 'ANMF') {
      if (!header) header = bytes.subarray(0, p)
      frames.push(bytes.subarray(p, end))
    } else {
      assert(!header, 'Unexpected chunk after the animation started in ' + file)
    }
    p = end
  }
  return { header, frames }
}

function originalColor(order) {
  const original = read('Midnight-Quest-Shuffle.webp')
  const cycle = 51
  assert.equal(original.frames.length, cycle * order.length)
  const output = [original.header]
  for (const [index, spell] of order.entries()) {
    const study = read(spell + '-study.webp')
    assert(study.header.subarray(8).equals(original.header.subarray(8)), 'Different canvas or loop settings')
    assert.equal(study.frames.length, cycle)
    for (let i = 0; i < cycle; i++) {
      const before = original.frames[index * cycle + i]
      const frame = i < 15 || i === 50 ? study.frames[i] : before
      assert.equal(frame.readUIntLE(20, 3), before.readUIntLE(20, 3), 'Timing mismatch')
      if (i === 0 || i === 15 || i === 50) {
        // Each splice must start with a full 512 px replacement. Other
        // frames can depend on the preceding pixels within their own run.
        const bounds = [8, 11, 14, 17].map(at => frame.readUIntLE(at, 3))
        assert.deepEqual(bounds, [0, 0, 511, 511])
        assert(frame[23] & 2, 'Splice would blend with the previous palette')
      }
      output.push(frame)
    }
  }
  return pack(output)
}

function pack(output) {
  const result = Buffer.concat(output)
  result.writeUInt32LE(result.length - 8, 4)
  return result
}

module.exports = { originalColor, unpack, pack }
