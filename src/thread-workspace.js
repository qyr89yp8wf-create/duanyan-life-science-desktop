/* Shared, non-modal output workspace for research conversations. */
const threadDock={
  session:null, figures:[], files:[], cards:[], fileTabs:[], seen:new Set(), closedFigures:new Set(),
  active:'files', sourceViews:new Set(), open:false, width:Number(LS.get('thread_dock_width',0))||0
};
function dockBounds(){
  const side=document.getElementById('side').getBoundingClientRect();
  const available=innerWidth-(side.height>innerHeight*.7?side.width:0);
  const max=Math.max(260,available-(innerWidth>870?Math.min(420,available*.52):310));
  return {min:Math.min(320,max),max,defaultWidth:Math.min(max,Math.max(368,available*.48))};
}
function sizeThreadDock(width){
  const {min,max,defaultWidth}=dockBounds(),w=Math.round(Math.max(min,Math.min(max,width||defaultWidth)));
  const dock=document.getElementById('threadDock');
  dock.style.setProperty('--dock-size',w+'px');
  const grip=dock.querySelector('[role=separator]');
  for(const [key,value] of Object.entries({min,max,now:w}))grip.setAttribute('aria-value'+key,Math.round(value));
  return w;
}
function createThreadDock(){
  const el=document.createElement('aside');
  el.id='threadDock';el.hidden=true;el.setAttribute('aria-label','对话产出');
  el.innerHTML='<div class="dock-grip" role="separator" aria-orientation="vertical" aria-label="调整产出面板宽度" tabindex="0"></div><header class="dock-bar"><div class="dock-tabs" role="tablist" aria-label="对话产出标签页"></div><button class="dock-close" type="button" title="收起分栏" aria-label="收起分栏"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/></svg></button></header><section class="dock-page" role="tabpanel" tabindex="0"></section>';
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
  el.querySelector('.dock-close').onclick=()=>{
    threadDock.open=false;paintThreadDock();
    document.querySelector('[data-thread-ui="files"],.outbar-b')?.focus({preventScroll:true});
  };
  el.querySelector('.dock-tabs').onwheel=e=>{
    if(!e.deltaX&&e.currentTarget.scrollWidth>e.currentTarget.clientWidth){
      e.preventDefault();e.currentTarget.scrollLeft+=e.deltaY;
    }
  };
  el.querySelector('.dock-tabs').onkeydown=e=>{
    const tabs=[...el.querySelectorAll('[role=tab]')],i=tabs.indexOf(e.target);
    if(i<0||!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
    e.preventDefault();const next=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowLeft'?-1:1)+tabs.length)%tabs.length;
    tabs[next].click();el.querySelector('[aria-selected=true]').focus();
  };
  window.addEventListener('resize',()=>{if(threadDock.open)sizeThreadDock(threadDock.width)});
  return el;
}
function openThreadWorkspace(fileId){
  const d=threadDock;
  const file=d.files.find(f=>f.id===fileId);
  if(file&&!d.fileTabs.includes(file.id))d.fileTabs.push(file.id);
  if(file)d.active='file:'+file.id;
  d.open=true;paintThreadDock();
}
function openDockFigure(key){
  threadDock.closedFigures.delete(key);threadDock.active=key;threadDock.open=true;paintThreadDock();
}
// 点文件卡片：打开预览；再点一次收起。
function toggleArtifact(key){
  const d=threadDock,card=d.cards.find(c=>c.key===key);
  if(!card)return;
  if(d.open&&d.active===key){d.open=false;paintThreadDock();return;}
  // 面板打开后对话变窄会重新折行，把刚点的卡片留在原来的高度。
  const button=view.querySelector('.reply-files [data-artifact="'+CSS.escape(key)+'"]'),top=button?.getBoundingClientRect().top;
  if(card.node)openDockFigure(key);else openThreadWorkspace(card.file.id);
  if(button)view.scrollTop+=button.getBoundingClientRect().top-top;
}
function dockDownloadButton(card){
  const button=document.createElement('button');
  button.type='button';button.className='btn';button.textContent='下载';
  button.dataset.tooltip='下载 '+card.name;
  button.onclick=()=>artifactDownload(card);
  return button;
}
const dockGlyphs={
  render:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m6 16 4-5 3 2 5-6"/>',
  source:'<path d="m8 7-5 5 5 5m8-10 5 5-5 5m-3-13-2 16"/>',
  copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h1"/>'
};
function dockIcon(action,label){
  const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',label);
  b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24">'+dockGlyphs[action]+'</svg>';
  return b;
}
function dockCopy(label,text,shown){
  const copy=dockIcon('copy',label);copy.className='dock-copy';copy.title=label;copy.insertAdjacentHTML('beforeend','<span>复制</span>');
  copy.onclick=async()=>{
    try{await navigator.clipboard.writeText(await text());toast('已复制')}
    catch{const selection=getSelection(),range=document.createRange();range.selectNodeContents(shown());selection.removeAllRanges();selection.addRange(range);toast('已选中，可按 Ctrl+C 或 ⌘C 复制')}
  };
  return copy;
}
function conversationCodeBlock(label,source,copyLabel){
  const block=document.createElement('section');block.className='dock-code';
  const head=document.createElement('header'),title=document.createElement('strong'),pre=document.createElement('pre'),code=document.createElement('code');
  title.textContent=label;code.textContent=source;
  head.append(title,dockCopy(copyLabel,()=>source,()=>code));pre.append(code);block.append(head,pre);return block;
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
function dockView(page,key,preview,blocks){
  const tools=document.createElement('div'),body=document.createElement('div');
  tools.className='dock-mode';tools.setAttribute('role','group');tools.setAttribute('aria-label','预览视图');
  const render=dockIcon('render','渲染视图'),source=dockIcon('source','源码视图');
  tools.append(render,source);page.append(body);
  const head=page.querySelector('.dock-file-head');
  if(head)head.lastElementChild.before(tools);else body.before(tools);
  function show(isSource){
    if(isSource)threadDock.sourceViews.add(key);else threadDock.sourceViews.delete(key);
    render.setAttribute('aria-pressed',String(!isSource));source.setAttribute('aria-pressed',String(isSource));
    body.replaceChildren(...(isSource?blocks().map(([label,language,source])=>conversationCodeBlock(label+' · '+language,source,'复制'+label+'源码')):[preview]));
  }
  render.onclick=()=>show(false);source.onclick=()=>show(true);show(threadDock.sourceViews.has(key));
}
function dockMarkup(node){
  return node.outerHTML.replace(/>(?=<(?:div|section|article|header|svg|path|rect|table|tr|th|td|\/table|\/tr|\/section|\/div)\b)/g,'>\n');
}
function dockFigureSources(items){
  const blocks=[],components=new Set();
  for(const item of items){
    blocks.push([item.label,item.node.matches('svg')?'SVG':'HTML',item.source]);
    for(const el of [item.node,...item.node.querySelectorAll('*')]){
      const name=el.localName;
      if(!name.includes('-')||components.has(name))continue;
      const renderer=customElements.get(name);
      if(renderer){
        components.add(name);
        blocks.push([name,'JavaScript','customElements.define('+JSON.stringify(name)+', '+renderer.toString()+');']);
      }
    }
  }
  return blocks;
}
function paintThreadDock(){
  const d=threadDock,el=document.getElementById('threadDock')||(d.open?createThreadDock():null);
  if(!el)return;
  const visible=d.open&&S.route==='chat';
  document.body.classList.toggle('thread-split',visible);
  el.hidden=!visible;
  const markExpanded=()=>view.querySelectorAll('[data-artifact]').forEach(b=>{
    const on=visible&&d.active===b.dataset.artifact;
    b.setAttribute('aria-expanded',String(on));b.parentElement.classList.toggle('is-open',on);
  });
  const page=el.querySelector('.dock-page');
  if(!visible){markExpanded();page.replaceChildren();return;}
  sizeThreadDock(d.width);
  const tabs=[...d.figures.filter(f=>!d.closedFigures.has(f.key)),...d.fileTabs.map(id=>d.files.find(f=>f.id===id)).filter(Boolean).map(f=>({key:'file:'+f.id,label:f.name,file:true}))];
  if(!tabs.length||d.listFiles||d.active==='files')tabs.unshift({key:'files',label:'产出文件',file:true});
  const active=tabs.find(t=>t.key===d.active)||tabs[0];
  d.active=active.key;markExpanded();
  const strip=el.querySelector('.dock-tabs');
  strip.replaceChildren(...tabs.map(t=>{
    const b=document.createElement('button');b.type='button';b.setAttribute('role','tab');
    b.setAttribute('aria-selected',String(t===active));b.tabIndex=t===active?0:-1;
    b.innerHTML=(t.file?'<svg viewBox="0 0 20 20"><path d="M2.5 6V4h5l2 2h8v10h-15z"/></svg>':'<svg viewBox="0 0 20 20"><path d="M3 3v13h14M6 12l3-4 3 2 4-6"/></svg>')+'<span>'+esc(t.label)+'</span>';
    b.title=t.label;b.onclick=()=>{d.active=t.key;paintThreadDock()};
    if(t.key==='files')return b;
    const group=document.createElement('div');group.className='dock-tab-group';
    const close=document.createElement('button');close.type='button';close.className='dock-tab-close';
    close.textContent='×';close.title='关闭「'+t.label+'」';close.setAttribute('aria-label',close.title);
    const dismiss=()=>{
      if(t.file)d.fileTabs=d.fileTabs.filter(id=>'file:'+id!==t.key);
      else d.closedFigures.add(t.key);
      d.sourceViews.delete(t.key);
      if(d.active===t.key){const i=tabs.indexOf(t);d.active=(tabs[i+1]||tabs[i-1])?.key||'files';}
      paintThreadDock();strip.querySelector('[aria-selected=true]').focus({preventScroll:true});
    };
    close.onclick=dismiss;
    b.onkeydown=e=>{if(e.key==='Delete'){e.preventDefault();dismiss();}};
    group.append(b,close);return group;
  }));
  const current=strip.querySelector('[aria-selected=true]');
  (current.closest('.dock-tab-group')||current).scrollIntoView({block:'nearest',inline:'nearest'});
  page.setAttribute('aria-label',active.label);
  const previousKey=page.dataset.content,scroll=page.scrollTop;
  page.dataset.content=d.session+'/'+active.key;
  // 同一份 PDF 已经打开时原样保留：对话刷新不该打断翻页、缩放和焦点。
  const reading=previousKey===page.dataset.content&&page.querySelector('.pdf-view');
  if(reading){const f=d.files.find(f=>'file:'+f.id===active.key);if(f?.d?.pages&&f.d.pages()===reading.pdfSource)return;}
  page.replaceChildren();
  const card=d.cards.find(c=>c.key===active.key);
  const fileHead=()=>{const header=document.createElement('header');header.className='dock-file-head';header.innerHTML='<h2>'+esc(card.name)+'</h2>';header.append(dockDownloadButton(card));page.append(header);};
  if(active.node){
    fileHead();
    dockView(page,active.key,active.node,()=>dockFigureSources(active.items));
  }else if(active.key==='files'){
    page.innerHTML='<h2>产出文件 <small>'+d.cards.length+'</small></h2>'+(d.cards.length?'':'<p class="dock-empty">当前对话暂无产出文件</p>');
    if(d.cards.length)page.insertAdjacentHTML('beforeend','<section class="reply-files">'+artifactCards(d.cards)+'</section>');
  }else{
    const f=d.files.find(f=>'file:'+f.id===active.key);
    fileHead();
    const box=document.createElement('article');page.append(box);
    // 序列在每条的标题旁复制，表格和文档用下载；代码和文本整份复制。
    if(f.d?.make&&/\.(py|js|ts|sh|json|sql|html|css|xml|yaml|r|txt)$/i.test(f.name))page.querySelector('.dock-file-head').lastElementChild.before(dockCopy('复制全部内容',async()=>{const data=await f.d.make();return data instanceof Blob?data.text():String(data)},()=>box));
    (async()=>{if(window.threadWorkspaceFileBody)await window.threadWorkspaceFileBody(f,box);
      else {const pre=document.createElement('pre');pre.textContent=await f.d.make?.()||f.d.note||'暂无内容预览';box.append(pre);}
      if(box.isConnected&&f.r?.virtualCell){
        box.remove();
        dockView(page,active.key,box,()=>[[f.name,'HTML',dockMarkup(box)]]);
      }})().catch(()=>{box.textContent='文件预览暂不可用。'});
  }
  page.scrollTop=previousKey===page.dataset.content?scroll:0;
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
const stillRunning=card=>!card.querySelector('hemoglobin-views,.rw-output')&&/运行中|等待/.test(card.textContent);
function figureExt(node){
  if(node.querySelector('.sb-recipe'))return 'md';
  return node.querySelector('table')&&!node.querySelector('svg:not([aria-hidden]),canvas')?'csv':'png';
}
// 把一段对话里的图表、代码和写出的文件整理成文件卡片；数据库用同一份清单，两处不会对不上。
function collectThreadCards(root,files){
  const figures=[],cards=[],taken=new Set(files.map(f=>f.name));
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
      const add=(element,title,type=kind)=>charts.push({kind:type,node:element,label:title,source:dockMarkup(element)});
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
      figures.push({key,label:name,node,items:[first]});
      cards.push({key,name,node,file});
    });
    turn.querySelectorAll('.turn-b>[data-kind]').forEach(box=>{if(!box.childNodes.length)box.remove();});
    if(!slot)return;
    for(const file of own)cards.push({key:'file:'+file.id,name:file.name,file});
    const mine=cards.filter(c=>c.turn===undefined);mine.forEach(c=>{c.turn=ti;});
    if(mine.length)slot.innerHTML=artifactCards(mine);else slot.remove();
  });
  return {figures,cards};
}
function syncThreadDock(){
  const d=threadDock;
  if(S.route!=='chat'){d.session=null;d.open=false;paintThreadDock();return;}
  const session=S.sid||'new';
  if(d.session!==session){d.session=session;d.open=false;d.listFiles=false;d.active='files';d.fileTabs=[];d.seen.clear();d.closedFigures.clear();d.sourceViews.clear();}
  d.files=window.threadWorkspaceFiles?window.threadWorkspaceFiles():convDocs().map(doc=>({id:doc.key,name:doc.name,d:doc}));
  const trigger=view.querySelector('.outbar-b');
  if(trigger){trigger.disabled=false;trigger.onclick=()=>openThreadWorkspace();trigger.title='打开产出文件面板';}
  const {figures,cards}=collectThreadCards(view,d.files);
  for(const {key} of figures)if(!d.seen.has(key))d.closedFigures.add(key);
  d.figures=figures;d.cards=cards;
  if(trigger){const count=trigger.querySelector('.num'),name=trigger.querySelector('.outbar-t');if(count)count.textContent=cards.length;if(name)name.textContent='产出文件';}
  d.seen=new Set(figures.map(f=>f.key));
  paintThreadDock();
}
const renderBeforeThreadDock=render;
render=function(){const sideOnly=S._sideOnly;const result=renderBeforeThreadDock.apply(this,arguments);if(!sideOnly)syncThreadDock();return result;};
window.threadOutputsReady=true;
