// Shock waves and speed lines between the two appearances of the crest.
const {curve,step,lerp}=require('./poses.cjs')
const {ink}=require('./jade.cjs')
const {arc,orb,glow,line}=require('./magic.cjs')
const {PI}=Math,TAU=2*PI

function halo(ctx,r,night){
 const inner=Math.max(0,r-46),outer=r+46
 const g=ctx.createRadialGradient(0,0,inner,0,0,outer)
 const light=night?'#9cfff9':'#fffca1'
 g.addColorStop(0,light+'00')
 g.addColorStop((r-inner)/(outer-inner),light+'a0')
 g.addColorStop(1,light+'00')
 orb(ctx,0,0,outer,g)
}

// A radial cross section keeps the inner edge dark as the jade ring thins.
function rim(ctx,r,width,angle,flash){
 const inner=r-width/2,outer=r+width/2
 if(inner<1)return
 const g=ctx.createRadialGradient(0,0,inner,0,0,outer)
 const colors=flash?['#ebffeb','#67fff8','#00c9c4','#00717b']
                   :['#003754','#027c8a','#16e0c5','#a6ffd5']
 colors.forEach((c,i)=>g.addColorStop(i/3,c))
 arc(ctx,r,0,TAU,width+6,ink,0,0)
 arc(ctx,r,0,TAU,width,g,0,0)
 for(const a of [angle,angle+PI]){
   arc(ctx,r+width*.21,a,a+.83,width*.34,'#e2fff6bb',0,0)
   arc(ctx,flash?inner-6:outer+8,a-.41,a+1.33,2.6,flash?'#fffedece':'#fffd9c',0,0)
 }
}

function flash(ctx,t,night){
 const first=t<150
 const alpha=first?step(84,88,t)*step(102,98,t):step(189,193,t)*step(208,203,t)
 if(!alpha)return
 const r=curve(first?[[84,0],[88,129],[90,188],[96,261],[102,310]]
                    :[[189,0],[193,145],[200,245],[208,302]],t)
 const w=lerp(17,8,step(135,270,r))
 ctx.save()
 ctx.globalAlpha*=alpha
 ctx.translate(first?255:260,258)
 const g=ctx.createRadialGradient(0,0,0,0,0,r)
 const colors=night?['#fffeb5','#b6efad','#5ebfb1','#168d98','#70dadd']
                   :['#fff7b5','#ffeb91','#ffd466','#ffbd46','#ffe4a0']
 ;[0,.25,.59,.87,1].forEach((s,i)=>g.addColorStop(s,colors[i]))
 halo(ctx,r,night)
 orb(ctx,0,0,r,g)
 rim(ctx,r,w,(first?3.61:3.85)+r*.001,true)
 ctx.restore()
}

function rings(ctx,t,night){
 const first=t<150
 const alpha=first?step(104,111,t)*step(120,116,t):step(168,173,t)*step(192,188,t)
 if(!alpha)return
 const r=curve(first?[[104,0],[108,75],[114,186],[120,299]]
                    :[[168,0],[174,44],[180,103],[186,213],[192,318]],t)
 const w=first?lerp(9,5,step(108,116,t)):curve([[168,0],[174,40],[180,26],[186,8],[192,3]],t)
 ctx.save()
 ctx.translate(first?254:260,first?260:258)
 if(first){
   // The second wave clears the tinted field from the center outwards.
   ctx.save()
   ctx.globalAlpha*=step(104,108,t)*step(120,110,t)
   const g=ctx.createRadialGradient(0,0,r,0,0,290)
   g.addColorStop(0,night?'#6fffe9c9':'#fffcb7e0')
   g.addColorStop(1,night?'#199fa5e6':'#ffb57ce0')
   ctx.fillStyle=g
   ctx.beginPath();ctx.rect(-265,-265,530,530);ctx.arc(0,0,r+7,0,TAU)
   ctx.fill('evenodd')
   ctx.restore()
 }
 ctx.globalAlpha*=alpha
 halo(ctx,r,night)
 rim(ctx,r,w,-1.28+(t-(first?108:174))*.031,false)
 ctx.restore()
}

// Tail and head coordinates measured in 512-unit space at 60 ms intervals.
// The rays fan out in four volleys. Their directions drift as they stretch.
const volleys=[
 [114,[
   [[206,221,160,160],[201,197,135,121],[162,158,75,62],[114,112,70,57]],
   [[314,197,345,160],[362,177,409,119],[394,138,469,60],[426,92,450,70]],
   [[287,291,330,339],[331,317,398,391],[364,373,462,466],[389,415,433,469]],
   [[161,371,138,403],[153,384,96,464],[120,415,72,482]]
 ]],
 [126,[
   [[270,246,337,226],[333,221,430,187],[415,205,496,170],[484,187,508,177]],
   [[255,298,255,381],[255,354,253,489],[259,420,260,508],[259,491,262,511]],
   [[243,265,219,288],[211,300,152,371],[179,354,106,462],[114,418,87,459]]
 ]],
 [138,[
   [[250,222,226,150],[228,161,189,53],[199,90,167,16],[159,30,143,4]],
   [[256,255,326,244],[348,236,442,222],[416,222,504,204],[484,202,508,197]],
   [[279,288,308,347],[321,342,376,433],[345,388,394,479],[382,466,387,479]],
   [[218,263,167,270],[167,264,89,275],[120,273,8,285],[36,286,4,291]]
 ]],
 [150,[
   [[253,222,240,161],[235,116,214,18],[214,36,208,4]],
   [[282,221,325,148],[330,141,396,19],[372,68,384,30]],
   [[262,260,313,297],[347,312,438,395],[433,393,460,413]],
   [[267,286,281,347],[281,369,306,482],[301,471,313,501]],
   [[240,286,204,329],[189,330,116,395],[97,393,64,425]],
   [[248,249,213,226],[175,197,126,160],[138,170,53,102],[70,111,50,101]]
 ]]
]
function rays(ctx,t,night){
 for(const [start,group] of volleys){
   const age=(t-start)/6
   for(const track of group){
     if(age<=-1||age>=track.length)continue
     const i=Math.floor(age)
     const a=track[i]??[256,256,256,256]
     const b=track[i+1]??a.map(v=>256+1.65*(v-256))
     const [x,y,X,Y]=a.map((v,j)=>lerp(v,b[j],age-i))
     const pts=[[x,y],[X,Y]],w=lerp(5,10,step(0,245,Math.hypot(x-256,y-256)))
     ctx.save()
     ctx.globalAlpha*=step(-1,0,age)
     if(night)line(ctx,pts,w+7,'#ffcf2819')
     line(ctx,pts,w,ink)
     line(ctx,pts,w*.64,'#ffb30a')
     line(ctx,pts,w*.31,'#fffdd6')
     glow(ctx,X,Y,13,'#fff278',.28)
     ctx.restore()
   }
 }
}
module.exports={flash,rings,rays}
