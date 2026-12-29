// Two takes on the original Shuffle. Both run the full Midnight windup,
// close the hook, explode from its center and land on the exclamation mark.
const {createCanvas}=require('@napi-rs/canvas')
const {draw}=require('../animate.cjs')
const {point,vanes}=require('../jade.cjs')
const {contour,shading}=require('../midnight.cjs')
const {position,curve}=require('../poses.cjs')
const {glow,gem,orbits,polish,spark,arc,path,backing}=require('../magic.cjs')
const {flash,rings,rays}=require('../burst.cjs')
const {comet}=require('../comet.cjs')
const {themes,ease,brush,clock,mote,turn}=require('./studio.cjs')
const {param,align,between}=require('./ribbon.cjs')
const {open,recoil}=require('./crest.cjs')
const {order,stage,cast,transformSpell,relax}=require('./morph.cjs')
const {palettes,handoff}=require('./palette.cjs')
const spells=require('./spells.cjs')
const {sin,PI,min,max}=Math

// Keep the 400 ms landing, using the last 240 ms to wind into the next spin.
const delays=[...clock.slice(0,50).map(f=>f.cs),16,6,6,6,6]
// Replace the 80 ms lead-in and the held recoil with eight 60 ms drawings.
const colorDelays=[...delays.slice(0,49),...Array(8).fill(6)]
const curl=shading(position(84),84)
const closed={}
for(const id of Object.keys(open)){
  closed[id]=param((t,side)=>point(curl[id],t,side===1?0:1))
}

function around(c,s,a){
  c.translate(256,256);c.rotate(a);c.scale(s,s);c.translate(-256,-256)
}
function pulse(c,r,a=0){
  glow(c,256,256,3.2*r+33,'#ffdc56',.64)
  gem(c,256,256,r,a,.94)
}

// Each group has a long bright lance with smaller, later splinters.
// Angles follow the five blades. Length and launch time vary within a group.
const spray=[
  [.02,1,0],[.19,.58,.57],[.81,.47,.81],
  [1.17,.94,.2],[1.42,.41,.92],[1.99,.67,.65],
  [2.4,1.07,.05],[2.59,.48,.68],[3.19,.38,.78],
  [3.55,.92,.24],[3.88,.61,.66],[4.12,.34,1.1],
  [4.86,1.14,0],[5.04,.57,.87],[5.74,.48,.59]
]
function sparks(c,th,age,angle){
  const color='#'+th.punctuation.split(' ')[1]
  c.save()
  c.translate(256,256)
  for(const [offset,power,lag] of spray){
    const t=(age-lag)/4.6
    if(t<=0||t>=1)continue
    const a=angle+offset+t*.28
    const r=12+(229+25*power)*(1-(1-t)**1.98)
    const len=144*power*sin(PI*t)**2
    const width=12*power*sin(PI*t)
    c.save();c.rotate(a);c.translate(r,0)
    c.globalAlpha=ease(.04,.32,t)*ease(1,.5,t)
    glow(c,-15,0,width*4.3,color,.8)
    path(c,[[9,0],[-.29*len,-width],[-len,0],[-.23*len,width*.63]],color)
    path(c,[[8,0],[-.32*len,-width*.57],[-len,0],[-.29*len,width*.18]],'#ffffe5')
    if(power>.8)spark(c,0,0,19*sin(PI*t),.35-a,'#fffcd5',.54)
    c.restore()
  }
  c.restore()
}

function impact(c,paint,th,i){
  const landing=i>=46
  const t=landing?i-48:i-16
  // Carry the familiar colored shock ring through the burst. Let the
  // Midnight rim show even at peak brightness.
  if(t===0){
    c.save()
    c.globalAlpha=.91
    flash(paint,91.5,true)
    c.restore()
    c.save()
    c.translate(256,256);c.rotate(landing?-.2:.16)
    for(let j=0;j<8;j++){
      path(c,[[0,-17],[j%2?91:149,0],[0,17]],'#fffdeeaa')
      c.rotate(PI/4)
    }
    c.restore()
    sparks(c,th,2.3,landing?.08:.36)
    pulse(c,58)
  }else if(t===1||t===2){
    c.save()
    c.globalAlpha=t===1?.72:.34
    const r=t===1?223:248
    arc(c,r,0,turn,6,'#'+th.jade.split(' ')[7])
    arc(c,r-7,.72,2.13,3,'#fff9ba')
    arc(c,r-7,3.87,5.28,3,'#fff9ba')
    c.restore()
    sparks(c,th,t+2.3,landing?.08:.36)
  }
}
function crest(paint,t){
  const pose=shading(position(t),t)
  orbits(paint,t,true,false,true)
  vanes(paint,pose,t,true,contour(t))
  polish(paint,pose,t)
  orbits(paint,t,true,true,true)
}
function windup(c,paint,i){
  // Start tightening the outer sweep a few drawings before the flash.
  backing(paint,true)
  c.save()
  const entry=curve([[11,0],[12,.028],[13,.13],[14,.41],[15,1]],i)
  around(c,1-.41*entry,.76*entry)
  crest(paint,i*6)
  c.restore()
}
function tuck(c,th,paint){
  // One more drawing between the reference's 84 cs curl and the flash.
  sparks(c,th,.9,.36)
  c.save()
  around(c,.59,.76)
  orbits(paint,84,true,false,true)
  vanes(paint,curl,84,true,contour(84))
  c.restore()
  pulse(c,23,-.33)
}
function landing(c,paint,th,i){
  if(i===46||i===47){
    rings(paint,i===46?174:181,true)
    if(i===47)sparks(c,th,1.2,.08)
    pulse(c,i===46?14:32,i===46?-.54:-.22)
    return
  }
  impact(c,paint,th,i)
  if(i===49){
    c.save()
    around(c,.62,-.36)
    crest(th.crest?paint:c,208)
    c.restore()
    pulse(c,19,.23)
  }
}

