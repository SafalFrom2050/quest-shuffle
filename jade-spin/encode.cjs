// Shared by the two V2 colorways and the longer Quest Shuffle.
const fs=require('node:fs')
const sharp=require('sharp')

// Each WebP exposure replaces the full disc. This avoids accumulating opacity
// where a speed line temporarily grazes the antialiased outer edge.
function chunk(tag,bytes){
 const head=Buffer.alloc(8)
 head.write(tag)
 head.writeUInt32LE(bytes.length,4)
 return Buffer.concat([head,bytes,Buffer.alloc(bytes.length%2)])
}
function webpBuffer(w,h,frames){
 const vp=Buffer.alloc(10)
 vp[0]=0x12
 vp.writeUIntLE(w-1,4,3)
 vp.writeUIntLE(h-1,7,3)
 const chunks=[Buffer.from('WEBP'),chunk('VP8X',vp),chunk('ANIM',Buffer.alloc(6))]
 return chunk('RIFF',Buffer.concat([...chunks,...frames]))
}
async function webp(pixels,w,h,dest,delay){
 fs.writeFileSync(dest,webpBuffer(w,h,await webpFrames(pixels,w,h,delay)))
}
async function webpFrames(pixels,w,h,delay,options={}){
 const chunks=[]
 const length=w*h*4
 for(let i=0;i<delay.length;i++){
  const input=pixels.subarray(i*length,(i+1)*length)
  const still=await sharp(input,{raw:{width:w,height:h,channels:4}}).webp({quality:92,alphaQuality:100,effort:3,smartSubsample:true,...options}).toBuffer()
  const header=Buffer.alloc(16)
  header.writeUIntLE(w-1,6,3);header.writeUIntLE(h-1,9,3)
  header.writeUIntLE(delay[i],12,3);header[15]=2
  let pieces=[header]
  for(let k=12;k<still.length;){
    const tag=still.toString('ascii',k,k+4),sz=still.readUInt32LE(k+4)
    let next=k+8+sz+sz%2
    if(['VP8 ','VP8L','ALPH'].includes(tag))pieces.push(still.subarray(k,next))
    k=next
  }
  chunks.push(chunk('ANMF',Buffer.concat(pieces)))
 }
 return chunks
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
 const pages=src.length/(512*512*4)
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
module.exports={webp,webpFrames,webpBuffer,circle,halfsize}
