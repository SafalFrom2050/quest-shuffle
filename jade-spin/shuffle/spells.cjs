const {grad,glow,spark,orb,poly,ring,path,shine,mote,interp,turn}=require('./studio.cjs')
const {sin,cos,PI,pow}=Math
const {ribbon,param}=require('./ribbon.cjs')

// A spell can also return its moving contours for the in-between drawings.
// Capture the paths in each component's own frame (wing, tail, ring, etc.).
function piece(c,record,blade,first,opposite,material,d,...paint){
 if(record)record(blade,ribbon(d,first,opposite),material)
 return path(c,d,...paint)
}
function planet(c,u,record){
 const ink='#210c47',phase=turn*(u-.39),x=202*cos(phase),r=58+32*sin(u*4-1.4),y=r*sin(phase)
 c.rotate(-.29-.25*sin(PI*u)-.36*cos(turn*u))
 if(record){
  // Two separate arcs pass behind and in front of the three spherical zones.
  const orbit=(angle,s)=>[(195+9*s)*cos(angle),(r-3+9*s)*sin(angle)]
  record('c',param((t,s)=>orbit(-PI*t,s)),'gold')
  for(const [key,a,b] of [['d',-1,-.28],['e',.32,1],['b',-.28,.32]]){
   record(key,param((t,s)=>[-124*cos(PI*t),124*sin(PI*t)*(s>0?a:b)]),'violet')
  }
  record('j',param((t,s)=>orbit(PI*(1-t),s)),'gold')
 }
 const moon=()=>{
  const b=12+7*sin(phase)
  glow(c,x,y,b*3.4,'#ffb33e',.4)
  mote(c,x,y,b)
  spark(c,x-b*.4,y-b*.6,b*.96,.4,'#ffffe7')
 }
 const rim=(back)=>{
  const a=back?PI:0,b=back?turn:PI
  const gold=grad(c,[-213,0],[213,10],'#f47037','#ffda6c','#fffcbc','#ffac34','#ff9642')
  ring(c,0,0,195,r-3,ink,28,a,b)
  ring(c,0,0,195,r-3,gold,18,a,b)
  ring(c,0,0,194,r-8,'#fff8bf',4,a,b)
  ring(c,0,0,216,r+9,'#ffb040',3.2,a+.13,b-.19)
  ring(c,0,0,182,r-16,'#ffcf6d',1.8,a+.36,b-.56)
 }
 rim(true)
 if(y<0)moon()
 glow(c,0,0,187,'#a268ff',.74)
 const fill=shine(c,-42,-87,218,['#f8ceff','#ce8eff','#a558fc','#6725c1','#290e66'])
 orb(c,0,0,124,fill,ink,8)
 c.save()
 c.beginPath();c.arc(0,0,124,0,turn);c.clip()
 c.rotate(.1)
 // The equatorial bands follow the same tilt as the ring.
 const drift=42*sin(u*turn)
 for(let [v,col,sz,speed] of [[-89,'#fff4ff88',12,1],[-57,'#f1b0ffbd',9,1],[-33,'#fbd3ffbf',21,.46],[12,'#f3b1ff88',21,.72],[27,'#ae5dfb',17,.32],[65,'#dc8eff8a',13,.88],[94,'#9c4cee',6,.88]]){
  c.save();c.translate(0,v);c.scale(1,sz/20)
  c.translate(-20+speed*drift,0)
  path(c,'M-179 -42 Q-103 4 -47 -1 C-16 -2 -7 -17 36 -8 Q111 4 184 -37 Q138 11 66 12 C-9 12 15 24 -52 17 Q-135 8 -179 -42Z',col)
  c.restore()
 }
 const offset=drift*1.4-2
 c.save();c.translate(offset,-34)
 path(c,'M-64 1 Q-37 -10 12 -6 Q39 -3 68 -15 Q47 1 18 4 Q-18 10 -64 1Z','#ffe1ffd1')
 c.restore()
 // Limb shadow and a bright crescent on the sunward side.
 path(c,'M49 -136 C168 -75 77 146 -113 65 L-150 177 L187 179 L197 -199Z','#4c157b6b')
 path(c,'M-111 24 Q-151 -115 40 -137 Q-91 -105 -111 24Z','#fff4ff')
 path(c,'M84 -105 Q169 45 6 125 Q137 136 153 -60Z','#fe9de6aa')
 c.rotate(-.10)
 ring(c,0,18,194,r-5,'#44167088',26,.15,2.99)
 c.restore()
 ring(c,0,0,122,122,'#efb7ff',3,2.65,5.15)
 rim(false)
 if(y>=0)moon()
 const a=PI*(1-u)*.68+.67
 spark(c,195*cos(a),r*sin(a),19+10*sin(u*PI),.52,'#fffde9',.66)
 spark(c,17,-108,22+13*sin(2*turn*u),.68,'#fff',.75)
 spark(c,-9,-94,10,.4,'#f6edff')
}

