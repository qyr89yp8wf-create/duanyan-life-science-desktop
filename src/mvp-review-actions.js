function csvCell(s){let v=String(s??'');if(/^[=+@\-\t\r]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"';}
function outputBlob(r){

  const data=[['文件 / 条目','输入版本','记录数（条）','检查结果'],...r.entries.filter(e=>e.status==='完成').map(e=>[e.name,e.version,e.records,'通过'])];
  let body='\uFEFF'+data.map(row=>row.map(csvCell).join(',')).join('\r\n'),type='text/csv;charset=utf-8';
  if(r.format==='report'){body='# '+r.name+'\n\n'+reportBody(r)+'\n\n来源运行 '+r.id+'\n'+r.entries.map(e=>e.name+' · '+e.version).join('\n');type='text/markdown;charset=utf-8';}
  if(r.format==='chart'){body=chartBody(r);type='image/svg+xml;charset=utf-8';}
  if(r.artifact){body=r.artifact.body+'\n';type='text/plain;charset=utf-8';}
  return new Blob([body],{type});
}
window.outputBlob=outputBlob;
function exportOutput(r){if(r.virtualCell){const a=document.createElement("a");a.href=(location.pathname.includes("/mvp/")?"../":"")+"assets/cases/"+outputName(r);a.download=outputName(r);a.click();return;}downloadDatasetBlob(outputBlob(r),outputName(r));}
function downloadDatasetBlob(blob,name){
  const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
const entryBad=e=>e.status==='失败'||e.status==='输入有误';
function exportEntryList(id,failedOnly){
  const r=getRun(id),entries=failedOnly?r.entries.filter(entryBad):r.entries;
  const rows=[['输入名称或编号','版本','状态','记录数','得分','原因'],...entries.map(e=>[e.name,e.version,e.status,e.records,e.score,e.reason])];
  const body=rows.map(row=>row.map(csvCell).join(',')).join('\r\n');
  exportOutput({entries:[],artifact:{file:id+(failedOnly?'-失败清单':'-执行明细')+'.csv',body:'\uFEFF'+body}});
}
function changeTab(t,statuses=[]){Object.assign(ui,{tab:t,statuses,query:'',source:'全部',scroll:0,unreadOnly:false,recordLimit:0});managing=false;selected.clear();showList();}
const actions={
  entryResult:key=>{
    const [id,index]=key.split('/'),r=batchNow(getRun(id)),e=r.entries[index];
    const body=e.name+' · '+e.version+' · '+e.status+(e.records!=null?' · '+e.records+' 条记录':'')+(e.score!=null?' · 得分 '+e.score:'');
    const single={...r,entries:[e]};
    if(r.teachingMethod)batchProduct(single);
    const content=r.largeFasta&&e.rubricScores
      ?[e.name+' · 基因序列分析模拟评分',...fastaRubric.map((d,i)=>d.label+'（'+d.weight+'%） '+e.rubricScores[i]),'加权总分 '+e.score].join('\n')
      :single.teachingMethod?single.artifact.body.replace(/^## .*\n/,''):body;
    formDialog(e.name,'<pre style="white-space:pre-wrap">'+esc(content)+'</pre>','下载此项结果',()=>exportOutput({entries:[],artifact:{file:id+'-'+(Number(index)+1)+'.txt',body:content}}));
  },
  entryRetry:key=>{
    const [id,index]=key.split('/'),r=getRun(id),e=r.entries[index];
    if(e.status!=='失败')return;
    const retry=retryRun(r,[e]);
    if(retry)showRun(retry.id);
  },
  // 下载集中在一个菜单里：结果文件、整张明细表、没成功的条目。
  batchDownload:id=>{
    const r=batchNow(getRun(id)),bad=r.entries.filter(entryBad).length,done=count(r,'完成'),head=document.querySelector('[data-rw=batchDownload]');
    const row=(k,n)=>'<button type="button" class="menu-i" data-pick="'+k+'"><span class="nm">'+n+'</span></button>';
    menu(head,(done&&(r.artifact||!r.teachingMethod&&!r.largeFasta)?row('download','已完成的结果'):'')+row('entryCsv','执行明细 CSV')+(bad?row('failedCsv','失败清单 CSV'):''),k=>actions[k](id));
  },
  entryCsv:id=>exportEntryList(id,false),failedCsv:id=>exportEntryList(id,true),
  teachingStart:id=>{
    const c=convOf().flatMap(m=>m.cards||[]).find(c=>c.t==='teachingConfirm'&&c.id===id);
    if(!c||runs().some(r=>r.confirmation===id))return;
    const a=teachingCases[c.key],r=record({name:a.name,scope:a.scope,source:'对话分析',session:sid(),state:'已完成',entries:[{name:a.id,version:'v1',status:'完成',records:1}]});
    r.confirmation=id;r.artifact={...a,sourceRun:c.parent};
    for(const m of convOf())if(m.cards?.some(x=>x.id===id))m.text='输入已确认。';
    push({role:'ai',text:'本次教学示例已完成。',cards:[{t:'reviewRun',run:r.id,id:uid('card')}]});save();render();
  },
  teachingTail:id=>{const r=getRun(id);exportOutput({...r,artifact:{file:'CEN-201-tail.fasta',body:'>CEN-201-tail\nTACGGTAC'}});},
  teachingInterpret:id=>{acceptMessage('解读此候选：LNK-01 · v1');teachingConfirm('interpretation',id);},
  readNotices:()=>{noticeRuns().forEach(markNoticeRead);save();render();},
  tab:t=>changeTab(t),list:showList,run:showRun,batch:id=>{const records=related('batch',id),r=records.find(x=>!x.parent)||records[0];if(r)showRun(r.id);},
  back:()=>{const route=ui.origin;if(route==='data')DBT.tab='mine';if(route&&route!=='tasklist'&&V[route])go(route);else showList();},
  createBatch:()=>batchWizard(),
  newThread:()=>{newChat();go('chat');document.getElementById('ask')?.focus();},
  // 处理异常：打开详情，直接看没成功的条目和原因
  taskFix:id=>{actions.batch(id);const r=batchNow(getRun(ui.run)),bad=['失败','输入有误'].find(s=>r&&count(r,s));if(bad){ui.items=bad;remember();render();}},
  taskResult:id=>{actions.batch(id);requestAnimationFrame(()=>document.getElementById('task-output')?.scrollIntoView({block:'start'}));},
  retry:id=>{const child=retryRun(batchNow(getRun(id)));if(child){showRun(child.id);toast('已重试 '+child.entries.length+' 条，全部完成');}else toast('没有需要重试的失败条目');},
  stop:id=>formDialog('停止剩余工作',hint('仅停止尚未完成的条目。已完成的结果与失败记录将保留。'),'确认停止',()=>{const r=getRun(id);r.entries.filter(e=>e.status==='等待').forEach(e=>e.status='已停止');r.state='已停止';save();render();}),
  supply:id=>{const r=getRun(id);if(r.need){while(r.entries.length<2)r.entries.push({name:'matrix_'+(r.entries.length+1)+'.csv',version:'示例 v1',status:'等待',records:null});delete r.need;}else if(!r.entries.length)r.entries=weekInputs().slice(0,3);r.entries.forEach(e=>{if(e.status!=='完成')e.status='等待';});r.scope='示例文件清单 v1';r.state='排队中';save();render();},
  start:id=>{getRun(id).state='运行中';save();render();},finish:id=>{const r=getRun(id);r.entries.filter(e=>e.status==='等待').forEach(e=>e.status='完成');r.state=count(r,'失败')?'部分成功':'已完成';save();render();},
  moreItems:()=>{ui.limit=(ui.limit||30)+50;render();},ref:id=>referenceOutput(getRun(id)),download:id=>exportOutput(batchNow(getRun(id))),output:id=>openOutput(getRun(id)),thread:selectThread,
  refDataset:id=>{const d=dsFind(id)?.d;if(d)addRef({id,name:d.name||d.n||id,version:d.fp||d.at||'v1',catalog:d.st!=='pub'});},
  removeRef:id=>{runState.refs[sid()]=(runState.refs[sid()]||[]).filter(x=>x.id!==id);save();render();},
  example:text=>{setDraft(text);const a=document.getElementById('ask');a.value=text;a.focus();},
  chooseTool:chooseSceneTool,
  drawer:()=>toggleDrawer(!document.body.classList.contains('rw-drawer-open'))
};
// 「…」菜单：贴着按钮右下角打开，下面放不下就放到上面；滚动、点别处、按 Esc 都会收起。
actions.taskMore=(id,button)=>{
  const menu=button.nextElementSibling;
  if(button._open||menu.matches(':popover-open')){button._open=false;if(menu.matches(':popover-open'))menu.hidePopover();return;}
  menu.showPopover();button.setAttribute('aria-expanded','true');
  const b=button.getBoundingClientRect(),w=menu.offsetWidth,h=menu.offsetHeight;
  menu.style.setProperty('--menu-x',Math.max(8,Math.min(innerWidth-w-8,b.right-w))+'px');
  menu.style.setProperty('--menu-y',(b.bottom+4+h<=innerHeight-8?b.bottom+4:Math.max(8,b.top-h-4))+'px');
};
// 点按钮收起菜单时，浏览器会先收一次；记下按下那一刻是不是开着，避免又弹出来。
document.addEventListener('pointerdown',e=>{const b=e.target.closest?.('.task-more-btn');if(b)b._open=b.nextElementSibling.matches(':popover-open');},true);
document.addEventListener('toggle',e=>{if(e.target.matches?.('.task-menu')&&e.newState==='closed')e.target.previousElementSibling.setAttribute('aria-expanded','false');},true);
document.addEventListener('scroll',e=>{const menu=document.querySelector('.task-menu:popover-open');if(menu&&!menu.contains(e.target))menu.hidePopover();},true);
function toggleDrawer(open){
  document.body.classList.toggle('rw-drawer-open',open);document.querySelector('#rw-menu')?.setAttribute('aria-expanded',String(open));
  if(open)document.querySelector('#side .brand button:not(.brand-home),#side button')?.focus();else document.querySelector('#rw-menu')?.focus();
}
document.addEventListener('click',e=>{
  const action=e.target.closest('[data-rw]'),row=e.target.closest('[data-rw-row]');
  if(action){e.preventDefault();e.stopPropagation();action.closest('.task-menu')?.hidePopover();if(action.closest('.rw-dialog')&&['ref','run'].includes(action.dataset.rw))action.closest('dialog').close();actions[action.dataset.rw]?.(action.dataset.id,action);return;}
  if(row&&!e.target.closest('button,a,input')){showRun(row.dataset.rwRow);return;}
  // 窄屏上，侧栏里任何会换页的入口点完都收起抽屉，焦点交回正文，不用再点一次空白
  if(document.body.classList.contains('rw-drawer-open')&&e.target.closest('#side [data-history-open],#side [data-navid],#side #bell,#side [data-go],#side a[href^="#"],#side .acct-b,#side [data-act],#side [data-service],#side [data-project-id]')){
    toggleDrawer(false);
    requestAnimationFrame(()=>{const v=document.getElementById('view');if(v){v.tabIndex=-1;v.focus({preventScroll:true});}});
  }
},true);
document.addEventListener('input',e=>{
  if(e.target.id==='ask'&&S.route==='chat')setDraft(e.target.value);
  if(e.target.matches('[data-rw-query]')){ui.query=e.target.value;selected.clear();remember();document.getElementById('rw-task-body').innerHTML=taskContent();updateBulk();}
});
function updateBulk(){const b=document.querySelector('.rw-bulk');if(b){b.querySelector('span').textContent='已选 '+selected.size+' 个';b.querySelectorAll('button').forEach(x=>x.disabled=!selected.size);}}
document.addEventListener('change',e=>{
  if(e.target.matches('[data-rw-select]')){const id=e.target.dataset.rwSelect;e.target.checked?selected.add(id):selected.delete(id);updateBulk();}
  if(e.target.matches('[data-rw-filter]')){const v=e.target.value;ui[e.target.dataset.rwFilter]=v.startsWith('全部')?'全部':v;selected.clear();remember();render();}
});
document.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&(e.isComposing||e.keyCode===229)){e.stopImmediatePropagation();return;}
  if(e.key==='Escape'){
    const settings=document.querySelector('.rw-settings[open]');if(settings){settings.open=false;settings.querySelector('summary').focus();return;}
    if(document.body.classList.contains('rw-drawer-open')&&!document.querySelector('dialog[open],#menu'))toggleDrawer(false);
    if(_menuAnchor){const a=_menuAnchor;queueMicrotask(()=>a.isConnected&&a.focus());}
  }
},true);
const mobileHeader=document.createElement('div');mobileHeader.className='rw-mobile';mobileHeader.innerHTML='<button id="rw-menu" data-rw="drawer" aria-expanded="false" aria-controls="side">☰　导航</button><button type="button" class="rw-home-link" data-rw="home" aria-label="端砚生命科学，回到首页">端砚 · 生命科学</button>';
document.getElementById('app').prepend(mobileHeader);
const shade=document.createElement('button');shade.className='rw-shade';shade.dataset.rw='drawer';shade.setAttribute('aria-label','收起导航');document.getElementById('app').append(shade);
// The rail and the mobile drawer share navigation, but only desktop uses a saved width.
function installSidebarResize(){
  const app=document.getElementById('app'),side=document.getElementById('side');
  const handle=document.createElement('div');
  handle.className='rw-sidebar-resize';
  handle.tabIndex=0;
  handle.setAttribute('role','separator');
  handle.setAttribute('aria-orientation','vertical');
  handle.setAttribute('aria-controls','side');
  handle.setAttribute('aria-label','侧栏宽度');
  handle.title='拖动调整侧栏宽度，双击恢复默认宽度';
  side.after(handle);
  const desktop=matchMedia('(min-width:861px)'),minWidth=216,defaultWidth=252;
  // Keep enough space for both the composer and the output pane.
  const maxWidth=()=>Math.max(minWidth,Math.min(480,app.clientWidth-(document.body.classList.contains('thread-split')&&innerWidth>860?680:480)));
  const clamp=n=>Math.min(maxWidth(),Math.max(minWidth,Math.round(n)));
  let preferred=LS.get('sidebar_width',defaultWidth);
  if(!Number.isFinite(preferred))preferred=defaultWidth;
  let drag=null;
  function apply(n){
    const width=clamp(n);
    app.style.setProperty('--rw-side-width',width+'px');
    handle.setAttribute('aria-valuemin',minWidth);
    handle.setAttribute('aria-valuemax',maxWidth());
    handle.setAttribute('aria-valuenow',width);
    handle.setAttribute('aria-valuetext',width+' 像素');
    return width;
  }
  function commit(n){preferred=apply(n);LS.set('sidebar_width',preferred);}
  function endDrag(accept){
    if(!drag)return;
    const {id,width}=drag;drag=null;
    handle.removeAttribute('data-dragging');
    if(handle.hasPointerCapture(id))handle.releasePointerCapture(id);
    if(accept)commit(width);else apply(preferred);
  }
  handle.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary||drag)return;
    e.preventDefault();
    const width=side.getBoundingClientRect().width;
    drag={id:e.pointerId,x:e.clientX,start:width,width};
    handle.setPointerCapture(e.pointerId);
    handle.setAttribute('data-dragging','');
  };
  handle.onpointermove=e=>{
    if(drag?.id===e.pointerId)drag.width=apply(drag.start+e.clientX-drag.x);
  };
  handle.onpointerup=e=>{if(drag?.id===e.pointerId)endDrag(true);};
  handle.onpointercancel=handle.onlostpointercapture=()=>endDrag(false);
  handle.ondblclick=()=>commit(defaultWidth);
  handle.onkeydown=e=>{
    const width=side.getBoundingClientRect().width;
    const sizes={ArrowLeft:width-8,ArrowRight:width+8,Home:minWidth,End:maxWidth()};
    if(Object.hasOwn(sizes,e.key)){e.preventDefault();commit(sizes[e.key]);}
    else if(e.key==='Escape')endDrag(false);
  };
  function syncMode(){
    endDrag(false);
    S.collapsed=desktop.matches?Number(!!LS.get('collapsed',0)):0;
    document.body.classList.remove('rw-drawer-open');
    document.getElementById('rw-menu')?.setAttribute('aria-expanded','false');
    apply(preferred);
  }
  let split=document.body.classList.contains('thread-split');
  new MutationObserver(()=>{
    const next=document.body.classList.contains('thread-split');
    if(split===next)return;
    split=next;endDrag(false);apply(preferred);
  }).observe(document.body,{attributes:true,attributeFilter:['class']});
  syncMode();
  desktop.addEventListener('change',()=>{syncMode();render();});
  new ResizeObserver(()=>{if(!drag)apply(preferred);}).observe(app);
}
installSidebarResize();
seedReview();

