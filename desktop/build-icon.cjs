// Render the existing vector mark at each Windows shell size.
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
(async()=>{
 const mark=fs.readFileSync(path.resolve(__dirname,'../src/assets/logo/mark-white.svg'),'utf8');
 const inner=mark.slice(mark.indexOf('>')+1,mark.lastIndexOf('</svg>'));
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage();
  const sizes=[16,20,24,32,40,48,64,96,128,256],images=[];
  const header=Buffer.alloc(6+16*sizes.length);
  header.writeUInt16LE(1,2);header.writeUInt16LE(sizes.length,4);
  let offset=header.length;
  for(const [i,size] of sizes.entries()){
   const inset=size<=32?-10:-4;
   const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+size+'" height="'+size+'" viewBox="0 0 256 256"><defs><linearGradient id="blue" x1="0" y1="0" x2=".65" y2="1"><stop stop-color="#527EC0"/><stop offset="1" stop-color="#294F90"/></linearGradient></defs><rect x="2" y="2" width="252" height="252" rx="54" fill="url(#blue)"/><svg x="'+inset+'" y="'+inset+'" width="'+(256-2*inset)+'" height="'+(256-2*inset)+'" viewBox="0 0 4096 4096">'+inner+'</svg></svg>';
   const png=Buffer.from(await page.evaluate(async ({svg,size})=>{
     const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);await img.decode();
     const c=document.createElement('canvas');c.width=c.height=size;
     c.getContext('2d').drawImage(img,0,0);
     return c.toDataURL().split(',')[1];
   },{svg,size}),'base64');
   const start=6+16*i;header[start]=header[start+1]=size%256;
   header.writeUInt16LE(1,start+4);header.writeUInt16LE(32,start+6);
   header.writeUInt32LE(png.length,start+8);header.writeUInt32LE(offset,start+12);
   images.push(png);offset+=png.length;
  }
  const icon=Buffer.concat([header,...images]);
  fs.writeFileSync(path.join(__dirname,'logo.ico'),icon);
  fs.writeFileSync(path.resolve(__dirname,'../design token/brand/logo.ico'),icon);
  fs.writeFileSync(path.resolve(__dirname,'../qa/v2/services-review/icon.png'),images.at(-1));
 }finally{await browser.close()}
})();
