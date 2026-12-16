const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
const url=require('url').pathToFileURL(process.cwd()+'/dist/www/index.html').href;
(async()=>{
const browser=await chromium.launch({channel:'chrome'});
const p=await browser.newPage({viewport:{width:1366,height:820},acceptDownloads:true});p.setDefaultTimeout(3500);
const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
await p.addInitScript(()=>{localStorage.setItem('dy_keepTest','1');window.duanyanFrame=true});
const wait=(ms=200)=>p.waitForTimeout(ms),click=s=>p.locator(s).first().click(),snap=async id=>{await p.mouse.move(0,0);await wait();await p.screenshot({path:'delivery/checks/'+id+'.png'})};
const path=require('node:path');
const phase='local',base='delivery/empty-project/';fs.mkdirSync(base,{recursive:true});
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
await wait(360);
const group='#chatGroups section:has-text("空项目验收") ',newChat=group+'[data-group-chat]';
const history=group+'[data-history-open]';
const reload=async()=>{await p.reload();await p.waitForSelector('#ask');await wait(300)};
const assertEmpty=async()=>{
 await p.locator(group+'.project-empty').waitFor();
 assert.equal(await p.locator(group+'.project-empty').innerText(),'暂无对话');
 assert.equal(await p.locator(history).count(),0);
 assert.equal(await p.locator('.v2-home-top,.rw-chat-title').count(),0);
 const state=await p.evaluate(()=>{
   keepNow();
   const group=chatGroups.find(g=>g.name==='空项目验收');
   return [group.members.length,SESSIONS.some(s=>s.id===S.sid),JSON.parse(localStorage.dy_keep).sessions.some(s=>s.id===S.sid),LS.get('research_runs_v1',{}).refs[S.sid]];
 });
 assert.deepEqual(state,[0,false,false,undefined]);
};
await click('[data-add-group]');await p.fill('#groupName','空项目验收');await click('#project-editor [value=ok]');await wait();
await assertEmpty();await capture('empty');
await click(group+'.group-name');assert.equal(await p.locator(group+'.project-empty').count(),0);
await click(newChat);await wait();await assertEmpty();
await p.fill('#ask','这是一条尚未提交的问题');await wait(500);await assertEmpty();
await p.hover(group+'.group-name');await wait(720);assert.match(await p.innerText('#conversation-preview'),/0 次对话/);
await p.mouse.move(0,0);
await click('[data-act=askfile]');const [fc]=await Promise.all([p.waitForEvent('filechooser'),click('[data-go=__up]')]);
await fc.setFiles({name:'unsent.txt',mimeType:'text/plain',buffer:Buffer.from('QA')});await click('[data-desk=attach]');
await p.waitForSelector('.rw-ref');await assertEmpty();await reload();await assertEmpty();
assert.equal(await p.inputValue('#ask'),'');assert.equal(await p.locator('.rw-ref').count(),0);
console.log('PASS empty project, collapse, no history for unsent text or attachments');
await click(newChat);await click('[data-act=askfile]');await click('[data-go=__mat]');
await p.locator('.ref-result input:enabled').first().check();await click('.database-picker .primary');await p.waitForSelector('.rw-ref');
await assertEmpty();await reload();await assertEmpty();
await click(newChat);await click(newChat);await assertEmpty();await capture('compose');
await p.fill('#ask','请检查文件质量');await click('.desk-send');await wait(350);
assert.equal(await p.locator(history).count(),1);
assert.match(await p.innerText(history),/请检查文件质量/);
assert.equal(await p.locator(group+'.project-empty').count(),0);
await capture('sent');
await p.fill('#ask','保留已有对话的草稿');await wait(550);await reload();
assert.equal(await p.inputValue('#ask'),'保留已有对话的草稿');assert.equal(await p.locator(history).count(),1);
console.log('PASS database refs, first send, persistence, existing thread draft');
await click(newChat);await p.fill('#ask','你好，今天有什么安排');await click('.desk-send');await wait(550);
assert.equal(await p.locator(history).count(),2);await reload();assert.equal(await p.locator(history).count(),2);
await p.evaluate(()=>{
 const id='s1234567890';
 const project=chatGroups.find(g=>g.name==='空项目验收');project.members.unshift(id);
 SESSIONS.unshift({id,title:'本地文件分析',groupDraft:true,at:nowStamp()});CONV[id]=[];
 S.sid=id;saveChatGroups();keepNow();
 LS.set('review_active',id);LS.set('review_drafts',{[id]:'旧版空白输入'});
});
await reload();
assert.equal(await p.locator(history).count(),2);
assert.equal(await p.inputValue('#ask'),'');
assert(!await p.evaluate(()=>JSON.stringify([SESSIONS,chatGroups,LS.get('desk_sidebar',[])]).includes('s1234567890')));
console.log('PASS ordinary message and legacy cleanup without losing saved chats');
assert.deepEqual(errors,[]);
}finally{await browser.close()}
})()
