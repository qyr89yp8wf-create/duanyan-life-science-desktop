const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
const url=require('url').pathToFileURL(process.cwd()+'/dist/www/index.html').href;
(async()=>{
const browser=await chromium.launch({channel:'chrome'});
const p=await browser.newPage({viewport:{width:1050,height:860},acceptDownloads:true});p.setDefaultTimeout(3500);
const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
await p.addInitScript(()=>{localStorage.setItem('dy_keepTest','1');window.duanyanFrame=true});
const wait=(ms=200)=>p.waitForTimeout(ms),click=s=>p.locator(s).first().click(),snap=async id=>{await p.mouse.move(0,0);await wait();await p.screenshot({path:'delivery/checks/'+id+'.png'})};
try{await p.goto(url);

const goTo=async r=>{await p.evaluate(r=>go(r),r);await wait(90)};
const action=(a,id)=>'[data-rw="'+a+'"]'+(id?'[data-id="'+id+'"]':'');
const choose=(a,id)=>click(action(a,id));
const widths=[[1024,768],[1280,800],[1366,768],[1440,900],[1920,1080],[820,720]];
async function inspect(label){
 for(const [width,height] of widths){
  await p.setViewportSize({width,height});await wait(90);
  const issues=await p.evaluate(()=>{
   const els=document.querySelectorAll('#view,.detail-header,.detail-identity,.detail-actions,.detail-switch,.file-controls,.file-search,.detail-summary,.detail-samples,.rw-section-head,.td-sheet');
   return Array.from(els).filter(el=>el.scrollWidth>el.clientWidth+2).map(e=>[e.id||e.className,e.scrollWidth,e.clientWidth])
  });
  assert.deepEqual(issues,[],label+' '+width+' '+JSON.stringify(issues));
  if(width===1024||width===820)await snap('detail-'+width+'-'+label)
 }
 console.log('PASS',label,'layout',widths.length);
}
await goTo('researchdesk');
assert.equal(await p.getByText('查看异常',{exact:true}).count(),0);
await click('[data-rw=deskAttention] b');await wait();await choose('batch');await inspect('task');
await click('.detail-summary summary');await p.locator('.detail-summary details dl').waitFor();
await p.selectOption('[data-rw-filter=items]',{label:'失败'});await wait();
assert.equal(await p.locator('[data-sample-rows] tbody tr').count(),1);
await goTo('researchdesk');await choose('watchOpen');await inspect('watch');await choose('run');await p.locator('.watch-report').waitFor();
await goTo('shelf');
const keys=async a=>p.locator(action(a)).evaluateAll(list=>[...new Set(list.map(b=>b.dataset.id))]);
const tools=await keys('toolDetail');
for(const key of tools){
 await choose('toolDetail',key);await p.locator('.td-overview').waitFor();
 if(key===tools[0]||key==='externaldb')await inspect('tool-'+key);
 const scenes=p.locator('.td-scene-switch button');
 await scenes.last().click();
 assert.equal(await scenes.last().getAttribute('aria-pressed'),'true');
 assert.equal(await p.locator('#td-transcript').getAttribute('aria-label'),(await scenes.last().innerText())+'示例对话');
 await choose('toolShelfBack');
}
console.log('PASS tool switches',tools.length);
await goTo('data');await choose('dbPick','pub');
const sets=await keys('ccOpen');
for(const key of sets){
 await choose('ccOpen',key);
 if(key===sets[0])await inspect('dataset');
 const old=await p.locator('.detail-samples h3').innerText();
 await choose('ccSample','1');await wait(60);
 assert.equal(await p.locator(action('ccSample','1')).getAttribute('aria-pressed'),'true');
 assert.notEqual(await p.locator('.detail-samples h3').innerText(),old);
 await click('.detail-samples summary');await p.locator('.detail-samples details p').waitFor();
 await choose('ccBack');
}
console.log('PASS dataset cases',sets.length);
await choose('dbPick','mine');await inspect('files');
const count=()=>p.locator('[data-dataset-body] tbody tr').count();
const totals=await p.locator('[data-rw=dbKind] .num').allTextContents();
assert.equal(+totals[0],await count());assert.equal(+totals[0],totals.slice(1).reduce((a,b)=>a+Number(b),0));
await click('[data-dataset-id]:enabled');
for(const [i,key] of ['output','upload','all'].entries()){
 await choose('dbKind',key);await wait(100);
 assert.equal(await count(),+totals[(i+1)%3]);
 assert.equal(await p.locator('[data-rw=dbKind][aria-pressed=true]').count(),1);
 assert.equal(await p.locator('[data-dataset-id]:checked').count(),0);
 await choose('dbKind',key);assert.equal(await count(),+totals[(i+1)%3]);
}
await p.fill('[data-dataset-search]','qq-nomatch-qq');await choose('dbKind','upload');
assert.equal(await count(),0);await choose('clearFileSearch');assert.equal(await count(),+totals[2]);
console.log('PASS file scopes, selections and query',totals);
assert.equal(await p.locator('[data-personal-import],[data-rw=openFileImport]').count(),0);
await choose('dbPick','external');await p.fill('[data-ext-form] input','P69905');await p.keyboard.press('Enter');
await p.locator(action('extFilter','全部')).waitFor();await inspect('external');
for(const k of await keys('extFilter')){
 await choose('extFilter',k);
 assert.equal(await p.locator(action('extFilter',k)).getAttribute('aria-pressed'),'true');
 const active=await p.locator('.ext-results button[aria-pressed=true]').evaluate(e=>getComputedStyle(e).backgroundColor);
 assert.equal(active,'rgb(255, 255, 255)');
 assert.equal(await p.locator('.ext-results button[aria-pressed=false]').first().evaluate(e=>getComputedStyle(e).borderColor),'rgba(0, 0, 0, 0)');
}
console.log('PASS database filter states');
assert.deepEqual(errors,[]);console.log('PASS no page errors')
}finally{await browser.close()}
})()
