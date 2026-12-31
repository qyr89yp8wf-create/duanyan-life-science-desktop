// 任务卡片：对话里和右侧任务列表用同一张。数字和状态都从运行记录里算，不另存。
const tvAttr=text=>esc(text??'').replace(/"/g,'&quot;');
const tvTook=ms=>ms<1000?'':ms<60000?Math.round(ms/1000)+' 秒':ms<36e5?Math.floor(ms/60000)+' 分钟'+(ms%60000>=1000?' '+Math.floor(ms%60000/1000)+' 秒':''):Math.floor(ms/36e5)+' 小时'+(Math.floor(ms%36e5/6e4)?' '+Math.floor(ms%36e5/6e4)+' 分钟':'');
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
 const r=batchNow(raw),watch=isWatchRun(r),total=r.entries.length,done=count(r,'完成'),failed=count(r,'失败')+count(r,'输入有误'),stopped=count(r,'已停止'),running=r.state==='运行中';
 const took=r.started?tvTook((running?Date.now():r.ended||0)-r.started):'';
 return {r,watch,total,done,failed,stopped,running,took,name:watch?watchName(r):r.name,about:taskAbout(r),
  unit:r.largeFasta||r.virtualCell||r.tool==='文件质量检查'?'个文件':'条',
  why:watch?watchWhy(r):'',result:taskOver(r)&&(watch?!!r.watchReport:hasOutput(r))};
}
// 圆环：已完成的比例。进行中写百分比，结束后换成对应的图形，不只靠颜色区分。
function taskRing(f){
 const {r}=f,len=2*Math.PI*17,now=f.watch?(r.steps?.length?Math.min(r.step||0,r.steps.length)/r.steps.length:f.running?0:1):f.total?f.done/f.total:0,ended=taskOver(r),good=r.state==='已完成';
 const kind=good?'ok':r.state==='失败'?'error':r.state==='部分成功'||r.state==='待补充'?'warn':ended?'neutral':'run',share=good||r.state==='失败'?1:now;
 const mark={ok:'<path d="m14.5 20.5 4 4 7.5-8.500"/>',error:'<path d="m15.500 15.5 9 9M24.500 15.5l-9 9"/>',warn:'<path d="M20 13.5v7.500M20 25.800v.1"/>',neutral:'<path d="M16 16h8v8h-8z"/>'}[kind];
 return '<span class="task-ring" data-tone="'+kind+'" role="img" aria-label="'+(f.watch||!f.total?stateName(r.state):'已完成 '+Math.floor(now*100)+'%')+'"><svg viewBox="0 0 40 40" aria-hidden="true"><circle class="is-rail" cx="20" cy="20" r="17"/><circle class="is-done" cx="20" cy="20" r="17" stroke-dasharray="'+(len*share).toFixed(1)+' '+len.toFixed(1)+'" transform="rotate(-90 20 20)"/>'+(mark||'')+'</svg>'+(mark?'':'<b>'+(r.state==='排队中'?'0':Math.floor(now*100))+'<i>%</i></b>')+'</span>';
}
// 一行现状：数量，有失败的跟着写原因，跑完的写用时。
function taskLine(f){
 const {r}=f;
 if(r.state==='待补充')return '<span>'+esc(r.need||'需要补充一份输入文件或示例文件清单。')+'</span>';
 if(f.watch)return f.running?watchLive(r):'<span'+(f.why?' class="is-bad"':'')+'>'+esc(f.why||watchLine(r)||'')+'</span>';
 const why=[...new Set(failureReasons(r).flatMap(g=>[...g.details]))].slice(0,2).join('；'),out=[];
 if(f.done||!f.failed)out.push('<span>'+f.done+' / '+f.total+' '+f.unit+'</span>');
 if(f.failed)out.push('<span class="is-bad">'+f.failed+' '+f.unit+'失败'+(!f.running&&why?'：'+esc(why):'')+'</span>');
 else if(f.took)out.push('<span data-task-took="'+tvAttr(r.id)+'">'+(f.running?'已用 ':'用时 ')+f.took+'</span>');
 return out.join('');
}
// 最多两个按钮，第一个是主操作：进行中停止，跑完看结果和下载，失败重试。
function taskButtons(f){
 const {r}=f,bad=f.watch?r.state==='失败'&&!!runState.plans[r.plan]:taskOver(r)&&count(r,'失败')>0,out=[];
 if(r.state==='待补充')out.push(btn('补充文件','supply',r.id,'primary'));
 if(bad)out.push(btn('重试任务',f.watch?'watchAgain':'retry',r.id,'primary'));
 if(f.result)out.push(btn('查看结果','taskResult',r.id,out.length?'':'primary'));
 if(f.result&&!bad)out.push(btn('下载结果','taskDownload',r.id));
 if(f.watch?f.running:!taskOver(r)&&(count(r,'等待')||count(r,'运行中')))out.push(btn('停止任务',f.watch?'watchStop':'stop',r.id));
 return out.join('');
}
// 点名称：对话里进任务详情，列表里回到对话中的位置。
function taskCard(raw,listed){
 const f=taskFacts(raw),{r}=f,line=taskLine(f),acts=taskButtons(f),why=f.failed&&!f.watch?failureText(r):'';
 return '<section class="rw-run-card task-card" data-task-card="'+tvAttr(r.id)+'"'+(f.watch?' data-run-card="'+tvAttr(r.id)+'"':'')+(listed?' data-rw="taskLocate" data-id="'+tvAttr(r.id)+'"':'')+'>'+taskRing(f)+
  '<div class="task-main"><header><button type="button" class="task-name" data-rw="'+(listed?'taskLocate':'run')+'" data-id="'+tvAttr(r.id)+'" title="'+(listed?'定位到对话：':'查看详情：')+tvAttr(f.name)+'">'+(listed?listed(f.name):esc(f.name))+'</button>'+tag(r.state)+'</header>'+
  (f.about?'<p class="task-about" title="'+tvAttr(f.about)+'">'+esc(f.about)+'</p>':'')+(line?'<div class="task-line"'+(why?' title="'+tvAttr(why)+'"':'')+'>'+line+'</div>':'')+
  (acts?'<footer>'+acts+'</footer>':'')+'</div></section>';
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
actions.taskDownload=id=>{const r=tvRoot(getRun(id));if(r)exportOutput(taskResultOf(r));};
// 点右侧的任务：对话停到它的卡片上，卡片垫一层色块。
actions.taskLocate=id=>{window.dockAside?.();showInThread([id]);};
// 已用时间每秒走一次，只换这几个字。
setInterval(()=>{
 for(const el of document.querySelectorAll('[data-task-took]')){const r=getRun(el.dataset.taskTook);if(r?.state==='运行中'){const t='已用 '+(tvTook(Date.now()-r.started)||'1 秒');if(el.textContent!==t)el.textContent=t;}}
},1000);
