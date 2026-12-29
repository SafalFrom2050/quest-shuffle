// Durations of the 37 exposures in reference/logo.gif, in centiseconds.
// The final three exposures are one held drawing, followed by a hard cut.
const delays=[...Array(31).fill(6),7,7,8,10,20,10]
let duration=0
const exposures=delays.map(cs=>{
  const t=duration
  duration+=cs
  return {t,cs}
})
const recoil=exposures.at(-3).t
const smoothExposures=Array.from({length:duration/2},(_,i)=>({t:i*2,cs:2}))
module.exports={exposures,duration,recoil,smoothExposures}
