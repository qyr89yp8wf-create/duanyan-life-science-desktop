// Desktop view helpers. Keep project membership, task records and native messages owned by V1.
{
const svg=(d,size=16)=>'<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+d+'"/></svg>';
const arrow=svg('M5 12h14m-6-6 6 6-6 6');

const handoff=svg('M9 6l6 6-6 6',14);
const folderIcon=svg('M3 6V4h7l2 2h9v14H3zM3 9h18');
const square=svg('M4 4h16v16H4z M4 9h16 M9 9v11');
const side=document.getElementById('side');
const quickSearch=side.querySelector('.gs-trigger');
quickSearch.replaceChildren(quickSearch.querySelector('svg'));
quickSearch.classList.add('rail-action');
quickSearch.dataset.tooltip='搜索（Ctrl+K）';
side.querySelector('.brand').append(quickSearch);
side.querySelector('.acct-b').dataset.tooltip='系统设置';
const feedback=document.createElement('button');
feedback.type='button';feedback.className='rail-action app-feedback';
feedback.setAttribute('aria-label','提交反馈');feedback.dataset.tooltip='提交反馈';
feedback.setAttribute('aria-haspopup','dialog');
feedback.innerHTML='/* APP_FEEDBACK */';
feedback.onclick=()=>openFeedbackForm(feedback,{scope:'application',route:S.route,version:'2.0.7'});
side.querySelector('.acct-row').append(feedback);
const skip=document.querySelector('.skip-link');
if(skip){side.before(skip);skip.addEventListener('click',e=>{e.preventDefault();const target=document.querySelector('#ask')||document.querySelector('#view');if(!target.matches('textarea,input'))target.tabIndex=-1;target.focus()})}
// Ignore only a focus reset caused by the native frame. Real input wins.
window.preserveCaptionFocus=()=>{
 const active=document.activeElement;
 if(!skip||active===skip)return;
 const pending=new AbortController(),opts={capture:true,signal:pending.signal};
 const cancel=()=>pending.abort();
 window.addEventListener('keydown',cancel,opts);
 window.addEventListener('pointerdown',cancel,opts);
 const restore=()=>{
   if(pending.signal.aborted||document.activeElement!==skip)return;
   const target=active.isConnected?active:document.getElementById(active.id);
   if(target&&target!==document.body)target.focus({preventScroll:true});
   else skip.blur();
 };
 document.addEventListener('focusin',event=>{
   if(event.target===skip)requestAnimationFrame(restore);
 },opts);
 setTimeout(cancel,500);
};
const currentGroup=()=>projectForChat(sid());
const modeInfo=()=>currentGroup()?.name||'默认项目';
function heading(){
 const group=currentGroup();
 return '<span class="v2-context" title="'+esc(group?.root?.path||modeInfo())+'">'+(group?folderIcon:square)+'<span>'+esc(modeInfo())+'</span>'+handoff+'</span>';
}
const priorComposer=composer;
composer=function(){
 const markup=priorComposer(...arguments);if(S.route!=='chat')return markup;
 const t=document.createElement('template');t.innerHTML=markup;
 const q=s=>t.content.querySelector(s),bar=q('.ask-bar'),strip=q('.desk-strip');
 if(!bar||!strip)return markup;
 const tools=q('.rw-picker-toggle');
 if(tools&&!convOf().length){
  tools.insertAdjacentHTML('beforeend','<span>工具</span>');
  tools.setAttribute('aria-label','选择工具');
 }
 const attach=q('[data-act=askfile]'),location=q('[data-desk=project]');
 if(location){
  location.title=location.ariaLabel='切换项目 · '+modeInfo();
  location.setAttribute('aria-haspopup','menu');
  location.insertAdjacentHTML('beforeend',svg('M6 9l6 6 6-6',12));
 }
 if(attach){
  attach.innerHTML=svg('M5 12h14M12 5v14',16)+'<span>添加文件</span>';
  attach.title=attach.ariaLabel='添加文件';
  attach.setAttribute('aria-haspopup','menu');
  bar.insertBefore(strip,attach);
 }
 const send=q('[data-act=chatsend]');
 if(send){
  const live=convOf().some(m=>m._live);
  const running=busy();
  send.classList.add('desk-send');
  send.title=send.ariaLabel=live?'停止输出':running?'直接查看结果':'发送';
  if(running){
   send.dataset.act=live?'stopOutput':'skipanim';
   send.dataset.output=live?'stream':'run';
   send.innerHTML=live?'<span class="stop-mark"></span>':svg('M5 6l6 6-6 6m8-12 6 6-6 6');
  }else{
   send.innerHTML=svg('M12 20V4m-7 7 7-7 7 7',18);
   send.disabled=!S.ask?.trim();
  }
 }
 return t.innerHTML;
};
// Only interrupt the current response. Computed task cards retain their existing skip action.
document.addEventListener('input',e=>{
 if(e.target.id==='ask'){
  const send=document.querySelector('.desk-send[data-act=chatsend]');
  if(send)send.disabled=!e.target.value.trim();
 }
});
document.addEventListener('click',e=>{
 const stop=e.target.closest('[data-act=stopOutput]');
 if(!stop)return;
 e.preventDefault();e.stopImmediatePropagation();
 for(const m of convOf().filter(m=>m._live)){
  m._live=0;m._full=m.text;m._q=[];
  (m.cards||[]).forEach(c=>delete c._skel);
 }
 save();keepNow();render();document.getElementById('ask')?.focus();
},true);
const dispatchSend=agentSend;
agentSend=function(){
 const previous=convOf().length;
 const result=dispatchSend(...arguments);
 if(convOf().length>previous)document.querySelector('.desk-send')?.classList.add('just-sent');
 return result;
};
if(window.duanyanFrame)document.documentElement.dataset.frame='desktop';
window.toggleDesktopSidebar=()=>{
 if(document.querySelector('dialog[open]'))return;
 closeMenu();
 if(innerWidth<=860)toggleDrawer(!document.body.classList.contains('rw-drawer-open'));
 else side.querySelector('.side-toggle')?.click();
};
// A question is one action. Group names only describe related questions.
// Keep the same drafts, tool keys and dispatch path as the original start guide.
let alternateQuestions=false;
actions.swapQuestions=()=>{
 alternateQuestions=!alternateQuestions;
 const current=document.querySelector('.quick-research');
 if(!current)return;
 current.outerHTML=quickResearch();
 document.querySelector('[data-rw=swapQuestions]')?.focus({preventScroll:true});
};
function quickResearch(){
 const available=startScenes.map(group=>({...group,tools:group.tools.filter(pluginEnabled)})).filter(group=>group.tools.length);
 if(!available.length)return '';
 const groups=available.map((group,i)=>{
  const keys=[...group.tools];
  if(keys.length===2)keys.splice(1,0,keys[alternateQuestions?1:0]+'/other');
  const links=keys.map(id=>{
   const [key,more]=id.split('/');
   const variant=more?!alternateQuestions:alternateQuestions;
   const prompt=(variant?moreStartPrompts:startPrompts)[key];
   return '<button type="button" data-rw="startPrompt" data-id="'+key+(variant?'/more':'')+'" aria-pressed="'+(S.ask===prompt[1])+'"><span>'+esc(prompt[0])+'</span>'+arrow+'</button>';
  }).join('');
  return '<section aria-labelledby="topic-'+i+'"><h2 id="topic-'+i+'">'+toolIcon(group.tools[0])+esc(group.name)+(i===available.length-1?'<button type="button" class="swap" data-rw="swapQuestions" aria-label="换一组问题">'+svg('M20 11a8 8 0 0 0-14-5L3 9m0-5v5h5M4 13a8 8 0 0 0 14 5l3-3m0 5v-5h-5')+'换一组</button>':'')+'</h2>'+links+'</section>';
 }).join('');
 return '<div class="quick-research" role="group" aria-label="快速开始">'+groups+'</div>';
}
// 整个窗口共用一块点阵底，侧栏和内容都浮在它上面；换页时细胞慢慢移到新位置。
const backdrop=cellField('home');
document.getElementById('app').prepend(backdrop);
let fieldQueued=0;
function placeFields(){
 if(fieldQueued)return;
 fieldQueued=requestAnimationFrame(()=>{
  fieldQueued=0;
  backdrop.show(document.querySelector('#view .rw-home')?'home':document.body.classList.contains('thread-split')?'split':({chat:'chat',researchdesk:'desk',workbench:'desk',shelf:'tools',tools:'tools',data:'files',files:'files'})[S.route]||'page');
  backdrop.repaint();
 });
}
new MutationObserver(placeFields).observe(document.getElementById('view'),{childList:true,subtree:true});
new MutationObserver(placeFields).observe(document.body,{attributes:true,attributeFilter:['class']});
startGuide=function(){
 return '<header class="start-greeting"><h1>今天想研究什么？</h1></header>'+
  '<div class="start-compose">'+composer()+'</div>'+
  quickResearch();
};
const previousOut=outBar;
outBar=function(inline){
 const markup=previousOut(...arguments);
 if(inline||S.route!=='chat')return markup;
 return markup.replace('<strong>',()=>heading()+'<strong>');
};
const fileMenuIcons={
 __up:svg('M4 16v4h16v-4M12 16V4m-5 5 5-5 5 5'),
 __project:folderIcon,
 __mat:svg('M4 6a8 3 0 1 0 16 0 8 3 0 1 0-16 0v12a8 3 0 0 0 16 0V6M4 12a8 3 0 0 0 16 0')
};
window.decorateFileMenu=()=>{
 for(const [key,icon] of Object.entries(fileMenuIcons)){
  const item=document.querySelector('#menu [data-go="'+key+'"]');
  if(!item)continue;
  item.querySelector('.ck').innerHTML=icon;
  if(key==='__project'&&currentGroup()&&!currentGroup().root)item.querySelector('.sb').textContent='先为当前项目选择本地文件夹';
 }
};
const previousNav=paintNav;
paintNav=function(){
 const r=previousNav(...arguments),btn=side.querySelector('[data-navid=chat]');
 if(btn&&S.route==='chat'&&convOf().length){
  btn.classList.remove('on','active','is-active');btn.removeAttribute('aria-current');btn.dataset.openThread='true';
 }else if(btn)delete btn.dataset.openThread;

 return r;
};
// Collapse temporarily without overwriting the user's saved rail preference.
let auto=false,manualWidth=0,oldSplit=false;
function fit(){
 const split=document.body.classList.contains('thread-split');
 const width=innerWidth;
 if(split!==oldSplit)manualWidth=0;
 const limit=split?1180:1024;
 if(width<=860||width>=limit){
  if(auto){auto=false;S.collapsed=0;side.dataset.collapsed='0';syncToggle()}
  manualWidth=0;
 }else if(!S.collapsed&&(!manualWidth||width<manualWidth)){
  auto=true;manualWidth=0;S.collapsed=1;side.dataset.collapsed='1';syncToggle();
 }
 if(split&&window.v2Ready&&document.querySelector('#threadDock'))sizeThreadDock(threadDock.width);
 oldSplit=split;
}
function syncToggle(){
 const b=side.querySelector('.side-toggle'),txt=S.collapsed?'显示侧边栏':'隐藏侧边栏';
 b.title=txt;b.ariaLabel=txt;b.setAttribute('aria-expanded',String(!S.collapsed));b.dataset.st=String(S.collapsed);
}
window.v2Ready=true;
requestAnimationFrame(fit);
new MutationObserver(()=>{if(oldSplit!==document.body.classList.contains('thread-split'))fit()}).observe(document.body,{attributes:true,attributeFilter:['class']});
window.addEventListener('resize',fit);
new ResizeObserver(()=>{
 if(document.body.classList.contains('thread-split')&&document.querySelector('#threadDock:not([hidden])'))sizeThreadDock(threadDock.width);
}).observe(side);
matchMedia('(min-width:861px)').addEventListener('change',()=>requestAnimationFrame(fit));
document.addEventListener('click',e=>{
 if(e.target.closest('.side-toggle')){auto=false;manualWidth=innerWidth;requestAnimationFrame(fit)}
},true);
const existingRender=render;
let lastRoute='';
render=function(){
 const was=lastRoute;lastRoute=S.route;
 const r=existingRender.apply(this,arguments);
 const host=document.getElementById('view');
 if(was!==S.route&&S.route!=='chat')host.scrollTop=0;
 if(host.querySelector('.settings-layout'))side.querySelectorAll('.nav.on,.nav.active,.nav.is-active,.nav[aria-current="page"]').forEach(b=>{b.classList.remove('on','active','is-active');b.removeAttribute('aria-current')});
 document.title='端砚 · 生命科学';
 if(host.querySelector('[data-storage-path]'))window.showStorage();
 const toggle=host.querySelector('[data-thread-ui="files"]');
 if(toggle)toggle.title=toggle.ariaLabel='打开分栏';
 const title=host.querySelector('.rw-chat-title strong');
 if(title)title.title=title.textContent;
 if(S.route==='chat'&&host.querySelector('.rw-chat-title')&&!host.querySelector('.rw-chat-title .v2-context'))host.querySelector('.rw-chat-title').insertAdjacentHTML('afterbegin',heading());
 return r;
};
const html=document.documentElement;
window.addEventListener('keydown',()=>html.dataset.input='keyboard',true);
window.addEventListener('pointerdown',()=>html.dataset.input='pointer',true);
const drop=document.createElement('div');
drop.id='v2-drop';drop.hidden=true;drop.innerHTML=folderIcon+'<strong>松开以预览文件</strong>';
document.body.append(drop);
let leaveTimer;
window.addEventListener('dragenter',e=>{
 if(!e.dataTransfer?.types.includes('Files')||document.querySelector('dialog[open]'))return;
 clearTimeout(leaveTimer);drop.hidden=false;
},true);
window.addEventListener('dragleave',e=>{if(!e.relatedTarget)leaveTimer=setTimeout(()=>drop.hidden=true,60)},true);
for(const type of ['drop','dragend','blur'])window.addEventListener(type,()=>drop.hidden=true,true);
document.addEventListener('keydown',e=>{if(e.key==='Escape')drop.hidden=true},true);
}


document.addEventListener('input',event=>{
 if(event.target.id!=='ask')return;
 for(const button of document.querySelectorAll('.quick-research [aria-pressed=true]'))button.setAttribute('aria-pressed','false');
});

