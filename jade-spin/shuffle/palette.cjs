// Let the next spell's color travel along the blades during the recoil.
const {createCanvas}=require('@napi-rs/canvas')
const {themes,brush,ease}=require('./studio.cjs')
const {order,releaseBlades}=require('./morph.cjs')
const {backing}=require('../magic.cjs')
const {curve}=require('../poses.cjs')

// Keep the same five levels of facet light from the windup through the
// in-between drawings. The creature's own material takes over at full size.
function withCrest(th){
  const stops=th.jade.split(' ')
  return {...th,crest:[2,4,6,8,9].map(i=>stops[i])}
}
const palettes=order.map(name=>withCrest(themes.find(t=>t.slug===name)))

// Keep some angular and radial speed through the exclamation and into
// the opening drawing. Positions are sampled every 60 ms.
const size=[[0,.925],[1,1.024],[2,1.012],[4,.986],[7,1]]
const turn=[[0,-.135],[1,-.006],[2,.049],[4,-.039],[5,-.139],[6,-.116],[7,0]]
function movingCrest(c,th,i){
  c.save()
  c.lineCap='round';c.lineJoin='round'
  const s=curve(size,i)
  c.translate(256,256);c.rotate(curve(turn,i));c.scale(s,s);c.translate(-256,-256)
  const k=i/7
  releaseBlades(brush(c,th),k,.84*k+.16*ease(0,1,k))
  c.restore()
}

// Radius per 60 ms drawing, blade reflection and wave crest in the gaps.
// Keep the speed of the color change independent of the logo's recoil.
const quick={step:49,glint:'#ffffe7bd',edge:'#ffffff4e'}
const blast={...quick,step:70,fromBlast:true}
const ripples={
  'original-ripple': {step:44,glint:'#ffffe7ad',edge:'#ffffff43'},
  'original-ripple-quick': quick,
  'original-ripple-spin': quick,
  'original-ripple-flow': blast,
  'original-ripple-double': blast,
  'original-ripple-pulse': {...blast,pulse:true,glint:'#ffffe7ff'}
}

// Echo the flash's hot rim in the gaps between the blades. Its wider
// trailing glow takes on the incoming color as the wave expands.
function pulseEdge(edge,next){
  const tint='#'+next.crest[2],shine='#'+next.crest[3]
  edge.addColorStop(0,tint+'00')
  edge.addColorStop(.18,tint+'63')
  edge.addColorStop(.32,shine+'bc')
  edge.addColorStop(.37,'#fff6c5dc')
  edge.addColorStop(.4,'#ffffff')
  edge.addColorStop(.44,'#fffffd')
  edge.addColorStop(.51,shine+'90')
  edge.addColorStop(.69,tint+'35')
  edge.addColorStop(1,tint+'00')
}

function handoff(drawCrest=movingCrest,ripple,sequence=palettes){
  const layer=createCanvas(512,512),p=layer.getContext('2d')
  return function change(c,th,i,elapsed=60*i){
    const next=sequence[(sequence.indexOf(th)+1)%sequence.length]
    const r=ripple?ripple.step*elapsed/60:76*i-34
    const width=ripple?32:40
    const done=i===6||(ripple&&r>=256+width)
    backing(brush(c,th),true)
    if(!ripple||done){
      c.save()
      c.globalAlpha=done?1:ease(0,6,i)
      backing(brush(c,next),true)
      c.restore()
    }
    if(done){drawCrest(c,next,i);return}
    drawCrest(c,th,i)
    if(!elapsed)return

    // Redraw exactly the same geometry with the incoming palette. Restrict
    // the moving reflection to the painted blades and orbit marks.
    p.clearRect(0,0,512,512)
    drawCrest(p,next,i)
    const x=ripple?256:124, y=ripple?256:358
    const gradient=()=>p.createRadialGradient(x,y,r-width,x,y,r+width)
    p.save()
    const light=gradient()
    light.addColorStop(0,'#ffffe700')
    if(ripple?.pulse)light.addColorStop(.24,'#'+next.crest[4]+'96')
    light.addColorStop(.38,ripple?.glint??'#ffffe7ad')
    if(ripple?.pulse)light.addColorStop(.46,'#ffffffee')
    light.addColorStop(1,'#ffffe700')
    p.globalCompositeOperation='source-atop'
    p.fillStyle=light;p.fillRect(0,0,512,512)
    if(ripple){
      // The field and the blades share one advancing circle.
      const edge=gradient()
      if(ripple.pulse)pulseEdge(edge,next)
      else{
        edge.addColorStop(0,'#ffffff00')
        edge.addColorStop(.25,'#ffffff09')
        edge.addColorStop(.44,ripple.edge)
        edge.addColorStop(.62,'#ffffff08')
        edge.addColorStop(1,'#ffffff00')
      }
      p.globalCompositeOperation='destination-over'
      p.fillStyle=edge;p.fillRect(0,0,512,512)
      backing(brush(p,next),true)
    }
    const mask=gradient()
    mask.addColorStop(0,'#ffffff')
    if(ripple?.pulse){
      // Keep the hot edge visible through the feathered mask. The midpoint
      // stays at the same radius, so the color arrives at the same time.
      mask.addColorStop(.4,'#ffffffd6')
      mask.addColorStop(.5,'#ffffff80')
    }
    mask.addColorStop(1,'#ffffff00')
    p.globalCompositeOperation='destination-in'
    p.fillStyle=mask;p.fillRect(0,0,512,512)
    p.restore()
    c.drawImage(layer,0,0)
  }
}
module.exports={palettes,handoff,ripples,withCrest}
