const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
const base=require('url').pathToFileURL(process.cwd()+'/dist/www/index.html').href;
(async()=>{const b=await chromium.launch({channel:'chrome'});const out={questions:[],dimensions:[],errors:[]};try{
const p=await b.newPage({viewport:{width:1366,height:768},colorScheme:'dark'});
p.on('pageerror',e=>out.errors.push(e.message));p.setDefaultTimeout(3000);
await p.addInitScript(()=>{localStorage.setItem('dy_theme',JSON.stringify('dark'));localStorage.setItem('dy_keepTest','1')});
await p.goto(base);await p.evaluate(()=>document.fonts.ready);
const C=async s=>p.locator(s).first().click();
const theme=()=>p.evaluate(()=>[document.documentElement.dataset.theme,getComputedStyle(document.documentElement).getPropertyValue('--paper'),getComputedStyle(document.querySelector('.start-compose')).backgroundColor]);
out.darkOS=await theme();await p.emulateMedia({colorScheme:'light'});out.lightOS=await theme();assert.deepEqual(out.darkOS,out.lightOS);assert.equal(out.lightOS[0],'light');
const ss=async name=>{await p.mouse.move(0,0);await p.waitForTimeout(200);await p.screenshot({path:'delivery/checks/'+name+'.png'})};
assert.equal(await p.locator('.start-scenes,.start-tools,[data-theme-set]').count(),0);
const start=await p.locator('[data-rw=startPrompt]').evaluateAll(a=>a.map(el=>el.dataset.id));
await C('[data-rw=swapQuestions]');
const other=await p.locator('[data-rw=startPrompt]').evaluateAll(a=>a.map(el=>el.dataset.id));
await C('[data-rw=swapQuestions]');
let keys=[...new Set([...start,...other])];console.log('available',keys.length);assert.equal(keys.length,16);
for(const key of keys){
 await p.evaluate(()=>newChat());
 let btn='[data-rw=startPrompt][data-id="'+key+'"]';
 if(!await p.locator(btn).count())await C('[data-rw=swapQuestions]');
 await p.fill('#ask','已有草稿');
 const expected=await p.locator(btn).getAttribute("data-tooltip"); await C(btn);
 let item=await p.evaluate(([key,expected])=>{const tool=({protein:'蛋白质理解与设计',resist:'基因序列分析',vcell:'虚拟细胞',sleep:'脑机理分析',database:'数据库检索',lit:'文献检索',darkvirome:'病毒暗物质挖掘',externaldb:'外部数据库检索'})[key.split('/')[0]];return {key,tool,selected:document.querySelector('.rw-chosen-tool')?.innerText.includes(tool),draft:document.querySelector('#ask').value==='已有草稿\n'+expected,focus:document.activeElement.id,unsent:convOf().length===0}},[key,expected]);
 out.questions.push(item);assert(item.selected&&item.draft&&item.focus==='ask'&&item.unsent,JSON.stringify(item));
}
for(const [width,height] of [[1366,768],[1920,1080],[1024,768],[906,556],[840,580]]){
 await p.setViewportSize({width,height});await p.evaluate(()=>newChat());await p.waitForTimeout(170);
 const info=await p.evaluate(()=>{let els=[...document.querySelectorAll('#side .nav[data-navid]')].filter(e=>e.offsetWidth);
 return {w:innerWidth,gaps:els.slice(1).map((e,i)=>e.getBoundingClientRect().top-els[i].getBoundingClientRect().bottom),border:getComputedStyle(document.querySelector('.skin-side-top')).borderBottomWidth,tools:document.querySelector('.rw-picker-toggle span').getBoundingClientRect().height,overflow:document.querySelector('#view').scrollWidth-document.querySelector('#view').clientWidth,questions:[...document.querySelectorAll('[data-rw=startPrompt]')].every(e=>e.getBoundingClientRect().bottom<=innerHeight+1),bg:getComputedStyle(document.querySelector('.rw-home'),'::before').backgroundImage.includes('research-chat-bg')}});
 console.log(info);out.dimensions.push(info);assert(info.gaps.every(n=>n===0)&&info.questions&&info.border==='0px'&&info.tools<=22&&info.overflow===0&&info.bg);
 if(width===1024||width===1920||width===840)await ss('home-'+width);
 if(await p.isVisible('#rw-menu'))await C('#rw-menu');else if(await p.evaluate(()=>!!S.collapsed))await C('.side-toggle');
 await C('[data-add-group]');assert.equal(await p.locator('#project-editor .v2-appearance label:visible').count(),12);assert.equal(await p.locator('#project-editor summary').count(),0);if(width===906)await ss('project-compact');await p.keyboard.press('Escape');
 if(await p.locator('body.rw-drawer-open').count())await p.keyboard.press('Escape');
 await C('.rw-picker-toggle');await C('#rw-tool-choices [data-id=protein]');assert(await p.locator('.rw-chosen-tool').isVisible());await C('[data-rmtool]');assert.equal(await p.locator('.rw-chosen-tool:visible').count(),0);
}
assert.deepEqual(out.errors,[]);console.log('PASS launch');
}finally{fs.writeFileSync('delivery/checks/launch.json',JSON.stringify(out,null,2));await b.close()}})()
