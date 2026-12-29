const {Path2D}=require('@napi-rs/canvas')
const {curve,lerp,step}=require('./poses.cjs')
const {ink,grad}=require('./jade.cjs')
const {glow}=require('./magic.cjs')

// The closed spiral and the flying ember share four points. Draw both in
// the ember's local coordinates so the tips travel in arcs as it unwinds.
const curl=[
 -41,-44,
 15,-68,67,-21,40,26, 28,51,-9,59,-25,37, -36,22,-30,-3,-6,0,
 -19,-7,-39,9,-42,32, -46,23,-43,11,-37,2,
 -42,3,-50,10,-53,16, -51,5,-44,-3,-37,-9,
 -51,-8,-68,-4,-79,-2, -69,-13,-52,-24,-38,-31,
 -46,-32,-55,-33,-63,-33, -48,-41,-43,-43,-41,-44
]
const ember=[
 -36,-33,
 -10,-60,44,-48,47,-2, 49,29,12,59,-20,42, -26,39,-30,35,-34,31,
 -42,34,-47,36,-51,39, -49,31,-44,24,-40,21,
 -53,23,-71,32,-81,36, -76,23,-61,2,-54,-7,
 -60,-7,-68,-6,-75,-5, -69,-12,-65,-16,-60,-19,
 -64,-20,-71,-19,-75,-18, -59,-31,-47,-34,-36,-33
]
function comet(ctx,t,night,outline){
 if(t<=98||t>=132)return
 const u=step(102,108,t)
 const x=curve([[98,252],[102,238],[108,273],[114,258],[120,262],[126,258],[132,255]],t)
 const y=curve([[98,256],[102,255],[108,265],[114,255],[120,256],[126,259],[132,256]],t)
 const r=curve([[98,49],[102,73],[108,51],[114,39],[120,28],[126,21],[129,12],[132,0,0]],t)
 const angle=curve([[98,-2.92],[102,-2.06],[108,0],[114,-.03],[120,.12],[126,.05],[132,0]],t)
 const heat=step(102,109,t),burn=step(114,126,t)
 ctx.save()
 ctx.globalAlpha*=step(98,102,t)
 glow(ctx,x,y,r*2.35,'#ffed3e',night?.48:.23)
 if(outline){
   ctx.save()
   ctx.strokeStyle=ink;ctx.lineWidth=5*r/47;ctx.stroke(outline)
   ctx.clip(outline,'evenodd')
 }
 function local(){
   ctx.translate(x,y);ctx.rotate(angle);ctx.scale(r/47,r/47)
 }
 local()
 function shape(a,b,color){
   const p=a.map((v,i)=>lerp(v,b[i],u)),path=new Path2D()
   path.moveTo(p[0],p[1])
   for(let i=2;i<p.length;i+=6)path.bezierCurveTo(...p.slice(i,i+6))
   path.closePath()
   ctx.fillStyle=color;ctx.fill(path)
   return path
 }
 // The last eight curves are the tail. Pull their points back onto the
 // round head as the comet burns down, preserving the order of the tips.
 const tail=ember.slice()
 for(let i=20;i<tail.length;i+=2){
   const a=3*Math.PI/4+Math.PI/2*(i-18)/(tail.length-20)
   tail[i]=lerp(ember[i],47*Math.cos(a),burn)
   tail[i+1]=lerp(ember[i+1],47*Math.sin(a),burn)
 }
 const body=grad(ctx,[-49,-35],[2,42],'#00405f','#02ccc2','#4fefb0','#c8ff86')
 const shell=outline?null:shape(curl,tail,body)
 ctx.save()
 if(shell)ctx.clip(shell)
 else{ctx.fillStyle=body;ctx.fillRect(-110,-90,220,180)}
 // The dark ridge around the eye of the curl opens into the two long tips.
 shape([-41,-44, 12,-60,42,-4,12,18, 0,28,-13,22,-17,13, -20,7,-14,-2,-6,0,
         -11,2,-12,13,-6,12, 3,12,7,-20,-41,-44],
       [-78,-4, -58,-32,-14,-23,10,-7, 4,-6,-15,1,-22,4, -29,3,-32,0,-35,-3,
         -41,-6,-45,-6,-49,-3, -57,1,-70,-3,-78,-4],
       grad(ctx,[-15,-41],[-1,11],'#002542','#01aeb4','#002345'))
 shape([3,-47, 75,-25,44,63,-6,46, 41,43,41,-16,3,-47],
       [-40,-35, 14,-71,79,-2,22,40, 51,7,26,-36,-40,-35],
       grad(ctx,[28,-36],[21,38],'#ffffbd','#37ffe2','#08c2ad'))
 shape([14,-33, 41,-23,47,5,34,23, 38,3,19,-5,14,-33],
       [-32,-26, -17,-43,24,-32,31,-1, 18,-19,3,-10,-32,-26],
       '#e5fff3')
 shape([-58,-34, -36,-47,-2,-30,1,-11, -13,-25,-32,-35,-58,-34],
       [-73,-19, -46,-45,-18,-39,11,-13, -16,-24,-39,-15,-73,-19],
       grad(ctx,[-60,-30],[-14,-14],'#73f7b6','#baffeb','#02c6c7'))
 shape([-76,-3, -55,-21,-25,-29,-8,-3, -26,-16,-53,-9,-76,-3],
       [-78,34, -58,-1,-31,-18,0,-12, -31,-3,-50,19,-78,34],
       grad(ctx,[-65,0],[-10,-11],'#c6ff89','#23f0ce','#05a6b3'))
 if(heat){
   // Ignite the head from inside the moving outline, leaving a jade tail.
   const g=ctx.createRadialGradient(9,-5,0,9,-5,59+18*burn)
   g.addColorStop(0,'#ffffff');g.addColorStop(.42,'#fffdae')
   g.addColorStop(.79,'#ffdd23');g.addColorStop(1,'#ffc80500')
   ctx.globalAlpha*=heat
   ctx.fillStyle=g;ctx.fillRect(-60,-60,120,120)
 }
 ctx.restore()
 if(shell){ctx.strokeStyle=ink;ctx.lineWidth=5;ctx.stroke(shell)}
 else{ctx.restore();local()}
 glow(ctx,10,-5,85,'#ffcf29',.64*heat)
 glow(ctx,11,-7,38,'#fffff3',heat)
 ctx.restore()
}
module.exports={comet}