// Unroll the five actual edges of the compact crest into the moving
// surfaces of the spell. On the way back the tails join the lower blade.
function rollingBlades(entering,fold){
  const base=entering?open:recoil
  if(!fold)return base
  const shapes={}
  for(const id of Object.keys(base)){
    const ready=entering?open[id]:between(recoil[id],align(recoil[id],open[id]),ease(0,.64,fold))
    const k=entering?fold:ease(.25,1,fold)
    shapes[id]=between(ready,align(ready,closed[id]),s=>k+.48*(s-.5)*k*(1-k))
  }
  return shapes
}
const spread=[[17,.32],[18,.55],[19,.74],[21,.9],[23,.925],[27,1.023],[30,1],
              [35,1],[39,.95],[41,.85],[43,.69],[44,.47],[45,.24]]
const spin=[[17,-1.43],[19,-.46],[21,-.04],[24,.26],[28,0],
            [35,0],[39,-.23],[41,-.11],[43,.36],[45,1.56]]
const opening=[[17,.32],[18,.49],[19,.635],[21,.83],[24,.978],[27,1.023],[30,1]]
function hybrid(c,layer,th,i,u){
  const entering=i<32
  const fold=max(ease(21,17,i),ease(41.5,45,i))
  const rise=th.crest?(i-18.45)/9.55:(i-19)/9
  const q=max(0,min(1,rise,(44-i)/9))
  const parts=cast(layer,th,u)
  c.save()
  around(c,curve(th.crest&&entering?opening:spread,i),curve(spin,i))
  transformSpell(c,layer,th,parts,q,entering,rollingBlades(entering,fold))
  c.restore()
  if(i<20)pulse(c,[27,16,7][i-17],.3*(i-16))
  if(i>=43)pulse(c,[7,15,26][i-43],.26*(i-43))
}

// The comet contracts to the same gold bead that carries the spell.
// Its arc and the small overshoot keep the expansion and recoil moving.
function refined(c,paint,th,i,u){
  if(i<22){
    if(i===18||i===19){
      c.save();c.globalAlpha=i===18?.21:.47;rings(paint,i*6,true);c.restore()
    }
    rays(paint,i*6,true)
    comet(paint,i*6,true,contour(i*6))
    return
  }
  if(i>=43){
    rays(paint,[138,150,162][i-43],true)
    pulse(c,[28,18,10][i-43],.24*(i-43))
    return
  }
  const rise=ease(21,27,i),fall=ease(43,37,i),k=rise*fall
  const s=.065+.935*k+.042*ease(25,27,i)*ease(31,27,i)
  const a=.51*(rise-fall)
  if(i<25||i>39){
    c.save();c.globalAlpha=1-k
    rays(paint,i<25?126+6*(i-21):132-6*(43-i),true)
    c.restore()
  }
  c.save()
  c.translate(256,256);c.rotate(a);c.scale(s,s)
  spells[th.slug](c,u)
  c.restore()
  const light=ease(.35,.07,k)
  if(light){
    c.save();c.globalAlpha=light
    mote(c,256,256,19+5*light)
    c.restore()
  }
  if(i===23||i===41)spark(c,256,256,26,a,'#fffacb',.52)
}

function renderer(mode='refined'){
  const layer=createCanvas(512,512)
  const blend=mode==='hybrid'||mode==='hybrid-color'
  const color=mode.endsWith('-color')
  const change=color&&handoff()
  return function render(c,name,i){
    c.clearRect(0,0,512,512)
    const th=(color?palettes:themes).find(t=>t.slug===name)
    if(!color&&(i<=14||i===50)){draw(c,i===50?208:i*6,true);return}
    const paint=brush(c,th)
    if(i<12){draw(paint,i*6,true);return}
    c.save()
    c.lineJoin='round';c.lineCap='round'
    c.beginPath();c.arc(256,256,255.92,0,turn);c.clip()
    if(i<=14){windup(c,paint,i);c.restore();return}
    if(color&&i>=50){change(c,th,i-50);c.restore();return}
    if(i>50){relax(c,(i-50)/5);c.restore();return}
    const u=blend?.028+.944*ease(19,45,i):max(0,min(1,(i-21)/22))
    const strength=curve([[14,0],[15,.26],[16,.9],[18,.8],[24,1],[41,1],[47,.76],[49,.24],[50,0]],i)
    stage(c,th,color?1:strength,u,strength)
    if(i===15)tuck(c,th,color?paint:c)
    else if(i>=46)landing(c,paint,th,i)
    else{
      if(i<=18)impact(c,paint,th,i)
      if(i>=17){
        if(blend)hybrid(c,layer,th,i,u)
        else refined(c,paint,th,i,u)
      }
    }
    c.restore()
  }
}
module.exports={renderer,order,delays,colorDelays,crest}
