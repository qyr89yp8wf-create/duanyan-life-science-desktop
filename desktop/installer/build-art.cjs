// 安装窗口的静态图：Mac 磁盘映像背景（1 倍和 2 倍）、Windows 安装向导的侧图和顶图。
// 点阵、logo、颜色都取自构建好的启动界面，改了设计以后先 npm run build 再重跑这个脚本。
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../..'),out=name=>path.join(__dirname,name);
const page=require('node:url').pathToFileURL(path.join(root,'dist/www/launch.html')).href;
const html=fs.readFileSync(path.join(root,'dist/www/launch.html'),'utf8');
if(!html.includes('// 首页之外都是内容'))throw Error('cell-field.js 的场景表变了');
// NSIS 只认 24 位 BMP，自己写文件头。
function bmp(rgba,w,h){
  const row=(w*3+3)&~3,b=Buffer.alloc(54+row*h);
  b.write('BM');b.writeUInt32LE(b.length,2);b.writeUInt32LE(54,10);b.writeUInt32LE(40,14);b.writeInt32LE(w,18);b.writeInt32LE(h,22);
  b.writeUInt16LE(1,26);b.writeUInt16LE(24,28);b.writeUInt32LE(row*h,34);b.writeInt32LE(2835,38);b.writeInt32LE(2835,42);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const s=(y*w+x)*4,d=54+(h-1-y)*row+x*3;b[d]=rgba[s+2];b[d+1]=rgba[s+1];b[d+2]=rgba[s];}
  return b;
}
const base='main,footer,.drag{display:none}#launch{display:block}.art{position:absolute;margin:0;white-space:nowrap}.launch-logo{animation:none;opacity:1}';
// zoom：先按几倍大的画面画再缩回去，小图里的点才够密。下面的尺寸和字号都是缩小后的值。
const ART={
  // 图标的位置在 package.json 的 build.dmg.contents：左 (170,226)、右 (490,226)
  dmg:{w:660,h:440,zoom:2,scene:{at:[.5,.905],size:.30,tilt:-1.5,ink:1},form:'helix',css:z=>base+`.launch-logo{left:0;right:0;top:${40*z}px;margin:0 auto;font-size:${28*z}px}.tip{left:0;right:0;top:${88*z}px;text-align:center;font:400 ${13*z}px/${20*z}px var(--sans);color:var(--v3-text-secondary)}.go{left:${298*z}px;top:${214*z}px;width:${64*z}px;height:${24*z}px}`,
    html:'<p class="art tip">把端砚拖到右边的「应用程序」文件夹</p><svg class="art go" viewBox="0 0 64 24" fill="none" stroke="#14294A" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M6 12h51M49 4l8 8-8 8"/></svg>'},
  side:{w:164,h:314,zoom:2.2,scene:{at:[.5,.70],size:.86,tilt:-1.05,ink:1},form:'helix',css:z=>base+`.launch-logo{left:${16*z}px;top:${20*z}px;font-size:${16*z}px}`},
  head:{w:150,h:57,zoom:1,scene:{at:[.5,.5],size:.1,tilt:0,ink:0},form:'cell',css:z=>base+'#launch{background:#fff}.cell-field{opacity:0}.launch-logo{left:12px;top:17px;font-size:16px}'},
};
(async()=>{
  async function shot(name,scale){
    const a=ART[name],browser=await chromium.launch({channel:'chrome'}),tab=await browser.newPage({viewport:{width:Math.round(a.w*a.zoom),height:Math.max(Math.round(a.h*a.zoom),200)},deviceScaleFactor:2});
    // 太矮的窗口浏览器截不了图，留够高度再裁。点阵画完一帧后停住，画面不再动，截图才稳定。
    await tab.emulateMedia({reducedMotion:'reduce'});
    await tab.route('**/launch.html',route=>route.fulfill({contentType:'text/html; charset=utf-8',body:html.replace('// 首页之外都是内容',()=>'Object.assign(CELL_SCENES.launch,'+JSON.stringify({...a.scene,cycle:[a.form]})+');\n// 首页之外都是内容')}));
    await tab.goto(page);
    await tab.evaluate(()=>{document.querySelector('#launch').prepend(cellField('launch'))});
    await tab.evaluate(({a,css})=>{
      const box=document.querySelector('#launch'),logo=document.querySelector('.launch-logo');
      document.head.insertAdjacentHTML('beforeend','<style>'+css+'</style>');
      logo.classList.add('art');box.append(logo);box.insertAdjacentHTML('beforeend',a.html||'');
    },{a:{html:a.html},css:a.css(a.zoom)});
    await tab.waitForTimeout(900);
    const big=await tab.screenshot({timeout:12000,clip:{x:0,y:0,width:a.w*a.zoom,height:a.h*a.zoom}}).catch(err=>{throw Error(name+scale+'：'+err.message)});
    // 在画布里缩到目标大小
    const [url,raw]=await tab.evaluate(async([src,w,h])=>{
      const i=new Image();i.src=src;await i.decode();
      const c=document.createElement('canvas');c.width=w;c.height=h;
      const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(i,0,0,w,h);
      const d=x.getImageData(0,0,w,h).data;let s='';for(let n=0;n<d.length;n+=8192)s+=String.fromCharCode(...d.subarray(n,n+8192));
      return [c.toDataURL('image/png').split(',')[1],btoa(s)];
    },['data:image/png;base64,'+big.toString('base64'),a.w*scale,a.h*scale]);
    await browser.close();
    return {png:Buffer.from(url,'base64'),rgba:Buffer.from(raw,'base64')};
  }
  const [one,two,side,head]=await Promise.all([shot('dmg',1),shot('dmg',2),shot('side',1),shot('head',1)]);
  fs.writeFileSync(out('dmg-background.png'),one.png);fs.writeFileSync(out('dmg-background@2x.png'),two.png);
  fs.writeFileSync(out('nsis-side.bmp'),bmp(side.rgba,164,314));fs.writeFileSync(out('nsis-head.bmp'),bmp(head.rgba,150,57));
})().catch(err=>{console.error(err);process.exit(1)});
