const btn=(label,action,id='',style='')=>'<button type="button" class="rw-btn '+style+'" data-rw="'+action+'" data-id="'+esc(id)+'">'+esc(label)+'</button>';
// 存档里的状态不改，显示时换成用户看的词；有完成也有失败的叫「部分失败」，具体原因悬停看。
const stateName=s=>({'运行中':'进行中','部分成功':'部分失败'})[s]||s;
// 筛选用的归类：失败和部分失败都要人处理。
const stateGroup=s=>['排队中','运行中'].includes(s)?'进行中':['部分成功','失败','待补充'].includes(s)?'待处理':s;
const tone=s=>['已完成','完成','已启用'].includes(s)?'ok':s==='失败'?'error':['部分成功','待补充','待确认','待处理'].includes(s)?'warn':['运行中','进行中'].includes(s)?'run':'neutral';
const tag=(s,why='')=>'<span class="rw-status" data-tone="'+tone(s)+'"'+(why?' tabindex="0" data-tooltip="'+esc(why).replace(/"/g,'&quot;')+'"':'')+'>'+esc(stateName(s))+(why?'<svg class="why" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.2"/><path d="M8 7.4v3.4M8 5.1v.1"/></svg>':'')+'</span>';
// 失败原因归成几类，后面跟条数和原始说明。先认数据问题：「文件读取超时」属于读数据没成功。
const failureKinds=[['数据读取失败',/读取|文件|格式|数据|缺|序列|编号|输入|字段|MB|未接入/],['工具调用失败',/超时|索引|服务|接口|工具|响应|不可用|网络|模型/],['执行中断',/关闭|中断|没有运行|没有打开|退出/]];
const failureKind=reason=>failureKinds.find(([,match])=>match.test(reason||''))?.[0]||'执行失败';
function failureReasons(r){
  const bad=r.entries.filter(e=>['失败','输入有误'].includes(e.status)),groups=new Map();
  for(const e of bad.length?bad:r.reason?[r]:[]){
    const kind=failureKind(e.reason),g=groups.get(kind)||{kind,n:0,details:new Set()};
    g.n++;if(e.reason&&e.reason!=='没有记录原因')g.details.add(e.reason.replace(/^\d+ 条/,'').replace(/[。.]$/,''));groups.set(kind,g);
  }
  return [...groups.values()].sort((a,b)=>b.n-a.n);
}
function failureText(r){
  if(!count(r,'失败')&&stateGroup(r.state)!=='待处理')return '';
  const many=r.entries.length>1,list=failureReasons(r).slice(0,3);
  return list.length?list.map(g=>g.kind+(many?' '+g.n+' 条':'')+'：'+([...g.details].slice(0,2).join('；')||'没有记录原因')).join('\n'):'没有记录失败原因';
}
// 重试过的批次按最新结果算：补齐的条目换成重试后的那份，全部补齐就是成功。
function batchNow(r){
  if(!r?.batch||r.parent)return r;
  const redone=new Map();
  for(const x of runs())if(x.batch===r.batch&&x.parent)for(const e of x.entries)if(e.status==='完成')redone.set(e.name,e);
  if(!redone.size)return r;
  const entries=r.entries.map(e=>e.status==='失败'&&redone.has(e.name)?redone.get(e.name):e);
  return {...r,entries,state:['部分成功','失败'].includes(r.state)&&!entries.some(e=>['失败','输入有误'].includes(e.status))?'已完成':r.state};
}
// 列表里的操作只有这两个。不能下载时说明原因。
const hasOutput=r=>!!(r.artifact||r.virtualCell||count(r,'完成'));
function rowActions(r,detail){
  const running=stateGroup(r.state)==='进行中',ok=!running&&hasOutput(r);
  return '<div class="batch-row-actions">'+(ok?btn('下载结果','download',r.id,'link'):
    '<span class="is-off" tabindex="0" role="button" aria-disabled="true" data-tooltip="'+(running?'执行完成后可下载':'本次未产出结果')+'">下载结果</span>')+btn('查看详情',...detail,'link')+'</div>';
}
const hint=t=>'<p class="rw-hint">'+esc(t)+'</p>';
const title=(t,sub='',action='')=>'<header class="rw-head"><div><h1>'+esc(t)+'</h1>'+ (sub?hint(sub):'')+'</div>'+action+'</header>';
const page=html=>'<div class="page rw-page">'+html+'</div>';
function detailHeader(back,name,subtitle,actions='',status='',icon=''){
  return '<header class="detail-header"><div class="detail-back">'+back+'</div>'+
    '<div class="detail-titlebar"><div class="detail-identity">'+icon+'<div><div class="detail-name"><h1>'+esc(name)+'</h1>'+status+'</div>'+
    (subtitle?hint(subtitle):'')+'</div></div>'+(actions?'<nav class="detail-actions">'+actions+'</nav>':'')+'</div></header>';
}
const options=(values,current)=>values.map(v=>'<option'+(v===current?' selected':'')+'>'+esc(v)+'</option>').join('');
const field=(label,html)=>'<label class="rw-field"><span>'+label+'</span>'+html+'</label>';
const table=(headers,rows)=>'<div class="rw-table" tabindex="0"><table><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div>';
const td=c=>'<td>'+c+'</td>';
const tr=c=>'<tr>'+c.map(td).join('')+'</tr>';
const short=t=>'<span class="rw-code">'+esc(t??'—')+'</span>';
function chartBody(r){
  const categories=[['完成',count(r,'完成'),'#526690'],['失败',count(r,'失败'),'#C4604C'],['等待',count(r,'等待'),'#788298'],['已停止',count(r,'已停止'),'#9c9fac']];
  const bars=categories.map(([name,n,color],i)=>'<g transform="translate(0 '+(55+36*i)+')"><circle cx="12" cy="3" r="5" fill="'+color+'"/><text x="25" y="8">'+name+'</text><rect x="78" y="-7" width="'+(220*n/Math.max(1,r.entries.length))+'" height="17" fill="'+color+'"/><text x="310" y="8">'+n+' 份</text></g>').join('');
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 200" role="img" aria-label="输入文件状态分布，单位为份"><title>输入文件状态分布（份）</title><g font-family="sans-serif" font-size="14" fill="#232735"><text x="8" y="22">输入文件状态分布（份）</text>'+bars+'</g></svg>';
}
function reportBody(r){return '共检查 '+r.entries.length+' 份输入文件，'+runSummary(r)+'。数据范围为'+r.scope+'。';}
function csvTable(body){const [head=[],...rows]=parseSeparated(body);return table(head.map(esc),rows.slice(0,20).map(row=>tr(head.map((_,i)=>esc(row[i]||'—')))));}
function outputPreview(r,compact=false){
  if(r.artifact){
    const a=r.artifact;
    const preview=a.id==='CEN-201'?'<p><code>ACGTTCAGGTCA<mark>TACGGTAC</mark></code></p>'+hint('1–12 输入 · 第 13 位为续写起点 · 20 bp'):a.file.endsWith('.csv')?csvTable(a.body):('<pre style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(a.body)+'</pre>');
    return '<section class="rw-output"><small>'+(r.tool==='文件质量检查'?'结果表格':'示例结果 · v1')+'</small><h3>'+esc(a.file)+'</h3>'+preview+'<footer>'+btn('下载','download',r.id)+(a.id==='CEN-201'?btn('仅下载新增段','teachingTail',r.id):'')+(a.file==='LNK-01.fasta'?btn('解读此候选','teachingInterpret',r.id):'')+'</footer></section>';
  }
  const good=r.entries.filter(e=>e.status==='完成');
  if(!good.length)return hint('本次运行尚无可预览的产出。');
  if(r.format==='report'||r.format==='chart'){
    const isChart=r.format==='chart';
    return '<section class="rw-output"><small>'+ (isChart?'统计图':'摘要报告')+'</small><h3>'+esc(outputName(r))+'</h3>'+
      (isChart?chartBody(r):'<p>'+esc(reportBody(r))+'</p>')+'<footer>'+btn('引用到对话','ref',r.id,'primary')+btn(isChart?'下载 SVG':'下载报告','download',r.id)+short(outputId(r))+'</footer></section>';
  }
  const rows=good.slice(0,compact?2:4).map(e=>tr([esc(e.name),esc(e.version),e.records??'—','通过']));
  return '<section class="rw-output"><header><div><small>结果表格</small><h3>'+esc(outputName(r))+'</h3></div><span>'+good.length+' 行 × 4 列</span></header>'+
    table(['文件 / 条目','输入版本','记录数（条）','检查结果'],rows)+
    '<footer>'+btn('引用到对话','ref',r.id,'primary')+btn('下载 CSV','download',r.id)+short(outputId(r))+'</footer></section>';
}
function runSummary(r){
  return count(r,'完成')+' 份完成 · '+count(r,'失败')+' 份失败'+(count(r,'输入有误')?' · '+count(r,'输入有误')+' 份输入有误':'')+(count(r,'等待')?' · '+count(r,'等待')+' 份等待':'');
}
function runCard(r){
  if(!r)return hint('本次运行的本地记录暂不可用。');
  if(r.artifact)return outputPreview(r)+btn('查看任务','run',r.id);
  return '<section class="rw-run-card"><small>'+(executionType(r)||'任务')+'</small><header><strong>'+esc(r.name)+'</strong>'+tag(r.state)+'</header>'+
    hint(r.state==='待补充'?(r.need||'仍需补充一份输入文件或示例文件清单。'):runSummary(r))+
    btn('查看任务','run',r.id)+(count(r,'完成')?'<details><summary>预览汇总表</summary>'+outputPreview(r,true)+'</details>':'')+'</section>';
}
CARD.reviewRun=c=>runCard(getRun(c.run));
function executionType(r){return r.plan?'定时任务':r.batch?'批量任务':'';}
function runTable(records){
  if(!records.length)return hint('暂无匹配的运行。可调整筛选条件，或从对话发起任务。');
  return table(['执行记录 / 时间','任务类型','已完成 / 总数','状态'],records.slice().sort((a,b)=>b.at-a.at).map(r=>
    '<tr data-rw-row="'+esc(r.id)+'">'+[
      btn(r.name,'run',r.id,'link')+'<small>'+stamp(r.at)+' · '+esc(r.id)+'</small>',esc(executionType(r))+(r.parent?' · 重试':''),
      count(r,'完成')+' / '+r.entries.length,tag(r.state)
    ].map(td).join('')+'</tr>'));
}
function statusMatches(state,name=stateGroup){return !ui.statuses.length||ui.statuses.includes(name(state));}
// 内置示例的编号是 b1、nb1733…，显示时统一成 BATCH- 开头；搜索两种写法都认。
const batchCode=id=>/^n?b\d+$/i.test(id)?'BATCH-'+id.replace(/\D/g,'').slice(-8).padStart(4,'0'):String(id);
// 每个任务最近一次变化的时间：状态或进度和上次记下的不同，就记当前时间；第一次见到的用它自己的时间。
function taskTime(r){
  const seen=runState.taskSeen||={},sign=r.state+'/'+count(r,'完成')+'/'+count(r,'失败'),old=seen[r.id];
  if(old?.s!==sign){seen[r.id]={s:sign,at:old?Date.now():Math.min(Date.now(),Math.max(r.ended||0,r.started||0,r.at||0))};if(!taskTime.wait){taskTime.wait=true;queueMicrotask(()=>{taskTime.wait=false;save();});}}
  return seen[r.id].at;
}
const dayOf=t=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(t);
function shortTime(t){
  const day=dayOf(t),clock=stamp(t).slice(-5);
  return day===dayOf(Date.now())?clock:day===dayOf(Date.now()-864e5)?'昨天 '+clock:(day.slice(0,4)===dayOf(Date.now()).slice(0,4)?'':day.slice(0,4)+'/')+stamp(t).slice(0,5);
}
// 工作台把待处理的排在最前，其次进行中；其他列表只按更新时间。
function sortTasks(list,needFirst){
  const rank=r=>['待处理','进行中'].indexOf(stateGroup(r.state))+1||3,time=new Map(list.map(r=>[r.id,taskTime(r)]));
  return list.sort((a,b)=>(needFirst?rank(a)-rank(b):0)||time.get(b.id)-time.get(a.id)||b.at-a.at);
}
const batchTasks=()=>runs().filter(r=>r.batch&&!r.parent).map(batchNow);
const taskText=r=>[r.name,r.id,r.batch,batchCode(r.batch)].join(' ').toLowerCase();
// 图标按研究领域：先看来源对话，再看名称。
function taskIcon(r){
  const byName=[['vcell',/扰动|细胞/],['protein',/蛋白|ΔTm|残基|突变|界面/],['resist',/作物|基因|DNA|候选|评分/],['lit',/检索|文献/],['darkvirome',/病毒|vOTU/i],['sleep',/脑|神经|睡眠/]].find(([,match])=>match.test(r.name))?.[0];
  return toolIcon(toolPaths[MV_DIR[r.session]]?MV_DIR[r.session]:byName||'database');
}
// 小圆环只给正在跑的用：跑完、排队、停下的写数量就够了，不画进度条。失败的部分画成琥珀色，接在完成的后面。
const ringMark=(share,bad=0)=>{
  const arc=(cls,from,n)=>n>0?'<circle class="'+cls+'" cx="8" cy="8" r="6" pathLength="100" stroke-dasharray="'+Math.max(3,n*100).toFixed(1)+' 100" stroke-dashoffset="'+(-from*100).toFixed(1)+'"/>':'';
  return '<svg class="ring" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6"/>'+arc('on',0,Math.min(1,share))+arc('off',Math.min(1,share),bad)+'</svg>';
};
const taskRing=r=>{const n=Math.max(1,r.entries.length);return ringMark(count(r,'完成')/n,(count(r,'失败')+count(r,'输入有误'))/n);};
const taskProgress=r=>'<div class="task-progress">'+(r.state==='运行中'?taskRing(r):'')+'<span class="task-num">'+count(r,'完成')+' / '+r.entries.length+'</span></div>';
function taskState(r){
  const failed=count(r,'失败')+count(r,'输入有误');
  return tag(r.state,failureText(r))+(failed?'<span class="task-bad">'+failed+' 条失败</span>':'');
}
// 每行一个主操作，其余收进「…」。
function rowActs(key,name,main,items){
  const id='task-menu-'+key.replace(/[^\w-]/g,'_');
  return '<div class="task-acts">'+main+'<span class="task-more"><button type="button" class="task-more-btn" data-rw="taskMore" aria-haspopup="true" aria-controls="'+id+'" aria-expanded="false" aria-label="'+esc(name)+'的更多操作">'+
    '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5.5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="18.5" cy="12" r="1.5"/></svg></button>'+
    '<span class="row-action-menu task-menu" id="'+id+'" popover>'+items.join('')+'</span></span></div>';
}
const menuOff=(label,why)=>'<button type="button" disabled>'+label+'<small>'+why+'</small></button>';
// 主操作叫什么、去哪里：工作台和任务管理用同一份。
const taskMain=r=>stateGroup(r.state)==='待处理'?['处理异常','taskFix']:r.state==='运行中'?['查看进度','batch']:r.state==='已完成'&&hasOutput(r)?['查看结果','taskResult']:['查看详情','batch'];
function taskActs(r){
  const group=stateGroup(r.state),[label,action]=taskMain(r);
  const running=group==='进行中';
  return rowActs(r.id,r.name,btn(label,action,r.batch,'link task-main'),[
    !running&&hasOutput(r)?btn('下载结果','download',r.id,'link'):menuOff('下载结果',running?'执行完成后可下载':'未产出结果'),
    label==='查看详情'?'':btn('查看详情','batch',r.batch,'link'),
    liveThread(r.session)?btn('打开来源对话','thread',r.session,'link'):menuOff('打开来源对话',r.session?'对话已删除':'非对话提交')]);
}
const threadTitleOf=id=>SESSIONS.find(s=>s.id===id)?.title||'';
const taskTimeCell=t=>t?'<span class="task-time" data-tooltip="'+stamp(t)+'">'+shortTime(t)+'</span>':'';
function taskCells(r,small){
  return ['<div class="task-cell"><span class="task-icon">'+taskIcon(r)+'</span><div class="task-id"><div class="task-name">'+(taskUnread(r)?'<span class="desk-chat-dot" role="img" aria-label="有更新" data-tooltip="有更新"></span>':'')+btn(r.name,'batch',r.batch,'link')+'</div><small>'+small+'</small></div></div>',
    taskProgress(r),'<div class="task-state">'+taskState(r)+'</div>',taskTimeCell(taskTime(r)),taskActs(r)];
}
// 任务管理按任务平铺，名称下面写明它来自哪段对话。
function batchTaskTable(batches){
  return table(['任务名称','完成 / 总数','状态','更新于','操作'],batches.map(r=>tr(taskCells(r,'<span>'+esc(batchCode(r.batch))+'</span>'+
    (liveThread(r.session)?'<button type="button" class="task-from" data-rw="thread" data-id="'+esc(r.session)+'" title="打开来源对话：'+esc(threadTitleOf(r.session)).replace(/"/g,'&quot;')+'">来自对话「'+esc(threadTitleOf(r.session))+'」</button>':'<span>'+(r.session?'来源对话已删除':'没有来源对话')+'</span>'))))).replace('class="rw-table"','class="rw-table batch-table"');
}
function taskContent(){
  if(ui.tab==='定时任务'||ui.tab==='执行记录')return watchListContent();
  const q=ui.query.trim().toLowerCase();
  const batches=sortTasks(batchTasks().filter(r=>statusMatches(r.state)&&taskText(r).includes(q)));
  // 任务很多时先列 50 条，其余点开再看
  const limit=ui.recordLimit||50;
  if(batches.length)return batchTaskTable(batches.slice(0,limit))+(batches.length>limit?'<div class="watch-more">'+btn('再显示 '+Math.min(50,batches.length-limit)+' 条，共 '+batches.length+' 条','watchMore','','link')+'</div>':'');
  return '<div class="is-empty-result">'+(q||ui.statuses.length?hint('没有匹配的任务。')+btn('清除筛选','clearTaskFilter','','link'):hint('暂无批量任务。'))+'</div>';
}
const statusLabel=list=>list[0]||'全部状态';
function taskPage(){
  const states=ui.tab==='定时任务'?['已启用','已暂停','已到期']:ui.tab==='执行记录'?['进行中','已完成','失败','已停止','已跳过']:['进行中','已完成','待处理','已停止'];
  const selected=ui.statuses;
  const filters='<details class="task-state-filter"><summary>'+esc(statusLabel(selected))+'</summary><div role="radiogroup" aria-label="状态">'+['全部状态',...states].map((v,i)=>'<label><input type="radio" name="task-state" data-task-state="'+(i?v:'')+'" '+((i?selected[0]===v:!selected.length)?'checked':'')+'><span class="ck">'+CK+'</span><span class="nm">'+v+'</span></label>').join('')+'</div></details>';
  return page(title('任务管理')+
    '<nav class="rw-tabs">'+['批量任务','定时任务','执行记录'].map(t=>btn(t,'tab',t,ui.tab===t?'active':'')).join('')+'</nav>'+
    '<div class="rw-filters"><input type="search" data-rw-query placeholder="'+(ui.tab==='执行记录'?'搜索计划名称或时间':'搜索名称或编号')+'" aria-label="搜索任务" value="'+esc(ui.query)+'">'+filters+
    (ui.tab==='定时任务'?btn('新建定时任务','watchEdit','','primary watch-create'):ui.tab==='执行记录'?watchRecordTools():'')+
    '</div>'+'<div id="rw-task-body">'+taskContent()+'</div>');
}
function batchPage(){
  const records=related('batch',ui.batch),r=records.find(r=>!r.parent)||records[0];
  if(!r)return page(btn('返回任务管理','list')+hint('未找到该批次。'));
  return page(detailHeader(btn('← 返回任务管理','list','','back'),r.name,'任务编号 '+batchCode(r.batch),btn('查看条目与结果','run',r.id,'primary'),tag(r.state))+hint(runSummary(r))+'<h2>执行记录</h2>'+runTable(records));
}
function runBackLabel(){
  const names={tasklist:'任务管理',chat:'对话',data:'我的文件',researchdesk:'工作台',watchdetail:'定时任务详情',batchdetail:'批量任务详情'};
  return '← 返回'+(names[ui.origin]||NAVNAME[ui.origin]||'任务管理');
}
function runDetail(){
  const r=getRun(ui.run);if(!r)return page(btn('返回任务管理','list')+hint('该运行在当前浏览器中不可用。'));
  if(r.batch)return batchRunDetail(r);
  const failed=count(r,'失败'),waiting=count(r,'等待'),child=runs().find(x=>x.parent===r.id);
  const next=r.state==='待补充'?btn('补充示例文件','supply',r.id,'primary'):r.state==='排队中'?btn('运行示例','start',r.id,'primary'):r.state==='运行中'?btn('完成剩余示例条目','finish',r.id,'primary'):'';
  const message={'排队中':'正在排队。','待补充':r.need||'请补充输入文件。','已停止':'剩余条目已停止，已完成的结果仍可使用。','失败':(r.entries.find(e=>e.reason)?.reason||'没有记录失败原因')+'。'+(r.entries.some(e=>e.status==='失败')?'可重试失败项。':'')};
  const actions=(r.parent?btn('查看原运行','run',r.parent):'')+
    (waiting&&['排队中','运行中','待补充'].includes(r.state)?btn('停止剩余工作','stop',r.id):'')+
    next+(failed?btn('仅重试 '+failed+' 个失败项','retry',r.id,'primary'):'');
  return page(detailHeader(btn(runBackLabel(),'back','','back'),r.name,r.id+' · '+stamp(r.at),actions,tag(r.state))+
    '<section class="detail-summary"><div class="rw-metrics">'+[['输入文件',r.entries.length],['已完成',count(r,'完成')],['失败',failed],...(count(r,'输入有误')?[['输入有误',count(r,'输入有误')]]:[])].map(([n,v])=>'<div><small>'+n+'</small><b>'+v+'</b></div>').join('')+'</div>'+
    (message[r.state]?hint(message[r.state]):'')+'</section>'+
    '<h2>结果预览</h2>'+outputPreview(r)+'<h2>步骤与输入来源</h2><section class="rw-panel">'+hint(r.scope)+
    '<p>登记输入　→　逐项检查　→　生成汇总表</p><div class="rw-actions">'+(r.batch?btn('所属批次','batch',r.batch):'')+(liveThread(r.session)?btn('来源对话','thread',r.session):'')+'</div></section>'+
    '<div class="rw-section-head"><h2>输入条目</h2><input data-sample-find aria-label="查找样本编号" placeholder="查找样本编号" value="'+esc(ui.sampleQuery||'')+'"><select aria-label="条目状态" data-rw-filter="items">'+options(['全部','完成','失败','等待','已停止','输入有误'],ui.items)+'</select></div>'+
    '<div data-sample-rows>'+itemRows(r)+'</div>');
}
function batchRunDetail(r){
  r=batchNow(r);
  if(r.largeFasta)fastaProgress(r);
  const failed=count(r,'失败'),done=count(r,'完成'),waiting=count(r,'等待');
  const terminal=r.entries.length-waiting-count(r,'运行中');
  const history=related('batch',r.batch);
  const plan=getPlan(r.plan);
  const child=history.find(x=>x.parent===r.id);
  const controls={'排队中':['运行示例','start'],'运行中':['完成剩余示例条目','finish'],'待补充':['补充示例文件','supply']};
  const control=r.largeFasta?null:controls[r.state];
  const states=[...new Set(r.entries.map(e=>e.status))];
  const actions=(waiting&&control?btn('停止剩余工作','stop',r.id):'')+
    (control?btn(control[0],control[1],r.id,'primary'):'')+
    (failed?btn('重试失败的 '+failed+' 条','retry',r.id,'primary'):'');
  return page(detailHeader(btn(runBackLabel(),'back','','back'),r.name,(r.batch?'任务编号 '+batchCode(r.batch)+' · ':'批量任务 · ')+stamp(r.at),actions,tag(r.state))+
    '<section class="detail-summary">'+(failureText(r)?'<div class="why-list"><h2>失败原因</h2><p>'+esc(failureText(r)).replace(/\n/g,'</p><p>')+'</p></div>':'')+'<div class="detail-columns"><div><h2>任务概览</h2>'+
    '<dl><dt>输入范围</dt><dd>'+esc(r.scope)+'</dd><dt>来源</dt><dd>'+(liveThread(r.session)?'对话「'+btn(threadTitleOf(r.session),'thread',r.session,'link')+'」':r.session?'来源对话已删除':esc(r.source))+'</dd></dl></div>'+
    '<div class="detail-progress"><div><h2>执行进度</h2><span>已结束 '+terminal+' / '+r.entries.length+' 条</span></div>'+
    '<progress aria-label="执行进度" max="'+Math.max(1,r.entries.length)+'" value="'+terminal+'" style="--failed:'+(terminal?Math.round(failed/terminal*100):0)+'%'+(r.state==='失败'?'':';--bad:#D39A3A')+'"></progress>'+
    hint(states.map(s=>s+' '+count(r,s)+' 条').join(' · '))+'</div></div>'+
    '<details><summary>运行信息</summary><dl><dt>运行编号</dt><dd>'+esc(r.id)+'</dd><dt>提交时间</dt><dd>'+stamp(r.at)+'</dd>'+
    (r.started?'<dt>开始时间</dt><dd>'+stamp(r.started)+'</dd>':'')+
    (r.parent?'<dt>重试来源</dt><dd>'+btn(r.parent,'run',r.parent,'link')+'</dd>':'')+'</dl></details></section>'+
    '<div class="rw-section-head batch-head"><h2 id="task-output">执行明细与结果</h2><input type="search" data-sample-find aria-label="搜索名称或编号" placeholder="搜索名称或编号" value="'+esc(ui.sampleQuery||'')+'"><select data-rw-filter="items" aria-label="条目状态">'+options(['全部',...new Set([...states,ui.items])].filter((x,i,a)=>x&&a.indexOf(x)===i),ui.items)+'</select>'+
    (done&&!r.teachingMethod&&!r.largeFasta?btn('引用到对话','ref',r.id):'')+btn('下载','batchDownload',r.id)+'</div>'+
    '<div data-sample-rows>'+itemRows(r)+'</div>'+batchExtra(r,done)+
    ('<h2>执行记录</h2>'+runTable(history)));
}
// 一张表里同时看输入、状态和结果；有得分的按得分排，点表头换方向。
const batchScored=r=>r.batch&&(r.teachingMethod==='score'||r.largeFasta)&&r.entries.some(e=>e.score!=null);
function entryResultText(r,e){
  if(e.reason)return esc(e.reason);
  if(e.status!=='完成')return '—';
  if(batchScored(r))return '<b>'+esc(e.score??'—')+'</b>';
  if(r.teachingMethod==='extend')return short(e.seq+'TACGGTAC');
  if(r.teachingMethod==='design')return short('GGGGSGGGGSGS');
  if(r.teachingMethod==='protein')return e.seq.length+' aa，含 '+new Set(e.seq).size+' 种氨基酸';
  return e.score!=null?'得分 '+esc(e.score):e.records!=null?'记录数 '+esc(e.records):'已完成处理';
}
function itemRows(r){
  const scored=batchScored(r),filtered=r.entries.filter(e=>(ui.items==='全部'||e.status===ui.items)&&(!ui.sampleQuery||e.name.toLowerCase().includes(ui.sampleQuery.toLowerCase())));
  if(scored)filtered.sort((a,b)=>(a.score==null)-(b.score==null)||(r.scoreOrder?a.score-b.score:b.score-a.score));
  const limit=ui.limit||30,seq=r.batch&&r.teachingMethod;
  const rows=filtered.slice(0,limit).map(e=>{
    const key=r.id+'/'+r.entries.indexOf(e);
    const action=e.status==='完成'?btn('查看结果','entryResult',key,'link'):e.status==='失败'?btn('重试此项','entryRetry',key,'link'):'—';
    return tr([esc(e.name),seq?short(e.seq):esc(e.version),tag(e.status),entryResultText(r,e),action]);
  });
  const result=scored?'<button type="button" class="batch-sort" data-rw="scoreOrder" data-id="'+esc(r.id)+'" title="'+(r.scoreOrder?'改为从高到低':'改为从低到高')+'">'+(r.largeFasta?'加权总分':'平均对数似然')+'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(r.scoreOrder?'M12 19V5m-5 5 5-5 5 5':'M12 5v14m-5-5 5 5 5-5')+'"/></svg></button>':'结果摘要 / 原因';
  return (rows.length?table(['文件 / 条目',seq?'输入内容':'输入版本','状态',result,'操作'],rows):hint('没有匹配的条目。'))+(filtered.length>limit?btn('显示更多条目','moreItems'):'');
}
// 表格放不下的结果接在表格下面：评分细则、报告和统计图、候选的后续分析。
function batchExtra(r,done){
  if(r.largeFasta){const view=fastaRubricView([...r.entries].sort((a,b)=>b.score-a.score));return view?'<section class="rw-output">'+view+'</section>':'';}
  if(r.teachingMethod==='score'&&done)return '<div class="card-actions">'+btn('比较两次评分','compareSample',r.id)+btn('复核变异','variantSample',r.id)+'</div>';
  if(!r.teachingMethod&&done&&(r.artifact||r.format==='report'||r.format==='chart'))return outputPreview(r);
  return '';
}
