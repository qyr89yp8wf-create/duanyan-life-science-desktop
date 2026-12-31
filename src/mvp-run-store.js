const runState = LS.get('research_runs_v1', {runs:[], drafts:{}, refs:{}, plans:{}, read:[]});
// 旧版本或没写完整的存档可能缺字段。读进来时统一补全，页面就不用各自防着，也不会把 undefined 摆给用户看。
(function tidyStore(){
  const text=(v,d='')=>typeof v==='string'&&v.trim()?v:typeof v==='number'?String(v):d,list=v=>Array.isArray(v)?v.filter(x=>x&&typeof x==='object'):[];
  const modelRef=v=>v&&typeof v==='object'&&text(v.provider)&&text(v.model)?{provider:text(v.provider),model:text(v.model)}:undefined;
  const time=v=>Number.isFinite(+v)&&+v>0?+v:0;
  for(const k of ['drafts','refs','plans'])if(!runState[k]||typeof runState[k]!=='object'||Array.isArray(runState[k]))runState[k]={};
  runState.runs=list(runState.runs).filter(r=>text(r.id));
  for(const r of runState.runs){
    r.name=text(r.name,'未命名任务');r.source=text(r.source,r.plan?'定时执行':r.batch?'批量执行':'对话分析');r.scope=text(r.scope,'没有记录');
    for(const k of ['session','plan','batch','parent'])r[k]=text(r[k]);
    r.at=time(r.at)||time(r.started)||time(r.ended)||Date.now();
    r.entries=list(r.entries);
    for(const e of r.entries){e.name=text(e.name,'未命名条目');e.version=text(e.version,'v1');e.status=text(e.status,'等待');e.reason=text(e.reason,e.status==='失败'?'没有记录原因':'');for(const k of Object.keys(e))if(e[k]===null)delete e[k];}
    for(const k of Object.keys(r))if(r[k]===null)delete r[k];
    const failed=r.entries.filter(e=>e.status==='失败').length,done=r.entries.filter(e=>e.status==='完成').length;
    r.state=text(r.state,failed?done?'部分成功':'失败':done?'已完成':'已停止');
    if(r.snapshot)r.snapshot={name:text(r.snapshot.name,r.name),scope:text(r.snapshot.scope),content:text(r.snapshot.content),model:modelRef(r.snapshot.model)||null,modelName:text(r.snapshot.modelName),tool:text(r.snapshot.tool),refs:Array.isArray(r.snapshot.refs)?r.snapshot.refs.map(x=>text(x)).filter(Boolean):[]};
    if(r.watchReport)r.watchReport=(Array.isArray(r.watchReport)?r.watchReport:[]).filter(x=>Array.isArray(x)&&x[0]).map(([h,t])=>[text(h),text(t)]);
    if(!r.watchReport?.length)delete r.watchReport;
    if(r.artifact&&!(text(r.artifact.file)&&typeof r.artifact.body==='string'))delete r.artifact;
    if(r.steps)r.steps=Array.isArray(r.steps)?r.steps:[];
  }
  for(const [id,p] of Object.entries(runState.plans)){
    if(!p||typeof p!=='object'){delete runState.plans[id];continue;}
    p.id=text(p.id,id);p.name=text(p.name,'未命名计划');p.content=text(p.content,text(p.scope));p.scope=text(p.scope);p.session=text(p.session);
    p.period=text(p.period,'weekly');p.weekday=p.weekday??1;p.time=text(p.time,'09:00');p.zone=text(p.zone,'Asia/Shanghai');p.enabled=!!p.enabled;p.next=time(p.next)||undefined;p.until=text(p.until)||undefined;p.model=modelRef(p.model);
    p.tool=text(p.tool)||undefined;p.toolName=text(p.toolName)||undefined;p.refs=Array.isArray(p.refs)?p.refs.filter(x=>x&&text(x.id)&&text(x.name)):[];
  }
})();
function savedView(){
  try{return JSON.parse(sessionStorage.getItem('dy_run_view')||'{}');}catch{return {};}
}
const ui = Object.assign({tab:'批量任务',query:'',status:'全部',source:'全部',items:'全部',scroll:0,unreadOnly:false,watchId:'',recordPlan:''},savedView());
if(ui.tab==='运行记录')ui.tab='执行记录';
ui.source=({'批量执行':'批量任务','定时执行':'定时任务'})[ui.source]||(['批量任务','定时任务'].includes(ui.source)?ui.source:'全部');
if(!['执行记录','批量任务','定时任务'].includes(ui.tab))Object.assign(ui,{tab:'批量任务',status:'全部',source:'全部'});
if(!Array.isArray(ui.statuses))ui.statuses=['异常待处理','异常任务'].includes(ui.status)?['部分成功','失败']:['排队中','运行中','已完成','部分成功','失败','已停止','已启用','已暂停'].includes(ui.status)?[ui.status]:[];
// 筛选词跟着界面一起换过，旧的选择对应过来。
ui.statuses=[...new Set(ui.statuses.map(s=>({'排队中':'进行中','运行中':'进行中','成功':'已完成','部分成功':'待处理','需处理':'待处理','失败':ui.tab==='批量任务'?'待处理':'失败'})[s]||s))].slice(0,1); // 状态筛选是单选，旧存档里多选的只留第一个
let managing = false, selected = new Set();
// 草稿逐字保存到独立的小记录，输入时无需重写所有运行条目。
Object.assign(runState.drafts,LS.get('review_drafts',{}));
const saveDrafts=()=>{LS.set('review_drafts',runState.drafts);LS.set('review_active',sid());keepSoon();};
const save = () => {
  // Pending attachments belong to the current input only. Preserve real thread drafts.
  const saved=key=>!!CONV[key]?.length;
  const active=saved(runState.active)?runState.active:'';
  const persisted=map=>Object.fromEntries(Object.entries(map).filter(([id])=>saved(id)));
  // 写不下时先丢掉最老的执行记录保住最近的，再写不下才说一声，不让任务记录悄悄丢
  const body={...runState,active,drafts:persisted(runState.drafts),refs:persisted(runState.refs)};
  if(!LS.set('research_runs_v1',body)){
    const kept=(body.runs||[]).slice(-200);
    if(kept.length<(body.runs||[]).length&&LS.set('research_runs_v1',{...body,runs:kept})){
      runState.runs=kept;
      if(!save.trimmed){save.trimmed=true;toast('存储空间即将用尽，仅保留最近 200 条执行记录');}
    }else if(!save.warned){
      save.warned=true;toast('本机存储空间不足，新的任务记录可能无法保存');
    }
  }
  LS.set('review_active',active);keepSoon();
};
const remember = () => sessionStorage.setItem('dy_run_view',JSON.stringify(ui));
const uid = prefix => prefix+'-'+crypto.randomUUID().slice(0,8);
const sid = () => S.sid || 'new';
const runs = () => runState.runs;
const getRun = id => runs().find(r=>r.id===id);
const plans = () => Object.values(runState.plans).reverse().concat(scItems());
const getPlan = id => plans().find(p=>p.id===id);
const related = (key,id) => runs().filter(r=>r[key]===id);
const count = (r,status) => r.entries.filter(e=>e.status===status).length;
const outputId = r => 'OUT-'+r.id;
const outputName = r => r.virtualCell ? virtualFile : r.artifact?.file || (r.parent?'重试汇总':r.name)+(r.format==='report'?'.md':r.format==='chart'?'分布图.svg':'表.csv');
const stamp = time => new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(time));
function weekInputs(){
  return Array.from({length:20},(_,i)=>({name:'file_'+String(i+1).padStart(2,'0')+'.csv',version:'v1',status:i<18?'完成':'失败',reason:i===18?'文件读取超时':i===19?'索引暂不可用':'',records:120+i*13}));
}
function record({name,source,session='',plan='',batch='',parent='',entries=[],state,at=Date.now(),id=uid('RUN'),scope='示例输入'}){
  const r={id,name,source,session,plan,batch,parent,entries,state,at,scope};
  runs().unshift(r);return r;
}
function seedReview(){
  mvSeedDemo();
  if(runState.runs.some(r=>r.id==='RUN-b4'&&r.batch==='b4'&&r.scope==='vOTU 表未接入，该批次无法提交')){
    runState.runs=runState.runs.filter(r=>!(r.id==='RUN-b4'&&r.batch==='b4'&&r.scope==='vOTU 表未接入，该批次无法提交'));save();
  }
  if(!runState.initialized){
    for(const b of MV_BATCH){
      const states={running:'运行中',done:'已完成',partial:'部分成功',blocked:'待补充',queued:'排队中'};
      const entries=Array.from({length:b.all},(_,i)=>({name:'条目 '+(i+1),version:'示例 v1',status:i<b.done?'完成':i<b.done+b.fail?'失败':'等待',reason:i>=b.done&&i<b.done+b.fail?b.why||b.note:'',records:null}));
      record({id:'RUN-'+b.id,name:b.n,source:'批量执行',batch:b.id,state:states[b.st],entries,scope:b.note,at:Date.now()-3600000});
    }
    runState.initialized=true;save();
  }
  // 早先的示例把任务说明写成了失败原因，换成真正的原因。
  for(const b of MV_BATCH)if(b.why)for(const e of runState.runs.find(r=>r.id==='RUN-'+b.id)?.entries||[])if(e.status==='失败'&&e.reason===b.note)e.reason=b.why;
  for(const r of runs().filter(r=>r.batch&&r.state==='待补充')){
    for(const e of r.entries.filter(e=>e.status!=='完成')){
      e.status='失败';e.reason||=r.need||'输入数据不可用';
    }
    r.state=count(r,'完成')?'部分成功':'失败';
    save();
  }
  if(!location.hash)S.route='chat';
  if(!runState.teachingHistory){
    SESSIONS.length=0;
    for(const key of Object.keys(CONV))delete CONV[key];
    chatGroups.length=0;
    LS.set('chat_groups',chatGroups);
    LS.set('chat_groups_seeded_v1',true);
    runState.drafts={};runState.refs={};LS.set('review_drafts',{});
    for(const run of runs())run.session='';
    const examples=[
      ['hemoglobin','人血红蛋白 α 链的功能','https://www.uniprot.org/uniprotkb/P69905/entry\n解释这条蛋白质的功能'],
      ['linker','设计并解读教学连接肽','给教学演示生成一条 12 个残基、富含甘氨酸和丝氨酸的连接肽。'],
      ['continuation','查看 DNA 续写示例','用 CEN-201 教学示例展示输入段和新增段。']
    ];
    for(const [key,title,question] of examples){
      const session='example-'+key;
      SESSIONS.push({id:session,title,at:nowStamp(),example:true});
      MV_DIR[session]=key==='continuation'?'resist':'protein';
      const messages=CONV[session]=[];
      let parent='';
      for(const step of key==='linker'?[key,'interpretation']:[key]){
        const item=teachingCases[step],id='RUN-EXAMPLE-'+step;
        const run=record({id,session,name:item.name,scope:item.scope,source:'对话分析',state:'已完成',entries:[{name:item.id,version:'v1',status:'完成',records:1}]});
        run.artifact={...item,sourceRun:parent};
        messages.push({role:'me',text:parent?'请解读刚才生成的 LNK-01。':question},
          {role:'ai',text:item.scope,cards:[{t:'reviewRun',id:'card-'+step,run:id}]});
        parent=id;
      }
    }
    S.sid=runState.active=SESSIONS[0].id;S.ask='';S.askFiles=[];S.useTools=[];
    runState.teachingHistory=true;save();keepNow();
  }
  runState.active=LS.get('review_active',runState.active);
  if(runState.active){S.sid=runState.active;S.ask=runState.drafts[sid()]||'';}
}
function retryRun(r,items=r.entries){
  const entries=items.filter(e=>e.status==='失败').map(e=>({...e,status:'完成',reason:''}));
  if(!entries.length)return null;
  const retry=record({name:r.name,session:r.session,batch:r.batch,plan:r.plan,parent:r.id,source:'重试',entries,state:'已完成',scope:r.scope});
  if(liveThread(r.session))convOf(r.session).push({role:'ai',text:'失败的条目已重试完成。',cards:[{t:'reviewRun',id:uid('card'),run:retry.id}]});
  save();return retry;
}
const liveThread=id=>!!id&&SESSIONS.some(s=>s.id===id);
// 任务都挂在对话下面。不是从对话提交的，补一段来源对话，之后在工作台和侧栏都找得到。
function homeThread(r,text){
  if(liveThread(r.session))return r;
  const id='s'+Date.now().toString(36)+crypto.randomUUID().slice(0,4),at=nowStamp();
  SESSIONS.unshift({id,title:r.name,at,activity:Date.now()});
  CONV[id]=[{role:'ai',at,text,cards:[{t:'reviewRun',id:uid('card'),run:r.id}]}];
  r.session=id;return r;
}
// 删除对话时，正文、分组、草稿、引用和未读标记一起清掉，不留下找不到主人的数据。
function forgetThread(id){
  const i=SESSIONS.findIndex(s=>s.id===id);if(i>=0)SESSIONS.splice(i,1);
  delete CONV[id];delete runState.refs[id];delete runState.drafts[id];
  setHistoryUpdate(id,false);
  for(const g of chatGroups)g.members=g.members.filter(m=>m!==id);
  // 示例对话和定时任务的对话启动时会补建，记下来就不再补。
  KEEP.gone.add(id);
  if(/^(example-|chat-PLAN|seq-)/.test(id)||id.startsWith('example'))runState.removedThreads=[...new Set([...(runState.removedThreads||[]),id])];
  if(sid()===id){S.sid='s'+Date.now();CONV[S.sid]=[];S.ask='';S.askFiles=[];S.useTools=[];runState.active='';}
  saveChatGroups();saveDrafts();save();keepNow();
}
function selectThread(id){
  if(!liveThread(id)&&!CONV[id]?.length){toast('来源对话已删除');return;}
  setHistoryUpdate(id,false);
  S.sid=id;S.ask=runState.drafts[id]||'';S.useTools=[];S.askFiles=[];S.outOpen=false;
  const x=SESSIONS.find(x=>x.id===id);
  S.bind=x?.pid||null;if(x?.pid)S.pid=x.pid;
  runState.active=id;save();go('chat');
}
function ensureThread(title){
  if(!S.sid)S.sid='new';
  let x=SESSIONS.find(x=>x.id===sid());
  if(!x){x={id:sid(),title,at:nowStamp(),pid:null};SESSIONS.unshift(x);}
  if(x.groupDraft){x.title=title;delete x.groupDraft;}
  x.at=nowStamp();runState.active=sid();return x;
}
// 第一条还没发出的对话：文字、项目和引用存在一处，刷新、重开或者去别的页面转一圈回来都还在。
// 本地选的文件刷新后读不回来，所以不恢复，只告诉用户要重新添加。
function keepNewDraft(){
  const refs=(runState.refs[sid()]||[]).filter(r=>!refGone(r.id)).map(r=>({id:r.id,name:r.name,version:r.version,source:r.source,local:r.local,catalog:r.catalog}));
  const body={text:S.ask||'',bind:S.bind||'',refs,files:(S.askFiles||[]).length,at:Date.now()};
  LS.set('new_draft',body.text.trim()||refs.length||body.files?body:null);
}
// withRefs：刚打开应用时连引用一起接回来；点「新建对话」时只接文字，引用不跟着跑进新的一条
window.restoreNewDraft=function restoreNewDraft(withRefs){
  const d=LS.get('new_draft',null);
  if(!d||typeof d!=='object'||CONV[sid()]?.length)return;
  const refs=(Array.isArray(d.refs)?d.refs:[]).filter(r=>r&&typeof r.id==='string'&&!refGone(r.id));
  if(!String(d.text||'').trim()&&!refs.length)return;
  S.ask=String(d.text||'');
  if(withRefs&&refs.length)runState.refs[sid()]=refs;
  if(typeof d.bind==='string'&&d.bind&&DB.projects.some(x=>x.id===d.bind))S.bind=d.bind;
  if(!withRefs)return;
  const lost=(Array.isArray(d.refs)?d.refs.length:0)-refs.length;
  if(lost||d.files)setTimeout(()=>toast(d.files?'本地选择的文件需重新添加':'有 '+lost+' 个引用的文件已被删除'),600);
}
// 一条消息最多引用多少个文件。所有入口共用这个数，要改只改这里。
const REF_LIMIT=10;
// 文件从资料库删掉后，草稿里的引用不再算数：不占名额，也不会被发出去。
const refGone=id=>Object.values(runState.removedFiles||{}).some(list=>Array.isArray(list)&&list.includes(id));
function liveRefs(key=sid()){
  const list=runState.refs[key]||[];
  const alive=list.filter(r=>!refGone(r.id));
  if(alive.length!==list.length){runState.refs[key]=alive;save();}
  return alive;
}
// 文件删掉后，各段对话里还没发出的引用一起清掉：名额立刻还回来，也不会再被发出去。
window.dropDeadRefs=function dropDeadRefs(){
  let n=0;
  for(const key of Object.keys(runState.refs||{})){
    const list=runState.refs[key]||[],alive=list.filter(r=>!refGone(r.id));
    if(alive.length!==list.length){runState.refs[key]=alive;n+=list.length-alive.length;}
  }
  if(n)save();
  return n;
};
// 引用默认放进当前对话；定时任务的弹窗打开时，放进弹窗里的这份草稿。
let refTarget=null;
window.setRefTarget=target=>{refTarget=target;};
window.refTargetNow=()=>refTarget;
const heldRefs=()=>refTarget?refTarget.refs:runState.refs[sid()]||[];
const refRoom=()=>Math.max(0,REF_LIMIT-(refTarget?refTarget.refs:liveRefs()).length);
const refsLeft=n=>'最多引用 '+REF_LIMIT+' 个文件，有 '+n+' 个未添加';
function putRefs(list){
  liveRefs();const refs=refTarget?refTarget.refs:runState.refs[sid()]||=[],fresh=list.filter((x,i)=>!refs.some(r=>r.id===x.id)&&list.findIndex(y=>y.id===x.id)===i);
  const taken=fresh.slice(0,refRoom());
  refs.push(...taken);refTarget?.paint();
  if(taken.length<fresh.length)toast(refsLeft(fresh.length-taken.length));
}
// 选择文件时的计数：已选数 / 这次还能选的数。
function refPickText(n,room){
  const held=REF_LIMIT-room;
  if(!room)return (n?'已选 '+n+' 个，':'')+(refTarget?'任务':'对话')+'中已有 '+held+' 个文件，无法继续引用';
  return '已选 '+n+'/'+room+(held>0?'，对话中另有 '+held+' 个':n>room?'，最多引用 '+room+' 个':'');
}
function addRef(ref,thread){
  if(thread)selectThread(thread);
  putRefs([ref]);
  save();go('chat');document.getElementById('ask')?.focus();
}
function referenceOutput(r){
  if(!liveThread(r.session)){
    newChat();r.session=sid();ensureThread(r.name);
    convOf().push({role:'ai',text:'该汇总来自以下运行。',cards:[{t:'reviewRun',id:uid('card'),run:r.id}]});
  }
  addRef({id:outputId(r),name:outputName(r),version:'v1',run:r.id},r.session);
}
