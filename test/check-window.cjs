const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
module.exports=async(win,dir)=>{
 const js=s=>win.webContents.executeJavaScript(s);
 const wait=async s=>{
  for(let i=0;i<80;i++){
   if(await js('!!('+s+')'))return;
   await new Promise(resolve=>setTimeout(resolve,100));
  }
  throw Error(s+' '+await js("document.body.innerText.slice(-250)"));
 };
 const click=sel=>js('document.querySelector('+JSON.stringify(sel)+').click()');
 await wait("document.querySelector('[data-desk=project]')");
 assert.equal(await js("typeof require"),'undefined');
 await wait("document.querySelector('#chatGroups').textContent.includes('本地项目')");
 const request=async(action,id='',rel='',text='')=>{
  const result=await js('window.desktopAPI.request(...'+JSON.stringify([action,id,rel,text])+')');
  assert.ok(!result.error,result.error);return result.value;
 };
 const ws=await request('workspace');
 assert.equal(ws.name,'默认项目');
 const skills=await request('skillList');
 const skill=path.join(skills.root,'demo');
 fs.mkdirSync(skill,{recursive:true});fs.writeFileSync(path.join(skill,'SKILL.md'),'# demo');
 assert.ok((await request('skillList')).items.some(x=>x.id==='demo'));
 assert.equal(await request('skillRead','demo'),'# demo');
 await request('skillRemove','demo','',skills.root);
 assert.ok(!fs.existsSync(skill));
 console.log('PASS default workspace and skills');
 const restart=fs.existsSync(path.join(dir,'export.txt'));
 if(!restart){
  await wait("document.querySelector('#desktop-login[open] .primary')");
  await click('#desktop-login .primary');
  await click('#desktop-login .primary');
  await wait("!document.querySelector('#desktop-login[open]')");
  await click('[data-add-group]');
  await wait("document.querySelector('#project-editor[open]')");
  await click('#project-editor [data-folder-pick]');
  await wait("document.querySelector('#groupName').value==='测试项目'");
  await click('#project-editor [type=submit]');
  await wait("document.querySelector('[title=\"sample.csv\"]')");
  await click('[title="sample.csv"]');
  await wait("document.querySelector('#desk pre')?.innerText.includes('A,42')");
  await click('[data-desk=toggle]');
  await click('[data-desk=attach]');
  await wait("document.querySelector('.rw-ref')?.textContent.includes('sample.csv')");
  await js("let a=document.querySelector('#ask');a.value='检查文件质量';a.dispatchEvent(new Event('input',{bubbles:true}));agentSend();keepNow()");
  await wait("document.body.innerText.includes('检查文件质量表.csv') && document.body.innerText.includes('已上传')");
  assert.equal(await js("document.querySelectorAll('[data-thread-ui=share]').length"),0);
  await js("window.dispatchEvent(new KeyboardEvent('keydown',{key:'s',ctrlKey:true,metaKey:true}))");
  await wait("!document.getElementById('desk-note').hidden");
  assert.match(fs.readFileSync(path.join(dir,'export.txt'),'utf8'),/sample.csv/);
 }else{
  await wait("document.querySelector('.v2-context')?.textContent.includes('测试项目')");
  await wait("document.querySelector('#view').innerText.includes('sample.csv')");
  await js('window.localProjects()');
  await wait("document.querySelector('[title=\"sample.csv\"]')");
 }
 // 发送的消息必须进入对话，不能弹窗拦下，也不能离开对话页。
 if(restart){
  const sentences=['批量检查这些文件','批量分析这 20 条蛋白序列','批量设计连接肽','批量评分这些窗口','检查数据质量','每周一汇总新论文','新建项目','>A\nGGGGSGGGGSGS','GGGGSGGGGSGSAAKL','ACGTTCAGGTCA','解读 P69905 的功能','从数据库引用一份数据'];
  const failed=await js('(async list=>{const bad=[];document.querySelectorAll("dialog[open]").forEach(d=>d.close());for(const text of list){newChat();go("chat");render();const ask=document.querySelector("#ask");ask.value=text;ask.dispatchEvent(new Event("input",{bubbles:true}));document.querySelector(".desk-send").click();await new Promise(r=>setTimeout(r,120));const dialog=document.querySelector("dialog[open]");if(dialog||S.route!=="chat"||!convOf().some(m=>m.role==="me")||!convOf().some(m=>m.role==="ai"))bad.push(text);dialog?.close();}return bad})('+JSON.stringify(sentences)+')');
  assert.deepEqual(failed,[],'发送后没有进入对话：'+failed.join('、'));
  console.log('PASS every message enters the conversation');
 }
 fs.writeFileSync(path.join(dir,restart?'pass1':'pass0'),'ok');
 console.log('PASS Electron project and chat '+restart);
};
