const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{
 const p=await b.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
 const dir=path.join(__dirname,'mvp-review');fs.mkdirSync(dir,{recursive:true});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(4000);
 await p.route(/^https?:/,r=>r.abort());
 await p.addInitScript(()=>{window.duanyanFrame=true;localStorage.dy_keepTest='1';localStorage.dy_desktop_login_v1='false'});
 await p.goto(require('url').pathToFileURL(path.resolve(process.argv[2]||'dist','www/index.html')).href);
 for(let i=0;i<2;i++)await p.locator('#desktop-login .primary').click();
 const open=id=>p.evaluate(id=>openSession(SESSIONS.find(s=>s.id===id)),id);
 const shot=async (name,el)=>{await p.mouse.move(0,0);await p.waitForTimeout(300);await el.screenshot({path:path.join(dir,name+'.png')});console.log(name)};
 await open('example-scanpy-pbmc');
 const steps=p.locator('.cot').filter({hasText:'核对坐标'}).first();
 for(const state of ['split','full']){
   await shot('scanpy-'+state,steps);
   const rects=await steps.locator('.cot-n').evaluateAll(es=>es.map(e=>[e.offsetWidth,e.offsetHeight]));
   console.log(rects);assert(rects.length>=5&&rects.every(([w,h])=>w>110&&h<36));
   if(state==='split')await p.locator('.dock-chart-link').first().click();
 }
 // Older saved examples have no typed steps and use the fallback labels.
 await p.evaluate(()=>{
   const msg=CONV['example-scanpy-pbmc'].find(m=>m.cot);
   msg.cot.steps=[];render();
 });
 await shot('scanpy-restored',steps);
 const fallback=steps.locator('.cot-n').filter({hasText:'打开数据文件'});
 assert((await fallback.boundingBox()).height<36);
 await open('example-virtual-cell-drug');
 const card=p.locator('[data-kind=virtualCell]:has(.cell-run)').first();
 await shot('drug-split',card);
 const matrix=card.locator('.cell-matrix-row .dock-chart-link');
 await matrix.click();await shot('drug-matrix',card);
 assert.equal(await matrix.getAttribute('aria-expanded'),'true');
 const download=card.locator('[data-download-file]');
 const [a,c]=await Promise.all([matrix.boundingBox(),download.boundingBox()]);
 assert(Math.abs(a.y+a.height/2-c.y-c.height/2)<2);
 await matrix.click();await shot('drug-full',card);
 const file=p.waitForEvent('download');await download.click();assert.match((await file).suggestedFilename(),/\.h5ad$/i);
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
