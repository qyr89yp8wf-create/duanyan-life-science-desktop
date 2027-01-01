/* 与全部对话共用 SESSIONS / CONV，搜索只刷新列表，不重建正在编辑的正文。 */
// 这里只记「有没看过的新回复」。任务结束、等确认、定时任务的更新由 threadWork() 另算，侧栏和工作台都读那一份。
const historyUpdates=LS.get('chat_unread_v1',{'example-completed-fasta':'reply','example-virtual-cell-drug':'reply'});
function setHistoryUpdate(id,unread){
  if(unread)historyUpdates[id]='reply';
  else delete historyUpdates[id];
  LS.set('chat_unread_v1',historyUpdates);
}
function researchHistoryList(){
  const host=document.querySelector('.history-list');if(!host)return;
  const nav=document.querySelector('#side [data-navid=tasklist]'),navDot=window.planNavMark?.()||'';
  if(nav&&(nav.querySelector('.history-update-dot')?.outerHTML||'')!==navDot){nav.querySelector('.history-update-dot')?.remove();nav.insertAdjacentHTML('beforeend',navDot);}
  const scroll=host.scrollTop;
  const sessions=SESSIONS.filter(x=>!x.arch);
  const today=nowStamp().slice(0,10), yesterday=new Date();yesterday.setDate(yesterday.getDate()-1);
  const yd=[yesterday.getFullYear(),String(yesterday.getMonth()+1).padStart(2,'0'),String(yesterday.getDate()).padStart(2,'0')].join('-');
  /* 时间戳两种来源：示例是「今天 10:12」「11-11 16:40」，新建的是「2026-11-24 11:42」。
     统一成可比较的键再排序，显示时今天给时分，昨天写「昨天」，更早给月-日；完整时间在悬停提示里。 */
  const key=x=>{const at=String(x.at||'');if(at.startsWith('今天'))return today+' '+at.slice(2).trim();if(at.startsWith('昨天'))return yd+' '+at.slice(2).trim();if(/^\d{4}-/.test(at))return at;if(/^\d{2}-\d{2}/.test(at))return today.slice(0,5)+at;return at;};
  const when=x=>{const k=key(x);if(k.startsWith(today))return k.slice(11,16);if(k.startsWith(yd))return '昨天';return k.slice(5,10);};
  const group=x=>x.pin?'置顶':key(x).startsWith(today)?'今天':key(x).startsWith(yd)?'昨天':'更早';
  // 状态图标跟在名称后面，时间单独一列靠右；悬停写明是什么。
  const marks=window.threadMarks?.()||{};
  const sections=[''];
  host.innerHTML=sections.map(g=>{
    const rows=sessions.filter(x=>!g||group(x)===g).sort((a,b)=>key(b).localeCompare(key(a))||(b.activity||0)-(a.activity||0));
    return rows.length?(g?`<h3 class="history-group">${g}</h3>`:'')+rows.map(x=>{
      const projectName='';
      const title=esc(x.title||'未命名对话');
      const meta='';
      const current=S.route==='chat'&&S.sid===x.id,{dot='',kind='',why=''}=marks[x.id]||{};
      return `<div class="history-item${current?' is-current':''}"><button type="button" class="history-open" data-history-open="${esc(x.id)}" ${current?'aria-current="page"':''}><span class="history-title">${title}</span>${window.threadPlanned?.(x.id)?'<em class="conv-tag">定时</em>':''}${dot?historyMark(dot,kind,why):''}</button><time class="thread-time" title="${esc(x.at||'')}">${esc(when(x))}</time><button type="button" class="history-more" data-history-more="${esc(x.id)}" aria-label="更多操作">···</button></div>`;
    }).join(''):'';
  }).join('')||`<p class="history-empty">暂无历史对话，发送问题后将自动保存于此。</p>`;
  host.scrollTop=scroll;
  bindHistoryRows(host);
}
// 四种状态：待确认、执行失败、已更新、正在执行，用纯色圆点的颜色区分，悬停看原因。侧栏的对话和项目行共用。
function historyMark(dot,kind,why,cls=''){
  return '<span class="history-update-dot'+cls+'" data-mark="'+dot+'"'+(kind?' data-kind="'+kind+'"':'')+' role="img" aria-label="'+esc(why).replace(/"/g,'&quot;')+'" title="'+esc(why).replace(/"/g,'&quot;')+'"></span>';
}
function bindHistoryRows(host){
  host.querySelectorAll('[data-history-open]').forEach(b=>b.onclick=()=>{
    const x=SESSIONS.find(x=>x.id===b.dataset.historyOpen);if(x)openSession(x);
  });
  host.querySelectorAll('[data-history-more]').forEach(b=>b.onclick=()=>sessMenu(b,b.dataset.historyMore));
}
function paintResearchHistory(){
  let panel=document.getElementById('chatHistory');
  
  const messages=convOf(),id=S.sid||'new';
  if(S.route==='chat'){
    const draft=SESSIONS.find(s=>s.id===id && s.groupDraft);
    const first=draft && messages.find(m=>m.role==='me' && m.text);
    if(first){draft.title=first.text.slice(0,40);delete draft.groupDraft;keepSoon()}
  }
  if(S.route==='chat'&&messages.length&&!SESSIONS.some(x=>x.id===id)){
    const first=(messages.find(m=>m.role==='me')||{}).text||'未命名对话';
    SESSIONS.unshift({id,title:first.slice(0,40),pid:S.bind||null,at:nowStamp(),q:null});
  }
  if(window.DY_MVP){
    mvSeedDemo();
    let history=document.getElementById('mvSidebarHistory');
    if(!history){
      history=document.createElement('section');history.id='mvSidebarHistory';
      history.className='nav-group';
      history.innerHTML='<div class="chat-history-head"><span class="lbl">最近</span><button type="button" class="history-search-trigger" aria-label="搜索对话">'+SEARCH_IC+'</button></div><div class="history-list"></div>';
      document.getElementById('navScroll').append(history);
      history.querySelector('button').onclick=openHistorySearch;
      const groups=document.createElement('div');
      groups.id='chatGroups';
      history.prepend(groups);
      const pinned=document.createElement('section');
      pinned.id='chatPinned';history.prepend(pinned);
    }
    researchHistoryList();return;
  }
  if(!panel){
    panel=document.createElement('aside');panel.id='chatHistory';panel.className='chat-history';panel.setAttribute('aria-label','历史对话');
    panel.innerHTML=`<div class="chat-history-head"><strong>科研对话</strong><span class="chat-history-head-tools"><button type="button" class="history-search-trigger" aria-label="搜索对话" aria-haspopup="dialog">${SEARCH_IC}</button><button type="button" class="history-collapse" aria-label="收起对话列表" aria-expanded="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button></span></div><button type="button" class="btn history-new">＋ 新建对话</button><button type="button" class="btn history-new-mini" aria-label="新建对话">＋</button><div class="history-list" id="historyBody"></div><div class="history-foot">对话保存在当前浏览器</div>`;
    document.getElementById('main').prepend(panel);
    panel.querySelector('.history-new').onclick=()=>newChat();
    panel.querySelector('.history-new-mini').onclick=()=>newChat();
    panel.querySelector('.history-search-trigger').onclick=()=>openHistorySearch();
    /* 收起/展开：收起后只留一条窄栏（展开、新建），状态记在本机 */
    const collapseBtn=panel.querySelector('.history-collapse');
    const applyCollapsed=()=>{const c=!!LS.get('chat_hist_collapsed');panel.classList.toggle('is-collapsed',c);collapseBtn.setAttribute('aria-expanded',String(!c));collapseBtn.setAttribute('aria-label',c?'展开对话列表':'收起对话列表');};
    collapseBtn.onclick=()=>{LS.set('chat_hist_collapsed',LS.get('chat_hist_collapsed')?0:1);applyCollapsed();};
    applyCollapsed();
  }
  panel.hidden=false;
  researchHistoryList();
}

