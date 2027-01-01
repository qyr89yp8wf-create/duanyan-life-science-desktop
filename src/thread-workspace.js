/* Shared, non-modal output workspace for research conversations. */
const threadDock={
  session:null, files:[], cards:[], tasks:[], active:'', picked:false, width:Number(LS.get('thread_dock_width',0))||0,
  // 三个互不牵连的开关：list 列出哪一份清单（steps、tasks、files 或空），view 预览开没开，full 预览是否占满内容区。
  // tab 是预览里放的是步骤还是文件，可以和清单不同（任务没有自己的预览，结果按文件看）；front 是放不下两栏时排在前面的那一栏；last 用来「展开分栏」时恢复。
  list:'', view:false, full:false, tab:'files', front:'view', last:null,
  step:'', stepPicked:false, query:'', failed:false,
  get open(){return !!this.list||this.view;}
};
const dockListWidth=300,dockPairWidth=600;
// 右侧是对话旁边真正的一栏，不盖在对话上面。窗口窄到放不下两栏时，它占满内容区，收起后回到对话。
const dockNarrow=()=>innerWidth<680;
function dockBounds(){
  // 860 以下侧栏是抽屉，不占宽度。
  const available=innerWidth-(innerWidth>860?document.getElementById('side').getBoundingClientRect().right:0);
  const max=Math.max(320,available-Math.min(380,available*.48));
  return {available,min:Math.min(360,max),max,defaultWidth:Math.min(max,Math.max(368,available*(available>=1120?.56:.5)))};
}
// 清单和预览能不能并排：放大时看整个内容区，否则看对话让得出多少。
const dockPair=()=>{const {available,max}=dockBounds();return !dockNarrow()&&(threadDock.full?available:max)>=dockPairWidth;};
// 这一刻真正显示的是哪几栏。放不下两栏时只显示后打开的那一栏，关掉它就露出另一栏。
function dockShown(){
  const d=threadDock,both=d.list&&d.view&&!dockPair();
  return {list:!!d.list&&!(both&&d.front==='view'),view:d.view&&!(both&&d.front==='list')};
}
function sizeThreadDock(width){
  const {min,max,defaultWidth}=dockBounds(),shown=dockShown(),alone=threadDock.list==='tasks'?360:dockListWidth,low=shown.list&&shown.view?dockPairWidth:min;
  const w=shown.view?Math.round(Math.max(low,Math.min(max,width||defaultWidth))):Math.min(alone,max);
  const dock=document.getElementById('threadDock');
  dock.style.setProperty('--dock-size',w+'px');
  const grip=dock.querySelector('[role=separator]');grip.hidden=!shown.view;
  for(const [key,value] of Object.entries({min:low,max,now:w}))grip.setAttribute('aria-value'+key,Math.round(value));
  return w;
}
const dockGlyph=(path,size=18)=>'<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>';
const dockGlyphs={
  full:'<path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/>',
  unfull:'<path d="M20 10h-6V4M4 14h6v6M14 10l6.5-6.5M10 14l-6.5 6.5"/>',
  panel:'<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M14.5 4.5v15"/>',
  panelOn:'<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M14.5 4.5v15M7 9.5l2.5 2.5L7 14.5"/>',
  find:'<path d="M3.7 10.7A7 7 0 1 1 17.7 10.7A7 7 0 1 1 3.7 10.7zM20.3 20.3L15.7 15.7"/>',clear:'<path d="m7 7 10 10M17 7 7 17"/>',
  steps:'<circle cx="6" cy="6" r="2.2"/><circle cx="6" cy="18" r="2.2"/><path d="M6 8.2v7.6M12 6h8M12 18h8"/>',
  tasks:'<path d="M10 6.5h10M10 12h10M10 17.500h10M3.5 6.5l1.3 1.3L7.3 5M3.5 12l1.3 1.3 2.5-2.8M3.500 17.5l1.3 1.3 2.5-2.8"/>',
  files:'<path d="M7.7 3.5L13.3 3.5L19 9.2L19 17.5A3 3 0 0 1 16 20.5L7.7 20.5A3 3 0 0 1 4.7 17.5L4.7 6.5A3 3 0 0 1 7.7 3.5zM13.3 3.5L13.3 6.7A2.5 2.5 0 0 0 15.8 9.2L19 9.2L15.8 9.2A2.5 2.5 0 0 1 13.3 6.7L13.3 3.5"/>',
  prev:'<path d="m15 6-6 6 6 6"/>',next:'<path d="m9 6 6 6-6 6"/>',
  up:'<path d="m6 15 6-6 6 6"/>',down:'<path d="m6 9 6 6 6-6"/>'
};
// 三类内容：执行过程、任务、产出文件。清单、预览、搜索和按钮都按这张表走。
const dockKinds={
  steps:{name:'执行过程',unit:' 步',what:'步骤',find:'搜索步骤、脚本或输出'},
  tasks:{name:'任务列表',unit:' 个',what:'任务',find:'搜索任务名称或条目'},
  files:{name:'产出文件',unit:' 个',what:'文件',find:'搜索文件名或内容'}
};
const dockTotal=kind=>kind==='steps'?stepGroups().flatMap(g=>g.steps).length:kind==='tasks'?threadDock.tasks.length:threadDock.cards.length;
// 右上角的四个按钮：三份清单各一个，再点一次关闭；最右边收起或展开整个分栏。对话标题行和分栏顶上用同一组，位置不变。
const dockTools=()=>Object.keys(dockKinds).map(k=>'<button type="button" class="dock-tool" data-tab="'+k+'" aria-pressed="false">'+dockGlyph(dockGlyphs[k])+'</button>').join('')+
  '<button type="button" class="dock-ic dock-fold" data-thread-ui="files" aria-expanded="false">'+dockGlyph(dockGlyphs.panel)+'</button>';
