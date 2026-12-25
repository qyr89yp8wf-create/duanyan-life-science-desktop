/* Shared, non-modal output workspace for research conversations. */
const threadDock={
  session:null, files:[], cards:[], active:'', picked:false, open:false, width:Number(LS.get('thread_dock_width',0))||0,
  tab:'', step:'', stepPicked:false, query:'', failed:false, full:false
};
// 右侧是对话旁边真正的一栏，不盖在对话上面。窗口窄到放不下两栏时，它占满内容区，收起后回到对话。
const dockNarrow=()=>innerWidth<680;
function dockBounds(){
  // 860 以下侧栏是抽屉，不占宽度。
  const available=innerWidth-(innerWidth>860?document.getElementById('side').getBoundingClientRect().right:0);
  const max=Math.max(320,available-Math.min(420,available*.48));
  // 够宽时留给右侧多一些，列表和内容才并排；窄的时候对话不能被挤没。
  return {min:Math.min(360,max),max,defaultWidth:Math.min(max,Math.max(368,available*(available>=1120?.58:.5)))};
}
function sizeThreadDock(width){
  const {min,max,defaultWidth}=dockBounds(),w=Math.round(Math.max(min,Math.min(max,width||defaultWidth)));
  const dock=document.getElementById('threadDock');
  dock.style.setProperty('--dock-size',w+'px');
  const grip=dock.querySelector('[role=separator]');
  for(const [key,value] of Object.entries({min,max,now:w}))grip.setAttribute('aria-value'+key,Math.round(value));
  return w;
}
const dockGlyph=(path,size=18)=>'<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>';
const dockGlyphs={
  full:'<path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/>',
  unfull:'<path d="M20 10h-6V4M4 14h6v6M14 10l6.5-6.5M10 14l-6.5 6.5"/>',
  fold:'<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M14.5 4.5v15M7 9.5l2.5 2.5L7 14.5"/>',
  find:'<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',clear:'<path d="m7 7 10 10M17 7 7 17"/>',
  up:'<path d="m6 15 6-6 6 6"/>',down:'<path d="m6 9 6 6 6-6"/>'
};
function createThreadDock(){
  const el=document.createElement('aside');
  el.id='threadDock';el.hidden=true;el.setAttribute('aria-label','执行过程和产出文件');
  const pane=(name,label,list)=>'<div class="dock-body" data-pane="'+name+'" role="tabpanel" aria-label="'+label+'"><section class="dock-list" aria-label="'+label+'列表">'+list+'</section><section class="dock-page" aria-label="'+label+'内容" tabindex="0"></section></div>';
  el.innerHTML='<div class="dock-grip" role="separator" aria-orientation="vertical" aria-label="调整分栏宽度" tabindex="0"></div>'+
    '<header class="dock-bar"><div class="dock-tabs" role="tablist" aria-label="分栏内容"><button type="button" role="tab" data-tab="steps">执行过程<span class="num"></span></button><button type="button" role="tab" data-tab="files">产出文件<span class="num"></span></button></div>'+
    '<button type="button" class="dock-all" data-artifact-all aria-label="全部下载，打包为 ZIP">'+artifactDown+'<span>全部下载</span></button>'+
    '<button type="button" class="dock-ic dock-full"></button><button type="button" class="dock-ic dock-close" title="收起分栏" aria-label="收起分栏">'+dockGlyph(dockGlyphs.fold)+'</button></header>'+
    '<div class="dock-find"><label>'+dockGlyph(dockGlyphs.find,16)+'<input type="search" autocomplete="off" spellcheck="false" aria-label="搜索执行过程和产出文件"><button type="button" class="dock-ic dock-clear" aria-label="清空搜索" hidden>'+dockGlyph(dockGlyphs.clear,16)+'</button></label>'+
    '<button type="button" class="dock-failed" aria-pressed="false" hidden>只看失败<span class="num"></span></button>'+
    '<div class="dock-nav" role="group" aria-label="在当前内容里跳转" hidden><span aria-live="polite"></span><button type="button" class="dock-ic" data-hit="-1" aria-label="上一处" title="上一处（Shift+Enter）">'+dockGlyph(dockGlyphs.up,16)+'</button><button type="button" class="dock-ic" data-hit="1" aria-label="下一处" title="下一处（Enter）">'+dockGlyph(dockGlyphs.down,16)+'</button></div></div>'+
    pane('steps','执行过程','')+pane('files','产出文件','<div class="dock-cols" aria-hidden="true"><span>名称</span><span>类型</span><span>产出时间</span></div><ul></ul>');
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
    if(e.target.matches('[role=tab][data-tab]')&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();showDockTab(threadDock.tab==='steps'?'files':'steps');el.querySelector('[data-tab='+threadDock.tab+']').focus();return;}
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
    if(b.matches('.dock-close'))return closeDock();
    if(b.matches('.dock-full')){threadDock.full=!threadDock.full;return paintThreadDock();}
    if(b.dataset.tab||b.dataset.tabGo)return showDockTab(b.dataset.tab||b.dataset.tabGo);
    if(b.matches('.dock-clear')){searchDock('');return input.focus();}
    if(b.matches('[data-clear-find]')){searchDock('');return input.focus();}
    if(b.matches('.dock-failed')){threadDock.failed=!threadDock.failed;return paintThreadDock();}
    if(b.dataset.hit)return stepHit(Number(b.dataset.hit));
    if(b.matches('.step-row')){threadDock.step=b.dataset.step;threadDock.stepPicked=true;paintThreadDock();return revealStep(b.dataset.step);}
    if(b.matches('.dock-row')){if(threadDock.active!==b.dataset.row){threadDock.active=b.dataset.row;threadDock.picked=true;paintThreadDock();}return;}
    if(b.matches('.dock-get')){const one=threadDock.cards.find(c=>c.key===b.dataset.get);if(one)artifactDownload(one);return;}
    if(b.dataset.ioFile)return openThreadWorkspace(b.dataset.ioFile);
    if(b.matches('[data-io-all]')){b.closest('.is-fold').classList.remove('is-fold');}
  });
  window.addEventListener('resize',()=>{if(threadDock.open){if(dockNarrow()&&threadDock.full)threadDock.full=false;paintThreadDock();}});
  return el;
}
// 打开右侧分栏。给了文件就选中它；什么都没给就回到上次看的那一页，第一次打开时有文件看文件，没有就看过程。
function openThreadWorkspace(key){
  const d=threadDock;
  if(d.cards.some(c=>c.key===key)){
    d.active=key;d.picked=true;d.tab='files';
    if(d.query&&!foldText(d.cards.find(c=>c.key===key).name).includes(foldText(d.query)))d.query='';
  }
  d.tab||=d.cards.length||!stepGroups().length?'files':'steps';
  d.open=true;paintThreadDock();
}
function showDockTab(tab){threadDock.tab=tab;paintThreadDock();}
function closeDock(){
  const d=threadDock,from=d.tab==='steps'?'.cot-r[data-step="'+CSS.escape(d.step)+'"]':'.art-open[data-turn="'+d.cards.find(c=>c.key===d.active)?.turn+'"]';
  // 收起后对话变宽，正在看的那一行留在原来的高度。
  holdPlace(from,()=>{d.open=false;d.full=false;paintThreadDock();});
  const back=view.querySelector(from),shown=back&&back.checkVisibility({visibilityProperty:true});
  (shown?back:view.querySelector('[data-thread-ui=files]')||document.getElementById('ask'))?.focus({preventScroll:true});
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
    if(d.open&&d.tab==='files'&&d.cards.find(c=>c.key===d.active)?.turn===card.turn){d.open=false;d.full=false;paintThreadDock();}
    else openThreadWorkspace(key);
  });
}
function dockDownloadButton(card){
  const button=document.createElement('button');
  button.type='button';button.className='btn';button.textContent='下载';
  button.dataset.tooltip='下载 '+card.name;
  button.onclick=()=>artifactDownload(card);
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
const cardType=card=>card.node?.matches('seq-view,hemoglobin-views,:has(canvas,seq-view)')?'交互图':artifactTypes[artifactExt(card.name)]?.[0]||'文件';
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
  if(!el)return;
  const visible=d.open&&S.route==='chat',full=visible&&d.full&&!dockNarrow();
  d.tab||='files';
  document.body.classList.toggle('thread-split',visible);document.body.classList.toggle('thread-full',full);
  el.hidden=!visible;
  view.querySelector('[data-thread-ui=files]')?.setAttribute('aria-expanded',String(visible));
  if(visible){
    sizeThreadDock(d.width);
    el.querySelectorAll('[role=tab][data-tab]').forEach(b=>{const on=b.dataset.tab===d.tab;b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;});
    el.querySelectorAll('.dock-body').forEach(b=>{b.hidden=b.dataset.pane!==d.tab;});
    const big=el.querySelector('.dock-full'),label=full?'恢复分栏':'放大';
    if(big.title!==label){big.title=label;big.setAttribute('aria-label',label);big.innerHTML=dockGlyph(full?dockGlyphs.unfull:dockGlyphs.full);}
    const input=el.querySelector('.dock-find input');if(input.value!==d.query)input.value=d.query;
    input.placeholder=d.tab==='steps'?'搜索步骤、脚本或输出':'搜索文件名或内容';
    el.querySelector('.dock-clear').hidden=!d.query;
  }
  paintFiles(el,visible);paintSteps();
}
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
  const d=threadDock,all=d.cards.slice().sort((a,b)=>b.turn-a.turn),rows=matchFiles(all),q=foldText(d.query);
  if(!all.some(c=>c.key===d.active)){d.active=all[0]?.key||'';d.picked=false;}
  if(q&&rows.length&&!rows.some(c=>c.key===d.active))d.active=rows[0].key;
  const card=rows.find(c=>c.key===d.active),shown=visible&&d.tab==='files';
  view.querySelectorAll('.art-open[data-artifact]').forEach(b=>b.setAttribute('aria-expanded',String(shown&&Number(b.dataset.turn)===card?.turn)));
  const body=el.querySelector('[data-pane=files]'),page=body.querySelector('.dock-page');
  if(!visible){page.replaceChildren();delete page.dataset.content;return;}
  el.querySelector('[data-tab=files] .num').textContent=q?all.length?rows.length:'':all.length||'';
  el.querySelector('.dock-all').hidden=d.tab!=='files'||all.length<2;
  if(!shown)return;
  body.classList.toggle('is-empty',!rows.length);
  // 列表内容没变就只改选中的那一行，焦点和滚动位置都不动。
  const list=body.querySelector('.dock-list'),ul=list.querySelector('ul'),stamp=JSON.stringify([d.session,q,rows.map(c=>[c.key,c.name,c.at,q&&fileHits.lines.get(c.key)])]);
  if(ul.dataset.stamp!==stamp){
    const focused=ul.contains(document.activeElement)&&document.activeElement.dataset.row;
    if(!ul.dataset.stamp?.startsWith('['+JSON.stringify(d.session)+','))list.scrollTop=0;
    ul.dataset.stamp=stamp;
    ul.innerHTML=rows.map(c=>{const line=q&&fileHits.lines.get(c.key);return '<li><button type="button" class="dock-row" data-row="'+esc(c.key)+'" title="'+esc(c.name)+'">'+artifactIcon(c.name)+
      '<span class="dock-name">'+markText(c.name,d.query)+'</span>'+(line?'<span class="dock-hit">'+line+'</span>':'<span class="dock-type">'+cardType(c)+'</span><time title="'+esc(c.at||'')+'">'+esc(dockTime(c.at))+'</time>')+'</button><button type="button" class="dock-get" data-get="'+esc(c.key)+'" aria-label="下载 '+esc(c.name)+'" data-tooltip="下载">'+artifactDown+'</button></li>';}).join('');
    if(focused)[...ul.querySelectorAll('.dock-row')].find(b=>b.dataset.row===focused)?.focus({preventScroll:true});
  }
  pickRow(list,'.dock-row',b=>b.dataset.row===d.active,list.firstElementChild.offsetHeight);
  const previousKey=page.dataset.content,scroll=page.scrollTop;
  page.dataset.content=d.session+'/'+d.active+(card?'':'/none');
  if(!card){page.innerHTML='<div class="dock-empty">'+(q&&!fileHits.done?'<p>正在搜索文件内容</p>':q?'<p>产出文件里没有「'+esc(d.query.trim())+'」</p>'+otherHits('steps'):'<p>这段对话还没有产出文件</p>')+'</div>';paintHits();return;}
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
  header.append(dockDownloadButton(card));page.append(header);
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
// 把一段对话里的图表、代码和写出的文件整理成一份文件清单，对话里只留一行入口；数据库用同一份清单，两处不会对不上。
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
      const matched=kind==='inlineFigure'||card.matches('[data-kind^=dv],[data-kind=sbTrack],[data-kind=sbStats],[data-kind=sbStage],[data-kind=sbConfusion]')||!!dockKindLabels[kind]||card.querySelector('figure,svg[role=img],svg[role=group],canvas,table,hemoglobin-views,.bv-bars,.cell-scatter');
      if(!matched||kind==='cot'||(kind==='virtualCell'&&!card.querySelector('.cell-result'))||(kind==='reviewRun'&&stillRunning(card)))continue;
      let node=card;
      if(kind==='virtualCell')node=card.querySelector('.cell-result');
      if(kind==='reviewRun')node=card.querySelector('hemoglobin-views,.rw-output')||card;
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
      }else if(kind==='sbTrack'){
        const panels=[...node.querySelectorAll('.sb-track > div')].map((part,i)=>{
          const panel=document.createElement('section');panel.className='kard';
          panel.append(part);add(panel,['处理组轨迹','对照组轨迹','转向角分布'][i]);return panel;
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
    if(mine.length)slot.innerHTML=artifactEntry(mine);else slot.remove();
  });
  return {cards};
}
function syncThreadDock(){
  const d=threadDock;
  if(S.route!=='chat'){d.session=null;d.open=false;d.full=false;paintThreadDock();return;}
  const session=S.sid||'new';
  if(d.session!==session){Object.assign(d,{session,open:false,full:false,active:'',picked:false,tab:'',step:'',stepPicked:false,query:'',failed:false});}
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
