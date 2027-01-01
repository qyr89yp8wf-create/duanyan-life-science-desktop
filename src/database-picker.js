// Both My Files and the reference dialog read the same output index. Local inputs
// and bookmarked database records never become output files.
function conversationDocuments(){
  const docs=[];
  for(const project of DB.projects||[]){
    for(const doc of project.docs||[]){
      if(doc.sid&&typeof doc.make==='function')docs.push({...doc,key:project.id+':'+doc.key});
    }
  }
  for(const [key,d] of Object.entries(runState.collection||{})){
    if(d.source!=='对话产物'||d.run)continue;
    const version=d.versions?.at(-1);
    if(!version?.file)continue;
    const sid=d.session||conversationSources[key];
    if(!sid||!SESSIONS.some(s=>s.id===sid))continue;
    docs.push({key,sid,name:version.file,body:version.body,make:()=>version.body});
  }
  return docs;
}
function databaseReferenceRows(){
  const rows=[],hidden=runState.removedFiles||{};
  for(const r of runs()){
    if(!r.artifact&&!count(r,'完成'))continue;
    const id=outputId(r),chat=r.source==='对话分析'||(!!r.session&&!r.batch&&!r.plan&&!r.parent);
    if(hidden.results?.includes(id)||hidden.chat?.includes(id))continue;
    if(/^RUN-EXAMPLE-/.test(r.id)&&!SESSIONS.some(s=>s.id===r.session))continue; // 示例对话已经撤下的，文件也不留
    const session=r.session||(chat?SESSIONS.find(s=>CONV[s.id]?.some(m=>m.cards?.some(c=>c.run===r.id)))?.id:null);
    rows.push({category:chat?'对话产出':'任务结果',session,detail:r.name+' · '+stateName(r.state),
      ref:{id,name:outputName(r),version:'v1',body:r.artifact?.body,run:r.id}});
  }
  for(const doc of conversationDocuments()){
    const id='DOC:'+doc.sid+':'+doc.key;
    if(hidden.chat?.includes(id)||hidden.favorites?.includes(doc.key))continue;
    if(rows.some(x=>x.session===doc.sid&&x.ref.name===doc.name&&x.ref.run))continue;
    rows.push({category:'对话产出',session:doc.sid,doc,detail:SESSIONS.find(s=>s.id===doc.sid)?.title||'来源对话',
      ref:{id,name:doc.name,version:'v1',body:doc.body}});
  }
  for(const {id:sid} of SESSIONS)for(const file of window.conversationOutputs?.(sid)||[]){
    const id='DOC:'+sid+':'+file.key;
    if(hidden.chat?.includes(id)||rows.some(x=>x.ref.id===id||x.session===sid&&x.ref.name===file.name))continue;
    rows.push({category:'对话产出',session:sid,doc:file,detail:SESSIONS.find(s=>s.id===sid)?.title||'来源对话',
      ref:{id,name:file.name,version:'v1',body:file.body}});
  }
  for(const ref of runState.uploads||[]){
    if(hidden.upload?.includes(ref.id))continue;
    rows.push({category:'我上传的',session:ref.session,ref,detail:ref.version});
  }
  return rows;
}
// 添加文件菜单在外层脚本里，从 window 上取。
window.ceMaterialsMenu=ceMaterialsMenu;
function ceMaterialsMenu(){
  const rows=databaseReferenceRows().map(r=>r.category==='我上传的'?r:{...r,category:'产出文件'}),categories=['全部','产出文件','我上传的'];
  const existing=new Set(heldRefs().map(r=>r.id)),selected=new Map();
  let category='全部';
  const dialog=formDialog('从资料库引用','<input type="search" class="input" data-ref-search aria-label="按名称搜索" placeholder="按名称搜索我的文件" autocomplete="off"><div class="ref-categories" aria-label="数据分类"></div><div class="ref-results"></div>',refTarget?'引用到任务':'引用到对话',()=>{
    if(!selected.size)return;
    putRefs([...selected.values()]);
    if(refTarget)return refTarget.focus();
    save();go('chat');document.querySelector('#ask')?.focus();
  });
  dialog.classList.add('database-picker');
  const search=dialog.querySelector('[data-ref-search]'),nav=dialog.querySelector('.ref-categories'),list=dialog.querySelector('.ref-results'),submit=dialog.querySelector('.primary');
  const tally=document.createElement('span');tally.className='ref-count';tally.setAttribute('aria-live','polite');submit.parentElement.prepend(tally);
  // 已引用的文件在列表里也是勾选状态，所以一起算进来；选满后其余的不能再勾。
  function updateCount(){
    const total=existing.size+selected.size,full=total>=REF_LIMIT;
    submit.disabled=!selected.size;
    tally.textContent='已选 '+total+'/'+REF_LIMIT+(full?'，已达上限':'');
    for(const box of list.querySelectorAll('input'))if(!box.hasAttribute('data-fixed'))box.disabled=full&&!box.checked;
  }
  function paint(){
    const query=search.value.trim().toLowerCase(),matches=rows.filter(row=>row.ref.name.toLowerCase().includes(query));
    nav.innerHTML=categories.map((c,i)=>'<button type="button" data-category="'+i+'" aria-pressed="'+(c===category)+'">'+c+' <small>'+matches.filter(r=>c==='全部'||r.category===c).length+'</small></button>').join('');
    list.innerHTML=matches.filter(r=>category==='全部'||category===r.category).map(r=>{
      const added=existing.has(r.ref.id),disabled=added||r.unavailable;
      return '<label class="ref-result"><input type="checkbox" data-index="'+rows.indexOf(r)+'" '+(added||selected.has(r.ref.id)?'checked ':'')+(disabled?'disabled data-fixed':'')+'><span><b>'+esc(r.ref.name)+'</b><small>'+esc(r.detail)+'</small></span><em>'+esc(added?'已引用':r.unavailable?'待获取':r.category)+'</em></label>';
    }).join('')||'<p class="ref-empty">'+(query?'未找到匹配的名称，请更换关键词。':'该分类暂无记录。')+'</p>';
    list.scrollTop=0;updateCount();
  }
  nav.onclick=e=>{const b=e.target.closest('[data-category]');if(b){category=categories[+b.dataset.category];paint();nav.querySelector('[aria-pressed=true]').focus();}};
  list.onchange=e=>{const ref=rows[+e.target.dataset.index].ref;if(e.target.checked)selected.set(ref.id,ref);else selected.delete(ref.id);updateCount();};
  search.oninput=paint;
  search.onkeydown=e=>{if(e.key==='Enter')e.preventDefault();};
  paint();search.focus();
};
