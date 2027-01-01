const datasetTabs={upload:'我上传的',output:'产出文件',chat:'对话产出',results:'任务结果',all:'全部文件'};
const datasetViews=Object.fromEntries(Object.keys(datasetTabs).map(key=>[key,{query:'',ids:new Set()}]));
function datasetSource(id){
  const session=SESSIONS.find(s=>s.id===id);
  return session?'<a href="#chat" data-rw="sourceConversation" data-id="'+esc(id)+'">'+esc(session.title)+'</a>':'';
}
function datasetRows(key){
  const rows=[];
  for(const {category,ref,detail,session,doc} of databaseReferenceRows()){
    const kind=category===datasetTabs.upload?'upload':category===datasetTabs.chat?'chat':'results';
    const group=kind==='upload'?'upload':'output';
    const filter=key==='all'?fileKind:key;
    if(filter!=='all'&&filter!==kind&&filter!==group)continue;
    const r=ref.run?getRun(ref.run):null;
    const title=SESSIONS.find(s=>s.id===session)?.title;
    const source=datasetSource(session)||(kind==='upload'?'本地上传':'对话已删除');
    const task=kind==='results'&&r?btn(r.name||'未命名任务','run',r.id,'link'):'-';
    const extra=kind!=='results'&&/\.(fa|faa|fna|fasta)$/i.test(ref.name)?btn('定位序列','openSequenceFile',kind+':'+ref.id,'link'):'';
    rows.push({id:ref.id,ref,doc,r,name:ref.name,source,session,kind,
      tools:btn('引用到对话','datasetRef',ref.id,'link')+btn('下载','datasetDownload',ref.id,'link')+extra,
      cells:[skin1l(esc(ref.name)),esc(datasetTabs[group]),esc(skinExt(ref.name)),skin1l(source),skin1l(task)],
      search:[ref.id,ref.name,detail,r?.name,title,category].join(' ').toLowerCase()});
  }
  return rows;
}
/* 我的文件共用搜索、列表与批量操作，来源单选。 */
const SKIN_DBKINDS=[['output','产出文件'],['upload','我上传的']];
let fileKind='all';
function skin1l(html){
  const raw=String(html==null?'':html);
  const plain=raw.replace(/<br\s*\/?>/gi,' · ').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
  if(!plain)return '—';
  return '<span class="ds-1l" title="'+esc(plain)+'">'+raw.replace(/<br\s*\/?>/gi,' · ')+'</span>';
}
function skinExt(name){
  const n=String(name||'');
  if(/\.(fastq|fq)\.gz$/i.test(n))return 'FASTQ.GZ';
  return n.includes('.')?n.split('.').pop().toUpperCase():'—';
}
const DATASET_FIRST=24;
let datasetRest=[];
function datasetAppend(n){
  const body=document.querySelector('[data-dataset-body] tbody');
  if(!body){datasetRest=[];return false;}
  body.insertAdjacentHTML('beforeend',datasetRest.splice(0,n).join(''));
  return !!datasetRest.length;
}
function datasetMore(){if(datasetRest.length&&datasetAppend(16))setTimeout(datasetMore,16);}
// 全选、返回原位置之前，把还没补上的一次补齐。
window.datasetFill=()=>{if(datasetRest.length)datasetAppend(Infinity);};
function datasetTable(){
    const view=datasetViews.all,rows=datasetRows('all');
    const q=view.query.trim().toLowerCase();
    const visible=rows.filter(r=>r.search.includes(q));
    // 换分类、改关键词都不清掉已选；只去掉已经不存在的文件。没显示出来的那几个写在操作条上。
    const existing=new Set(SKIN_DBKINDS.flatMap(([k])=>datasetRows(k).map(r=>r.id)));
    for(const id of view.ids)if(!existing.has(id))view.ids.delete(id);
    const hidden=[...view.ids].filter(id=>!visible.some(r=>r.id===id)).length;
    const available=visible.filter(r=>!r.unavailable);
    const picked=available.filter(r=>view.ids.has(r.id)).length;
    const box='<input type="checkbox" aria-label="全选当前列表" data-dataset-all '+
      (available.length&&picked===available.length?'checked':'')+(picked&&picked<available.length?' aria-checked="mixed"':'')+(available.length?'':' disabled')+'>';
    // 操作条放在表格后面、浮在窗口底部：出现和消失都不会把列表往下推。
    const bulk='<div class="rw-bulk'+(view.ids.size?'':' is-idle')+'" role="toolbar" aria-label="批量操作"><span aria-live="polite">'+pickedText(view.ids.size,hidden)+'</span>'+
      [['引用到对话','datasetRefs'],['下载','datasetZip']]
      .map(([l,a])=>'<button class="rw-btn" data-rw="'+a+'" '+(pickedOff(a,view.ids.size)?'disabled':'')+'>'+l+'</button>').join('')+
      '<button type="button" class="rw-btn bulk-close" data-rw="datasetClear" aria-label="取消选择" data-tooltip="取消选择"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>';
    const none=q?'<div class="is-empty-result">'+hint('未找到匹配的文件。')+btn('清空搜索','clearFileSearch','','link')+'</div>':'<div class="is-empty-result">'+hint(fileKind==='upload'?'暂无文件。添加后保存于此，可在对话中引用。':'暂无文件。对话和任务生成的文件将显示于此。')+(fileKind==='upload'?btn('添加文件','pickUpload','','primary'):'')+'</div>';
    const lines=visible.map(r=>tr(['<input type="checkbox" data-dataset-id="'+esc(r.id)+'" aria-label="选择 '+esc(r.ref.name)+'" '+
        (r.unavailable?'disabled':view.ids.has(r.id)?'checked':'')+'>',...r.cells,
        '<span class="favorite-actions">'+r.tools+
        btn('删除','removeMyFile',r.kind+':'+r.id,'link is-danger')+'</span>']));
    // 先出看得见的一屏，其余的在画完之后分批补上：文件再多，点开也是马上出来。
    datasetRest=lines.splice(DATASET_FIRST);
    if(datasetRest.length)requestAnimationFrame(()=>setTimeout(datasetMore,0));
    return (visible.length?table([box,'名称','类别','格式','来源对话','来源任务','操作'],lines):none)+bulk;
}
function selectFileKind(k){
  fileKind=k;
}
actions.pickUpload=()=>window.pickUpload?.();
actions.clearFileSearch=()=>{
  const input=document.querySelector('[data-dataset-search]');
  input.value='';
  input.dispatchEvent(new Event('input',{bubbles:true}));
  input.focus();
};
actions.dbKind=k=>{
  if(k===fileKind||!(k==='all'||SKIN_DBKINDS.some(([key])=>key===k)))return;
  selectFileKind(k);
  for(const b of document.querySelectorAll('[data-rw="dbKind"]'))b.setAttribute('aria-pressed',String(b.dataset.id===k));
  refreshDatasetRows();
};
function datasetWorkspace(){
  DBT.section='all';
  const view=datasetViews.all;
  const counts=Object.fromEntries(SKIN_DBKINDS.map(([k])=>[k,datasetRows(k).length]));
  counts.all=Object.values(counts).reduce((a,b)=>a+b,0);
  const chips='<div class="detail-switch" role="group" aria-label="按文件来源筛选">'+
    [['all','全部文件'],...SKIN_DBKINDS].map(([k,n])=>'<button type="button" aria-pressed="'+(fileKind===k)+'" data-rw="dbKind" data-id="'+k+'">'+esc(n)+
      '<span class="num">'+counts[k]+'</span></button>').join('')+'</div>';
  return '<div class="file-controls">'+chips+'<div class="file-search">'+
    '<input type="search" data-dataset-search aria-label="搜索我的文件" placeholder="搜索名称、编号或来源" value="'+esc(view.query)+'">'+
    '</div>'+btn('添加文件','pickUpload','','primary file-add')+'</div><div data-dataset-body data-ds-section="all">'+datasetTable('all')+'</div>';
}
function refreshDatasetRows(){document.querySelector('[data-dataset-body]').innerHTML=datasetTable(DBT.section);}
document.addEventListener('input',e=>{
  if(e.target.matches('[data-dataset-search]')){datasetViews[DBT.section].query=e.target.value;refreshDatasetRows();}
});
// 勾选只改选中状态，不重画表格：焦点留在原来的勾选框上，键盘可以接着选。
let datasetAnchor=null;
// 超过引用上限时仍可下载，只有「引用到对话」不可用。
function pickedRoom(){const ids=datasetViews.all.ids;return refRoom()+(runState.refs[sid()]||[]).filter(r=>ids.has(r.id)).length;}
function pickedText(total,hidden){const room=pickedRoom();return refPickText(total,room)+(hidden&&total<=room?'，'+hidden+' 项不在当前列表':'');}
const pickedOff=(action,total)=>!total||action==='datasetRefs'&&total>pickedRoom();
const datasetBoxes=()=>[...document.querySelectorAll('[data-dataset-id]:not(:disabled)')];
function paintDatasetSelection(){
  datasetFill();
  const ids=datasetViews[DBT.section].ids,boxes=datasetBoxes(),all=document.querySelector('[data-dataset-all]'),bulk=document.querySelector('[data-dataset-body] .rw-bulk');
  for(const box of boxes){box.checked=ids.has(box.dataset.datasetId);box.closest('tr').setAttribute('aria-selected',String(box.checked));}
  const picked=boxes.filter(box=>box.checked).length;
  if(all){all.checked=!!boxes.length&&picked===boxes.length;if(picked&&picked<boxes.length)all.setAttribute('aria-checked','mixed');else all.removeAttribute('aria-checked');}
  if(!bulk)return;
  bulk.classList.toggle('is-idle',!ids.size);
  if(ids.size)bulk.querySelector('span').textContent=pickedText(ids.size,ids.size-picked);
  for(const button of bulk.querySelectorAll('button'))button.disabled=pickedOff(button.dataset.rw,ids.size);
}
function pickDataset(box,checked,range){
  const ids=datasetViews[DBT.section].ids,boxes=datasetBoxes(),end=boxes.indexOf(box),start=range?boxes.findIndex(b=>b.dataset.datasetId===datasetAnchor):-1;
  for(const item of start<0?[box]:boxes.slice(Math.min(start,end),Math.max(start,end)+1))ids[checked?'add':'delete'](item.dataset.datasetId);
  datasetAnchor=box.dataset.datasetId;
  paintDatasetSelection();
}
actions.datasetClear=()=>{
  datasetViews[DBT.section].ids.clear();datasetAnchor=null;paintDatasetSelection();
  document.querySelector('[data-dataset-all]')?.focus({preventScroll:true});
};
document.addEventListener('change',e=>{
  if(!e.target.matches('[data-dataset-id],[data-dataset-all]'))return;
  if(e.target.hasAttribute('data-dataset-all')){
    datasetFill();
    const ids=datasetViews[DBT.section].ids;
    for(const box of datasetBoxes())ids[e.target.checked?'add':'delete'](box.dataset.datasetId);
    paintDatasetSelection();
  }else pickDataset(e.target,e.target.checked,false);
});
// 点一行的任意空白处也能勾选；按住 Shift 选中间的一段。链接、按钮和选中文字不受影响。
document.addEventListener('click',e=>{
  const row=e.target.closest?.('[data-dataset-body] tbody tr'),box=row?.querySelector('[data-dataset-id]:not(:disabled)');
  if(!box)return;
  if(e.target===box){if(e.shiftKey)pickDataset(box,box.checked,true);return;}
  if(e.target.closest('a,button,input,label,.row-action-more,.row-action-menu,.table-action-cell')||String(getSelection()))return;
  pickDataset(box,!box.checked,e.shiftKey);
});
document.addEventListener('mousedown',e=>{if(e.shiftKey&&e.target.closest?.('[data-dataset-body] tbody tr'))e.preventDefault();});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&S.route==='data'&&datasetViews[DBT.section].ids.size&&!document.querySelector('dialog[open],.menu:popover-open,#menu:not([hidden]) .menu-i'))actions.datasetClear();
});
function selectedDatasets(){return datasetRows(DBT.section).filter(r=>datasetViews[DBT.section].ids.has(r.id));}
function referenceDatasets(rows){
  if(!rows.length||rows.some(r=>r.unavailable)){toast('请先获取来源快照');return;}
  putRefs(rows.map(r=>r.ref));
  save();go('chat');document.querySelector('#ask')?.focus();
}
actions.datasetRef=id=>referenceDatasets(datasetRows(DBT.section).filter(r=>r.id===id));
actions.datasetRefs=()=>{const rows=selectedDatasets();datasetViews[DBT.section].ids.clear();referenceDatasets(rows);};
actions.datasetTask=()=>{
  const rows=selectedDatasets();
  if(!rows.length)return;
  const sequences=rows.every(r=>r.version?.body?.startsWith('>'));
  formDialog('创建任务',field('任务名称','<input name="name" required value="文件汇总">')+
    field('处理方式','<select name="method"><option value="inventory">汇总文件清单</option>'+(sequences?'<option value="sequence">序列分析</option>':'')+'</select>')+
    table(['输入','版本'],rows.map(r=>tr([esc(r.ref.name),esc(r.ref.version)]))),'创建任务',v=>{
    if(v.method==='sequence'){teachingBatchDialog(rows.every(r=>runState.collection[r.id]?.kind==='蛋白质')?'protein':'score',rows.map(r=>r.version.body).join('\n'));return;}
    const entries=rows.map(r=>({name:r.ref.name,version:r.ref.version,sourceId:r.id,status:'完成'}));
    const r=record({name:v.name.trim()||'文件汇总',source:'批量执行',batch:uid('BATCH'),scope:datasetTabs[DBT.section],state:'已完成',entries});
    r.artifact={file:'文件清单.csv',body:[['名称','版本','来源编号'],...entries.map(e=>[e.name,e.version,e.sourceId])].map(row=>row.map(csvCell).join(',')).join('\r\n')};
    homeThread(r,'已汇总在「我的文件」中选择的 '+entries.length+' 个文件。');
    save();showRun(r.id);
  });
};
async function datasetFile(row){
  if(row.kind==='upload')return {name:row.name,blob:await window.desktopUploads.get(row.id)};
  if(row.unavailable)throw Error('请先获取来源快照');
  if(row.doc){
    const body=await row.doc.make();
    return {name:row.name,blob:body instanceof Blob?body:new Blob([body],{type:row.doc.mime||'text/plain'})};
  }
  if(row.r?.virtualCell){
    const url=(location.pathname.includes('/mvp/')?'../':'')+'assets/cases/'+row.name;
    const res=await fetch(url);if(!res.ok)throw Error('文件读取失败');return {name:row.name,blob:await res.blob()};
  }
  return {name:row.name,blob:row.r?outputBlob(row.r):new Blob([row.ref.body??''])};
}
actions.datasetDownload=async id=>{
  try{const row=datasetRows(DBT.section).find(r=>r.id===id),f=await datasetFile(row);downloadDatasetBlob(f.blob,f.name);}catch(e){toast(e.message);}
};
// ZIP stored entries use UTF-8 names and preserve the original file bytes.
async function datasetZip(files){
  const entries=[],central=[],used=new Set();
  let offset=0,centralSize=0;
  for(const f of files){
    const data=new Uint8Array(await f.blob.arrayBuffer());
    const safe=f.name.replace(/[\\/]/g,'_');
    let name=safe,i=1;
    while(used.has(name))name=(++i)+'-'+safe;
    used.add(name);
    const filename=new TextEncoder().encode(name);
    let crc=-1;
    for(const byte of data){crc^=byte;for(let bit=0;bit<8;bit++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
    crc=(~crc)>>>0;
    const local=new Uint8Array(30+filename.length),l=new DataView(local.buffer);
    l.setUint32(0,0x04034b50,true);l.setUint16(4,20,true);l.setUint16(6,0x800,true);
    l.setUint32(14,crc,true);l.setUint32(18,data.length,true);l.setUint32(22,data.length,true);
    l.setUint16(26,filename.length,true);local.set(filename,30);
    const record=new Uint8Array(46+filename.length),c=new DataView(record.buffer);
    c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);
    record.set(local.subarray(4,30),6);c.setUint32(42,offset,true);record.set(filename,46);
    entries.push(local,data);central.push(record);centralSize+=record.length;offset+=local.length+data.length;
  }
  const end=new Uint8Array(22),view=new DataView(end.buffer);
  view.setUint32(0,0x06054b50,true);view.setUint16(8,files.length,true);view.setUint16(10,files.length,true);
  view.setUint32(12,centralSize,true);view.setUint32(16,offset,true);
  return new Blob([...entries,...central,end],{type:'application/zip'});
}
actions.datasetZip=async()=>{
  const rows=selectedDatasets(),name='我的文件';
  try{const files=await Promise.all(rows.map(datasetFile));downloadDatasetBlob(await datasetZip(files),name+'.zip');}
  catch(e){toast(e.message);}
};
