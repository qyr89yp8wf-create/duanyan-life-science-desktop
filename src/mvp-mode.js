/* 桌面版的导航、侧栏历史和示例批次。 */
const MV_IC={
  sched:'M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17zM12 7.5v5l3.3 1.9',
  batch:'M8.5 5H7.500A2.5 2.5 0 0 0 5 7.500V18a2.5 2.5 0 0 0 2.5 2.5h9A2.5 2.5 0 0 0 19 18V7.500A2.5 2.5 0 0 0 16.5 5h-1M9.500 3.500h5a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1v-2a1 1 0 0 1 1-1zM8.500 14l2.300 2.300 4.700-4.800',
  key:'M15.4 4.9a3.6 3.6 0 1 1 0 7.2 3.6 3.6 0 0 1 0-7.2M12.6 11.3 5 18.9M8.1 15.8l2 2M6.1 17.8l1.7 1.7',
  down:'M7 10l5 5 5-5'
};
function mvSvg(d,n){
 return '<svg width="'+(n||16)+'" height="'+(n||16)+'" viewBox="0 0 24 24" fill="none"'
  +' aria-hidden="true" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"'
  +' stroke-linejoin="round"><path d="'+d+'"/></svg>';
}
/* 皮肤：石墨。只换 token，logo 和结构一个字都不动。 */
document.documentElement.setAttribute('data-mvp-skin','graphite');

{
  const pick=(k,n)=>{
    for(const g of NAV){const r=g[2].find(x=>x[0]===k);if(r)return n?[r[0],n,r[2],r[3]]:r}
    return null;
  };
  const A=[['researchdesk','工作台','M3 3h8v8H3zM14 3h7v5h-7zM14 11h7v10h-7zM3 14h8v7H3z','工作台'],pick('chat','新建对话'),['tasklist','定时任务','M12 3.5a8.5 8.5 0 1 0 0 17a8.500 8.5 0 0 0 0-17zM12 7.5V12l3 2','定时任务']].filter(Boolean);
  NAVNAME.tasklist='定时任务';NAV_ROUTE.tasklist=1;
  const C=[pick('data'),pick('shelf','工具')].filter(Boolean);
  NAV.length=0;
  NAV.push(['A','研究',A],['B','',[]],['C','资源',C]);
  
  NAVNAME.batchdetail='批量任务';

  NAV_PARENT.batchdetail='batchjobs';
  /* 完整版里定时任务挂在工作台底下，所以侧栏会把工作台也标成当前页。
     MVP 里它是独立入口，解掉这个父子关系。 */
  delete NAV_PARENT.schedules;delete NAV_PARENT.schedulenew;
  NAV_PARENT.batchdetail='researchdesk';
  
}

/* 当前选中的工具；选择器由 scene-tools.js 提供。 */
let MV_EXPERT=null;
let mvExpertSel=()=>'';
researchAgentTag=function(){return mvExpertSel()};

const mvOriginalHist=researchHistoryList;
researchHistoryList=function(){
  mvOriginalHist();
  
  paintChatGroups();
};

const MV_DIR={};                       /* id → 方向，MVP 专用的覆盖 */
/* 定时任务那几条模板写的是「课题」，MVP 里没有课题这个东西，改成方向。
   只换词，页面本身还是完整版那一页。 */
/* 五组内置示例对话各属于哪个方向 */
const MV_DEMO_CHATS=['darkvirome','darkvirome','vcell','resist','sleep'];
function mvFixScheduleCopy(){
 const sw=t=>String(t||'').replace(/课题进展/g,'研究进展').replace(/课题相关/g,'方向相关')
   .replace(/课题文献库/g,'方向文献库').replace(/课题/g,'方向');
 try{
  if(typeof ST_TEMPLATES!=='undefined')ST_TEMPLATES.forEach(t=>{t[1]=sw(t[1]);t[2]=sw(t[2])});
  (ST.items||[]).forEach(t=>{if(t.example){t.name=sw(t.name);t.content=sw(t.content);
    t.sources=sw(t.sources)}});
 }catch(e){}
}
function mvSeedDemo(){
 if(mvSeedDemo.done)return;mvSeedDemo.done=1;
 try{
  if(typeof stLoad==='function')stLoad();
  /* 四条示例定时任务分到四个方向上，省得筛选看起来没反应 */
  const dirs=['protein','darkvirome','vcell','sleep'];
  (ST.items||[]).forEach((t,i)=>{if(t.example)MV_DIR[t.id]=dirs[i%dirs.length]});
  mvFixScheduleCopy();
 }catch(e){}
}

let MV_BATCH=[
 {id:'b1',n:'R5 候选 ΔTm 打分',k:'protein',st:'running',tool:'ΔΔG 预测',
  all:240,done:184,fail:3,at:'今天 09:40',from:'用实测数据训一个 ΔTm 打分器',
  note:'对 R5 的候选逐条打分，结果写回候选库',why:'打分服务响应超时'},
 {id:'b2',n:'Barnase 界面残基扫描',k:'protein',st:'done',tool:'结构预测',
  all:96,done:96,fail:0,at:'昨天 14:05',from:'结合界面上哪几个残基最保守',
  note:'界面上每个位点各跑一次'},
 {id:'b3',n:'同源序列批量检索',k:'protein',st:'queued',tool:'同源检索',
  all:48,done:0,fail:0,at:'今天 11:20',from:'检索同源序列',
  note:'48 条序列各查一次同源'},
 {id:'b5',n:'K562 扰动预测对基线',k:'vcell',st:'partial',tool:'虚拟细胞',
  all:320,done:296,fail:24,at:'11-25 10:31',from:'这个扰动的预测和 mean baseline 比怎么样',
  note:'24 条缺对照，未产出结果'}
];
function mvBatchBy(id){return MV_BATCH.find(b=>b.id===id)}