document.addEventListener('change',e=>{
  if(e.target.matches('[data-watch-unread]')){ui.unreadOnly=e.target.checked;remember();render();return;}
  const box=e.target.closest('[data-task-state]');if(!box)return;
  // 状态是单选：选了哪个就只看哪个，「全部状态」是不筛。
  const filter=box.closest('details');
  ui.statuses=box.dataset.taskState?[box.dataset.taskState]:[];
  filter.querySelector('summary').textContent=statusLabel(ui.statuses);
  remember();document.getElementById('rw-task-body').innerHTML=taskContent();
});
// 用鼠标点了一项就收起（点的是已选中那项也收）；键盘用方向键换选项时不收，按回车或空格才收。
const closeStateFilter=d=>{d.open=false;d.querySelector('summary').focus();};
document.addEventListener('click',e=>{const d=document.querySelector('.task-state-filter[open]');if(!d)return;if(!d.contains(e.target))d.open=false;else if(e.target.closest('label')&&e.target.tagName!=='INPUT')setTimeout(()=>closeStateFilter(d));});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches?.('.task-state-filter[open] input')){e.preventDefault();closeStateFilter(e.target.closest('details'));}});
document.addEventListener('keydown',e=>{const d=e.key==='Escape'&&document.querySelector('.task-state-filter[open]');if(d){d.open=false;d.querySelector('summary').focus();}});
