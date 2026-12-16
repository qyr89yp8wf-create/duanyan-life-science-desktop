const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
const url=require('url').pathToFileURL(process.cwd()+'/dist/www/index.html').href;
(async()=>{
const browser=await chromium.launch({channel:'chrome'});
const p=await browser.newPage({viewport:{width:1050,height:860},acceptDownloads:true});p.setDefaultTimeout(3500);
const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
await p.addInitScript(()=>{localStorage.setItem('dy_keepTest','1');window.duanyanFrame=true});
const wait=(ms=200)=>p.waitForTimeout(ms),click=s=>p.locator(s).first().click(),snap=async id=>{await p.mouse.move(0,0);await wait();await p.screenshot({path:'delivery/checks/'+id+'.png'})};
try{await p.goto(url);
const all={};async function collect(name){await wait(250);if(process.argv[2]==='after'&&['new','project','thread','researchdesk','shelf','share','files'].includes(name))await p.screenshot({path:'design token/screens/'+name+'.png'});const rows=await p.evaluate(()=>[...document.querySelectorAll('svg')].filter(el=>el.getClientRects().length&&el.getBoundingClientRect().width<=70).map(el=>{
const r=el.getBoundingClientRect(),n=el.querySelector('path,circle,rect,ellipse')||el,c=getComputedStyle(n),b=el.closest('button,[aria-label]')||el.parentElement;
return {k:el.innerHTML,html:el.outerHTML,dim:[r.width,r.height],box:el.getAttribute('viewBox'),weight:c.strokeWidth,cap:c.strokeLinecap,cls:el.parentElement.className+' '+el.className.baseVal,label:(b.ariaLabel||b.title||b.innerText||'').trim().slice(0,12)}}));for(const r of rows){let key=[r.k,r.dim,r.weight].join('|');if(!all[key])all[key]={...r,where:name}}}
const goTo=async r=>{await p.evaluate(r=>go(r),r);await collect(r)};
await p.setViewportSize({width:1366,height:768});await collect('new');
for (const r of ['researchdesk','tasklist','shelf','data','settings'])await goTo(r)
await goTo('shelf');await click('[data-rw=toolDetail]');await collect('tool')
await goTo('data');for(const id of ['mine','pub']){await click('[data-rw=dbPick][data-id='+id+']');await collect(id)}
await goTo('chat');await p.keyboard.press('Control+k');await collect('search');await p.keyboard.press('Escape');
await click('[data-add-group]');await collect('project');await p.keyboard.press('Escape');await wait();
await p.locator('.group-row').first().hover();await click('[data-group-menu]');await collect('group');await p.keyboard.press('Escape');await p.mouse.click(880,100);
await goTo('chat');await click('[data-act=askfile]');await collect('files');await p.keyboard.press('Escape');
await click('[data-navid=chat]');await wait();await p.evaluate(()=>{const node=document.querySelector('[data-history-open]');node?.click()});await collect('thread');
if(await p.locator('[data-thread-ui=share]').count()){await click('[data-thread-ui=share]');await collect('share');await p.keyboard.press('Escape')}
fs.writeFileSync('qa/v2/icons-'+(process.argv[2]||'after')+'.json',JSON.stringify(Object.values(all)));
assert.deepEqual(errors,[]);
const normalize=s=>s.replace(/<\/(?:path|rect|ellipse|circle|line)>|\/|\s+|(?:stroke(?:-width|-linejoin|-linecap)?|opacity)="[^"]+"/g,'');
const icons=[...require('../../design token/library.json')];
for(const [,id,d] of require('../../design token/project-icons.json')){
 if(d)icons.push({id,body:'<path d="'+d+'"/>'});
}
const rows=Object.values(all).filter(o=>!o.cls.includes('brand-mark'));
assert(rows.length>=70);
if(process.argv[2]==='after')for(const row of rows){
 assert.equal(row.weight,'1.8px');assert.equal(row.cap,'round');
 assert(icons.some(icon=>normalize(icon.body)===normalize(row.k)),row.k)
}
console.log('PASS',rows.length,'rendered icon samples');
}finally{await browser.close()}
})()
