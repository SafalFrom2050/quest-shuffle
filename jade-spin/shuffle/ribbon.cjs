// Every vane has two long edges, each parameterized from the outer tip
// to the root. Sample by length so short SVG segments get no extra weight.
const {Path2D}=require('@napi-rs/canvas')
const {hypot}=Math
const N=112
const mix=(a,b,t)=>a+(b-a)*t
const lerp=([x,y],[X,Y],t)=>[mix(x,X,t),mix(y,Y,t)]
function sample(pts){
 const lengths=[0]
 for(let i=1;i<pts.length;i++){
   lengths.push(lengths[i-1]+hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]))
 }
 let j=1
 return Array.from({length:N+1},(_,i)=>{
   const d=lengths.at(-1)*i/N
   while(j<pts.length-1&&lengths[j]<d) j++
   return lerp(pts[j-1],pts[j],(d-lengths[j-1])/(lengths[j]-lengths[j-1]||1))
 })
}
// Only the absolute commands used in our artwork. Segment indices anchor
// specific features such as the nose, wingtips and the end of a tail.
function ribbon(d,first,opposite){
 const pts=[],corners=[]
 let at
 for(const seg of d.matchAll(/([MLQCZ])([^MLQCZ]*)/g)){
   const [,cmd,args]=seg
   if(cmd==='Z')break
   const nums=args.trim().split(/[ ,]+/).map(Number)
   const controls=[]
   for(let j=0;j<nums.length;j+=2)controls.push(nums.slice(j,j+2))
   if(cmd==='M'||cmd==='L')pts.push(controls[0])
   else{
     for(let k=1;k<=24;k++){
       let row=[at,...controls]
       while(row.length>1)row=row.slice(1).map((b,i)=>lerp(row[i],b,k/24))
       pts.push(row[0])
     }
   }
   corners.push(pts.length-1)
   at=pts.at(-1)
 }
 let a=corners.at(first),b=corners.at(opposite)
 if(a===undefined||b===undefined||a===b)throw Error('Missing ribbon anchor in '+d)
 const span=(i,j)=>i<=j?pts.slice(i,j+1):pts.slice(i).concat(pts.slice(0,j+1))
 return [sample(span(a,b)),sample(span(b,a).reverse())]
}
function param(fn){
 return [1,-1].map(side=>Array.from({length:N+1},(_,i)=>fn(i/N,side)))
}
function mapEdge(surface,fn){return surface.map(edge=>edge.map(fn))}
function place(surface,{a,b,c,d,e,f}){
 return mapEdge(surface,([x,y])=>[a*x+c*y+e,b*x+d*y+f])
}
function signed([a,b]){
 let s=0
 for(let i=1;i<N;i++)s+=(a[i+1][0]-a[i-1][0])*(b[i][1]-a[i][1])-(a[i+1][1]-a[i-1][1])*(b[i][0]-a[i][0])
 return Math.sign(s)
}
// Orient the far edge with its own vane. Retain this ordering even when
// a head or wing rotates through the vertical during a cast.
function align(source,dest,reverse){
 let [a,b]=dest
 if(reverse){a=a.slice().reverse();b=b.slice().reverse()}
 return signed(source)===signed([a,b])?[a,b]:[b,a]
}
function midrib([a,b],t){
 const i=Math.round(N*t)
 return lerp(a[i],b[i],.5)
}
function bud(blade,t){
 const root=midrib(blade,t)
 return mapEdge(blade,p=>lerp(root,p,.025))
}
// Pull just one end of a blade to a joint. Leave the other end and
// tangent free, so a tail or a neck can bend as the roots meet.
function join([a,b],tip,point,strength){
 const i=tip?0:N
 const [x,y]=lerp(a[i],b[i],.5)
 return mapEdge([a,b],([u,v],k)=>{
   const s=tip?1-k/N:k/N,amount=strength*s*s*(3-2*s)
   return [u+(point[0]-x)*amount,v+(point[1]-y)*amount]
 })
}
function between(from,to,t){
 // Let each tip lead or trail the root without changing the edge pairing.
 return from.map((edge,k)=>edge.map((p,i)=>lerp(p,to[k][i],typeof t==='number'?t:t(i/N))))
}
function shell([a,b],top=0,bottom=1,lo=0,hi=1){
 const p=new Path2D()
 const start=Math.round(lo*N),end=Math.round(hi*N)
 function point(i,f){return lerp(a[i],b[i],typeof f==='function'?f((i-start)/(end-start)):f)}
 p.moveTo(...point(start,top))
 for(let i=start+1;i<=end;i++)p.lineTo(...point(i,top))
 for(let i=end;i>=start;i--)p.lineTo(...point(i,bottom))
 p.closePath()
 return p
}
module.exports={mix,ribbon,param,place,align,midrib,bud,join,between,shell}
