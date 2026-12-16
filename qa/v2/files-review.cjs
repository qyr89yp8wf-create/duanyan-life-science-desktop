const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
const url=require('url').pathToFileURL(process.cwd()+'/dist/www/index.html').href;
(async()=>{
const browser=await chromium.launch({channel:'chrome'});
const p=await browser.newPage({viewport:{width:1366,height:820},acceptDownloads:true});p.setDefaultTimeout(3500);
const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
await p.addInitScript(()=>{localStorage.setItem('dy_keepTest','1');window.duanyanFrame=true});
const wait=(ms=200)=>p.waitForTimeout(ms),click=s=>p.locator(s).first().click(),snap=async id=>{await p.mouse.move(0,0);await wait();await p.screenshot({path:'delivery/checks/'+id+'.png'})};
const path=require('node:path');
const phase=process.argv[2]||'after',base='delivery/previews/'+phase+'/';fs.mkdirSync(base,{recursive:true});
const dir=path.resolve(phase==='before'?'Windows-2.0.2/www':'Windows-2.0.3/www');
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
await goTo('settings');
for(const [i,label] of ['常规设置','模型服务接入','平台访问密钥'].entries()){
 const tab=p.locator('#view').getByText(label,{exact:true}).first();await tab.click();await wait();
 await capture('settings-'+i);
 if(!i){await p.locator('[data-version]').scrollIntoViewIfNeeded();await capture('about')}
 console.log(label,await p.locator('#view').evaluate(v=>[v.firstElementChild.className,Array.from(v.querySelectorAll('button')).map(b=>[b.innerText.slice(0,14),b.className,b.dataset.act,getComputedStyle(b).backgroundColor]).slice(0,12)]))
}
await goTo('data');await click('[data-rw=dbPick][data-id=external]');await p.fill('[data-ext-form] input','P69905');await p.keyboard.press('Enter');await p.locator('[data-rw=extFilter]').first().waitFor();await capture('search');
await mine();await capture('mine');const total=await p.locator(rows).count();
for(let i=0;i<total;i++){
 const row=p.locator(rows).nth(i),id='preview-'+String(i+1).padStart(2,'0');
 const [name,kind,format]=await row.evaluate(r=>[1,2,3].map(i=>r.cells[i].innerText));
 const btn=row.getByRole('button',{name:'预览',exact:true});
 await btn.click();await wait(110);
 if(phase==='after')await p.locator('#file-preview[open] [data-rendered]').waitFor();
 const info=await p.evaluate(()=>{
  const d=document.querySelector('dialog[open]'),container=d||document.querySelector('#view');
  return {route:S.route,dialog:d?.id||d?.className||'',buttons:Array.from(container.querySelectorAll('button')).filter(b=>b.offsetWidth).map(b=>b.innerText||b.ariaLabel),text:container.innerText.slice(0,75),renderer:d?.querySelector('[data-rendered]')?.dataset.rendered};
 });
 if(phase==='after'){
   assert.equal(await p.locator('#file-preview :is(a,input,textarea,select,[contenteditable])').count(),0);
   assert.equal(await p.locator('#file-preview button').count(),1);
   if(i===27)assert(await p.locator('#file-preview .rw-table').evaluate(e=>e.scrollWidth<=e.clientWidth+1),'6-column table width');
 }
 await capture(id);manifest.push({id,name,kind,format,...info});fs.writeFileSync(base+'manifest.json',JSON.stringify(manifest,null,2));
 if(phase==='after'){
  assert.equal(info.route,'data');assert.equal(info.dialog,'file-preview');assert.deepEqual(info.buttons,['关闭']);assert.notEqual(info.renderer,'error',name+' '+info.text);
  await click('#file-preview button');assert(await btn.evaluate(b=>document.activeElement===b))
 }else{
  await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await mine()
 }
}
console.log('verified',manifest.length,'entries',errors);assert.deepEqual(errors,[]);
}finally{await browser.close()}
})()
