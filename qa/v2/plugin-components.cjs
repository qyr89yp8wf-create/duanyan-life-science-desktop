const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 const p=await browser.newPage({viewport:{width:1366,height:820}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(3000);
 const folder='qa/v2/plugin-review/';fs.mkdirSync(folder,{recursive:true});
 const shot=async name=>{await p.mouse.move(0,0);await p.waitForTimeout(170);await p.screenshot({path:folder+name+'.png'})};
 const click=s=>p.locator(s).first().click();
 try{
 await p.addInitScript(()=>localStorage.dy_keepTest='1');
 await p.goto(require('url').pathToFileURL(path.resolve(process.argv[2]||'dist/www','index.html')).href);
 const shelf=()=>p.evaluate(()=>go('shelf'));await shelf();
 const keys=await p.locator('.plugin-entry').evaluateAll(rows=>rows.map(x=>x.dataset.id));assert.equal(keys.length,9);
 for(const key of keys){
   await click('.plugin-entry[data-id="'+key+'"] .skill-actions button');
   await p.locator('.plugin-components').waitFor();
   const total=await p.locator('.part-list details').count();assert(total>=3);
   if(key==='protein'||key==='vcbench')await shot(key);
   for(const size of [824,1100,1366]){
     await p.setViewportSize({width:size,height:size===824?600:820});
     assert.deepEqual(await p.locator('.part-list, .part-list summary, .plugin-components header').evaluateAll(nodes=>nodes.filter(n=>n.scrollWidth>n.clientWidth+2).map(n=>n.className)),[],key);
     if(size===824&&key==='protein')await shot('small');
   }
   const scenarios=await p.locator(key==='vcbench'?'.dataset-sections button':'.td-scene-switch button').count();
   for(let i=0;i<scenarios;i++)assert(await p.locator('.part-scenes [data-id="'+i+'"]').count()>0);
   await click('[data-part-filter="工具"]');
   assert.equal(await p.locator('.part-list details:not([data-part-type="工具"]):visible').count(),0);
   await click('.part-list details:visible summary');
   if(key==='vcell')await shot('filtered');
   await click('[data-part-filter="全部"]');await click('.part-list details:visible summary');
   if(key==='vcell')await shot('expanded');
   const link=p.locator('.part-scenes button:visible').last(),name=await link.innerText();await link.click();
   if(key!=='vcbench'){
     assert.equal(await p.locator('#td-transcript').getAttribute('aria-label'),name+'示例对话');
     if(key==='vcell')await shot('example');
   }else assert.equal(await p.locator('.dataset-sections [aria-selected=true]').innerText(),name);
   console.log(key,total,scenarios);await shelf();
 }
 assert.deepEqual(errors,[]);console.log('PASS');
 }catch(e){await shot('issue');console.log(errors);throw e}finally{await browser.close()}
})()
