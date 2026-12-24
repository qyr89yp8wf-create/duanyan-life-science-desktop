/* Shared, non-modal output workspace for research conversations. */
const threadDock={
  session:null, files:[], cards:[], active:'', picked:false, sourceViews:new Set(), open:false, width:Number(LS.get('thread_dock_width',0))||0
};
function dockBounds(){
  const side=document.getElementById('side').getBoundingClientRect();
  const available=innerWidth-(side.height>innerHeight*.7?side.width:0);
  const max=Math.max(260,available-(innerWidth>870?Math.min(420,available*.52):310));
    // 够宽时留给面板多一些，列表和预览才并排；窄的时候对话不能被挤没。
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
function createThreadDock(){
  const el=document.createElement('aside');
  el.id='threadDock';el.hidden=true;el.setAttribute('aria-label','对话产出');
  el.innerHTML='<div class="dock-grip" role="separator" aria-orientation="vertical" aria-label="调整产出面板宽度" tabindex="0"></div><header class="dock-bar"><strong>产出文件</strong><span class="dock-count"></span><button type="button" class="dock-all" data-artifact-all aria-label="全部下载，打包为 ZIP">'+artifactDown+'<span>全部下载</span></button><button class="dock-close" type="button" title="收起分栏" aria-label="收起分栏"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/></svg></button></header><div class="dock-body"><section class="dock-list" aria-label="文件列表"><div class="dock-cols" aria-hidden="true"><span>名称</span><span>类型</span><span>产出时间</span></div><ul></ul></section><section class="dock-page" aria-label="文件预览" tabindex="0"></section></div>';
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
  // 上下方向键在文件之间移动，预览跟着换。
  el.querySelector('.dock-list').onkeydown=e=>{
    const rows=[...el.querySelectorAll('.dock-row')],i=rows.indexOf(e.target);
    if(i<0||!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
    e.preventDefault();
    const next=rows[e.key==='Home'?0:e.key==='End'?rows.length-1:Math.max(0,Math.min(rows.length-1,i+(e.key==='ArrowUp'?-1:1)))];
    next.focus();next.click();
  };
  window.addEventListener('resize',()=>{if(threadDock.open)sizeThreadDock(threadDock.width)});
  return el;
}
// 打开右侧面板。给了文件就选中它；没给就停在上次看的那份，没看过就是最新的一份。
function openThreadWorkspace(key){
  const d=threadDock;
  if(d.cards.some(c=>c.key===key)){d.active=key;d.picked=true;}
  d.open=true;paintThreadDock();
}
// 点对话里的「产出 N 个文件」：打开面板并选中这一轮的文件；面板正停在这一轮时，再点一次收起。
function toggleArtifact(key){
  const d=threadDock,card=d.cards.find(c=>c.key===key);
  if(!card)return;
  const button=view.querySelector('.reply-files [data-artifact="'+CSS.escape(key)+'"]'),top=button?.getBoundingClientRect().top;
  if(d.open&&d.cards.find(c=>c.key===d.active)?.turn===card.turn){d.open=false;paintThreadDock();}
  else openThreadWorkspace(key);
  // 对话变宽或变窄会重新折行，把刚点的这一行留在原来的高度。排版落定后再补，位置才对得上。
  if(!button)return;
  const box=button.closest('.page-scroll')||view;
  const keep=()=>{const now=view.querySelector('.reply-files [data-artifact="'+CSS.escape(key)+'"]');if(now)box.scrollTop+=now.getBoundingClientRect().top-top;};
  keep();requestAnimationFrame(()=>requestAnimationFrame(keep));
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
const pad2=n=>String(n).padStart(2,'0');
// 今天的只写时刻，更早的带上日期。
function dockTime(at){
  const m=String(at||'').match(/^(\d{4})-(\d\d)-(\d\d)[ T](\d\d:\d\d)/);
  if(!m)return String(at||'—');
  const now=new Date(),today=now.getFullYear()+'-'+pad2(now.getMonth()+1)+'-'+pad2(now.getDate());
  return m[0].startsWith(today)?m[4]:(m[1]===String(now.getFullYear())?'':m[1]+'-')+m[2]+'-'+m[3]+' '+m[4];
}
const cardType=card=>card.node?.matches('seq-view,hemoglobin-views,:has(canvas,seq-view)')?'交互图':artifactTypes[artifactExt(card.name)]?.[0]||'文件';
function paintThreadDock(){
  const d=threadDock,el=document.getElementById('threadDock')||(d.open?createThreadDock():null);
  if(!el)return;
  const visible=d.open&&S.route==='chat';
  document.body.classList.toggle('thread-split',visible);
  el.hidden=!visible;
  const rows=d.cards.slice().sort((a,b)=>b.turn-a.turn);
  if(!rows.some(c=>c.key===d.active)){d.active=rows[0]?.key||'';d.picked=false;}
  const card=rows.find(c=>c.key===d.active);
  view.querySelectorAll('.art-open[data-artifact]').forEach(b=>b.setAttribute('aria-expanded',String(visible&&Number(b.dataset.turn)===card?.turn)));
  const page=el.querySelector('.dock-page');
  if(!visible){page.replaceChildren();return;}
  sizeThreadDock(d.width);
  el.querySelector('.dock-count').textContent=rows.length||'';
  el.querySelector('.dock-all').hidden=rows.length<2;
  el.querySelector('.dock-body').classList.toggle('is-empty',!rows.length);
  // 列表内容没变就只改选中的那一行，焦点和滚动位置都不动。
  const list=el.querySelector('.dock-list'),ul=list.querySelector('ul'),stamp=JSON.stringify([d.session,rows.map(c=>[c.key,c.name,c.at])]);
  if(ul.dataset.stamp!==stamp){
    const focused=ul.contains(document.activeElement)&&document.activeElement.dataset.row;
    if(!ul.dataset.stamp?.startsWith('['+JSON.stringify(d.session)+','))list.scrollTop=0;
    ul.dataset.stamp=stamp;
    ul.innerHTML=rows.map(c=>'<li><button type="button" class="dock-row" data-row="'+esc(c.key)+'" title="'+esc(c.name)+'">'+artifactIcon(c.name)+
      '<span class="dock-name">'+esc(c.name)+'</span><span class="dock-type">'+cardType(c)+'</span><time title="'+esc(c.at||'')+'">'+esc(dockTime(c.at))+'</time></button></li>').join('');
    ul.querySelectorAll('.dock-row').forEach(b=>b.onclick=()=>{if(d.active!==b.dataset.row){d.active=b.dataset.row;d.picked=true;paintThreadDock();}});
    if(focused)[...ul.querySelectorAll('.dock-row')].find(b=>b.dataset.row===focused)?.focus({preventScroll:true});
  }
  ul.querySelectorAll('.dock-row').forEach(b=>{
    const on=b.dataset.row===d.active;
    if(on===(b.getAttribute('aria-current')==='true'))return;
    if(on){b.setAttribute('aria-current','true');const box=list.getBoundingClientRect(),r=b.getBoundingClientRect(),head=list.firstElementChild.offsetHeight;
      if(r.top<box.top+head)list.scrollTop+=r.top-box.top-head;else if(r.bottom>box.bottom)list.scrollTop+=r.bottom-box.bottom;}
    else b.removeAttribute('aria-current');
  });
  const previousKey=page.dataset.content,scroll=page.scrollTop;
  page.dataset.content=d.session+'/'+d.active;
  if(!card){page.innerHTML='<p class="dock-empty">当前对话暂无产出文件</p>';return;}
  // 同一份 PDF 已经打开时原样保留：对话刷新不该打断翻页、缩放和焦点。
  const reading=previousKey===page.dataset.content&&page.querySelector('.pdf-view');
  if(reading&&card.file?.d?.pages&&card.file.d.pages()===reading.pdfSource)return;
  page.replaceChildren();
  const header=document.createElement('header');header.className='dock-file-head';header.innerHTML='<h2 title="'+esc(card.name)+'">'+esc(card.name)+'</h2>';header.append(dockDownloadButton(card));page.append(header);
  if(card.node){
    const figure={label:card.label,node:card.node,source:card.source};
    dockView(page,card.key,card.node,()=>dockFigureSources([figure]));
  }else{
    const f=card.file,box=document.createElement('article');page.append(box);
    // 序列在每条的标题旁复制，表格和文档用下载；代码和文本整份复制。
    if(f.d?.make&&/\.(py|js|ts|sh|json|sql|html|css|xml|yaml|r|txt)$/i.test(f.name))header.lastElementChild.before(dockCopy('复制全部内容',async()=>{const data=await f.d.make();return data instanceof Blob?data.text():String(data)},()=>box));
    (async()=>{if(window.threadWorkspaceFileBody)await window.threadWorkspaceFileBody(f,box);
      else {const pre=document.createElement('pre');pre.textContent=await f.d.make?.()||f.d.note||'暂无内容预览';box.append(pre);}
      if(box.isConnected&&f.r?.virtualCell){
        box.remove();
        dockView(page,card.key,box,()=>[[f.name,'HTML',dockMarkup(box)]]);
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
const stillRunning=card=>!card.querySelector('hemoglobin-views,.rw-output')&&/运行中|进行中|排队中|等待/.test(card.textContent);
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
      cards.push({key,name,node,file,label:first.label,source:first.source});
    });
    turn.querySelectorAll('.turn-b>[data-kind]').forEach(box=>{if(!box.childNodes.length)box.remove();});
    if(!slot)return;
    for(const file of own)cards.push({key:'file:'+file.id,name:file.name,file});
    const mine=cards.filter(c=>c.turn===undefined);mine.forEach(c=>{c.turn=ti;c.at=replies[ti]?.at||opened;});
    if(mine.length)slot.innerHTML=artifactEntry(mine);else slot.remove();
  });
  return {cards};
}
function syncThreadDock(){
  const d=threadDock;
  if(S.route!=='chat'){d.session=null;d.open=false;paintThreadDock();return;}
  const session=S.sid||'new';
  if(d.session!==session){d.session=session;d.open=false;d.active='';d.picked=false;d.sourceViews.clear();}
  d.files=window.threadWorkspaceFiles?window.threadWorkspaceFiles():convDocs().map(doc=>({id:doc.key,name:doc.name,d:doc}));
  const trigger=view.querySelector('.outbar-b');
  if(trigger){trigger.disabled=false;trigger.onclick=()=>openThreadWorkspace();trigger.title='打开产出文件面板';}
  d.cards=collectThreadCards(view,d.files).cards;
  // 没有手动选过文件时，新一轮产出了文件就换到最新的一份。
  if(!d.picked)d.active='';
  if(trigger){const count=trigger.querySelector('.num'),name=trigger.querySelector('.outbar-t');if(count)count.textContent=d.cards.length;if(name)name.textContent='产出文件';}
  paintThreadDock();
}
const renderBeforeThreadDock=render;
render=function(){const sideOnly=S._sideOnly;const result=renderBeforeThreadDock.apply(this,arguments);if(!sideOnly)syncThreadDock();return result;};
window.threadOutputsReady=true;
