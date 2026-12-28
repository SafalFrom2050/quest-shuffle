// Jade Spin II | A 2.37 s continuous loop. All times are in hundredths of a second.
const fs=require('node:fs')
const {createCanvas}=require('@napi-rs/canvas')
const {curve,clamp,step,lerp,phase,position}=require('./poses.cjs')
const {point,grad,vanes,ink}=require('./jade.cjs')
const {at,path,line,arc,glow,spark,orb,gem,backing,orbits,polish}=require('./magic.cjs')
const {PI,sin,cos,abs,pow}=Math,TAU=PI*2
const exposures=Array.from({length:118},(_,i)=>({t:i*2,cs:i===117?3:2}))
const yellow='#ffcb27',lemon='#fff99c',mint='#8affed',pearl='#fffef4'
const band=(a,b,c,d,t)=>step(a,b,t)*step(d,c,t)
function pulse(ctx,t,night){
 // Two waves of light. The first releases the star, the second brings the crest back.
 const a=step(80,98,t),b=step(165,192,t),c=step(184,204,t)
 let flash=band(81,94,96,113,t)*.62+band(179,196,198,211,t)*.74
 let core=band(76,87,114,143,t)*.47+band(155,170,193,211,t)*.39
 if(core>0)glow(ctx,256,256,226,night?'#14dfd6':'#fff162',core)
 if(flash>0){
   glow(ctx,256,256,360*flash+108,night?'#81ffee':'#ffffb9',flash)
   glow(ctx,256,256,210*flash+45,'#ffffce',flash*.81)
 }
 function ripple(r,w,alpha,angle,n){
  if(r<=2||alpha<.01)return
  ctx.save();ctx.globalAlpha*=alpha
  let len=TAU/n
  arc(ctx,r,0,TAU,w+7,ink+'98')
  arc(ctx,r,0,TAU,w+3,night?'#00b7bc':'#008590')
  arc(ctx,r+w*.11,0,TAU,.65*w,night?'#50fddd':'#66ffe4')
  arc(ctx,r+w*.34,0,TAU,.16*w+1.2,'#c3fff3')
  for(let i=0;i<n;i++){
    let u=angle+i*len
    arc(ctx,r,u,u+.54*len,.28*w+1.3,pearl)
    arc(ctx,r+w*.65+7,u+.07,u+len*.79,2.1,lemon)
    spark(ctx,...at(u+.49*len,r),9+w*.58,u*.4,pearl,.7)
  }
  ctx.restore()
 }
 ripple(18+272*a,lerp(12,2,a),band(81,88,93,99,t),-a*1.65,3)
 ripple(8+285*step(99,123,t),lerp(9,2,step(99,123,t)),band(101,107,116,123,t)*.73,t*.072,3)
 ripple(27+255*b,lerp(19,3.5,b),band(166,173,187,194,t),-b*1.87,4)
 ripple(31+255*c,lerp(8,1,c),band(186,192,198,204,t)*.93,-.98*c,3)
}
function seal(ctx,t,night){
 // An orbit assembled from light. All of the small diamonds rotate on the same clock.
 let u=band(149,170,184,200,t)
 if(!u)return
 let angle=(t-157)*.045-1.17
 let r=47+125*step(148,177,t)+114*step(182,205,t)
 ctx.save();ctx.globalAlpha*=u
 const color=night?'#fff081':'#fff6a5',second=night?'#69fbe5':'#fffdeb'
 for(let i=0;i<4;i++){
   let a=angle+i*PI/2,bl=a+(PI/2-.12)*step(150,172,t)
   if(bl>a){
    arc(ctx,r,a,bl,2.6,color)
    arc(ctx,r+7,a+.07,bl-.07,1.8,second)
    arc(ctx,r*.80,a-angle*1.67,bl-angle*1.67-.14,2.6,second)
   }
   let middle=a+PI/4
   ctx.save();ctx.translate(...at(middle,r));ctx.rotate(middle)
   path(ctx,[[18,0],[0,-9],[-18,0],[0,9]],night?'#086075':'#f88417',color,2.8)
   path(ctx,[[9,0],[0,-4],[-9,0],[0,4]],lemon)
   ctx.restore()
   spark(ctx,...at(a-.06,r),14,a,pearl,.6)
   for(let j=0;j<3;j++){
    let theta=a-angle*1.67+j*.105
    let R=r*.8
    line(ctx,[at(theta,R-5),at(theta,R+5)],2.35,lemon)
   }
 }
 ctx.restore()
}
function meteors(ctx,t,night){
 // A comet's tail is its past path. The launch speeds are fixed so every loop matches.
 for(let group=0;group<3;group++){
  const when=[99,119,139][group],num=[5,5,4][group],angle=[-.92,-.37,.17][group]
  for(let n=0;n<num;n++){
   let offset=sin(n*121.3+group*.72)
   let age=t-when-2.8*offset,duration=30+offset*4
   if(age<0||age>=duration)continue
   let u=age/duration,opacity=band(.02,.26,.73,1,u)
   let dir=angle+n*TAU/num
   let pos=k=>at(dir+(.19+.12*offset)*k,15+282*(k*.72+k*k*.28))
   let trail=[],head=pos(u)
   for(let i=0;i<=12;i++)trail.push(pos(Math.max(0,u-(12-i)/12*.29)))
   ctx.save();ctx.globalAlpha*=opacity
   for(let j=1;j<trail.length;j++){
    let w=j/12
    line(ctx,[trail[j-1],trail[j]],w*12,night?'#ffcc3a3d':'#ffec611c')
   }
   let a=trail[0],b=trail[trail.length-1]
   const direction=dir+(.19+.12*offset)*u+PI/2
   let b1=at(direction,4,...b),b2=at(direction,-4,...b)
   path(ctx,[a,b1,b2],grad(ctx,a,b,'#ffb71500','#f9aa1a',lemon),night?null:'#983322aa',1.15)
   glow(ctx,...head,24,'#ffcf27',.7)
   spark(ctx,...head,12.8+2.5*offset,dir,pearl,.48,.28)
   spark(ctx,...pos(Math.max(0,u-.13)),4.5,dir,lemon)
   ctx.restore()
  }
 }
}
function satellites(ctx,t,night){
 let u=band(99,122,161,180,t)
 if(u<=0)return
 ctx.save();ctx.globalAlpha*=u
 for(let k=0;k<3;k++){
  let phase=(t-120)*.084+k*TAU/3
  let r=lerp(29,89,step(100,128,t))-49*step(146,170,t)+10*cos(.12*t)
  const pos=i=>at(phase-i,r-i*9)
  for(let j=10;j>0;j--){
   ctx.save();ctx.globalAlpha*=1-j/11
   line(ctx,[pos(j*.115),pos((j-1)*.115)],5.5-j*.43,k===1?'#6dffea':'#ffe759')
   ctx.restore()
  }
  let p=pos(0)
  glow(ctx,...p,19,lemon,.45)
  spark(ctx,...p,9+3*sin(t*.28+k),phase*.69,k===1?mint:pearl,.4,.3)
 }
 ctx.restore()
}
function dust(ctx,t,night){
 // Short-lived embers coast across the top and bottom of the seal.
 for(let j=0;j<25;j++){
   let a=j*2.39996+sin(5*j)*.27,start=81+((j*17)%109)
   let k=(t-start)/(22+((j*7)%13))
   if(k<=0||k>=1)continue
   let [x,y]=at(a+k*.27,19+(j*37)%96+139*k)
   let b=sin(PI*k)
   if(j%4===0)spark(ctx,x,y,8*b,k-.7,'#fff9b9',.52)
   else orb(ctx,x,y,(1.58+(j%3)*.79)*b,j%3===0&&night?mint:lemon)
 }
}
function mainStar(ctx,t,night,o){
 let x=256,y=256,rad=23,z=0,shine=0
 if(t<=82){
   ;[x,y,rad]=o.star
   let twinkle=pow(.5+.5*cos(t*TAU/34),4)
   shine=.19+twinkle*.64;rad*=1+.051*twinkle
   z=sin(phase(t)*.83)*.12
   let u=step(77,83,t)
   x=lerp(x,256,u);y=lerp(y,256,u);rad=lerp(rad,22,u)
 }else if(t<210){
   rad=curve([[82,20],[90,57],[95,39],[103,12],[110,20],[120,27],[131,39],[149,20],[156,11],[168,33],[176,23],[185,31],[196,68,0],[204,37],[210,24,0]],t)
   shine=.52+.25*sin(t*.29)+.31*band(179,195,197,207,t)
   z=PI*.5*(step(81,96,t)-step(108,140,t)+step(142,167,t)-step(175,199,t))
   if(t>=197){
     const u=step(197,210,t)
     x=lerp(x,o.star[0],u);y=lerp(y,o.star[1],u)
   }
 }else{
   ;[x,y,rad]=o.star
   const twinkle=pow(.5+.5*cos((t-237)*TAU/34),4)
   shine=.19+twinkle*.64;rad*=1+.051*twinkle
   z=.145*sin((t-210)*.3)*step(237,213,t)
 }
 let flame=band(83,88,92,98,t)+band(109,125,139,155,t)*.63+band(159,171,194,205,t)
 if(flame>0){
   ctx.save();ctx.translate(x,y);ctx.rotate(z);ctx.globalAlpha*=flame
   glow(ctx,0,0,rad*3.7,'#ffda2e',.72)
   spark(ctx,0,0,rad*2.05,PI/4,night?'#fff79f':'#fff9c5',.33,.09)
   spark(ctx,0,0,rad*2.55,0,'#fffdf3',.23,.098)
   ctx.restore()
 }
 gem(ctx,x,y,rad,z,shine)
}
function draw(ctx,t,night){
 ctx.save()
 ctx.lineJoin='round';ctx.lineCap='round'
 ctx.beginPath();ctx.arc(256,256,255.92,0,TAU);ctx.clip()
 backing(ctx,night)
 pulse(ctx,t,night)
 seal(ctx,t,night)
 dust(ctx,t,night)
 let o=position(t)
 orbits(ctx,t,night,false)
 let s=1,a=0
 if(t>=78&&t<=133){
  s=curve([[78,1,0],[84,.988],[91,.69],[100,.505],[108,.393],[117,.244],[125,.106],[130,0,0]],t)
  a=curve([[78,0,0],[85,.04],[98,1.1],[109,2.4],[124,4.3],[133,5]],t)
 }else if(t>133){
   s=curve([[133,0,0],[190,0,0],[196,.20],[201,.60],[206,.917],[211,1,0],[217,.982],[225,1,0],[237,1,0]],t)
   a=curve([[133,-1,0],[190,-1,0],[196,-.69],[202,-.34],[210,.016],[218,-.012],[227,0,0],[237,0,0]],t)
 }
 if(s>.01){
  ctx.save()
  ctx.translate(256,256);ctx.rotate(a);ctx.scale(s,s);ctx.translate(-256,-256)
  if(t>81&&t<133){
    let w=step(81,85,t)
    orb(ctx,250,265,95*w,'#015472')
  }
  vanes(ctx,o,t,phase(t),night)
  polish(ctx,o,t)
  ctx.restore()
 }
 orbits(ctx,t,night,true)
 meteors(ctx,t,night)
 satellites(ctx,t,night)
 mainStar(ctx,t,night,o)
 ctx.restore()
}
function render(mode,times,D=512){
 const c=createCanvas(D,D),ctx=c.getContext('2d')
 const sample=times.length>0
 ctx.scale(D/512,D/512)
 const dir=sample?'qa':mode
 fs.mkdirSync(dir,{recursive:true})
 let raw=sample?null:fs.openSync(dir+'/loop.rgba','w')
 for(let t of sample?times:exposures.map(e=>e.t)){
    ctx.clearRect(0,0,512,512)
    draw(ctx,t,mode==='midnight')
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
