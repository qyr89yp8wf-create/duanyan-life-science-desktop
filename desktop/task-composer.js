// 定时任务的输入框。能力与对话输入框一致：输入 / 调用技能和专家，输入 @ 引用文件，
// 添加文件、选择工具、选择项目、选择模型。候选列表、文件引用和工具清单都用对话输入框的那一份，
// 区别只在选中的内容写进这份任务草稿，不影响当前对话。
{
const taskTool=key=>{
 const skill=get(key);if(skill)return enabled(skill)?{key,name:skill.name,icon:skill.icon}:null;
 const tool=resolveSceneTool(key);return tool&&pluginEnabled(tool.key)?{key:tool.key,name:toolDisplayName(tool),icon:tool.key}:null;
};
const taskToolName=key=>taskTool(key)?.name||get(key)?.name||(resolveSceneTool(key)?toolDisplayName(key):'')||'所选工具';
window.taskToolName=taskToolName;
// 执行前和保存前都要核对：工具已停用、文件已删除时，这次任务不能照原样执行。
window.taskTrouble=p=>{
 if(p?.tool&&!taskTool(p.tool))return '所选工具「'+taskToolName(p.tool)+'」已停用或移除，请重新选择';
 const gone=(p?.refs||[]).find(r=>refGone(r.id));
 return gone?'引用的文件「'+gone.name+'」已删除，请移除后重新引用':'';
};
window.taskGroupName=session=>projectForChat(session)?.name||'';
const down='<svg class="tc-down" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
const cross='<svg aria-hidden="true" viewBox="0 0 16 16"><path d="m4 4 8 8m0-8-8 8"/></svg>';

window.taskComposerHTML=(label,placeholder,value,models)=>'<div class="wc-compose task-composer"><div class="rw-refs"></div>'+
 '<textarea name="content" aria-label="'+esc(label)+'" placeholder="'+esc(placeholder)+'" required>'+esc(value)+'</textarea>'+
 '<div class="tc-bar"><button type="button" class="tc-icon" data-tc="file" aria-label="添加文件" title="添加文件" aria-haspopup="menu">'+clipIcon+'</button>'+
 '<span class="tc-tools"></span><span class="tc-project"></span><span class="grow"></span>'+
 '<label class="tc-model"><span class="sr">模型</span><select name="model" data-ic="model">'+models+'</select></label></div></div>';

window.mountTaskComposer=(dialog,{tool='',refs=[],session='',onchange=()=>{}}={})=>{
 const root=dialog.querySelector('.task-composer'),ask=root.querySelector('textarea'),chips=root.querySelector('.rw-refs');
 const tools=root.querySelector('.tc-tools'),projects=root.querySelector('.tc-project'),scratch=uid('task-draft');
 const state={tool,refs:refs.map(r=>({...r})),group:session?projectForChat(session):undefined};
 const panel=document.createElement('div');panel.className='atbox mention-list tc-mention';panel.popover='manual';panel.style.right=panel.style.bottom='auto';
 panel.setAttribute('role','listbox');root.append(panel);
 let list=[],at=0,token=null;

 function paintRefs(){
  chips.innerHTML=state.refs.map(r=>'<span class="rw-ref'+(refGone(r.id)?' is-gone':'')+'" title="'+esc(r.name)+'"><span>'+esc(r.name)+(refGone(r.id)?'（已删除）':r.version?' · '+esc(r.version):'')+'</span>'+
   '<button type="button" class="rw-btn quiet" data-tc="unref" data-id="'+esc(r.id)+'" aria-label="移除 '+esc(r.name)+'" title="移除">×</button></span>').join('');
  chips.hidden=!state.refs.length;
 }
 function paintTools(){
  const row=(key,icon,name)=>'<button type="button" data-tc="tool" data-id="'+esc(key)+'" aria-pressed="'+(state.tool===key)+'">'+toolIcon(icon)+'<span>'+esc(name)+'</span></button>';
  const group=(name,rows)=>rows.length?'<div class="picker-group">'+name+'</div><div class="plugin-options">'+rows.join('')+'</div>':'';
  const on=everyTool.filter(t=>pluginEnabled(t.key)),pick=chart=>on.filter(t=>isChart(t.key)===chart).map(t=>row(t.key,t.key,toolDisplayName(t)));
  const name=state.tool?taskToolName(state.tool):'';
  tools.innerHTML='<span class="rw-picker"><button type="button" class="tc-icon rw-picker-toggle" aria-expanded="false" aria-label="选择工具" title="选择工具">'+toolIcon('tool')+'</button>'+
   '<span popover="manual" id="rw-tool-choices" role="group" aria-label="工具设置">'+group('专家',pick(false))+group('插件',pick(true))+
   group('技能',all().filter(enabled).map(s=>row(s.key,s.icon,s.name)))+'</span></span>'+
   (name?'<span class="rw-chosen-tool"><span class="rw-tool-name" title="'+esc(name)+'">'+esc(name)+'</span><button type="button" data-tc="untool" aria-label="移除 '+esc(name)+'" title="移除工具">'+cross+'</button></span>':'');
 }
 function paintProject(){
  const g=state.group;
  const name=esc(g?.name||defaultProject);
  projects.innerHTML='<button type="button" class="tc-pick" data-tc="project" aria-haspopup="menu" aria-label="切换项目 · '+name+'" title="切换项目 · '+name+'">'+projectMark(g)+'<span>'+name+'</span>'+down+'</button>';
 }
 const paint=()=>{paintRefs();paintTools();paintProject();onchange();};
 const target={refs:state.refs,get group(){return state.group},paint:()=>{paintRefs();onchange();},focus:()=>ask.focus()};
 const choose=key=>{state.tool=state.tool===key?'':key;paintTools();onchange();ask.focus();};

 function shut(){if(panel.matches(':popover-open'))panel.hidePopover();list=[];token=null;ask.removeAttribute('aria-activedescendant');}
 function suggest(){
  token=atToken(ask);const next=token?atFilter(token.q,token.mode):[];
  if(!next.length)return shut();
  if(next.map(x=>x.k).join()!==list.map(x=>x.k).join())at=0;
  list=next;panel.setAttribute('aria-label',token.mode==='doc'?'文件和工具':'专家、插件和技能');
  panel.innerHTML=list.map((x,i)=>(x.section?'<div class="mention-heading" role="presentation">'+esc(x.section)+'</div>':'')+
   '<button class="at-i'+(i===at?' is-on':'')+'" type="button" role="option" id="tc-at-'+i+'" aria-selected="'+(i===at)+'" data-tc="at" data-id="'+i+'">'+x.icon+'<span>'+esc(x.n)+'</span>'+(/^(专家|插件|技能)$/.test(x.kind)?'':'<small>'+esc(x.kind)+'</small>')+'</button>').join('');
  if(!panel.matches(':popover-open'))panel.showPopover();
  const c=caretXY(ask,token.start),box=ask.getBoundingClientRect(),line=box.top+c.y,below=innerHeight-line-c.lh-18,above=line-18,under=below>=260||below>=above;
  panel.style.maxHeight=Math.min(360,under?below:above)+'px';
  panel.style.left=Math.max(8,Math.min(box.left+c.x-14,innerWidth-panel.offsetWidth-8))+'px';
  panel.style.top=(under?line+c.lh+6:line-6-panel.offsetHeight)+'px';
  ask.setAttribute('aria-activedescendant','tc-at-'+at);
  panel.querySelector('.is-on')?.scrollIntoView({block:'nearest'});
 }
 function take(i){
  const item=list[i],from=token?.start;if(!item||from==null)return;
  ask.setRangeText('',from,ask.selectionStart,'end');shut();ask.focus();
  if(item.k==='file:local')perform('pick').catch(problem);
  else if(item.k==='file:project')window.localProjects();
  else if(item.k.startsWith('ref:')){const row=databaseReferenceRows().find(r=>'ref:'+r.ref.id===item.k);if(row){putRefs([row.ref]);save();}}
  else{state.tool=item.k.replace(/^review-tool:/,'');paintTools();}
  onchange();
 }
 function filesMenu(anchor){
  const row=(id,name,note,icon)=>'<button class="menu-i is-go" type="button" data-go="'+id+'"><span class="ck">'+icon+'</span><span><span class="nm">'+name+'</span><span class="sb">'+note+'</span></span></button>';
  menu(anchor,row('__up','添加本地文件','从本机选择',clipIcon)+row('__project','从本地项目引用','浏览当前项目关联的文件夹',ic('folder'))+row('__mat','从资料库引用','产出文件和上传文件',toolIcon('database')),
   id=>id==='__up'?perform('pick').catch(problem):id==='__project'?window.localProjects():window.ceMaterialsMenu());
 }
 function pickProject(anchor){
  const items=[undefined,...chatGroups];
  const row=(g,i)=>'<button type="button" class="menu-i" data-pick="'+i+'" aria-checked="'+(g===state.group)+'" title="'+esc(g?.name||defaultProject)+'">'+projectMark(g)+'<span class="nm">'+esc(g?.name||defaultProject)+'</span>'+(g===state.group?'<span class="project-check">'+CK+'</span>':'')+'</button>';
  const line=(id,d,name)=>'<button type="button" class="menu-i" data-go="'+id+'"><span class="ck"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="'+d+'"/></svg></span><span class="nm">'+name+'</span></button>';
  menu(anchor,'<div class="desk-options">'+items.map(row).join('')+'</div>'+line('new','M12 5v14M5 12h14','新建项目'),id=>{
   if(id!=='new'){state.group=items[+id];paintProject();onchange();ask.focus();return;}
   // 新建项目的弹窗会把项目记到传入的对话编号上，这里用草稿编号接住，再还原原来的记录。
   const kept=pendingProject;editProject(null,{id:scratch});
   document.querySelector('#project-editor')?.addEventListener('close',()=>{
    const made=projectForChat(scratch);pendingProject=kept;if(made)state.group=made;paintProject();onchange();ask.focus();
   },{once:true});
  });
 }
 root.addEventListener('click',e=>{
  const b=e.target.closest('[data-tc]');if(!b)return;
  e.preventDefault();e.stopPropagation();const {tc,id}=b.dataset;
  if(tc==='file')filesMenu(b);
  else if(tc==='project')pickProject(b);
  else if(tc==='tool')choose(id);
  else if(tc==='untool'){state.tool='';paintTools();onchange();ask.focus();}
  else if(tc==='unref'){state.refs.splice(state.refs.findIndex(r=>r.id===id),1);paintRefs();onchange();ask.focus();}
  else if(tc==='at')take(+id);
 });
 panel.addEventListener('mousedown',e=>e.preventDefault());
 ask.addEventListener('input',suggest);ask.addEventListener('click',suggest);ask.addEventListener('blur',shut);ask.addEventListener('scroll',shut);
 ask.addEventListener('keydown',e=>{
  if(!list.length||e.isComposing)return;
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();at=(at+(e.key==='ArrowDown'?1:-1)+list.length)%list.length;suggest();}
  else if(e.key==='Enter'||e.key==='Tab'){e.preventDefault();take(at);}
  else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();shut();}
 });
 const previous=refTargetNow();setRefTarget(target);
 dialog.addEventListener('close',e=>{if(e.target===dialog)setRefTarget(previous);});
 paint();
 return {
  read:()=>({tool:state.tool||undefined,toolName:state.tool?taskToolName(state.tool):undefined,refs:state.refs.map(r=>({...r}))}),
  trouble:()=>window.taskTrouble(state),
  stamp:()=>[state.tool||'',state.refs.map(r=>r.id),state.group?.name||''],
  assign:id=>{if(projectForChat(id)!==state.group){assignChatGroup(id,state.group);saveChatGroups();}}
 };
};
}
