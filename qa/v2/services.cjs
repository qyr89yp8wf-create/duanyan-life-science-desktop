const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const b=await chromium.launch({channel:'chrome'}),p=await b.newPage({viewport:{width:1366,height:820}});
 const dir=path.resolve(process.argv[2]||'dist/www'),out='qa/v2/services-review/';
 fs.mkdirSync(out,{recursive:true});
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
 p.setDefaultTimeout(3000);
 const click=s=>p.locator(s).first().click(),shot=async n=>{await p.waitForTimeout(190);await p.screenshot({path:out+n+'.png'})},go=r=>p.evaluate(r=>go(r),r);
 try{
 await p.addInitScript(()=>{localStorage.dy_keepTest='1';if(!localStorage.dy_desktop_login_v1)localStorage.dy_desktop_login_v1='false'});
 await p.goto(require('url').pathToFileURL(path.join(dir,'index.html')).href);
 await p.waitForFunction(()=>getComputedStyle(document.querySelector("#desktop-login")).display==="flex");
 const login=await p.locator('#desktop-login').evaluate(d=>[d.scrollTop,getComputedStyle(d.querySelector('button')).backgroundColor]);
 assert.equal(login[0],0);assert.notEqual(login[1],'rgba(0, 0, 0, 0)');
 await p.setViewportSize({width:824,height:505});await shot('login-small');
 await p.setViewportSize({width:1366,height:820});await shot('login');await click('#desktop-login button');await shot('sso');await click('#desktop-login .primary');
 await go('settings');assert.equal(await p.locator('[data-go=mcp]').count(),0);
 await go('shelf');await click('[data-key=skills]');await click('[data-sk=detail]');
 const width=await p.locator('.skill-detail').evaluate(el=>el.offsetWidth);
 await p.keyboard.press('Escape');await click('[data-key=connectors]');
 assert.equal(await p.locator('[data-connector]').count(),2);await shot('connectors');
 await click('[data-service=edit]');await shot('parameters');
 assert.equal(await p.locator('.connector-dialog').evaluate(el=>el.offsetWidth),width);
 await click('[data-params=env] [data-add]');await p.locator('[data-params=env] input').nth(-2).fill('CACHE_DIR');
 await p.locator('[data-params=env] input').last().fill('cache');await shot('environment');
 await click('.connector-dialog .primary');await click('[data-service=edit]');
 assert.equal(await p.locator('[data-params=env] input').last().inputValue(),'cache');
 await p.locator('input[name=cwd]').scrollIntoViewIfNeeded();await shot('parameters-bottom');
 await click('[data-params=env] [data-remove]');await click('.connector-dialog [data-close]');
 await click('[data-service=new]');await p.selectOption('#connector-form select','stdio');
 await p.locator('[name=command]').waitFor();await p.selectOption('#connector-form select','http');await p.fill('#connector-form input[name=name]','Research Index');
 await p.fill('#connector-form input[name=url]','https://example.com/mcp');await shot('register');
 await click('.connector-dialog .primary');await click('[data-service=toggle]');await shot('mcp');
 await click('[data-service=edit]');await p.fill('#connector-form input[name=name]','Research Archive');await click('.connector-dialog .primary');
 await go('chat');
 await p.setInputFiles('#askfile',{name:'Sample_alpha-81.csv',mimeType:'text/csv',buffer:Buffer.from('id,value\nA,17')});
 await click('[data-desk=attach]');await p.locator('#desk').waitFor({state:'hidden'});
 await p.reload();await go('data');await click('[data-rw=dbPick][data-id=mine]');await click('[data-rw=dbKind][data-id=upload]');await shot('upload');
 await click('[data-rw=previewMyFile]');await p.getByText('17',{exact:true}).first().waitFor();await click('#file-preview button');
 await p.keyboard.press('Control+k');await p.fill('.gs-input','SmpAL81');await shot('search');assert.equal(await p.locator('.gs-row').count(),1);
 await p.keyboard.press('Enter');await click('#file-preview button');
 await p.keyboard.press('Control+k');
 assert.deepEqual(await p.locator('[data-gs-category]').allTextContents(),['全部','对话','文件']);
 await p.fill('.gs-input','单胞分示');assert(await p.locator('.gs-row').count()>0);await p.keyboard.press('Escape');
 await go('shelf');await click('[data-key=connectors]');await p.getByText('Research Archive').waitFor();await click('[data-service=edit]');await click('[data-uninstall]');await click('[data-confirm]');
 await p.waitForFunction(()=>document.querySelectorAll('[data-connector]').length===2);
 await go('chat');
 const ids=await p.evaluate(()=>SESSIONS.filter(s=>s.example||s.id.startsWith('example-')).map(s=>s.id));
 for(const id of ids){
   await p.evaluate(id=>{openSession(SESSIONS.find(s=>s.id===id))},id);
   assert(await p.locator('.turn-ai .cot-t').count()>0,id);
   const closed=p.locator('.turn-ai .cot-t[aria-expanded=false]');
   if(await closed.count())await closed.first().click();
   assert.equal(await p.locator('.cot-n button').count(),0,id);assert.equal(await p.locator('.turn-ai :is(figure,canvas)').count(),0,id);
   console.log(id,await p.locator('.art-open').evaluateAll(l=>l.map(e=>e.title)));
   if(id==='example-nexominer-mine'){
     for(let i=0;i<4;i++)await p.locator('.art-open').nth(i).click();
     assert.equal(await p.locator('.dock-tabs [role=tab]').count(),4);
     await p.locator('.dock-tabs [role=tab]').nth(1).click();await shot('multiple');
   }
   if(id==='example-virtual-cell-drug'||id==='example-scanpy-pbmc'){
     await shot(id);await p.locator('.art-open').first().click();await p.locator('.art-card.is-open').waitFor();await shot(id+'-file');
   }
 }
 const old=await p.evaluate(()=>{
   const state=JSON.parse(localStorage.dy_research_runs_v1);
   const plan=Object.values(state.plans).find(x=>x.researchSchedule);
   plan.enabled=true;plan.next=Date.now()-86400000;
   localStorage.dy_research_runs_v1=JSON.stringify(state);
   return state.runs.length;
 });
 await p.reload();
 const [next,runs]=await p.evaluate(()=>{const state=JSON.parse(localStorage.dy_research_runs_v1);return [Object.values(state.plans).find(x=>x.researchSchedule).next,state.runs.length]});
 assert(next>Date.now());assert.equal(old,runs);
 await go('researchdesk');await click('[data-rw=watchList]');await shot('schedule');
 await p.evaluate(()=>{localStorage.removeItem('dy_connector_examples_v1');localStorage.dy_desktop_mcp_v1=JSON.stringify([{id:'old',name:'Legacy',url:'https://example.org/mcp',enabled:true}])});
 await p.reload();await go('shelf');await click('[data-key=connectors]');
 assert.equal(await p.locator('[data-connector]').count(),3);
 await p.fill('[data-connector-query]','legacy');await click('[data-service=edit]');
 assert.equal(await p.inputValue('#connector-form [name=url]'),'https://example.org/mcp');
 await p.keyboard.press('Escape');
 await go('settings');await click('[data-service=logout]');await p.locator('#desktop-login').waitFor();
 assert.deepEqual(errors,[]);console.log('PASS')
 }catch(e){await shot('error');console.error(e.message,(await p.locator('body').innerText()).slice(-400));process.exitCode=1}finally{await b.close()}
})()
