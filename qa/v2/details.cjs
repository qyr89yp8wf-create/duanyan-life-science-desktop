const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
const url=require('url').pathToFileURL(process.cwd()+'/dist/www/index.html').href;
(async()=>{
const browser=await chromium.launch({channel:'chrome'});
const p=await browser.newPage({viewport:{width:1366,height:768},acceptDownloads:true});p.setDefaultTimeout(3500);
const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
await p.addInitScript(()=>{localStorage.setItem('dy_keepTest','1');window.duanyanFrame=true});
const wait=(ms=200)=>p.waitForTimeout(ms),click=s=>p.locator(s).first().click(),snap=async id=>{await p.mouse.move(0,0);await wait();await p.screenshot({path:dir+id+'.png'})};
const phase=process.argv[2]||'after',dir='delivery/details/'+phase+'/';fs.mkdirSync(dir,{recursive:true});
try{await p.goto(url);

const go=async r=>{await p.evaluate(r=>go(r),r);await wait(100)};
async function shot(id){
 await snap(id);
 console.log(id,await p.evaluate(()=>[S.route,document.getElementById('view').scrollWidth-document.getElementById('view').clientWidth,document.querySelector('#view').innerText.slice(0,66)]))
}
await go('researchdesk');await shot('work');await click('[data-rw=deskAttention]');await wait();await click('[data-rw=batch]');await shot('batch');
if(await p.locator('[data-rw=run]').count()){await click('[data-rw=run]');await shot('run')}
await go('researchdesk');await click('[data-rw=watchOpen]');await shot('watch');
await go('shelf');await click('[data-rw=toolDetail]');await shot('tool');await p.locator('.td-examples').scrollIntoViewIfNeeded();await snap('example');
await go('data');await click('[data-rw=dbPick][data-id=pub]');await click('[data-rw=ccOpen]');await shot('dataset');
await click('[data-rw=ccBack]');await click('[data-rw=dbPick][data-id=mine]');await shot('files');
await click('[data-rw=dbPick][data-id=external]');await p.fill('[data-ext-form] input','P69905');await p.keyboard.press('Enter');await wait(800);await shot('external');
console.log('errors',errors);assert.deepEqual(errors,[])
}finally{await browser.close()}
})()
