// Rebuild using Node and the two libraries listed in package.json.
const fs=require('node:fs')
const assert=require('node:assert/strict')
const {execFileSync}=require('node:child_process')
const sharp=require('sharp')
const {createCanvas}=require('@napi-rs/canvas')
const {draw,render,exposures}=require('./animate.cjs')
process.chdir(__dirname)
const out='exports/',pages=exposures.length,timing={loop:0,delay:exposures.map(e=>e.cs*10)}
fs.mkdirSync(out,{recursive:true})
fs.mkdirSync('qa',{recursive:true})
// Each WebP exposure replaces the full disc. This avoids accumulating opacity
// where a meteor temporarily grazes the antialiased outer edge.
function chunk(tag,bytes){
 const head=Buffer.alloc(8)
 head.write(tag)
 head.writeUInt32LE(bytes.length,4)
 return Buffer.concat([head,bytes,Buffer.alloc(bytes.length%2)])
}
async function webp(pixels,w,h,dest){
 const vp=Buffer.alloc(10)
 vp[0]=0x12
 vp.writeUIntLE(w-1,4,3)
 vp.writeUIntLE(h-1,7,3)
 const chunks=[Buffer.from('WEBP'),chunk('VP8X',vp),chunk('ANIM',Buffer.alloc(6))]
 const length=w*h*4
 for(let i=0;i<pages;i++){
  const input=pixels.subarray(i*length,(i+1)*length)
  const still=await sharp(input,{raw:{width:w,height:h,channels:4}}).webp({quality:92,alphaQuality:100,effort:3,smartSubsample:true}).toBuffer()
  const header=Buffer.alloc(16)
  header.writeUIntLE(w-1,6,3);header.writeUIntLE(h-1,9,3)
  header.writeUIntLE(timing.delay[i],12,3);header[15]=2
  let pieces=[header]
  for(let k=12;k<still.length;){
    const tag=still.toString('ascii',k,k+4),sz=still.readUInt32LE(k+4)
    let next=k+8+sz+sz%2
    if(['VP8 ','VP8L','ALPH'].includes(tag))pieces.push(still.subarray(k,next))
    k=next
  }
  chunks.push(chunk('ANMF',Buffer.concat(pieces)))
 }
 fs.writeFileSync(dest,chunk('RIFF',Buffer.concat(chunks)))
}
function verifyLoop(night){
 const c=createCanvas(512,512),x=c.getContext('2d')
 const frame=t=>{x.clearRect(0,0,512,512);draw(x,t,night);return Buffer.from(x.getImageData(0,0,512,512).data)}
 assert(frame(0).equals(frame(237)),'Non-periodic endpoint')
}
// Multiple glows may overlap at the very edge. Composite all exposures
// through a single circular matte so their combined opacity never moves the rim.
function circle(raw){
 const frame=512*512*4
 for(let y=0;y<512;y++)for(let x=0;x<512;x++){
   let distance=Math.hypot(x-255.5,y-255.5)
   if(distance<254.5)continue
   let a=Math.round(255*Math.max(0,Math.min(1,256.35-distance)))
   for(let i=(y*512+x)*4+3;i<raw.length;i+=frame)raw[i]=a
 }
}
function halfsize(src){
 const d=256,dst=Buffer.alloc(d*d*4*pages)
 for(let y=0;y<d*pages;y++){
   for(let x=0;x<d;x++){
     let i=(y*1024+2*x)*4,j=(y*d+x)*4
     let a=src[i+3],b=src[i+7],c=src[i+2051],e=src[i+2055],sum=a+b+c+e
     if(!sum)continue
     dst[j+3]=Math.round(sum*.25)
     for(let k=0;k<3;k++)dst[j+k]=Math.round((a*src[i+k]+b*src[i+4+k]+c*src[i+2048+k]+e*src[i+2052+k])/sum)
   }
 }
 return dst
}
async function save(pixels,w,h,name,type='gif'){
 const dest=out+'Jade-Spin-V2-'+name+'.'+type
 if(type==='gif'){
  // A fixed palette keeps the sunset and the navy background stable during the burst.
  let temp='qa/'+name+'-palette.gif'
  const method=h===512?'sierra2_4a':'bayer:bayer_scale=3'
  const filter='[0:v]split[i][s];[s]palettegen=reserve_transparent=1:transparency_color=0x000000:stats_mode=full[p];[i][p]paletteuse=dither='+method+':alpha_threshold=128:diff_mode=rectangle'
  execFileSync(process.env.FFMPEG||'ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pixel_format','rgba','-video_size',w+'x'+h,'-framerate','50','-i','pipe:0','-filter_complex',filter,'-loop','0','-final_delay','3',temp],{input:pixels,windowsHide:true})
  await sharp(temp,{animated:true}).gif({...timing,reuse:true,interPaletteMaxError:0,interFrameMaxError:0}).toFile(dest)
 }
 else await webp(pixels,w,h,dest)
 const check=await sharp(dest,{animated:true}).metadata()
 assert.equal(check.pages,pages)
 assert.equal(check.loop,0)
 assert.deepEqual(check.delay,timing.delay)
 console.log(dest,check.width+'x'+check.pageHeight,check.pages+' frames',fs.statSync(dest).size+' bytes')
}
async function build(){
 let reduced=[]
 for(let mode of ['sunset','midnight']){
   let night=mode==='midnight',name=night?'Midnight':'Sunset'
   verifyLoop(night)
   if(!process.argv.includes('--encode-only'))render(mode,[])
   let pixels=fs.readFileSync(mode+'/loop.rgba')
   assert.equal(pixels.length,512**2*4*pages)
   circle(pixels)
   if(process.argv.includes('--webp-only')){await save(pixels,512,512,name,'webp');continue}
   let small=halfsize(pixels)
   reduced.push(small)
   await save(small,256,256,name+'-256')
   await save(pixels,512,512,name)
   if(!process.argv.includes('--gif-only'))await save(pixels,512,512,name,'webp')
 }
 if(!reduced.length)return
 const W=530,H=256
 const buf=Buffer.alloc(W*H*4*pages)
 for(let y=0;y<H*pages;y++)for(let side=0;side<2;side++)
    reduced[side].copy(buf,(y*W+274*side)*4,y*1024,(y+1)*1024)
 await save(buf,W,H,'Preview')
}
build().catch(e=>{console.error(e);process.exitCode=1})
