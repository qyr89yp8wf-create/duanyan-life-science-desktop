function rhIcon(kind){
 const paths={calendar:'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2M7 14h3M14 14h3M7 18h3',layers:'m12 3 10 5-10 5L2 8l10-5zm-10 9 10 5 10-5M2 16l10 5 10-5',goal:'M12 2v3M12 19v3M2 12h3M19 12h3M19 12a7 7 0 1 1-14 0 7 7 0 0 1 14 0zm-4 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',chart:'M4 20V10M9 20V4M14 20v-7M19 20V7',search:'M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',check:'M8 12l3 3 5-6M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',play:'M10 8.5v7l5.5-3.5zM21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',bell:'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4',book:'M12 5C8 2 4 2 2 3v17c3-1 6-1 10 2 4-3 7-3 10-2V3c-2-1-6-1-10 2v17',message:'M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z',protein:'M8 6l8 12M8 18 16 6M8 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0zm14 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM8 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zm14 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0z'};
 return paths[kind]?'<svg class="rh-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[kind]+'"/></svg>':'';
}
const literatureBrief=`你是我的科研文献助理。请每周执行一次文献检索，关注指定领域的新研究，并用中文撰写周报。

【研究范围】
- 核心主题：[例如：单细胞多组学在肿瘤免疫微环境中的应用]
- 重点关注：[具体科学问题、技术方法、疾病或应用场景]
- 排除内容：[不感兴趣的方向]
- 我的背景：[专业方向及熟悉程度]
- 我的用途：[选题 / 实验设计 / 方法跟踪 / 产品研发]

【时间与检索】
1. 首次运行检索过去 7 天；后续从上次成功检索的截止时间开始，适度重叠时间窗口，避免遗漏。
2. 根据主题选择适合的数据源，如 PubMed、Europe PMC、期刊官网、bioRxiv、medRxiv、arXiv、OpenAlex、Semantic Scholar；仅使用实际可访问的来源。
3. 使用主题词、英文同义词和相关技术名称进行检索。列出实际使用的数据源、检索式及时间范围。
4. 区分首次公开日期、期刊发表日期和数据库收录日期：
   - 本周新研究：首次公开时间在本次窗口内；
   - 更新研究：已有预印本的新版本或正式发表；
   - 补充发现：本周检索到但更早公开的相关研究。
5. 按 DOI、预印本编号及标题去重；同一研究的预印本与期刊版本合并关联。若能读取历史周报，避免重复推荐；若不能，明确说明。
6. 不得编造文献、链接、日期或研究结果。来源不可访问时说明覆盖缺口。

【筛选标准】
优先考虑：
- 与我的核心问题直接相关；
- 有明确的方法、数据或实验证据；
- 提供实质性新发现、新方法，或能改变现有判断；
- 对我的研究或工作具有具体参考价值。

不要仅根据期刊影响力或引用量筛选。新论文引用少不构成降级理由。
每周精选最多 5 篇深入解读，另列最多 10 篇值得关注的研究。
没有足够高质量结果时少列，不为凑数纳入低相关论文。
综述、评论与原创研究分开标注。

【每篇精选论文的解读】
1. 基本信息：标题、作者、期刊或平台、日期、DOI 或原文链接。
2. 研究状态：预印本 / 已经同行评审；原创研究 / 综述等。
3. 一句话结论：这篇研究最值得关注的发现是什么？
4. 研究问题：它试图解决什么问题？
5. 方法与证据：使用了什么数据、样本、实验或分析方法？关键结果是什么？
6. 新意：相较于已有研究具体推进了什么？若判断依赖既有文献，附来源。
7. 局限：样本、对照、偏差、泛化能力或验证方面有哪些不足？
8. 对我的价值：与我的关注方向如何关联，有什么可借鉴的方法或后续问题？
9. 阅读建议：精读 / 浏览 / 暂存，并给出理由。

尽量获取全文后解读。只能获取摘要时，显著标注“基于摘要”，不推断未见到的实验细节。
明确区分作者结论、证据支持的结论和你的推测。
关键定量结果注明实验背景；无法确认的数据不填写。

【周报格式】
一、本周概览
用 3—5 条概括最值得关注的进展；证据不足时不强行归纳趋势。

二、精选论文解读
按与我关注方向的相关性排序，依次解读。

三、其他值得关注的论文
用表格列出标题、日期、研究类型、关注理由和链接。

四、对我工作的启发
提出最多 3 条有依据、可行动的建议，并关联具体论文。

五、检索记录与覆盖限制
列出检索时间范围、实际数据源、检索式、筛选情况，以及全文获取和历史去重的限制。

中文输出，保留必要的英文术语。优先保证准确性和相关性，避免宣传式评价。`;
const watchSession='example-weekly-literature',watchId='PLAN-LIT-WEEKLY';
const watchScope='单细胞多组学在肿瘤免疫微环境中的应用；关注空间定位与细胞互作，排除纯算法评测。面向熟悉单细胞分析的产品研发人员，用于方法跟踪。';
const watchPlans=()=>Object.values(runState.plans).filter(p=>p.researchSchedule);
// 旧版本留下的记录没有存指令和报告：有逐条结果的照原来的详情页看，什么内容都没有的不列出来。
const isOldWatch=r=>!r.snapshot&&!r.watchReport;
const isWatchRun=r=>!!r&&!!r.plan&&r.source==='定时执行'&&!r.batch&&(!isOldWatch(r)||!!r.artifact||count(r,'完成')+count(r,'失败')>0);
const watchRuns=p=>runs().filter(r=>r.plan===p.id&&isWatchRun(r)).sort((a,b)=>b.at-a.at);
const watchActive=p=>watchRuns(p).find(r=>r.state==='运行中');
// 有新内容的结果和失败的执行要提醒；没有新内容、跳过和停止的只留记录。
const watchUnread=r=>isWatchRun(r)&&!!r.snapshot&&(r.state==='已完成'&&r.fresh||r.state==='失败')&&!noticeIsRead(r);
const planExpired=p=>!!p.until&&watchDate(Date.now())>p.until;
// 截止日之后不再有下一次：越过有效期就没有时间可给
const planNext=(p,from)=>{const at=stNext(p,from);return at&&(!p.until||watchDate(at)<=p.until)?at:0;};
const planState=p=>p.enabled?'已启用':planExpired(p)?'已到期':'已暂停';
const watchClock=p=>!p.enabled?planState(p):p.next?stamp(p.next):'没有下次执行';
const watchDate=t=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(t);
function ensureWatchThread(p){
  p.session ||= 'chat-'+p.id;
  if(!SESSIONS.some(x=>x.id===p.session))SESSIONS.unshift({id:p.session,title:p.name,at:nowStamp()});
  if(!CONV[p.session]?.length)CONV[p.session]=[
    {role:'me',text:p.content},
    {role:'ai',text:'已创建「'+p.name+'」，执行时间为'+stPlan(p)+'（北京时间）。后续结果会更新在这条对话中。',cards:[{t:'watchCard',id:uid('card'),plan:p.id}]}
  ];
}
// 一次执行 = 一条记录：先建「运行中」，逐步推进，跑完再写结果。记录里存下当时的名称、范围和指令，计划以后再改也不影响。
const watchPace=1100;
const isLiteraturePlan=p=>p.id===watchId&&p.content===literatureBrief&&p.scope===watchScope;
const watchStepNames=example=>example?['确认检索范围','检索本地文献快照','核对历史记录','写出周报']:['读取执行指令','记录本次执行'];
function watchReportOf(r,p){
  // 检索范围从上一次成功的执行算起，跳过、停止和失败的不算，中间才不会漏。
  const prior=runs().find(x=>x!==r&&x.plan===r.plan&&isWatchRun(x)&&x.state==='已完成'&&x.at<r.at);
  const start=prior?prior.at-86400000:r.at-7*86400000,window=watchDate(start)+' 至 '+watchDate(r.at);
  const example=isLiteraturePlan({...r.snapshot,id:p.id});
  const known=example&&runs().some(x=>x!==r&&x.plan===r.plan&&x.paperId==='34450029');
  const report=example?[
    ['本周概览','本轮检查本地文献快照 1 条。本周新研究 0 条，更新研究 0 条，'+(known?'历史已收录 1 条。':'补充发现 1 条。')+'窗口内缺少新增证据，暂不归纳趋势。'],
    ['精选论文解读','本轮没有满足本周精选条件的记录。'],
    ['其他值得关注的论文',known?'历史周报已收录该研究，本期略过。':'补充发现 · 基于摘要\nSpatially organized multicellular immune hubs in human colorectal cancer\nKarin Pelka 等 · Cell · 同行评审原创研究 · 在线发表于 2021-08-26，刊期 2021-09-02。\n研究结合单细胞转录与空间定位，报告了结直肠癌中免疫细胞与邻近细胞的空间组织。适合浏览其多模态证据组织方式。\nhttps://pubmed.ncbi.nlm.nih.gov/34450029/'],
    ['对我工作的启发',known?'本轮没有新增的证据支持新的建议。':'设计细胞互作结果页时，可将转录关联和空间共定位分列，让读者回查各自证据。此为产品建议，依据为上述 Pelka 等研究。'],
    ['检索记录与覆盖限制',window+'（北京时间）。本地 PubMed 摘要快照按 single-cell、colorectal、immune 匹配，按 PMID / DOI 核对历史。首次公开日与收录日未核实。未执行实时数据库检索，预印本与其他来源未覆盖。']
  ]:[['执行指令',r.snapshot.content],['输入范围',r.snapshot.scope||'未单独指定，以执行指令为准'],['执行记录',window+' · 已在本机记录触发。自定义指令暂不生成分析结果。']];
  return {report,example,known,window};
}
const watchMessage=r=>(CONV[r.session]||[]).find(m=>m.role==='ai'&&m.cards?.some(c=>c.t==='watchResult'&&c.run===r.id));
function watchStart(p,trigger,{due=null,at=Date.now(),instant=false}={}){
  if(watchActive(p))return null;
  const snapshot={name:p.name,scope:p.scope,content:p.content};
  const r=record({name:p.name,source:'定时执行',session:p.session,plan:p.id,state:'运行中',at,scope:p.scope,entries:[{name:'执行记录',status:'等待',version:'v1'}]});
  Object.assign(r,{trigger,due,snapshot,steps:watchStepNames(isLiteraturePlan(p)),step:0});
  if(p.session&&CONV[p.session]?.length)CONV[p.session].push({role:'ai',at:nowStamp(),watch:true,text:'正在执行「'+p.name+'」。',cards:[{t:'watchResult',id:uid('card'),run:r.id}]});
  if(instant)return watchFinish(r,p,at);
  save();keepNow();setTimeout(()=>watchAdvance(r),watchPace);
  return r;
}
function watchAdvance(r){
  if(r.state!=='运行中'||!runs().includes(r))return;
  r.step++;
  if(r.step>=r.steps.length){watchFinish(r,getPlan(r.plan)||{id:r.plan});watchChanged(r);return;}
  save();
  document.querySelectorAll('[data-watch-live="'+CSS.escape(r.id)+'"]').forEach(el=>{el.innerHTML=watchProgress(r);});
  document.querySelectorAll('[data-watch-say="'+CSS.escape(r.id)+'"]').forEach(el=>{el.innerHTML=planStage(r);});
  setTimeout(()=>watchAdvance(r),watchPace);
}
function watchFinish(r,p,ended=Date.now()){
  const {report,example,known,window}=watchReportOf(r,p);
  Object.assign(r,{state:'已完成',ended,step:r.steps.length,watchReport:report,fresh:example&&!known,
    summary:example?(known?'没有新内容，历史周报已收录 1 条':'补充发现 1 条'):'已记录执行，暂不生成分析结果'});
  if(example)r.paperId='34450029';
  r.entries=[{name:example?'周报预览':'执行记录',status:'完成',version:'v1'}];
  r.artifact={file:(example?r.snapshot.name:'执行记录_'+r.snapshot.name)+'_'+watchDate(r.at)+'.md',body:report.map(([h,t])=>'## '+h+'\n\n'+t).join('\n\n')};
  const m=watchMessage(r);
  if(m){
    m.text=example?'本次'+r.snapshot.name+'已完成。'+report[0][1]:'已记录「'+r.snapshot.name+'」这次触发：'+window+'。自定义指令暂不生成分析结果，可以下载执行记录查看指令和时间。';
    m.cot={t:'cot',id:uid('cot'),open:false,set:1,steps:example?[
      {n:'确认检索范围',d:window,k:'ctx'},{n:'检索本地文献快照',d:'按 single-cell、colorectal、immune 匹配，命中 1 条',k:'search'},
      {n:'核对历史记录',d:known?'历史周报已收录，本期略过':'历史周报没有收录过',k:'check'},{n:'写出周报',d:r.artifact.file,k:'out'}]:
      [{n:'读取执行指令',d:'范围和指令共 '+r.snapshot.content.length+' 字',k:'ctx'},{n:'记录本次执行',d:r.artifact.file,k:'out'}]};
  }
  watchNotify(r);save();keepNow();return r;
}
function watchEnd(r,state,reason){
  Object.assign(r,{state,reason,ended:Date.now(),fresh:false});
  r.entries=[{name:'执行记录',status:state==='失败'?'失败':'已停止',version:'v1',reason}];
  const m=watchMessage(r);if(m)m.text='「'+r.snapshot.name+'」'+(state==='失败'?'没有执行完':'已停止')+'。'+reason+'。';
  if(state==='失败')watchNotify(r);
  save();keepNow();
}
// 错过的、和上一次撞上的，合并成一条记录，写清原因和次数。
function watchSkip(p,times,reason){
  if(!times.length)return;
  const r=record({name:p.name,source:'定时执行',session:p.session,plan:p.id,state:'已跳过',at:times.at(-1),scope:p.scope,entries:[]});
  Object.assign(r,{trigger:'定时触发',due:times[0],missed:times.length,reason,snapshot:{name:p.name,scope:p.scope,content:p.content},steps:[],step:0});
}
// 从下次执行时间算到现在，看错过了几次。刚到点的照常执行；错过更久的只补最近一次（7 天内），其余合并成一条跳过。
function watchCatchUp(p,now=Date.now()){
  if(!p.enabled)return false;
  if(!p.next){p.next=planNext(p,now);if(!p.next)p.enabled=false;return false;}
  if(p.next>now)return false;
  const due=[];
  for(let t=p.next;t&&t<=now&&due.length<800;t=planNext(p,t))due.push(t);
  p.next=planNext(p,now);if(!p.next)p.enabled=false;
  const last=due.pop();if(!last)return true;
  if(now-last>7*86400000)watchSkip(p,[...due,last],'超过 7 天，不再补跑');
  else if(watchActive(p))watchSkip(p,[...due,last],'上一次执行还没结束');
  else{
    if(due.length)watchSkip(p,due,'应用没有打开，只补跑最近一次');
    watchStart(p,due.length||now-last>90000?'补跑':'定时触发',{due:last});
  }
  return true;
}
function watchNotify(r){
  const session=liveThread(r.session)&&SESSIONS.find(x=>x.id===r.session);if(session)session.at=nowStamp();
}
// 执行结束后刷新正在看的页面，滚动位置不动；弹窗开着、正在输入时先不打断。
function watchRefresh(){
  const typing=document.activeElement?.matches?.('input,textarea,select')&&S.route!=='chat';
  if(document.querySelector('dialog[open]')||typing)return;
  const view=document.getElementById('view'),box=()=>view.querySelector('.page-scroll')||view,top=box().scrollTop,own=view.scrollTop;
  render();box().scrollTop=top;view.scrollTop=own;
}
function watchChanged(r){
  const watching=S.route==='runview'&&ui.run===r.id||S.route==='chat'&&S.sid===r.session;
  if(watching&&!document.hidden)markNoticeRead(r);
  save();watchRefresh();
  if(!watching)toast('「'+r.snapshot.name+'」'+(r.state==='已完成'?'已完成，'+r.summary:r.state+'，'+r.reason));
}
const watchLine=r=>r.state==='运行中'?'':r.state==='已跳过'?(r.missed>1?'跳过 '+r.missed+' 次，':'')+(r.reason||'没有记录原因'):r.state!=='已完成'&&r.reason||r.summary||r.reason||(isOldWatch(r)?runSummary(r):r.watchReport?.[0]?.[1].match(/补充发现 \d+ 条|历史已收录 \d+ 条/)?.[0]||r.watchReport?.[0]?.[1])||'';
const spanText=n=>n<60?n+' 秒':n<3600?Math.round(n/60)+' 分钟':Math.floor(n/3600)+' 小时'+(Math.round(n%3600/60)?' '+Math.round(n%3600/60)+' 分':'');
const watchTook=r=>r.ended&&r.state!=='已跳过'?spanText(Math.max(1,Math.round((r.ended-r.at)/1000))):'—';
function watchProgress(r){
  const n=r.steps.length,i=Math.min(r.step,n-1);
  return '<span class="watch-step">第 '+(i+1)+' / '+n+' 步 · '+esc(r.steps[i])+'</span><span class="run-bar" role="progressbar" aria-label="执行进度" aria-valuemin="0" aria-valuemax="'+n+'" aria-valuenow="'+r.step+'"><i style="width:'+(100*r.step/n).toFixed(0)+'%"></i></span>';
}
const watchLive=r=>'<div class="watch-live" data-watch-live="'+esc(r.id)+'">'+watchProgress(r)+'</div>';
CARD.watchResult=c=>{
  const r=getRun(c.run);if(!r)return hint('这次执行的记录已删除。');
  const running=r.state==='运行中',again=['失败','已停止'].includes(r.state)&&runState.plans[r.plan];
  return '<section class="rw-panel rw-run-card watch-chat-card" data-run-card="'+esc(r.id)+'"><header><strong>'+esc(r.artifact?.file||r.snapshot?.name||r.name)+'</strong>'+tag(r.state)+'</header>'+
    hint(r.trigger+' · '+stamp(r.at))+(running?watchLive(r):r.watchReport?'':hint(watchLine(r)))+
    '<footer class="rw-actions">'+(r.watchReport?btn('查看详情','run',r.id,'link')+btn(isLiteraturePlan({...r.snapshot,id:r.plan})?'下载结果':'下载执行记录','download',r.id,'link'):btn('查看详情','run',r.id,'link'))+
    (running?btn('停止','watchStop',r.id,'link'):again?btn('重新运行','watchAgain',r.id,'link'):'')+'</footer></section>';
};
function seedWatch(){
  const session=SESSIONS.find(item=>item.id===watchSession);
  if(runState.removedPlans?.includes(watchId))return;
  if(runState.watchSeeded&&session&&CONV[watchSession]?.some(m=>m.role==='ai'&&m.cards?.some(c=>c.t==='watchCard')))return;
  const previous=CONV[watchSession]||[];
  const p=runState.plans[watchId]??={id:watchId,researchSchedule:true,name:'肿瘤免疫微环境文献周报',content:literatureBrief,scope:watchScope,session:watchSession,period:'weekly',weekday:1,time:'09:00',zone:'Asia/Shanghai',enabled:true};
  p.next??=planNext(p);
  const r=watchRuns(p).at(-1)||watchStart(p,'定时触发',{due:p.next-7*86400000,at:p.next-7*86400000,instant:true});
  if(!session)SESSIONS.unshift({id:watchSession,title:'帮我做定时文件检索',at:nowStamp(),example:true});
  CONV[watchSession]=[{role:'me',text:literatureBrief},{role:'ai',text:'你给的研究范围还有占位项。要采用示例里的肿瘤免疫微环境主题吗？请确认重点、排除方向和用途。我建议每周一上午 9 点（北京时间）整理上一周的研究。'},
    {role:'me',text:watchScope+'就按每周一上午 9 点。'},
    {role:'ai',text:'已建好每周检索计划。首期看过去 7 天，以后从上次成功截止时间往前重叠 1 天。每期会把新研究、版本更新和补充发现分开，列明摘要与全文的覆盖情况。下面可以查看计划和首期周报。',cards:[{t:'watchCard',id:uid('card'),plan:p.id,run:r.id}]}];
  const seeded=CONV[watchSession];
  seeded.push(...previous.filter(m=>(m.text?.trim()||m.cards?.length)&&!seeded.some(item=>item.role===m.role&&item.text===m.text)));
  runState.watchSeeded=true;keepNow();save();
}
CARD.watchCard=c=>{const p=getPlan(c.plan);return p?'<section class="rw-panel rw-run-card watch-chat-card" data-run-card="'+esc(c.run||'')+'"><header><strong>'+esc(p.name)+'</strong>'+tag(p.enabled?'已启用':'已暂停')+'</header>'+hint(stPlan(p)+' · 北京时间')+'<footer class="rw-actions">'+btn('查看定时任务','watchOpen',p.id,'link')+(c.run?btn('首期周报','run',c.run,'link'):'')+'</footer></section>':hint('这项定时任务已删除。');};
seedWatch();
const watchStartup=Date.now();
// 旧版本把定时任务的结果也记成对话的新回复，现在按执行记录算，去掉重复的那一份。
for(const p of watchPlans())if(historyUpdates[p.session]===true)setHistoryUpdate(p.session,false);
// 上次退出时没跑完的，照实记为失败，不留一条一直「运行中」的记录。
for(const r of runs())if(isWatchRun(r)&&r.state==='运行中')watchEnd(r,'失败','应用在执行过程中关闭');
for(const plan of watchPlans()){
  if(plan.id!==watchId)ensureWatchThread(plan);
  watchCatchUp(plan,watchStartup);
  if(plan.id===watchId)continue;
  const messages=CONV[plan.session];
  for(const run of watchRuns(plan).reverse()){
    if(!run.watchReport||messages.some(m=>m.cards?.some(c=>c.run===run.id)))continue;
    messages.push({role:'ai',text:'「'+plan.name+'」已完成。'+run.watchReport[0][1],cards:[{t:'watchResult',id:uid('card'),run:run.id}]});
  }
}
save();
// Apply the same tool badge to newly seeded and previously saved weekly plans.
for(const message of CONV[watchSession]||[]){
  if(message.role==='ai'&&message.cards?.some(card=>card.t==='watchCard')){
    message.usedTools=[...new Set([...(message.usedTools||[]),'文件检索'])];
  }
}
const chatStage=x=>'<span class="watch-step">'+(x.total?'第 '+x.step+' / '+x.total+' 步 · ':'')+esc(x.stage)+'</span>'+
  '<span class="run-bar" role="progressbar" aria-label="执行进度" aria-valuemin="0" aria-valuemax="'+(x.total||1)+'" aria-valuenow="'+(x.total?x.step:1)+'"><i style="width:'+(x.total?Math.round(100*x.step/x.total):100)+'%"></i></span>';
