const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 const page=await browser.newPage({viewport:{width:1366,height:768}});page.setDefaultTimeout(4000);
 const out='delivery/checks/',report=[],errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const log=t=>{console.log(t);report.push(t)};
 const at=s=>page.locator(s).first(),click=s=>at(s).click(),ss=async n=>{await page.waitForTimeout(170);await page.screenshot({path:out+n+'.png'})};
 const send=at('.desk-send'),style=()=>send.evaluate(e=>{let c=getComputedStyle(e);return [c.width,c.borderRadius,c.backgroundImage,c.backgroundColor,c.scale,c.boxShadow,e.ariaLabel,e.disabled]});
 try{
 await page.addInitScript(()=>{window.duanyanFrame=true;localStorage.setItem('dy_keepTest','1')});
 await page.goto(require('url').pathToFileURL(process.cwd()+'/dist/www/index.html').href);
 assert(await send.isDisabled());assert.equal(await page.locator('.ask-bar [data-desk=pick]').count(),0);
 await click('[data-act=askfile]');assert.equal(await page.locator('#menu [data-go] .sb').count(),3);await page.mouse.move(1,1);await ss('add-file');await page.keyboard.press('Escape');
 await page.fill('#ask','检查文件质量');
 await click('[data-desk=project]');await click('[data-pick="1"]');assert.equal(await page.inputValue('#ask'),'检查文件质量');assert.notEqual(await at('.desk-strip span').innerText(),'默认项目');
 await click('[data-desk=project]');await click('[data-pick="0"]');assert.equal(await page.inputValue('#ask'),'检查文件质量');assert.equal(await at('.desk-strip span').innerText(),'默认项目');
 await click('[data-desk=project]');await click('[data-go=newProject]');await page.fill('#groupName','按键测试');await click('#project-editor [value=ok]');assert.equal(await at('.desk-strip span').innerText(),'按键测试');log('切换项目及新建时保留草稿，三项文件来源说明齐全');
 await page.mouse.move(0,0);await ss('send-ready');let ready=await style();assert.equal(ready[0],'32px');assert.equal(ready[1],'50%');assert(ready[2].includes('gradient'));await send.hover();await page.waitForTimeout(170);const hover=await style();assert.notDeepEqual(hover,ready);
 await page.mouse.down();await page.waitForTimeout(180);const down=await style();assert.notDeepEqual(down,hover);
 await page.mouse.up();await page.waitForTimeout(300);assert.equal(await page.evaluate(()=>convOf().filter(x=>x.role==='me').length),1);log('启用 / 悬停 / 按住 / 松开发送一次');
 await page.mouse.move(0,0);
 await page.evaluate(()=>{say('正在整理文件信息。'.repeat(65))});await page.waitForTimeout(80);
 const stream=await style();log(stream);assert.equal(stream[6],'停止输出');
 await ss('send-stream');await send.hover();await page.waitForTimeout(140);const over=await style();assert.notDeepEqual(stream,over);
 await page.mouse.down();await page.waitForTimeout(150);assert.notDeepEqual(await style(),over);await page.mouse.up();
 const text=()=>page.evaluate(()=>convOf().at(-1).text);let partial=await text();await page.waitForTimeout(700);assert.equal(await text(),partial);assert(partial.length<520);assert.equal((await style())[6],'发送');log('输出 / 悬停 / 按住 / 停止后部分回复保留');
 await page.evaluate(()=>openSession(SESSIONS.find(s=>s.id==='example-hemoglobin')));await ss('split');
 const count=async()=>page.locator('[data-thread-ui=files]:visible,.dock-close:visible').count();
 assert.equal(await count(),1);await click('.dock-close');assert.equal(await count(),1);await click('[data-thread-ui=files]');assert.equal(await count(),1);
 await page.evaluate(()=>newChat());await page.evaluate(()=>toggleDesktopSidebar());await ss('rail');
 let axes=await page.locator('#side :is(.nav,.gs-trigger) > svg:visible').evaluateAll(a=>a.map(e=>{let r=e.getBoundingClientRect();return r.x+r.width/2}));
 log(axes);assert(axes.length>=6&&Math.max(...axes)-Math.min(...axes)<1);
 for(let width of [820,840,860]){
  await page.setViewportSize({width,height:610});await page.waitForTimeout(150);await page.evaluate(()=>toggleDesktopSidebar());await ss('drawer-'+width);
  let result=await page.evaluate(()=>['#side','#navScroll','.skin-side-top','#navAcct'].map(q=>{let e=document.querySelector(q);return [q,e.clientWidth,e.scrollWidth]}));log(result);
  assert(result.every(([,w,s])=>w>0&&s===w));await page.keyboard.press('Escape');assert(!await at('#side').isVisible());
 }
 assert.deepEqual(errors,[]);log('PASS')
 }finally{console.log(errors);fs.writeFileSync(out+'controls.json',JSON.stringify({report,errors},null,2));await browser.close()}
})()
