const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
(async()=>{
const browser=await chromium.launch({channel:'chrome'});
const p=await browser.newPage({viewport:{width:1366,height:820},acceptDownloads:true});p.setDefaultTimeout(3500);
const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
await p.addInitScript(()=>{localStorage.setItem('dy_keepTest','1');window.duanyanFrame=true});
const wait=(ms=200)=>p.waitForTimeout(ms),click=s=>p.locator(s).first().click();
const path=require('node:path');
const base='delivery/bookmarks/';fs.mkdirSync(base,{recursive:true});
const dir=path.resolve(process.argv[2]||'dist/www');
await p.route('**/*',async route=>{
 const u=new URL(route.request().url());
 if(u.origin!=='https://duanyan.local')return route.abort();
 const f=path.resolve(dir,'.'+decodeURIComponent(u.pathname));
 if(!f.startsWith(dir+path.sep)||!fs.existsSync(f))return route.abort();
 return route.fulfill({path:f});
});
const goTo=async r=>{await p.evaluate(r=>go(r),r);await wait(100)};
try{
await p.goto('https://duanyan.local/index.html');
await wait(360);
await goTo('data');await click('[data-rw=dbPick][data-id=external]');

const star=p.locator('.saved-search');
assert.equal(await star.innerText(),'0');
await p.fill('[data-ext-form] input','P69905');await p.keyboard.press('Enter');await p.waitForSelector('[data-rw=extKeep]');
assert.equal(await p.locator('[data-rw=extDownload]').count(),0);
await click('[data-rw=extKeep]');await wait(400);
assert.equal(await star.innerText(),'1');
assert.equal(await star.locator('svg').count(),1);
assert.match(await star.getAttribute('aria-label'),/个人收藏/);
console.log('star',await star.boundingBox());assert((await star.boundingBox()).width<=64);
await star.hover();await wait(800);assert.equal(await p.innerText('#control-tooltip:popover-open'),'个人收藏');
await p.mouse.move(10,10);await wait(2000);
const menu=p.locator('.ext-row-actions .row-action-menu').first(),more=p.locator('.ext-row-actions .row-action-more').first();
const inspect=async()=>p.locator('.ext-row-actions').first().evaluate(el=>[el,...el.querySelectorAll('*')].filter(n=>n.getClientRects().length && getComputedStyle(n).textDecorationLine!=='none').map(n=>n.outerHTML.slice(0,80)));
for(const [width,height] of [[1024,768],[1280,800],[1366,768],[1440,900],[1920,1080]]){
 await p.setViewportSize({width,height});
 let expected;
 for(const mode of ['search','saved']){
  await wait(260);
  const buttons=p.locator('.ext-row-actions').first().locator(':scope > button:not([hidden])');
  const items=await buttons.evaluateAll(bs=>bs.map(b=>b.dataset.rw||b.className));
  console.log(width,mode,items);
  if(expected)assert.deepEqual(items,expected);else expected=items;
  for(const b of await buttons.all()){await b.hover();assert.deepEqual(await inspect(),[])}
  assert(await p.locator('.ext-results tbody td:nth-child(2)').first().evaluate(c=>c.clientWidth>=135));
  await more.click();await menu.waitFor({state:'visible'});
  for(const item of await menu.locator('button,a').all()){
   await item.hover();await wait(60);assert.deepEqual(await inspect(),[]);
   if((width===1366 || width===1024) && await item.getAttribute('data-rw')==='extPreview'){
    await wait(780);assert.equal(await p.locator('#control-tooltip:popover-open').count(),0);
    await p.screenshot({path:base+mode+(width===1024?'-narrow':'')+'.png'});
   }
  }
  await p.keyboard.press('Escape');await p.mouse.move(2,2);
  await more.focus();await p.keyboard.press('Enter');await wait(100);
  assert(await menu.evaluate(el=>el.contains(document.activeElement)));assert.deepEqual(await inspect(),[]);
  await p.keyboard.press('Escape');assert(await more.evaluate(el=>el===document.activeElement));
  await click('[data-rw=extSaved]');
 }
}
await click('.saved-search');await click('[data-rw=extKeep]');await click('[data-rw=extSaved]');assert.equal(await star.innerText(),'0');
assert.deepEqual(errors,[]);console.log('PASS bookmark menu');
}finally{await browser.close()}
})()
