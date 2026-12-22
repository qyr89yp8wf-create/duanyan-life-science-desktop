const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
(async()=>{
const browser=await chromium.launch({channel:'chrome'});
const p=await browser.newPage({viewport:{width:1366,height:820},acceptDownloads:true});p.setDefaultTimeout(3500);
const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
await p.addInitScript(()=>{localStorage.setItem('dy_keepTest','1');window.duanyanFrame=true});
const wait=(ms=200)=>p.waitForTimeout(ms),click=s=>p.locator(s).first().click();
const path=require('node:path');
const base='delivery/interactions/';fs.mkdirSync(base,{recursive:true});
const dir=path.resolve(process.argv[2]||'dist/www');
await p.route('**/*',async route=>{
 const u=new URL(route.request().url());
 if(u.origin!=='https://duanyan.local')return route.abort();
 const f=path.resolve(dir,'.'+decodeURIComponent(u.pathname));
 if(!f.startsWith(dir+path.sep)||!fs.existsSync(f))return route.abort();
 return route.fulfill({path:f});
});
const goTo=async r=>{await p.evaluate(r=>go(r),r);await wait(100)};
const skillRoot=path.join(process.env.LOCALAPPDATA||'.','DuanyanDesktopV2','Data','Workspace','Skills');
const installed=path.join(skillRoot,'scanpy','SKILL.md');
const text=fs.existsSync(installed)?fs.readFileSync(installed,'utf8'):'---\nname: scanpy\n---\n'+'# Scanpy\n\n## Heading\n\n**Strong**\n\n\x60\x60\x60js\n1\n\x60\x60\x60\n'+'Sample text. '.repeat(1700);
await p.addInitScript(({root,text})=>{
 const bridge=window.chrome.webview=new EventTarget();
 bridge.postMessage=({action,key})=>{
  const value=action==='skillList'?{root,items:[{id:'scanpy',head:text.slice(0,1800)}]}:action==='skillRead'?text:null;
  queueMicrotask(()=>bridge.dispatchEvent(new MessageEvent('message',{data:{key,value}})));
 };
},{root:skillRoot,text});
try{
await p.goto('https://duanyan.local/index.html');
await wait(360);
const shot=async name=>{await wait(300);await p.screenshot({path:base+name+'.png'})};
const hover=async selector=>{await p.locator(selector).first().hover();await wait(600)};
const tip=async()=>p.locator('#control-tooltip:popover-open').count();
const bg=selector=>p.locator(selector).first().evaluate(el=>getComputedStyle(el).backgroundColor);
const open=async id=>{await p.evaluate(id=>openSession(SESSIONS.find(s=>s.id===id)),id);await wait(300)};
const inspect=sel=>p.locator(sel).evaluateAll(nodes=>nodes.slice(0,12).map(el=>{const s=getComputedStyle(el);return [el.className,s.borderTopWidth,s.borderBottomWidth,s.boxShadow,s.backgroundColor,s.padding,s.width,s.maxWidth,s.height,s.overflow,getComputedStyle(el,'::after').content]}));
const dims=async(width,height)=>{await p.setViewportSize({width,height});await wait(200)};
const esc=async()=>{await p.keyboard.press('Escape');await wait(150)};
const dock='.dock-chart-link';
await open('example-nexominer-struct');
for(const flag of [true,false,true,false,true]){
 await p.mouse.move(1,1);await wait(160);
 assert.equal(await p.locator('#threadDock').isVisible(),flag);
 assert.equal(await bg(dock),flag?'rgb(221, 230, 237)':'rgba(255, 255, 255, 0.7)');
 await p.locator(dock).first().hover();await wait(160);
 assert.equal(await bg(dock),flag?'rgb(221, 230, 237)':'rgb(241, 244, 247)');
 assert.equal(await p.locator(dock).first().getAttribute('aria-expanded'),String(flag));
 await click(dock);await wait(180);
}
console.log('Dock toggles after automatic and explicit opening');
await click('[data-reply-action=more]');await click('[data-pick=feedback]');await wait();
const feedback='.reply-feedback';
await shot('feedback');
assert(await p.locator(feedback+' [type=submit]').isDisabled());
await p.fill(feedback+' textarea','检查附件和说明区域');await p.setInputFiles(feedback+' input[type=file]',base+'feedback.png');
assert.equal(await p.locator('.feedback-images img').count(),1);
await dims(840,580);await shot('feedback-small');
const bounds=await p.locator(feedback+' footer button').boundingBox();assert(bounds.y+bounds.height<=580);
await click('.feedback-images button');assert.equal(await p.locator('.feedback-images img').count(),0);
const imageList=Array.from({length:7},(_,i)=>({name:'image-'+(i+1)+'.png',mimeType:'image/png',buffer:fs.readFileSync(base+'feedback.png')}));
const add=async list=>{await p.setInputFiles(feedback+' input[type=file]',list);await wait(150)};
const checkLimit=async()=>{
 assert.deepEqual(await p.locator('.feedback-images img').evaluateAll(list=>list.map(el=>el.alt)),imageList.slice(0,6).map(f=>f.name));
 assert(await p.locator('.feedback-pick').isDisabled());
 assert.match(await p.innerText('.feedback-warning'),/6/);
 const warning=await p.locator('.feedback-warning').boundingBox(),log=await p.locator('.feedback-log').boundingBox(),photos=await p.locator('.feedback-images').boundingBox();
 assert(warning.y>=photos.y+photos.height-1&&warning.y+warning.height<=log.y);
 console.log('feedback warning',await p.locator('.feedback-warning').evaluate(el=>getComputedStyle(el).color));
};
await add(imageList);await checkLimit();await shot('feedback-limit');
for(let i=0;i<6;i++)await click('.feedback-images button');
assert(!await p.locator('.feedback-warning').isVisible());assert(await p.locator('.feedback-pick').isEnabled());
await add(imageList.slice(0,2));await add(imageList.slice(2));await checkLimit();
await click('.feedback-images button');assert(!await p.locator('.feedback-warning').isVisible());
await add([imageList[6]]);assert.equal(await p.locator('.feedback-images img').count(),6);
assert(!await p.locator('.feedback-warning').isVisible());
await click(feedback+' [type=submit]');await p.waitForSelector(feedback,{state:'detached'});
await dims(1366,820);await open('example-completed-fasta');
await p.locator('.reply-files').first().scrollIntoViewIfNeeded();await wait(1600);await hover('.reply-files .thread-file-link');await shot('files');
assert.equal(await bg('.reply-files .thread-file-link'),'rgba(0, 0, 0, 0)');
assert.equal(await bg('.reply-files .thread-file-row'),'rgb(237, 241, 244)');
const rows=await inspect('.reply-files>.thread-file-row');console.log('files',rows.map(r=>r.slice(1,3)));
assert.deepEqual(rows.map(r=>r.slice(1,3)),[['0px','0px'],['1px','0px']]);
await goTo('shelf');await click('[data-key=skills]');await click('[data-kind=local] [data-sk=detail]');
for(const selector of ['h1','h2','strong','pre code'])assert(await p.locator('.skill-markdown '+selector).count(),selector);
assert(!await p.locator('.skill-markdown script,.skill-markdown img').count());
assert(!(await p.innerText('.skill-markdown h1')).includes('#'));
assert(!(await p.locator('.skill-markdown strong').first().innerText()).includes('**'));
for(const [w,h] of [[840,580],[1024,768],[1366,820],[1920,1080]]){
 await dims(w,h);const box=await p.locator('.skill-detail').boundingBox();
 console.log('skill detail',w,box.width,box.height);assert(box.width>=Math.min(860,w-70)&&box.width<w&&box.height>=h*.8&&box.height<h);
 assert(await p.locator('.skill-content').evaluate(x=>x.scrollHeight>x.clientHeight&&x.scrollWidth<=x.clientWidth));
 if(w===1366)await shot('skill');
}
await esc();await dims(1366,820);await click('[data-navid=chat]');
await p.fill('#ask','@');await wait(200);await p.mouse.move(10,10);await shot('mentions');
const sections=await p.locator('.mention-heading').allTextContents();console.log(sections);assert.deepEqual(sections.slice(0,3),['文件','插件','技能']);
await p.keyboard.press('ArrowUp');await wait();
assert(await p.locator('.mention-list .is-on').evaluate(el=>{const r=el.getBoundingClientRect(),b=el.parentElement.getBoundingClientRect();return r.top>=b.top&&r.bottom<=b.bottom+1}));
await p.keyboard.press('ArrowDown');await wait();
assert.equal(await p.locator('.mention-list .is-on').getAttribute('data-ati'),'0');
await p.fill('#ask','@Scanpy');await wait();assert.deepEqual(await p.locator('.mention-heading').allTextContents(),['技能']);
await esc();await p.fill('#ask','');
const gray='rgb(241, 244, 247)',blue='rgb(221, 230, 237)';
const inspectChoices=async (name,selected,other)=>{
 await p.locator(other).first().hover();await wait(210);
 console.log(name,selected&&await bg(selected),await bg(other));await shot(name);
 assert.equal(await bg(other),gray);
 if(selected){
  assert.equal(await bg(selected),blue);
  await p.locator(selected).first().hover();await wait(150);assert.equal(await bg(selected),blue);
 }
};
await click('[data-desk=project]');await inspectChoices('projects','.desk-options [aria-checked=true]','.desk-options [aria-checked=false]');await esc();
await click('[data-act=askfile]');await inspectChoices('add-files',null,'#menu button.menu-i');await esc();
await click('.ctl-mdl button');await inspectChoices('models','#menu [aria-checked=true]','#menu [aria-checked=false]');await esc();
await click('.rw-picker-toggle');await click('#rw-tool-choices [data-rw=chooseTool]');await wait();
await click('.rw-picker-toggle');await inspectChoices('tools','#rw-tool-choices [aria-pressed=true]','#rw-tool-choices [aria-pressed=false]');
assert.equal(await bg('.rw-picker-toggle'),'rgba(0, 0, 0, 0)');
await esc();await p.locator('.rw-picker-toggle').focus();await p.keyboard.press('Enter');await wait();
assert(await p.locator('#rw-tool-choices button:focus').count());await p.keyboard.press('ArrowDown');await esc();
assert(await p.locator('.rw-picker-toggle:focus').count());assert.deepEqual(errors,[]);console.log('PASS interaction details');
}finally{await browser.close()}
})()