/* 搜索在独立弹层完成，输入时不改变侧栏范围或正在编辑的对话。 */
function openHistorySearch(){
  let dialog=document.getElementById('historySearchDialog');
  if(!dialog){
    dialog=document.createElement('dialog');dialog.id='historySearchDialog';dialog.className='history-search-dialog';
    dialog.setAttribute('aria-labelledby','historySearchTitle');
    dialog.innerHTML=`<div class="history-search-dialog-head"><h2 id="historySearchTitle">搜索对话</h2><button type="button" class="history-search-close" aria-label="关闭搜索">×</button></div><label class="history-search-field">${SEARCH_IC}<span class="sr">搜索对话关键词</span><input type="search" aria-label="搜索对话关键词" placeholder="输入标题、课题或对话内容" autocomplete="off"></label><p class="history-search-count" role="status" aria-live="polite"></p><div class="history-search-results"></div>`;
    document.body.appendChild(dialog);
    dialog.querySelector('.history-search-close').onclick=()=>dialog.close();
    dialog.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();dialog.close()}});
    dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
    dialog.querySelector('input').oninput=()=>paintHistorySearch(dialog);
    dialog.querySelector('input').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();dialog.querySelector('[data-history-result]')?.click()}};
  }
  dialog.querySelector('input').value='';paintHistorySearch(dialog);dialog.showModal();dialog.querySelector('input').focus();
}
function paintHistorySearch(dialog){
  const term=dialog.querySelector('input').value.trim().toLowerCase();
  const project=x=>DB.projects.find(p=>p.id===x.pid)?.name||'未关联课题';
  const rows=SESSIONS.filter(x=>!term||[x.title,x.q,project(x),...(CONV[x.id]||[]).map(m=>m.text||'')].join(' ').toLowerCase().includes(term))
    .slice().sort((a,b)=>(!!b.pin-!!a.pin)||String(b.at||'').localeCompare(String(a.at||'')));
  dialog.querySelector('.history-search-count').textContent=term?`找到 ${rows.length} 条对话`:`全部 ${rows.length} 条对话`;
  const results=dialog.querySelector('.history-search-results');results.scrollTop=0;
  results.innerHTML=rows.map(x=>`<button type="button" class="history-search-result" data-history-result="${esc(x.id)}"><span class="history-title">${esc(x.title||'未命名对话')}</span><span class="history-meta">${esc(project(x))} · ${esc(x.at||'')}${x.arch?' · 已归档':''}${x.pin?' · 置顶':''}</span></button>`).join('')||`<p class="history-empty">${term?'未找到匹配的对话，请更换关键词。':'暂无历史对话。'}</p>`;
  results.querySelectorAll('[data-history-result]').forEach(b=>b.onclick=()=>{const x=SESSIONS.find(x=>x.id===b.dataset.historyResult);if(!x)return;dialog.close();openSession(x)});
}

