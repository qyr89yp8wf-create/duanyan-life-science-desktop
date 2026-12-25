/* Global navigation groups and settings routes. */
Object.assign(NAV_PARENT,{shared:'projects',sharednew:'projects',shareddetail:'projects',me:'settings',set:'shelf',files:'materials',chats:'chat',project:'projects',pw:'projects'});
Object.assign(NAVNAME,{projects:'课题项目',shared:'共享课题',dsets:'数据集',mdl:'模型制备',tools:'我的工具',data:'数据库',materials:'资料空间',devices:'设备管理',schedules:'定时任务',shelf:'科研工具',data:'公共数据库',settings:'设置'});
/* 返回键上的名字要用这一版的词：全站说「课题」「资料空间」，别留下旧版的「项目」「文件管理」 */
Object.assign(BACKNAME,{projects:'课题项目',settings:'设置',project:'课题',files:'资料空间',materials:'资料空间',lab:'实验管理',devices:'设备管理',schedules:'定时任务'});
NAV_ROUTE.settings=NAV_ROUTE.me=NAV_ROUTE.set=1;

function settingsLayout(current,content){
 const items=[['settings','常规设置'],['set','模型服务接入']];
 const template=document.createElement('template');template.innerHTML=content;
 const page=template.content.querySelector('.page');
 const heading=page.querySelector('h1'),header=heading?.closest('.pg-hd,.rw-head');
 heading?.remove();
 if(header){
   if(header.textContent.trim()||header.querySelector('button,a'))header.className='settings-section-tools';
   else header.remove();
 }
 const body=document.createElement('div');body.className='settings-content';
 if(page.classList.contains('me'))body.classList.add('me');
 body.append(...page.childNodes);page.append(body);
 for(const el of body.querySelectorAll('button')){
   if(el.matches('[data-act=msnew],[data-mvnewkey]')){
     el.classList.add('btn','btn-pri');el.dataset.button='primary';
   }else if(current==='settings'&&el.matches('.me-l,.lnk,.btn,.desk-action')){
     el.classList.remove('lnk','btn-pri','btn-gh');el.classList.add('btn');el.dataset.button='secondary';
   }else if(el.matches('.alnk,.lnk,.ms-act'))el.dataset.button='text';
 }
 page.className='page settings-layout'+(' rw-page');
 page.insertAdjacentHTML('afterbegin','<header class="settings-title '+('rw-head')+'"><div><h1>系统设置</h1></div></header>'+
  '<nav class="settings-menu db-tabs is-flat" aria-label="设置分类">'+
  items.map(([route,name])=>`<a class="db-tab${route===current?' on':''}" href="#${route}" data-go="${route}"${route===current?' aria-current="page"':''}>${name}</a>`).join('')+'</nav>');
 return template.innerHTML;
}
const navigationGeneralSettings=V.me;
V.me=V.settings=()=>settingsLayout('settings',navigationGeneralSettings());
const navigationModelSettings=V.set;
V.set=()=>settingsLayout('set',navigationModelSettings());
const navigationOriginalPaint=paintNav;
paintNav=function(force){
 navigationOriginalPaint(force);
 document.querySelectorAll('#side .nav[data-navid], #side .acct-b').forEach(b=>{
  const label=b.querySelector('.nav-tx')?.textContent.trim()||b.getAttribute('aria-label')||b.textContent.trim();
  b.setAttribute('aria-label',label);b.removeAttribute('title');
 });
};

/* 导航栏常驻。
   这里原先有一段：进科研对话、定时任务这些三栏页面就自动折起侧栏，离开再展开。
   折叠是用户自己的选择（侧栏右上角那个按钮），页面不替他决定——
   自动折起会让同一个导航在不同页面忽宽忽窄，人要先找导航在哪，才能开始找页面。 */

/* 点已经选中的筛选胶囊 / 页签：状态不会变，不该触发整页重绘（会闪）。捕获阶段直接拦下。
   对话与课题页里的胶囊是多选开关，不在此列。 */
document.addEventListener('click',e=>{
 if(['chat'].includes(S.route))return;
 const t=e.target&&e.target.closest&&e.target.closest('#view .pill.is-on,#view .pill.on,#view [role="tab"][aria-selected="true"],#view .seg-i.on');
 if(!t||t.closest('form,dialog'))return;
 e.stopPropagation();e.preventDefault();
},true);

/* 父级表里留着几个已经并掉的旧路由名（task→tasks、viewer→models、admin→account…）。
   以前返回优先走历史，这些死链被掩盖着；现在返回优先走父级，它们就会让返回失效。
   启动时顺着 ROUTE_MOVED（go() 用的同一张并表）解析一次，表里就只剩真存在的页面。 */
(function(){
 if(typeof ROUTE_MOVED==='undefined'||typeof V==='undefined')return;
 const fix=m=>{if(!m)return;
  for(const k of Object.keys(m)){let v=m[k];
   for(let i=0;i<4&&v&&!V[v]&&ROUTE_MOVED[v];i++)v=ROUTE_MOVED[v];
   if(v&&V[v])m[k]=v}};
 if(typeof BACK_PARENT!=='undefined')fix(BACK_PARENT);
 if(typeof NAV_PARENT!=='undefined')fix(NAV_PARENT);
})();
