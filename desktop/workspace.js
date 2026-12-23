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
feedback.onclick=()=>openFeedbackForm(feedback,{scope:'application',route:S.route,version:'MVP 1.1'});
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
let quickPage=0,quickTopic='';
const cardPrompts=()=>[startPrompts,moreStartPrompts,extraPrompts].flatMap(group=>Object.values(group).map(prompt=>prompt[1]));
const showDraft=text=>{const input=document.getElementById('ask');if(input){input.value=text;input.focus();input.setSelectionRange(text.length,text.length);}};
const fillPrompt=actions.startPrompt;
actions.startPrompt=id=>{
 const text=promptFor(id)[1];
 // 再点一次已选中的卡片：取消选择，连同它带进来的工具和示例文件。
 if(S.ask===text){
  setDraft('');
  const refs=runState.refs[sid()]||[],example=refs.findIndex(ref=>ref.examplePrompt);
  if(example!==-1)refs.splice(example,1);
  save();chooseSceneTool('auto');showDraft('');
  return;
 }
 const own=S.ask?.trim()&&!cardPrompts().includes(S.ask)?S.ask:'';
 const tools=[...(S.useTools||[])];
 fillPrompt(id);
 if(!own)return;
 // 自己写的内容被卡片换掉时，留一个撤销。
 toast('已换成示例问题');
 // 普通提示 2.8 秒就消失，来不及点撤销；换成停留 7 秒的一条。
 const brief=document.querySelector('.toast');
 if(!brief)return;
 const note=brief.cloneNode(true);
 brief.replaceWith(note);setTimeout(()=>note.remove(),7000);
 const undo=document.createElement('button');
 undo.type='button';undo.className='toast-undo';undo.textContent='撤销';
 undo.onclick=()=>{
  const refs=runState.refs[sid()]||[],example=refs.findIndex(ref=>ref.examplePrompt);
  if(example!==-1)refs.splice(example,1);
  setDraft(own);save();chooseSceneTool('auto');S.useTools=tools;render();showDraft(own);note.remove();
 };
 note.append(undo);
};
// 点 logo 回首页：已经在首页，或当前对话还没开始时，保留输入框里的内容。
actions.home=()=>{
 if(document.body.classList.contains('rw-drawer-open'))actions.drawer();
 if(convOf().length)newChat();
 else if(S.route!=='chat')go('chat');
 view.scrollTop=0;
 document.getElementById('ask')?.focus({preventScroll:true});
};
actions.swapQuestions=()=>{
 quickPage++;
 const current=document.querySelector('.quick-research');
 if(!current)return;
 current.outerHTML=quickResearch();
 const swap=document.querySelector('[data-rw=swapQuestions]');
 swap?.focus({preventScroll:true});
 if(swap)appear(swap.querySelectorAll('svg'),{transform:'rotate(-180deg)'},420);
 appear(document.querySelectorAll('.quick-card>*'),{opacity:0,transform:'translateY(4px)'},260,8);
};
// 网络不稳时图片会加载失败：最多重试 3 次，仍失败就藏起破图标记，只留底色。
document.addEventListener('error',event=>{
 const img=event.target;
 if(!(img instanceof HTMLImageElement)||/^(data|blob):/.test(img.src))return;
 const tries=Number(img.dataset.tries||0);
 if(tries>=3){img.dataset.failed='';return;}
 img.dataset.tries=tries+1;
 setTimeout(()=>{if(img.isConnected)img.src=img.src;},600*2**tries);
},true);
document.addEventListener('load',event=>{if(event.target instanceof HTMLImageElement)delete event.target.dataset.failed;},true);
// 首页照片在打包时写进页面（见 build.cjs），不单独请求。
const homeImages=/* HOME_IMAGES */{};
// 首页卡片的照片：文件: [画面, 作者, 许可, 来源]。裁切和调色说明见 assets/home/CREDITS.md。
const homePhotos={
 "gel": [
  "琼脂糖凝胶电泳，紫外光下",
  "YTEDG72.k",
  "CC BY 4.0",
  "https://commons.wikimedia.org/wiki/File:Agarose_gel_electrophoresis_in_UV_light.jpg"
 ],
 "leaf": [
  "芋头叶片，羽状症状",
  "Plant pests and diseases",
  "CC0",
  "https://commons.wikimedia.org/wiki/File:%22Feathering%22_symptom_on_taro_leaf_-_15186016866.jpg"
 ],
 "phage": [
  "噬菌体，电镜",
  "AFADadcADSasd",
  "CC BY 4.0",
  "https://commons.wikimedia.org/wiki/File:Bacteriophage.jpg"
 ],
 "eeg": [
  "脑机接口实验",
  "Laurens R. Krol",
  "CC BY 4.0",
  "https://commons.wikimedia.org/wiki/File:Brain-computer_interface_experiment.jpg"
 ],
 "protein": [
  "溶菌酶晶体",
  "Rohit Sharma",
  "CC BY 4.0",
  "https://commons.wikimedia.org/wiki/File:Lysozyme_Protein_Crystal_in_Hanging-Drop_Crystallization.jpg"
 ],
 "crop": [
  "大麦穗",
  "Richard Allaway",
  "CC BY 2.0",
  "https://www.flickr.com/photos/16287002@N00/7308760726"
 ],
 "virus": [
  "SARS-CoV-2 病毒颗粒，电镜着色",
  "NIH",
  "公共领域",
  "https://www.flickr.com/photos/132318516@N08/49655855606"
 ],
 "virus-2": [
  "SARS 病毒颗粒，电镜着色",
  "NIH",
  "公共领域",
  "https://www.flickr.com/photos/132318516@N08/44077359951"
 ],
 "tcell": [
  "HeLa 细胞核，DAPI 染色",
  "DrBib",
  "CC BY 4.0",
  "https://commons.wikimedia.org/wiki/File:DAPI-stained_nuclei_of_HeLa_cells.jpg"
 ],
 "cells": [
  "BPAE 细胞，荧光显微",
  "CodonAUG",
  "CC BY 2.0",
  "https://www.flickr.com/photos/63450246@N03/6126222546"
 ],
 "brain": [
  "胚胎小鼠脑切片，DAPI 与 GFP",
  "CodonAUG",
  "CC BY 2.0",
  "https://www.flickr.com/photos/63450246@N03/6884698095"
 ],
 "neuron": [
  "小脑浦肯野细胞，荧光显微",
  "Sbrandner",
  "公共领域",
  "https://commons.wikimedia.org/wiki/File:Cerebellum_PurkinjeCells.jpg"
 ],
 "library": [
  "美国国会图书馆书库",
  "Library of Congress Life",
  "CC0",
  "https://commons.wikimedia.org/wiki/File:Around_the_Library_of_Congress_in_the_Fall_and_Winter_of_2024_-_19.jpg"
 ]
};
const cardPhoto={protein:'protein','protein/continue':'gel','protein/design':'crystal-2',
 vcell:'tcell','vcell/more':'cells',lit:'library','lit/more':'library',
 darkvirome:'virus','darkvirome/more':'virus-2','darkvirome/struct':'phage',
 sleep:'eeg','sleep/more':'neuron','sleep/n1':'brain',
 resist:'crop','resist/more':'leaf','resist/read':'gel','resist/variant':'gel-2','resist/score':'gel'};
