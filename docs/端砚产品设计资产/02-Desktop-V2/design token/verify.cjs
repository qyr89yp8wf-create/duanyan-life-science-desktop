const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const dir=__dirname+'/',registry=require('./library.json');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
 const p=await b.newPage({viewport:{width:1366,height:800}}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
 await p.goto(require('node:url').pathToFileURL(dir+'index.html').href);
 const count=registry.length;
 assert.equal(await p.locator('a.sample').count(),count);
 const bounds=await p.locator('.sample svg').evaluateAll(svgs=>svgs.map(el=>{
   const {x,y,width:w,height:h}=el.getBBox(),round=n=>Math.round(n*10)/10;
   return [el.dataset.icon,round(x),round(y),round(w),round(h),round(x+w/2-12),round(y+h/2-12)]
 }));
 console.log('bounds review',bounds.filter(([,x,y,w,h,dx,dy])=>x<1||y<1||x+w>23||y+h>23||Math.max(Math.abs(dx),Math.abs(dy))>1.25||Math.max(w,h)<14));
 const snapshot=async name=>p.screenshot({path:dir+name+'.png',fullPage:true});
 await snapshot('图标总览');
 const t=p.locator('nav button');
 await t.nth(1).click();await snapshot('修改前后');
 await t.nth(2).click();assert.equal(await p.locator('.sizes svg').count(),7*count);
 await p.fill('input[type=search]','文件夹');assert.equal(await p.locator('.sizes svg').count(),7);
 await t.nth(3).click();await p.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())));
 await t.nth(0).click();await p.locator('fieldset button').nth(0).click();
 assert.equal(await p.locator('a.sample svg').first().getAttribute('width'),'12');
 await p.setViewportSize({width:1100,height:795});
 await p.addStyleTag({content:'header,nav,.tools,p,h2,small{display:none!important}.grid{display:contents}#result{display:grid;grid-template-columns:repeat(10,1fr)}main{padding:5px 0}.sample{font-size:12px;padding:2px!important}i{height:40px}'});
 await p.locator('fieldset button').nth(5).evaluate(b=>b.click());await p.mouse.move(0,0);await snapshot('等大对照');
 assert.deepEqual(errors,[]);assert(bounds.every(([,x,y,w,h])=>x>=.9&&y>=.9&&x+w<=23.1&&y+h<=23.1&&w*h>0));
 fs.writeFileSync(dir+'measurements.csv','\uFEFFid,x,y,width,height,offsetX,offsetY\n'+bounds.map(line=>line.join(',')).join('\n'));
 console.log('PASS',count,'icons, 7 sizes, native and logo assets, no clipping');
 }finally{await b.close()}
})()
