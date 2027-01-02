{
// Use the same catalog for the shelf, the picker and chat. No plugin keys are reused.
const systemSkills=[
 {key:'sys:unique',name:'清单去重',summary:'按行去除空白和重复项，保留首次出现的顺序。',body:'粘贴每行一项的清单。按完整文本区分大小写，不修改原始文件。',icon:'skill-unique',
 run:lines=>{const unique=[...new Set(lines)];return '共 '+unique.length+' 项，移除 '+(lines.length-unique.length)+' 个重复项。\n\n'+unique.map(x=>'• '+x).join('\n')}},
 {key:'sys:checklist',name:'待办清单',summary:'将多行工作记录整理成逐项核对的清单。',body:'每行输入一项工作。保留原有顺序，统一编号和复选框格式。',icon:'skill-check',
 run:lines=>lines.map(line=>'- [ ] '+line.replace(/^(?:[-•*]|\d+[.、])\s+(\[.\]\s*)?/,'')).join('\n')},
 {key:'sys:table',name:'表格排版',summary:'将从电子表格复制的内容转换为 Markdown 表格。',body:'首行为列名，列之间使用制表符分隔。缺少的单元格留空，保留所有原始值。',icon:'skill-table',
 run:lines=>{const rows=lines.map(line=>line.split('\t')),n=rows.reduce((n,r)=>Math.max(n,r.length),0);
 if(n<2)return '请从电子表格复制包含列名的多列数据，保留列之间的制表符。';
 if(n*rows.length>10000)return '请分批排版，每次不超过 10,000 个单元格。';
 rows.splice(1,0,Array(n).fill('---'));return rows.map(r=>'| '+Array.from({length:n},(_,i)=>(r[i]||'').replaceAll('|','\\|')).join(' | ')+' |').join('\n')}}
];
const exampleId='example-skill-install';
function addSkillExample(){
 if(!SESSIONS.some(s=>s.id===exampleId)){
  const at=nowStamp();
  SESSIONS.unshift({id:exampleId,title:'安装本地技能 · 示例',at,example:true});
  CONV[exampleId]=[{role:'me',at,text:'请帮我安装 D:\\Research\\Skills\\paper-notes 这个 skill。'},
   {role:'ai',at,text:'已成功安装并启用「paper-notes」。你可以在「工具 → 技能」管理它，或在输入框的「工具 → 技能」里选择它。'}];
  keepSoon();
 }
}
if(!LS.get('skill_example_added',false)){addSkillExample();LS.set('skill_example_added',true)}
// 「专家」改叫「工具」：旧回答里的名称一并换掉，用户自己写的话不动。
{
 let renamed=false;
 for(const list of Object.values(CONV))for(const m of Array.isArray(list)?list:[]){
  if(m.role!=='ai')continue;
  const old=JSON.stringify(m);if(!old.includes('专家'))continue;
  const now=old.replaceAll('专家工具','工具').replace(/(蛋白质|暗病毒|虚拟细胞|基因测序|脑机理|文献)专家/g,'$1工具').replace(/(^|"|\\n)专家  /g,'$1工具  ');
  if(now!==old){Object.assign(m,JSON.parse(now));renamed=true;}
 }
 if(renamed)keepSoon();
}
/* SCANPY_EXAMPLE */
const disabled=new Set(LS.get('disabled_skills',[]));
let local=[],invalid=[],root='',error='',snapshot='',tab='experts',query='',inFlight=null;
const all=()=>[...local,...systemSkills];
const get=key=>all().find(s=>s.key===key);
const enabled=s=>!!s&&!disabled.has(s.key);
const picked=()=>S.useTools?.find(v=>/^(sys|local):/.test(v));
const shortPath=s=>root+(native?.mac?'/':'\\')+s.id;
const quoted=value=>esc(String(value)).replace(/"/g,'&quot;').replace(/'/g,'&#39;');
function localInfo(entry,dir){
 const text=entry.head.replace(/\r/g,''),front=text.match(/^---\s*\n([\s\S]*?)\n---(?:\n|$)/);
 const lines=text.split('\n');
 const field=name=>{
  const match=(front?.[1]||text).match(new RegExp('^'+name+':[ \\t]*(.*)$','mi'));
  if(!match)return '';
  let value=match[1].trim();
  if(/^[|>][-+]?$/.test(value))value=lines.slice(lines.indexOf(match[0])+1).join('\n').match(/^(?:[ \t]+[^\n]*\n?)+/)?.[0]?.trim()||'';
  return value.replace(/^(['"])(.*)\1$/,'$2').replace(/\s+/g,' ');
 };
 const body=text.slice(front?.[0].length||0);
 const isScanpy=field('name').toLowerCase()==='scanpy'&&/K-Dense/i.test(text);
 if(isScanpy)return {...entry,key:'local:'+dir+(native?.mac?'/':'\\')+entry.id,name:'Scanpy',summary:'读取 H5AD 单细胞数据，查看细胞注释、降维分布和聚类结果。',icon:'vcell'};
 return {...entry,key:'local:'+dir+(native?.mac?'/':'\\')+entry.id,name:field('name')||body.match(/^#\s+(.+)$/m)?.[1]||entry.id,
  summary:field('description')||body.split('\n').find(l=>l.trim()&&!l.startsWith('#'))||entry.id,icon:'skill-any'};
}
const tabs=()=>'<nav class="db-tabs is-flat skill-tabs" aria-label="工具">'+
 [['experts','领域工具'],['plugins','插件'],['skills','技能'],['connectors','连接器']].map(([key,label])=>'<button type="button" class="db-tab '+(tab===key?'on':'')+'" data-sk="tab" data-key="'+key+'" aria-pressed="'+(tab===key)+'">'+label+'</button>').join('')+'</nav>';
const action=(cmd,label,s,cls='link')=>'<button type="button" class="rw-btn '+cls+'" data-sk="'+cmd+'" data-key="'+quoted(s?.key||'')+'">'+label+'</button>';
function skillRow(s){
 return '<li class="skill-row" data-kind="'+(s.id?'local':'system')+'"><span class="skill-icon">'+toolIcon(s.icon)+'</span><div class="skill-label"><strong>'+esc(s.name)+'</strong><p>'+esc(s.summary)+'</p></div>'+
 '<div class="skill-actions">'+action('detail','查看详情',s)+(s.id?action('open','打开',s)+action('remove','卸载',s,'link danger'):'')+
 availabilitySwitch(s.key,s.name,enabled(s))+'</div></li>';
}
// 技能不分来源，放在一个列表里。自己放进目录的排前面，可以打开和卸载。
function skillBody(){
 const list=all().filter(s=>[s.id,s.name,s.summary].join(' ').toLowerCase().includes(query.toLowerCase().trim()));
 return '<section class="skill-section"><header><h2>全部技能</h2><span>'+list.length+'</span><div class="skill-actions">'+
  action('directory',ic('folder')+'技能目录',null,'skill-folder').replace('<button','<button title="将技能文件夹放入此目录后点击「更新」"')+'<button type="button" class="rw-btn skill-update" data-sk="refresh">'+ic('refresh')+'更新</button></div></header>'+
 (list.length?'<ul>'+list.map(skillRow).join('')+'</ul>':'<div class="skill-empty">'+esc(query?'暂无匹配的技能':'暂无技能')+'</div>')+
 (error?'<p class="skill-note" role="alert">'+esc(error)+'</p>':'')+
 '</section>';
}
// 工具：按领域分的子 Agent，能力、启用开关都在这里；点开看能交给它什么，或直接开始对话。
let expertQuery='';
function expertBody(){
 const q=expertQuery.trim().toLowerCase();
 const list=domainExperts.filter(x=>[x.zh,x.domain,x.summary,expertTool(x).zh,expertTool(x).en,toolTaxonomy[x.key]?.group,...(detailScenarios[x.key]||[]).map(s=>s.name)].join(' ').toLowerCase().includes(q));
 return list.length?'<ul class="expert-grid">'+list.map(x=>{
  const on=pluginEnabled(x.key),skills=(detailScenarios[x.key]||[]).slice(0,3).map(s=>'<li>'+esc(s.name)+'</li>').join('');
  return '<li class="expert-card'+(on?'':' is-off')+'" data-rw="expertDetail" data-id="'+x.key+'"><header><span class="skill-icon">'+toolIcon(x.key)+'</span><div><strong>'+esc(x.zh)+'</strong><small>'+esc(toolTaxonomy[x.key]?.group||'文献调研')+'</small></div>'+availabilitySwitch(x.key,x.zh,on,true)+'</header>'+
   '<p>'+esc(x.summary)+'</p><ul class="expert-skills" aria-label="擅长">'+skills+'</ul>'+
   '<footer>'+btn('查看详情','expertDetail',x.key,'link')+expertStart(x,'primary')+'</footer></li>';
 }).join('')+'</ul>':'<div class="skill-empty">暂无匹配的工具</div>';
}
actions.openExperts=()=>{tab='experts';go('shelf');};
actions.openPlugins=()=>{tab='plugins';go('shelf');};
let pluginQuery='';
function clearDisabledPlugin(){
 S.useTools=(S.useTools||[]).filter(name=>{const t=resolveSceneTool(name);return !t||pluginEnabled(t.key);});
 if(!pluginEnabled(MV_EXPERT))MV_EXPERT=null;
}
clearDisabledPlugin();
actions.togglePlugin=key=>{
 if(pluginEnabled(key))disabledPlugins.add(key);else disabledPlugins.delete(key);
 LS.set('disabled_plugins',[...disabledPlugins]);
 clearDisabledPlugin();
 const experts=document.getElementById('expert-list'),plugins=document.getElementById('plugin-list');
 if(experts)experts.innerHTML=expertBody();else if(plugins)plugins.innerHTML=pluginBody();else render();
 [...document.querySelectorAll('.skill-switch')].find(el=>el.dataset.id===key)?.focus({preventScroll:true});
};
// 插件：一种图一个。卡片上的小图由示例数据画出来，和实际绘制用的是同一段代码。
function pluginBody(){
 const q=pluginQuery.trim().toLowerCase();
 const list=chartTools.filter(t=>[t.zh,t.en,t.group,t.summary,t.needs].join(' ').toLowerCase().includes(q));
 return list.length?'<ul class="chart-grid">'+list.map(t=>{
  const on=pluginEnabled(t.key);
  return '<li class="chart-card'+(on?'':' is-off')+'" data-rw="toolDetail" data-id="'+t.key+'"><header><strong>'+esc(t.zh)+'</strong><small>'+esc(t.group)+'</small>'+availabilitySwitch(t.key,t.zh,on,true)+'</header>'+
   '<p>'+esc(t.summary)+'</p><p class="chart-needs"><span>需要</span>'+esc(t.needs)+'</p>'+
   '<footer>'+btn('查看详情','toolDetail',t.key,'link')+pluginAction(t.key,'')+'</footer></li>';
 }).join('')+'</ul>':'<div class="skill-empty" data-tool-empty>暂无匹配的插件</div>';
}
/* CONNECTORS */
V.shelf=()=>{
 if(tab==='connectors')return connectorPage();
 if(tab==='experts')return page('<header class="rw-head skill-head"><h1>工具</h1></header><div class="tool-bar">'+tabs()+'<div class="ds-bar"><div class="rw-filters"><input type="search" data-expert-query value="'+quoted(expertQuery)+'" placeholder="搜索工具或领域" aria-label="搜索工具"></div></div></div><div class="shelf-list" id="expert-list">'+expertBody()+'</div>');
 const plugins=tab==='plugins',name=plugins?'插件':'技能';
 return page('<header class="rw-head skill-head"><h1>工具</h1></header><div class="tool-bar">'+tabs()+'<div class="ds-bar"><div class="rw-filters"><input type="search" '+(plugins?'data-tool-query':'data-skill-query')+' value="'+quoted(plugins?pluginQuery:query)+'" placeholder="'+(plugins?'搜索图表或数据类型':'搜索技能名称或用途')+'" aria-label="搜索'+name+'"></div></div></div>'+'<div class="shelf-list" id="'+(plugins?'plugin-list':'skill-list')+'">'+(plugins?pluginBody():skillBody())+'</div>');
};
function paint(){
 const host=document.getElementById('skill-list');
 if(host)host.innerHTML=skillBody();
 const id=picked();
 if(id&&!enabled(get(id)))S.useTools=S.useTools.filter(v=>v!==id);
 const panel=document.getElementById('rw-tool-choices');
 if(panel){
  const group=panel.querySelector('.skill-options');
  if(group)group.innerHTML=skillOptions();
  if(id&&!picked()&&S.route==='chat')render();
 }
}
function refreshSkills(){
 if(!native)return Promise.resolve();
 if(inFlight)return inFlight;
 inFlight=call('skillList').then(data=>{
  data.items.sort((a,b)=>a.id.localeCompare(b.id,'zh'));
  const next=JSON.stringify(data);
  if(snapshot===next)return;
  snapshot=next;root=data.root;error='';invalid=data.invalid||[];
  local=data.items.map(e=>localInfo(e,root));paint();if(S.route==='skilldetail')render();
 }).catch(e=>{
  if(error===e.message)return;
  snapshot='';error=e.message;local=[];paint();
 }).finally(()=>{inFlight=null});
 return inFlight;
}
async function syncAfterWrite(){await inFlight;await refreshSkills()}
onStorageChanged=async()=>{
 snapshot='';root='';local=[];paint();await syncAfterWrite();
};
// 技能详情：和领域工具同一个结构。本地技能的说明每次进来重新读，读到之前先写明状态。
let currentSkill=sessionStorage.getItem('skill-detail-key')||'',skillText={};
function skillIntro(s){
 if(!s.id)return renderSkillInstructions(s.body);
 if(skillText.key!==s.key||skillText.stamp!==s.stamp){
  const mine=skillText={key:s.key,stamp:s.stamp};
  call('skillRead',s.id).then(body=>{mine.html=renderSkillInstructions(body)||'<p>该技能暂无使用说明。</p>';},e=>{mine.html='<p role="alert">'+esc(e.message||'使用说明读取失败')+'</p>';})
   .then(()=>{if(skillText===mine&&S.route==='skilldetail')render();});
 }
 return skillText.html||'<p>正在读取使用说明</p>';
}
const backToShelf=()=>btn('← 返回工具','toolShelfBack','','back');
V.skilldetail=()=>{
 const s=get(currentSkill);
 if(!s)return page('<article class="td-sheet">'+detailHeader(backToShelf(),'技能详情','')+hint(inFlight?'正在读取本地技能':'未找到该技能，可能已被卸载或移出技能目录。')+'</article>');
 const on=enabled(s),start=action('start','开始对话',s,'primary');
 return page('<article class="td-sheet">'+detailHeader(backToShelf(),s.name,'技能 · '+(s.id?'本地':'内置'),
  (s.id?action('open','打开文件夹',s,'')+action('remove','卸载',s,'danger'):'')+availabilitySwitch(s.key,s.name,on)+(on?start:start.replace('<button ','<button disabled ')),'','<span class="td-icon">'+toolIcon(s.icon)+'</span>')+
  (on?'':'<p class="td-off" role="status">该技能已停用。启用后方可在对话中选用，已有对话不受影响。</p>')+
  detailCards(s.summary,[['来源',s.id?'本地技能目录':'端砚内置'],...(s.id?[['位置',shortPath(s)]]:[])],'',skillIntro(s))+'</article>');
};
NAV_PARENT.skilldetail='shelf';NAVNAME.skilldetail='技能详情';NAV_ROUTE.skilldetail=1;
if(native){
 refreshSkills();
 setInterval(()=>{if(!document.hidden&&['shelf','chat','skilldetail'].includes(S.route))refreshSkills()},3500);
 window.addEventListener('focus',refreshSkills);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshSkills()});
}
document.addEventListener('input',e=>{
 if(e.target.matches('[data-tool-query]')&&document.getElementById('plugin-list')){pluginQuery=e.target.value;document.getElementById('plugin-list').innerHTML=pluginBody()}
 if(e.target.matches('[data-expert-query]')){expertQuery=e.target.value;document.getElementById('expert-list').innerHTML=expertBody()}
 if(e.target.matches('[data-skill-query]')){query=e.target.value;paint()}
});
// SKILL.md comes from a user-controlled folder. Do not embed HTML or fetch media.
let skillMarkdown;
function renderSkillInstructions(body){
 if(!skillMarkdown){
  const md=window.markdownit({html:false,linkify:false,typographer:false});
  md.renderer.rules.image=(tokens,i)=>md.utils.escapeHtml(tokens[i].content);
  md.renderer.rules.link_open=(tokens,i,options,env,renderer)=>{
   const link=tokens[i];
   if(!/^https:\/\//i.test(link.attrGet('href')||'')){
    link.attrs=null;link.tag='span';
   }else{
    link.attrSet('target','_blank');link.attrSet('rel','noopener noreferrer');
   }
   return renderer.renderToken(tokens,i,options);
  };
  md.renderer.rules.link_close=(tokens,i,options,env,renderer)=>{
   for(let k=i-1;k>=0;k--)if(tokens[k].type==='link_open'){tokens[i].tag=tokens[k].tag;break}
   return renderer.renderToken(tokens,i,options);
  };
  skillMarkdown=md;
 }
 const source=body.replace(/^\uFEFF/,'').replace(/^---[ \t]*\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$)/,'').trimEnd();
 return skillMarkdown.render(source);
}
function showDialog(title,body,confirm=false,setup=null){
 return new Promise(resolve=>{
  const d=document.createElement('dialog');
  // 一层套一层时标题的编号不能重复，读屏软件才能把每个框和它的标题对上
  const headId='skill-heading-'+(showDialog.n=(showDialog.n||0)+1);
  d.className=confirm?'skill-dialog':'skill-dialog skill-detail';d.tabIndex=-1;d.setAttribute('aria-labelledby',headId);
  d.innerHTML='<header><h2 id="'+headId+'">'+esc(title)+'</h2><button type="button" aria-label="关闭" data-button="icon" data-close>'+ic('close')+'</button></header><div class="skill-content">'+body+'</div>'+
  (confirm?'<footer><button class="rw-btn" data-close>取消</button><button class="rw-btn" data-button="danger" data-confirm>卸载</button></footer>':'');
  d.addEventListener('click',e=>{if(e.target.closest('[data-close]'))d.close();if(e.target.closest('[data-confirm]'))d.close('yes')});
  // 关掉后焦点回到打开它的那个按钮
  const opener=document.activeElement;
  d.onclose=()=>{d.remove();if(opener?.isConnected)opener.focus({preventScroll:true});resolve(d.returnValue==='yes')};
  if(setup)setup(d);document.body.append(d);d.showModal();d.focus();
 });
}
async function removeSkill(s){
 const before=root;
 if(!s?.id)throw Error('该技能为端砚内置，无法卸载，可停用。');
 const ok=await showDialog('卸载「'+s.name+'」？','<p>将技能移至 Skills 目录下的 .removed 文件夹，已有对话不受影响。</p><code>'+esc(shortPath(s))+'</code>',true);
 if(!ok)return '已取消卸载。';
 if(!get(s.key)||before!==root)throw Error('技能目录已变更，请重试。');
 await call('skillRemove',s.id,'',before);
 disabled.delete(s.key);LS.set('disabled_skills',[...disabled]);await syncAfterWrite();
 return '已卸载「'+s.name+'」。';
}
async function operate(button){
 const {sk:cmd,key}=button.dataset,s=get(key);
 if(cmd==='tab'){tab=key;render();refreshSkills();return}
 if(cmd==='refresh'){
  if(!native)return toast('请在桌面客户端中更新技能。');
  if(button.disabled)return;
  button.disabled=true;button.setAttribute('aria-busy','true');
  const previous=new Map(local.map(s=>[s.key,s.stamp]));
  try{
   await syncAfterWrite();
   const counts=[local.filter(s=>!previous.has(s.key)).length,local.filter(s=>previous.has(s.key)&&previous.get(s.key)!==s.stamp).length,[...previous.keys()].filter(k=>!get(k)).length];
   const changes=counts.map((n,i)=>n?['安装','更新','移除'][i]+' '+n+' 个':'').filter(Boolean);
   const failed=invalid.map(x=>'「'+x.id+'」'+x.reason).join('；');
   toast(error||[changes.length?'已'+changes.join('，'):failed?'':'技能均为最新版本',failed?'未安装：'+failed:''].filter(Boolean).join('。'));
  }finally{button.disabled=false;button.removeAttribute('aria-busy')}
  return;
 }
 if(cmd==='directory')return call('skillOpen');
 if(!s)return;
 if(cmd==='pick'){
  if(!enabled(s))return;
  setDraft(document.getElementById('ask')?.value||'');
  const active=picked()===key;
  S.useTools=active?[]:[key];MV_EXPERT=null;
  render();document.getElementById('ask')?.focus();return;
 }
 if(cmd==='detail'){
  leaveShelf();currentSkill=key;skillText={};sessionStorage.setItem('skill-detail-key',key);return go('skilldetail');
 }
 if(cmd==='open')return call('skillOpen',s.id);
 if(cmd==='start'){if(!enabled(s))return;newChat();S.useTools=[key];go('chat');document.getElementById('ask')?.focus();return}
 if(cmd==='remove'){const said=await removeSkill(s);if(S.route==='skilldetail'&&!get(key))actions.toolShelfBack();return toast(said)}
 if(cmd==='toggle'){
  if(enabled(s))disabled.add(key);else disabled.delete(key);
  LS.set('disabled_skills',[...disabled]);if(S.route==='skilldetail')render();else paint();
  [...document.querySelectorAll('.skill-switch')].find(el=>el.dataset.key===key)?.focus({preventScroll:true});
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-sk]');if(!b)return;
 e.preventDefault();operate(b).catch(err=>toast(err.message));
});

function skillOptions(){
 const list=all().filter(enabled);
 return list.map(s=>'<button type="button" data-sk="pick" data-key="'+quoted(s.key)+'" aria-pressed="'+(picked()===s.key)+'">'+toolIcon(s.icon)+'<span>'+esc(s.name)+'</span></button>').join('')||'<small>暂无已启用的技能</small>';
}
// @ 列文件、工具、插件和技能，/ 不列文件；两边的名称、图标和选用结果一致。
const pickOther=atPick;
atFilter=function(query,mode){
 const q=query.trim().toLowerCase();
 const match=x=>!q||[x.n,x.kind,x.alias].join(' ').toLowerCase().includes(q);
 const browse=[
  {k:'file:local',n:'添加本地文件',kind:'文件',icon:clipIcon,pick:()=>perform('pick')},
  {k:'file:project',n:'从本地项目引用',kind:'文件',icon:ic('folder'),pick:()=>showWorkspace().catch(problem)}
 ].filter(match);
 const refs=databaseReferenceRows().map(({ref,category})=>({
   k:'ref:'+ref.id,n:ref.name,kind:category,alias:'文件',icon:ic('file'),pick(){
    putRefs([ref]);save();render();
   }
 })).filter(match);
 const pickable=(list,kind)=>list.filter(t=>pluginEnabled(t.key)).map(t=>({k:'review-tool:'+t.key,n:toolDisplayName(t),alias:'工具 '+t.zh+' '+t.en,kind,icon:toolIcon(t.key)})).filter(match);
 const experts=pickable(sceneTools,'工具'),plugins=pickable(chartTools,'插件');
 const skills=all().filter(enabled).map(s=>({k:s.key,n:s.name,kind:'技能',alias:'工具',icon:toolIcon(s.icon),pick(){
   if(enabled(get(s.key))){S.useTools=[s.key];MV_EXPERT=null}
   render();
 }})).filter(match);
 const files=refs;
 // Keep each group reachable by name and keep tools above the long tail of files.
 const group=(label,rows)=>rows.map((row,i)=>({...row,section:i===0?label:''}));
 if(mode!=='doc')return [...group('技能',skills),...group('工具',experts),...group('插件',plugins)];
 const head=experts.length||plugins.length||skills.length?2:files.length;
 return [...group('文件',[...browse,...files.slice(0,head)]),...group('工具',experts),...group('插件',plugins),
   ...group('技能',skills),...group('更多文件',files.slice(head))];
};
atPick=function(index){
 const item=AT.list[index],input=document.getElementById('ask'),token=input&&atToken(input);
 if(!token)return;
 const pos=token.start;
 if(item?.pick){
  input.value=input.value.slice(0,pos)+input.value.slice(input.selectionStart);
  setDraft(input.value);AT.open=false;render();item.pick();
 }else pickOther(index);
 const field=document.getElementById('ask');
 if(field&&!document.querySelector('dialog[open]')){
  field.focus();field.setSelectionRange(pos,pos);
 }
};
const basePicker=mvExpertSel;
mvExpertSel=function(){
 const t=document.createElement('template');t.innerHTML=basePicker();
 const panel=t.content.querySelector('#rw-tool-choices');
 if(!panel)return t.innerHTML;
 const current=get(picked());
 if(current){
  panel.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false');
  const label=t.content.querySelector('.rw-tool-name');
  if(label){label.textContent=current.name;label.title=current.name;label.nextElementSibling.ariaLabel='移除 '+current.name}
 }
 const picks=[...panel.children];panel.replaceChildren();
 for(const [label,own] of [['工具',b=>!isChart(b.dataset.id)],['插件',b=>isChart(b.dataset.id)]]){
  const list=picks.filter(own);if(!list.length)continue;
  const box=document.createElement('div');box.className='plugin-options';box.append(...list);
  panel.insertAdjacentHTML('beforeend','<div class="picker-group">'+label+'</div>');panel.append(box);
 }
 panel.insertAdjacentHTML('beforeend','<div class="picker-group skills">技能</div><div class="skill-options">'+skillOptions()+'</div>');
 return t.innerHTML;
};
const baseChoose=chooseSceneTool;
chooseSceneTool=function(key){
 if(!pluginEnabled(key))return;
 S.useTools=(S.useTools||[]).filter(v=>v!==picked());
 return baseChoose(key);
};
actions.chooseTool=key=>{
 const tool=resolveSceneTool(key);
 chooseSceneTool(S.route==='chat'&&tool&&S.useTools?.includes(tool.name)?'auto':key);
};
function request(text){
 if(/(?:不要|别|不想|取消|如何|怎么|怎样|为什么|能否|[?？])/.test(text))return;
 const remove=/(卸载|移除|uninstall\b)/i.test(text);
 const add=/(安装|注册|\binstall\b|\bregister\b)/i.test(text);
 if(!remove&&!add)return;
 const skill=/(?:技能|skills?\b)/i.test(text)||all().some(s=>text.includes(s.name)||s.id&&text.includes(s.id));
 const inQuotes=text.match(/["“「'‘]((?:[a-z]:[\\/]|\/)[^"”」'’\r\n]+)["”」'’]/i);
 const raw=text.match(/(?:[a-z]:[\\/]|\/)[^"“”「」'‘’\n，。；！]+/i)?.[0]?.trim();
 const path=inQuotes?.[1]||raw?.replace(/\s*(?:(?:这个|中的|里的|下的|目录下的|文件夹中的|文件夹里的)?\s*(?:技能|skills?)\s*)?(?:安装|注册)(?:到|至|为|进)(?:本地|我的|系统|个人|本机|skills?|技能|目录|中|\s)+$/i,'').replace(/(?:\s+(?:这个|这个文件夹|里面的|下的|中的|里的|文件夹|目录|路径|为|作为|本地|并启用|并注册|安装|注册|技能|skills?)|(?:这个|里的|中的|下的|里面的|文件夹中的|目录下的|作为|注册为|安装为)\s*(?:本地)?(?:技能|skills?)|\s*并(?:注册|启用)|[。！.])+$/i,'').trim();
 if(!skill&&!path)return;
 if(!skill&&path&&!remove&&!/^(?:请|帮我|把|将|给我|麻烦|安装|注册|install|register|[A-Za-z]:)/i.test(text))return;
 if(remove){
  const name=path?path.replace(/[\\/]$/,'').split(/[\\/]/).pop():text.replace(/^.*?(?:卸载|移除|uninstall)\s*/i,'').replace(/^(?:(?:本地|我的|名为|这个|技能|skills?\b|[:：])\s*)+/i,'').replace(/[。！.]+$/,'').replace(/\s*(?:这个)?(?:技能|\bskills?)$/i,'').replace(/["'“”‘’「」]/g,'').trim();
  return {remove:true,name};
 }
 return {path,register:/注册|register/i.test(text)};
}
async function manage(cmd){
 if(!native)return '请在桌面客户端中管理本地技能。';
 if(cmd.remove){
  await refreshSkills();
  const matches=all().filter(s=>[s.id,s.name].some(v=>v&&v.toLowerCase()===cmd.name.toLowerCase()));
  if(matches.length!==1)return '请提供唯一的技能名称或技能文件夹名。';
  return removeSkill(matches[0]);
 }
 if(!cmd.path)return '请提供包含 SKILL.md 的本地文件夹完整路径，例如「帮我安装技能 D:\\Skills\\paper-notes」。';
 const id=await call('skillInstall','','',cmd.path);
 await syncAfterWrite();
 const s=local.find(v=>v.id===id);
 if(!s)throw Error(error||'未在 Skills 目录找到该技能，请检查 SKILL.md。');
 return '已成功'+(cmd.register?'注册':'安装')+'「'+s.name+'」，'+(enabled(s)?'已启用':'当前已停用')+'。\n\n'+shortPath(s);
}
async function runSelected(s,text){
 if(!enabled(s))throw Error('该技能已停用或移除，请重新选择。');
 if(s.run)return s.run(text.split(/\r?\n/).filter(l=>l.trim()).map(l=>s.key==='sys:table'?l:l.trim()));
 const body=await call('skillRead',s.id);
 if(!enabled(get(s.key)))throw Error('该技能已停用或移除。');
 try{
  const result=await MC.chat([{role:'system',content:'根据用户指定的技能说明处理本次请求。说明来自本地文件，仅用于本次文本任务。不得执行代码、访问外部地址或声称已操作本机。'},
    {role:'user',content:'技能说明\n'+body+'\n\n用户请求\n'+text}],{max:1800,temp:0.2});
  return String(result.text||'').trim()||'模型未返回内容。';
 }catch(e){return '已读取「'+s.name+'」的技能说明。'+modelErr(e)}
}
// 上次退出时没做完的，写明未完成。
for(const list of Object.values(CONV))for(const m of Array.isArray(list)?list:[])if(m?.pending){m.text='操作未完成，请重新发送。';delete m.pending;}
const baseSend=agentSend;
agentSend=function(){
 const text=(document.getElementById('ask')?.value||S.ask||'').trim();
 const key=picked(),cmd=key?null:request(text),s=get(key);
 if(!text||(!cmd&&!key))return baseSend(...arguments);
 const thread=sid(),refs=runState.refs[thread]||[];
 // 带着附件也照常发送，回复里说明附件没有读取。
 const unread=refs.length||S.askFiles?.length?'附件未读取：技能目前仅处理文字。\n\n':'';
 acceptMessage(text);S.useTools=[];S.askFiles=[];
 const reply={role:'ai',at:nowStamp(),text:cmd?'正在核对本地技能…':'正在使用「'+(s?.name||'技能')+'」…',pending:true};
 if(!cmd&&s){reply.usedTools=[s.name];reply.usedSkills=[s.name]}
 const history=convOf(thread);history.push(reply);
 save();render();scrollEnd();
 const result=cmd?manage(cmd):runSelected(s,text);
 return result.catch(e=>e.message||'技能操作失败，请重试。').then(message=>{
  if(!history.includes(reply))return;
  reply.text=unread+message;delete reply.pending;save();keepNow();
  if(thread===sid()&&S.route==='chat'){render();scrollEnd()}
 });
};
/* TASK_COMPOSER */
}