function dragon(c,u,record){
 const ink='#052a2b',size=1+.025*sin(PI*u)
 c.rotate(-.13+1.32*(.50-u))
 c.scale(size,size)
 const pearlX=-22+19*sin(5*u),pearlY=56+9*cos(turn*u)
 glow(c,pearlX,pearlY,100,'#ffd847',.52)
 mote(c,pearlX,pearlY,26+5*cos(turn*u))
 spark(c,pearlX-13,pearlY-14,16,-.3,'#fff8c6')
 // The spine tapers along a tightening spiral. Keep both edges perpendicular
 // to the tangent so the belly and dorsal fins bend with the turn.
 function center(t){
  const a=-1.62+t*(5.92+.55*sin(PI*u))+.16*sin(turn*(t+u))*t
  const r=138-88*t*t+20*sin(t*PI)+8*sin(t*9-u*turn)
  return [r*cos(a),r*sin(a)+21]
 }
 function side(t,k){
  const a=center(t),b=center(t+.001),vx=b[0]-a[0],vy=b[1]-a[1]
  const radius=42*(1-.95*pow(t,1.95))*(1+.13*sin(t*12))
  return [a[0]+k*vy*radius/Math.hypot(vx,vy),a[1]-k*vx*radius/Math.hypot(vx,vy)]
 }
 function band(start,end,top,bottom,col,edge,width=4){
  const row=[]
  for(let i=0;i<=65;i++)row.push(side(interp(start,end,i/65),top))
  for(let i=65;i>=0;i--)row.push(side(interp(start,end,i/65),bottom))
  poly(c,row,col,edge,width)
 }
 if(record){
  // The three tips join in sequence along the same animated spine as the scales.
  record('e',param((t,s)=>side(interp(.69,1,t),s)),'pine')
  record('j',param((t,s)=>side(interp(.71,.31,t),s)),'pine')
  record('c',param((t,s)=>side(interp(0,.33,t),s)),'pine')
 }
 for(let i=0;i<12;i++){
  const t=.09+.062*i
  const v=[side(t, .68),side(t+.065,1.65),side(t+.055,.78)]
  poly(c,v,i%2?'#8cdd3a':'#eaff80',ink,6)
  poly(c,[v[0],v[1],side(t+.021,1.1)],'#fffab3')
 }
 band(0,1,1,-1,grad(c,[0,-163],[71,187],'#99eb36','#0b8e56','#0f9e57','#004346'),ink,9)
 band(.005,.992,.77,-.64,grad(c,[16,-148],[29,159],'#13ae55','#3cf06d','#08c196','#00af71'))
 band(.11,.91,.89,.61,'#7bfa81')
 band(.045,.80,-.36,-.99,grad(c,[60,-142],[31,170],'#ffd65e','#fff69c','#d6fe86','#bcf566'))
 for(let i=0;i<15;i++){
  const t=.09+.046*i
  poly(c,[side(t,-.34),side(t+.014,-.95),side(t+.006,-1)],'#6a933d')
  if(i%2===0)poly(c,[side(t,.56),side(t+.045,.55),side(t+.049,-.10)],'#049463')
 }
 band(.19,.35,.77,.64,'#edffbf')
 c.save()
 const [x,y]=center(0)
 c.translate(x+4,y+11);c.rotate(-.24+.14*sin(turn*u))
 // Sweep the antlers back parallel to the crest.
 piece(c,record,'c',1,4,'horn','M-40 -28 Q-15 -106 58 -104 L30 -87 L86 -82 Q5 -80 -7 -22Z',
  grad(c,[-12,-27],[41,-88],'#d97b00','#ffe04d','#ffffb4'),ink,7)
 path(c,'M5 -11 Q38 -69 122 -59 L88 -49 L131 -30 Q54 -42 24 7Z','#ffc735',ink,7)
 path(c,'M21 -14 Q50 -55 103 -56 Q47 -41 34 -10Z','#fff6b2')
 path(c,'M-16 -26 Q52 -54 95 10 L54 4 L101 49 L55 39 Q71 60 71 83 Q38 45 -38 42Z',
   grad(c,[4,-36],[52,68],'#d5ff70','#5ce749','#039962','#006a52'),ink,6)
 path(c,'M-9 -22 L60 -14 L34 -8 L67 25 L8 10Z','#d7ff7b')
 piece(c,record,'d',0,3,'pine','M-120 22 L-106 11 L-77 5 C-60 -42 6 -62 28 -9 Q51 39 -5 60 Q-48 79 -54 62 L-105 70 Q-133 65 -120 22Z',
  grad(c,[-47,-44],[-50,68],'#bfff65','#51e15e','#08a968','#008853'),ink,8)
 piece(c,record,'b',0,2,'ivory','M-120 46 Q-80 53 -40 36 Q-18 22 10 28 Q-1 66 -46 73 L-108 71 Q-124 70 -120 46Z','#ffee96',ink,4)
 path(c,'M-118 46 Q-82 53 -45 36 Q-60 64 -106 61Z','#391344')
 path(c,'M-90 50 L-83 65 L-76 48Z','#fff')
 path(c,'M-65 -1 Q-37 9 5 -12 Q-37 48 -65 -1Z','#ffed84',ink,6)
 orb(c,-40,10,10,ink);orb(c,-43,6,3.6,'#fff')
 path(c,'M-75 -1 Q-39 -33 8 -31 Q-4 -18 -71 6Z','#dcff83')
 path(c,'M-118 27 Q-115 9 -75 10 Q-90 21 -118 27Z','#acff9a')
 orb(c,-104,30,5.5,ink)
 path(c,'M-79 39 C-169 5 -144 77 -190 51 C-164 91 -146 48 -113 43 Q-103 41 -79 39Z','#ffd642',ink,3)
 path(c,'M-35 68 Q-76 84 -70 122 Q-66 98 -44 102 L-47 118 Q-25 103 -8 62Z','#ffe35c',ink,5)
 spark(c,44,-74,14+9*sin(11*u),.6,'#ffffc9',.52)
 c.restore()
}

