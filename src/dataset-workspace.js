const datasetTabs={upload:'上传文件',output:'产出文件',chat:'对话产出',results:'任务结果',all:'全部文件'};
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
    const source=datasetSource(session)||'-';
    const task=kind==='results'&&r?btn(r.name||'未命名任务','run',r.id,'link'):'-';
    const extra=kind!=='results'&&/\.(fa|faa|fna|fasta)$/i.test(ref.name)?btn('定位序列','openSequenceFile',kind+':'+ref.id,'link'):'';
    rows.push({id:ref.id,ref,doc,r,name:ref.name,source,session,kind,
      tools:btn('引用到对话','datasetRef',ref.id,'link')+btn('下载','datasetDownload',ref.id,'link')+extra,
      cells:[esc(ref.name),esc(datasetTabs[group]),esc(skinExt(ref.name)),skin1l(source),skin1l(task)],
      search:[ref.id,ref.name,detail,r?.name,title,category].join(' ').toLowerCase()});
  }
  return rows;
}
/* 我的文件共用搜索、列表与批量操作，来源单选。 */
const SKIN_DBKINDS=[['output','产出文件'],['upload','上传文件']];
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
function datasetTable(){
    const view=datasetViews.all,rows=datasetRows('all');
    const q=view.query.trim().toLowerCase();
    const visible=rows.filter(r=>r.search.includes(q));
    for(const id of view.ids)if(!visible.some(r=>r.id===id))view.ids.delete(id);
    const available=visible.filter(r=>!r.unavailable);
    const box='<input type="checkbox" aria-label="全选当前搜索结果" data-dataset-all '+
      (available.length&&available.every(r=>view.ids.has(r.id))?'checked':'')+'>';
    const bulk='<div class="rw-bulk'+(view.ids.size?'':' is-idle')+'"><span>已选 '+view.ids.size+' 项</span>'+
      [['批量引用到对话','datasetRefs'],['批量下载','datasetZip']]
      .map(([l,a])=>'<button class="rw-btn" data-rw="'+a+'" '+(view.ids.size?'':'disabled')+'>'+l+'</button>').join('')+'</div>';
    const none=q?hint('未找到匹配的文件。')+btn('清空搜索','clearFileSearch','','link'):hint('暂无文件。');
    return bulk+(visible.length?table([box,'名称','类别','格式','来源对话','来源任务','操作'],
      visible.map(r=>tr(['<input type="checkbox" data-dataset-id="'+esc(r.id)+'" aria-label="选择 '+esc(r.ref.name)+'" '+
        (r.unavailable?'disabled':view.ids.has(r.id)?'checked':'')+'>',...r.cells,
        '<span class="favorite-actions">'+r.tools+
        btn('删除','removeMyFile',r.kind+':'+r.id,'link is-danger')+'</span>']))):none);
}
function selectFileKind(k){
  fileKind=k;
  datasetViews.all.ids.clear();
}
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
    '</div></div><div data-dataset-body data-ds-section="all">'+datasetTable('all')+'</div>';
}
function refreshDatasetRows(){document.querySelector('[data-dataset-body]').innerHTML=datasetTable(DBT.section);}
document.addEventListener('input',e=>{
  if(e.target.matches('[data-dataset-search]')){datasetViews[DBT.section].query=e.target.value;refreshDatasetRows();}
});
document.addEventListener('change',e=>{
  if(!e.target.matches('[data-dataset-id],[data-dataset-all]'))return;
  const view=datasetViews[DBT.section];
  const ids=e.target.hasAttribute('data-dataset-all')?datasetRows(DBT.section).filter(r=>!r.unavailable&&r.search.includes(view.query.trim().toLowerCase())).map(r=>r.id):[e.target.dataset.datasetId];
  for(const id of ids)if(e.target.checked)view.ids.add(id);else view.ids.delete(id);
  refreshDatasetRows();
});
function selectedDatasets(){return datasetRows(DBT.section).filter(r=>datasetViews[DBT.section].ids.has(r.id));}
function referenceDatasets(rows){
  if(!rows.length||rows.some(r=>r.unavailable)){toast('请先获取来源快照');return;}
  const refs=runState.refs[sid()]||=[];
  for(const {ref} of rows)if(!refs.some(x=>x.id===ref.id))refs.push(ref);
  save();go('chat');document.querySelector('#ask')?.focus();
}
actions.datasetRef=id=>referenceDatasets(datasetRows(DBT.section).filter(r=>r.id===id));
actions.datasetRefs=()=>referenceDatasets(selectedDatasets());
actions.datasetTask=()=>{
  const rows=selectedDatasets();
  if(!rows.length)return;
  const sequences=rows.every(r=>r.version?.body?.startsWith('>'));
  formDialog('批量创建任务',field('任务名称','<input name="name" required value="文件汇总">')+
    field('处理方式','<select name="method"><option value="inventory">汇总文件清单</option>'+(sequences?'<option value="sequence">批量序列分析</option>':'')+'</select>')+
    table(['输入','版本'],rows.map(r=>tr([esc(r.ref.name),esc(r.ref.version)]))),'创建任务',v=>{
    if(v.method==='sequence'){teachingBatchDialog(rows.every(r=>runState.collection[r.id]?.kind==='蛋白质')?'protein':'score',rows.map(r=>r.version.body).join('\n'));return;}
    const entries=rows.map(r=>({name:r.ref.name,version:r.ref.version,sourceId:r.id,status:'完成'}));
    const r=record({name:v.name.trim()||'文件汇总',source:'批量执行',batch:uid('BATCH'),scope:datasetTabs[DBT.section],state:'已完成',entries});
    r.artifact={file:'文件清单.csv',body:[['名称','版本','来源编号'],...entries.map(e=>[e.name,e.version,e.sourceId])].map(row=>row.map(csvCell).join(',')).join('\r\n')};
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
