const {createCanvas,Path2D,PathOp}=require('@napi-rs/canvas')
const {draw}=require('../animate.cjs')
const {vanes,grad}=require('../jade.cjs')
const {polish,orbits,gem,glow,backing}=require('../magic.cjs')
const {shading}=require('../midnight.cjs')
const {position}=require('../poses.cjs')
const {themes,ease,flares}=require('./studio.cjs')
const {mix,between,place,align,midrib,bud,join,shell}=require('./ribbon.cjs')
const {open,recoil}=require('./crest.cjs')
const spells=require('./spells.cjs')
const {PI,sin}=Math
const order=['planet','phoenix','koi','dragon']
// Time is in hundredths of a second. Each cast uses 344, including the
// brief exclamation hold and a moving release into the next opening.
const delays=[...Array(48).fill(6),18,...Array(5).fill(6),8]
const field=['0e4858','0c374e','0a203b','0a1124','090a1c']
const jade='005163 079f9c 12edcf acfff2 fffdc1'
const cool='153897 117df2 5fbaff 9dfcff fff7ff'
const warm='6d4930 e08b26 ffe256 fff59b ffffcf'
const materials={
 violet:'541e9a 863edb b66bff ecacff fff1ff',
 gold:'d55a34 f2892a ffd143 fff490 fffbdf',
 horn:'dd760e ffaa19 fddd42 fff980 ffffc4',
 pine:'006045 00a168 28df70 b6ff68 f6ff97',
 ivory:'7ba042 c3cd4a f8e05f fff593 fffeda',
 wave:'123498 0566ff 07c0ff 53f3ff efffff',
 ice:'1782dd 49cafd 91efff ddffff ffffff',
 tail:'1586e4 61dbff bcf6ff eaffff ffffff',
 pearl:'2890ef 72d5ff c3f5ff ffffff ffffff',
 fire:'aa1439 e32512 ff8212 ffbc0c fff297',
 sun:'e23c09 ff740a ffb70a ffe35d fffac1'
}
materials.plume=materials.train=materials.fire
materials.feather=materials.sun
function tint(a,b,p){
 let s='#'
 for(let i=0;i<6;i+=2)s+=Math.round(mix(parseInt(a.slice(i,i+2),16),parseInt(b.slice(i,i+2),16),p)).toString(16).padStart(2,'0')
 return s
}
function stage(c,th,t,u,haze=t){
 const colors=th.field.split(' '),g=c.createRadialGradient(256,256,0,256,256,256)
 ;[0,.35,.61,.82,1].forEach((s,i)=>g.addColorStop(s,tint(field[i],colors[i],t)))
 c.fillStyle=g;c.fillRect(0,0,512,512)
 glow(c,256,256,274,'#'+th.haze,.36*haze)
 // The small lights pass behind the face and wings.
 c.save()
 c.translate(256,256)
 c.globalAlpha=ease(.12,.78,t)
 flares(c,u,'#'+th.punctuation.split(' ')[1])
 c.restore()
}
function facets(c,blade,kind,p,q,crest){
 const pal=materials[kind].split(' ')
 // Transition through blue or lemon where a direct mix would go grey.
 const via=crest ? (kind==='gold'?'881264 d23b6e ff8d84 ffd8ac fffff2':null)
   : (kind==='violet'?cool:['fire','gold','sun','train','plume','feather'].includes(kind)?warm:null)
 const [dark,low,mid,hi,tip]=(crest||jade.split(' ')).map((k,i)=>{
   const m=ease(.12,.78,p+.016*i)
   if(!via)return tint(k,pal[i],m)
   const stop=via.split(' ')[i]
   return tint(tint(k,stop,ease(0,.65,m)).slice(1),pal[i],ease(.31,1,m))
 })
 const from=blade[0][0],to=blade[0].at(-1)
 const fill=(s,col)=>{c.fillStyle=col;c.fill(s)}
 const color=(...stops)=>grad(c,from,to,...stops)
 fill(shell(blade),color(low,dark,low))
 fill(shell(blade,0,t=>.72+.13*sin(t*PI)),color(mid,low,mid))
 fill(shell(blade,0,t=>.22+.46*sin(t*PI)),color(hi,mid,mid,low))
 fill(shell(blade,0,t=>.03+.26*sin(t*PI),0,.89),color(tip,hi,mid))
 fill(shell(blade,t=>.075+.06*t,t=>.075+.06*t+.105*sin(t*PI),.025,.52),color(tip,hi))
 const n=q*.72+.12
 fill(shell(blade,t=>.16+.19*t,t=>.16+.19*t+.19*sin(t*PI),n-.09,n+.07),'#fffde199')
}
// The detail layer is drawn at the current pose of the spell, and gives
// us the very same wing, tail and ring paths in their moving local frames.
function cast(layer,th,u){
 const c=layer.getContext('2d'),parts=[]
 c.save();c.clearRect(0,0,512,512);c.lineJoin='round';c.lineCap='round'
 c.translate(256,256)
 spells[th.slug](c,u,(id,body,kind)=>parts.push({id,kind,target:place(body,c.getTransform())}))
 c.restore()
 return parts
}
function accents(c,t,opening){
 c.save()
 const k=1-ease(0,.72,t)
 c.globalAlpha=k
 c.translate(256,256);c.rotate((opening?1:-1)*t*1.7)
 c.scale(.55+.45*k,.55+.45*k);c.translate(-256,-256)
 orbits(c,opening?0:208,true,false,true)
 c.restore()
}
// On the recoil the left blade points down, so it catches the tails.
// Hand the left wing and fin back to the blade that now points left.
function pairing(name,id,kind,entering,base){
 let key=id,reverse=false
 let branch={plume:.26,train:.12,horn:.04,feather:.5}[kind]
 if(name==='phoenix'){
   if(entering&&kind==='plume'){key='j';branch=id==='e'?.07:.28}
   if(!entering){
     if(kind==='train'){key='e';branch=undefined}
     if(kind==='fire'&&id==='e')key='b'
     if(kind==='sun'&&id==='b')branch=.64
   }
   reverse=key==='j'
 }
 if(name==='koi'&&!entering){
   key={j:'j',b:'e',e:'b',c:'d',d:'c'}[id]
   reverse=id==='c'
 }
 let source=base[key]
 if(branch!==undefined)source=bud(source,branch)
 const lag={j:.16,d:-.10,c:-.04,b:.19,e:.09}[key]+(branch===undefined?0:.14)
 return {source,reverse,lag,branch}
}
function skins(c,parts,th,p,q,entering,folded){
 const base=folded||(entering?open:recoil)
 const ink=th.crest?'#'+th.ink:tint('190c24',th.ink,p)
 const group=new Path2D()
 const surfaces=parts.map(({id,kind,target})=>{
   let {source,reverse,lag,branch}=pairing(th.slug,id,kind,entering,base)
   // The two halves of each animal should be joined before the markings
   // appear. Guide the roots into a common socket as they turn.
   if(!entering&&th.slug==='koi'){
     const lock=ease(.01,.34,p)
     if(kind==='tail'||kind==='pearl')source=join(source,false,[214,286],lock)
   }
   if(th.slug==='dragon'){
     const lock=ease(.02,.64,p)
     const joint=entering?[318,163]:[327,138]
     if(id==='c')source=kind==='horn'?bud(join(base.c,true,joint,lock),.04):join(source,true,joint,lock)
     if(id==='d')source=join(source,false,joint,lock)
     if(id==='b')source=join(source,false,[joint[0]-12,joint[1]+28],lock)
     if(!entering&&(id==='e'||id==='j'))source=join(source,true,[173,388],ease(.03,.58,p))
   }
   const dest=align(source,target,reverse)
   // Let the horn unfold from the joined neck, and tuck away first.
   const progress=kind==='horn'?ease(.36,1,p):
     folded&&branch!==undefined?ease(kind==='sun'?.13:.27,.96,p):p
   if(folded&&branch!==undefined&&progress<.17)return null
   const clock=s=>progress+(s*.23-lag)*progress*(1-progress)
   return {kind,id,reverse,blade:between(source,dest,clock)}
 }).filter(Boolean)
 for(const s of surfaces){
   // During the faster uncoiling the shoulder itself travels. Follow it
   // until the wing takes over, so the small feathers can't float free.
   if(folded&&th.slug==='phoenix'&&p<.88){
     const parent=s.kind==='feather'?'sun':!entering&&s.kind==='plume'?'fire':null
     if(parent){
       const wing=surfaces.find(v=>v.kind===parent&&v.id===s.id)
       const joint=.52+.44*ease(.24,.88,p)
       const root=midrib(wing.blade,wing.reverse?1-joint:joint)
       s.blade=join(s.blade,s.reverse,root,ease(.88,.58,p))
     }
   }
   s.path=shell(s.blade)
   group.op(s.path,PathOp.Union)
 }
 // The dark edge belongs to the outside of the silhouette.
 c.save()
 c.strokeStyle=ink;c.lineWidth=7;c.stroke(group)
 c.lineWidth=4
 for(const s of surfaces){
   c.globalAlpha=.6*ease(.08,.68,p)
   c.stroke(s.path)
   c.globalAlpha=1
   facets(c,s.blade,s.kind,entering?q:1-q,q,th.crest)
 }
 c.restore()
 if(!folded&&p<.21){
   const t=entering?0:208
   c.save()
   c.globalAlpha=1-ease(0,.21,p)
   vanes(c,shading(position(t),t),t,true,group)
   c.restore()
 }
 return group
}
function bloom(c,q){
 const pulse=sin(PI*q)**4
 c.save()
 c.translate(256,256)
 glow(c,0,0,140,'#ffed7a',.55*pulse)
 gem(c,0,0,29*pulse,1.2-q*2,.6)
 c.restore()
}
function relax(c,k){
 backing(c,true)
 releaseBlades(c,k,ease(0,1,k))
}
function releaseBlades(c,k,d){
 const outline=new Path2D()
 for(const key of Object.keys(open))outline.op(shell(between(recoil[key],align(recoil[key],open[key]),d)),PathOp.Union)
 const t=238+10*k
 orbits(c,t,true,false)
 const pose=position(t)
 vanes(c,pose,t,true,outline)
 polish(c,pose,t)
 orbits(c,t,true,true)
}
// Both editions drive the same blade edges and the same moving artwork.
// The hybrid passes in the blades at their current stage of contraction.
function transformSpell(c,detail,th,parts,q,entering,folded){
 const p=ease(0,1,q),arc=sin(PI*p)
 const shape=p+.14*arc*arc
 if(shape<1){
   const group=skins(c,parts,th,shape,entering?q:1-q,entering,folded)
   if(shape>.68){
     c.save()
     c.clip(group)
     c.globalAlpha=ease(.68,.96,shape)
     c.drawImage(detail,0,0)
     c.restore()
   }
 }
 if(shape>.92){
   c.globalAlpha=ease(.92,1,shape)
   c.drawImage(detail,0,0)
 }
}
function renderer(){
 const detail=createCanvas(512,512)
 return function render(c,name,i){
   const th=themes.find(t=>t.slug===name)
   c.clearRect(0,0,512,512)
   if(i<=10||i===48){draw(c,i===48?208:i*6,true);return}
   c.save()
   c.lineJoin='round';c.lineCap='round'
   c.beginPath();c.arc(256,256,255.92,0,2*PI);c.clip()
   if(i>48){relax(c,(i-48)/7);c.restore();return}
   const entering=i<29
   const q=Math.min(1,(entering?i-10:48-i)/12)
   const p=ease(0,1,q)
   const u=.035+.93*ease(9,49,i)
   const parts=cast(detail,th,u)
   stage(c,th,p,u)
   if(p<1)accents(c,p,entering)
   // Carry the same turn through the silhouette and every interior detail.
   c.save()
   const arc=sin(PI*p),s=1-.135*arc
   c.translate(256,256);c.rotate(arc*(entering?.34:-.28));c.scale(s,s);c.translate(-256,-256)
   transformSpell(c,detail,th,parts,q,entering)
   c.restore()
   bloom(c,q)
   c.restore()
 }
}
module.exports={renderer,order,delays,stage,cast,transformSpell,relax,releaseBlades}