const replyIcons={
  copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
  up:'<path d="M3 10h4v11H3zM7 11l5-8c2-1 3 1 2 5l-.4 2h5a2 2 0 0 1 2 2.5l-2 7a2 2 0 0 1-2 1.5H7"/>',
  share:'<path d="m14 3 7 6-7 6v-4c-6 0-9 3-11 8 0-8 3-12 11-12z"/>',
  more:'<circle cx="4" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="20" cy="12" r="1"/>'
};
function userCopyButton(index,session){
  return `<button type="button" class="user-copy" data-user-copy="${index}" data-session="${esc(session)}" aria-label="复制输入" title="复制输入"><svg viewBox="0 0 24 24" aria-hidden="true">${replyIcons.copy}</svg></button>`;
}
document.addEventListener('click',async event=>{
  const button=event.target.closest('[data-user-copy]');
  if(!button)return;
  const message=CONV[button.dataset.session]?.[Number(button.dataset.userCopy)];
  if(message?.role!=='me')return;
  try{
    await navigator.clipboard.writeText(message.text);
    toast('已复制输入');
  }catch{
    toast('复制失败，请检查剪贴板权限');
  }
});
function replyToolbar(message,index){
  const actions=[['copy','复制回复'],['up','有帮助'],['down','没有帮助']];
  return '<div class="reply-actions" role="group" aria-label="回复操作" data-reply-index="'+index+'">'+actions.map(([key,label])=>{
    const vote=key==='up'||key==='down';
    return '<button type="button" data-reply-action="'+key+'" aria-label="'+label+'" title="'+label+'" '+(vote?'aria-pressed="'+(message.feedback===key)+'"':'')+'><svg viewBox="0 0 24 24" aria-hidden="true">'+(key==='down'?'<g transform="rotate(180 12 12)">'+replyIcons.up+'</g>':replyIcons[key])+'</svg></button>';
  }).join('')+'</div>';
}
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-reply-action]');if(!b)return;
  const bar=b.closest('.reply-actions'),message=convOf()[Number(bar.dataset.replyIndex)];
  if(!message||message.role!=='ai')return;
  const text=bar.closest('.turn-b')?.querySelector('.turn-p')?.innerText||message.text;
  const action=b.dataset.replyAction;
  try{
    if(action==='copy'){await navigator.clipboard.writeText(text);toast('已复制回复');}
    if(action==='up'||action==='down'){
      message.feedback=message.feedback===action?'':action;
      bar.querySelectorAll('[aria-pressed]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.replyAction===message.feedback)));
      keepSoon();
    }
  }catch(error){if(error.name!=='AbortError')toast('操作未完成，请检查浏览器权限后重试');}
});

