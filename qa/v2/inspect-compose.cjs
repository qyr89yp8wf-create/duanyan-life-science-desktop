const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
const url=require('url').pathToFileURL(process.cwd()+'/dist/www/index.html').href;
(async()=>{
const browser=await chromium.launch({channel:'chrome'});
const p=await browser.newPage({viewport:{width:1050,height:860},acceptDownloads:true});p.setDefaultTimeout(3500);
const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
await p.addInitScript(()=>{localStorage.setItem('dy_keepTest','1');window.duanyanFrame=true});
const wait=(ms=200)=>p.waitForTimeout(ms),click=s=>p.locator(s).first().click(),snap=async id=>{await p.mouse.move(0,0);await wait();await p.screenshot({path:'delivery/checks/'+id+'.png'})};
try{await p.goto(url);
await p.setViewportSize({width:1366,height:768});await wait();await p.evaluate(()=>openSession(SESSIONS.find(s=>s.id==='example-hemoglobin')));await wait();
await click('[data-thread-ui=share]');await click('#share-dialog article button:not([hidden])');assert(await p.locator('#share-dialog .expanded').isVisible());await p.keyboard.press('Escape');
await p.evaluate(()=>{S.useTools=['蛋白质理解与设计'];render()});await wait();
for(const width of [1180,1080,1024,906,880]){
 await p.setViewportSize({width,height:650});await wait();
 if(await p.evaluate(()=>!!S.collapsed))await p.evaluate(()=>toggleDesktopSidebar());await wait();
 await p.locator('.rw-sidebar-resize').press('End');await wait();await p.locator('.dock-grip').press('End');await wait();await p.evaluate(()=>document.activeElement.blur());await wait();
 let box=await p.evaluate(()=>{const b=document.querySelector('.ask-bar');return [innerWidth,b.clientWidth,b.scrollWidth,b.offsetHeight,document.querySelector('#side').offsetWidth,[...b.querySelectorAll('[data-desk=project],[data-act=askfile],.rw-picker-toggle,.rw-chosen-tool,.skin-pick,.desk-send')].map(e=>[e.offsetWidth,e.getBoundingClientRect().y+e.offsetHeight/2])]});
 console.log(JSON.stringify(box));assert.equal(box[1],box[2]);assert(box[5].every(([w,y])=>w>=25&&Math.abs(y-box[5][0][1])<2));assert.equal(box[5].length,6);
 if(width===906)await snap('toolbar-limit')
}
assert.deepEqual(errors,[])
}finally{await browser.close()}
})()
