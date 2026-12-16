const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 const p=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
 const dir=path.join(__dirname,'mvp-review');fs.mkdirSync(dir,{recursive:true});
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack.slice(0,400))});
 p.setDefaultTimeout(3500);
 await p.route(/^https?:/,r=>r.abort());
 await p.addInitScript(()=>{window.duanyanFrame=true;localStorage.dy_keepTest='1';localStorage.dy_desktop_login_v1='false'});
 await p.goto(require('url').pathToFileURL(path.resolve('dist/www/index.html')).href);
 const click=s=>p.locator(s).first().click(),go=id=>p.evaluate(id=>go(id),id),shot=async name=>{await p.waitForTimeout(380);await p.screenshot({path:path.join(dir,name+'.png')});console.log(name)};
 await shot('login');await click('#desktop-login .primary');await click('#desktop-login .primary');await shot('home');
 await click('.rw-picker-toggle');await p.locator('#rw-tool-choices').waitFor();await shot('tools');
 assert.doesNotMatch(await p.locator('#rw-tool-choices').innerText(),/数据库检索|综合检索|虚拟细胞评测/);
 await p.keyboard.press('Escape');await p.mouse.move(0,0);
 await go('shelf');await shot('plugins');console.log(await p.locator('.plugin-entry').evaluateAll(es=>es.map(e=>e.dataset.id)));
 assert.equal(await p.locator('.plugin-entry').count(),6);
 for(const key of ['vcell','protein','darkvirome','resist','sleep','lit']){
   await click('.plugin-entry[data-id="'+key+'"] .skill-actions button');
   await click('.part-list summary');
   assert.doesNotMatch(await p.locator('#view').innerText(),/公共数据集|虚拟细胞评测|模型评测服务|外部数据库检索/);
   await click('[data-rw=toolShelfBack]');
 }
 await click('[data-key=connectors]');await shot('connectors');assert.equal(await p.locator('[data-service=new]').count(),0);
 await click('[data-service=edit]');await p.keyboard.press('Escape');
 await go('data');await shot('files');
 assert.equal(await p.locator('[data-dataset-body] [data-rw=previewMyFile]').count(),0);
 assert.deepEqual(await p.locator('[data-dataset-body] th').allTextContents(),['','名称','类别','格式','来源对话','来源任务','操作']);
 for(const width of [960,1440]){
   await p.setViewportSize({width,height:900});await p.waitForTimeout(350);
   if(width===960)await shot('narrow');
   const boxes=await p.locator('[data-dataset-body] th').evaluateAll(els=>els.map(e=>[e.offsetLeft,e.offsetWidth]));
   console.log(width,boxes);
   assert(boxes[1][1]>=140 && boxes[5][1]>0 && boxes[5][0]+boxes[5][1]<=boxes[6][0]+1);
   const weights=await p.locator('[data-dataset-body] tbody tr:first-child .ds-1l :is(a,button)').evaluateAll(els=>els.map(e=>getComputedStyle(e).fontWeight));
   assert.deepEqual(weights,['400','400']);
   assert(await p.locator('.favorite-actions').evaluateAll(rows=>rows.every(r=>[...r.querySelectorAll(':scope > [data-rw]')].map(b=>b.dataset.rw).join(',')==='datasetRef,datasetDownload')));
 }
 await click('.row-action-more');await shot('menu');await p.keyboard.press('Escape');
 await go('settings');await shot('settings');await click('[data-act=defaultmodel]');await shot('models');
 assert.doesNotMatch(await p.locator('body').innerText(),/平台访问密钥|后端代理|更换|修改密码/);
 assert.equal(await p.locator('.me-k ~ button').count(),0);await p.keyboard.press('Escape');
 await p.locator('.history-open').filter({hasText:'Scanpy'}).first().click();await shot('chat');
 assert.equal(await p.locator('[data-thread-ui=share]').count(),0);
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
