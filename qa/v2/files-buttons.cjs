const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
const url=require('url').pathToFileURL(process.cwd()+'/dist/www/index.html').href;
(async()=>{
const browser=await chromium.launch({channel:'chrome'});
const p=await browser.newPage({viewport:{width:1366,height:820},acceptDownloads:true});p.setDefaultTimeout(3500);
const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
await p.addInitScript(()=>{localStorage.setItem('dy_keepTest','1');window.duanyanFrame=true});
const wait=(ms=200)=>p.waitForTimeout(ms),click=s=>p.locator(s).first().click(),snap=async id=>{await p.mouse.move(0,0);await wait();await p.screenshot({path:'delivery/checks/'+id+'.png'})};
const path=require('node:path');
const phase='after',base='delivery/previews/'+phase+'/';fs.mkdirSync(base,{recursive:true});
const dir=path.resolve(phase==='before'?'Windows-2.0.2/www':'dist/www');
await p.route('**/*',async route=>{
 const u=new URL(route.request().url());
 if(u.origin!=='https://duanyan.local')return route.abort();
 const f=path.resolve(dir,'.'+decodeURIComponent(u.pathname));
 if(!f.startsWith(dir+path.sep)||!fs.existsSync(f))return route.abort();
 return route.fulfill({path:f});
});
const capture=async id=>{await p.mouse.move(1,1);await wait(220);await p.screenshot({path:base+id+'.png',animations:'disabled'})};
const goTo=async r=>{await p.evaluate(r=>go(r),r);await wait(100)};
const rows='#view [data-dataset-body] tbody tr';
const mine=async()=>{await goTo('data');await click('[data-rw=dbPick][data-id=mine]');await p.locator(rows).first().waitFor()};
const manifest=[];
try{
await p.goto('https://duanyan.local/index.html');
const checks=[];
const inspect=async selector=>{
 const b=p.locator(selector).first();await b.hover();await wait(100);
 const info=await b.evaluate(el=>{
   const cs=getComputedStyle(el);
   return {text:el.innerText,line:cs.textDecorationLine,width:el.offsetWidth,height:el.offsetHeight,font:cs.fontSize};
 });
 assert.equal(info.line,'none',selector); checks.push(info);
};
await goTo('settings');
await inspect('#view .me-l');
assert.equal(checks.at(-1).width,64);
await inspect('[data-desk=update]');
await click('[data-desk=update]');
assert.match(await p.innerText('[data-update-status]'),/暂时无法检查更新/);
await goTo('set');await inspect('[data-act=msnew]');
await goTo('apikey');await inspect('[data-mvnewkey]');await inspect('#view .lnk');
await goTo('tasklist');await inspect('#view [data-rw=run], #view .rw-btn.link');
await goTo('data');await click('[data-rw=dbPick][data-id=external]');
await p.fill('[data-ext-form] input','P69905');await p.keyboard.press('Enter');
await p.locator('[data-rw=extFilter]').first().waitFor();
assert(!/接口暂不可用|示例快照|暂无匹配快照/.test(await p.innerText('#view')));
await inspect('#view [data-rw=extKeep]');
await click('[data-rw=extFilter][data-id=ENA]');assert.match(await p.innerText('#view'),/暂无匹配结果/);
await mine();await inspect('[data-rw=previewMyFile]');
const first=p.locator(rows).first();
await first.locator('.row-action-more').click();
await first.locator('[data-rw=editFavorite]').click();
await p.locator('dialog[open] [name=revision]').waitFor();await click('dialog[open] [data-cancel]');
for(const width of [1024,820]){
 await p.setViewportSize({width,height:700});await wait();
 for(const index of [0,12,14,16,20,22,27,34]){
   const btn=p.locator(rows).nth(index).locator('[data-rw=previewMyFile]');
   await btn.click();await p.locator('#file-preview[open] [data-rendered]').waitFor();
   const bounds=await p.locator('#file-preview[open]').evaluate(d=>{
     const body=d.querySelector('.fp-body'),r=d.getBoundingClientRect();
     return [r.left>=0,r.top>=0,r.right<=innerWidth+1,r.bottom<=innerHeight+1,body.scrollWidth<=body.clientWidth+1,d.querySelectorAll('button,a,input,select,textarea').length===1];
   });
   assert(bounds.every(Boolean),[width,index,bounds].join(' '));
   await p.keyboard.press('Escape');await p.locator('#file-preview[open]').waitFor({state:'hidden'});
   assert(await btn.evaluate(b=>document.activeElement===b));
 }
}
assert.deepEqual(errors,[]);
console.log('PASS version, search, edit, narrow previews, focus and hover',checks);
fs.writeFileSync('delivery/checks/files-buttons.json',JSON.stringify(checks,null,2));
}finally{await browser.close()}
})()
