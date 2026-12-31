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
 await wait("document.querySelector('.desk-send')");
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
  for(let i=0;i<3;i++)await click('#desktop-login .primary');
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
  await wait("document.querySelector('#view .art-open')?.innerText.includes('产出 1 个文件') && document.querySelector('#view .sent-files')?.innerText.includes('sample.csv') && /\\d+ 行，\\d+ 列/.test(document.querySelector('#view .turn-ai').innerText)");
  await click('#view .art-open');
  await click('#threadDock .dock-tool[data-tab=files]');
  // 窗口窄时一次只显示列表或预览：先点列表里的文件，再确认预览的是它。
  await click('#threadDock .dock-row[title="文件质量检查.csv"]');
  await wait("threadDock.view&&document.querySelector('#threadDock [data-pane=files]:not([hidden])')?.innerText.includes('文件质量检查.csv')");
  await click('#threadDock .dock-fold');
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
  const sentences=['批量检查这些文件','批量分析这 20 条蛋白序列','批量设计连接肽','批量评分这些窗口','检查数据质量','每周一汇总新论文','新建项目','>A\nGGGGSGGGGSGS','GGGGSGGGGSGSAAKL','ACGTTCAGGTCA','解读 P69905 的功能','从资料库引用一份数据'];
  const failed=await js('(async list=>{const bad=[];document.querySelectorAll("dialog[open]").forEach(d=>d.close());for(const text of list){newChat();go("chat");render();const ask=document.querySelector("#ask");ask.value=text;ask.dispatchEvent(new Event("input",{bubbles:true}));document.querySelector(".desk-send").click();await new Promise(r=>setTimeout(r,120));const dialog=document.querySelector("dialog[open]");if(dialog||S.route!=="chat"||!convOf().some(m=>m.role==="me")||!convOf().some(m=>m.role==="ai"))bad.push(text);dialog?.close();}return bad})('+JSON.stringify(sentences)+')');
  assert.deepEqual(failed,[],'发送后没有进入对话：'+failed.join('、'));
  console.log('PASS every message enters the conversation');
  // 切换选项、分类或展开项目时，控件自己的尺寸和节点不变。
  const steady=await js('(async()=>{const tick=()=>new Promise(r=>setTimeout(r,60)),size=async s=>{for(let i=0;i<40&&!document.querySelector(s);i++)await tick();const r=document.querySelector(s)?.getBoundingClientRect();return r?Math.round(r.width)+"x"+Math.round(r.height):"missing"},same=list=>new Set(list).size===1;newChat();go("chat");render();const model=[],n=[...document.querySelector("#askmdl").options].filter(o=>o.value!=="__manage").length;for(let i=0;i<n;i++){const s=document.querySelector("#askmdl");s.selectedIndex=i;s.dispatchEvent(new Event("change",{bubbles:true}));await tick();model.push(await size(".ctl-mdl .ctl-dd"))}gsOpen();const search=[];for(const b of document.querySelectorAll("[data-gs-category]")){b.click();await tick();search.push(await size("#gs-dlg .gs-box"))}gsClose();const group=document.querySelector(".group-name"),was=group.getAttribute("aria-expanded");group.click();const kept=group.isConnected&&group.getAttribute("aria-expanded")!==was;group.click();return {model:n>1&&same(model)&&model[0]!=="missing",search:search.length===3&&same(search),kept}})()');
  assert.deepEqual(steady,{model:true,search:true,kept:true});
  console.log('PASS dropdown, search dialog and project folding stay in place');
  // 产物不铺在对话里：一行入口打开右侧面板，列表和预览同时在；再点一次收起。PDF 能翻页和缩放。
  const files=await js(`(async()=>{
   const tick=t=>new Promise(r=>setTimeout(r,t||250)),open=id=>openSession(SESSIONS.find(s=>s.id==='example-'+id)),q=s=>document.querySelector(s),out={};
   open('seekbrain-turn');await tick();out.figures=document.querySelectorAll('#view .turn-ai :is(figure,canvas)').length;
   open('seq-read');await tick();const card=()=>q('#view .art-open');out.closed=!threadDock.open;
   card().click();await tick(400);q('#threadDock .dock-tool[data-tab=files]').click();await tick();out.list=document.querySelectorAll('#threadDock .dock-row').length;
   [...document.querySelectorAll('#threadDock .dock-row')].find(r=>r.title.endsWith('.pdf')).click();
   await tick(700);const box=q('#threadDock .pdf-view'),pages=box.querySelector('.pdf-pages'),wide=pages.offsetWidth;
   box.querySelector('[data-pdf=next]').click();await tick(900);out.page=box.querySelector('input').value;
   box.querySelector('[data-pdf=in]').click();out.zoomed=pages.offsetWidth>wide*1.2;box.querySelector('[data-pdf=fit]').click();out.fit=pages.offsetWidth===wide;
   card().click();await tick();out.toggled=!threadDock.view;return out})()`);
  assert.deepEqual(files,{figures:0,closed:true,list:4,page:'2',zoomed:true,fit:true,toggled:true});
  console.log('PASS output list and PDF preview');
  assert.deepEqual(await js(`Promise.all(['clipboard-write','clipboard-read','geolocation','notifications'].map(async name=>(await navigator.permissions.query({name})).state))`),['granted','denied','denied','denied']);
  console.log('PASS copy is allowed and other permissions stay denied');
  // 回答正文里不铺代码和序列：它们是文件，在右侧查看和复制（执行过程里的脚本不算，那是这一步的记录）。
  const code=await js(`(async()=>{
   const tick=()=>new Promise(r=>setTimeout(r,300)),out={blocks:0};
   for(const x of SESSIONS){openSession(x);await new Promise(r=>setTimeout(r,40));out.blocks+=document.querySelectorAll('#view .turn-ai .turn-p pre').length}
   openSession(SESSIONS.find(s=>s.id==='example-linker'));await tick();
   const f=threadDock.cards.find(c=>c.name==='模拟蛋白质序列.fasta').file;out.fasta=(await f.d.make()).split('\\n')[1].length;
   document.querySelector('#view .art-open').click();document.querySelector('#threadDock .dock-tool[data-tab=files]').click();await tick();
   [...document.querySelectorAll('#threadDock .dock-row')].find(r=>r.title==='模拟蛋白质序列.fasta').click();await tick();
   out.copy=document.querySelectorAll('#threadDock .seq-view .dock-copy').length;return out})()`);
  assert.deepEqual(code,{blocks:0,fasta:72,copy:1});
  console.log('PASS code and sequences open in the side panel');
  // 序列组件：都在右侧面板打开，对话里不留图。换范围、换指标、换候选时高度不变，非法位置不会移动选中。
  const seq=await js(`(async()=>{
   const tick=()=>new Promise(r=>setTimeout(r,250)),out={};
   for(const id of ['score','read','variant','continue']){
    openSession(SESSIONS.find(s=>s.id==='example-seq-'+id));await tick();
    out.inline=(out.inline||0)+document.querySelectorAll('#view seq-view').length;
    document.querySelector('#view .art-open').click();document.querySelector('#threadDock .dock-tool[data-tab=files]').click();await tick();
    for(const key of threadDock.cards.filter(c=>c.node?.querySelector('seq-view')).map(c=>c.key)){
     document.querySelector('#threadDock .dock-row[data-row="'+key+'"]').click();await tick();const v=document.querySelector('#threadDock .dock-page seq-view');
     const q=s=>v.shadowRoot.querySelector(s),heights=new Set([v.offsetHeight]),log=[v.offsetWidth,v.offsetHeight];
     for(const b of v.shadowRoot.querySelectorAll('[data-span],[data-tab],[data-cand]')){b.click();heights.add(v.offsetHeight);log.push(b.innerText.trim().slice(0,6)+' '+v.offsetHeight)}
     const go=n=>{q('form input').value=n;q('form').requestSubmit()};go(v.total);const last=v.st.sel;heights.add(v.offsetHeight);go(v.total+1);
     out[v.getAttribute('kind')]=heights.size===1&&last===v.total&&v.st.sel===last&&q('form').classList.contains('bad')||log.concat('末位 '+last,'越界后 '+v.st.sel,q('form').className).join(' | ');
    }
   }return out})()`);
  assert.deepEqual(seq,{inline:0,seqScore:true,seqRead:true,seqVariant:true,seqGrow:true,seqProtein:true});
  console.log('PASS sequence views');
 }
 fs.writeFileSync(path.join(dir,restart?'pass1':'pass0'),'ok');
 console.log('PASS Electron project and chat '+restart);
};