function phoenix(c,u,record){
 const ink='#481129',flap=cos(turn*(u-.46))
 c.scale(.91,.91)
 c.translate(0,-16-12*flap)
 // The secondary plumes lag the leading feathers on the upswing.
 for(const side of [-1,1]){
  c.save();c.scale(side,1);c.translate(7,21)
  c.rotate(.13*flap)
  piece(c,record,side<0?'e':'j',1,0,'plume','M2 -24 C103 3 18 140 136 160 Q66 167 45 96 Q49 150 79 180 Q0 155 2 -24Z',
    grad(c,[8,24],[90,160],'#f0420a','#fc6d04','#ffbe00','#ffe44e'),ink,7)
  path(c,'M16 16 Q45 36 46 92 Q43 136 64 157 Q25 124 16 16Z','#ffe76b')
  c.restore()
 }
 piece(c,record,'j',1,0,'train','M0 12 C-93 118 64 127 -18 244 C78 157 -32 114 20 7Z',
   grad(c,[0,24],[5,218],'#fff491','#ffb30e','#ff6c0d','#ed2223'),ink,7)
 path(c,'M0 45 C-31 132 46 131 4 210 Q23 163 2 140 Q-34 87 0 45Z','#fff296')
 for(let side of [-1,1]){
  c.save();c.scale(side,1)
  c.rotate(.06-.40*flap+.04*side)
  const gold=grad(c,[0,8],[172,-95],'#e12b0c','#ff7f00','#ffbd0f','#fff88c')
  piece(c,record,side<0?'e':'j',1,0,'fire','M-7 19 C114 28 122 -16 204 -114 C197 -32 159 -9 149 2 L209 -33 Q201 8 146 44 Q178 41 194 30 Q162 91 28 60Z',
    grad(c,[21,29],[173,-51],'#ff4b09','#f11921','#ff5811','#ffbd0b'),ink,8)
  piece(c,record,side<0?'d':'c',2,0,'sun','M15 20 Q97 10 127 -71 Q164 -101 177 -145 Q190 -11 31 38Z',gold,ink,5)
  piece(c,record,side<0?'d':'c',1,0,'feather','M21 18 C126 -25 90 -108 112 -152 C131 -93 138 20 19 34Z',gold,ink,6)
  path(c,'M34 11 Q88 -25 84 -92 Q115 -18 40 23Z','#fff8ac')
  path(c,'M46 37 Q120 25 183 -78 Q156 -1 87 30 Q139 19 184 -10 Q147 38 46 37Z','#ffc109')
  path(c,'M29 45 Q136 48 174 23 Q141 59 29 52Z','#ffe32e')
  path(c,'M43 23 Q99 -3 109 -65 Q122 -20 71 10 Q158 -35 158 -65 Q141 -6 43 23Z','#fffda5')
  // The cold glint on the outside follows Quest's lit sword.
  path(c,'M114 83 Q163 78 203 35 Q177 85 114 83Z','#54faff')
  spark(c,165,-63,9+9*cos(15*u+side),.5,'#fffada',.5)
  c.restore()
 }
 glow(c,0,14,116,'#ffc42a',.68)
 piece(c,record,'b',5,0,'sun','M11 113 C-41 89 -54 36 -28 -4 C-8 -32 2 -41 -28 -50 L-63 -48 L-40 -67 Q-38 -88 -1 -85 Q-11 -107 -5 -126 L29 -89 L65 -103 L49 -71 L67 -72 C-4 -10 79 25 11 113Z',
    grad(c,[-17,-91],[4,102],'#ffea53','#ff7c00','#ffcf03','#ff4709'),ink,7)
 path(c,'M-53 -51 L-36 -65 L-14 -59Z','#fff6af')
 path(c,'M-32 -74 Q-14 -76 0 -67 L-18 -65Z',ink)
 path(c,'M-3 -62 Q35 -59 9 -8 Q-20 31 13 92 Q-64 47 -9 -16 Q10 -47 -3 -62Z','#fff2a2')
 path(c,'M11 7 Q40 17 13 73 Q-6 35 11 7Z','#fffef2')
 spark(c,11,44,26+15*sin(10*u),.03,'#fffefa',.75)
}

