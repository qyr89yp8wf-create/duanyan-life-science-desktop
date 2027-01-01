// 任务卡片：对话里和右侧任务列表用同一张。数字和状态都从运行记录里算，不另存。
const tvAttr=text=>esc(text??'').replace(/"/g,'&quot;');
// 重试归入原任务：旧存档里重试生成的卡片，看到的也是原任务的最新结果。
const tvRoot=r=>r?.parent&&r.batch?related('batch',r.batch).find(x=>!x.parent)||r:r;
// 描述回答「对什么做什么」，不写状态和原因。
function taskAbout(r){
 const n=r.entries.length;
 if(r.about)return r.about;
 if(isWatchRun(r))return (r.trigger||'定时执行')+' · '+stamp(r.at);
 if(r.virtualCell)return '根据 '+r.scope+' 预测药物 A1 处理后的基因表达变化';
 if(r.largeFasta)return '对 '+n+' 个 FASTA 文件（共 518 MB）做抗病评分，并按加权总分排序';
 return {extend:'续写 '+n+' 条 DNA 序列，每条新增 8 bp',score:'计算 '+n+' 条候选序列的平均对数似然，并按得分排序',design:'按 '+n+' 条需求设计连接肽',protein:'分析 '+n+' 条蛋白质序列的长度和氨基酸组成'}[r.teachingMethod]||
  (r.tool==='文件质量检查'?'检查 '+n+' 个文件的格式和记录数':r.scope);
}
const taskOver=r=>!['排队中','运行中','待补充'].includes(r.state);
function taskFacts(raw){
 const r=batchNow(raw),watch=isWatchRun(r),total=r.entries.length,done=count(r,'完成'),running=r.state==='运行中';
 const share=watch?(r.steps?.length?Math.min(r.step||0,r.steps.length)/r.steps.length:0):total?done/total:0;
 return {r,watch,running,percent:running&&share>=.01?Math.floor(share*100):null,name:watch?watchName(r):r.name,about:taskAbout(r),
  unit:r.largeFasta||r.virtualCell||r.tool==='文件质量检查'?'个文件':'条',result:taskOver(r)&&(watch?!!r.watchReport:hasOutput(r))};
}
// 进展都写在右上角的标签里，进行中带百分比。
const taskState=f=>f.percent===null?tag(f.r.state):tag(f.r.state).replace('</span>',' '+f.percent+'%</span>');
// 一句话说明原因：失败、部分失败、已跳过写原因，待补充写缺什么；其他状态没有这一行。
function taskWhy(f){
 const {r}=f;
 if(r.state==='待补充')return r.need||'需要补充一份输入文件或示例文件清单';
 if(r.state==='已跳过')return watchLine(r)||'';
 if(!['失败','部分成功'].includes(r.state))return f.watch&&r.state==='已停止'?r.reason||'':'';
 const first=f.watch&&r.reason||[...failureReasons(r)[0]?.details||[]][0];
 return first?(r.state==='部分成功'?'部分条目失败：':'')+first:'没有记录失败原因';
}
// 重试和查看结果不同时出现：失败、部分失败只能重试，已完成的部分从「产出文件」或任务详情看。
function taskButtons(f){
 const {r}=f,bad=f.watch?r.state==='失败'&&!!runState.plans[r.plan]:taskOver(r)&&count(r,'失败')>0;
 if(r.state==='待补充')return btn('补充文件','supply',r.id,'primary');
 if(bad)return btn('重试任务',f.watch?'watchAgain':'retry',r.id,'primary');
 if(f.result)return btn('查看结果','taskResult',r.id,'primary')+btn('下载结果','taskDownload',r.id);
 return (f.watch?f.running:!taskOver(r)&&(count(r,'等待')||count(r,'运行中')))?btn('停止任务',f.watch?'watchStop':'stop',r.id):'';
}
// 中间一行按状态换：完成的写结果文件，失败的写原因，待补充的写缺什么，已停止的写停在哪一步。
const taskMark={ok:'M6 3h8l4 4v14H6z M14 3v4h4 M9 14l2 2 4-4',bad:'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z M12 7.5v5.5 M12 16.4v.1',need:'M14 3H6v18h12V7z M14 3v4h4 M12 11v6 M9 14h6',stop:'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z M9.5 9.5h5v5h-5z'};
const taskNote=(kind,text,title)=>'<p class="task-note" data-kind="'+kind+'" title="'+tvAttr(title||text)+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+taskMark[kind==='part'?'bad':kind]+'"/></svg><span>'+esc(text)+'</span></p>';
function taskLine(f,why,full){
 const {r}=f;
 if(why)return r.state==='待补充'?taskNote('need',why):stateGroup(r.state)==='待处理'?taskNote(r.state==='部分成功'?'part':'bad',why,full):taskNote('stop',why);
 if(r.state==='已完成'&&f.result){const name=outputName(taskResultOf(r));return '<button type="button" class="task-note" data-kind="ok" data-rw="taskFile" data-id="'+tvAttr(r.id)+'" title="查看结果：'+tvAttr(name)+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+taskMark.ok+'"/></svg><span>'+esc(name)+'</span></button>';}
 return r.state==='已停止'&&f.result?taskNote('stop','剩余条目已停止，已完成的结果已保留'):'';
}
// 点名称：对话里进任务详情，列表里回到对话中的位置。
function taskCard(raw,listed){
 const f=taskFacts(raw),{r}=f,why=taskWhy(f).replace(/[。.]$/,''),acts=taskButtons(f),full=!f.watch&&failureText(r)||why;
 return '<section class="rw-run-card task-card" data-task-card="'+tvAttr(r.id)+'" data-state="'+tvAttr(stateName(r.state))+'"'+(f.watch?' data-run-card="'+tvAttr(r.id)+'"':'')+(listed?' data-rw="taskLocate" data-id="'+tvAttr(r.id)+'"':'')+'>'+
  '<header><button type="button" class="task-name" data-rw="'+(listed?'taskLocate':'run')+'" data-id="'+tvAttr(r.id)+'" title="'+(listed?'定位到对话：':'查看详情：')+tvAttr(f.name)+'">'+(listed?listed(f.name):esc(f.name))+'</button>'+taskState(f)+'</header>'+
  (f.about?'<p class="task-about" title="'+tvAttr(f.about)+'">'+esc(f.about)+'</p>':'')+
  taskLine(f,why,full)+
  (acts?'<footer>'+acts+'</footer>':'')+'</section>';
}
// 即时返回的单条回答不是任务，只显示图和后续操作；其余都是任务卡片。
CARD.reviewRun=c=>{
 const r=tvRoot(getRun(c.run));if(!r)return hint('本次运行的本地记录暂不可用。');
 if(r.largeFasta)fastaProgress(r);
 const a=r.artifact;if(r.batch||!a)return taskCard(r);
 const more=a.id==='CEN-201'?btn('仅下载新增段','teachingTail',r.id,'link'):a.file==='LNK-01.fasta'?btn('解读此候选','teachingInterpret',r.id,'link'):'';
 return (a.file===teachingCases.pastedProtein.file?'<hemoglobin-views></hemoglobin-views>':'')+(more?'<div class="conversation-file-actions">'+more+'</div>':'');
};
CARD.virtualCell=c=>{const r=getRun(c.run);return r?taskCard(r)+(r.state==='已完成'?virtualOutput(r):''):hint('本次运行的本地记录暂不可用。');};
CARD.watchResult=c=>{const r=getRun(c.run);return r?taskCard(r):hint('该执行记录已删除。');};

// 右侧任务列表：这段对话提交过的任务，加上在这段对话里执行的定时任务（每个计划只列最近一次）。
// 按提交时间排，状态变化不改变顺序。
window.dockTasks=()=>{
 const found=new Map(),put=raw=>{const r=tvRoot(raw);if(r&&!found.has(r.id))found.set(r.id,r);};
 for(const m of convOf())for(const c of m.cards||[]){const r=getRun(c.run);if(c.t==='virtualCell'||c.t==='reviewRun'&&r&&(r.batch||!r.artifact))put(r);}
 for(const x of window.threadTasks?.(sid())||[])put(x.r&&getRun(x.r.id));
 return [...found.values()].sort((a,b)=>b.at-a.at).map(r=>{const f=taskFacts(r);return {key:r.id,name:f.name,state:f.r.state,words:[f.name,f.about,stateName(f.r.state),...r.entries.map(e=>e.name+' '+(e.reason||''))].join('\n'),html:mark=>taskCard(r,mark)};});
};
// 角标：任务有了新状态、还没在任务列表里看过的个数。打开列表或查看结果后清除。
const taskNews=runState.taskNews||={};
window.taskNewsOf=tasks=>{const list=tasks.filter(t=>taskNews[t.key]===t.state);return {n:list.length,bad:list.some(t=>stateGroup(t.state)==='待处理')};};
window.taskNewsSeen=tasks=>{const hit=tasks.filter(t=>t.key in taskNews);for(const t of hit)delete taskNews[t.key];if(hit.length)save();};
actions.taskResult=id=>{const r=tvRoot(getRun(id));if(!r)return;if(S.route!=='chat'||!window.openTaskResult?.(r.id))showRun(r.id);};
actions.taskFile=id=>actions.taskResult(id);
actions.taskDownload=id=>{const r=tvRoot(getRun(id));if(r)exportOutput(taskResultOf(r));};
// 点右侧的任务：对话停到它的卡片上，卡片垫一层色块。
actions.taskLocate=id=>{window.dockAside?.();showInThread([id]);};