function planCard(p){
  const latest=watchRuns(p)[0];
  const unread=watchRuns(p).filter(watchUnread).length;
  const toggle='<button type="button" class="task-switch" role="switch" aria-label="'+esc(p.name)+'启停" aria-checked="'+p.enabled+'" data-rw="watchToggle" data-id="'+esc(p.id)+'"></button>';
  return '<article class="task-card rd-plan"><header class="rd-card-head">'+rhIcon('calendar')+
    btn(p.name,'watchOpen',p.id,'rd-title')+(unread?'<span class="rd-unread" aria-label="'+unread+' 条未读">'+unread+'</span>':'')+toggle+'</header><p class="rd-scope">'+esc(p.scope||p.content)+'</p>'+
    '<dl class="rd-times"><div><dt>执行周期</dt><dd>'+esc(stPlan(p))+' · 北京时间</dd></div>'+
    '<div><dt>下次执行</dt><dd>'+esc(watchClock(p))+'</dd></div></dl>'+(p.until?hint('有效至 '+p.until):'')+
    '<footer class="rd-card-foot">'+(latest?btn('最近 '+stamp(latest.at),'run',latest.id,'link'):'<span>还没有执行过</span>')+
    (watchRuns(p).length>1?btn('全部记录 '+watchRuns(p).length,'watchRecords',p.id,'link'):'')+
    (liveThread(p.session)?btn('来源对话','thread',p.session,'link task-source'):'')+'</footer></article>';
}
function planCards(items,empty='暂无定时任务。'){
  return items.length?'<div class="rd-plan-grid">'+items.map(planCard).join('')+'</div>':hint(empty);
}
function watchListContent(){
  if(ui.tab==='执行记录')return watchRecordsContent();
  const query=ui.query.trim().toLowerCase();
  const plans=watchPlans().filter(p=>statusMatches(planState(p),s=>s)&&
    (p.name+' '+p.id+' '+p.scope).toLowerCase().includes(query));
  if(!plans.length)return '<div class="is-empty-result">'+(query||ui.statuses.length?hint('没有匹配的定时任务。')+btn('清除筛选','clearTaskFilter','','link'):hint('暂无定时任务。')+btn('新建定时任务','watchEdit','','primary'))+'</div>';
  return planCards(plans)+
    hint('定时任务只在应用打开时执行。关闭期间错过的，重新打开后补跑最近一次，超过 7 天的不补。');
}
actions.watchOpen=id=>{ui.watchId=id;remember();go('watchdetail');};
actions.clearTaskFilter=()=>{ui.query='';ui.statuses=[];ui.status='全部';remember();render();document.querySelector('[data-rw-query]')?.focus();};
actions.watchList=()=>changeTab('定时任务');
actions.chatReadAll=()=>{
  const fresh=threadWork().filter(w=>w.fresh),out=fresh.filter(w=>!w.subs.length&&!w.wait&&!w.live).length;
  for(const w of fresh)readThread(w.id,false);
  save();researchHistoryList();deskKeep(()=>{},'#desk-tasks .detail-switch [aria-pressed=true]');
  if(fresh.length)toast('已把 '+fresh.length+' 段对话标为已读'+(out?'，其中 '+out+' 段只有新回复，已从列表移出，在侧栏仍能找到':''));
};
// 所有计划的执行记录汇在一页：可以按计划筛、只看未读。
function watchRecordRows(){
  const all=runs().filter(isWatchRun).sort((a,b)=>b.at-a.at);
  const mine=ui.recordPlan?all.filter(r=>r.plan===ui.recordPlan):all;
  const q=ui.query.trim().toLowerCase();
  return mine.filter(r=>statusMatches(r.state,stateName)&&(!ui.unreadOnly||watchUnread(r))&&
    [r.snapshot?.name||r.name,r.id,r.trigger,stamp(r.at)].join(' ').toLowerCase().includes(q));
}
const fileMark='<svg class="file-mark" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 1.8h5l3.2 3.2v9.2H4zM9 1.8V5h3.2M6 8.2h4M6 10.8h4"/></svg>';
// 这次执行产出了什么：有文件写文件名，没有就说明为什么没有。
function watchOutput(r){
  if(r.state==='运行中')return watchLive(r);
  const file=r.artifact?.file||(count(r,'完成')?outputName(r):'');
  return file?'<span class="watch-file" title="'+esc(file)+'">'+fileMark+'<span>'+esc(file)+'</span></span>':'<span class="watch-none">'+(r.state==='已跳过'?'未执行':'没有产出')+'</span>';
}
const watchWhy=r=>r.state==='已跳过'?watchLine(r):stateGroup(r.state)==='待处理'?(r.reason?failureKind(r.reason)+'：'+r.reason:failureText(r)):r.state==='已停止'?r.reason||'':'';
const watchName=r=>r.snapshot?.name||r.name;
const unreadDot=r=>watchUnread(r)?'<span class="desk-chat-dot" role="img" aria-label="未读"></span>':'';
const watchWhen=r=>{const late=r.due&&Math.abs(r.due-r.at)>60000&&r.state!=='已跳过';return '<span class="watch-when"'+(late?' data-tooltip="原定 '+stamp(r.due)+'"':'')+'>'+stamp(r.at)+'</span><small>'+esc(r.trigger||'定时触发')+'</small>';};
function watchRecordTable(rows){
  return table(['任务名称','执行时间','用时','状态','产出物','操作'],rows.map(r=>'<tr'+(watchUnread(r)?' class="is-unread"':'')+'>'+[
    '<div class="watch-name">'+unreadDot(r)+btn(watchName(r),'run',r.id,'link')+'<small title="'+esc(watchLine(r))+'">'+esc(r.state==='运行中'?'正在执行':watchLine(r)||'—')+'</small></div>',
    watchWhen(r),esc(watchTook(r)),tag(r.state,watchWhy(r)),watchOutput(r),rowActions(r,['run',r.id])
  ].map(td).join('')+'</tr>')).replace('class="rw-table"','class="rw-table watch-table"');
}
window.watchRecordTools=()=>{
  const unread=runs().filter(watchUnread).length,plan=runState.plans[ui.recordPlan];
  return (plan?'<span class="watch-filter-chip"><span>'+esc(plan.name)+'</span><button type="button" data-rw="watchRecords" data-id="" aria-label="不再只看这个计划">×</button></span>':'')+
    '<label class="watch-unread-toggle"><input type="checkbox" data-watch-unread '+(ui.unreadOnly?'checked':'')+(unread||ui.unreadOnly?'':' disabled')+'>只看未读 <span class="num">'+unread+'</span></label>'+
    '<button type="button" class="rw-btn link watch-read-all" data-rw="watchReadAll"'+(unread?'':' disabled')+' title="不分筛选，把这 '+unread+' 条执行记录都标为已读">全部标为已读'+(unread?'（'+unread+'）':'')+'</button>';
};
function watchRecordsContent(){
  const rows=watchRecordRows();
  // 记录会越积越多，先列 50 条，其余点开再看
  const limit=ui.recordLimit||50;
  if(rows.length)return watchRecordTable(rows.slice(0,limit))+(rows.length>limit?'<div class="watch-more">'+btn('再显示 '+Math.min(50,rows.length-limit)+' 条，共 '+rows.length+' 条','watchMore','','link')+'</div>':'')+'<p class="rw-hint watch-note">这里只列定时任务的执行。对话里提交的批量任务在「批量任务」页签。</p>';
  return '<div class="is-empty-result">'+(ui.unreadOnly&&!ui.query&&!ui.statuses.length?hint('没有未读的执行记录。')+btn('查看全部','watchClearRecords','','link'):
    ui.query||ui.statuses.length||ui.recordPlan?hint('没有匹配的执行记录。')+btn('清除筛选','watchClearRecords','','link'):hint('还没有执行记录。定时任务执行后会出现在这里。'))+'</div>';
}
actions.watchMore=()=>{ui.recordLimit=(ui.recordLimit||50)+50;remember();watchRefresh();};
actions.watchClearRecords=()=>{ui.query='';ui.statuses=[];ui.unreadOnly=false;ui.recordPlan='';remember();render();};
actions.watchEdit=id=>{
  const p=runState.plans[id]||{name:'',scope:'',content:'',weekday:1,time:'09:00',period:'weekly'};
  if(!id){
    const d=formDialog('新建定时任务',
      '<input class="wc-name" name="name" aria-label="任务名称" placeholder="输入任务名称" maxlength="80" required>'+
      '<div class="wc-compose"><textarea name="content" aria-label="提示词" placeholder="添加提示词" required></textarea><button type="button" class="wc-add" aria-label="添加文本文件" title="添加文本文件">＋</button><input type="file" accept=".txt,.md" hidden></div>'+
      '<div class="wc-controls"><label>重复<select name="period"><option value="daily">每天</option><option value="weekly">每周</option></select></label>'+
      '<label hidden>执行日<select name="weekday">'+Array.from('日一二三四五六',(n,i)=>'<option value="'+i+'" '+(i===1?'selected':'')+'>周'+n+'</option>').join('')+'</select></label>'+
      '<label>北京时间<input name="time" type="time" required value="09:00"></label><label>有效期<select name="validity"><option>长期有效</option><option>至指定日期</option></select></label>'+
      '<label hidden>截止日期<input type="date" name="until" min="'+watchDate(Date.now())+'"></label></div><p class="rw-hint wc-why" role="alert" hidden></p>'+hint('到点后在本机记录这次触发并留下执行记录。示例环境不会真的检索或生成分析结果。'),
      '确定',v=>{
        const item={...v,id:uid('PLAN'),scope:'',session:'',enabled:true,zone:'Asia/Shanghai',researchSchedule:true};
        item.next=planNext(item);runState.plans[item.id]=item;ensureWatchThread(item);save();selectThread(item.session);
      });
    d.classList.add('watch-create-dialog');
    const f=d.querySelector('form'),e=f.elements;
    const sync=()=>{
      e.weekday.parentElement.hidden=e.period.value!=='weekly';
      e.until.parentElement.hidden=e.validity.value==='长期有效';
      e.until.disabled=e.until.parentElement.hidden;e.until.required=!e.until.disabled;
      const when=e.until.disabled||!e.until.value?null:{period:e.period.value,weekday:e.weekday.value,time:e.time.value,zone:'Asia/Shanghai',until:e.until.value};
      const none=when&&e.time.value&&!planNext(when);
      const why=d.querySelector('.wc-why');why.hidden=!none;why.textContent=none?'按这个周期和截止日期，到期前没有可执行的时间，请改期。':'';
      d.querySelector('.primary').disabled=!e.name.value.trim()||!e.content.value.trim()||!f.checkValidity()||!!none;
    };
    const close=document.createElement('button');close.className='wc-close';close.type='button';close.textContent='×';close.setAttribute('aria-label','关闭');close.onclick=()=>d.close();d.querySelector('h2').append(close);
    const file=d.querySelector('[type=file]');
    d.querySelector('.wc-add').onclick=()=>file.click();
    file.onchange=async()=>{if(file.files[0]){e.content.value+=(e.content.value?'\n':'')+await file.files[0].text();sync();}};
    f.addEventListener('input',sync);f.addEventListener('change',sync);sync();e.name.focus();return;
  }
  const dialog=formDialog(id?'编辑定时任务':'新建定时任务',
    field('任务名称','<input required maxlength="80" name="name" value="'+esc(p.name)+'">')+
    field('研究范围（要用的资料、检索范围；留空表示以执行指令为准）','<textarea name="scope" placeholder="例如：本地文献快照，只看 2024 年以后的综述">'+esc(p.scope)+'</textarea>')+
    field('执行指令','<textarea required rows="5" name="content">'+esc(p.content)+'</textarea>')+
    field('重复','<select name="period">'+[['daily','每天'],['weekly','每周']].map(([v,n])=>'<option value="'+v+'" '+(p.period===v?'selected':'')+'>'+n+'</option>').join('')+'</select>')+
    field('每周执行日','<select name="weekday">'+Array.from('日一二三四五六',(n,i)=>'<option value="'+i+'" '+(i==p.weekday?'selected':'')+'>星期'+n+'</option>').join('')+'</select>')+
    field('北京时间','<input required type="time" name="time" value="'+esc(p.time)+'">')+
    field('截止日期（不填为长期有效）','<input type="date" name="until" value="'+(planExpired(p)?'':esc(p.until||''))+'" min="'+watchDate(Date.now())+'">')+'<p class="rw-hint wc-why" role="alert" hidden></p>','保存',v=>{
      const expired=planExpired(p);if(!v.until)v.until=undefined;
      // 对话还叫原来的任务名时，跟着一起改；用户自己改过名的不动。
      const thread=SESSIONS.find(s=>s.id===p.session);if(thread?.title===p.name)thread.title=v.name;
      const item=Object.assign(p,{...v,id:id||uid('PLAN'),researchSchedule:true,session:p.session||'',enabled:p.enabled??true,zone:'Asia/Shanghai'});
      if(expired)item.enabled=true;item.next=planNext(item);runState.plans[item.id]=item;save();actions.watchOpen(item.id);
    });
  const form=dialog.querySelector('form'),e=form.elements,day=e.weekday.closest('label');
  const syncDay=()=>{
    const blank=['name','scope','content'].filter(k=>e[k]&&!e[k].value.trim());
    day.hidden=e.period.value!=='weekly';
    const none=e.until.value&&e.time.value&&!planNext({period:e.period.value,weekday:e.weekday.value,time:e.time.value,zone:'Asia/Shanghai',until:e.until.value});
    const why=dialog.querySelector('.wc-why');why.hidden=!none;why.textContent=none?'按这个周期和截止日期，到期前没有可执行的时间，请改期。':'';
    dialog.querySelector('.primary').disabled=!!none||!!blank.length;
  };
  form.addEventListener('submit',ev=>{
    const bad=['name','scope','content'].map(k=>e[k]).find(el=>el&&!el.value.trim());
    if(bad){ev.preventDefault();ev.stopImmediatePropagation();bad.value='';bad.focus();toast('名称和指令不能为空');}
  },true);
  form.addEventListener('change',syncDay);form.addEventListener('input',syncDay);syncDay();
};
actions.watchToggle=id=>{const p=runState.plans[id];if(planExpired(p)){actions.watchEdit(id);toast('计划已过有效期，先改截止日期');return;}p.enabled=!p.enabled;if(p.enabled)p.next=planNext(p);save();render();};
// 删除计划只停掉以后的执行；已经生成的报告和对话都保留。
actions.watchRemove=id=>{
  const p=runState.plans[id];if(!p)return;
  confirmRemoval('删除定时任务「'+p.name+'」？以后不再执行，已有的 '+watchRuns(p).length+' 条执行记录和来源对话会保留。',()=>{
    const live=watchActive(p);if(live)watchEnd(live,'已停止','计划已删除');
    delete runState.plans[id];(runState.removedPlans||=[]).push(id);
    // 执行记录正按这个计划筛选时一并取消，不然记录会凭空少一截
    if(ui.recordPlan===id){ui.recordPlan='';remember();}
    save();changeTab('定时任务');toast('已删除定时任务，执行记录保留');
  });
};
actions.watchNow=id=>{
  const p=runState.plans[id];if(!p)return;
  if(watchActive(p)){toast('这个计划正在执行');return showRun(watchActive(p).id);}
  showRun(watchStart(p,'手动运行').id);
};
actions.watchStop=id=>{const r=getRun(id);if(r?.state==='运行中'){watchEnd(r,'已停止','用户停止了这次执行');watchRefresh();}};
actions.watchAgain=id=>{
  const r=getRun(id),p=runState.plans[r?.plan];
  if(!p)return toast('计划已删除，不能重新运行');
  if(watchActive(p))return toast('这个计划正在执行');
  showRun(watchStart(p,'重新运行').id);
};
actions.watchReadAll=()=>{let n=0;for(const r of runs())if(watchUnread(r)){markNoticeRead(r);n++;}save();researchHistoryList();render();if(n)toast('已把 '+n+' 条执行记录标为已读');};
actions.watchRecords=id=>{ui.recordPlan=id||'';changeTab('执行记录');};
V.watchdetail=()=>{
  const p=runState.plans[ui.watchId];
  if(!p)return page(detailHeader(btn('← 返回任务管理','watchList','','back'),'定时任务已删除',''));
  const records=watchRuns(p);
  const live=watchActive(p),unread=records.filter(watchUnread).length;
  const resume=planExpired(p)?btn('改有效期后恢复','watchEdit',p.id):btn(p.enabled?'暂停计划':'恢复计划','watchToggle',p.id);
  const actions=btn('删除','watchRemove',p.id,'is-danger')+btn('编辑','watchEdit',p.id)+resume+
    (live?btn('停止本次','watchStop',live.id,'primary'):btn('立即运行','watchNow',p.id,'primary'));
  return page(detailHeader(btn('← 返回任务管理','watchList','','back'),p.name,'定时任务',actions,tag(planState(p)))+
    (live?'<section class="detail-summary watch-running"><h2>正在执行</h2>'+watchLive(live)+hint(live.trigger+' · 开始于 '+stamp(live.at))+'</section>':'')+
    '<section class="detail-summary detail-columns"><div><h2>研究任务</h2><p>'+esc(p.scope||p.content)+'</p>'+
    '<details class="watch-instructions"><summary>完整执行指令</summary><p>'+esc(p.content)+'</p></details>'+
    (liveThread(p.session)?btn('来源对话','thread',p.session,'link'):'')+'</div>'+
    '<div><h2>执行计划</h2><dl><dt>执行周期</dt><dd>'+esc(stPlan(p))+' · 北京时间</dd><dt>下次执行</dt><dd>'+esc(watchClock(p))+'</dd>'+
    (p.until?'<dt>有效至</dt><dd>'+esc(p.until)+'</dd>':'')+'</dl></div></section>'+
    '<section><header class="rd-heading"><h2>'+rhIcon('book')+'执行记录 <small>'+records.length+'</small></h2>'+
    (unread?'<span class="rd-unread" aria-label="'+unread+' 条未读">'+unread+'</span>':'')+(records.length>1?btn('在执行记录里查看','watchRecords',p.id,'link'):'')+'</header>'+
    (records.length?'<div class="rd-records">'+records.map(r=>'<article'+(watchUnread(r)?' class="is-unread"':'')+'><div><strong>'+
      unreadDot(r)+btn(r.artifact?.file||(r.state==='已跳过'?'未执行':'执行记录')+' · '+stamp(r.at),'run',r.id,'rd-title')+'</strong>'+
      '<small>'+esc(r.trigger||'定时触发')+' · '+stamp(r.at)+(r.state==='运行中'?'':' · 用时 '+watchTook(r))+'</small>'+
      '<small class="watch-line">'+esc(watchLine(r)||'')+'</small></div>'+(r.state==='运行中'?tag(r.state)+watchLive(r):tag(r.state,watchWhy(r)))+'</article>').join('')+'</div>':hint('暂无执行记录。'))+'</section>');
};
const regularReview=V.runview;
V.runview=()=>{
  const r=getRun(ui.run);if(!isWatchRun(r)||isOldWatch(r))return regularReview();
  const plan=runState.plans[r.plan],mine=runs().filter(x=>x.plan===r.plan&&isWatchRun(x)).sort((a,b)=>b.at-a.at);
  const i=mine.indexOf(r),prev=mine[i+1],next=mine[i-1];
  const head=btn(runBackLabel(),'back','','back');
  const acts=(r.watchReport?btn('下载结果','download',r.id):'')+
    (r.state==='运行中'?btn('停止','watchStop',r.id):'')+
    (['失败','已停止','已跳过'].includes(r.state)&&plan?btn('重新运行','watchAgain',r.id,'primary'):'');
  const when=r.due&&Math.abs(r.due-r.at)>60000?'应跑 '+stamp(r.due)+' · 实际 '+stamp(r.at):stamp(r.at);
  const facts='<dl><dt>触发方式</dt><dd>'+esc(r.trigger||'定时触发')+'</dd><dt>执行时间</dt><dd>'+when+'</dd>'+
    '<dt>用时</dt><dd>'+esc(watchTook(r))+'</dd>'+(r.reason?'<dt>原因</dt><dd>'+esc(r.reason)+(r.missed>1?'（合并 '+r.missed+' 次）':'')+'</dd>':'')+
    '<dt>本次范围</dt><dd>'+esc(r.snapshot?.scope||r.scope)+'</dd></dl>'+
    (r.snapshot?.content?'<details class="watch-instructions"><summary>本次使用的执行指令</summary><p>'+esc(r.snapshot.content)+'</p></details>':'')+
    (plan&&r.snapshot&&(r.snapshot.scope!==plan.scope||r.snapshot.content!==plan.content)?hint('计划在这次执行之后改过，上面是当时使用的版本。'):'');
  const flip='<nav class="watch-flip">'+(prev?btn('← 上一次 '+stamp(prev.at),'run',prev.id,'link'):'')+(next?btn('下一次 '+stamp(next.at)+' →','run',next.id,'link'):'')+'</nav>';
  const body=r.watchReport?'<article class="rw-panel watch-report">'+r.watchReport.map(([h,t])=>'<section><h2>'+esc(h)+'</h2><p>'+esc(t).replace('https://pubmed.ncbi.nlm.nih.gov/34450029/','<a href="https://pubmed.ncbi.nlm.nih.gov/34450029/" target="_blank" rel="noopener">PubMed 原文条目 ↗</a>')+'</p></section>').join('')+'</article>'
    :r.state==='运行中'?'<section class="rw-panel watch-running"><h2>正在执行</h2>'+watchLive(r)+'</section>'
    :'<section class="rw-panel"><h2>这次没有产出报告</h2>'+hint(watchLine(r)||'这次执行没有写出结果。')+(plan?'':hint('计划已删除，不能重新运行。'))+'</section>';
  return page(detailHeader(head,r.snapshot?.name||r.name,'定时任务 · 第 '+(mine.length-i)+' / '+mine.length+' 次',acts,tag(r.state))+
    '<section class="detail-summary watch-facts">'+facts+'</section>'+body+flip+
    (liveThread(r.session)||plan?'<div class="rw-actions">'+(liveThread(r.session)?btn('来源对话','watchThread',r.id,'link'):'')+(plan?btn('查看计划','watchOpen',r.plan,'link'):'')+'</div>':''));
};
// 跳到来源对话，并停在这次执行的结果卡片上；对话删掉了就看执行结果。
actions.watchThread=id=>{
  const r=getRun(id);if(!r)return;
  markNoticeRead(r);save();
  if(!liveThread(r.session))return showRun(id);
  selectThread(r.session);
  const show=()=>{const card=[...document.querySelectorAll('#view [data-run-card="'+CSS.escape(id)+'"]')].pop();card?.scrollIntoView({block:'center'});return card;};
  requestAnimationFrame(()=>requestAnimationFrame(()=>{const card=show();if(card){card.classList.add('is-target');setTimeout(()=>card.classList.remove('is-target'),1600);}}));
};
// 等用户确认的卡片。以后增加新的确认类型，在这里登记一条，工作台、侧栏和摘要会自动跟上；返回空表示已经确认过。
const waitingCards={
  batchPlan:c=>({name:(planLabels[c.method]||'批量任务')+' · '+planRows(c).filter(e=>!e.reason).length+' 项',why:'核对输入后提交'}),
  choosePurpose:()=>({name:'选择处理方式',why:'续写或评分'}),
  teachingConfirm:c=>runs().some(r=>r.confirmation===c.id)?null:{name:teachingCases[c.key]?.name||'核对输入',why:'核对输入后开始'},
  missingProtein:()=>({name:'补充蛋白质输入',why:'填写编号或粘贴序列'}),
  reviewRun:c=>{const r=getRun(c.run);return r?.state==='待补充'?{name:r.name,why:r.need||'补充输入文件后继续'}:null;}
};
// 只认最后一条回答：用户接着往下问了，前面的确认就不再等。
function waitingOf(id){
  const m=(CONV[id]||[]).at(-1);
  if(!m||m.role!=='ai'||m._live||m.stopped||m.later)return null;
  if(m.needFile)return {name:'补充文件',why:'添加文件后继续'};
  for(const c of m.cards||[]){const w=waitingCards[c.t]?.(c);if(w)return w;}
  return null;
}
// 批量任务结束后没看过，就是有更新。第一次见到的任务，把当时的状态当作看过，升级后不会冒出一片提醒。
function taskUnread(r){
  const now=getRun(r.id)?.state;
  if(!(r.id in noticeReads)){noticeReads[r.id]=now;keepReads();}
  return ['已完成','待处理'].includes(stateGroup(now))&&noticeReads[r.id]!==now;
}
let readsKept=false;
function keepReads(){if(readsKept)return;readsKept=true;queueMicrotask(()=>{readsKept=false;save();});}
// 看过一段对话：新回复和它的任务一起算看过；plans 为 false 时不动定时任务的结果。
function readThread(id,plans=true){
  let seen=!!historyUpdates[id];
  if(seen)setHistoryUpdate(id,false);
  for(const r of runs())if((liveThread(r.session)?r.session:'')===id&&(r.batch&&!r.parent?taskUnread(r):plans&&watchUnread(r))){markNoticeRead(r);seen=true;}
  return seen;
}
// 失败还没处理的计划：看一眼不算处理，重新跑成功或停用才算。摘要、圆点、排序和按钮都用这一条。
const planNeeds=p=>p.group==='待处理'&&(p.fresh||!!p.plan?.enabled);
// 定时任务：每个计划一条，只看最近一次执行。计划删了的，只在还有没看过的结果时留着。
function planItems(){
  const latest=new Map();
  for(const r of runs())if(isWatchRun(r)&&r.state!=='已跳过'&&!(latest.get(r.plan)?.at>=r.at))latest.set(r.plan,r);
  const item=(plan,r)=>({key:'plan:'+(plan?.id||r.plan),plan,r,session:plan?.session||r?.session,name:plan?.name||watchName(r),fresh:!!r&&watchUnread(r),group:r?stateGroup(r.state):'',at:r?r.ended||r.at:0});
  const list=watchPlans().map(p=>{const r=latest.get(p.id);latest.delete(p.id);return item(p,r);});
  for(const r of latest.values())if(watchUnread(r)||r.state==='运行中')list.push(item(null,r));
  // 失败的没补上之前一直在最前，看一眼不算处理；停用的计划看过就不再提。
  const rank=x=>planNeeds(x)?1:x.fresh?2:x.group==='进行中'?3:x.plan?.enabled?4:5;
  return list.sort((a,b)=>rank(a)-rank(b)||b.at-a.at||(a.plan?.next||Infinity)-(b.plan?.next||Infinity));
}
// 每段对话现在的情况：等确认的事、正在回答、新回复、批量任务、定时任务。
// 都从对话、运行记录、计划和正在回答的消息里算出来，不另存；工作台、侧栏、删除弹窗用同一份。
function threadWork(){
  const all=new Map(),live=new Map((window.liveReplies?.()||[]).map(x=>[x.id,x]));
  const open=(id,s)=>{if(!all.has(id))all.set(id,{id,title:s?.title||'没有来源对话的任务',session:s,at:s?atMs(s.at):0,subs:[],plans:[],wait:s?waitingOf(id):null,live:live.get(id)||null,reply:!!s&&!!historyUpdates[id]});return all.get(id);};
  for(const s of SESSIONS)if(CONV[s.id]?.length)open(s.id,s);
  const home=id=>open(all.has(id)?id:'');
  for(const r of batchTasks())home(r.session).subs.push({key:r.id,r,name:r.name,group:stateGroup(r.state),fresh:taskUnread(r),at:taskTime(r),text:taskText(r)});
  for(const p of planItems())home(p.session).plans.push(p);
  for(const w of all.values()){
    w.at=Math.max(w.at,...w.subs.map(s=>s.at));
    w.fresh=w.reply||w.subs.some(s=>s.fresh);
    w.subs.sort((a,b)=>subRank(a)-subRank(b)||b.at-a.at);
  }
  return [...all.values()];
}
const subRank=s=>s.group==='待处理'?1:s.fresh?2:s.group==='进行中'?3:4;
// 圆点的说明：等确认排在最前，其余按新回复、任务、定时任务写。
function markWhy(w,plans=true){
  const done=w.subs.filter(s=>s.fresh),late=plans?w.plans.filter(p=>p.fresh):[];
  return [w.wait&&'等你确认：'+w.wait.name,w.reply&&'有新回复',done.length===1?'任务'+stateName(done[0].r.state):done.length&&done.length+' 个任务有更新',late.length&&'定时任务'+(late.some(p=>p.group==='待处理')?'执行失败':'有新结果')].filter(Boolean).join('，');
}
// 侧栏、项目行和工作台共用的一列圆点。三种，按要紧程度取第一个：
//   need 琥珀实心 要你动手（等你确认、有失败要处理），处理完才消失，看一眼不消失
//   new  青实心   有更新（新回复、任务跑完），看过就消失
//   live 青空心   正在执行，跑完自己会变成 new
const markDot=w=>{
  const has=new Set([...w.subs,...w.plans].map(s=>s.group));
  return w.wait||has.has('待处理')?'need':w.fresh||w.plans.some(p=>p.fresh)?'new':w.live?'live':'';
};
const dotWhy={need:'要你处理',new:'有更新',live:'正在执行'};
window.threadMarks=()=>Object.fromEntries(threadWork().filter(w=>w.id).map(w=>{
  const dot=markDot(w);
  return [w.id,{dot,why:markWhy(w)||dotWhy[dot]||''}];
}).filter(([,m])=>m.dot));
window.threadTasks=id=>{const w=threadWork().find(w=>w.id===id);return w?[...w.subs,...w.plans]:[];};
const atMs=at=>{const t=Date.parse(String(at||'').replace(' ','T'));return Number.isFinite(t)?t:0;};
// 工作台：左边任务列表按对话分组，右边定时任务。要紧的任务逐条列，跑完看过的合成一行。
const deskGroups=['全部','有更新','待处理','进行中','已完成'],deskLead=3,deskStep=20,deskMax=60;
const desk={group:'全部',query:'',find:false,limit:deskMax,more:{},top:0,off:false,planTop:0}; // top 是列表自己的滚动位置
// 重画后保持原来的滚动位置；内容变短时先把差的高度补上，避免页面往回跳。
function deskKeep(change,focus){
  const view=document.getElementById('view'),box=view.querySelector('.page-scroll')||view,top=box.scrollTop;
  change();render();
  const next=document.getElementById('view').querySelector('.page-scroll')||view,desk=next.querySelector('.research-desk')||next.closest('.research-desk');
  const lack=top-(next.scrollHeight-next.clientHeight);
  if(lack>0&&desk)desk.style.paddingBottom=lack+'px';
  next.scrollTop=top;
  (typeof focus==='function'?focus():document.querySelector(focus))?.focus({preventScroll:true});
}
const deskReset=()=>{Object.assign(desk,{limit:deskMax,more:{},top:0});};
actions.deskGroup=id=>deskKeep(()=>{desk.group=id;deskReset();},'#desk-tasks .detail-switch [data-id="'+id+'"]');
// 搜索平时收成一个图标；收起时清掉关键词，不留一个看不见的筛选。
actions.deskFind=()=>deskKeep(()=>{desk.find=!desk.find;if(!desk.find&&desk.query){desk.query='';deskReset();}},()=>document.querySelector(desk.find?'[data-desk-query]':'#desk-tasks [data-rw=deskFind]'));
actions.deskClear=()=>deskKeep(()=>{Object.assign(desk,{group:'全部',query:'',find:false});deskReset();},'#desk-tasks .detail-switch [aria-pressed=true]');
actions.deskRefresh=()=>{
  tickWatch();for(const r of runs())if(r.largeFasta)fastaProgress(r);
  deskStamp();runState.deskAt=Date.now();save();
  deskKeep(()=>{},'[data-rw=deskRefresh]');
  document.querySelector('[data-rw=deskRefresh]')?.classList.add('is-spin');
};
const deskIcon=path=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+path+'</svg>';
// 一段对话在某个筛选下有没有要显示的内容。筛选上的数字和列表用同一个判断，两边不会对不上。
const deskHas={
  全部:w=>w.wait||w.live||w.reply||w.subs.length,
  有更新:w=>w.wait||w.fresh,
  待处理:w=>w.wait||w.subs.some(s=>s.group==='待处理'),
  进行中:w=>w.live||w.subs.some(s=>s.group==='进行中'),
  已完成:w=>w.subs.some(s=>s.group==='已完成')
};
const deskCount=(all,g)=>all.filter(w=>deskHas[g](w)).length;
// 命中的对话和其中命中的任务。待处理排在最前，其次是有更新的、进行中的，再按更新时间。
function deskFound(all=threadWork()){
  const q=desk.query.trim().toLowerCase(),g=desk.group,list=[];
  for(const w of all.filter(w=>deskHas[g](w))){
    const titled=!q||[w.title,w.session&&projectOf(w.id),w.wait?.name].join(' ').toLowerCase().includes(q);
    const subs=w.subs.filter(s=>(g==='全部'||(g==='有更新'?s.fresh:s.group===g))&&(titled||s.text.includes(q)));
    if(titled||subs.length)list.push({...w,shown:subs});
  }
  const rank=w=>deskHas.待处理(w)?1:w.fresh?2:deskHas.进行中(w)?3:4;
  return list.sort((a,b)=>rank(a)-rank(b)||b.at-a.at);
}
const projectOf=id=>chatGroups.find(g=>g.members.includes(id))?.name||'';
actions.deskMore=id=>deskKeep(()=>{desk.more[id]=desk.more[id]?0:deskStep;},()=>document.querySelector('#desk-tasks [data-rw=deskMore][data-id="'+CSS.escape(id)+'"]'));
actions.deskNext=id=>{const n=desk.more[id];deskKeep(()=>{desk.more[id]=n+deskStep;},()=>document.querySelectorAll('#desk-tasks .desk-conv[data-of="'+CSS.escape(id)+'"] .is-rest')[n]?.querySelector('.sub-name'));};
actions.deskRest=()=>{const n=desk.limit;deskKeep(()=>{desk.limit=n+deskMax;},()=>document.querySelectorAll('#desk-tasks .desk-conv')[n]?.querySelector('button'));};
// 去确认：回到对话，停在等待确认的那张卡片。
actions.deskConfirm=id=>{
  selectThread(id);
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    const last=[...document.querySelectorAll('#view .turn-ai')].at(-1),card=last?.querySelector('.turn-b>[data-kind],.card-actions')||last;
    card?.scrollIntoView({block:'center'});card?.classList.add('is-target');setTimeout(()=>card?.classList.remove('is-target'),1600);
    card?.querySelector('button.primary,textarea,button')?.focus({preventScroll:true});
  }));
};
actions.deskLater=id=>{const m=CONV[id]?.at(-1);if(!m)return;m.later=true;save();keepNow();researchHistoryList();deskKeep(()=>{},'#desk-tasks .detail-switch [aria-pressed=true]');toast('已移出待确认，仍可在对话里提交');};
const attr=text=>esc(text).replace(/"/g,'&quot;');
const deskBtn=(label,action,id,about,cls='')=>'<button type="button" class="rw-btn link desk-act'+cls+'" data-rw="'+action+'" data-id="'+attr(id)+'" aria-label="'+attr(label+'：'+about)+'">'+label+'</button>';
const deskDot=(mark,why)=>'<span class="desk-mark"'+(mark?' data-mark="'+mark+'" role="img" aria-label="'+attr(why)+'" data-tooltip="'+attr(why)+'"':'')+'></span>';
const subWhy=text=>text?'<p class="sub-why" title="'+attr(text)+'">'+esc(text)+'</p>':'';
const deskTone=s=>({待确认:'warn',部分成功:'warn',待补充:'warn',失败:'bad'})[s]||'';
const deskGo='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>';
// 工作台只有一种行：名称、一句说明、状态。整行点开；只有要动手的多一个按钮，跟在说明后面。
const deskName=(cls,name,main,title=name)=>'<button type="button" class="rw-btn link '+cls+'" data-rw="'+main[1]+'" data-id="'+attr(main[2])+'" title="'+attr(title)+'" aria-label="'+attr(main[0]+'：'+name)+'"><span>'+esc(name)+'</span>'+deskGo+'</button>';
const deskDo=(main,name)=>['处理异常','去确认'].includes(main[0])?deskBtn(main[0],main[1],main[2],name):'';
const deskRow=({cls='',tone='',of='',name,say='',state='',main,also=''})=>'<li class="desk-sub '+cls+'"'+(tone?' data-tone="'+tone+'"':'')+' data-of="'+attr(of)+'" data-rw="'+main[1]+'" data-id="'+attr(main[2])+'">'+
  deskName('sub-name',name,main)+'<div class="sub-say">'+say+also+deskDo(main,name)+'</div>'+state+'</li>';
const saySpan=text=>'<span title="'+attr(text)+'">'+esc(text)+'</span>';
// 任务和对话同名时写处理了多少条，不把同一句话写两遍。
const nameOf=(s,w)=>s.name.trim()===w.title.trim()?'批量任务 · '+s.r.entries.length+' 条':s.name;
// 说明回答「现在怎么样了」：在跑写进度，跑完写产出，停下写停在哪。
function taskSay(r){
  const total=r.entries.length,done=count(r,'完成'),bad=count(r,'失败')+count(r,'输入有误');
  if(stateGroup(r.state)==='待处理')return subWhy(failureText(r).replace(/\n/g,'；')||r.need||'没有记录原因');
  if(r.state==='运行中')return taskRing(r)+saySpan(done+' / '+total+(bad?'，'+bad+' 条失败':''));
  if(r.state==='排队中')return saySpan(total+' 条等待执行');
  if(r.state==='已停止')return saySpan('停在 '+done+' / '+total+' 条');
  return saySpan(r.artifact?.file||(done===total?total+' 条':done+' / '+total+' 条')); // 文件名只是任务名加后缀时不重复写
}
const taskRow=(s,w,rest)=>deskRow({cls:(s.fresh?'is-fresh':'')+(rest?' is-rest':''),tone:deskTone(s.r.state),of:w.id,name:nameOf(s,w),state:tag(s.r.state),say:taskSay(s.r),main:[...taskMain(s.r),s.r.batch]});
const waitRow=w=>deskRow({cls:'is-wait',tone:'warn',of:w.id,name:w.wait.name,state:tag('待确认'),say:w.wait.why?saySpan(w.wait.why):'',main:['去确认','deskConfirm',w.id],also:deskBtn('暂不处理','deskLater',w.id,w.wait.name,' is-quiet')});
const deskStage=x=>ringMark(x.total?x.step/x.total:0)+saySpan((x.total?'第 '+x.step+' / '+x.total+' 步 · ':'')+x.stage);
const liveRow=w=>deskRow({cls:'is-live',of:w.id,name:'正在回答',state:tag('运行中'),say:'<span class="sub-live" data-chat-live="'+attr(w.id)+'">'+deskStage(w.live)+'</span>',main:['查看进度','thread',w.id]});
const newReply='<span class="rw-status" data-tone="run">新回复</span>';
const replyRow=w=>{const m=(CONV[w.id]||[]).findLast(m=>m.role==='ai'),text=String(m?.text||'').replace(/[#*`>]/g,'').replace(/\s+/g,' ').trim().slice(0,120);
  return deskRow({cls:'is-reply',of:w.id,name:text||'新回复',state:newReply,main:['查看回复','thread',w.id]});};
const deskFold='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
const deskChat='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 4.5h13a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2H12l-4.5 3.5V17h-2a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2z"/></svg>';
// 属于项目的对话用项目图标，和侧栏同一套；没有项目的用对话图标。
function convIcon(id){
  const g=chatGroups.find(g=>g.members.includes(id));if(!g)return deskChat;
  if(Object.hasOwn(groupIconPaths,g.icon))return projectIcon(g.icon);
  return window.projectSymbol?.(g.name)||projectIcon('文件夹');
}
// 合成的那一行：写清各种状态有几个，要处理的用琥珀色。
function restText(rest,lead){
  const states=['部分失败','失败','待补充','进行中','排队中','已停止','已完成'],n={};
  for(const s of rest){const k=stateName(s.r.state);n[k]=(n[k]||0)+1;}
  const kinds=Object.keys(n).sort((a,b)=>states.indexOf(a)-states.indexOf(b)),need=k=>stateGroup(k==='部分失败'?'部分成功':k)==='待处理';
  if(kinds.length===1)return (lead?'另有 ':'')+rest.length+' 个任务'+(need(kinds[0])?'<em>'+kinds[0]+'</em>':kinds[0]);
  return (lead?'另有 ':'')+rest.length+' 个任务：'+kinds.map(k=>need(k)?'<em>'+n[k]+' 个'+k+'</em>':n[k]+' 个'+k).join('，');
}
// 一段对话一组。等确认、待处理、正在回答、刚有变化、进行中的逐条列，最多三个；其余合成一行，点开列在它下面，这一行自己不动。
function deskConv(w){
  const g=desk.group,urgent=[];
  if(w.wait&&['全部','有更新','待处理'].includes(g))urgent.push({html:()=>waitRow(w)});
  urgent.push(...w.shown.filter(s=>s.group==='待处理').map(s=>({s})));
  if(w.live&&['全部','进行中'].includes(g))urgent.push({html:()=>liveRow(w)});
  urgent.push(...w.shown.filter(s=>s.group!=='待处理'&&(s.fresh||s.group==='进行中')).map(s=>({s})));
  const lead=urgent.slice(0,deskLead),told=new Set(lead.map(x=>x.s));
  let rest=w.shown.filter(s=>!told.has(s));
  if(rest.length===1){lead.push({s:rest[0]});rest=[];}
  if(!lead.length&&!rest.length)lead.push({html:()=>replyRow(w)});
  const open=rest.length?desk.more[w.id]||0:0,left=open?rest.length-open:0,dot=markDot(w),replied=w.reply&&w.shown.length;
  return '<li class="desk-conv" data-of="'+attr(w.id)+'"><div class="conv-head"'+(w.id?' data-rw="thread" data-id="'+attr(w.id)+'"':'')+'>'+(w.id?'<span class="conv-ic">'+convIcon(w.id)+deskDot(dot,markWhy(w,false)||dotWhy[dot]||'')+'</span>'+
    deskName('conv-name',w.title,['打开对话','thread',w.id])+(replied?newReply:'')
    :'<span class="conv-ic">'+deskIcon('<path d="m12 3.5 9 4.5-9 4.5L3 8zM3 12.5l9 4.5 9-4.5"/>')+'</span><b class="conv-name"><span>'+esc(w.title)+'</span></b>')+'</div><ul>'+lead.map(x=>x.html?x.html():taskRow(x.s,w)).join('')+
    (rest.length?'<li class="desk-rest"><button type="button" class="conv-more" data-rw="deskMore" data-id="'+attr(w.id)+'" aria-expanded="'+!!open+'"><span>'+restText(rest,lead.length)+'</span>'+deskFold+'</button></li>':'')+
    (open?rest.slice(0,open).map(s=>taskRow(s,w,1)).join(''):'')+
    (left>0?'<li class="desk-rest"><button type="button" class="conv-more" data-rw="deskNext" data-id="'+attr(w.id)+'"><span>再列 '+Math.min(deskStep,left)+' 个</span></button></li>':'')+'</ul></li>';
}
function deskList(list){
  if(list.length)return '<ul class="desk-convs">'+list.slice(0,desk.limit).map(deskConv).join('')+'</ul>'+(list.length>desk.limit?'<button type="button" class="conv-more is-end" data-rw="deskRest" data-id=""><span>再列 '+Math.min(deskMax,list.length-desk.limit)+' 段对话</span></button>':'');
  const q=desk.query.trim(),text=q?'没有找到「'+q+'」。':{全部:'没有需要查看的任务。对话有新回复，或者从对话里提交了任务，会列在这里。',有更新:'没有新的更新。',待处理:'没有待处理的任务。',进行中:'没有正在进行的任务。',已完成:'还没有完成的任务。'}[desk.group];
  return '<div class="desk-empty"><span class="conv-ic">'+(q?deskIcon('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>'):desk.group==='待处理'?deskIcon('<path d="m5 12.5 4.5 4.5L19 7.5"/>'):deskChat)+'</span>'+hint(text)+(q?btn('清除筛选','deskClear','',''):desk.group==='全部'?btn('新建对话','newThread','',''):'')+'</div>';
}
// 定时任务：和左边同一种行。第一行名称和状态，第二行这次的结果；下次时间和周期在悬停提示和详情里。
const planStage=r=>{const n=r.steps?.length||1,i=Math.min(r.step||0,n-1);return ringMark((r.step||0)/n)+saySpan('第 '+(i+1)+' / '+n+' 步 · '+(r.steps?.[i]||'正在执行'));};
const runAct=r=>[r.state==='运行中'?'查看进度':stateGroup(r.state)==='待处理'?'处理异常':r.state==='已完成'&&(r.artifact||count(r,'完成'))?'查看结果':'查看详情','run',r.id];
function planNextText(p){
  if(!p.next)return '';
  const day=dayOf(p.next),at=stamp(p.next);
  return (day===dayOf(Date.now())?'今天':day===dayOf(Date.now()+864e5)?'明天':at.slice(0,5))+' '+at.slice(-5);
}
function planSay(p,off){
  const r=p.r,line=r?watchLine(r):'';
  if(!r)return saySpan(off?'没有执行过':p.plan.next?planNextText(p.plan)+' 首次执行':'没有下次执行');
  if(r.state==='运行中')return '<span class="sub-live" data-watch-say="'+attr(r.id)+'">'+planStage(r)+'</span>';
  if(off)return saySpan('最近一次'+stateName(r.state)+(line?'，'+line:''));
  if(stateGroup(r.state)==='待处理')return subWhy(watchWhy(r)||'没有记录失败原因');
  return saySpan((p.plan?'':'计划已删除，')+(line||stateName(r.state)));
}
const planOff=p=>!!p.plan&&!p.plan.enabled&&!p.fresh&&p.r?.state!=='运行中';
function planRow(p){
  const r=p.r,off=planOff(p),need=planNeeds(p),main=!r?['查看计划','watchOpen',p.plan.id]:off?['查看详情','run',r.id]:runAct(r);
  const mark=need?'need':p.fresh?'new':'',next=p.plan?.enabled&&p.plan.next?'\n下次执行 '+stamp(p.plan.next)+'，'+stPlan(p.plan):'';
  const state=off||!r?'<span class="rw-status" data-tone="muted">'+(off?planState(p.plan):'未执行')+'</span>':tag(r.state);
  return '<li class="desk-conv desk-plan'+(p.fresh?' is-fresh':'')+(off?' is-off':'')+'"'+(need?' data-tone="bad"':'')+' data-plan="'+attr(p.plan?.id||r.plan)+'" data-rw="'+main[1]+'" data-id="'+attr(main[2])+'">'+
    '<div class="conv-head"><span class="conv-ic">'+rhIcon('calendar')+deskDot(mark,need?'执行失败':'有新结果')+'</span>'+deskName('conv-name',p.name,main,p.name+next)+state+'</div>'+
    '<div class="sub-say">'+planSay(p,off)+(need?deskDo(main,p.name):r&&r.state!=='运行中'?'<time>'+shortTime(p.at)+'</time>':'')+'</div></li>';
}
const planShow=6;
actions.deskOff=()=>deskKeep(()=>{desk.off=!desk.off;},'#desk-plans [data-rw=deskOff]');
// 停用的计划合成一行，点开列在下面；只有一个就直接列。
function planAllList(list){
  const off=list.filter(planOff),fold=off.length>1,main=fold?list.filter(p=>!planOff(p)):list,n={};
  for(const p of off){const k=planState(p.plan);n[k]=(n[k]||0)+1;}
  const kinds=Object.keys(n),text=kinds.length===1?off.length+' 个'+kinds[0]:off.length+' 个已停用：'+kinds.map(k=>n[k]+' 个'+k).join('，');
  return '<ul class="desk-plans">'+main.slice(0,planShow).map(planRow).join('')+'</ul>'+
    (main.length>planShow?'<button type="button" class="conv-more plan-more" data-rw="watchList" data-id=""><span>查看全部 '+list.length+' 个</span></button>':'')+
    (fold?'<button type="button" class="conv-more plan-more" data-rw="deskOff" data-id="" aria-expanded="'+desk.off+'"><span>'+text+'</span>'+deskFold+'</button>'+(desk.off?'<ul class="desk-plans">'+off.slice(0,planShow).map(planRow).join('')+'</ul>':''):'');
}
function deskPlanCard(){
  const list=planItems();
  return '<section id="desk-plans" aria-labelledby="desk-plans-title"><header class="desk-head"><h2 id="desk-plans-title">定时任务'+(list.length?' <span class="num">'+list.length+'</span>':'')+'</h2><div class="desk-tools">'+
    (list.length?btn('执行记录','tab','执行记录','link')+btn('管理','watchList','','link')+'</div></header><div class="plan-box">'+planAllList(list)+'</div>':
      '</div></header><div class="desk-empty"><span class="conv-ic">'+rhIcon('calendar')+'</span>'+hint('还没有定时任务。设好周期后按时执行，结果会列在这里。')+btn('新建定时任务','watchEdit','','')+'</div>')+'</section>';
}
function deskTasks(all){
  const list=deskFound(all),fresh=all.some(w=>w.fresh);
  const filters=deskGroups.map(g=>{const n=deskCount(all,g);return '<button type="button" data-rw="deskGroup" data-id="'+g+'" title="'+({'全部':'有任务或有新回复的对话','有更新':'有新回复，或者任务刚有变化','待处理':'等你确认，或者有失败要处理','进行中':'排队中和正在执行的','已完成':'已经跑完的'}[g]||'')+'" aria-pressed="'+(desk.group===g)+'">'+g+' <span class="num'+(g==='待处理'&&n?' is-need':'')+'">'+n+'</span></button>';}).join('');
  return '<section id="desk-tasks" aria-labelledby="desk-tasks-title"><header class="desk-head"><h2 id="desk-tasks-title">任务列表</h2>'+
    '<div class="desk-tools">'+
    (fresh?btn('全部标为已读','chatReadAll','','link'):'')+(desk.find?'<input type="search" data-desk-query value="'+esc(desk.query).replace(/"/g,'&quot;')+'" placeholder="对话、项目或任务" aria-label="搜索对话和任务">':'')+
    '<button type="button" class="desk-ic" data-rw="deskFind" aria-label="'+(desk.find?'收起搜索':'搜索对话和任务')+'" aria-expanded="'+desk.find+'">'+deskIcon(desk.find?'<path d="m6 6 12 12M18 6 6 18"/>':'<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>')+'</button>'+
    '</div><div class="detail-switch" role="group" aria-label="按状态筛选">'+filters+'</div></header><div class="desk-list">'+deskList(list)+'</div></section>';
}
document.addEventListener('input',e=>{
  if(!e.target.matches('[data-desk-query]'))return;
  desk.query=e.target.value;deskReset();
  deskPaint();
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&e.target.matches?.('[data-desk-query]')){e.preventDefault();actions.deskFind();}});
// 只重画列表，搜索框和输入法不受影响。
function deskPaint(){
  const body=document.querySelector('#desk-tasks .desk-list');if(!body)return;
  body.innerHTML=deskList(deskFound());body.scrollTop=desk.top;
}
document.addEventListener('scroll',e=>{if(e.target.matches?.('#desk-tasks .desk-list'))desk.top=e.target.scrollTop;else if(e.target.matches?.('#desk-plans .plan-box'))desk.planTop=e.target.scrollTop;},{capture:true,passive:true});
// 更新于：任务的状态或进度最后一次变化，或手动刷新的时间。
function deskStamp(){
  let sign=0;
  for(const r of runs())if(r.batch||isWatchRun(r))for(const c of r.id+r.state+(r.step||0)+'/'+count(r,'完成')+'/'+count(r,'失败'))sign=(sign*31+c.charCodeAt(0))|0;
  for(const x of SESSIONS)for(const c of x.id+(CONV[x.id]?.length||0)+(waitingOf(x.id)?'?':''))sign=(sign*31+c.charCodeAt(0))|0;
  const known=runState.deskSign;
  if(known!==sign||!runState.deskAt){
    const last=Math.max(0,...runs().filter(r=>r.batch||isWatchRun(r)).map(r=>Math.max(r.ended||0,r.at||0)));
    runState.deskAt=known===undefined&&last?Math.min(last,Date.now()):Date.now();runState.deskSign=sign;save();
  }
  return runState.deskAt;
}
const sinceText=t=>{const n=Math.max(0,Math.floor((Date.now()-t)/60000));return n<1?'刚刚':n<60?n+' 分钟前':n<1440?Math.floor(n/60)+' 小时前':Math.floor(n/1440)+' 天前';};
const deskClock=()=>{const t=sinceText(deskStamp());return t==='刚刚'?'刚刚更新':'更新于 '+t;};
function deskSummary(all){
  const need=deskCount(all,'待处理'),fresh=deskCount(all,'有更新'),live=all.filter(w=>w.live).length,plans=planItems(),bad=plans.filter(planNeeds).length,news=plans.filter(p=>p.fresh&&!planNeeds(p)).length;
  const go=(n,text,action,id,cls='')=>n?'<button type="button" class="desk-jump'+cls+'" data-rw="'+action+'" data-id="'+id+'">'+n+' '+text+'</button>':'';
  return [go(need,'段对话待处理','deskGroup','待处理',' is-need'),go(bad,'个定时任务执行失败','deskPlanBad','',' is-need'),
    go(fresh,'段有更新','deskGroup','有更新'),go(live,'段正在回答','deskGroup','进行中'),go(news,'个定时任务有新结果','deskPlanNews','')].filter(Boolean).join('，')||'没有待处理的事项';
}
// 只有一个失败的直接打开那一次；多个就列出失败的执行记录。
actions.deskPlanBad=()=>{
  const bad=planItems().filter(planNeeds);
  if(bad.length===1)return actions.run(bad[0].r.id);
  ui.recordPlan='';changeTab('执行记录');ui.unreadOnly=false;ui.statuses=['失败'];render();
};
actions.deskPlanNews=()=>{ui.recordPlan='';changeTab('执行记录');ui.unreadOnly=true;render();};
V.researchdesk=()=>{const all=threadWork();return page('<div class="research-desk"><header class="rw-head desk-top"><div><h1>工作台</h1><p>'+deskSummary(all)+'</p></div><div class="desk-top-act">'+
  '<span class="desk-updated" data-desk-clock data-tooltip="'+stamp(deskStamp())+'">'+deskClock()+'</span>'+
  '<button type="button" class="desk-ic" data-rw="deskRefresh" aria-label="刷新">'+deskIcon('<path d="M20 11a8 8 0 0 0-14-5L3 9m0-5v5h5M4 13a8 8 0 0 0 14 5l3-3m0 5v-5h-5"/>')+'</button>'+
  btn('新建对话','newThread','','primary')+'</div></header>'+deskTasks(all)+deskPlanCard()+'</div>');};
// 停在工作台时，时间会走，后台任务有变化也要跟上。
let deskSeen='';
setInterval(()=>{
  if(!document.hidden)researchHistoryList(); // 没有变化时不会重画
  const clock=document.querySelector('[data-desk-clock]');if(!clock)return;
  const at=deskStamp()+JSON.stringify(window.threadMarks()),text=deskClock(); // 状态和圆点有变化才重画
  if(deskSeen&&at!==deskSeen)watchRefresh();
  deskSeen=at;
  const now=document.querySelector('[data-desk-clock]');
  if(now&&now.textContent!==text)now.textContent=text;
},3000);
NAVNAME.researchdesk='工作台';NAV_ROUTE.researchdesk=NAV_ROUTE.watchdetail=1;NAV_PARENT.watchdetail='tasklist';NAVNAME.watchdetail='定时任务详情';
function tickWatch(){
  let changed=false;
  for(const p of watchPlans()){
    if(p.enabled&&p.until&&watchDate(Date.now())>p.until){p.enabled=false;save();changed=true;continue;}
    if(watchCatchUp(p))changed=true;
  }
  if(changed)watchRefresh();
}
setInterval(tickWatch,15000);
// 工作台上的对话进度：只换那一行的文字和进度条。
setInterval(()=>{
  const boxes=document.querySelectorAll('[data-chat-live]');
  if(!boxes.length)return;
  const live=window.liveReplies?.()||[];
  if([...boxes].some(b=>!live.some(x=>x.id===b.dataset.chatLive)))return watchRefresh();
  for(const box of boxes){
    const x=live.find(item=>item.id===box.dataset.chatLive);
    if(x)box.innerHTML=box.closest('#desk-tasks')?deskStage(x):chatStage(x);
  }
},700);
window.threadScheduleMenu=(id,row)=>watchPlans().filter(p=>p.session===id).map(p=>row('schedule-now:'+esc(p.id),'立即执行')+row('schedule-toggle:'+esc(p.id),p.enabled?'暂停计划':'恢复计划')).join('');
window.threadScheduleAction=(id,action)=>{
  const [op,key]=action.split(':'),plan=getPlan(key);
  if(plan?.session!==id)return;
  if(op==='schedule-now'){if(watchStart(plan,'手动运行')){render();toast('已开始执行，结果会写进这个对话');}else toast('这个计划正在执行');}
  else actions.watchToggle(key);
};
function threadFiles(){
  const messages=convOf(),files=[];
  for(const r of runs().filter(r=>r.session===sid()&&(r.artifact||count(r,'完成')))){
    const index=messages.findIndex(m=>m.cards?.some(c=>c.run===r.id));
    files.push({id:r.id,name:outputName(r),r,index});
  }
  for(const d of conversationDocuments().filter(d=>d.sid===sid())){
    if(!files.some(f=>f.name===d.name))files.push({id:d.key,name:d.name,d,index:messages.findIndex(m=>m.cards?.some(c=>JSON.stringify(c).includes(d.key)))});
  }
  if(window.artifactExtras)files.push(...window.artifactExtras(files));
  return files;
}
window.threadFileLinks=(m,i)=>{
  const last=convOf().findLastIndex(x=>x.role==='ai');
  const ids=threadFiles().filter(f=>f.index===i||(f.index<0&&i===last)).map(f=>f.id);
  // 卡片在 syncThreadDock 里填：图表节点要等这一轮画完才知道有哪些。
  return '<section class="reply-files" aria-label="产出文件" data-files="'+esc(JSON.stringify(ids)).replace(/"/g,'&quot;')+'"></section>';
};
window.threadWorkspaceFiles=threadFiles;
window.threadWorkspaceFileBody=async(f,box)=>{
  if(f.r?.virtualCell){box.innerHTML=virtualOutput(f.r);return;}
  if(await window.artifactPreview?.(f,box))return;
  const data=f.r?outputBlob(f.r):await f.d.make?.();
  const pre=document.createElement('pre');
  pre.textContent=(data instanceof Blob?await data.text():data)||f.d?.note||'暂无内容预览';
  box.append(pre);
};
window.threadWorkspaceDownload=f=>f.r?exportOutput(f.r):docDl(f.d);
document.addEventListener('click',e=>{
  const button=e.target.closest('[data-thread-ui]');
  if(button?.dataset.threadUi==='files')openThreadWorkspace();
});
// Keep the selection independent of the live conversation and of unrelated UI.
// 停在对话或任务详情里，就算看过那里的更新；窗口在后台时不算。
const renderBeforeWatchRead=render;
function readHere(){
  if(document.hidden)return;
  const r=S.route==='runview'&&getRun(ui.run);let seen=false;
  if(S.route==='chat')seen=readThread(sid());
  else if(r&&!noticeIsRead(r)){markNoticeRead(r);seen=true;}
  if(seen){save();researchHistoryList();}
}
render=function(){
  const result=renderBeforeWatchRead.apply(this,arguments),list=document.querySelector('#desk-tasks .desk-list');
  if(list)list.scrollTop=desk.top; // 列表在面板里滚动，重画后回到原处
  const plans=document.querySelector('#desk-plans .plan-box');if(plans)plans.scrollTop=desk.planTop;
  readHere();return result;
};
document.addEventListener('visibilitychange',readHere);
/* DESKTOP_MODULES */
