// Runs in the same scope as the MVP so native references use its existing conversation store.
{
const native=window.desktopAPI||window.chrome?.webview, pending=new Map();
// 网页里打开时，依赖客户端的入口先标出来，别等点了才说
if(!native)document.documentElement.dataset.deskOnly='1';
const folder='M2.5 6a2 2 0 0 1 2-2h5l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2z';
const icons={folder,file:'M5 3h9l5 5v13H5z M14 3v6h5 M8 13h8M8 17h5',save:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',back:'M18 12H6m5-5-5 5 5 5',close:'M6 6l12 12M6 18 18 6',refresh:'M20 11a8 8 0 1 0-2 6M20 5v6h-6',open:'M13 4h7v7M20 4l-9 9M10 5H4v15h15v-6'};
const ic=k=>'<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[k]+'"/></svg>';

let project=null,dir='',listing=null,preview=null,files=[],selected=new Map(),seq=0;
const dialog=document.createElement('dialog');
dialog.id='desk';dialog.setAttribute('aria-label','本地项目');document.body.append(dialog);
const note=document.createElement('div');note.id='desk-note';note.hidden=true;note.role='status';document.body.append(note);
function saved(name){
 note.hidden=false;note.innerHTML=ic('file')+'<span>已保存 '+esc(name)+'</span><button data-desk="locate">在文件夹中显示</button><button aria-label="关闭" data-desk="dismiss">'+ic('close')+'</button>';
 clearTimeout(note.timer);note.timer=setTimeout(()=>note.hidden=true,12000);
}
if(!window.desktopAPI)native?.addEventListener('message',e=>{
 const {key,value,error,saved:name}=e.data;if(name)return saved(name);
 const item=pending.get(key);if(!item)return;pending.delete(key);
 if(error)item.reject(Error(error));else item.resolve(value);
});
window.desktopAPI?.onSaved(saved);
// 桌面端没有系统标题栏：顶部留一条能拖动窗口的空白，样式见 v3.css「窗口顶部」
if(window.desktopAPI){
 document.documentElement.dataset.frame='';
 const bar=document.createElement('div');bar.id='window-drag';document.body.prepend(bar);
}
async function call(action,id='',rel='',text=''){
 if(window.desktopAPI){
  const {value,error}=await native.request(action,id,rel,text);
  if(error)throw Error(error);
  return value;
 }
 if(!native)return Promise.reject(Error('此功能需在桌面客户端中使用。'));
 const key=crypto.randomUUID();
 return new Promise((resolve,reject)=>{pending.set(key,{resolve,reject});native.postMessage({action,key,id,rel,text})});
}
if(!LS.get('desktop_init',false)){
 S.sid=runState.active='s'+Date.now();S.ask='';S.route='chat';S.useTools=[];S.outOpen=false;save();LS.set('desktop_init',true);
}
const size=n=>n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KB':(n/1048576).toFixed(1)+' MB';
const button=(action,label,icon='',cls='')=>'<button type="button" class="'+cls+'" data-desk="'+action+'" title="'+esc(label)+'" aria-label="'+esc(label)+'">'+(icon?ic(icon):'')+(cls.includes('icon')?'':'<span>'+esc(label)+'</span>')+'</button>';
// Conversation membership lives in chatGroups. A folder is optional for legacy projects.
const currentGroup=()=>projectForChat(sid());
// Ungrouped threads share a default workspace without changing their stored IDs.
let workspace=null,onStorageChanged=()=>{};
async function loadWorkspace(){
 if(!workspace)workspace=await call('workspace');
 return workspace;
}
async function showWorkspace(){
 const g=refTarget?refTarget.group:currentGroup();
 if(g)return openDir(g);
 const root=await loadWorkspace();
 if(!root)throw Error('请先在常规设置中选择本地数据存储位置。');
 return openDir({root,name:defaultProject,defaultSpace:true});
}
function projectMark(g){
 if(!g)return '<span class="ck">'+ic('folder')+'</span>';
 const own=Object.hasOwn(groupIconPaths,g.icon);
 return '<span class="ck"'+(own?' style="color:'+(groupColors[g.color]||groupColors['靛蓝'])+'"':'')+'>'+(own?projectIcon(g.icon):window.projectSymbol?.(g.name)||projectIcon('文件夹'))+'</span>';
}
function projectMenu(anchor){
 const active=currentGroup(),items=[undefined,...chatGroups];
 // 图标和颜色跟侧边栏的项目行一致；已选的项目在行尾打勾。
 const row=(g,n)=>'<button type="button" class="menu-i" data-pick="'+n+'" aria-checked="'+(g===active)+'" title="'+esc(g?.name||defaultProject)+'">'+projectMark(g)+'<span class="nm">'+esc(g?.name||defaultProject)+'</span>'+(g===active?'<span class="project-check">'+CK+'</span>':'')+'</button>';
 const line=d=>'<span class="ck"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+d+'"/></svg></span>';
 const go=(id,d,label)=>'<button type="button" class="menu-i" data-go="'+id+'">'+line(d)+'<span class="nm">'+label+'</span></button>';
 const foot=go('newProject','M12 5v14M5 12h14','新建项目');
 menu(anchor,'<div class="desk-options">'+items.map(row).join('')+'</div>'+foot,id=>{
  const draft=document.getElementById('ask')?.value;
  if(draft!==undefined&&draft!==S.ask)setDraft(draft);
  if(id==='newProject')return editProject(null,{id:sid(),fromComposer:true});
  const target=items[+id];
  if(active!==target){
   assignChatGroup(sid(),target);refresh();
  }
  document.getElementById('ask')?.focus();
 });
 // 菜单和页签同宽，左右两边都对齐；图标仍和页签里的图标在一列。
 const box=document.getElementById('menu'),strip=anchor.closest('.desk-strip');
 if(box&&strip){const s=strip.getBoundingClientRect();box.style.left=s.left+'px';box.style.setProperty('width',s.width+'px','important');box.style.setProperty('--lead',anchor.getBoundingClientRect().left-s.left+'px');}
 // 项目多时列表自己滚动，打开就能看到已选的那个。
 const list=document.querySelector('#menu .desk-options'),on=list?.querySelector('[aria-checked=true]');
 if(on&&list.contains(document.activeElement))on.focus({preventScroll:true}); // 用键盘打开时，从已选的项目开始
 if(on)list.scrollTop=on.offsetTop-list.offsetTop-(list.clientHeight-on.offsetHeight)/2;
}
function updateStorage(){
 const path=document.querySelector('[data-storage-path]');
 if(!path)return;
 path.title=path.textContent=workspace?.storage||(native?'正在读取…':'请在桌面客户端中查看');
 const note=document.querySelector('[data-storage-note]');
 note.textContent=workspace?.restart?'重启后，缓存也将保存到新位置。':'';
 document.querySelector('[data-desk=storage]').disabled=!native;
}
window.showStorage=()=>{
 updateStorage();
 if(native&&!workspace)loadWorkspace().then(updateStorage).catch(()=>{const el=document.querySelector('[data-storage-path]');if(el)el.textContent='无法读取存储位置'});
};
async function changeStorage(){
 const result=await call('storage');
 if(result){workspace=result;updateStorage();onStorageChanged()}
}
const snapshot=LS.get('desk_sidebar',null);
if(snapshot)chatGroups.splice(0,chatGroups.length,...snapshot);
else {
 const roots=LS.get('desk_known',{});
 const last=LS.get('desk_project',null);
 if(last)roots[last.id]=last;
 for(const g of chatGroups)g.folded=!g.members.includes(sid());
 for(const root of Object.values(roots)){
  const ids=runState.desktopLinks?.[root.id]||[];
  const group=chatGroups.find(g=>g.name===root.name&&!g.root&&g.members.some(id=>ids.includes(id)))||makeGroup(root);
  group.root=root;
  for(const id of [...ids].reverse())assignChatGroup(id,group);
 }
 LS.set('desk_sidebar',chatGroups);
}
// A previous version stored draft rows in both the history and the project snapshot.
const emptyIds=new Set(SESSIONS.filter(s=>!s.example&&!CONV[s.id]?.length&&
  (s.groupDraft||/^s\d+$/.test(s.id)||s.id==='new'||s.title==='数据分析草稿')).map(s=>s.id));
if(emptyIds.size){
 for(let i=SESSIONS.length-1;i>=0;i--)if(emptyIds.has(SESSIONS[i].id))SESSIONS.splice(i,1);
 for(const group of chatGroups)group.members=group.members.filter(id=>!emptyIds.has(id));
 for(const id of emptyIds){delete runState.refs[id];delete runState.drafts[id]}
 LS.set('review_drafts',runState.drafts);
 LS.set('desk_sidebar',chatGroups);LS.set('chat_groups',chatGroups);
}
if(!runState.active||!CONV[runState.active]?.length){
 S.sid=runState.active='s'+Date.now();S.ask='';S.askFiles=[];S.useTools=[];S.outOpen=false;
}
if(emptyIds.size){save();keepNow()}
function makeGroup(root){
 let name=root.name,i=1;
 while(chatGroups.some(g=>g.name===name))name=root.name+' ('+(++i)+')';
 const g={id:crypto.randomUUID(),name,root,members:[],folded:false,icon:'文件夹',color:'靛蓝'};
 chatGroups.unshift(g);
 return g;
}
async function pickRoot(){
 const id=await call('choose');if(!id)return null;
 const root=(await call('projects')).find(r=>r.id===id);
 if(!root)throw Error('未找到所选文件夹，请重新选择。');
 return root;
}
function editProject(group=null,session=null,initial=null){
 if(dialog.dataset.busy||document.querySelector('#project-editor[open],#desktop-login[open]'))return;
 const d=document.createElement('dialog');
 d.id='project-editor';d.setAttribute('aria-labelledby','project-heading');
 let root=initial||group?.root||null;
 const temp=new Set();
 if(initial)temp.add(initial.id);
 const oldRoot=group?.root;
 const oldIcon=group?.icon||'文件夹',oldColor=group?.color||'靛蓝';
 d.innerHTML='<form><header><h2 id="project-heading">'+(group?'编辑项目':'新建项目')+'</h2><button type="button" data-cancel aria-label="关闭">'+ic('close')+'</button></header>'+
 '<main><label for="groupName">项目名称</label><div class="project-name"><span></span><input id="groupName" maxlength="40" placeholder="输入项目名称" autocomplete="off"></div>'+
 '<div class="v2-appearance">'+groupChoices('groupIcon',groupIconPaths,oldIcon)+groupChoices('groupColor',groupColors,oldColor)+'</div>'+
 '<div class="project-location"><label>本地文件夹（可选）</label>'+
 '<div class="project-path">'+ic('folder')+'<div><b></b><small></small></div><button type="button" data-folder-pick></button><button type="button" data-unlink title="移除关联" aria-label="移除关联">'+ic('close')+'</button></div></div>'+
 '<div role="alert"></div></main><footer><button type="button" data-cancel>取消</button><button type="submit" value="ok">'+(group?'保存':'创建项目')+'</button></footer></form>';
 document.body.append(d);
 const q=s=>d.querySelector(s),input=q('#groupName'),pick=q('[data-folder-pick]'),unlink=q('[data-unlink]'),error=q('[role=alert]'),submit=q('[value=ok]');
 input.value=group?.name||initial?.name.slice(0,40)||'';
 let automatic=!group,busy=false;
 const value=k=>q('[name="'+k+'"]:checked').value;
 function update(){
  const icon=value('groupIcon'),color=value('groupColor');
  const preview=q('.project-name span');
  preview.innerHTML=projectIcon(icon,true);preview.style.color=groupColors[color];
  q('.project-path b').textContent=root?.name||'未选择文件夹';
  q('.project-path small').textContent=root?.path||'';
  q('.project-path small').title=root?.path||'';
  pick.textContent=root?'更换文件夹':'选择文件夹';
  unlink.hidden=!root;
  pick.disabled=busy;
  submit.disabled=busy||!input.value.trim()||!!(group&&group.name===input.value.trim()&&icon===oldIcon&&color===oldColor&&oldRoot?.id===root?.id);
 }
 input.oninput=()=>{automatic=!input.value.trim();error.textContent='';update()};
 d.onchange=update;
 d.querySelectorAll('[data-cancel]').forEach(b=>b.onclick=()=>d.close());
 unlink.onclick=()=>{root=null;error.textContent='';update();pick.focus()};
 pick.onclick=async()=>{
  busy=true;error.textContent='';update();
  try{
   const chosen=await pickRoot();if(!chosen)return;
   const existing=chatGroups.find(g=>g!==group&&g.root?.id===chosen.id);
   if(existing){error.textContent='该文件夹已在「'+existing.name+'」中使用，请选择其他文件夹。';return}
   if(!d.open){if(chosen.id!==oldRoot?.id)await call('forget',chosen.id);return}
   temp.add(chosen.id);root=chosen;
   if(automatic)input.value=chosen.name.slice(0,40);
  }catch(e){error.textContent=e.message}
  finally{busy=false;update();if(d.open)pick.focus()}
 };
 d.onclose=()=>{
  d.remove();
  for(const id of temp)if(!chatGroups.some(g=>g.root?.id===id))call('forget',id).catch(problem);
 };
 q('form').onsubmit=e=>{
  e.preventDefault();if(submit.disabled)return;
  const name=input.value.trim();
  if(name===defaultProject||chatGroups.some(g=>g!==group&&g.name===name)){error.textContent='项目名称已存在，请更换名称。';input.focus();return}
  const target=group||{id:crypto.randomUUID(),members:[],folded:false};
  Object.assign(target,{name,root});
  if(!group||oldIcon!==value('groupIcon')||oldColor!==value('groupColor')){
   target.icon=value('groupIcon');target.color=value('groupColor');
  }
  if(!group)chatGroups.unshift(target);
  if(session)assignChatGroup(session.id,target);
  if(oldRoot)temp.add(oldRoot.id);
  if(root?.id!==oldRoot?.id)target.folded=false;
  saveChatGroups();d.close();refresh();
  if(!group&&!session){
   document.querySelector('[data-project-id="'+target.id+'"]')?.scrollIntoView({block:'nearest'});
   if(root)openDir(target).catch(problem);
  }
 };
 update();d.showModal();input.focus();
}
async function chooseFolder(group=null){
 if(group)return editProject(group);
 const root=await pickRoot();if(!root)return;
 const known=chatGroups.find(g=>g.root?.id===root.id);
 if(known)return openDir(known);
 editProject(null,null,root);
}
window.deskProjects={
 edit:editProject,
 files:g=>{if(document.body.classList.contains('rw-drawer-open'))toggleDrawer(false);openDir(g).catch(problem)},
 remove:async g=>{
  try{
   if(g.root)await call('forget',g.root.id);
   chatGroups.splice(chatGroups.indexOf(g),1);
   saveChatGroups();refresh();
  }catch(e){problem(e)}
 }
};
const baseMenu=menu;
menu=function(anchor){
 baseMenu(...arguments);
 // 侧栏「更多」的菜单开在按钮左下方，右边和按钮对齐；下面放不下时往上收，并让出按钮。
 if(anchor.matches?.('#side :is([data-history-more],[data-group-menu]),[data-rw=batchDownload]')){
  const m=document.getElementById('menu');
  if(m){
   m.classList.add(anchor.closest('#side')?'is-more':'is-down');
   const a=anchor.getBoundingClientRect(),w=m.offsetWidth,h=m.offsetHeight,fit=a.bottom+4+h<=innerHeight-8;
   m.dataset.side='bottom';m.style.right='auto';m.style.transformOrigin='100% 0';
   m.style.left=Math.max(8,(fit?a.right:a.left-4)-w)+'px';m.style.top=(fit?a.bottom+4:Math.max(8,innerHeight-8-h))+'px';
  }
 }
 // 下拉框的菜单至少和控件一样宽；比控件宽时，靠右的控件改为右边对齐，不伸出所在的卡片。
 if(anchor.matches?.('.ctl-dd.as-input,.tc-bar *')){
  const m=document.getElementById('menu'),a=anchor.getBoundingClientRect();
  if(m){if(anchor.matches('.ctl-dd'))m.style.setProperty('min-width',a.width+'px','important');
   const w=m.offsetWidth,edge=(anchor.closest('.rw-section-head,dialog,.dock-page')||document.body).getBoundingClientRect().right;
   if(a.left+w>edge&&a.right-w>10){m.style.left='auto';m.style.right=document.documentElement.clientWidth-a.right+'px';}else m.style.left=a.left+'px';
   // 弹窗自带模糊背景时，菜单的坐标从弹窗算起；按实际落点补回差值。
   const home=anchor.closest('dialog[open]');
   if(home){
    const probe=home.appendChild(document.createElement('i'));probe.style.cssText='position:fixed;left:0;top:0;width:0;height:0';
    const zero=probe.getBoundingClientRect();probe.remove();
    // 弹窗会裁掉伸出去的部分：下面放不下就往上开，两边都放不下就在空间大的一边滚动。
    const box=home.getBoundingClientRect(),below=Math.min(box.bottom,innerHeight)-a.bottom-14,above=a.top-Math.max(box.top,0)-14;
    m.dataset.side=m.offsetHeight>below&&above>below?'top':'bottom';
    m.style.setProperty('max-height',Math.max(120,m.dataset.side==='top'?above:below)+'px','important');m.style.overflowY='auto';
    const top=m.dataset.side==='top'?a.top-6-m.offsetHeight:a.bottom+6;
    m.style.right='auto';m.style.left=(a.left+w>edge&&a.right-w>10?a.right-w:a.left)-zero.left+'px';m.style.top=Math.max(10,top)-zero.top+'px';
   }}
 }
};
// 选了项目以后，页签上的图标换成这个项目的图标，和菜单、侧边栏一致。
function projectTab(g){
 const html=button('project',g?.name||defaultProject,'folder');
 return g?html.replace(/<svg[\s\S]*?<\/svg>/,()=>projectMark(g).replace(/^<span[^>]*>|<\/span>$/g,'')):html;
}
const baseComposer=composer;
// 项目只在新建对话时选。对话开始后不再放项目标签，所属项目看顶部，换项目用侧栏菜单。
composer=function(){
 const markup=baseComposer(...arguments);
 if(S.route!=='chat'||convOf().length)return markup;
 return markup+'<div class="desk-strip">'+projectTab(currentGroup())+'</div>';
};
function refresh(){
 const ask=document.querySelector('#ask');
 if(ask&&ask.value!==S.ask)setDraft(ask.value);
 render();
}
function problem(e){
 const msg=e.message||'操作失败，请重试。';
 if(!dialog.open)return toast(msg);
 dialog.querySelector('.desk-error').textContent=msg;
}
const join=name=>[dir,name].filter(Boolean).join('/');
function pathKey(row){return row.key??join(row.name)}
function paint(){
 const standalone=files.length>0;
 const title=standalone?'本地文件':project?.name||'项目文件';
 const path=standalone?'仅读取文件内容，不改动或移动原件':listing?.path||project?.root?.path||'打开一个文件夹作为研究项目';
 dialog.innerHTML='<header><div>'+ic('folder')+'<strong>'+esc(title)+'</strong></div>'+button('close','关闭','close','icon')+'</header>'+
 '<div class="desk-error" role="alert"></div><div class="desk-path" title="'+esc(path)+'">'+(!standalone&&dir?button('up','上一级','back','icon'):'')+'<span>'+esc(path)+'</span>'+(!standalone&&project?button('refresh','刷新','refresh','icon')+button('show',native?.mac?'在 Finder 中显示':'在资源管理器中打开','open','icon'):'')+'</div>'+
 '<div class="desk-layout">'+
 '<section><input type="search" aria-label="'+(standalone?'搜索已添加的文件':'搜索当前目录')+'" placeholder="'+(standalone?'搜索已添加的文件':'搜索当前目录')+'" /><div class="desk-list"></div></section><section class="desk-preview"></section></div>'+
 '<footer><span class="desk-count"></span>'+(standalone?'':button('skip','跳过','','desk-skip'))+button('pick','添加本地文件','file')+button('attach','引用到对话','','primary')+'</footer>';
 dialog.querySelector('input').oninput=rows;
 rows();showPreview();
 if(!dialog.open)dialog.showModal();dialog.querySelector('input').focus();
}
function rows(){
 const q=dialog.querySelector('input').value.toLowerCase();
 const el=dialog.querySelector('.desk-list');
 if(preview&&!preview.name.toLowerCase().includes(q)){preview=null;showPreview()}
 el.innerHTML=(listing?.rows||[]).map((r,i)=>!r.name.toLowerCase().includes(q)?'':'<div class="desk-row '+(preview?.index===i?'current':'')+'">'+
 (r.folder?'':'<input type="checkbox" aria-label="选择 '+esc(r.name)+'" data-select="'+i+'" '+(selected.has(pathKey(r))?'checked':'')+'>')+
 '<button data-desk="row:'+i+'" title="'+esc(r.name)+'">'+ic(r.folder?'folder':'file')+'<span>'+esc(r.name)+'</span><small>'+(r.folder?'›':size(r.size))+'</small></button></div>').join('')||
 '<p>'+(q?'未找到匹配的文件':listing?'文件夹为空':project?'目录不可用':'打开文件夹，或直接添加文件')+'</p>';
 if(listing?.limited)el.insertAdjacentHTML('beforeend','<p>仅显示前 2,000 项，可单独添加文件。</p>');
 countSelection();
}
// 选的是另一个项目的文件、当前对话又已经有内容时，会新开一段对话来放。
const toNewChat=()=>!refTarget&&project&&!project.defaultSpace&&project!==currentGroup()&&(currentGroup()||convOf().length||runState.refs[sid()]?.length||S.ask);
const sourceOf=(key,r)=>r.file?key:project?.root?.id+'/'+key;
function pickRoom(){
 if(toNewChat())return REF_LIMIT;
 const held=new Set(heldRefs().map(x=>x.source));
 return refRoom()+[...selected].filter(([key,r])=>held.has(sourceOf(key,r))).length;
}
function countSelection(){
 const room=pickRoom(),full=selected.size>=room;
 dialog.querySelector('.desk-count').textContent=selected.size||!room?refPickText(selected.size,room)+(room?' · 引用后在本机保存一份副本':''):'勾选文件，或点击文件名查看内容';
 const submit=dialog.querySelector('[data-desk=attach]');submit.disabled=!selected.size||selected.size>room;
 submit.textContent=toNewChat()?'引用到新项目对话':refTarget?'引用到任务':'引用到对话';
 for(const box of dialog.querySelectorAll('[data-select]'))box.disabled=full&&!box.checked;
}
function showPreview(){
 const el=dialog.querySelector('.desk-preview'),p=preview;
 el.innerHTML='<h3>文件预览</h3>'+(p?'<strong>'+esc(p.name)+'</strong><p>'+size(p.size)+' '+esc(p.date||'')+'</p>'+
 (p.body==null?'<p>'+(p.size?'该格式不支持预览，引用后仍可使用。':'空文件。')+'</p>':'<p>'+(p.limited?'仅预览前 32 KB':'UTF-8 文本')+'</p><pre>'+esc(p.body||'空文件')+'</pre>')+
 button('toggle',selected.has(p.key)?'取消选择':'选择此文件','',selected.has(p.key)?'desk-choice':'desk-choice primary').replace('<button',!selected.has(p.key)&&selected.size>=pickRoom()?'<button disabled':'<button'):'<p>点击文件名查看内容。文本最多预览 32 KB。</p>');
}
async function openDir(next,rel=''){
 if(!next?.root)return chooseFolder(next);
 const n=++seq;
 const reset=next!==project||files.length>0;
 const delayed=setTimeout(()=>{
  if(n!==seq)return;
  if(reset)selected.clear();
  dir=rel;project=next;preview=null;listing=null;files=[];paint();
  const list=dialog.querySelector('.desk-list');list.setAttribute('aria-busy','true');list.textContent='正在读取文件夹…';
 },180);
 let result=null,err;
 try{result=await call('list',next.root.id,rel)}catch(e){err=e}finally{clearTimeout(delayed)}
 if(n!==seq)return;
 if(reset)selected.clear();
 dir=rel;files=[];project=next;listing=result;preview=null;
 paint();if(err)problem(err);
}
window.pickUpload=()=>perform('pick');
window.localProjects=()=>showWorkspace().catch(problem);
function importFiles(input){
 if(!input.length)return;
 if(!dialog.open&&(refTarget||S.route==='chat'))return attachNow([...input]).catch(problem);
 ++seq;
 if(!dialog.open)project=currentGroup();
 const prior=files.length?files:[...selected].map(([key,r])=>({...r,key}));
 const offset=prior.length;
 files=prior.concat(Array.from(input,(file,i)=>({name:file.name,size:file.size,file,key:'direct:'+crypto.randomUUID()})));
 preview=null;dir='';listing={rows:files};
 const added=files.slice(offset),room=Math.max(0,pickRoom()-selected.size);
 added.slice(0,room).forEach(r=>selected.set(r.key,r));paint();
 if(added.length>room)problem(Error('最多引用 '+REF_LIMIT+' 个文件，有 '+(added.length-room)+' 个未勾选。'));
 inspect(offset).catch(problem);
}
// 在对话页选好、粘贴或拖进来的文件直接挂到输入框，不再弹窗确认一遍。
async function attachNow(input){
 const thread=sid(),goal=refTarget,staged=[],held=new Set(heldRefs().map(x=>x.source));
 const fresh=input.map(file=>({file,source:'direct:'+file.name+'|'+file.size+'|'+file.lastModified})).filter(x=>!held.has(x.source));
 const room=refRoom(); // 超出上限的不保存
 for(const {file,source} of fresh.slice(0,room)){
  const id=uid('upload');await window.desktopUploads.put(id,file);
  staged.push({id,source,name:file.name,size:file.size});
 }
 if(sid()===thread&&goal===refTarget){project=null;commitUploads(staged,Math.max(0,fresh.length-room));}
 else for(const x of staged)window.desktopUploads.remove(x.id);
}
async function inspect(i){
 const r=listing.rows[i],key=pathKey(r);
 if(r.folder)return openDir(project,key);
 const n=++seq;
 let body=null,limited=r.size>32768;
 if(r.file){
  // 和读项目文件一样：先排除常见的二进制格式，再按内容判断，html、py、yaml 都能预览。
  if(r.size&&!/\.(png|jpe?g|gif|webp|avif|bmp|tiff?|ico|pdf|zip|gz|tgz|bz2|xz|7z|rar|dmg|exe|dll|so|dylib|woff2?|ttf|otf|mp3|mp4|mov|avi|mkv|wav|flac|h5|h5ad|hdf5|npy|npz|parquet|pkl|xlsx?|docx?|pptx?|class|jar|bin|wasm)$/i.test(r.name)){
   const part=await r.file.slice(0,32768).text();
   const odd=[...part].filter(c=>c<' '&&!'\t\n\r\f\v'.includes(c)).length;
   if(!part.includes('\0')&&odd/Math.max(1,part.length)<0.02)body=part;
  }
 }else ({body,limited}=await call('read',project.root.id,key));
 if(n!==seq||!r.name.toLowerCase().includes(dialog.querySelector('input').value.toLowerCase()))return;
 preview={...r,key,index:i,body,limited};
 dialog.querySelectorAll('.desk-row').forEach(row=>row.classList.toggle('current',row.querySelector('button').dataset.desk==='row:'+i));showPreview();
}
async function attach(){
 const submit=dialog.querySelector('[data-desk=attach]');
 if(dialog.dataset.busy)return;
 submit.disabled=true;submit.textContent='上传中…';
 const incoming=[...selected],root=project?.root?.id,token=dialog.dataset.busy=crypto.randomUUID();
 const staged=[];
 try{
   for(const [key,r] of incoming){
     const source=r.file?key:root+'/'+key;
     if(heldRefs().some(x=>x.source===source))continue;
     let blob=r.file;
     if(!blob){
       const parts=[];
       for(let offset=0;offset<r.size;){
         if(dialog.dataset.busy!==token)return;
         const raw=atob(await call('uploadChunk',root,key,String(offset)));
         if(!raw.length||offset+raw.length>r.size)throw Error('文件已变化，请重新选择。');
         parts.push(Uint8Array.from(raw,c=>c.charCodeAt(0)));offset+=raw.length;
       }
       blob=new Blob(parts);
     }
     if(!dialog.open||dialog.dataset.busy!==token)return;
     const id=uid('upload');
     await window.desktopUploads.put(id,blob);
     staged.push({id,source,name:r.name,size:r.size});
   }
   if(!dialog.open||dialog.dataset.busy!==token)return;
   commitUploads(staged);
 }finally{
   if(dialog.dataset.busy===token){delete dialog.dataset.busy;submit.disabled=false;submit.textContent=refTarget?'引用到任务':'引用到对话';}
   for(const f of staged)if(!runState.uploads?.some(x=>x.id===f.id))window.desktopUploads.remove(f.id);
 }
}
function commitUploads(staged,left=0){
 if(toNewChat()){
  keepNow();newChat();
 }
 const ask=document.querySelector('#ask');if(ask&&ask.value!==S.ask)setDraft(ask.value);
 const refs=refTarget?refTarget.refs:runState.refs[sid()]||=[];
 let added=0;
 // 连续粘贴两次时，前一次可能刚把名额用完。
 for(const x of staged.splice(refRoom())){left++;window.desktopUploads.remove(x.id);}
 for(const {id,name:original,size:bytes,source} of staged){
  let name=original,index=1;
  while(refs.some(x=>x.name===name))name=original.replace(/(\.[^.]+)?$/,ext=>' ('+(++index)+')'+ext);
  const ref={id,name,local:true,source,version:'已上传 · '+size(bytes),at:Date.now(),session:sid()};
  (runState.uploads||=[]).unshift(ref);refs.push(ref);added++;
 }
 if(refTarget){save();dialog.close();refTarget.paint();refTarget.focus();if(left)toast(refsLeft(left));else if(!added)toast('文件已在任务中');return;}
 if(project&&!project.defaultSpace){assignChatGroup(sid(),project);saveChatGroups()}save();keepNow();dialog.close();go('chat');document.querySelector('#ask')?.focus();
 if(left)toast(refsLeft(left));
 else if(!added)toast('文件已在当前对话中');
}
dialog.onclose=()=>{delete dialog.dataset.busy;project=null;++seq;files=[];preview=null;listing=null;selected.clear();dialog.replaceChildren()};
dialog.onchange=e=>{
 if(!e.target.matches('[data-select]'))return;
 const i=+e.target.dataset.select,r=listing.rows[i],key=pathKey(r);
 if(e.target.checked)selected.set(key,r);else selected.delete(key);
 dialog.querySelector('.desk-error').textContent='';
 countSelection();showPreview();
};
async function perform(action,anchor){
 const [a,i]=action.split(':');
 if(a==='project')return projectMenu(anchor);
 if(a==='storage')return changeStorage();
 if(a==='update'){
  const status=anchor.closest('section').querySelector('[data-update-status]');
  status.hidden=false;status.textContent='正在检查更新…';anchor.disabled=true;
  const failure=native?'暂时无法检查更新，请稍后重试。':'检查更新需使用桌面客户端，网页版无法获取新版本。';
  try{
   const result=await call('checkUpdate');
   status.textContent=({available:'发现新版本 '+result.version,current:'已是最新版本',unconfigured:'尚未配置更新源'})[result.status]||failure;
  }catch{status.textContent=failure}
  finally{anchor.disabled=false}
  return;
 }
 if(a==='choose')return chooseFolder();
 if(a==='pick'){
  const input=document.createElement('input');input.type='file';input.multiple=true;
  input.onchange=()=>importFiles(input.files);input.click();return;
 }
 if(a==='close')return dialog.close();
 if(a==='refresh'){selected.clear();return openDir(project,dir);}
 if(a==='up')return openDir(project,dir.split('/').slice(0,-1).join('/'));
 if(a==='show')return call('show',project.root.id,dir);
 if(a==='row')return inspect(+i);
 if(a==='toggle'&&preview){
  const {key,index}=preview;
  if(selected.has(key))selected.delete(key);else selected.set(key,listing.rows[index]);
  rows();showPreview();dialog.querySelector('[data-desk=toggle]')?.focus({preventScroll:true});return;
 }
 if(a==='skip'){
  const target=project;
  dialog.close();
  if(target&&!target.defaultSpace&&target!==currentGroup()){
   keepNow();newChat();assignChatGroup(sid(),target);saveChatGroups();
  }
  if(S.route!=='chat'||target&&!target.defaultSpace)go('chat');
  document.querySelector('#ask')?.focus();
  return;
 }
 if(a==='attach')return attach();
 if(a==='save'){
  const title=SESSIONS.find(x=>x.id===sid())?.title||'科研对话';
  const text=title+'\r\n端砚 · 本地对话（仅正文）\r\n'+convOf().map(m=>'\r\n'+(m.role==='me'?'我':'端砚')+'\r\n'+(m.text||'（卡片或图表请在应用中查看）')).join('\r\n');
  const name=await call('save',currentGroup()?.root?.id||'','',text);if(name)saved(name);return;
 }
 if(a==='dismiss')note.hidden=true;
 if(a==='locate')return call('locate');
}
window.addEventListener('click',e=>{
 const b=e.target.closest('[data-desk]');
 if(!b)return;
 e.preventDefault();e.stopImmediatePropagation();perform(b.dataset.desk||'project',b).catch(problem);
},true);
window.addEventListener('paste',e=>{
 if(!e.target.closest('#ask,.wc-compose textarea')||!e.clipboardData?.files.length)return;
 e.preventDefault();importFiles(e.clipboardData.files);
},true);
window.addEventListener('change',e=>{
 if(e.target.id!=='askfile')return;
 e.stopImmediatePropagation();importFiles(e.target.files);e.target.value='';
},true);
for(const type of ['dragover','drop'])window.addEventListener(type,e=>{
 if(!e.dataTransfer.types.includes('Files'))return;
 e.preventDefault();e.stopImmediatePropagation();
 if(type==='drop'){
  const indicator=document.getElementById('v2-drop');if(indicator)indicator.hidden=true;
  if(document.querySelector('#project-editor[open]'))return;
  if([...e.dataTransfer.items].some(x=>x.webkitGetAsEntry?.()?.isDirectory))return problem(Error('请在新建或编辑项目时选择文件夹。'));
  importFiles(e.dataTransfer.files);
 }
},true);
window.addEventListener('keydown',e=>{
 if((native?.mac?e.metaKey:e.ctrlKey)&&!e.altKey&&!document.querySelector('dialog[open]')&&['o','s'].includes(e.key.toLowerCase())){
  e.preventDefault();if(e.key.toLowerCase()==='o')perform('choose').catch(problem);
  else if(S.route==='chat'&&convOf().length)perform('save').catch(problem);
 }
});
/* DESKTOP_SKILLS */
}
