/* 项目保存在本机，只引用会话 ID，移除项目不会改动对话内容。 */
const chatGroups=LS.get('chat_groups',[]);

function seedSidebarGroups(){
  if(LS.get('chat_groups_seeded_v1',false))return;
  const byTopic={
    '蛋白质':['S-09','S-08','S-07','S-06','S-04','S-01'],
    '基因序列分析':['S-05','S-02'],
    '虚拟细胞':['S-03'],
    '脑机理':[],
    '病毒暗物质':[]
  };
  const topics={darkvirome:'病毒暗物质',vcell:'虚拟细胞',resist:'基因序列分析',sleep:'脑机理'};
  MV_DEMO_CHATS.forEach((mode,i)=>byTopic[topics[mode]]?.push('mvdemo-'+i));
  const assigned=new Set(chatGroups.flatMap(g=>g.members));
  for(const [name,ids] of Object.entries(byTopic)){
    const members=ids.filter(id=>!assigned.has(id) && SESSIONS.some(s=>s.id===id));
    if(!members.length)continue;
    const existing=chatGroups.find(g=>g.name===name);
    if(existing)existing.members.push(...members);
    else chatGroups.push({id:crypto.randomUUID(),name,members,folded:true});
  }
  LS.set('chat_groups',chatGroups);
  LS.set('chat_groups_seeded_v1',true);
}

function keepChatGroups(){
  LS.set("desk_sidebar",chatGroups);
  LS.set('chat_groups',chatGroups);
  keepNow();
}
function saveChatGroups(){
  keepChatGroups();
  researchHistoryList();
}

// A project can be selected before the first message. Never persist that selection as a member.
let pendingProject=null;
function projectForChat(id){
  if(pendingProject?.session===id)return chatGroups.find(g=>g.id===pendingProject.project);
  return chatGroups.find(g=>g.members.includes(id));
}
function commitProject(id){
  if(pendingProject?.session!==id)return;
  const group=projectForChat(id);
  pendingProject=null;
  if(group){assignChatGroup(id,group);saveChatGroups()}
}
function assignChatGroup(sessionId,group){
  if(!CONV[sessionId]?.length&&!SESSIONS.some(s=>s.id===sessionId)){
    // 还没发消息，只是选一下：侧栏不展开、不重排，等发出第一条消息再归进去。
    pendingProject=group?{session:sessionId,project:group.id}:null;
    return;
  }
  for(const g of chatGroups)g.members=g.members.filter(id=>id!==sessionId);
  if(group){group.members.unshift(sessionId);group.folded=false}
}

const groupIconPaths=/* PROJECT_SYMBOLS */{};
// 默认项目：没有归入其他项目的对话都在这里，不单独存成一条记录。
const defaultProject='默认项目';
const projectIcon=(name,large=false)=>(groupIconPaths[name]||groupIconPaths.文件夹)[large?1:0];
const groupColors={'墨灰':'#566B80','靛蓝':'#24507E','湖蓝':'#1F86A3','青绿':'#1F7A62','紫色':'#6B6894','橙色':'#B0692C'};
function groupChoices(name,options,current){
  const icon=name==='groupIcon';
  return '<fieldset class="group-choices"><legend>'+(icon?'项目图标':'图标颜色')+'</legend>'+Object.entries(options).map(([key,value])=>
    '<label title="'+key+'"><input type="radio" name="'+name+'" aria-label="'+key+'" value="'+key+'" '+(current===key?'checked':'')+'><span>'+
    (icon?projectIcon(key,true):'<i style="background:'+value+'"></i>')+'</span></label>').join('')+'</fieldset>';
}
function chooseChatGroup(session){
  if(!chatGroups.length)return window.deskProjects.edit(null,session);
  const options=chatGroups.map(g=>'<option value="'+esc(g.id)+'" '+(g.members.includes(session.id)?'selected':'')+'>'+esc(g.name)+'</option>');
  modal('移动对话','<label class="field"><span class="label">目标项目</span><select id="groupTarget" class="input"><option value="">默认项目</option>'+options.join('')+'</select></label>','移动',()=>{
    const target=document.getElementById('groupTarget').value;
    assignChatGroup(session.id,chatGroups.find(g=>g.id===target));queueMicrotask(render);
    saveChatGroups();
  });
}

function groupOptions(button,g){
  const actions=[...(g.root?[[ 'files','浏览文件夹' ]]:[]),['edit','编辑项目'],['remove','移除项目']];
  const icons={edit:'M4 16l-1 5 5-1L20 8l-4-4z M14 6l4 4',remove:'M4 7h16 M9 7V4h6v3 M7 7l1 13h8l1-13'};
  menu(button,actions.map(([key,label])=>'<button type="button" class="menu-i group-menu-item'+(key==='remove'?' is-danger':'')+'" data-pick="'+key+'">'+(key==='files'?projectIcon('文件夹'):mvSvg(icons[key],16))+'<span class="nm">'+label+'</span></button>').join(''),action=>{
    if(action==='files')return window.deskProjects.files(g);
    if(action==='edit')return window.deskProjects.edit(g);
    if(action==='remove'){
      return modal('移除项目','<p>「'+esc(g.name)+'」中的对话将移至侧栏的「对话」，磁盘文件不会删除。</p>','移除',()=>{
        window.deskProjects.remove(g);
      });
    }
    saveChatGroups();
  });
}

