// Rebuild using Node and the two libraries listed in package.json.
const fs=require('node:fs')
const assert=require('node:assert/strict')
const {execFileSync}=require('node:child_process')
const sharp=require('sharp')
const {createCanvas}=require('@napi-rs/canvas')
const {draw,render}=require('./animate.cjs')
const {webp,circle,halfsize}=require('./encode.cjs')
const {duration,exposures,smoothExposures}=require('./timing.cjs')
process.chdir(__dirname)
const smooth=process.argv.includes('--smooth')
const out=smooth?'qa/smooth/':'exports/'
const frames=smooth?smoothExposures:exposures
const pages=frames.length,timing={loop:0,delay:frames.map(e=>e.cs*10)}
fs.mkdirSync(out,{recursive:true})
fs.mkdirSync('qa',{recursive:true})
function verifyLoop(night){
 const c=createCanvas(512,512),x=c.getContext('2d')
 const frame=t=>{x.clearRect(0,0,512,512);draw(x,t,night,smooth);return Buffer.from(x.getImageData(0,0,512,512).data)}
 assert(frame(0).equals(frame(duration)),'Non-periodic endpoint')
}
async function save(pixels,w,h,name,type='gif'){
 const dest=out+'Jade-Spin-V2-'+name+'.'+type
 if(type==='gif'){
  // A fixed palette keeps the sunset and the navy background stable during the burst.
  const temp='qa/'+(smooth?'smooth-':'')+name+'-palette.gif'
  const method=h===512?'sierra2_4a':'bayer:bayer_scale=3'
  const filter='[0:v]split[i][s];[s]palettegen=reserve_transparent=1:transparency_color=0x000000:stats_mode=full[p];[i][p]paletteuse=dither='+method+':alpha_threshold=128:diff_mode=rectangle'
  // FFmpeg quantizes the frames. Sharp restores the reference delays, including
  // all three still exposures at the end instead of merging them into one.
  execFileSync(process.env.FFMPEG||'ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pixel_format','rgba','-video_size',w+'x'+h,'-framerate','50','-i','pipe:0','-filter_complex',filter,'-loop','0',temp],{input:pixels,windowsHide:true})
  await sharp(temp,{animated:true}).gif({...timing,reuse:true,keepDuplicateFrames:true,interPaletteMaxError:0,interFrameMaxError:0}).toFile(dest)
 }
 else await webp(pixels,w,h,dest,timing.delay)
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
   if(!process.argv.includes('--encode-only'))render(mode,[],512,smooth)
   let pixels=fs.readFileSync(mode+(smooth?'/smooth.rgba':'/loop.rgba'))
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
