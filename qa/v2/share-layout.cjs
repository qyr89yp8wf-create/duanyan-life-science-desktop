const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
const url=require('url').pathToFileURL(process.cwd()+'/dist/www/index.html').href;
(async()=>{
const browser=await chromium.launch({channel:'chrome'});
const p=await browser.newPage({viewport:{width:1050,height:860},acceptDownloads:true});p.setDefaultTimeout(3500);
const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
await p.addInitScript(()=>{localStorage.setItem('dy_keepTest','1');window.duanyanFrame=true});
const wait=(ms=200)=>p.waitForTimeout(ms),click=s=>p.locator(s).first().click(),snap=async id=>{await p.mouse.move(0,0);await wait();await p.screenshot({path:'delivery/checks/'+id+'.png'})};
try{await p.goto(url);
const out='delivery/checks/',results=[];
async function viewport(width,height=768){
 await p.setViewportSize({width,height});await wait(180);
}
async function check(name){
 await wait(120);
 const info=await p.evaluate(()=>{
 const b=document.querySelector('.ask-bar'),r=b.getBoundingClientRect();
 const dims=e=>{let a=e.getBoundingClientRect();return [e.className||e.dataset.desk||e.tagName,Math.round(a.left-r.left),Math.round(a.width),Math.round(a.y+a.height/2-r.y)]};
 const controls=[...b.querySelectorAll('[data-desk=project],[data-act=askfile],.rw-picker-toggle,.rw-chosen-tool,.research-send-controls .skin-pick,.desk-send')].filter(x=>x.offsetWidth).map(dims);
 const y=controls.map(x=>x[3]);
 return {width:innerWidth,side:document.querySelector('#side').dataset.collapsed,bar:b.clientWidth,extra:b.scrollWidth-b.clientWidth,controls,vertical:Math.max(...y)-Math.min(...y)};
 });
 results.push({name,...info});
 if(info.extra>1||info.vertical>3||info.controls.some(([,x,w])=>x<0||x+w>info.bar+1||w<20))console.log('FAIL',name,info);
}
await viewport(1366);
await click('.group-name');await snap('project-icons');
assert(await p.locator('.group-name').evaluateAll(a=>a.every(b=>b.querySelectorAll('svg').length===1&&!/[▸▾]/.test(b.textContent))));
await click('.group-name');
await p.evaluate(()=>openSession(SESSIONS.find(s=>s.id==='example-hemoglobin')));await wait();
assert.equal(await p.locator('[data-reply-action=share],.ask-bar [data-desk=save]').count(),0);
assert.equal(await p.locator('[data-thread-ui=share]+[data-thread-ui=search]').count(),1);
await click('[data-thread-ui=share]');await snap('share-dialog');
await click('#share-dialog [data-all]');assert(await p.locator('[data-copy]').isDisabled());
await click('#share-dialog [data-message="1"]');assert(await p.locator('[data-all]').evaluate(e=>e.indeterminate));
await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>window.testCopy=t}}));
await click('#share-dialog [data-copy]');assert(await p.evaluate(()=>testCopy.startsWith('端砚')&&!testCopy.includes('https://www.uniprot.org/uniprotkb/P69905/entry')));
const [download]=await Promise.all([p.waitForEvent('download'),click('#share-dialog [data-export]')]);const content=fs.readFileSync(await download.path(),'utf8');
assert(content.includes('Hemoglobin')&&!content.includes('https://www.uniprot.org/uniprotkb/P69905/entry')&&!content.includes('workspace.css')&&!content.includes('<script'));
console.log('PASS selection, copy, offline HTML');
await p.keyboard.press('Escape');await p.evaluate(()=>document.activeElement.blur());
for(const width of [1440,1280,1180,1179,1060,1024,960,906,862]){
 await viewport(width);
 await p.evaluate(()=>sizeThreadDock(9999));await check('split');assert.equal(results.at(-1).side,width<1180?'1':'0');
 if(width===1060)await snap('narrow-toolbar');
 if(width===1024){
  await p.evaluate(()=>toggleDesktopSidebar());await wait();await p.evaluate(()=>sizeThreadDock(9999));await check('manual');assert.equal(results.at(-1).side,'0');await snap('manual-toolbar');
 }
}
await viewport(1366);await p.evaluate(()=>newChat());await click('[data-rw=startPrompt]');
for(const w of [1440,1280,1060,1024,1023,960,906,861,840,820,870,1024]){
 await viewport(w,620);await check('tool');assert.equal(results.at(-1).side,w>860&&w<1024?'1':'0');if(w===1024)await snap('toolbar-tool');
}
await viewport(1366);await p.evaluate(()=>{openSession(SESSIONS.find(s=>s.id==='example-hemoglobin'));S.useTools=['蛋白质理解与设计'];render()});await wait();
for(const w of [1366,1100,1024,920,880,861]){await viewport(w);await p.evaluate(()=>sizeThreadDock(9999));await check('split-tool');if(w===920)await snap('split-tool')}
fs.writeFileSync(out+'toolbar.json',JSON.stringify({results,errors},null,2));
console.log(results.map(a=>[a.width,a.side,a.bar,a.extra,a.vertical].join('/')).join(' '));
assert.deepEqual(errors,[]);assert(results.every(i=>i.extra<=1&&i.vertical<=3));
}finally{await browser.close()}
})()
