/* 全局搜索（第二版）
   侧栏收到七个入口之后，用户主动找东西的兜底就是这里：功能、课题、对话、任务、数据集、资料、定时任务。
   规则：
   - 只读本机已有的列表，不发任何请求，不写任何数据（「最近打开」存在 LS 里，是本机偏好）。
   - 功能按名字和别称匹配；别称写在功能旁边，加功能时一起加。
   - 功能排在最前；其余按类型分组，每组最多 5 条。 */
const GS={open:false,q:'',i:0,rows:[]};
function gsRecent(){try{const v=LS.get('gs_recent',[]);return Array.isArray(v)?v.filter(x=>x&&typeof x==='object'&&typeof x.key==='string'):[]}catch(e){return []}}
function gsRemember(row){
 if(!row||!row.key)return;
 const list=gsRecent().filter(x=>x.key!==row.key);
 list.unshift({key:row.key,kind:row.kind,label:row.label,sub:row.sub||''});
 LS.set('gs_recent',list.slice(0,6));
}
let gsIndex,gsSearch;
function gsIcon(kind){
 const p={'功能':'M4 6h16M4 12h10M4 18h7','课题':'M3.5 7.5A1.5 1.5 0 0 1 5 6h4l2 2h8a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5z',
  '对话':'M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H9l-4.5 4v-4H5.5A1.5 1.5 0 0 1 4 14.5z',
  '定时任务':'M12 7v5l3 2M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18z','实验':'M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3',
  '模型任务':'M6.5 5a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM17.5 5a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM12 15a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM8 8.5l3 5M16 8.5l-3 5',
  '数据集':'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
  '资料':'M7 3h7l5 5v13H7zM14 3v5h5','搜索':'M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14zM20 20l-4-4'}[kind]||'M4 6h16M4 12h10M4 18h7';
 return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+p+'"/></svg>';
}
function gsPaint(){
 const d=document.getElementById('gs-dlg');if(!d)return;
 const list=d.querySelector('.gs-list');
 d.querySelectorAll('[data-gs-category]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.gsCategory===GS.category)));
 GS.rows=gsSearch(GS.q);
 if(GS.i>=GS.rows.length)GS.i=Math.max(0,GS.rows.length-1);
 if(!GS.rows.length){
  list.innerHTML='<div class="gs-empty"><p>没有找到「'+esc(GS.q.trim())+'」</p><button type="button" class="gs-ask" data-gs-ask>在科研对话里问「'+esc(GS.q.trim().slice(0,20))+'」</button></div>';
  list.querySelector('[data-gs-ask]').onclick=()=>{const text=GS.q.trim();gsClose();go('chat');setTimeout(()=>{const a=document.getElementById('ask');if(a){a.value=text;a.focus();a.dispatchEvent(new Event('input',{bubbles:true}))}},60)};
  d.querySelector('.gs-input').setAttribute('aria-activedescendant','');
  return;
 }
 let last='';
 list.innerHTML=GS.rows.map((r,i)=>{
  const head=r.group!==last?'<div class="gs-group" role="presentation">'+esc(r.group)+'</div>':'';last=r.group;
  return head+'<div class="gs-row'+(i===GS.i?' is-on':'')+'" role="option" id="gs-opt-'+i+'" aria-selected="'+(i===GS.i)+'" data-gs-i="'+i+'"><span class="gs-ic">'+(gsIcon(r.kind==='文件'?'资料':r.kind))+'</span><span class="gs-tx"><span class="gs-label">'+esc(r.label)+'</span>'+(r.sub?'<span class="gs-sub">'+esc(r.sub)+'</span>':'')+'</span>'+(i===GS.i?'<span class="gs-enter" aria-hidden="true">↵</span>':'')+'</div>';
 }).join('');
 d.querySelector('.gs-input').setAttribute('aria-activedescendant','gs-opt-'+GS.i);
 list.querySelectorAll('[data-gs-i]').forEach(el=>{
  el.onmousemove=()=>{const i=+el.dataset.gsI;if(i!==GS.i){GS.i=i;gsPaint()}};
  el.onclick=()=>gsPick(+el.dataset.gsI);
 });
 list.querySelector('.is-on')?.scrollIntoView({block:'nearest'});
}
function gsPick(i){
 const r=GS.rows[i];if(!r)return;
 gsRemember(r);gsClose();
 try{r.open()}catch(e){toast('打不开这一项，它可能已经被删除')}
 /* 打开后把焦点交给目标页的标题，读屏和键盘都从新页面开始 */
 setTimeout(()=>{if(document.querySelector('dialog[open]'))return;const h=document.querySelector('#view h1');if(h){h.setAttribute('tabindex','-1');h.focus({preventScroll:true})}},80);
}
function gsOpen(){
 if(document.getElementById('gs-dlg')?.open)return;
 /* 别的弹窗开着时不叠第二层 */
 if(document.querySelector('dialog[open]:not(#gs-dlg)'))return;
 let d=document.getElementById('gs-dlg');
 if(!d){
  d=document.createElement('dialog');d.id='gs-dlg';d.className='gs-dlg';d.setAttribute('aria-label','搜索');
  d.innerHTML='<div class="gs-box"><div class="gs-bar">'+gsIcon('搜索')+'<input class="gs-input" type="text" role="combobox" aria-expanded="true" aria-controls="gs-list" aria-autocomplete="list" placeholder="'+('搜索对话或文件名…')+'" autocomplete="off" spellcheck="false"><button type="button" class="gs-close" data-gs-close aria-label="关闭搜索" title="关闭（esc）">esc</button></div><div class="gs-list" id="gs-list" role="listbox" aria-label="搜索结果"></div><div class="gs-foot"><span><kbd>↑</kbd><kbd>↓</kbd> 选择</span><span><kbd>↵</kbd> 打开</span><span><kbd>esc</kbd> 关闭</span></div></div>';
  if(window.DY_MVP){
    const foot=d.querySelector('.gs-foot');
    foot.innerHTML=['全部','对话','文件'].map(k=>'<button type="button" data-gs-category="'+k+'">'+(k==='功能'?'操作':k)+'</button>').join('');
    foot.onclick=e=>{const b=e.target.closest('[data-gs-category]');if(b){GS.category=b.dataset.gsCategory;GS.i=0;gsPaint();d.querySelector('input').focus();}};
  }
  document.body.appendChild(d);
  const input=d.querySelector('.gs-input');
  input.addEventListener('input',()=>{GS.q=input.value;GS.i=0;gsPaint()});
  input.addEventListener('keydown',e=>{
   if(e.isComposing)return;
   if(e.key==='ArrowDown'){e.preventDefault();if(GS.rows.length){GS.i=(GS.i+1)%GS.rows.length;gsPaint()}}
   else if(e.key==='ArrowUp'){e.preventDefault();if(GS.rows.length){GS.i=(GS.i-1+GS.rows.length)%GS.rows.length;gsPaint()}}
   else if(e.key==='Enter'){e.preventDefault();if(GS.rows.length)gsPick(GS.i);else d.querySelector('[data-gs-ask]')?.click()}
  });
  d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-gs-close]'))gsClose()});
  d.addEventListener('close',()=>{GS.open=false;const t=document.querySelector('.gs-trigger');t?.setAttribute('aria-expanded','false')});
 }
 GS.category='全部';GS.q='';GS.i=0;GS.open=true;
 const input=d.querySelector('.gs-input');input.value='';
 d.showModal();gsPaint();input.focus();
 document.querySelector('.gs-trigger')?.setAttribute('aria-expanded','true');
}
function gsClose(){const d=document.getElementById('gs-dlg');if(d?.open)d.close();}
/* 侧栏顶部的搜索框：放在品牌行下面、导航分组上面；折叠时只剩放大镜，位置不变 */
(function gsMount(){
 const side=document.getElementById('side'),brand=side?.querySelector('.brand');
 if(!brand||side.querySelector('.gs-trigger'))return;
 const mac=/Mac|iPhone|iPad/.test(navigator.platform||'');
 const b=document.createElement('button');
 b.type='button';b.className='gs-trigger';b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-expanded','false');
 b.setAttribute('aria-label','搜索（'+(mac?'⌘K':'Ctrl K')+'）');b.title='搜索（'+(mac?'⌘K':'Ctrl K')+'）';
 b.innerHTML='<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14zM20 20l-4-4"/></svg><span class="nav-tx gs-ph">搜索</span><kbd class="nav-tx gs-kbd">'+(mac?'⌘K':'Ctrl K')+'</kbd>';
 b.onclick=gsOpen;
 brand.insertAdjacentElement('afterend',b);
})();
document.addEventListener('keydown',e=>{
 if((e.metaKey||e.ctrlKey)&&!e.altKey&&!e.shiftKey&&(e.key==='k'||e.key==='K')){
  e.preventDefault();
  if(document.getElementById('gs-dlg')?.open)gsClose();else gsOpen();
 }
},true);

/* 2026-11-30：折叠按钮搬回 logo 那一行的右上角（用户指定的位置）。
   原来挪到搜索框下面是怕「挤 logo」，但 232px 下品牌行右边本来就是空的，
   logo + 端砚/生命科学 一共占不到 150px，不挤。搬回去还省掉一整行。

   收起态（72px）那一行放不下两个东西，所以这时按钮回到 logo 正下方，
   和导航图标同一条竖线——这是 theme-bootcamp 一开始的做法。
   两种状态的定位都写在 project-spec.css 末尾，统一一处。

   这里不再搬 DOM：index.html 里按钮本来就在 .brand 里，让它待着。 */
(function sideToggleMount(){
 const t=document.querySelector('#side .side-toggle');
 if(t&&!t.getAttribute('aria-label'))t.setAttribute('aria-label','收起侧栏');
})();
