// Shared paint and lighting for Quest. The original studies also use
// the recolored Midnight brush and the longer comet timeline below.
const {Path2D} = require('@napi-rs/canvas')
const {draw} = require('../animate.cjs')
const {exposures} = require('../timing.cjs')
const {glow,orb,spark} = require('../magic.cjs')
const {grad} = require('../jade.cjs')
const {rays} = require('../burst.cjs')
const {sin,cos,PI,max,min}=Math, turn=2*PI
const themes=[
 {name:'Pocket Planet',slug:'planet',ink:'190c36',field:'562685 311862 210f47 140c34 100a25',
  jade:'16082e 301453 552291 7333c5 9349ea ab61ff c487ff dfa5ff ffd4ff fff6ff ffffff',
  punctuation:'ff8168 ffc555 fff7b8',haze:'bc68ff'},
 {name:'Jade Dragon',slug:'dragon',ink:'061e23',field:'0c573a 073e32 042c26 031e20 03171b',
  jade:'051726 00342f 005342 007652 08a961 13c671 47e984 89fa90 d0ff82 fff5a6 fffff0',
  punctuation:'efa12b ffe35e fffeca',haze:'3ee784'},
 {name:'Sun Phoenix',slug:'phoenix',ink:'280e22',field:'8f2b30 691d2c 491429 310f26 210b1e',
  jade:'2f082b 6e1233 b82033 e63027 ff550e ff8612 ffb620 ffdd52 fffe91 ffffda fffffc',
  punctuation:'06cde8 78fbff f3ffff',haze:'ff7023'},
 {name:'Tidal Koi',slug:'koi',ink:'061634',field:'074b98 0b377a 082454 061841 061330',
  jade:'061a43 072677 0044ad 0563d7 0096fc 16bdff 6bdbff a9f4ff e2ffff f7ffff ffffff',
  punctuation:'ff4721 ff8e22 fff6a8',haze:'21b7ff'}
]
function interp(a,b,t){return a+(b-a)*t}
function ease(a,b,t){let n=max(0,min(1,(t-a)/(b-a)));return n*n*(3-2*n)}
const keys=[0,45,73,103,128,151,174,199,222,242,255]
const bg='0e4858 0c374e 0a203b 0a1124 090a1c'.split(' ')
const orbit=['ffac07 ffcd24 ffcb17 ffb20c ffb30a ffcf28 fff278','ffe648 ffef55','fffbc6 fffbd5 fffedb fffdd6'].map(s=>s.split(' '))
function rgba(hex){return [0,2,4].map(i=>parseInt(hex.slice(i,i+2),16))}
function hex(rgb){return rgb.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('')}
function recolor(th){
 const colors=th.jade.split(' ').map(rgba),map=new Map()
 function assign(names,ink){for(const k of names)map.set(k,ink)}
 th.field.split(' ').forEach((v,i)=>map.set(bg[i],v))
 th.punctuation.split(' ').forEach((v,i)=>assign(orbit[i],v))
 map.set('190c24',th.ink)
 function base(k){
  if(map.has(k))return map.get(k)
  const [r,g,b]=rgba(k)
  // Map only the jade material. The star keeps Quest's gold on every cast.
  if(g>=r&&b>=r*.44 || g>=230&&b>=110&&r>=205&&r<255){
   let l=min(255,r*.19+g*.648+b*.162+max(0,g-b-18)*.24)
   let i=0
   while(i<keys.length-2&&l>=keys[i+1])i++
   const a=colors[i],z=colors[i+1]
   const n=(l-keys[i])/(keys[i+1]-keys[i])
   const v=hex(a.map((q,j)=>interp(q,z[j],n)))
   map.set(k,v);return v
  }
  return k
 }
 return s=>(typeof s==='string'&&s[0]==='#')?'#'+base(s.slice(1,7))+s.slice(7):s
}
function brush(ctx,th){
 const color=recolor(th),cache=new Map()
 return new Proxy(ctx,{
  get(x,k){
   if(cache.has(k))return cache.get(k)
   const target=x[k];if(typeof target!=='function')return target
   let fn=target.bind(x)
   if(k==='createLinearGradient'||k==='createRadialGradient'){
    fn=(...args)=>{
      const g=target.apply(x,args),add=g.addColorStop.bind(g)
      g.addColorStop=(t,z)=>add(t,color(z))
      return g
    }
   }
   cache.set(k,fn);return fn
  },
  set(x,k,v){x[k]=(k==='fillStyle'||k==='strokeStyle')?color(v):v;return true}
 })
}
function path(c,s,fill,ink,w=4){
 const p=typeof s==='string'?new Path2D(s):s
 if(ink){c.strokeStyle=ink;c.lineWidth=w;c.stroke(p)}
 if(fill){c.fillStyle=fill;c.fill(p)}
 return p
}
function poly(c,pts,fill,ink,w){
 const p=new Path2D();p.moveTo(...pts[0])
 for(let h=1;h<pts.length;h++)p.lineTo(...pts[h])
 p.closePath()
 return path(c,p,fill,ink,w)
}
function shine(c,x,y,z,colors){
 const g=c.createRadialGradient(x,y,0,x,y,z)
 for(let i=0;i<colors.length;i++)g.addColorStop(i/(colors.length-1),colors[i])
 return g
}
function ring(c,x,y,w,h,color,sw,a=0,b=turn){
 c.beginPath();c.ellipse(x,y,w,h,0,a,b);c.strokeStyle=color;c.lineWidth=sw;c.stroke()
}
function spin(c,a,r,col,sz=3){
 orb(c,cos(a)*r,sin(a)*r,sz,col)
}
function flares(c,u,color,n=9){
 const k=ease(0,.26,u)*ease(1,.72,u)
 for(let i=0;i<n;i++){
  const a=i*2.399+.5+.62*u, d=(147+((i*17)%73))*k
  const q=(1+sin(i*2.7+u*10))*.5
  if(i%3===1)spark(c,cos(a)*d,sin(a)*d,(7+14*q)*k,a*.32,color,.35)
  else spin(c,a,d,color,(1.6+3*q)*k)
 }
}
function mote(c,x,y,r){
 glow(c,x,y,2.7*r,'#ffd24e',.65)
 orb(c,x,y,r,shine(c,x-r*.25,y-r*.4,r*1.35,['#ffffff','#fff695','#ffc72a','#ff7812']),'#411034',3)
 orb(c,x-r*.29,y-r*.39,r*.22,'#ffffef')
}
const clock=[...exposures.slice(0,22),...Array.from({length:16},(_,i)=>({u:(i+1)/17,cs:6})),...exposures.slice(22)]
function paint(canvas,th,frame,G){
 const c=canvas.getContext('2d'),s=canvas.width/512
 c.save();c.scale(s,s);c.clearRect(0,0,512,512)
 if(frame.t!==undefined){
  draw(brush(c,th),frame.t,true);c.restore();return
 }
 const {u}=frame
 const {backing}=require('../magic.cjs')
 c.lineCap='round';c.lineJoin='round'
 c.beginPath();c.arc(256,256,255.9,0,turn);c.clip()
 backing(brush(c,th),true)
 c.translate(256,256)
 const a=ease(0,.35,u)*ease(1,.68,u),sz=.09+.91*a
 glow(c,0,0,112+165*a,'#'+th.haze,.08+.34*a)
 const l=ease(0,.22,u)*ease(1,.8,u)
 if(l<1){
  c.save();c.translate(-256,-256);c.globalAlpha=1-l
  rays(brush(c,th),126+6*u,true);c.restore()
 }
 flares(c,u,'#'+th.punctuation.split(' ')[1])
 c.save();c.scale(sz,sz);c.globalAlpha=min(1,2.25*l)
 G[th.slug](c,u)
 c.restore()
 const blink=1-l
 if(blink>.001){c.globalAlpha=blink;mote(c,0,0,15+8*blink)}
 c.restore()
}
module.exports={paint,themes,clock,grad,glow,spark,orb,poly,ring,path,shine,ease,spin,mote,interp,turn,flares,brush}