function createThreadDock(){
  const el=document.createElement('aside');
  el.id='threadDock';el.hidden=true;el.setAttribute('aria-label','执行过程、任务和产出文件');
  const pane=(name,label)=>'<div class="dock-body" data-pane="'+name+'"><section class="dock-page" aria-label="'+label+'预览" tabindex="0"></section></div>';
  const list=(name,label,html)=>'<section class="dock-list" data-list="'+name+'" aria-label="'+label+'列表">'+html+'</section>';
  el.innerHTML='<div class="dock-grip" role="separator" aria-orientation="vertical" aria-label="调整分栏宽度" tabindex="0"></div>'+
    '<header class="dock-bar"><strong></strong>'+dockTools()+'</header><div class="dock-main">'+
    '<div class="dock-side"><div class="dock-find"><label>'+dockGlyph(dockGlyphs.find,16)+'<input type="search" autocomplete="off" spellcheck="false" aria-label="搜索"><button type="button" class="dock-ic dock-clear" aria-label="清空搜索" title="清空搜索" hidden>'+dockGlyph(dockGlyphs.clear,16)+'</button></label><button type="button" class="dock-ic dock-all" data-artifact-all aria-label="全部下载" title="全部下载" hidden>'+artifactDown+'</button></div>'+
    '<div class="dock-sum"><span class="dock-count" aria-live="polite"></span><button type="button" class="dock-failed" aria-pressed="false" hidden>只看失败<span class="num"></span></button>'+
    '<div class="dock-nav" role="group" aria-label="在当前内容里跳转" hidden><span aria-live="polite"></span><button type="button" class="dock-ic" data-hit="-1" aria-label="上一处" title="上一处（Shift+Enter）">'+dockGlyph(dockGlyphs.up,16)+'</button><button type="button" class="dock-ic" data-hit="1" aria-label="下一处" title="下一处（Enter）">'+dockGlyph(dockGlyphs.down,16)+'</button></div></div>'+
    list('steps','执行过程','')+list('tasks','任务','')+list('files','产出文件','<ul></ul><div class="dock-empty"></div>')+'</div>'+pane('steps','执行过程')+pane('files','产出文件')+'</div>';
  document.getElementById('app').append(el);
  const grip=el.firstElementChild;
  grip.title='拖动调整宽度，双击恢复默认分栏';
  grip.ondblclick=()=>{threadDock.width=0;LS.set('thread_dock_width',0);sizeThreadDock(0)};
  const resize=w=>{threadDock.width=sizeThreadDock(w)};
  grip.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary)return;
    e.preventDefault();grip.setPointerCapture(e.pointerId);el.classList.add('resizing');
    const start=e.clientX,w=el.getBoundingClientRect().width;
    grip.onpointermove=ev=>resize(w+start-ev.clientX);
    grip.onlostpointercapture=()=>{grip.onpointermove=null;el.classList.remove('resizing');LS.set('thread_dock_width',threadDock.width)};
  };
  grip.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
    e.preventDefault();const {min,max}=dockBounds();
    resize(e.key==='Home'?min:e.key==='End'?max:el.offsetWidth+(e.key==='ArrowLeft'?32:-32));
    LS.set('thread_dock_width',threadDock.width);
  };
  // 上下方向键在列表里移动，内容跟着换。
  el.addEventListener('keydown',e=>{
    const row=e.target.closest('.dock-row,.step-row');
    if(e.target.matches('.dock-find input')&&e.key==='Enter'&&!e.isComposing){e.preventDefault();return stepHit(e.shiftKey?-1:1);}
    if(!row||!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
    e.preventDefault();
    const rows=[...row.closest('.dock-list').querySelectorAll('.dock-row,.step-row')],i=rows.indexOf(row);
    const next=rows[e.key==='Home'?0:e.key==='End'?rows.length-1:Math.max(0,Math.min(rows.length-1,i+(e.key==='ArrowUp'?-1:1)))];
    next.focus({preventScroll:true});next.click();
  });
  const input=el.querySelector('.dock-find input');
  input.oninput=()=>searchDock(input.value,true);
  el.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.matches('.dock-shut'))return shutView();
    if(b.matches('.dock-full'))return fullDock(!threadDock.full);
    if(b.dataset.turnPage)return turnDock(Number(b.dataset.turnPage));
    if(b.dataset.tabGo){threadDock.list=b.dataset.tabGo;threadDock.failed=false;return paintThreadDock();}
    if(b.matches('.dock-clear')){searchDock('');return input.focus();}
    if(b.matches('[data-clear-find]')){searchDock('');return input.focus();}
    if(b.matches('.dock-failed')){threadDock.failed=!threadDock.failed;return paintThreadDock();}
    if(b.dataset.hit)return stepHit(Number(b.dataset.hit));
    if(b.matches('.step-row')){showInDock('steps',b.dataset.step);return revealStep(b.dataset.step);}
    if(b.matches('.dock-row')){return showInDock('files',b.dataset.row);}
    if(b.matches('.dock-get')){const one=threadDock.cards.find(c=>c.key===b.dataset.get);if(one)artifactDownload(one);return;}
    if(b.dataset.ioFile)return openThreadWorkspace(b.dataset.ioFile);
    if(b.matches('[data-io-all]')){b.closest('.is-fold').classList.remove('is-fold');}
  });
  window.addEventListener('resize',()=>{if(threadDock.open)paintThreadDock();});
  return el;
}
// 预览一项内容：只开预览，清单是开是关维持原样。
function showInDock(kind,key){
  const d=threadDock;d.tab=kind;d.view=true;d.front='view';
  if(kind==='steps'){d.step=key;d.stepPicked=true;}else{d.active=key;d.picked=true;}
  paintThreadDock();
}
// 给了文件就列出清单并预览它；没给就恢复上次收起前的样子，第一次打开时清单和详情都开。
function openThreadWorkspace(key){
  const d=threadDock;
  if(d.cards.some(c=>c.key===key)){
    // 正在搜索时点了没命中的文件：以点的为准，清空搜索。
    if(d.list!=='files')Object.assign(d,{list:'files',query:'',failed:false});
    else if(d.query&&!dockItems('files').some(c=>c.key===key))d.query='';
    return showInDock('files',key);
  }
  if(!d.open){if(d.last)Object.assign(d,d.last);else return toggleKind(d.cards.length?'files':d.tasks.length?'tasks':stepGroups().length?'steps':'files');}
  paintThreadDock();
}
// 右上角的两个按钮各管一类内容：这一类的清单或详情开着，按钮就是选中态；再点一次，这一类全部关掉。
const kindShown=kind=>{const d=threadDock,shown=dockShown();return shown.list&&d.list===kind||shown.view&&d.tab===kind;};
function closeKind(kind){
  const d=threadDock;
  if(d.list===kind)clearList();
  if(d.view&&d.tab===kind){d.view=false;d.full=false;}
  if(!d.open)d.last=null;
}
function toggleKind(kind){
  const d=threadDock;
  if(kindShown(kind))closeKind(kind);
  else{
    if(d.list!==kind)Object.assign(d,{list:kind,query:'',failed:false});
    // 清单和详情一起打开；还没有内容时只有清单。任务只有清单，结果从卡片上打开。
    d.view=kind!=='tasks'&&!!dockTotal(kind);d.full=d.full&&d.view;
    if(kind!=='tasks')d.tab=kind;d.front='list';
  }
  paintThreadDock();
}
// 清单关掉后，搜索和筛选一并清空，不留看不见的条件。
function clearList(){Object.assign(threadDock,{list:'',query:'',failed:false});}
// 关掉预览，焦点回到打开它的地方。
function shutView(){
  const d=threadDock,task=d.tab==='files'&&taskOfFile(d.cards.find(c=>c.key===d.active)||{}),from=d.tab==='steps'?'.cot-r[data-step="'+CSS.escape(d.step)+'"]':'.art-open[data-turn="'+d.cards.find(c=>c.key===d.active)?.turn+'"]'+(task?',[data-task-card="'+CSS.escape(task)+'"] [data-rw=taskResult]':'');
  const row=d.list==='tasks'?'[data-rw=taskResult][data-id="'+CSS.escape(task||'')+'"]':d.tab==='steps'?'[data-step="'+CSS.escape(d.step)+'"]':'[data-row="'+CSS.escape(d.active)+'"]';
  holdPlace(from,()=>{d.view=false;d.full=false;if(!d.open)d.last=null;paintThreadDock();});
  const seen=e=>e&&e.checkVisibility({visibilityProperty:true})&&e;
  (seen(document.querySelector('#threadDock .dock-side '+row))||seen(view.querySelector(from))||dockButton('.dock-fold'))?.focus({preventScroll:true});
}
// 整个收起，记住当时开着哪几栏。
function closeDock(){
  const d=threadDock,from='.turn';
  d.last={list:d.list,view:d.view,front:d.front};
  holdPlace(from,()=>{clearList();d.view=false;d.full=false;paintThreadDock();});
  dockButton('.dock-fold')?.focus({preventScroll:true});
}
const dockButton=selector=>[...document.querySelectorAll('.thread-controls '+selector+',#threadDock .dock-bar '+selector)].find(b=>b.checkVisibility());
document.addEventListener('click',e=>{
  const b=e.target.closest('.dock-tool,.dock-fold');if(!b)return;
  const pick=b.matches('.dock-fold')?'.dock-fold':'.dock-tool[data-tab='+b.dataset.tab+']';
  if(b.dataset.tab)toggleKind(b.dataset.tab);else if(threadDock.open)closeDock();else openThreadWorkspace();
  dockButton(pick)?.focus({preventScroll:true});
});
// 放大：对话让开，预览占满内容区。清单不受影响，仍由右上角的按钮开关。
function fullDock(on){threadDock.full=on;paintThreadDock();document.querySelector('#threadDock .dock-body:not([hidden]) .dock-full')?.focus({preventScroll:true});}
// 一份清单里现在有哪几项：开着这份清单时按搜索和筛选后的结果，否则是全部。
function dockItems(kind){
  const d=threadDock;
  if(kind==='files'){const all=d.cards.slice().sort((a,b)=>b.turn-a.turn);return d.list===kind&&d.query?matchFiles(all):all;}
  if(kind==='tasks'){const q=d.list===kind?foldText(d.query):'';return d.tasks.filter(t=>!q||foldText(t.words).includes(q));}
  const all=stepGroups().flatMap(g=>g.steps),q=d.list===kind?foldText(d.query):'';
  return all.filter(s=>(d.list!==kind||!d.failed||s.x.st==='err')&&(!q||foldText(stepWords(s)).includes(q)));
}
const dockAt=(kind,items)=>items.findIndex(x=>x.key===(kind==='steps'?threadDock.step:threadDock.active));
function turnDock(dir){
  const kind=threadDock.tab,items=dockItems(kind),next=items[dockAt(kind,items)+dir];if(!next)return;
  showInDock(kind,next.key);if(kind==='steps')revealStep(next.key);
  const body=document.querySelector('#threadDock .dock-body:not([hidden])'),same=body.querySelector('[data-turn-page="'+dir+'"]');
  (same&&!same.disabled?same:body.querySelector('[data-turn-page]:not(:disabled)'))?.focus({preventScroll:true});
}
// 预览标题行右端的按钮，两个页签共用。
function dockViewTools(){
  const box=document.createElement('div');box.className='dock-view';
  box.innerHTML='<div class="dock-turn" role="group" aria-label="切换预览内容"><button type="button" class="dock-ic" data-turn-page="-1"></button><span></span><button type="button" class="dock-ic" data-turn-page="1"></button></div><button type="button" class="dock-ic dock-full"></button><button type="button" class="dock-ic dock-shut" title="关闭预览" aria-label="关闭预览">'+dockGlyph(dockGlyphs.clear)+'</button>';
  return box;
}
function paintViewTools(){
  const d=threadDock,box=document.querySelector('#threadDock .dock-body:not([hidden]) .dock-view');if(!box)return;
  const big=box.querySelector('.dock-full'),label=d.full?'退出放大':'放大预览',what=dockKinds[d.tab].what;
  if(big.title!==label){big.title=label;big.setAttribute('aria-label',label);big.innerHTML=dockGlyph(d.full?dockGlyphs.unfull:dockGlyphs.full);}
  const rows=dockItems(d.tab),i=dockAt(d.tab,rows),turn=box.querySelector('.dock-turn');
  // 清单就在旁边时直接点清单，不重复放翻页。
  turn.hidden=rows.length<2||dockShown().list&&d.list===d.tab;
  turn.querySelector('span').textContent=(i+1)+' / '+rows.length;
  turn.querySelectorAll('button').forEach(b=>{const dir=Number(b.dataset.turnPage),text=(dir<0?'上一个':'下一个')+what;b.disabled=!rows[i+dir];if(b.title!==text){b.title=text;b.setAttribute('aria-label',text);b.innerHTML=dockGlyph(dir<0?dockGlyphs.prev:dockGlyphs.next);}});
}
// 列表上方的一行：左边是数量，右边是对整份列表的操作。两个页签高度一致，搜索时不增减行。
function paintDockSum(el){
  const d=threadDock,files=d.list==='files',all=dockTotal(d.list),unit=dockKinds[d.list].unit+(d.list==='steps'?'':dockKinds[d.list].what),some=!!foldText(d.query)||d.failed;
  const brief=d.list==='tasks'&&all<6&&!some; // 任务不多时一眼看完，不放搜索和计数
  el.querySelector('.dock-find').hidden=!all||brief;el.querySelector('.dock-sum').hidden=brief;
  el.querySelector('.dock-count').textContent=some?'找到 '+dockItems(d.list).length+unit:'共 '+all+unit;
  el.querySelector('.dock-all').hidden=!files||all<2||some;
  // 数量平时写在顶部名称旁边；搜索或有失败步骤时才多出这一行。
  el.querySelector('.dock-sum').hidden=!all||!some&&el.querySelector('.dock-failed').hidden;
}
function searchDock(text,typing){
  threadDock.query=text;
  if(!text)threadDock.failed=false;
  paintThreadDock();
}
// 对话变宽或变窄会重新折行，把刚点的这一行留在原来的高度。排版落定后再补，位置才对得上。
function holdPlace(selector,change){
  const row=view.querySelector(selector),top=row?.getBoundingClientRect().top,box=row?.closest('.page-scroll')||view;
  change();if(!row)return;
  const keep=()=>{const now=view.querySelector(selector);if(now)box.scrollTop+=now.getBoundingClientRect().top-top;};
  keep();requestAnimationFrame(()=>requestAnimationFrame(keep));
}
// 点对话里的「产出 N 个文件」：打开分栏并选中这一轮的文件；分栏正停在这一轮时，再点一次收起。
function toggleArtifact(key){
  const d=threadDock,card=d.cards.find(c=>c.key===key);
  if(!card)return;
  holdPlace('.reply-files [data-artifact="'+CSS.escape(key)+'"]',()=>{
    if(dockShown().view&&d.tab==='files'&&d.cards.find(c=>c.key===d.active)?.turn===card.turn){closeKind('files');paintThreadDock();}
    else openThreadWorkspace(key);
  });
}
function dockDownloadButton(card){
  const button=document.createElement('button');
  button.type='button';button.className='dock-copy dock-down';button.innerHTML=artifactDown+'<span>下载</span>';
  button.title='下载 '+card.name;button.setAttribute('aria-label',button.title);
  button.onclick=async()=>{button.disabled=true;await artifactDownload(card);button.disabled=false;};
  return button;
}
// 回复里的代码和序列不铺在对话里：每一段变成一份文件，在右侧面板查看和复制。
const codeExts={python:'py',py:'py',javascript:'js',js:'js',typescript:'ts',ts:'ts',bash:'sh',shell:'sh',sh:'sh',zsh:'sh',json:'json',sql:'sql',html:'html',css:'css',xml:'xml',yaml:'yaml',yml:'yaml',markdown:'md',md:'md',csv:'csv',tsv:'tsv',fasta:'fasta',r:'r'};
function replyCodeFiles(turn,ti,taken){
  const names=new Set(taken);
  return [...turn.querySelectorAll('.turn-p pre')].map((pre,n)=>{
    const block=pre.closest('.mini-sequence-block,.dock-code')||pre,source=pre.textContent.replace(/\n$/,'');
    const label=(pre.dataset.codeLabel||'').replace(/\s*·.*$/,''),language=(pre.querySelector('code')?.className.match(/(?:^|\s)language-([\w+-]+)/)?.[1]||'').toLowerCase();
    const bare=!language&&/^[A-Z*\s]{20,}$/.test(source)&&!/[A-Z] [A-Z]{1,9} /.test(source),ext=codeExts[language]||(bare||/^>.+\n[A-Z*\s]+/.test(source)?'fasta':'txt');
    const base=(label||(ext==='fasta'?'序列':ext==='txt'?'文本片段':'代码片段')).replace(/[\\/:*?"<>|\s]+/g,'_');
    let name=base+'.'+ext;for(let i=2;names.has(name);i++)name=base+'_'+i+'.'+ext;names.add(name);
    const body=bare?'>'+base+'\n'+source.replace(/\s/g,'')+'\n':source+'\n';
    block.remove();
    return {id:'code:'+ti+':'+n,name,d:{make:()=>body}};
  });
}
const pad2=n=>String(n).padStart(2,'0');
// 今天的只写时刻，更早的带上日期。
function dockTime(at){
  const m=String(at||'').match(/^(\d{4})-(\d\d)-(\d\d)[ T](\d\d:\d\d)/);
  if(!m)return String(at||'—');
  const now=new Date(),today=now.getFullYear()+'-'+pad2(now.getMonth()+1)+'-'+pad2(now.getDate());
  return m[0].startsWith(today)?m[4]:(m[1]===String(now.getFullYear())?'':m[1]+'-')+m[2]+'-'+m[3]+' '+m[4];
}
const cardType=card=>card.file?.d?.kind||(card.node?.matches('seq-view,hemoglobin-views,:has(canvas,seq-view)')?'交互图':artifactTypes[artifactExt(card.name)]?.[0]||'文件');
// 选中列表里的一行；不在可见范围内才滚动列表。
function pickRow(list,rows,match,head){
  list.querySelectorAll(rows).forEach(b=>{
    const on=match(b);
    if(on===(b.getAttribute('aria-current')==='true'))return;
    if(!on)return b.removeAttribute('aria-current');
    b.setAttribute('aria-current','true');
    const box=list.getBoundingClientRect(),r=b.getBoundingClientRect();
    if(r.top<box.top+head)list.scrollTop+=r.top-box.top-head;else if(r.bottom>box.bottom)list.scrollTop+=r.bottom-box.bottom;
  });
}
function paintThreadDock(){
  const d=threadDock,el=document.getElementById('threadDock')||(d.open?createThreadDock():null);
  const all=Object.fromEntries(Object.keys(dockKinds).map(k=>[k,dockTotal(k)]));
  if(d.view&&!all[d.tab]){d.view=false;d.full=false;}
  const visible=d.open&&S.route==='chat',shown=dockShown(),full=visible&&d.full&&shown.view;
  document.body.classList.toggle('thread-split',visible);document.body.classList.toggle('thread-full',full);
  document.querySelectorAll('.dock-tool').forEach(b=>{
    const k=b.dataset.tab,on=visible&&kindShown(k),{name,unit}=dockKinds[k];
    b.setAttribute('aria-pressed',String(on));b.title=(on?'收起':'')+name+(all[k]&&!on?'（'+all[k]+unit+'）':'');b.setAttribute('aria-label',b.title);
  });
  document.querySelectorAll('.dock-fold').forEach(b=>{
    const label=visible?'收起分栏':'展开分栏';if(b.title===label)return;
    b.title=label;b.setAttribute('aria-label',label);b.setAttribute('aria-expanded',String(visible));b.innerHTML=dockGlyph(visible?dockGlyphs.panelOn:dockGlyphs.panel);
  });
  if(!el)return paintNews();
  el.hidden=!visible;
  if(visible){
    sizeThreadDock(d.width);
    el.dataset.list=shown.list?d.list:'';el.classList.toggle('no-list',!shown.list);el.classList.toggle('no-view',!shown.view);
    {const kind=shown.list?d.list:d.tab,n=all[kind];el.querySelector('.dock-bar strong').innerHTML=(full?'<b>'+esc(SESSIONS.find(s=>s.id===S.sid)?.title||'')+'</b>':'')+'<span>'+dockKinds[kind].name+(n?'<i>'+n+dockKinds[kind].unit+'</i>':'')+'</span>';}
    el.querySelectorAll('.dock-body').forEach(b=>{b.hidden=!shown.view||b.dataset.pane!==d.tab;});
    el.querySelectorAll('.dock-list').forEach(b=>{b.hidden=b.dataset.list!==d.list;});
    const input=el.querySelector('.dock-find input');if(input.value!==d.query)input.value=d.query;
    input.placeholder=dockKinds[d.list||d.tab].find;input.setAttribute('aria-label',input.placeholder);
    el.querySelector('.dock-clear').hidden=!d.query;
  }
  paintFiles(el,visible);paintTasks(el,visible);paintSteps();
  if(visible){if(shown.list)paintDockSum(el);paintViewTools();}
}
// 任务列表：和对话里同一张卡片。内容没变就不重画，进度更新时滚动位置和焦点不动。
function paintTasks(el,visible){
  const d=threadDock,shown=dockShown(),card=visible&&shown.view&&d.tab==='files'&&d.cards.find(c=>c.key===d.active);
  if(visible&&shown.list&&d.list==='tasks'){
    window.taskNewsSeen?.(d.tasks);
    const list=el.querySelector('[data-list=tasks]'),rows=dockItems('tasks');
    const html=rows.length?'<ul>'+rows.map(t=>'<li>'+t.html(name=>markText(name,d.query))+'</li>').join('')+'</ul>':'<div class="dock-empty"><p>'+(d.query?'未找到「'+esc(d.query.trim())+'」':'当前对话暂无任务')+'</p></div>';
    if(list._html!==html){
      const at=list.contains(document.activeElement)&&document.activeElement.dataset,top=list.scrollTop;
      list._html=html;list.innerHTML=html;list.scrollTop=top;
      if(at)[...list.querySelectorAll('button')].find(b=>b.dataset.id===at.id&&b.dataset.rw===at.rw)?.focus({preventScroll:true});
    }
  }
  paintNews();
  document.querySelectorAll('[data-rw=taskResult]').forEach(b=>b.setAttribute('aria-pressed',String(!!card&&taskOfFile(card)===b.dataset.id)));
}
function paintNews(){
  const news=window.taskNewsOf?.(threadDock.tasks)||{n:0};
  document.querySelectorAll('.dock-tool[data-tab=tasks]').forEach(b=>{
    if(news.n)b.dataset.news=news.n>9?'9+':news.n;else delete b.dataset.news;
    b.classList.toggle('is-bad',!!news.bad);
    if(news.n){b.title='任务列表（'+news.n+' 个有新状态）';b.setAttribute('aria-label',b.title);}
  });
}
// 文件出自哪个任务。
const taskOfFile=c=>c.file?.r?.id||c.node?.dataset?.outputId||'';
// 「查看结果」：右侧预览这个任务的结果。任务列表开着就留着，否则列出产出文件；正在看时再点一次关闭。
window.openTaskResult=id=>{
  const d=threadDock,card=d.cards.find(c=>c.node&&taskOfFile(c)===id)||d.cards.find(c=>taskOfFile(c)===id);if(!card)return false;
  window.taskNewsSeen?.(d.tasks.filter(t=>t.key===id));
  holdPlace('[data-task-card="'+CSS.escape(id)+'"]',()=>{
    if(dockShown().view&&d.tab==='files'&&d.active===card.key){closeKind('files');return paintThreadDock();}
    if(d.list==='tasks')showInDock('files',card.key);else openThreadWorkspace(card.key);
  });
  return true;
};
// 分栏占满窗口时先收起，露出对话。
window.dockAside=()=>{if(threadDock.open&&dockNarrow())closeDock();};
// 搜索词对应的文件。正文要读文件，先按名称列出来，读完再补上。
const fileHits={query:'',lines:new Map(),done:true};
function matchFiles(rows){
  const d=threadDock,q=foldText(d.query);
  if(!q)return rows;
  const stamp=d.session+'/'+q+'/'+rows.map(c=>c.key).join();
  if(fileHits.query!==stamp){
    fileHits.query=stamp;fileHits.lines=new Map();fileHits.done=false;
    Promise.all(rows.map(async c=>[c.key,hitLine(await cardWords(c),d.query,'')])).then(list=>{
      if(fileHits.query!==stamp)return;
      fileHits.lines=new Map(list.filter(([,line])=>line));fileHits.done=true;
      if(d.open)paintThreadDock();
    });
  }
  return rows.filter(c=>fileHits.lines.has(c.key)||foldText(c.name+cardType(c)).includes(q));
}
function paintFiles(el,visible){
  const d=threadDock,all=d.cards.slice().sort((a,b)=>b.turn-a.turn),q=d.list==='files'?foldText(d.query):'',rows=q?matchFiles(all):all;
  if(!all.some(c=>c.key===d.active)){d.active=all[0]?.key||'';d.picked=false;}
  const shown=dockShown(),open=visible&&shown.view&&d.tab==='files',card=all.find(c=>c.key===d.active);
  view.querySelectorAll('.art-open[data-artifact]').forEach(b=>b.setAttribute('aria-expanded',String(open&&Number(b.dataset.turn)===card?.turn)));
  const page=el.querySelector('[data-pane=files] .dock-page');
  if(visible&&d.list==='files')paintFileList(el.querySelector('[data-list=files]'),rows,q,open);
  if(!open||!card){page.replaceChildren();delete page.dataset.content;return;}
  paintFilePage(page,card,q);
}
function paintFileList(list,rows,q,open){
  const d=threadDock,none=list.querySelector('.dock-empty');
  none.hidden=!!rows.length;
  if(!rows.length)none.innerHTML=q&&!fileHits.done?'<p>正在搜索文件内容</p>':q?'<p>未找到「'+esc(d.query.trim())+'」</p>'+otherHits('steps'):convOf().some(m=>m._live)?'<p>正在执行，产出文件将在完成后列出</p>':'<p>当前对话暂无产出文件</p>';
  // 列表内容没变就只改选中的那一行，焦点和滚动位置都不动。
  const ul=list.querySelector('ul'),stamp=JSON.stringify([d.session,q,rows.map(c=>[c.key,c.name,c.at,q&&fileHits.lines.get(c.key)])]);
  if(ul.dataset.stamp!==stamp){
    const focused=ul.contains(document.activeElement)&&document.activeElement.dataset.row;
    if(!ul.dataset.stamp?.startsWith('['+JSON.stringify(d.session)+','))list.scrollTop=0;
    ul.dataset.stamp=stamp;
    ul.innerHTML=rows.map(c=>{const line=q&&fileHits.lines.get(c.key);return '<li><button type="button" class="dock-row" data-row="'+esc(c.key)+'" title="'+esc(c.name)+'">'+artifactIcon(c.name)+
      '<span class="dock-name">'+markText(c.name,d.query)+'</span>'+(line?'<span class="dock-hit">'+line+'</span>':'<span class="dock-type">'+cardType(c)+'</span><time title="'+esc(c.at||'')+'">'+esc(dockTime(c.at))+'</time>')+'</button><button type="button" class="dock-get" data-get="'+esc(c.key)+'" aria-label="下载 '+esc(c.name)+'" data-tooltip="下载">'+artifactDown+'</button></li>';}).join('');
    if(focused)[...ul.querySelectorAll('.dock-row')].find(b=>b.dataset.row===focused)?.focus({preventScroll:true});
  }
  pickRow(list,'.dock-row',b=>open&&b.dataset.row===d.active,0);
}
function paintFilePage(page,card,q){
  const d=threadDock;
  const previousKey=page.dataset.content,scroll=page.scrollTop;
  page.dataset.content=d.session+'/'+d.active;
  // 同一份文件已经打开时原样保留：对话刷新、输入搜索词都不该打断翻页、选区和焦点。
  const same=previousKey===page.dataset.content,source=card.node||card.file?.d?.pages?.()||card.file?.id;
  if(same&&page._source===source&&page.querySelector('.dock-file-head')&&(!card.node||page.contains(card.node))){
    if(page._query!==q){page._query=q;paintHits(true);}else paintHits();
    return;
  }
  page._source=source;page._query=q;
  page.replaceChildren();
  const header=document.createElement('header');header.className='dock-file-head';header.innerHTML='<h2 title="'+esc(card.name)+'">'+esc(card.name)+'</h2>';
  let box=null;const copy=cardCopy(card,()=>box);
  const plot=window.chartFromFile?.(card);if(plot)header.append(plot);
  if(copy)header.append(dockCopy('复制 '+card.name,copy,()=>box));
  header.append(dockDownloadButton(card),dockViewTools());page.append(header);
  if(card.node){
    box=document.createElement('div');box.append(card.node);page.append(box);paintHits(!same);
  }else{
    const f=card.file;box=document.createElement('article');page.append(box);
    (async()=>{if(window.threadWorkspaceFileBody)await window.threadWorkspaceFileBody(f,box);
      else {const pre=document.createElement('pre');pre.textContent=await f.d.make?.()||f.d.note||'暂无内容预览';box.append(pre);}})().catch(()=>{box.textContent='文件预览暂不可用。'}).then(()=>{if(box.isConnected){page.scrollTop=same?scroll:0;paintHits(!same);}});
  }
  page.scrollTop=same?scroll:0;
}
const dockKindLabels={seqScore:'整体评分',seqRead:'逐位解读',seqVariant:'变异对照',seqGrow:'续写结果',seqProtein:'氨基酸与三维结构',miniDesign:'微蛋白序列与结构',proteinReply:'蛋白质特征',virtualCell:'细胞扰动分析',externalResults:'数据库检索结果',dnaContinuation:'序列续写',track:'序列特征',struct3:'三维结构',scat:'散点图',vol:'火山图',metric:'指标对比',vtab:'变异明细',litTable:'文献列表',cropRubric:'评分细则'};
// 图表对应的文件：已经有登记文件的直接用那一份，其余按内容决定格式。
const figureOwners={matrix:/\.h5ad$/,dnaContinuation:/\.fasta$/,reviewRun:/\.csv$/};
function figureFile(figure,files){
  const id=figure.node.dataset.outputId;
  if(figure.kind==='virtualCell')return null;
  return files.find(f=>id?f.id===id:f.r&&figureOwners[figure.kind]?.test(f.name));
}
// 任务还没跑完时没有文件，任务卡片留在对话里显示进度。
const stillRunning=card=>!card.querySelector('hemoglobin-views,.rw-output')&&/运行中|进行中|排队中|等待/.test(card.textContent);
// 表格和报告只显示文件本身的内容：表格就是行列，报告就是正文。卡片里夹带的代码单独成一份文件，表格旁的说明并进分析记录。
function fileOnly(figure,key,name,file,own,unique){
  const ext=artifactExt(name),node=figure.node;
  if(ext!=='csv'&&ext!=='md')return null;
  if(file)return {key,name,file};
  const notes=[...node.querySelectorAll('p')].filter(p=>!p.closest('table,pre')).map(p=>p.textContent.trim()).filter(Boolean);
  if(ext==='md')return {key,name,file:{id:key,name,d:{make:()=>nodeMarkdown(node)}}};
  node.querySelectorAll('pre').forEach((pre,i)=>own.push({id:key+':code'+i,name:unique(figure.label.replace(/结果$/,'')+'分析.py'),d:{make:()=>pre.textContent.trim()+'\n'}}));
  const record=own.find(f=>/^分析记录/.test(f.name)),write=record?.d.make;
  if(notes.length&&write)record.d={...record.d,make:()=>write().trimEnd()+'\n\n**'+figure.label+'**：'+notes.join('')+'\n'};
  // 示例数据的声明始终跟着表格走，不只写在分析记录里。
  const say=notes.filter(t=>!write||/示例|模拟/.test(t));
  return {key,name,file:{id:key,name,d:{make:()=>csvText(tableRows(node)),view:box=>{box.innerHTML=sheetBlocks(tableRows(node))+say.map(t=>'<p class="sheet-say">'+esc(t)+'</p>').join('');}}}};
}
function figureExt(node){
  if(node.querySelector('.sb-recipe'))return 'md';
  return node.querySelector('table')&&!node.querySelector('svg:not([aria-hidden]),canvas')?'csv':'png';
}
// 把一段对话里的图表、代码和写出的文件整理成一份文件清单，对话里只留一行入口；资料库用同一份清单，两处不会对不上。
function collectThreadCards(root,files){
  const cards=[],replies=convOf().filter(m=>m.role==='ai'),opened=SESSIONS.find(s=>s.id===S.sid)?.at||'',taken=new Set(files.map(f=>f.name));
  // 同一段对话里不出现两个同名文件，第二个起加序号。
  const unique=name=>{let next=name;for(let i=2;taken.has(next);i++)next=name.replace(/(\.[^.]+)?$/,ext=>'_'+i+ext);taken.add(next);return next;};
  root.querySelectorAll('.turn-ai').forEach((turn,ti)=>{
    let slot=turn.querySelector('.reply-files');
    if(!slot&&turn.querySelector('.turn-p pre')){slot=document.createElement('section');slot.className='reply-files';slot.setAttribute('aria-label','产出文件');slot.dataset.files='[]';[...turn.querySelectorAll('.turn-p')].at(-1).after(slot);}
    const own=slot?JSON.parse(slot.dataset.files).map(id=>files.find(f=>f.id===id)).filter(Boolean):[];
    // 执行过程里写出的文件：内容按记录下来的改动还原。
    const data=turn.querySelector('.step-data');
    if(data&&slot&&![...turn.querySelectorAll('[data-kind=reviewRun]')].some(stillRunning))for(const op of JSON.parse(data.content.textContent)){
      if(!op.diff)continue;
      const body=op.code.split('\n').filter(line=>/^[ +]/.test(line)&&!/^\+\+\+/.test(line)).map(line=>line.slice(1)).join('\n')+'\n';
      const file={id:'op:'+ti+':'+op.title,name:unique(/^reports\//.test(op.title)?'分析记录.md':op.title.split('/').pop()),path:op.title,d:{make:()=>body}};
      files.push(file);own.push(file);
    }
    const code=replyCodeFiles(turn,ti,taken);code.forEach(f=>taken.add(f.name));files.push(...code);own.unshift(...code);
    const charts=[];
    const candidates=turn.querySelectorAll('.turn-b > [data-kind], .turn-p :is(figure,canvas,svg[role=img],svg[role=group],img)');
    for(const card of candidates){
      if(!card.dataset.kind && card.parentElement.closest('figure,table,svg,[data-kind]'))continue;
      const kind=card.dataset.kind||'inlineFigure';
      const matched=kind==='inlineFigure'||card.matches('[data-kind^=dv],[data-kind=sbTrack],[data-kind=sbStats],[data-kind=sbConfusion]')||!!dockKindLabels[kind]||card.querySelector('figure,svg[role=img],svg[role=group],canvas,table,hemoglobin-views,.bv-bars,.cell-scatter');
      if(!matched||kind==='cot'||(kind==='virtualCell'&&!card.querySelector('.cell-result'))||(kind==='reviewRun'&&!card.querySelector('hemoglobin-views,.rw-output')))continue;
      let node=card;
      if(kind==='virtualCell')node=card.querySelector('.cell-result');
      if(kind==='reviewRun')node=card.querySelector('hemoglobin-views,.rw-output');
      const label=dockKindLabels[kind]||node.querySelector('.kard-h strong,h2,h3,caption,figcaption')?.textContent.trim()||node.getAttribute('aria-label')||node.getAttribute('alt')||node.querySelector('svg[aria-label]')?.getAttribute('aria-label')||(kind==='reviewRun'?'任务结果':'结果图表');
      const add=(element,title,type=kind)=>charts.push({kind:type,node:element,label:title});
      const hemoglobin=node.matches('hemoglobin-views')?node:node.querySelector('hemoglobin-views');
      if(hemoglobin){
        const structure=document.createElement('hemoglobin-views');
        structure.dataset.panel='structure';
        const sequence=document.createElement('hemoglobin-views');
        sequence.dataset.panel='sequence';
        node.replaceWith(sequence,structure);
        add(sequence,'序列特征');add(structure,'三维结构');
      }else if(kind==='miniDesign'){
        const parts=[...node.querySelectorAll('.mini-fig > section')];
        const panels=parts.map(section=>{
          const panel=document.createElement('div');panel.className='mini-fig';
          panel.append(section);add(panel,section.querySelector('h3').textContent,'miniPanel');return panel;
        });
        node.replaceWith(...panels);
      }else if(kind==='virtualCell'&&node.querySelector('.cell-file')){
        const matrix=document.createElement('div');matrix.className='cell-result';
        matrix.dataset.outputId=node.dataset.outputId;
        matrix.append(node.querySelector('.cell-file'));node.after(matrix);
        add(node,'表达分布对比');add(matrix,'预测表达矩阵','matrix');
      }else add(node,label);

    }
    charts.forEach((first,index)=>{
      const key='fig:'+ti+':'+index,node=first.node;
      const file=figureFile(first,own);
      const name=file?file.name:unique(first.label.replace(/[\s·/、]+/g,'_')+'.'+figureExt(node));
      if(file)own.splice(own.indexOf(file),1);
      node.remove();
      cards.push(fileOnly(first,key,name,file,own,unique)||{key,name,node,file});
    });
    turn.querySelectorAll('.turn-b>[data-kind]').forEach(box=>{if(!box.childNodes.length)box.remove();});
    if(!slot){cards.forEach(c=>c.turn??=ti);return;}
    for(const file of own)cards.push({key:'file:'+file.id,name:file.name,file});
    const mine=cards.filter(c=>c.turn===undefined);mine.forEach(c=>{c.turn=ti;c.at=replies[ti]?.at||opened;});
    // 只有任务结果这一个文件时，卡片上的「查看结果」就是入口，不再重复列一行。
    const sole=mine.length===1&&taskOfFile(mine[0]);
    if(mine.length&&!(sole&&turn.querySelector('[data-task-card="'+CSS.escape(sole)+'"] [data-rw=taskResult]')))slot.innerHTML=artifactEntry(mine);else slot.remove();
  });
  return {cards};
}
function syncThreadDock(){
  const d=threadDock;
  if(S.route!=='chat'){d.session=null;clearList();d.view=false;d.full=false;d.last=null;paintThreadDock();return;}
  const session=S.sid||'new';
  if(d.session!==session){Object.assign(d,{session,list:'',view:false,full:false,front:'view',last:null,active:'',picked:false,tab:'files',step:'',stepPicked:false,query:'',failed:false});}
  d.tasks=window.dockTasks?.()||[];
  d.files=window.threadWorkspaceFiles?window.threadWorkspaceFiles():convDocs().map(doc=>({id:doc.key,name:doc.name,d:doc}));
  const trigger=view.querySelector('.outbar-b');
  if(trigger){trigger.disabled=false;trigger.onclick=()=>openThreadWorkspace();trigger.title='打开分栏';}
  // 还在执行的这一轮，等回答写完再列出它的文件。
  const turns=[...view.querySelectorAll('.turn-ai')],list=convOf();
  d.cards=collectThreadCards(view,d.files).cards.filter(c=>!list[turns[c.turn]?.dataset.i]?._live);
  // 没有手动选过文件时，新一轮产出了文件就换到最新的一份。
  if(!d.picked&&!d.query)d.active='';
  if(trigger){const count=trigger.querySelector('.num'),name=trigger.querySelector('.outbar-t');if(count)count.textContent=d.cards.length;if(name)name.textContent='产出文件';}
  paintThreadDock();
}
const renderBeforeThreadDock=render;
render=function(){const sideOnly=S._sideOnly;const result=renderBeforeThreadDock.apply(this,arguments);if(!sideOnly)syncThreadDock();return result;};
window.threadOutputsReady=true;
