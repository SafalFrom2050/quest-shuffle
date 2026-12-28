// Geometric lighting and ink work, all painted in the local frame of a blade.
const {createCanvas,Path2D}=require('@napi-rs/canvas')
const {drawings,clamp,step,lerp,phase,position}=require('./poses.cjs')
const ink='#190c24',deep='#003752',cyan='#00cfc9',lit='#fffab0'
function point(p,t,v=0){
 // v crosses the face from its upper ridgeline to the shadowed edge.
 let w=(p.length-2)/2,k=0
 if(w===12){t*=2;if(t>1){k=6;t-=1}}
 let a=1-t,s=Math.pow(a,3),j=3*a*a*t,h=3*t*t*a,z=t*t*t
 const axis=(o,off)=>p[k?off+k+o:o]*s+p[off+k+2+o]*j+p[off+k+4+o]*h+p[off+k+6+o]*z
 return [lerp(axis(0,0),axis(0,w),v),lerp(axis(1,0),axis(1,w),v)]
}
function path(p){
 const a=new Path2D(),w=(p.length-2)/2
 a.moveTo(p[0],p[1])
 for(let i=2;i<=w;i+=6)a.bezierCurveTo(...p.slice(i,i+6))
 for(let i=p.length-2;i>w+1;i-=6){
  let s=i===w+6?0:i-6
  a.bezierCurveTo(p[i-2],p[i-1],p[i-4],p[i-3],p[s],p[s+1])
 }
 a.closePath()
 return a
}
function grad(ctx,start,end,...stops){
 const g=ctx.createLinearGradient(...start,...end)
 for(let i=0;i<stops.length;i++){
  let s=stops[i]
  if(Array.isArray(s))g.addColorStop(...s)
  else g.addColorStop(i/(stops.length-1),s)
 }
 return g
}
function shade(ctx,p){
 let base=path(p)
 function band(col,t0,t1,top,bottom){
   const get=(s,k)=>typeof s==='function'?s(k):s
   const n=Math.max(10,Math.ceil((t1-t0)*(p.length===14?36:58)))
   ctx.beginPath()
   for(let i=0;i<=n;i++){
     let k=i/n,pt=point(p,lerp(t0,t1,k),get(top,k))
     if(i===0)ctx.moveTo(...pt);else ctx.lineTo(...pt)
   }
   for(let i=n;i>=0;i--){let k=i/n;ctx.lineTo(...point(p,lerp(t0,t1,k),get(bottom,k)))}
   ctx.closePath();ctx.fillStyle=col;ctx.fill()
 }
 return band
}
function subtip(p,dx,dy,amount=.4){
 const x=p[0]+dx,y=p[1]+dy
 const a=point(p,.13, .45),b=point(p,.24,.5),end=point(p,amount,.66)
 const c=point(p,.125,1.02),d=point(p,.27,1)
 return [x,y,...a,...b,...end,...c,...d,...end]
}
function facet(ctx,p,style,glint){
 const a=point(p,0),b=point(p,1),c=point(p,.5,.5),s=shade(ctx,p),ri=path(p)
 const G=(...colors)=>grad(ctx,a,b,...colors),H=(...colors)=>grad(ctx,point(p,.15,.02),point(p,.94,.55),...colors)
 ctx.fillStyle=G('#006777','#004063','#002646');ctx.fill(ri)
 ctx.save();ctx.clip(ri)
 const sin=k=>Math.sin(Math.PI*k)
 switch(style){
 case 'j':
   s(G('#099191','#006781','#003955'),0,1,-.04,t=>.74+.17*sin(t))
   s(G('#00aebb','#05d5c6','#05c4bd','#01848e'),0,1,-.04,t=>.2+.56*sin(t)**.64)
   s(grad(ctx,[165,276],[341,391],'#018f9e','#5dffeb','#07dcc6','#45ffe6'),.025,.88,-.04,t=>.28+.25*Math.sin(t*6+.4)-.13*t)
   s(G('#129dad','#0cd8c7','#52f6b4'),.1,.8,t=>.15+.29*sin(t),t=>.15+.29*sin(t)+.25*sin(t))
   s(H('#008ba9','#87ffe1','#c3ffbd','#25ecc9'),.14,.99,-.015,t=>.28*sin(t)**.6)
   s(grad(ctx,[155,298],[296,372],'#acfff2','#fffef3','#edffd1'),.13,.68,-.02,t=>.166*sin(t)**2)
   s(G('#9dfdc2','#09faeb','#c0ffea'),.53,.986,t=>.12+.14*sin(t),t=>.12+.17*sin(t)+.115*Math.sin(t*Math.PI)**5)
   s('#009a91',.01,.45,t=>.73+.15*sin(t),t=>.73+.15*sin(t)+.15*sin(t)**2)
   s(grad(ctx,[193,264],[197,394],'#00d9cc','#62fcdf','#00b8ad'),.015,.505,t=>.34+.17*sin(t),t=>.34+.17*sin(t)+.24*sin(t))
   s('#acffdf',.05,.36,t=>.25+.3*t,t=>.25+.3*t+.18*sin(t)**2)
   break
 case 'c':
   s(H('#17c5bc','#007d89','#096d82'),0,1,-.04,t=>.8-.07*sin(t))
   s(G('#12acae','#43eac9','#00ada7'),0,1,-.04,t=>.75-.28*sin(t))
   s(G('#46f8de','#18dfcc','#4ff6b1'),0,.78,-.02,t=>.41+.26*Math.sin(4.6*t))
   s(G('#69e992','#43e7c5','#17c6a6'),.4,1,-.02,t=>.01+.67*t)
   s(G('#f7ffb3','#61f498','#82ff8b'),.46,1,t=>.24*Math.sin(3.7*t)+t*.34,t=>.24*Math.sin(3.7*t)+t*.34+.44*Math.pow(sin(t),.92))
   s(G('#fffeb7','#c4ffd7','#4ef9d4'),0,.54,-.04,t=>.12+.14*sin(t)-.12*t)
   s(G('#ffe370','#ffffee','#effff1'),.05,.47,t=>.06+.22*t,t=>.06+.22*t+.22*sin(t))
   s('#fffeb1',0,.26,-.02,t=>.22*(1-t))
   break
 case 'd':case 'e':
   s(G('#006771','#00889c','#00576d'),0,.975,-.045,t=>.78+.1*sin(t))
   s(G('#28f5de','#01c6c8','#03bdb9','#00838c'),0,1,-.03,t=>.68+.075*Math.sin(5*t))
   s(H('#2bffdd','#00e3d2','#05dcd0','#0aa5b8'),.01,.72,-.02,t=>.18+.345*sin(t)**.83+.08*Math.cos(3*t))
   s(H('#fff99b','#98ffdf','#06d2cb'),0,.58,-.025,t=>.075+.19*sin(t)+.07*(1-t))
   s(G('#ffffc6','#fffde7','#bbfff3'),.047,style==='d'?.37:.53,t=>.05+.17*t,t=>.05+.17*t+.17*sin(t)**1.25)
   s(lit,0,.19,-.025,t=>.21*(1-t))
   if(style==='d')s(G('#00a2a3','#04bbb6','#08e0c3'),.38,.97,t=>.003+.45*t,t=>.003+.45*t+.29*sin(t))
   break
 case 'b':
   s(G('#00a6a0','#004b76','#004264'),0,1,-.03,t=>.85-.09*sin(t))
   s(G('#77ebad','#13d7b3','#00b9ab'),0,1,-.03,t=>.54+.23*sin(t))
   s(G('#f9ff93','#4eea94','#4bffa8'),0,1,t=>.33*Math.sin(4*t)+.76*t,t=>.33*Math.sin(4*t)+.76*t+.31*sin(t))
   s(G('#fffa99','#eeffbd','#58ffce'),0,.77,t=>.28*t-.02,t=>.28*t+.21*sin(t))
   break
 default:
   s(G('#00b6b8','#009498','#004064'),0,1,-.04,.8)
   s(G('#caff84','#3bf2a4','#0cc5b3'),0,.925,-.04,t=>.73*(1-t))
 }
 if(glint>-.08&&glint<1.08){
   let a=Math.max(.01,glint-.085),b=Math.min(.995,glint+.085)
   if(b>a){
    s('rgba(227,255,252,0.42)',a,b,t=>.51-.43*t,t=>.53-.43*t+.13*sin(t))
    s('rgba(255,255,225,0.77)',a,b,t=>.36-.22*t,t=>.36-.22*t+.055*sin(t))
   }
 }
 ctx.restore()
}
function vanes(ctx,o,t,q,night){
 let parts=[],f=o.fork
 const add=(key,dx,dy)=>{
   let shape=o[key]
   if(Math.hypot(dx,dy)>4){
     let flag=subtip(shape,dx,dy,key==='d'?.32:.45)
     parts.push([flag,'small',key])
   }
   parts.push([shape,key,key])
 }
 add('j',0,0);add('b',0,0);add('c',f[2],f[3]);add('d',f[0],f[1]);add('e',f[4],f[5])
 ctx.save();ctx.lineJoin='round';ctx.lineCap='round'
 for(let pass of [0,1]){
   ctx.save();if(pass===0)ctx.translate(0,5)
   ctx.lineWidth=pass?12:13;ctx.strokeStyle=pass?ink:night?'#001020':'#d65b14'
   if(!pass)ctx.globalAlpha*=.54
   for(let [p] of parts){ctx.stroke(path(p))}
   ctx.restore()
 }
 const z=t>180?(t-229)/31:t<41?(t+8)/31:(t-52)/29
 for(let [p,key,parent] of parts){
   let v={j:.29,d:0,e:-.17,c:-.27,b:.08}[key]??-2
   facet(ctx,p,key,z+v)
 }
 ctx.restore()
}
module.exports={point,path,grad,vanes,ink}
if(require.main===module){
 let fs=require('node:fs')
 for(let t of [0,6,12,19,42,48,85,210,225]){
  const c=createCanvas(512,512),ctx=c.getContext('2d')
  ctx.fillStyle='#ffab15';ctx.fillRect(0,0,512,512)
  const v=position(t);vanes(ctx,v,t,phase(t),false)
  let [x,y,r]=v.star;ctx.fillStyle='yellow';ctx.strokeStyle=ink;ctx.lineWidth=4;ctx.beginPath()
  ctx.moveTo(x,y-r);ctx.lineTo(x+r*.4,y-r*.4);ctx.lineTo(x+r,y);ctx.lineTo(x+r*.4,y+r*.4);ctx.lineTo(x,y+r);ctx.lineTo(x-r*.4,y+r*.4);ctx.lineTo(x-r,y);ctx.lineTo(x-r*.4,y-r*.4);ctx.closePath();ctx.fill();ctx.stroke()
  fs.writeFileSync('qa/j'+t+'.png',c.toBuffer('image/png'))
 }
}
