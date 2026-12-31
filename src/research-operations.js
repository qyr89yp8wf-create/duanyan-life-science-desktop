function rhIcon(kind){
 const paths={calendar:'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2M7 14h3M14 14h3M7 18h3',layers:'m12 3 10 5-10 5L2 8l10-5zm-10 9 10 5 10-5M2 16l10 5 10-5',clock:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.5V12l3 2',goal:'M12 2v3M12 19v3M2 12h3M19 12h3M19 12a7 7 0 1 1-14 0 7 7 0 0 1 14 0zm-4 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',chart:'M4 20V10M9 20V4M14 20v-7M19 20V7',search:'M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',check:'M8 12l3 3 5-6M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',play:'M10 8.5v7l5.5-3.5zM21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',bell:'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4',book:'M12 5C8 2 4 2 2 3v17c3-1 6-1 10 2 4-3 7-3 10-2V3c-2-1-6-1-10 2v17',message:'M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z',protein:'M8 6l8 12M8 18 16 6M8 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0zm14 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM8 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zm14 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0z'};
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
const watchClock=p=>!p.enabled?planState(p):p.next?stamp(p.next):'无下次执行';
const watchDate=t=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(t);
function ensureWatchThread(p){
  p.session ||= 'chat-'+p.id;
  if(!SESSIONS.some(x=>x.id===p.session))SESSIONS.unshift({id:p.session,title:p.name,at:nowStamp()});
  if(!CONV[p.session]?.length)CONV[p.session]=[
    {role:'me',text:planText(p),...(p.refs?.length?{sources:p.refs.map(x=>x.name)}:{})},
    {role:'ai',text:'已创建「'+p.name+'」，执行时间为'+stPlan(p)+'（北京时间）。后续结果将更新至此对话。',cards:[{t:'watchCard',id:uid('card'),plan:p.id}]}
  ];
}
// 一次执行 = 一条记录：先建「运行中」，逐步推进，跑完再写结果。记录里存下当时的名称、范围和指令，计划以后再改也不影响。
const watchPace=1100;
// 任务描述是唯一的任务内容。旧存档把范围和指令分开存，读的时候合成一段；两处相同的只留一份。
const planText=p=>[p.scope!==p.content&&!/^没有(填写|记录)$/.test(p.scope||'')&&p.scope,p.content].filter(Boolean).join('\n\n');
const isLiteraturePlan=p=>p.id===watchId&&planText(p)===watchScope+'\n\n'+literatureBrief;
// 长描述先收成四行，点「展开全文」看完整内容。
const planSay=text=>'<div class="plan-say"><p>'+esc(text)+'</p>'+(text.length>140||text.split('\n').length>4?'<button type="button" class="rw-btn link" data-plan-more aria-expanded="false">展开全文</button>':'')+'</div>';
document.addEventListener('click',e=>{const b=e.target.closest('[data-plan-more]');if(!b)return;const on=b.parentElement.classList.toggle('is-open');b.setAttribute('aria-expanded',String(on));b.textContent=on?'收起':'展开全文';});
const watchStepNames=example=>example?['确认检索范围','检索本地文献快照','核对历史记录','写出周报']:['读取任务描述','记录本次执行'];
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
  ]:[['任务描述',planText(r.snapshot)],['执行记录',window+'，未生成分析结果。']];
  return {report,example,known,window};
}
const watchMessage=r=>(CONV[r.session]||[]).find(m=>m.role==='ai'&&m.cards?.some(c=>c.t==='watchResult'&&c.run===r.id));
// 定时任务用哪个模型：不指定就跟随默认模型；指定的从已接入的模型里选，存成 {provider,model}，和 DSH 的写法一致。
const planPair=p=>p?.model&&msPairs().find(x=>x.sid===p.model.provider&&x.name===p.model.model);
const planModelLost=p=>!!p?.model&&!planPair(p);
const planModelName=p=>!p?.model?'默认模型（'+mActive().name+'）':planPair(p)?.label||p.model.model+'（已移除）';
const planModelRef=v=>{if(!v)return undefined;const [provider,...rest]=v.split('|');return {provider,model:rest.join('|')};};
const planModelValue=p=>p?.model?p.model.provider+'|'+p.model.model:'';
const planModelOptions=p=>{
  const now=planModelValue(p),one=(value,text)=>'<option value="'+esc(value)+'"'+(value===now?' selected':'')+'>'+esc(text)+'</option>';
  return one('','默认模型（'+mActive().name+'）')+msPairs().map(x=>one(x.sid+'|'+x.name,x.label)).join('')+(planModelLost(p)?one(now,planModelName(p)):'');
};
const planSnapshot=p=>({name:p.name,scope:'',content:planText(p),model:p.model||null,modelName:planModelName(p),tool:p.toolName||'',refs:(p.refs||[]).map(x=>x.name)});
const planGear=p=>[p.toolName||p.tool||'',...(p.refs||[]).map(x=>x.name||x)].join('|');
function watchStart(p,trigger,{due=null,at=Date.now(),instant=false}={}){
  if(watchActive(p))return null;
  const snapshot=planSnapshot(p);
  const r=record({name:p.name,source:'定时执行',session:p.session,plan:p.id,state:'运行中',at,scope:planText(p),entries:[{name:'执行记录',status:'等待',version:'v1'}]});
  Object.assign(r,{trigger,due,snapshot,steps:watchStepNames(isLiteraturePlan(p)),step:0});
  if(p.session&&CONV[p.session]?.length)CONV[p.session].push({role:'ai',at:nowStamp(),watch:true,text:'正在执行「'+p.name+'」。',cards:[{t:'watchResult',id:uid('card'),run:r.id}]});
  if(planModelLost(p)){watchEnd(r,'失败','所选模型「'+p.model.model+'」已移除，请编辑任务重新选择');return r;}
  const trouble=window.taskTrouble?.(p);if(trouble){watchEnd(r,'失败',trouble);return r;}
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
    summary:example?(known?'无新增内容，历史周报已收录 1 条':'补充发现 1 条'):'已记录执行，暂不生成分析结果'});
  if(example)r.paperId='34450029';
  r.entries=[{name:example?'周报预览':'执行记录',status:'完成',version:'v1'}];
  r.artifact={file:(example?r.snapshot.name:'执行记录_'+r.snapshot.name)+'_'+watchDate(r.at)+'.md',body:report.map(([h,t])=>'## '+h+'\n\n'+t).join('\n\n')};
  const m=watchMessage(r);
  if(m){
    m.text=example?'本次'+r.snapshot.name+'已完成。'+report[0][1]:'已记录「'+r.snapshot.name+'」的本次触发：'+window+'。自定义指令暂不生成分析结果，可下载执行记录查看指令和时间。';
    m.cot={t:'cot',id:uid('cot'),open:false,set:1,steps:example?[
      {n:'确认检索范围',d:window,k:'ctx'},{n:'检索本地文献快照',d:'按 single-cell、colorectal、immune 匹配，命中 1 条',k:'search'},
      {n:'核对历史记录',d:known?'历史周报已收录，本期略过':'历史周报未收录',k:'check'},{n:'写出周报',d:r.artifact.file,k:'out'}]:
      [{n:'读取任务描述',d:'任务描述共 '+planText(r.snapshot).length+' 字',k:'ctx'},{n:'记录本次执行',d:r.artifact.file,k:'out'}]};
  }
  watchNotify(r);save();keepNow();return r;
}
function watchEnd(r,state,reason){
  Object.assign(r,{state,reason,ended:Date.now(),fresh:false});
  r.entries=[{name:'执行记录',status:state==='失败'?'失败':'已停止',version:'v1',reason}];
  const m=watchMessage(r);if(m)m.text='「'+r.snapshot.name+'」'+(state==='失败'?'未执行完成':'已停止')+'。'+reason+'。';
  if(state==='失败')watchNotify(r);
  save();keepNow();
}
// 错过的、和上一次撞上的，合并成一条记录，写清原因和次数。
function watchSkip(p,times,reason){
  if(!times.length)return;
  const r=record({name:p.name,source:'定时执行',session:p.session,plan:p.id,state:'已跳过',at:times.at(-1),scope:planText(p),entries:[]});
  Object.assign(r,{trigger:'定时触发',due:times[0],missed:times.length,reason,snapshot:planSnapshot(p),steps:[],step:0});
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
  else if(watchActive(p))watchSkip(p,[...due,last],'上一次执行尚未结束');
  else{
    if(due.length)watchSkip(p,due,'应用未打开，仅补跑最近一次');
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
  const r=getRun(c.run);if(!r)return hint('该执行记录已删除。');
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
CARD.watchCard=c=>{const p=getPlan(c.plan);return p?'<section class="rw-panel rw-run-card watch-chat-card" data-run-card="'+esc(c.run||'')+'"><header><strong>'+esc(p.name)+'</strong>'+tag(p.enabled?'已启用':'已暂停')+'</header>'+hint(stPlan(p)+' · 北京时间')+'<footer class="rw-actions">'+btn('查看定时任务','watchOpen',p.id,'link')+(c.run?btn('首期周报','run',c.run,'link'):'')+'</footer></section>':hint('该定时任务已删除。');};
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
  return '<article class="task-card rd-plan"><header class="rd-card-head">'+rhIcon('clock')+
    btn(p.name,'watchOpen',p.id,'rd-title')+(unread?'<span class="rd-unread">'+unread+' 条未读</span>':'')+toggle+'</header><p class="rd-scope">'+esc(planText(p))+'</p>'+
    '<dl class="rd-times"><div><dt>执行周期</dt><dd>'+esc(stPlan(p))+' · 北京时间</dd></div>'+
    '<div><dt>下次执行</dt><dd>'+esc(watchClock(p))+'</dd></div>'+(p.until?'<div><dt>截止日期</dt><dd>'+esc(p.until)+'</dd></div>':'')+'</dl>'+
    '<footer class="rd-card-foot">'+(latest?btn('最近 '+stamp(latest.at),'run',latest.id,'link'):'<span>尚未执行</span>')+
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
    (p.name+' '+p.id+' '+planText(p)).toLowerCase().includes(query));
  if(!plans.length)return '<div class="is-empty-result">'+(query||ui.statuses.length?hint('没有匹配的定时任务。')+btn('清除筛选','clearTaskFilter','','link'):hint('暂无定时任务。')+btn('新建定时任务','watchEdit','','primary'))+'</div>';
  return planCards(plans);
}
actions.watchOpen=id=>{ui.watchId=id;remember();go('watchdetail');};
actions.clearTaskFilter=()=>{ui.query='';ui.statuses=[];ui.status='全部';remember();render();document.querySelector('[data-rw-query]')?.focus();};
actions.watchList=()=>changeTab('定时任务');
actions.chatReadAll=()=>{
  const fresh=threadWork().filter(w=>w.fresh),out=fresh.filter(w=>!w.subs.length&&!w.wait&&!w.live).length;
  for(const w of fresh)readThread(w.id,false);
  save();researchHistoryList();deskKeep(()=>{},'#wb-tasks .wb-tabs [aria-pressed=true]');
  if(fresh.length)toast('已将 '+fresh.length+' 段对话标为已读'+(out?'，其中 '+out+' 段仅有新回复，已从列表移出，仍可在侧栏查看':''));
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
    '<button type="button" class="rw-btn link watch-read-all" data-rw="watchReadAll"'+(unread?'':' disabled')+' title="不受筛选影响，将这 '+unread+' 条执行记录全部标为已读">全部标为已读'+(unread?'（'+unread+'）':'')+'</button>';
};
function watchRecordsContent(){
  const rows=watchRecordRows();
  // 记录会越积越多，先列 50 条，其余点开再看
  const limit=ui.recordLimit||50;
  if(rows.length)return watchRecordTable(rows.slice(0,limit))+(rows.length>limit?'<div class="watch-more">'+btn('再显示 '+Math.min(50,rows.length-limit)+' 条，共 '+rows.length+' 条','watchMore','','link')+'</div>':'');
  return '<div class="is-empty-result">'+(ui.unreadOnly&&!ui.query&&!ui.statuses.length?hint('没有未读的执行记录。')+btn('查看全部','watchClearRecords','','link'):
    ui.query||ui.statuses.length||ui.recordPlan?hint('没有匹配的执行记录。')+btn('清除筛选','watchClearRecords','','link'):hint('暂无执行记录。'))+'</div>';
}
actions.watchMore=()=>{ui.recordLimit=(ui.recordLimit||50)+50;remember();watchRefresh();};
actions.watchClearRecords=()=>{ui.query='';ui.statuses=[];ui.unreadOnly=false;ui.recordPlan='';remember();render();};
// 新建和编辑用同一个弹窗：任务名称、任务描述必填，执行时间三项排成一行。
// 「每天」和「每周几」合在一个下拉框里，选哪种都是三格，不会忽多忽少。
const planRepeat=p=>p.period==='weekly'?'weekly-'+(p.weekday??1):'daily';
const planRepeats=[['daily','每天'],...[1,2,3,4,5,6,0].map(n=>['weekly-'+n,'每周'+'日一二三四五六'[n]])];
actions.watchEdit=id=>{
  const old=id&&runState.plans[id];if(id&&!old)return toast('定时任务已删除');
  const p=old||{name:'',content:'',period:'daily',time:'09:00'},now=planRepeat(p);
  const need=text=>text+'<i class="need" aria-hidden="true">*</i>';
  const when=()=>{const [period,day]=e.repeat.value.split('-');return {period,weekday:Number(day??1),time:e.time.value,zone:'Asia/Shanghai',until:e.until.value||undefined};};
  const d=formDialog(old?'编辑定时任务':'新建定时任务',
    field(need('任务名称'),'<input name="name" aria-label="任务名称" placeholder="输入任务名称" maxlength="80" autocomplete="off" required value="'+esc(p.name)+'">')+
    '<div class="rw-field"><span>'+need('任务描述')+'</span>'+taskComposerHTML('任务描述','描述任务内容，输入 / 调用技能和专家，输入 @ 引用文件',planText(p),planModelOptions(p))+'</div>'+
    '<div class="wc-when">'+field('重复','<select name="repeat" aria-label="重复">'+planRepeats.map(([v,n])=>'<option value="'+v+'"'+(v===now?' selected':'')+'>'+n+'</option>').join('')+'</select>')+
    field('执行时间（北京时间）','<input required type="time" name="time" aria-label="执行时间" value="'+esc(p.time)+'">')+
    field('截止日期','<input type="date" name="until" aria-label="截止日期" data-empty="长期有效" value="'+esc(p.until||'')+'" min="'+watchDate(Date.now())+'">')+'</div>',
    old?'保存':'创建',v=>{
      const set={name:v.name.trim(),content:v.content.trim(),scope:'',...when(),model:planModelRef(v.model),...composer.read()};
      if(!old){
        const item={...set,id:uid('PLAN'),session:'',enabled:true,researchSchedule:true};
        item.next=planNext(item);runState.plans[item.id]=item;ensureWatchThread(item);composer.assign(item.session);save();selectThread(item.session);return;
      }
      if(!runState.plans[id])return toast('定时任务已删除，修改未保存');
      // 对话还叫原来的任务名时，跟着一起改；用户自己改过名的不动。
      const expired=planExpired(p),thread=SESSIONS.find(s=>s.id===p.session);if(thread?.title===p.name)thread.title=set.name;
      Object.assign(p,set);if(expired)p.enabled=true;p.next=planNext(p);
      if(liveThread(p.session))composer.assign(p.session);save();actions.watchOpen(id);
    });
  d.classList.add('watch-form-dialog');
  const f=d.querySelector('form'),e=f.elements,ok=d.querySelector('.primary'),foot=d.querySelector('.rw-dialog-actions');
  const say=document.createElement('p');say.className='wc-why';say.setAttribute('role','status');foot.prepend(say);
  let composer,first='';
  const stamped=()=>JSON.stringify([...['name','content','repeat','time','until','model'].map(k=>e[k].value),composer.stamp()]);
  // 底部左侧固定一行：填写正常时显示下次执行时间，有问题时换成原因，弹窗高度不变。
  const sync=()=>{
    const w=when(),next=w.time?planNext(w):0;
    const bad=planModelLost({model:planModelRef(e.model.value)})?'所选模型已移除，请重新选择':composer?.trouble()||
      (w.until&&w.until<watchDate(Date.now())?'截止日期已过，请重新选择':w.time&&!next?'截止日期前没有可执行的时间，请调整':'');
    say.dataset.tone=bad?'error':'';say.textContent=bad||(old&&!p.enabled&&!planExpired(p)?'当前已暂停':next?'下次执行 '+planNextText({next}):'');say.title=say.textContent;
    ok.disabled=!!bad||!next||!e.name.value.trim()||!e.content.value.trim();
  };
  const leave=()=>{
    if(stamped()===first)return d.close();
    modal(old?'放弃修改':'放弃新建','<p>已填写的内容不会保存。</p>','放弃',()=>d.close());
  };
  const close=document.createElement('button');close.className='wc-close';close.type='button';close.textContent='×';close.setAttribute('aria-label','关闭');close.onclick=leave;d.querySelector('h2').append(close);
  d.querySelector('[data-cancel]').onclick=leave;
  d.addEventListener('cancel',ev=>{if(ev.target===d){ev.preventDefault();leave();}});
  // 在名称里按回车是去填描述，不直接提交。
  e.name.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&!ev.isComposing){ev.preventDefault();e.content.focus();}});
  f.addEventListener('input',sync);f.addEventListener('change',sync);
  composer=mountTaskComposer(d,{tool:p.tool,refs:p.refs,session:p.session,onchange:sync});first=stamped();sync();
};
actions.watchToggle=id=>{const p=runState.plans[id];if(planExpired(p)){actions.watchEdit(id);toast('截止日期已过，请先修改');return;}p.enabled=!p.enabled;if(p.enabled)p.next=planNext(p);save();render();};
// 删除计划只停掉以后的执行；已经生成的报告和对话都保留。
actions.watchRemove=id=>{
  const p=runState.plans[id];if(!p)return;
  confirmRemoval('删除定时任务「'+p.name+'」？删除后不再执行，已有的 '+watchRuns(p).length+' 条执行记录和来源对话将保留。',()=>{
    const live=watchActive(p);if(live)watchEnd(live,'已停止','计划已删除');
    delete runState.plans[id];(runState.removedPlans||=[]).push(id);
    // 执行记录正按这个计划筛选时一并取消，不然记录会凭空少一截
    if(ui.recordPlan===id){ui.recordPlan='';remember();}
    save();changeTab('定时任务');toast('已删除定时任务，执行记录保留');
  });
};
actions.watchNow=id=>{
  const p=runState.plans[id];if(!p)return;
  if(watchActive(p)){toast('该计划正在执行');return showRun(watchActive(p).id);}
  showRun(watchStart(p,'手动运行').id);
};
actions.watchStop=id=>{const r=getRun(id);if(r?.state==='运行中'){watchEnd(r,'已停止','用户已停止本次执行');watchRefresh();}};
actions.watchAgain=id=>{
  const r=getRun(id),p=runState.plans[r?.plan];
  if(!p)return toast('计划已删除，无法重新运行');
  if(watchActive(p))return toast('该计划正在执行');
  showRun(watchStart(p,'重新运行').id);
};
actions.watchReadAll=()=>{let n=0;for(const r of runs())if(watchUnread(r)){markNoticeRead(r);n++;}save();researchHistoryList();render();if(n)toast('已将 '+n+' 条执行记录标为已读');};
actions.watchRecords=id=>{ui.recordPlan=id||'';changeTab('执行记录');};
V.watchdetail=()=>{
  const p=runState.plans[ui.watchId];
  if(!p)return page(detailHeader(btn('← 返回任务管理','watchList','','back'),'定时任务已删除',''));
  const records=watchRuns(p);
  const live=watchActive(p),unread=records.filter(watchUnread).length;
  const resume=planExpired(p)?btn('修改截止日期','watchEdit',p.id):btn(p.enabled?'暂停计划':'恢复计划','watchToggle',p.id);
  const actions=btn('删除','watchRemove',p.id,'is-danger')+btn('编辑','watchEdit',p.id)+resume+
    (live?btn('停止本次','watchStop',live.id,'primary'):btn('立即运行','watchNow',p.id,'primary'));
  return page(detailHeader(btn('← 返回任务管理','watchList','','back'),p.name,'定时任务',actions,tag(planState(p)))+
    (live?'<section class="detail-summary watch-running"><h2>正在执行</h2>'+watchLive(live)+hint(live.trigger+' · 开始于 '+stamp(live.at))+'</section>':'')+
    '<section class="detail-summary detail-columns"><div><h2>任务描述</h2>'+planSay(planText(p))+
    (liveThread(p.session)?btn('来源对话','thread',p.session,'link'):'')+'</div>'+
    '<div><h2>执行计划</h2><dl><dt>执行周期</dt><dd>'+esc(stPlan(p))+' · 北京时间</dd><dt>下次执行</dt><dd>'+esc(watchClock(p))+'</dd>'+
    (p.until?'<dt>截止日期</dt><dd>'+esc(p.until)+'</dd>':'')+'<dt>模型</dt><dd>'+esc(planModelName(p))+'</dd>'+(p.tool?'<dt>工具</dt><dd>'+esc(p.toolName||p.tool)+'</dd>':'')+(p.refs?.length?'<dt>引用文件</dt><dd>'+esc(p.refs.map(x=>x.name).join('、'))+'</dd>':'')+(window.taskGroupName?.(p.session)?'<dt>所属项目</dt><dd>'+esc(taskGroupName(p.session))+'</dd>':'')+'</dl></div></section>'+
    '<section><header class="rd-heading"><h2>'+rhIcon('clock')+'执行记录 <small>'+records.length+'</small></h2>'+
    (unread?'<span class="rd-unread">'+unread+' 条未读</span>':'')+(records.length>1?btn('在执行记录中查看','watchRecords',p.id,'link'):'')+'</header>'+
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
  const when=r.due&&Math.abs(r.due-r.at)>60000?'原定 '+stamp(r.due)+' · 实际 '+stamp(r.at):stamp(r.at);
  const facts='<dl><dt>触发方式</dt><dd>'+esc(r.trigger||'定时触发')+'</dd><dt>执行时间</dt><dd>'+when+'</dd>'+
    '<dt>用时</dt><dd>'+esc(watchTook(r))+'</dd>'+(r.reason?'<dt>原因</dt><dd>'+esc(r.reason)+(r.missed>1?'（合并 '+r.missed+' 次）':'')+'</dd>':'')+
    '<dt>任务描述</dt><dd>'+planSay(r.snapshot?planText(r.snapshot):r.scope)+'</dd>'+(r.snapshot?.modelName?'<dt>模型设置</dt><dd>'+esc(r.snapshot.modelName)+'</dd>':'')+(r.snapshot?.tool?'<dt>工具</dt><dd>'+esc(r.snapshot.tool)+'</dd>':'')+(r.snapshot?.refs?.length?'<dt>引用文件</dt><dd>'+esc(r.snapshot.refs.join('、'))+'</dd>':'')+'</dl>'+
    (plan&&r.snapshot&&(planText(r.snapshot)!==planText(plan)||r.snapshot.modelName&&planModelValue(r.snapshot)!==planModelValue(plan)||planGear(r.snapshot)!==planGear(plan))?hint('计划在本次执行后有修改，以上为当时使用的版本。'):'');
  const flip='<nav class="watch-flip">'+(prev?btn('← 上一次 '+stamp(prev.at),'run',prev.id,'link'):'')+(next?btn('下一次 '+stamp(next.at)+' →','run',next.id,'link'):'')+'</nav>';
  const body=r.watchReport?'<article class="rw-panel watch-report">'+r.watchReport.map(([h,t])=>'<section><h2>'+esc(h)+'</h2><p>'+esc(t).replace('https://pubmed.ncbi.nlm.nih.gov/34450029/','<a href="https://pubmed.ncbi.nlm.nih.gov/34450029/" target="_blank" rel="noopener">PubMed 原文条目 ↗</a>')+'</p></section>').join('')+'</article>'
    :r.state==='运行中'?'<section class="rw-panel watch-running"><h2>正在执行</h2>'+watchLive(r)+'</section>'
    :'<section class="rw-panel"><h2>本次未产出报告</h2>'+hint(watchLine(r)||'本次执行未生成结果。')+(plan?'':hint('计划已删除，无法重新运行。'))+'</section>';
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
  if(!m||m.role!=='ai'||m._live||m.stopped)return null;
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
  return [w.wait&&'待确认：'+w.wait.name,w.reply&&'有新回复',done.length===1?'任务'+stateName(done[0].r.state):done.length&&done.length+' 个任务有更新',late.length&&'定时任务'+(late.some(p=>p.group==='待处理')?'执行失败':'有新结果')].filter(Boolean).join('，');
}
// 侧栏、项目行和工作台共用的一列圆点。三种，按要紧程度取第一个：
//   need 琥珀实心 要你动手（等你确认、有失败要处理），处理完才消失，看一眼不消失
//   new  青实心   有更新（新回复、任务跑完），看过就消失
//   live 青空心   正在执行，跑完自己会变成 new
const markDot=w=>{
  const has=new Set([...w.subs,...w.plans].map(s=>s.group));
  return w.wait||has.has('待处理')?'need':w.fresh||w.plans.some(p=>p.fresh)?'new':w.live?'live':'';
};
const dotWhy={need:'待处理',new:'有更新',live:'正在执行'};
window.threadMarks=()=>Object.fromEntries(threadWork().filter(w=>w.id).map(w=>{
  const dot=markDot(w);
  return [w.id,{dot,why:markWhy(w)||dotWhy[dot]||''}];
}).filter(([,m])=>m.dot));
window.threadTasks=id=>{const w=threadWork().find(w=>w.id===id);return w?[...w.subs,...w.plans]:[];};
const atMs=at=>{const t=Date.parse(String(at||'').replace(' ','T'));return Number.isFinite(t)?t:0;};
// 工作台：左边任务列表按对话分组，右边定时任务。要紧的任务逐条列，跑完看过的合成一行。
const deskGroups=['全部','有更新','待处理','进行中','已完成'],deskFirst=4,deskStep=20,deskMax=60;
const desk={group:'全部',query:'',find:false,limit:deskMax,more:{},top:0}; // top 是列表自己的滚动位置
// 重画后保持原来的滚动位置；内容变短时先把差的高度补上，避免页面往回跳。
function deskKeep(change,focus){
  const view=document.getElementById('view'),box=view.querySelector('.page-scroll')||view,top=box.scrollTop;
  change();render();
  const next=document.getElementById('view').querySelector('.page-scroll')||view,desk=next.querySelector('.wb')||next.closest('.wb');
  const lack=top-(next.scrollHeight-next.clientHeight);
  if(lack>0&&desk)desk.style.paddingBottom=lack+'px';
  next.scrollTop=top;
  (typeof focus==='function'?focus():document.querySelector(focus))?.focus({preventScroll:true});
}
const deskReset=()=>{Object.assign(desk,{limit:deskMax,more:{},top:0});};
actions.deskGroup=id=>deskKeep(()=>{desk.group=id;deskReset();},'#wb-tasks .wb-tabs [data-id="'+id+'"]');
// 搜索平时收成一个图标；收起时清掉关键词，不留一个看不见的筛选。
actions.deskFind=()=>deskKeep(()=>{desk.find=!desk.find;if(!desk.find&&desk.query){desk.query='';deskReset();}},()=>document.querySelector(desk.find?'[data-desk-query]':'#wb-tasks [data-rw=deskFind]'));
actions.deskClear=()=>deskKeep(()=>{Object.assign(desk,{group:'全部',query:'',find:false});deskReset();},'#wb-tasks .wb-tabs [aria-pressed=true]');
actions.deskRefresh=()=>{
  tickWatch();for(const r of runs())if(r.largeFasta)fastaProgress(r);
  deskStamp();runState.deskAt=Date.now();save();
  deskKeep(()=>{},'[data-rw=deskRefresh]');
  document.querySelector('[data-rw=deskRefresh]')?.classList.add('is-spin');
};
// 一段对话在某个筛选下有没有要显示的内容。筛选上的数字和列表用同一个判断，两边不会对不上。
const deskHas={
  全部:w=>w.wait||w.live||w.reply||w.subs.length,
  有更新:w=>w.wait||w.fresh,
  待处理:w=>w.wait||w.subs.some(s=>s.group==='待处理'),
  进行中:w=>w.live||w.subs.some(s=>s.group==='进行中'),
  已完成:w=>w.subs.some(s=>s.group==='已完成')
};
// 命中的对话和其中命中的任务。待处理排在最前，其次是有更新的、进行中的，再按更新时间。
function deskFound(all=threadWork(),g=desk.group){
  const q=desk.query.trim().toLowerCase(),list=[];
  for(const w of all.filter(w=>deskHas[g](w))){
    const titled=!q||[w.title,w.session&&projectOf(w.id),w.wait?.name].join(' ').toLowerCase().includes(q);
    const subs=w.subs.filter(s=>(g==='全部'||(g==='有更新'?s.fresh:s.group===g))&&(titled||s.text.includes(q)));
    if(titled||subs.length)list.push({...w,shown:subs});
  }
  const rank=w=>deskHas.待处理(w)?1:w.fresh?2:deskHas.进行中(w)?3:4;
  return list.sort((a,b)=>rank(a)-rank(b)||b.at-a.at);
}
const projectOf=id=>chatGroups.find(g=>g.members.includes(id))?.name||'';
actions.deskMore=id=>deskKeep(()=>{desk.more[id]=desk.more[id]?0:deskFirst;},()=>document.querySelector('#wb-tasks [data-rw=deskMore][data-id="'+CSS.escape(id)+'"]'));
actions.deskNext=id=>{const n=desk.more[id];deskKeep(()=>{desk.more[id]=n+deskStep;},()=>document.querySelectorAll('#wb-tasks .wb-sub[data-of="'+CSS.escape(id)+'"]')[n]?.querySelector('.wb-subname'));};
actions.deskRest=()=>{const n=desk.limit;deskKeep(()=>{desk.limit=n+deskMax;},()=>document.querySelectorAll('#wb-tasks .wb-conv')[n]?.querySelector('button'));};
// 从任务页打开来源对话：停在提交这个任务的那张卡片上，卡片底下垫一层浅蓝色块，两秒后淡去；侧边栏同时露出当前对话。
const taskPages=['tasklist','batchdetail','runview','watchdetail'];
function markSource(card){
  document.querySelectorAll('.from-task').forEach(e=>e.classList.remove('from-task','is-fading'));
  if(!card)return;
  card.classList.add('from-task');
  setTimeout(()=>card.classList.add('is-fading'),2000);
  setTimeout(()=>card.classList.remove('from-task','is-fading'),3200);
}
actions.thread=id=>{
  const from=S.route,row=document.activeElement?.closest?.('#view :is(tr,article)');
  const ids=row?[...row.querySelectorAll('[data-rw][data-id]')].map(b=>b.dataset.id):from==='watchdetail'?[ui.watchId]:[ui.run];
  const mine=taskPages.includes(from)?ids.flatMap(x=>{const r=getRun(x);return r?.batch?[x,...related('batch',r.batch).map(y=>y.id)]:[x,...related('batch',x).map(y=>y.id)];}).filter(Boolean):[];
  selectThread(id);
  if(!mine.length||S.route!=='chat')return;
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    const hit=mine.map(x=>[...document.querySelectorAll('#view .turn-ai [data-rw][data-id="'+CSS.escape(x)+'"],#view .turn-ai [data-fasta-task="'+CSS.escape(x)+'"]')].at(-1)).find(Boolean);
    const last=[...document.querySelectorAll('#view .turn-ai')].at(-1); // 对话里没有任务卡片时，落在最后一条回答上
    const card=hit?.closest('.rw-run-card,.rw-output')||(hit?.closest('.turn-ai')||last)?.querySelector('.turn-b')||hit?.closest('.turn-ai')||last;
    if(card){card.scrollIntoView({block:'center'});markSource(card);}
    document.querySelector('#side .history-item.is-current')?.scrollIntoView({block:'nearest'});
  }));
};
// 去确认：回到对话，停在等待确认的那张卡片。
actions.deskConfirm=id=>{
  selectThread(id);
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    const last=[...document.querySelectorAll('#view .turn-ai')].at(-1),card=last?.querySelector('.turn-b>[data-kind],.card-actions')||last;
    card?.scrollIntoView({block:'center'});card?.classList.add('is-target');setTimeout(()=>card?.classList.remove('is-target'),1600);
    card?.querySelector('button.primary,textarea,button')?.focus({preventScroll:true});
  }));
};
const attr=text=>esc(text).replace(/"/g,'&quot;');
const saySpan=text=>'<span title="'+attr(text)+'">'+esc(text)+'</span>';
const wbGo='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>';
const deskFold='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
const deskChat='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 4.5h13a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2H12l-4.5 3.5V17h-2a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2z"/></svg>';
// 工作台每一行最后都是同一个「查看详情」：对话行去对话（等确认的停在那张卡片），只有一个任务的直接进任务，任务行进任务。
const wbDetail=(action,id,about,cls='')=>'<button type="button" class="rw-btn wb-act'+cls+'" data-rw="'+action+'" data-id="'+attr(id)+'" aria-label="'+attr('查看详情：'+about)+'">查看详情</button>';
// 搜索命中的字标出来；没在搜索时原样输出。
function wbHit(text){
  const q=desk.query.trim().toLowerCase(),low=String(text).toLowerCase();
  if(!q)return esc(text);
  let out='',at=0,i;
  while((i=low.indexOf(q,at))>=0){out+=esc(text.slice(at,i))+'<mark>'+esc(text.slice(i,i+q.length))+'</mark>';at=i+q.length;}
  return out+esc(text.slice(at));
}
const wbName=(cls,name,action,id,title=name,go=wbGo)=>'<button type="button" class="rw-btn link '+cls+'" data-rw="'+action+'" data-id="'+attr(id)+'" title="'+attr(title)+'"><span>'+(cls==='wb-name'&&action!=='thread'?esc(name):wbHit(name))+'</span>'+go+'</button>';
// 任务和对话同名时写处理了多少条，不把同一句话写两遍。
const nameOf=(s,w)=>s.name.trim()===w.title.trim()?'批量任务 · '+s.r.entries.length+' 条':s.name;
// 说明回答「现在怎么样了」，只有文字：在跑写数量，跑完写产出，失败写原因，停下写停在哪。
function taskSayText(r){
  const total=r.entries.length,done=count(r,'完成'),bad=count(r,'失败')+count(r,'输入有误');
  if(stateGroup(r.state)==='待处理')return failureText(r).replace(/\n/g,'；')||r.need||'没有记录原因';
  if(r.state==='运行中')return done+' / '+total+(bad?'，'+bad+' 条失败':'');
  if(r.state==='排队中')return total+' 条等待执行';
  if(r.state==='已停止')return '已停止于 '+done+' / '+total+' 条';
  return r.artifact?.file||(done===total?total+' 条':done+' / '+total+' 条'); // 文件名只是任务名加后缀时不重复写
}
const deskStage=x=>saySpan((x.total?'第 '+x.step+' / '+x.total+' 步 · ':'')+x.stage);
// 属于项目的对话用项目图标，和侧栏同一套；没有项目的用对话图标。
function convIcon(id){
  const g=chatGroups.find(g=>g.members.includes(id));if(!g)return deskChat;
  if(Object.hasOwn(groupIconPaths,g.icon))return projectIcon(g.icon);
  return window.projectSymbol?.(g.name)||projectIcon('文件夹');
}
// 一条行只写一个状态：等确认、失败、部分失败、进行中、排队中、已停止、已完成，取最要紧的那个。
const wbOrder=['待确认','失败','部分成功','待补充','运行中','排队中','已停止','已完成'];
// 几个任务合成一句：各种状态有几个，要紧的写在前面。
function wbCount(subs){
  const n={},order=['失败','部分失败','待补充','进行中','排队中','已停止','已完成'];
  for(const s of subs){const k=stateName(s.r.state);n[k]=(n[k]||0)+1;}
  return subs.length+' 个任务：'+Object.keys(n).sort((a,b)=>order.indexOf(a)-order.indexOf(b)).map(k=>n[k]+' 个'+k).join('、');
}
const replyText=w=>{const m=(CONV[w.id]||[]).findLast(m=>m.role==='ai');return String(m?.text||'').replace(/[#*`>]/g,'').replace(/\s+/g,' ').trim().slice(0,120);};
// 展开后的任务：任务名、原因或产出、状态、查看详情。和上一条原因一样的写「同上」。
function wbSub(s,w,last,same){
  const main=taskMain(s.r),name=nameOf(s,w),say=taskSayText(s.r);
  return '<li class="wb-sub'+(last?' is-last':'')+'" data-of="'+attr(w.id)+'" data-rw="'+main[1]+'" data-id="'+attr(s.r.batch)+'">'+wbName('wb-subname',name,main[1],s.r.batch,name,'')+
    '<span class="wb-subsay" title="'+attr(say)+'">'+(same?'同上':esc(say))+'</span><span class="wb-state">'+tag(s.r.state)+'</span><span class="wb-do">'+wbDetail(main[1],s.r.batch,name,' is-text')+'</span></li>';
}
// 一段对话一条行：图标、名称、一句现状、状态标签、查看详情。任务多于一个时可以展开。
function wbConv(w,first){
  const g=desk.group,waitOn=!!w.wait&&['全部','有更新','待处理'].includes(g),liveOn=!!w.live&&['全部','进行中'].includes(g),subs=w.shown,one=subs.length===1?subs[0]:null;
  const has=new Set(subs.map(s=>s.r.state));if(waitOn)has.add('待确认');if(liveOn)has.add('运行中');
  const state=wbOrder.find(s=>has.has(s))||[...has][0]||'',say=[];
  if(waitOn)say.push(saySpan('待确认：'+w.wait.name+(w.wait.why?'，'+w.wait.why:'')));
  if(liveOn)say.push('<span class="wb-live" data-chat-live="'+attr(w.id)+'">'+deskStage(w.live)+'</span>');
  if(one)say.push(saySpan(nameOf(one,w)+' · '+taskSayText(one.r)));
  else if(subs.length)say.push(saySpan((waitOn||liveOn?'另有 ':'')+wbCount(subs)));
  if(!say.length)say.push(saySpan(replyText(w)||'新回复'));
  const open=subs.length>1?desk.more[w.id]||0:0,shown=open?subs.slice(0,open):[],left=subs.length-shown.length;
  const mark=w.reply?'新回复':subs.some(s=>s.fresh&&s.group==='已完成')?'刚完成':'';
  const go=waitOn?['deskConfirm',w.id]:one?[taskMain(one.r)[1],one.r.batch]:w.id?['thread',w.id]:['deskMore',w.id];
  let prev='';
  return '<li class="wb-conv'+(first?' is-first':'')+'" data-of="'+attr(w.id)+'"'+(w.id?' data-rw="thread" data-id="'+attr(w.id)+'"':'')+'><span class="wb-tile">'+(w.id?convIcon(w.id):rhIcon('layers'))+'</span>'+
    '<div class="wb-text"><div class="wb-line">'+(w.id?wbName('wb-name',w.title,'thread',w.id,w.title,''):'<b class="wb-name"><span>'+esc(w.title)+'</span></b>')+(mark?'<em class="wb-new">'+mark+'</em>':'')+
    (subs.length>1?'<button type="button" class="wb-fold" data-rw="deskMore" data-id="'+attr(w.id)+'" aria-expanded="'+!!open+'" aria-label="'+(open?'收起':'展开')+' '+subs.length+' 个任务">'+deskFold+'</button>':'')+(w.id?'<i class="wb-go" aria-hidden="true">'+wbGo+'</i>':'')+'</div>'+
    '<div class="wb-say">'+say.join('<i aria-hidden="true"> · </i>')+'</div></div>'+
    '<span class="wb-state">'+(state?tag(state):'')+'</span><span class="wb-do">'+wbDetail(go[0],go[1],w.title)+'</span></li>'+
    shown.map((s,i)=>{const say=taskSayText(s.r),same=say===prev;prev=say;return wbSub(s,w,i===shown.length-1&&left<=0,same);}).join('')+
    (open&&left>0?'<li class="wb-rest" data-of="'+attr(w.id)+'"><button type="button" class="rw-btn link wb-more" data-rw="deskNext" data-id="'+attr(w.id)+'"><span>另有 '+left+' 个任务</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button></li>':'');
}
const wbRank=w=>deskHas.待处理(w)?1:w.fresh?2:deskHas.进行中(w)?3:4;
function deskList(list){
  if(list.length){let prev=0;return '<ul class="wb-convs">'+list.slice(0,desk.limit).map(w=>{const r=wbRank(w),first=prev&&r!==prev;prev=r;return wbConv(w,first);}).join('')+'</ul>'+(list.length>desk.limit?'<button type="button" class="rw-btn link wb-more is-end" data-rw="deskRest" data-id=""><span>再显示 '+Math.min(deskMax,list.length-desk.limit)+' 段对话</span></button>':'');}
  const q=desk.query.trim(),text=q?'未找到「'+q+'」。':{全部:'暂无需要查看的任务。对话有新回复或从对话中提交任务后，将显示在此处。',有更新:'暂无更新。',待处理:'暂无待处理的任务。',进行中:'暂无进行中的任务。',已完成:'暂无已完成的任务。'}[desk.group];
  return '<div class="wb-empty"><span class="wb-tile">'+(q?'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>':desk.group==='待处理'?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>':deskChat)+'</span>'+hint(text)+(q?btn('清除筛选','deskClear','',''):desk.group==='全部'?btn('新建对话','newThread','',''):'')+'</div>';
}
// 定时任务：一个任务一张卡片。名称和这次执行的状态、进展的描述、上次执行的时间；整张点开看详情。
const planStage=r=>{const n=r.steps?.length||1,i=Math.min(r.step||0,n-1);return saySpan('第 '+(i+1)+' / '+n+' 步 · '+(r.steps?.[i]||'正在执行'));};
const runAct=r=>[r.state==='运行中'?'查看进度':stateGroup(r.state)==='待处理'?'处理异常':r.state==='已完成'&&(r.artifact||count(r,'完成'))?'查看结果':'查看详情','run',r.id];
function planNextText(p){
  if(!p.next)return '';
  const day=dayOf(p.next),at=stamp(p.next);
  return (day===dayOf(Date.now())?'今天':day===dayOf(Date.now()+864e5)?'明天':at.slice(0,5))+' '+at.slice(-5);
}
// 停用的计划不在工作台列出（去「管理」里看）；刚有结果还没看过、或者还在跑的照常列。
const planOff=p=>!!p.plan&&!p.plan.enabled&&!p.fresh&&p.r?.state!=='运行中';
function wbPlan(p){
  const r=p.r,main=!r?['watchOpen',p.plan.id]:['run',r.id];
  const next=p.plan?.enabled&&p.plan.next?'\n下次执行 '+stamp(p.plan.next)+'，'+stPlan(p.plan):'';
  const say=!r?saySpan('尚未执行'):r.state==='运行中'?'<span class="wb-live" data-watch-say="'+attr(r.id)+'">'+planStage(r)+'</span>':
    saySpan(stateGroup(r.state)==='待处理'?watchWhy(r)||'没有记录失败原因':(p.plan?'':'计划已删除，')+(watchLine(r)||stateName(r.state)));
  const when=!r?(p.plan.next?planNextText(p.plan)+' 首次执行':'无下次执行'):r.state==='运行中'?shortTime(r.at)+' 开始执行':'上次执行 '+shortTime(p.at);
  return '<li class="wb-plan'+(p.fresh?' is-fresh':'')+'" data-plan="'+attr(p.plan?.id||r.plan)+'" data-rw="'+main[0]+'" data-id="'+attr(main[1])+'"><span class="wb-tile">'+rhIcon('clock')+'</span>'+
    '<div class="wb-text"><div class="wb-line">'+wbName('wb-name',p.name,main[0],main[1],p.name+next)+'<span class="wb-state">'+(r?tag(r.state):'<span class="rw-status" data-tone="neutral">未执行</span>')+'</span></div>'+
    '<div class="wb-say">'+(p.fresh&&!planNeeds(p)?'<em class="wb-new">新结果</em>':'')+say+'</div><time class="wb-when">'+esc(when)+'</time></div></li>';
}
const planShow=6;
function deskPlanCard(){
  const list=planItems().filter(p=>!planOff(p));
  return '<section id="wb-plans" aria-labelledby="wb-plans-title"><header class="wb-head"><h2 id="wb-plans-title">定时任务'+(list.length?' <span class="num">'+list.length+'</span>':'')+'</h2><div class="wb-tools">'+
    btn('执行记录','tab','执行记录','link')+btn('管理','watchList','','link')+'</div></header>'+
    (list.length?'<ul class="wb-cards">'+list.slice(0,planShow).map(wbPlan).join('')+'</ul>'+(list.length>planShow?'<button type="button" class="rw-btn link wb-more is-end" data-rw="watchList" data-id=""><span>查看全部 '+list.length+' 个</span></button>':''):
      '<div class="wb-empty is-card">'+hint('暂无定时任务。')+btn('新建定时任务','watchEdit','','')+'</div>')+'</section>';
}
function deskTasks(all){
  const list=deskFound(all),fresh=all.some(w=>w.fresh);
  const filters=deskGroups.map(g=>{const n=deskFound(all,g).length;return '<button type="button" class="'+(n||g==='全部'?'':'is-zero')+'" data-rw="deskGroup" data-id="'+g+'" title="'+({'全部':'有任务或有新回复的对话','有更新':'有新回复，或任务状态刚发生变化','待处理':'待确认，或有失败任务需处理','进行中':'排队中和正在执行的任务','已完成':'已执行完成的任务'}[g]||'')+'" aria-pressed="'+(desk.group===g)+'">'+g+' <span class="num'+(g==='待处理'&&n?' is-need':'')+'">'+n+'</span></button>';}).join('');
  // 搜索向左展开，「全部标为已读」一直在最右，位置不动。
  return '<section id="wb-tasks" aria-labelledby="wb-tasks-title"><header class="wb-head"><h2 id="wb-tasks-title">任务列表</h2><div class="wb-tools">'+
    (desk.find?'<input type="search" data-desk-query value="'+attr(desk.query)+'" placeholder="对话、项目或任务" aria-label="搜索对话和任务">':'')+
    '<button type="button" class="wb-ic" data-rw="deskFind" aria-label="'+(desk.find?'收起搜索':'搜索对话和任务')+'" aria-expanded="'+desk.find+'"><svg viewBox="0 0 24 24" aria-hidden="true">'+(desk.find?'<path d="m6 6 12 12M18 6 6 18"/>':'<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>')+'</svg></button>'+
    '<button type="button" class="rw-btn link" data-rw="chatReadAll" data-id=""'+(fresh?'':' disabled')+'>全部标为已读</button>'+
    '</div></header><div class="wb-tabs" role="group" aria-label="按状态筛选">'+filters+'</div><div class="wb-list">'+deskList(list)+'</div></section>';
}
document.addEventListener('input',e=>{
  if(!e.target.matches('[data-desk-query]'))return;
  desk.query=e.target.value;deskReset();
  deskPaint();
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&e.target.matches?.('[data-desk-query]')){e.preventDefault();actions.deskFind();}});
// 只重画列表，搜索框和输入法不受影响。
function deskPaint(){
  const body=document.querySelector('#wb-tasks .wb-list');if(!body)return;
  body.innerHTML=deskList(deskFound());body.scrollTop=desk.top;
  // 页签上的数字跟着搜索变
  const all=threadWork();document.querySelectorAll('#wb-tasks .wb-tabs button').forEach(b=>{const g=b.dataset.id,n=deskFound(all,g).length,num=b.querySelector('.num');num.textContent=n;num.classList.toggle('is-need',g==='待处理'&&n>0);b.classList.toggle('is-zero',!n&&g!=='全部');});
}
document.addEventListener('scroll',e=>{if(e.target.matches?.('#wb-tasks .wb-list'))desk.top=e.target.scrollTop;},{capture:true,passive:true});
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
V.researchdesk=()=>{const all=threadWork();return page('<div class="wb"><header class="rw-head wb-top"><h1>工作台</h1><div class="wb-top-act">'+
  '<span class="wb-updated" data-desk-clock data-tooltip="'+stamp(deskStamp())+'">'+deskClock()+'</span>'+
  '<button type="button" class="wb-ic" data-rw="deskRefresh" aria-label="刷新"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14-5L3 9m0-5v5h5M4 13a8 8 0 0 0 14 5l3-3m0 5v-5h-5"/></svg></button>'+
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
    if(x)box.innerHTML=box.closest('#wb-tasks')?deskStage(x):chatStage(x);
  }
},700);
window.threadScheduleMenu=(id,row)=>watchPlans().filter(p=>p.session===id).map(p=>row('schedule-now:'+esc(p.id),'立即执行')+row('schedule-toggle:'+esc(p.id),p.enabled?'暂停计划':'恢复计划')).join('');
window.threadScheduleAction=(id,action)=>{
  const [op,key]=action.split(':'),plan=getPlan(key);
  if(plan?.session!==id)return;
  if(op==='schedule-now'){if(watchStart(plan,'手动运行')){render();toast('已开始执行，结果将写入此对话');}else toast('该计划正在执行');}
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
  // 找不到出自哪一轮的文件归到最后一轮，排在这一轮自己的文件之后。
  const ids=threadFiles().filter(f=>f.index===i||(f.index<0&&i===last)).sort((a,b)=>(a.index<0)-(b.index<0)).map(f=>f.id);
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
  const result=renderBeforeWatchRead.apply(this,arguments),list=document.querySelector('#wb-tasks .wb-list');
  if(list)list.scrollTop=desk.top; // 列表在面板里滚动，重画后回到原处
  readHere();return result;
};
document.addEventListener('visibilitychange',readHere);
/* DESKTOP_MODULES */
