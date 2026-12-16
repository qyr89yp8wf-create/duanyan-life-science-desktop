const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
(async()=>{
const browser=await chromium.launch({channel:'chrome'});
const p=await browser.newPage({viewport:{width:1366,height:820},acceptDownloads:true});p.setDefaultTimeout(3500);
const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
await p.addInitScript(()=>{localStorage.setItem('dy_keepTest','1');window.duanyanFrame=true});
const wait=(ms=200)=>p.waitForTimeout(ms),click=s=>p.locator(s).first().click();
const path=require('node:path');
const base='delivery/scanpy/';fs.mkdirSync(base,{recursive:true});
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
const shot=async name=>{await wait(300);await p.screenshot({path:base+name+'.png'})};
const entry='[data-history-open=example-scanpy-pbmc]';
console.log('Scanpy in sidebar',await p.locator(entry).count());
await click(entry);await p.mouse.move(0,0);await shot('conversation');
assert.equal(await p.locator('.scanpy-body circle').count(),700);
assert.equal(await p.locator('.scanpy-key button').count(),10);
assert.equal(await p.locator('.scanpy-key button b').evaluateAll(bs=>bs.reduce((a,b)=>a+Number(b.textContent),0)),700);
await click('[data-cloud-key="0"]');assert.equal(await p.locator('[data-cloud-key="0"]').getAttribute('aria-pressed'),'true');
await click('[data-cloud-key="0"]');
const [f]=await Promise.all([p.waitForEvent('download'),click('[data-scanpy-download]')]);
assert.equal(require('node:crypto').createHash('sha256').update(fs.readFileSync(await f.path())).digest('hex'),'e71d41e737c941559b7c57c9243bdb3d2c889c2adfdf00e3422ac6b46783676f');
await p.reload();await wait(450);assert.equal(await p.locator(entry).count(),1);
for(const [width,height] of [[840,580],[1024,768],[1280,800],[1366,768],[1440,900],[1920,1080]]){
 await p.setViewportSize({width,height});await wait(100);
 await goTo('shelf');await click('[data-key=plugins]');
 assert.equal(await p.locator('.plugin-entry').count(),9);
 const row=await p.locator('.plugin-entry').first().boundingBox();
 const input=await p.locator('[data-tool-query]').boundingBox();
 assert(await p.locator('.plugin-entry').evaluateAll(els=>els.every(b=>b.scrollWidth<=b.clientWidth+1)));
 await p.fill('[data-tool-query]','VCBench');assert.equal(await p.locator('.plugin-entry').count(),1);
 await p.fill('[data-tool-query]','');await click('[data-key=skills]');
 assert.equal(await p.locator('.skill-note').count(),1);assert.equal(await p.locator('[data-sk=refresh]').count(),1);
 const skill=await p.locator('.skill-row').first().boundingBox(),search=await p.locator('[data-skill-query]').boundingBox();
 console.log(width,row.height,skill.height,input.width,search.width);
 assert.equal(input.width,search.width);assert.equal(row.x,skill.x);
 await click('[data-key=plugins]');
}
await click('[data-rw=benchOpen]');await wait();await goTo('shelf');await click('.plugin-entry [data-rw=toolDetail]');await wait();assert(await p.locator('.td-overview').count());
assert.deepEqual(errors,[]);console.log('PASS Scanpy example, source data, chart, plugin search, layouts, details');
}finally{await browser.close()}
})()
