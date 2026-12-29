// Copy this file to another name in this folder. Each row is one cast.
// Choose a base palette and a drawing independently. Optional overrides
// for field, jade, ink, haze and punctuation are described in THEMES.md.
const { planet, phoenix, koi, dragon } = require('../spells.cjs')

module.exports = [
  { base: 'planet', draw: planet },
  { base: 'phoenix', draw: phoenix },
  { base: 'koi', draw: koi },
  { base: 'dragon', draw: dragon }
]