// 示例问题按领域分，领域和侧栏的项目对应；没选项目时按 quickMix 的顺序混着出，每批尽量来自不同领域。
const quickTopics=[
 ['蛋白质',/蛋白/,['protein','protein/continue','protein/design']],
 ['病毒暗物质',/病毒/,['darkvirome','darkvirome/more','darkvirome/struct']],
 ['脑机理',/脑|神经|睡眠/,['sleep','sleep/n1','sleep/more']],
 ['虚拟细胞',/细胞/,['vcell','vcell/more','lit','lit/more']],
 ['基因序列',/基因|作物|DNA/i,['resist/read','resist','resist/variant','resist/more','resist/score']]
];
const quickMix=['protein','vcell','darkvirome','sleep','resist/read','lit','resist','protein/continue','vcell/more','darkvirome/struct','sleep/more','resist/variant','protein/design','darkvirome/more','lit/more','resist/more','sleep/n1','resist/score'];
const topicName=id=>id.startsWith('lit')?'文献检索':quickTopics.find(topic=>topic[2].includes(id))[0];
// 照片署名：部分照片的许可要求注明作者，放在「系统设置 → 关于」。
window.photoCredits=()=>'<button type="button" class="desk-action" popovertarget="photo-credits">图片来源</button><div id="photo-credits" popover><strong>图片来源</strong><p>照片只用来说明研究方向，不是分析结果；已裁切和调色。</p><ul>'+
  Object.values(homePhotos).map(([title,author,licence,page])=>'<li><a href="'+page+'" target="_blank" rel="noopener">'+title+'</a><span>'+author+' · '+licence+'</span></li>').join('')+'</ul></div>';