function koi(c,u,record){
 const ink='#061944',w=sin(PI*u),a=turn*u
 c.scale(.94,.94)
 c.save()
 c.rotate(.43-.95*w)
 // The leading wave curls back behind the fish.
 piece(c,record,'j',0,4,'wave','M-209 41 Q-169 194 -5 149 C132 114 152 16 89 -29 Q146 -23 160 12 L153 -40 C237 73 134 208 -6 210 Q-128 217 -209 41Z',
  grad(c,[55,-20],[-6,199],'#ccffff','#24deff','#0584ff','#142599'),ink,8)
 path(c,'M-188 92 Q-18 285 159 59 Q135 152 36 177 Q118 171 149 138 Q38 253 -122 169Z','#27d6ff')
 path(c,'M86 -32 Q141 -51 161 -5 L151 -43 Q211 -9 173 70 L164 35 Q136 93 70 119 Q146 41 86 -32Z','#dfffff')
 path(c,'M92 -24 Q168 12 87 102 Q144 61 143 13Z','#71ffff')
 path(c,'M-167 137 Q-119 165 -50 177 Q-112 183 -167 137Z','#f7ffff')
 c.restore()
 c.save()
 c.translate(6-26*cos(a),-22-48*w)
 c.rotate(-.92+1.72*u)
 // Forked caudal fin, with a delayed lateral sweep.
 c.save();c.translate(12,128);c.rotate(.32*sin(a+.6))
 piece(c,record,'b',3,0,'tail','M-20 -17 C21 21 54 -18 125 35 Q44 19 20 67 Q-18 120 -80 76 Q-6 67 -20 -17Z',
   grad(c,[-5,-18],[38,89],'#00baff','#f3ffff','#95fcff','#48aafa'),ink,7)
 path(c,'M3 17 Q26 34 61 17 Q25 32 -18 72 Q10 46 3 17Z','#ff7134')
 path(c,'M10 25 Q64 -7 108 28 Q55 11 10 25Z','#45a6ff')
 c.restore()
 piece(c,record,'e',1,3,'ice','M-54 19 Q-108 -50 -160 -13 Q-130 -14 -123 17 Q-121 55 -63 67Z',
      grad(c,[-128,-22],[-88,64],'#c4faff','#faf9ff','#46bdff'),ink,7)
 path(c,'M-125 -5 Q-89 17 -94 45 Q-100 17 -125 -5Z','#3a9cea')
 piece(c,record,'c',1,0,'ice','M0 27 Q50 -4 86 -7 C84 58 21 78 -4 72Z','#e3fcff',ink,7)
 path(c,'M7 50 Q52 34 66 13 Q54 44 7 50Z','#ff731e')
 const body=piece(c,record,'d',2,0,'pearl','M10 144 C-94 124 -130 21 -44 -77 C12 -140 87 -143 100 -106 C118 -44 51 13 -4 29 Q-55 55 17 135Z',
  grad(c,[-98,-109],[59,110],'#5aaffe','#eafcff','#ffffff','#9cdffe','#2286f0'),ink,9)
 c.save();c.clip(body)
 path(c,'M100 -99 Q127 -5 7 40 Q-38 59 25 135 L-10 166 Q-86 66 -24 19 Q72 -10 100 -99Z','#64c6ff')
 const reds=grad(c,[6,-94],[-28,92],'#ff9924','#ff4717','#de2030','#ff8541')
 path(c,'M-9 -105 C24 -146 98 -128 79 -94 C66 -55 20 -50 16 -70 Q12 -85 -9 -84Z',reds)
 path(c,'M-99 -61 C-49 -71 -14 -21 -54 1 Q-51 43 -104 45Z',reds)
 path(c,'M-70 75 C-51 53 -29 80 -16 85 L-2 111 Q-22 133 -53 118Z',reds)
 path(c,'M-80 -3 Q-99 57 -42 98 Q-95 69 -80 -3Z','#fffce9')
 path(c,'M-60 -33 Q-27 -95 36 -103 Q-12 -88 -60 -33Z','#fffbd2')
 c.restore()
 orb(c,56,-60,12,ink,'#ffb51d',4)
 orb(c,59,-65,4.6,'#ffffff')
 path(c,'M63 -36 Q38 -10 6 -40 Q39 2 63 -36Z','#1476a9')
 path(c,'M86 -94 Q98 -86 104 -95',null,ink,3.5)
 path(c,'M91 -86 Q130 -38 164 -84',null,'#ffce5d',3)
 spark(c,-54,-47,20,.5,'#fff',.25)
 c.restore()
 // Individual droplets rise, slow down at the apex, and fall into the wave.
 for(let i=0;i<10;i++){
   const a=.07*i-.24+u,pr=162+i%3*12
   const x=(i%2?-1:1)*(94+pr*.46*a),y=115-(200+i%4*38)*4*a*(1-a)
   if(x*x+y*y>199**2)continue
   c.save();c.translate(x,y);c.rotate(.6+i*2.4)
   const k=1-i%3*.23;c.scale(k,k)
   path(c,'M0 -26 C-4 -12 -18 4 -5 10 Q9 17 11 1 Q11 -8 0 -26Z','#3ad7ff',ink,3)
   orb(c,4,-1,3.8,'#f5ffff');c.restore()
 }
}
module.exports={planet,dragon,phoenix,koi}