function paintChatGroups(){
  const host=document.getElementById('chatGroups');
  if(!host)return;
  seedSidebarGroups();
  if(!LS.get('chat_pin_seeded_v1',false)){
    const sample=SESSIONS.find(s=>s.id==='S-09'&&!s.arch);
    if(sample && sample.pin===undefined && !SESSIONS.some(s=>s.pin&&!s.arch))sample.pin=true;
    keepNow();LS.set('chat_pin_seeded_v1',true);
  }
  const recent=document.querySelector('#mvSidebarHistory .history-list');
  const rows=new Map([...recent.querySelectorAll('[data-history-open]')].map(b=>[b.dataset.historyOpen,b.closest('.history-item')]));
  const pinned=document.getElementById('chatPinned');
  pinned.innerHTML='<span class="lbl">置顶</span>';
  const pinnedIds=new Set(SESSIONS.filter(s=>s.pin).map(s=>s.id));
  for(const [id,row] of rows){
    if(!pinnedIds.has(id))continue;
    pinned.append(row.cloneNode(true));
  }
  // 没有置顶对话时，标题也不显示。
  pinned.hidden=!pinned.querySelector('.history-item');
  bindHistoryRows(pinned);
  const sorted=chatGroups;
  const allFolded=()=>sorted.length>0 && sorted.every(g=>g.folded);
  host.innerHTML='<div class="group-bar"><span class="lbl">本地项目</span><button type="button" data-add-group title="新建项目" aria-label="新建项目">＋</button>'+
    (sorted.length?'<button type="button" data-fold-groups></button>':'')+'</div>';
  host.querySelector('[data-add-group]').onclick=()=>window.deskProjects.edit();
  const fold=host.querySelector('[data-fold-groups]');
  const labelFold=()=>{
    if(!fold)return;
    const expand=allFolded();
    fold.title=fold.ariaLabel=expand?'展开所有项目':'折叠所有项目';// 上下箭头相对收拢表示折叠，分开表示展开。
    fold.innerHTML='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path fill="none" d="'+(expand?'m7 15 5 5 5-5M7 9l5-5 5 5':'m7 20 5-5 5 5M7 4l5 5 5-5')+'"/></svg>';
  };
  labelFold();
  if(fold)fold.onclick=()=>{const expand=allFolded();sorted.forEach(g=>g.folded=!expand);saveChatGroups()};
  // 项目收起时，里面的对话有更新，点显示在项目名后面；展开后看对话自己的点。
  const marks=window.threadMarks?.()||{};
  const projectMark=g=>{
    const list=g.members.filter(id=>rows.has(id)&&marks[id]?.dot).map(id=>marks[id].dot);
    const dot=list.includes('need')?'need':list.includes('new')?'new':list[0]||'';
    if(!dot)return '';
    const kind=dot==='need'?g.members.some(id=>marks[id]?.kind==='fail')?'fail':'wait':'',n=list.filter(x=>x===dot).length;
    const why=n+' 段对话'+{need:'待处理',new:'有更新',live:'正在执行'}[dot]+(kind==='fail'?'，含执行失败':'');
    return historyMark(dot,kind,why,' project-dot');
  };
  for(const g of sorted){
    const section=document.createElement('section');section.dataset.projectId=g.id;section.classList.toggle('desk-current',g.members.includes(S.sid));
    const count=g.members.filter(id=>rows.has(id)).length;
    section.innerHTML='<div class="group-bar group-row"><button type="button" class="group-name" aria-expanded="'+!g.folded+'" ><span class="project-label">'+esc(g.name)+'</span>'+(count?'<small class="project-count" title="'+count+' 段对话" aria-label="'+count+' 段对话">'+count+'</small>':'')+'<svg class="project-fold" aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>'+projectMark(g)+'</button><button type="button" data-group-chat title="在项目中新建对话" aria-label="在项目中新建对话">＋</button><button type="button" data-group-menu title="项目操作" aria-label="项目操作">···</button></div>';
    if(Object.hasOwn(groupIconPaths,g.icon)){
      const mark=section.querySelector('.group-name span');
      mark.insertAdjacentHTML('beforebegin','<span class="group-custom-icon" style="color:'+(groupColors[g.color]||groupColors['靛蓝'])+'">'+projectIcon(g.icon)+'</span>');
    }
    section.querySelector('.group-name').onclick=()=>{
      // 原地展开收起，不重建列表：高度、箭头和淡入才能连续过渡。
      g.folded=!g.folded;keepChatGroups();
      section.querySelector('.group-name').setAttribute('aria-expanded',String(!g.folded));
      chats.inert=g.folded;labelFold();
    };
    const more=section.querySelector('[data-group-menu]');
    more.onclick=()=>groupOptions(more,g);
    section.querySelector('[data-group-chat]').onclick=()=>{
      newChat();
      assignChatGroup(S.sid,g);render();
      saveChatGroups();
      document.getElementById('ask')?.focus();
    };
    const chats=document.createElement('div'),list=document.createElement('div');
    chats.className='project-chats';list.className='project-chats-list';chats.inert=g.folded;
    for(const id of g.members){
      const row=rows.get(id);
      if(row)list.append(row.cloneNode(true));
    }
    if(!list.childElementCount){
      const empty=document.createElement('div');
      empty.className='project-empty';empty.textContent='暂无对话';
      list.append(empty);
    }
    chats.append(list);section.append(chats);
    host.append(section);
  }
  bindHistoryRows(host);
}