function quickResearch(){
 const project=currentGroup()?.name||'',topic=quickTopics.find(([,match])=>match.test(project));
 if(quickTopic!==(topic?.[0]||'')){quickTopic=topic?.[0]||'';quickPage=0;}
 const ids=(topic?.[2]||quickMix).filter(id=>pluginEnabled(id.split('/')[0]));
 if(!ids.length)return '<div class="quick-none"><p>'+(topic?'这个项目用到的插件已停用，暂时没有示例问题。':'插件都停用了，这里没有可以试的示例问题。')+'</p><button type="button" class="rw-btn" data-go="shelf">管理插件</button></div>';
 const start=quickPage%Math.ceil(ids.length/3)*3,batch=ids.slice(start,start+3);
 // 最后一批不满 3 个时，用前面照片不重复的问题补齐。
 for(const id of ids)if(batch.length<3&&!batch.some(k=>cardPhoto[k]===cardPhoto[id]))batch.push(id);
 const cards=batch.map(id=>{
  const [title,text]=promptFor(id);
  return '<button type="button" class="quick-card" data-rw="startPrompt" data-id="'+id+'" aria-pressed="'+(S.ask===text)+'"><i class="quick-photo" aria-hidden="true"><img src="'+homeImages[cardPhoto[id]]+'" alt="" width="560" height="280"></i><span>'+esc(title)+'</span><small>'+esc(topicName(id))+'</small></button>';
 }).join('');
 const swap=ids.length>3?'<button type="button" class="quick-swap" data-rw="swapQuestions">'+svg('M20 11a8 8 0 0 0-14-5L3 9m0-5v5h5M4 13a8 8 0 0 0 14 5l3-3m0 5v-5h-5')+'<span>换一批</span></button>':'';
 return '<div class="quick-research" role="group" aria-label="示例问题"><div class="quick-bar"><span>示例问题</span>'+swap+'</div>'+cards+'</div>';
}
// 整个窗口共用一块点阵底，侧栏和内容都浮在它上面；形体只在首页出现，其他页面只留底纹。
const backdrop=cellField('home');
document.getElementById('app').prepend(backdrop);
let fieldQueued=0;
function placeFields(){
 if(fieldQueued)return;
 fieldQueued=requestAnimationFrame(()=>{
  fieldQueued=0;
  backdrop.show(document.querySelector('#view .rw-home')?'home':'page');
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
// 界面动效：只在换页、收起侧栏、换一批问题时各动一下（展开项目的过渡在 v3.css）；系统要求减弱动态效果时全部跳过。
const calmMotion=matchMedia('(prefers-reduced-motion:reduce)');
const glide='cubic-bezier(.22,.8,.24,1)';
const appear=(nodes,from,duration=260,step=0)=>{
 if(calmMotion.matches)return;
 [...nodes].forEach((node,i)=>node.animate([from,{}],{duration,delay:i*step,easing:glide,fill:'backwards'}));
};
let shownRoute=document.body.dataset.route;
new MutationObserver(()=>{
 const route=document.body.dataset.route;
 if(route===shownRoute)return;
 shownRoute=route;
 // 只移动、不改透明度：整页变透明会让卡片的磨砂效果闪一下。
 appear(document.querySelectorAll('#view>.page'),{transform:'translateY(10px)'},340);
}).observe(document.body,{attributes:true,attributeFilter:['data-route']});
side.addEventListener('click',event=>{
 if(event.target.closest('.side-toggle')){
  appear(side.querySelectorAll('.nav-tx,.brand-home>:not(.brand-mark),#mvSidebarHistory,.acct-b>:not(:first-child)'),{opacity:0},300);
  return;
 }
});
side.addEventListener('transitionend',event=>{if(event.target===side)placeFields();});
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
// 执行过程：一行标题加纯文本步骤，只展示，不带文件入口；文件在回答下方的卡片里。
const stepTime=ms=>ms<1000?ms+' ms':(ms/1000).toFixed(ms<10000?1:0)+' s';
const cotIcon=(cls,path)=>'<svg class="'+cls+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>';
const cotState=(steps,running)=>running?cotIcon('cot-ok is-run','<path d="M12 3a9 9 0 1 0 9 9"/>'):
 steps.some(x=>x.st==='err')?cotIcon('cot-ok is-err','<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5m0 3.4v.1"/>'):
 cotIcon('cot-ok','<circle cx="12" cy="12" r="9"/><path d="m8 12.3 2.8 2.7L16 9.6"/>');
CARD.cot=c=>{
 const total=traceMs(c.steps);
 return '<div class="cot'+(c.open?' is-open':'')+'"><button class="cot-t" type="button" data-act="cottoggle" data-id="'+c.id+'" aria-expanded="'+!!c.open+'">'+
  cotIcon('cot-car','<path d="m9 6 6 6-6 6"/>')+cotState(c.steps,c.running)+
  '<span class="cot-h">执行过程</span><span class="cot-sum">'+c.steps.length+' 步</span>'+
  (total>=1?'<span class="cot-time">'+stepTime(total)+'</span>':'')+'</button>'+
  '<div class="cot-fold"><div class="cot-b">'+c.steps.map(cotRow).join('')+'</div></div></div>';
};
const view=document.getElementById('view');
// 按钮自己绑了点击事件，所以在捕获阶段先接管。
view.addEventListener('click',event=>{
 const toggle=event.target.closest('.cot-t[data-act=cottoggle]');
 if(toggle){
  // 原地展开收起，不重画整段对话：焦点和滚动位置都不变。
  event.stopPropagation();
  const card=cardById(toggle.dataset.id);if(!card)return;
  card.open=!card.open;
  toggle.setAttribute('aria-expanded',String(card.open));toggle.closest('.cot').classList.toggle('is-open',card.open);
 }
},true);
// 只有本来就停在底部时才跟着新内容往下滚；往上翻看时不打断。
let followEnd=true;
view.addEventListener('wheel',event=>{if(event.deltaY<0)followEnd=false;},{passive:true});
view.addEventListener('scroll',event=>{if(event.target===view&&view.scrollHeight-view.scrollTop-view.clientHeight<80)followEnd=true;},true);
const jumpEnd=scrollEnd;
scrollEnd=function(){
 if(!followEnd)return;
 jumpEnd();
};
const pushMessage=push;
push=function(message){if(message.role==='me')followEnd=true;return pushMessage.apply(this,arguments);};
const existingRender=render;
let lastRoute='',lastChat='';
render=function(){
 const was=lastRoute;lastRoute=S.route;
 const chat=S.route==='chat'&&was==='chat',sameChat=chat&&lastChat===S.sid;lastChat=S.sid;
 if(!sameChat)foldAsk(false,true);
 // 停在最新一条时，回复补上按钮或图表后仍停在最新一条。
 const atEnd=sameChat&&followEnd&&view.scrollTop>0&&view.scrollHeight-view.scrollTop-view.clientHeight<4;
 const r=existingRender.apply(this,arguments);
 const host=document.getElementById('view');
 if(was!==S.route&&S.route!=='chat'||chat&&!sameChat)host.scrollTop=0;
 else if(atEnd)host.scrollTop=host.scrollHeight;
 if(host.querySelector('.settings-layout'))side.querySelectorAll('.nav.on,.nav.active,.nav.is-active,.nav[aria-current="page"]').forEach(b=>{b.classList.remove('on','active','is-active');b.removeAttribute('aria-current')});
 if(folded())foldHint();
 if(!folded())lastTop=messages()?.scrollTop||0;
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
// 翻看消息时输入框收成一行；点它、打字或滚到最新一条时展开。
// 收起多出来的高度用等量的底部留白抵掉，消息的滚动位置不变。
const foldTo=52;
let foldFrom={top:0,at:0},foldEnd=0,lastTop=0; // lastTop：滚轮事件到的时候画面可能已经动了，起点用上一次记下的位置
const folded=()=>html.dataset.ask==='fold';
const messages=()=>S.route==='chat'?view.querySelector('.page.chat>.page-scroll'):null;
const foldHint=()=>{
 const ask=document.getElementById('ask');if(!ask)return;
 const refs=ask.closest('.ask')?.querySelectorAll('.rw-refs .rw-ref').length||0;
 ask.dataset.hint||=ask.placeholder;
 ask.placeholder=folded()&&refs?'已引用 '+refs+' 个文件':ask.dataset.hint;
};
function foldAsk(on,now){
 if(on===folded())return;
 const box=view.querySelector('.chat-ask .ask');
 clearTimeout(foldEnd);foldFrom.at=-1e4; // 之后要再有新的滚动才会改变
 if(on){
  if(!box)return;
  html.style.setProperty('--ask-fold',Math.max(0,box.offsetHeight-foldTo)+'px');
  html.dataset.ask='fold';document.getElementById('ask').scrollTop=0;
 }else{
  delete html.dataset.ask;
  if(now)html.style.removeProperty('--ask-fold');
  else foldEnd=setTimeout(()=>html.style.removeProperty('--ask-fold'),260);
 }
 foldHint();
}
const byUser=()=>{ // 停手超过 0.4 秒再滚，算新的一次
 const now=performance.now();
 if(now-foldFrom.at>400)foldFrom.top=lastTop;
 foldFrom.at=now;
};
for(const type of ['wheel','touchmove','pointerdown'])view.addEventListener(type,byUser,{passive:true});
view.addEventListener('keydown',event=>{if(['PageUp','PageDown','Home','End','ArrowUp','ArrowDown',' '].includes(event.key)&&!event.target.closest('input,textarea,select'))byUser();});
view.addEventListener('scroll',event=>{
 const box=messages();if(!box||event.target!==box)return;
 lastTop=box.scrollTop;
 const rest=box.scrollHeight-box.clientHeight-box.scrollTop;
 if(rest<=4){foldAsk(false);return;}
 if(folded()||performance.now()-foldFrom.at>1500||rest<48||Math.abs(box.scrollTop-foldFrom.top)<24)return;
 if(document.querySelector('.chat-ask [aria-expanded=true],.chat-ask :popover-open,.atbox'))return;
 foldAsk(true);
},{capture:true,passive:true});
// 重画后焦点会自动还给输入框，那不算用户操作，所以不听 focus，只认点击、打字和 Tab。
for(const type of ['click','input','keyup'])view.addEventListener(type,event=>{
 if(!folded()||type==='keyup'&&event.key!=='Tab'||!event.target.closest('.chat-ask .ask')||event.target.closest('.desk-send'))return;
 foldAsk(false);
 if(type==='click')document.getElementById('ask')?.focus({preventScroll:true});
});
window.addEventListener('keydown',event=>{if(!['Shift','Meta','Control','Alt'].includes(event.key))html.dataset.input='keyboard';},true);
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

