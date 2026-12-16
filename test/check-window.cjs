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
 fs.writeFileSync(path.join(dir,restart?'pass1':'pass0'),'ok');
 console.log('PASS Electron project and chat '+restart);
};
