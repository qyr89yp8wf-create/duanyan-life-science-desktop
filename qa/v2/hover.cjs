const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
(async()=>{
const browser=await chromium.launch({channel:'chrome'});
const p=await browser.newPage({viewport:{width:1366,height:820},acceptDownloads:true});p.setDefaultTimeout(3500);
const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
await p.addInitScript(()=>{localStorage.setItem('dy_keepTest','1');window.duanyanFrame=true});
const wait=(ms=200)=>p.waitForTimeout(ms),click=s=>p.locator(s).first().click();
const path=require('node:path');
const base='delivery/hover/';fs.mkdirSync(base,{recursive:true});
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
const hover=async selector=>{await p.locator(selector).first().hover();await wait(600)};
const tip=async()=>p.locator('#control-tooltip:popover-open').count();
const bg=selector=>p.locator(selector).first().evaluate(el=>getComputedStyle(el).backgroundColor);
const clear='rgba(0, 0, 0, 0)';
const state=selector=>p.locator(selector).first().evaluate(el=>{
 const st=getComputedStyle(el);
 return [st.backgroundColor,st.color,st.fontSize,st.fontWeight,st.borderRadius,st.height];
});
const away=async()=>{await p.mouse.move(0,0);await wait(170)};
const move=async selector=>{await p.locator(selector).first().hover();await wait(190)};
const plain=async selector=>{
 await move(selector);
 assert.equal(await bg(selector),clear,selector);
 assert.equal(await p.locator(selector).first().evaluate(el=>getComputedStyle(el).textDecorationLine),'none');
};
await goTo('chat');
const active=await state('[data-navid=chat]'),normal=await state('[data-navid=data]');
await move('[data-navid=data]');const hovered=await state('[data-navid=data]');
console.log('Primary nav',active,normal,hovered);
await move('.ask-bar .ctl-ic');const toolbar=await bg('.ask-bar .ctl-ic');assert.notEqual(toolbar,clear);
await hover('.ctl-mdl .ctl-dd');assert.equal(await bg('.ctl-mdl .ctl-dd'),toolbar);assert.equal(await tip(),0);
await shot('composer');
await move('.history-item');await hover('.history-more');assert.equal(await bg('.history-more'),clear);
assert.equal(await p.innerText('#control-tooltip:popover-open'),'更多操作');await shot('sidebar');
await away();
for(const route of ['settings','set','apikey']){
 await goTo(route);await away();
 const on='.settings-menu .on',off='.settings-menu .db-tab:not(.on)';
 assert.deepEqual(await state(on),active);assert.deepEqual(await state(off),normal);
 await move(on);assert.deepEqual(await state(on),active);
 await move(off);assert.deepEqual(await state(off),hovered);
 if(route==='settings')await shot('settings');
}
await p.setViewportSize({width:1024,height:768});await goTo('researchdesk');await wait(250);
await plain('#desk-plans .rd-heading .link');await plain('#desk-active .rd-heading .link');
const disabled='#desk-active .rw-btn.link:disabled';
await plain(disabled);assert.equal((await state(disabled))[1],'rgb(128, 128, 128)');
await plain('#desk-active .row-action-strip [data-rw=batch]');await shot('table');
const more='#desk-exceptions .row-action-more:visible';
await hover(more);await shot('overflow');assert.equal(await bg(more),clear);assert.equal(await tip(),0);
assert.equal(await p.locator('.row-action-menu:popover-open').count(),1);
await move('.row-action-menu:popover-open button');
assert.equal(await p.locator('.row-action-menu:popover-open').count(),1);
assert.equal(await tip(),0);
await p.keyboard.press('Escape');await away();await click('#desk-active [data-rw=batch]');await plain('[data-rw=back]');await shot('back');
await goTo('tasklist');await click('[data-rw=tab][data-id=批量任务]');await plain('#rw-task-body .row-action-strip .rw-btn.link:visible');
await goTo('data');await click('[data-rw=dbPick][data-id=mine]');await plain('[data-dataset-body] .row-action-strip .rw-btn.link:visible');
assert.deepEqual(errors,[]);console.log('PASS pointer states, disabled label, overflow tooltip exclusion, model, settings navigation and table actions');
}finally{await browser.close()}
})()
