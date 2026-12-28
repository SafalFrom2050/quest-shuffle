const {curve,step,clamp,lerp,phase}=require('./poses.cjs')
const {grad,point,ink}=require('./jade.cjs')
const {PI,sin,cos,abs,pow}=Math,TAU=2*PI,rad=PI/180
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
 const colors=['#e66b00','#ffca08','#ea8704','#ffa806','#ffe975','#ffb30b','#ffcd1c','#ffe769']
 let w=Math.max(.9,Math.min(3.5,r*.141)+r*.015)
 ctx.save();ctx.translate(0,2.4);path(ctx,pts,'#4b162644','#4b162644',w*1.48);ctx.restore()
 path(ctx,pts,'#ffca05',ink,w*1.55)
 for(let j=0;j<8;j++)path(ctx,[pts[j],pts[(j+1)%8],[0,0]],colors[j])
 for(let j=0;j<4;j++){
   let v=pts[j*2],a=pts[(j*2+1)%8],b=pts[(j*2+7)%8]
   path(ctx,[v,[a[0]*.28,a[1]*.28],[b[0]*.28,b[1]*.28]],j<2?'#ffdc36':'#fff5aa')
 }
 path(ctx,pts,null,ink,w*.67)
 spark(ctx,0,0,r*(.38+.24*shine),0,'#fffef4',.08,.27)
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
// Angles, orbital radii, arc lengths and jewel weights at each winding position.
const ephem=[
 [[29,35,18,-6,-24,-79,-133],[231,230,234,232,228,219,218],[27,36,59,94,90,128,147],[1,1,1,1,1,1,1]],
 [[177,181,165,146,112,80,25],[205,205,211,204,226,221,216],[0,0,0,0,10,15,46],[1,1,1,1,.96,.98,1]],
 [[-49,-57,-85,-98,-132,-179,-219],[145,148,154,154,210,213,221],[28,32,46,54,62,88,76],[0,.12,.94,.82,.98,1,1]]
]
const endOrbit=[[-12.5,211,66,1],[193,194,1,.77],[-38,219,1,.74]]
function heading(t){return -1+2*(step(16,22,t)*step(51,45,t)+step(157,190,t)*step(212,201,t))}
function orbitParams(t,i){
 if(t<0)t+=237
 let end=t>150,E=ephem[i],q=phase(t)
 let a,r,span,w
 if(!end)[a,r,span,w]=E.map(seq=>param(seq,q))
 else {
  let k=step(217,237,t)
  ;[a,r,span,w]=E.map((seq,j)=>lerp(endOrbit[i][j],seq[2],k))
  if(i===2)a+=-4*sin(k*PI)
 }
 let gather=step(78+i*.54,89+i*.34,t),bloom=step(193+i*1.7,210+i,t)
 if(end){
   a+=(-106-20*i)*(1-bloom);r*=.09+.91*bloom;w*=bloom;span*=bloom
 }else {
   a-=gather*104;r=lerp(r,7,gather);span*=1-gather;w*=1-step(.63,1,gather)
 }
 return [a*rad,r,span,clamp(w)]
}
function orbits(ctx,t,night,front){
 if(t>93&&t<192)return
 for(let i=2;i>=0;--i){
   const [a,r,span,w]=orbitParams(t,i)
   if(w<.015)continue
   let bounce=t>150?step(198,209,t)*step(234,215,t):0
   let h=span/(2*Math.max(10,r)),size=(i===1?8.6:i===2?6.6:7.15+3.3*bounce)*w
   const head=a+h*heading(t),[x,y]=at(head,r)
   ctx.save()
   if(i===0&&bounce){ctx.translate(462,210);ctx.rotate(.55*bounce);ctx.translate(-462,-210)}
   if(!front){
    ctx.save();ctx.globalAlpha*=w
    // Traces sample the same orbit at earlier instants. Tiny detours drift away with age.
    let train=[]
    for(let j=0;j<10;j++){
      let age=j*.71,[b,rr,len,alpha]=orbitParams(t-age,i)
      if(alpha<.08||t-age<191&&t>190)break
      let u=at(b-heading(t-age)*len/(2*Math.max(rr,1)),rr)
      train.push(u)
      if(j<2)continue
      let px=u[0]+sin(6*j+i)*2*j,py=u[1]+cos(2.7*j+i)*j*1.8
      let scale=w*(1-j/11)*(.74+.26*sin(TAU*t/19.75+i+j))
      if(j%3===0)spark(ctx,px,py,scale*11,sin(t*TAU/79)*.4,'#fff2a2',.24)
      else orb(ctx,px,py,3.6*scale,j%2?'#fff49a':'#ffcd30')
    }
    if(train.length>1)for(let j=1;j<train.length;j++){
      line(ctx,train.slice(j-1,j+1),w*(10-j)*.94,'#ffc52c50')
      line(ctx,train.slice(j-1,j+1),w*(10-j)*.35,'#fffbd781')
    }
    glow(ctx,x,y,34,'#ffcf29',.35)
    if(h>.004){
      arc(ctx,r,a-h,a+h,2*size+7*w,ink)
      arc(ctx,r,a-h,a+h,2*size,'#ffac07')
      arc(ctx,r+size*.34,a-h,a+h,1.24*size,'#ffe648')
      arc(ctx,r+size*.48,a-h*.82,a+h*.76,.45*size,'#fffbc6')
    }else{
      orb(ctx,x,y,size,'#ffcb17',ink,5*w)
      orb(ctx,x-size*.13,y-size*.16,i===1?size*.35:size*.39,i===1?ink:'#fffece')
    }
    ctx.restore()
   }else {
    let twinkle=pow(.5+.5*cos((t+(i+1)*14)*TAU/39.5),4)
    if(i!==1||twinkle>.08)spark(ctx,x,y,w*(4+twinkle*12)*(i===1?.84:1),a*.27,'#fffee4',.28+twinkle*.22)
   }
   ctx.restore()
    if(front&&i===0&&t>=190){
     // One returning star settles as the dot of the exclamation mark.
     let u=step(190,210,t),s=step(216,232,t),aa=lerp(-2.15,.099,u)+.35*s
     let [xx,yy]=at(aa,lerp(42,189,u)+12*s)
     let rr=13.1*(1-s)*step(190,196,t)
     glow(ctx,xx,yy,rr*3,'#ffe759',.64)
     orb(ctx,xx,yy,rr,'#ffbd0c',ink,rr*.38)
     orb(ctx,xx-rr*.17,yy-rr*.24,rr*.54,'#ffe849')
     spark(ctx,xx,yy,rr*(.82+1.08*(1-u)),.08,'#fffee8',.48)
    }
 }
}
function polish(ctx,o,t){
 const beats=[['d',2,20],['c',10,27],['j',30,56],['e',44,61],['d',56,79],['j',68,82],['c',198,222],['d',220,241]]
 for(let [id,a,b] of beats){
   let k=(t-a)/(b-a)
   if(t<4&&b>237)k=(t+237-a)/(b-a)
   if(k<=0||k>=1)continue
   let [x,y]=point(o[id],lerp(.10,.71,k),.135)
   let f=Math.pow(sin(PI*k),1.4)
   spark(ctx,x,y,18*f,k*.85-.55,'#ffffff',.68)
   spark(ctx,x-15,y-5,7*f,-.1,'#fffdc3')
 }
}
module.exports={at,path,line,arc,glow,spark,orb,gem,backing,orbits,polish}
