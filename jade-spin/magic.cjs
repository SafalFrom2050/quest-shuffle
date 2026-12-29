const {step,clamp,lerp,phase,release}=require('./poses.cjs')
const {point,ink}=require('./jade.cjs')
const {duration,recoil}=require('./timing.cjs')
const {mark}=require('./midnight.cjs')
const {PI,sin,cos,pow}=Math,TAU=2*PI,rad=PI/180
function at(a,r,x=256,y=256){return [x+cos(a)*r,y+sin(a)*r]}
function path(ctx,pts,col,stroke=null,w=1){
 ctx.beginPath()
 for(let i=0;i<pts.length;i++){
  const [x,y]=pts[i]
  if(!i)ctx.moveTo(x,y);else ctx.lineTo(x,y)
 }
 ctx.closePath()
 if(col){ctx.fillStyle=col;ctx.fill()}
 if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke()}
}
function line(ctx,pts,width,col){
 ctx.beginPath()
 for(let i=0;i<pts.length;i++)ctx[i?'lineTo':'moveTo'](...pts[i])
 ctx.strokeStyle=col;ctx.lineWidth=width;ctx.stroke()
}
function arc(ctx,r,a,b,w,c,x=256,y=256){
 if(r<=.01||b-a<.001||w<.01)return
 ctx.beginPath();ctx.arc(x,y,r,a,b)
 ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke()
}
function glow(ctx,x,y,r,color,k){
 if(r<1||k<.004)return
 let g=ctx.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,color);g.addColorStop(.18,color+'c2')
 g.addColorStop(.5,color+'45');g.addColorStop(.75,color+'10');g.addColorStop(1,color+'00')
 ctx.save();ctx.globalAlpha*=clamp(k);ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.restore()
}
function spark(ctx,x,y,r,a=0,col='#fffdea',halo=0,thin=.21){
 if(r<.55)return
 ctx.save();ctx.translate(x,y);ctx.rotate(a)
 if(halo>0)glow(ctx,0,0,r*2.3,'#fff591',halo)
 let v=r*thin
 ctx.beginPath();ctx.moveTo(0,-r)
 ctx.quadraticCurveTo(v*.61,-v*.61,r*.81,0)
 ctx.quadraticCurveTo(v*.61,v*.61,0,r)
 ctx.quadraticCurveTo(-v*.61,v*.61,-r*.81,0)
 ctx.quadraticCurveTo(-v*.61,-v*.61,0,-r)
 ctx.closePath();ctx.fillStyle=col;ctx.fill()
 if(r>5){ctx.fillStyle='#ffffef';ctx.beginPath();ctx.arc(0,0,r*.13,0,TAU);ctx.fill()}
 ctx.restore()
}
function orb(ctx,x,y,r,col,stroke=null,w=1){
 if(r<=.15)return
 ctx.beginPath();ctx.arc(x,y,r,0,TAU)
 if(col){ctx.fillStyle=col;ctx.fill()}
 if(stroke){ctx.lineWidth=w;ctx.strokeStyle=stroke;ctx.stroke()}
}
function gem(ctx,x,y,r,a,shine=.1){
 if(r<=.1)return
 ctx.save()
 glow(ctx,x,y,r*3.2,'#ffcf2c',.10+.29*shine)
 ctx.translate(x,y);ctx.rotate(a)
 ctx.lineJoin='round'
 let pts=[]
 for(let j=0;j<8;j++)pts.push(at(Math.PI*j/4,r*(j%2?.415:1),0,0))
 const colors=['#a1480b','#da7411','#b54c08','#e0800c','#ffd027','#ffb006','#ffcd1c','#ffe769']
 let w=Math.min(5.5,r*.105)
 ctx.save();ctx.translate(0,2.4);path(ctx,pts,'#4b162644','#4b162644',w*1.48);ctx.restore()
 path(ctx,pts,'#ffca05',ink,w*1.55)
 for(let j=0;j<8;j++)path(ctx,[pts[j],pts[(j+1)%8],[0,0]],colors[j])
 for(let j=0;j<4;j++){
   let v=pts[j*2],a=pts[(j*2+1)%8],b=pts[(j*2+7)%8]
   path(ctx,[v,[a[0]*.28,a[1]*.28],[b[0]*.28,b[1]*.28]],'#ffdf51')
 }
 path(ctx,pts,null,ink,w*.67)
 const h=r*(.68+.2*shine),v=r*.069
 path(ctx,[[h,0],[v,v],[0,h],[-v,v],[-h,0],[-v,-v],[0,-h],[v,-v]],'#fffde4')
 ctx.restore()
}
function backing(ctx,night){
 const g=ctx.createRadialGradient(256,256,0,256,256,256)
 let stops=night?['#0e4858','#0c374e','#0a203b','#0a1124','#090a1c']:['#ffc408','#ffac06','#ff820d','#ff522d','#fb3054']
 ;[0,.35,.61,.82,1].forEach((s,i)=>g.addColorStop(s,stops[i]))
 ctx.fillStyle=g;ctx.fillRect(0,0,512,512)
}
function param(arr,s){
 let i=Math.min(arr.length-2,Math.max(0,Math.floor(s+2)))
 const t=clamp(s+2-i),a=arr[i],b=arr[i+1],l=arr[Math.max(0,i-1)],r=arr[Math.min(arr.length-1,i+2)]
 return a+(b-a)*t*t*(3-2*t)+.5*t*(1-t)*((b-l)*(1-t)-(r-a)*t)
}
// Original orbit centers in polar coordinates, then length, half-width and tilt.
// Columns follow the same seven winding positions (-2 through 4) as the vanes.
const ephem=[
 [[28,33,19,-5,-25,-75,-132],[230,233,232,231,229,223,232],[21,26,50,92,90,132,151],[5,5,5,6.5,6.5,6.5,7],[7,4,9,1,-2,0,8]],
 [[177,182,165,144,112,80,25],[205,206,210,204,227,220,243],[0,0,0,0,11,16,30],[7,7.5,9,8,7,8,8],[0,0,0,0,0,0,-7]],
 [[-50,-60,-78,-92,-138,-175,-238],[145,146,149,141,169,211,237],[0,0,48,31,59,78,84],[0,0,5,4,6,7,6],[0,0,6,15,11,9,5]]
]
const endOrbit=[[-12,218,59,12,34],[198,196,0,5,0],[-36,223,0,5,0]]
function orbitParams(t,i){
 const E=ephem[i]
 if(t<150){
   const [a,r,len,size,tilt]=E.map(seq=>param(seq,phase(t)))
   const gather=step(84,89,t)
   return [(a-54*gather)*rad,r*(1-gather),len*(1-gather),size*(1-gather),tilt*rad]
 }
 const bloom=step(203,recoil,t)
 const [a,r,len,size,tilt]=E.map((seq,j)=>{
   // Match the central difference used by param at the start of the loop.
   const speed=(seq[3]-seq[1])/12
   return release(t,endOrbit[i][j],seq[2],speed)
 })
 return [(a-32*(1-bloom))*rad,r*bloom,len*bloom,size*bloom,tilt*rad]
}
function orbits(ctx,t,night,front,fitted=false){
 if(t>=89&&t<=203)return
 for(let i=2;i>=0;--i){
   const [a,r,len,size,tilt,hole]=(fitted&&mark(t,i))||orbitParams(t,i)
   if(size<.1)continue
   const [x,y]=at(a,r),h=len/(2*r)
   const twinkle=pow(.5+.5*cos((t+(i+1)*14)*TAU*6/duration),4)
   ctx.save()
   ctx.translate(x,y);ctx.rotate(a+tilt)
   if(front){
     // A highlight stays on the metal even when the spin reverses.
     const p=at(-h*.62,r+size*.28,-r,0)
     if(!hole)spark(ctx,...p,Math.min(size*1.2,9)*twinkle,-a-tilt,'#fffef2',.45)
   }else{
     glow(ctx,0,0,size*3,'#ffcd24',night?.27:.1)
     const edge=Math.min(4,size*.5)
     if(h>.003){
       arc(ctx,r,-h,h,2*(size+edge),ink,-r,0)
       arc(ctx,r,-h,h,2*size,'#ffac07',-r,0)
       arc(ctx,r+size*.17,-h,h,1.36*size,'#ffe648',-r,0)
       arc(ctx,r+size*.39,-h*.93,h*.65,.46*size,'#fffbc6',-r,0)
       if(hole)arc(ctx,r,-h*.74,h*.74,hole,ink,-r,0)
     }else{
       orb(ctx,0,0,size,'#ffcb17',ink,edge)
       orb(ctx,0,0,.32*size,i===1&&size>6?ink:'#fffbd5')
     }
   }
   ctx.restore()
   if(front&&i===0&&t>203){
     // The dot moves with the stem until the held punctuation swings away.
     const u=step(203,recoil,t),v=step(duration-10,duration-2,t),rr=12*u*(1-v)
     const [xx,yy]=at(lerp(-.45,.11,u)+.36*v,196*u+30*v)
     orb(ctx,xx,yy,rr,'#ffb20c',ink,rr*.44)
     orb(ctx,xx-rr*.14,yy-rr*.18,rr*.62,'#ffef55')
     spark(ctx,xx,yy,rr*(.32+.56*twinkle),.08,'#fffedb',.25)
   }
 }
}
function polish(ctx,o,t){
 const beats=[['d',2,20],['c',10,27],['j',30,56],['e',44,61],['d',56,79],['j',68,82],['c',198,222],['d',duration-17,duration+4]]
 for(let [id,a,b] of beats){
   let k=(t-a)/(b-a)
   if(t<4&&b>duration)k=(t+duration-a)/(b-a)
   if(k<=0||k>=1)continue
   let [x,y]=point(o[id],lerp(.10,.71,k),.135)
   let f=Math.pow(sin(PI*k),1.4)
   spark(ctx,x,y,12*f,k*.85-.55,'#ffffff',.46)
   spark(ctx,x-15,y-5,4*f,-.1,'#fffdc3')
 }
}
module.exports={at,path,line,arc,glow,spark,orb,gem,backing,orbits,polish}
