const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
(async()=>{
 const b=await chromium.launch({channel:'chrome'}),p=await b.newPage({viewport:{width:1440,height:900}});
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)});p.setDefaultTimeout(3000);
 const out='qa/v2/rail-review/';fs.mkdirSync(out,{recursive:true});
 const click=s=>p.locator(s).first().click(),shot=async n=>{await p.mouse.move(0,0);await p.waitForTimeout(320);await p.screenshot({path:out+n+'.png'})};
 try{
 await p.addInitScript(()=>{localStorage.dy_keepTest='1';window.duanyanFrame=true});
 await p.goto(require('url').pathToFileURL(path.resolve(process.argv[2]||'dist/www','index.html')).href);
 await p.locator('.acct-b .avatar').hover();
 await p.locator('#control-tooltip:visible').waitFor();
 assert.equal(await p.locator('#control-tooltip').innerText(),'系统设置');
 const account=await p.locator('.acct-b').boundingBox(),feedback=await p.locator('.app-feedback').boundingBox();
 assert.equal(account.height,feedback.height);assert.equal(account.y,feedback.y);
 await p.screenshot({path:out+'account.png',clip:{x:0,y:770,width:270,height:130}});
 await p.locator('.app-feedback').hover();await p.waitForTimeout(600);
 await p.screenshot({path:out+'feedback-hover.png',clip:{x:0,y:770,width:270,height:130}});
 await shot('sidebar');
 const centers=await p.locator('.rail-action').evaluateAll(nodes=>nodes.map(node=>{const r=node.getBoundingClientRect();return r.left+r.width/2}));
 assert.equal(centers[0],centers[1]);
 await click('.brand .gs-trigger');await p.locator('.gs-input').waitFor();await p.keyboard.press('Escape');
 await click('.app-feedback');assert.equal(await p.locator('.feedback-log').count(),0);await shot('feedback');await p.fill('.reply-feedback textarea','导航反馈');
 await click('.reply-feedback [type=submit]');await p.locator('.reply-feedback').waitFor({state:'detached'});
 const record=await p.evaluate(()=>new Promise((resolve,reject)=>{
   const req=indexedDB.open('duanyan-reply-feedback');
   req.onsuccess=()=>{const db=req.result,r=db.transaction('feedback').objectStore('feedback').getAll();r.onsuccess=()=>{resolve(r.result.at(-1));db.close()};r.onerror=()=>reject(r.error)};
   req.onerror=()=>reject(req.error);
 }));
 assert.equal(record.scope,'application');assert(!('logId' in record)&&!('thread' in record));
 await p.waitForTimeout(2100);await p.evaluate(()=>openSession(SESSIONS.find(s=>s.id==='example-scanpy-pbmc')));
 await shot('process');
 await click('[data-reply-action=more]');await click('[data-pick=feedback]');
 assert.match(await p.inputValue('.feedback-log input'),/^LOG-/);await shot('reply-feedback');await click('.feedback-close');
 // 执行过程是纯文字，没有按钮；产物是对话下方的文件卡片，点一下在右侧打开，再点一下收起。
 assert(await p.locator('.cot-s').count()>0);assert.equal(await p.locator('.cot-n button').count(),0);
 const tabs=await p.locator('.dock-tabs [role=tab]').count();
 await p.locator('.cot-s').first().click();assert.equal(await p.locator('.dock-tabs [role=tab]').count(),tabs);
 await p.locator('.art-open').last().click();await p.locator('.art-card.is-open').waitFor();await shot('file');
 await p.locator('.art-open').last().click();assert.equal(await p.locator('.art-card.is-open').count(),0);
 await click('.cot-t');await p.waitForTimeout(450);assert.equal(await p.locator('.cot-s:visible').count(),0);
 await click('.cot-t');await p.locator('.cot-s').first().waitFor();
 await p.setViewportSize({width:995,height:740});await shot('compact');
 await click('.app-feedback');await click('.feedback-close');await click('.gs-trigger');await p.keyboard.press('Escape');
 assert.deepEqual(errors,[]);console.log('PASS');
 }catch(e){await shot('error');throw e}finally{await b.close()}
})()
