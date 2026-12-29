// Jade Spin II. The original GIF's clock is in hundredths of a second.
const fs=require('node:fs')
const {createCanvas}=require('@napi-rs/canvas')
const {curve,step,lerp,position}=require('./poses.cjs')
const {vanes}=require('./jade.cjs')
const {path,glow,gem,backing,orbits,polish}=require('./magic.cjs')
const {flash,rings,rays}=require('./burst.cjs')
const {comet}=require('./comet.cjs')
const {contour,shading}=require('./midnight.cjs')
const {exposures,smoothExposures,duration,recoil}=require('./timing.cjs')
const {PI,cos}=Math,TAU=PI*2

// After the comet burns out, the star contracts before the second pulse.
const radii=[
 [84,0,0],[90,49],[96,30],[102,0,0],[126,0,0],
 [132,28],[138,21],[144,16],[150,10],[156,6],[162,13],
 [168,21],[174,10],[180,14],[186,21],[193,38],[200,67],[204,63],[208,21,0]
]
function mainStar(ctx,t,night,pose){
 if(t<84||t>=recoil){
   // Only Sunset carries a clasp in the open spiral. On Midnight the star
   // and its glow disappear together as the blades return.
   if(night)return
   const [x,y,r]=pose.star
   const shine=(.5+.5*cos((t<84?t:t-duration)*TAU/34))**4
   gem(ctx,x,y,r,0,shine)
   return
 }
 const r=curve(radii,t)
 if(!r)return
 const land=step(203,recoil,t)
 const x=lerp(255+5*step(138,156,t),pose.star[0],land),y=lerp(258,pose.star[1],land)
 const flare=step(85,90,t)*step(101,96,t)+step(188,193,t)*step(208,204,t)
 glow(ctx,x,y,r*4+28,'#ffdf35',night?.58:.35)
 if(flare){
   ctx.save()
   ctx.translate(x,y);ctx.globalAlpha*=.62*flare
   for(let i=0;i<8;i++){
     path(ctx,[[0,-.14*r],[r*(i%2?2.85:2.6),0],[0,.14*r]],'#fffdec')
     ctx.rotate(PI/4)
   }
   ctx.restore()
 }
 gem(ctx,x,y,r,0,.5+flare*.45)
}
function crest(ctx,t,night,o,outline){
 // The closing spiral dives into the flash. The return is a fast reveal
 // with the same outward kick and punctuation as the final drawing.
 const returning=t>150
 const s=returning?step(202,recoil,t):1-step(84,90,t)
 if(!s)return
 if(outline)o=shading(o,t)
 const a=returning?-.52*(1-s):.91*(1-s)
 orbits(ctx,t,night,false,!!outline)
 ctx.save()
 ctx.translate(256,256);ctx.rotate(a);ctx.scale(s,s);ctx.translate(-256,-256)
 vanes(ctx,o,t,night,outline)
 polish(ctx,o,t)
 ctx.restore()
 orbits(ctx,t,night,true,!!outline)
}
function draw(ctx,t,night,smooth=false){
 if(!smooth&&t>=recoil&&t<duration)t=recoil
 ctx.save()
 ctx.lineJoin='round';ctx.lineCap='round'
 ctx.beginPath();ctx.arc(256,256,255.92,0,TAU);ctx.clip()
 backing(ctx,night)
 const pose=position(t)
 const outline=night&&!smooth?contour(t):null
 if(t<90)crest(ctx,t,night,pose,outline)
 flash(ctx,t,night)
 rings(ctx,t,night)
 rays(ctx,t,night)
 comet(ctx,t,night,outline)
 if(t>202)crest(ctx,t,night,pose,outline)
 mainStar(ctx,t,night,pose)
 ctx.restore()
}
function render(mode,times,D=512,smooth=false){
 const c=createCanvas(D,D),ctx=c.getContext('2d')
 const sample=times.length>0
 ctx.scale(D/512,D/512)
 const dir=sample?'qa':mode
 fs.mkdirSync(dir,{recursive:true})
 const frames=smooth?smoothExposures:exposures
 let raw=sample?null:fs.openSync(dir+(smooth?'/smooth.rgba':'/loop.rgba'),'w')
 for(let t of sample?times:frames.map(e=>e.t)){
    ctx.clearRect(0,0,512,512)
    draw(ctx,t,mode==='midnight',smooth)
    if(sample)fs.writeFileSync(dir+'/'+mode+'-'+String(t).padStart(3,'0')+'.png',c.toBuffer('image/png'))
    else fs.writeSync(raw,Buffer.from(ctx.getImageData(0,0,D,D).data.buffer))
 }
 if(!sample)fs.closeSync(raw)
}
if(require.main===module){
 process.chdir(__dirname)
 const [, ,mode,...test]=process.argv
 for(let m of mode==='both'?['sunset','midnight']:[mode])render(m,test.map(Number))
}
module.exports={render,draw,exposures}
