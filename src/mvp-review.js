const originalChat=V.chat, originalComposer=composer, originalSend=agentSend, originalNew=newChat;
const directions={protein:'蛋白质',darkvirome:'病毒暗物质',vcell:'虚拟细胞',resist:'基因序列分析',sleep:'脑机理'};
mvModeName=k=>directions[k]||'通用';
MV_DEMO_CHATS.forEach(([k],i)=>MV_DIR['mvdemo-'+i]=k);
const baseOutBar=outBar;
outBar=function(inline){
  if(inline||S.route!=='chat')return baseOutBar(inline);
  const name=SESSIONS.find(x=>x.id===sid())?.title||'研究对话';
  return '<header class="rw-chat-title"><strong>'+esc(name)+'</strong><div class="thread-controls"><button type="button" data-thread-ui="search" title="对话内搜索" aria-label="对话内搜索">'+SEARCH_IC+'</button><button type="button" data-thread-ui="files" title="产出文件" aria-label="打开产出文件列表"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zm0 0v5h5M8.8 12.5h.01M8.8 16.5h.01M11.8 12.5h3.6M11.8 16.5h3.6"/></svg></button></div></header>';

};
const previousSnap=keepSnap;
keepSnap=(bodyLimit,sessionLimit)=>{
  const snap=previousSnap(bodyLimit,Math.max(sessionLimit,SESSIONS.length));
  if(!snap.conv[snap.sid]?.length){snap.sid=null;snap.bind=null}
  return snap;
};
const examples=[['检查一批数据文件','批量检查数据文件的质量'],['比较两次运行结果','比较两次运行结果']];
function referenceChips(){
  return (runState.refs[sid()]||[]).map(ref=>'<span class="rw-ref" title="'+esc(ref.name+' · '+ref.version)+'"><span>'+esc(ref.name)+' · '+esc(ref.version)+'</span>'+btn('×','removeRef',ref.id,'quiet')+'</span>').join('');
}
composer=function(){
  const html=originalComposer();if(S.route!=='chat')return html;
  const t=document.createElement('template');t.innerHTML=html;
  const controls=t.content.querySelector('.research-send-controls');
  if(controls){
    const details=document.createElement('details');details.className='rw-settings';details.innerHTML='<summary aria-label="模型设置：'+esc(mActive().name)+'">'+toolIcon('model')+'<span>'+esc(mActive().name)+'</span>'+toolIcon('down')+'</summary><div></div>';
    controls.prepend(details);
    for(const e of [...controls.querySelectorAll(':scope > .ctl-sel')])details.lastElementChild.append(e);
  }
  const ta=t.content.querySelector('textarea');ta.placeholder='描述研究任务，输入 / 调用技能，输入 @ 引用文件';
  ta.insertAdjacentHTML('beforebegin','<div class="rw-refs">'+referenceChips()+'</div>');
  return t.innerHTML;
};
V.chat=()=>{
  const msgs=convOf();
  if(msgs.length)return originalChat();
  return '<div class="rw-home"><div class="rw-home-inner">'+startGuide()+'</div></div>';

};
openSession=x=>selectThread(x.id);
newChat=function(){originalNew();runState.active=sid();S.ask='';save();};
mvHintHtml=()=>'';mvPaintCalls=()=>{};
stChatOffer=()=>'';
mvExpertSel=scenePicker;
function setDraft(text){
  S.ask=text;
  if(!CONV[sid()]?.length)return;
  runState.active=sid();runState.drafts[sid()]=text;
  saveDrafts();
}
// All send paths, including the regular chat composer, append a user message here.
const appendMessage=push;
push=function(message){
  const first=message.role==='me'&&!CONV[sid()]?.length;
  appendMessage(message);
  if(!first)return;
  ensureThread((message.text||'').split('\n引用：')[0].trim().slice(0,40)||'未命名对话');
  if(typeof commitProject==='function')commitProject(sid());
  delete runState.refs[sid()];delete runState.drafts[sid()];
  save();keepNow();
};
function acceptMessage(text){
  const refs=runState.refs[sid()]||[];
  push({role:'me',sources:[...refs.map(x=>x.name),...(S.askFiles||[])],text:text+(refs.length?'\n引用：'+refs.map(x=>x.name+' · '+x.id).join('、'):'')});
  delete runState.refs[sid()];setDraft('');
}
// 教学快照固定输入和输出；运行、对话和下载共用快照版本。
const teachingCases={
  hemoglobin:{id:'P69905',name:'蛋白质功能解读',scope:'UniProt P69905 · 人血红蛋白 α 链 · 142 aa',file:'P69905.md',body:'来源注释（UniProt P69905）：人血红蛋白 α 链参与氧运输。\n\n模型解读（本地示例）：α 链是血红蛋白的一个亚基，其功能与血红素及其他亚基有关。'},
  linker:{id:'LNK-01',name:'教学连接肽设计',scope:'教学需求 · 1 条 · 12 aa · 富含 G/S',file:'LNK-01.fasta',body:'>LNK-01\nGGGGSGGGGSGS'},
  interpretation:{id:'LNK-01',name:'候选功能解读',scope:'LNK-01 · v1 · 12 aa',file:'LNK-01.md',body:'输入候选 GGGGSGGGGSGS，共 12 个残基，其中 9 个甘氨酸、3 个丝氨酸。来源为教学设计快照，未进行实验验证。'},
  continuation:{id:'CEN-201',name:'DNA 续写示例',scope:'ACGTTCAGGTCA · 1 条 · 输入 12 bp，新增 8 bp',file:'CEN-201.fasta',body:'>CEN-201\nACGTTCAGGTCATACGGTAC'}
};
function teachingConfirm(key,parent=''){
  push({role:'ai',text:'请核对输入，然后开始分析。',cards:[{t:'teachingConfirm',id:uid('confirm'),key,parent}]});save();render();
}
CARD.teachingConfirm=c=>{
  const item=teachingCases[c.key],run=runs().find(r=>r.confirmation===c.id);
  return '<section class="rw-run-card"><small>输入快照</small><h3>'+esc(item.name)+'</h3>'+hint(item.scope)+(c.parent?hint('来源运行 '+c.parent):'')+(run?btn('查看运行','run',run.id):btn('开始分析','teachingStart',c.id,'primary'))+'</section>';
};
agentSend=function(){
  const text=(document.getElementById('ask')?.value||S.ask||'').trim();if(!text)return;
  const teaching=/\bP69905\b/i.test(text)?'hemoglobin':/12\s*个?残基/.test(text)&&/连接肽/.test(text)?'linker':/ACGTTCAGGTCA/i.test(text)&&/8\s*bp/i.test(text)?'continuation':'';
  if(teaching&&pluginEnabled(teaching==='continuation'?'resist':'protein')){acceptMessage(text);teachingConfirm(teaching);return;}
  const refs=runState.refs[sid()]||[];
  const attachments=(S.askFiles||[]).map(n=>({id:'file/'+n,name:n,version:'本次附件',catalog:false}));
  if(/差在哪|差异|比较两次|区别/.test(text)&&(/两次|运行|汇总/.test(text)||refs.some(x=>x.run))){
    const ref=refs.find(x=>x.run),current=getRun(ref?.run)||runs().find(r=>r.session===sid());
    const base=current?.parent?getRun(current.parent):current,child=base&&runs().find(x=>x.parent===base.id);
    acceptMessage(text);push({role:'ai',text:child?'原运行 '+base.id+' 共检查 '+base.entries.length+' 项，完成 '+count(base,'完成')+' 项。重试 '+child.id+' 仅处理原先失败的 '+child.entries.length+' 项，完成 '+count(child,'完成')+' 项。两份表分别保存，成功项未重复处理。':'请先引用一份已有重试记录的汇总表，再比较两次运行。',cards:child?[{t:'reviewRun',id:uid('card'),run:child.id}]:[]});save();render();return;
  }
  if(/多少|几份|几项/.test(text)&&refs.some(x=>x.run)){
    const r=getRun(refs.find(x=>x.run).run);acceptMessage(text);
    push({role:'ai',text:r?('这次运行有 '+r.entries.length+' 项输入，'+runSummary(r)+'。汇总包含 '+count(r,'完成')+' 项。'):'该运行的本地记录暂不可用。'});save();render();return;
  }
  if(/批量|检查|质量|汇总|比较.*矩阵|生成报告|生成图表|画图/.test(text)){
    if(/批量/.test(text)){planBatch(text,/序列|蛋白|肽/.test(text)&&pluginEnabled('protein')?'protein':'quality');return;}
    acceptMessage(text);const ready=refs.filter(x=>!x.catalog).concat(attachments);S.askFiles=[];
    const r=record({name:text.slice(0,36),source:'对话分析',session:sid(),entries:ready.map(x=>({name:x.name,version:x.version,status:'完成',records:null})),state:ready.length?'已完成':'待补充',scope:ready.map(x=>x.id).join('、')||'等待输入文件'});
    r.format=/报告/.test(text)?'report':/图表|画图/.test(text)?'chart':'table';
    if(/比较.*矩阵/.test(text)&&ready.length<2){r.state='待补充';r.need='需要两份矩阵文件，目前已引用 '+ready.length+' 份。';}
    push({role:'ai',text:r.need|| (ready.length?'已引用文件。':'请选择输入文件。'),cards:[{t:'reviewRun',id:uid('card'),run:r.id}]});save();render();return;
  }
  if(refs.length){acceptMessage(text);push({role:'ai',text:'已引用 '+refs.map(x=>x.name).join('、')+'。'+(refs.some(x=>x.catalog)?'当前引用的是公共目录快照，可查看来源和版本。':'可以查看汇总、检查文件质量，或比较两次运行结果。')});save();render();return;}
  setDraft('');const t=document.getElementById('ask');if(t)t.value=text;S.ask=text;originalSend();
};
function formDialog(name,html,submit,callback){
  const d=document.createElement('dialog');d.className='rw-dialog';d.innerHTML='<form><h2>'+esc(name)+'</h2><div class="rw-dialog-body">'+html+'</div>'+
    '<div class="rw-dialog-actions"><button type="button" class="rw-btn" data-cancel>取消</button><button class="rw-btn primary">'+esc(submit)+'</button></div></form>';
  const opener=document.activeElement;document.body.append(d);d.querySelector('[data-cancel]').onclick=()=>d.close();
  d.onclose=()=>{d.remove();if(opener?.isConnected)opener.focus();};d.querySelector('form').onsubmit=e=>{e.preventDefault();const values=Object.fromEntries(new FormData(e.target));d.close();callback(values);};d.showModal();return d;
}
function batchWizard(thread='',text=''){
  const names=weekInputs().slice(0,5).map(e=>e.name).join('\n');
  formDialog('新建批量任务',field('处理方式','<select name="method"><option>文件质量检查</option></select>')+
    field('输入清单（每行一个 CSV、TSV 或 TXT 文件名）','<textarea required rows="5" name="items">'+names+'</textarea>'), '预览条目',v=>{
    const all=v.items.split(/\r?\n/).map(n=>n.trim()).filter(Boolean),seen=new Set();
    const list=all.map(n=>{const valid=/\.(csv|tsv|txt)$/i.test(n)&&!seen.has(n);seen.add(n);return {name:n,valid};}),valid=list.filter(e=>e.valid);
    const d=formDialog('确认批次',hint('有效 '+valid.length+' 项 · 无效 '+(all.length-valid.length)+' 项。仅提交有效条目。')+
      table(['输入','校验'],list.map(e=>tr([esc(e.name),e.valid?'有效':'格式不支持或名称重复'])))+field('批次名称','<input required name="name" value="文件质量批量检查">'), '提交批次',v2=>{
      if(!valid.length)return;
      if(thread){acceptMessage(text);}
      const r=record({name:v2.name,source:'批量执行',batch:uid('BATCH'),session:thread,entries:valid.map(e=>({name:e.name,version:'v1',status:'等待',records:null})),scope:'已确认的文件清单',state:'排队中'});
      r.tool=v.method;
      if(thread)push({role:'ai',text:'批次已加入队列。',cards:[{t:'reviewRun',id:uid('card'),run:r.id}]});
      save();if(thread)render();else showRun(r.id);
    });d.querySelector('button.primary').disabled=!valid.length;
  });
}
function showRun(id){
  const r=getRun(id);
  if(r&&!noticeIsRead(r)){markNoticeRead(r);save();}
  // 看过报告就算看过这次结果，来源对话不再另外提示一遍
  if(r&&isWatchRun(r)&&historyUpdates[r.session]&&!runs().some(x=>x.session===r.session&&watchUnread(x))){setHistoryUpdate(r.session,false);researchHistoryList();}
  if(S.route!=='runview'){ui.origin=S.route;ui.scroll=view.scrollTop;}
  ui.run=id;ui.sampleQuery='';ui.items='全部';ui.limit=30;remember();go('runview');
}
function showPlan(id){if(S.route==='tasklist')ui.scroll=view.scrollTop;ui.plan=id;remember();go('scheduledetail');}
function showList(){remember();go('tasklist');view.scrollTop=ui.scroll||0;}
function noticeRuns(){
  return runs().filter(r=>r.watchReport||(!r.plan&&r.source!=='定时执行'&&(r.batch||r.session||r.parent)));
}
// Preserve reads from the previous inbox, which stored only the run ID.
const noticeReads=runState.noticeReads||=Object.fromEntries(
  (runState.read||[]).map(id=>[id,getRun(id)?.state||''])
);
function noticeIsRead(r){return noticeReads[r.id]===r.state;}
function markNoticeRead(r){noticeReads[r.id]=r.state;}
function noticeSummary(r){
  const done=count(r,'完成'),total=r.entries.length;
  if(r.state==='待补充')return r.need||r.scope||'请补充任务输入。';
  if(r.state==='部分成功'||r.state==='失败'){
    const failed=count(r,'失败'),invalid=count(r,'输入有误');
    const reason=r.entries.find(e=>e.reason)?.reason;
    return [done+' / '+total+' 项完成',failed&&failed+' 项失败',invalid&&invalid+' 项输入有误',reason].filter(Boolean).join(' · ');
  }
  if(r.state==='已完成')return (r.virtualCell||r.artifact?.file)?'结果文件 · '+outputName(r):done+' / '+total+' 项完成';
  if(r.state==='排队中')return total+' 项输入等待执行';
  return done+' / '+total+' 项完成';
}
function notifyPage(){
  const records=noticeRuns().sort((a,b)=>b.at-a.at);
  const groups=[
    ['待处理',['待补充','部分成功','失败']],
    ['进行中',['排队中','运行中']],
    ['已结束',['已完成','已停止']]
  ];
  const sections=groups.map(([label,states])=>{
    const items=records.filter(r=>states.includes(r.state));
    if(!items.length)return '';
    return '<section class="rw-notices"><h2>'+label+' <small>'+items.length+'</small></h2><ul>'+items.map(r=>{
      const unread=!noticeIsRead(r);
      return '<li><button class="rw-notice" type="button" data-rw="run" data-id="'+esc(r.id)+'">'+
        '<span class="rw-notice-dot'+(unread?' unread':'')+'" aria-label="'+(unread?'未读':'已读')+'"></span>'+
        '<span class="rw-notice-body"><span class="rw-notice-title"><strong>'+esc(r.name)+'</strong>'+tag(r.state)+'</span>'+
        '<span class="rw-notice-summary">'+esc(noticeSummary(r))+'</span></span>'+
        '<span class="rw-notice-meta">'+esc(r.source)+'<br>提交于 '+stamp(r.at)+'</span></button></li>';
    }).join('')+'</ul></section>';
  }).join('');
  return page(title('通知','',records.some(r=>!noticeIsRead(r))?btn('全部标为已读','readNotices'):'')+
    (sections||hint('暂无任务通知。')));
}
V.runview=runDetail;V.tasklist=taskPage;V.schedules=V.schedulenew=V.scheduledetail=taskPage;V.batchdetail=batchPage;V.runnotices=()=>V.researchdesk();
NAV_PARENT.runview='tasklist';NAVNAME.runview='运行详情';NAVNAME.runnotices='通知';NAV_ROUTE.runview=NAV_ROUTE.runnotices=1;
inboxMenu=()=>go('researchdesk');
inboxUnread=()=>noticeRuns().filter(r=>!noticeIsRead(r)).length;
function mineData(){
  return datasetWorkspace();

}
// 输入框内的工具选择器与目录使用同一份可用性。
atSkills=()=>sceneTools.filter(t=>pluginEnabled(t.key)).map(t=>({k:'review-tool:'+t.key,n:toolDisplayName(t),s:t.scene||'通用工具',kind:'工具'}));
const originalAtPick=atPick;
atPick=function(i){
  const item=AT.list[i];if(!item?.k.startsWith('review-tool:'))return originalAtPick(i);
  const key=item.k.slice(12);
  const el=document.getElementById('ask'),tok=el&&atToken(el);
  if(tok)setDraft(el.value.slice(0,tok.start)+el.value.slice(el.selectionStart));
  AT.open=false;chooseSceneTool(key);
};
toolMenu=el=>menu(el,sceneTools.filter(t=>pluginEnabled(t.key)).map(t=>'<button class="menu-i" data-pick="'+t.key+'">'+toolIcon(t.key)+toolNameMarkup(t)+'</button>').join(''),chooseSceneTool);
V.shelf=toolShelf;
const featureNames={chat:'新建对话',tasklist:'任务',data:'数据库',shelf:'专家工具'};
GS_FEATURES.splice(0,GS_FEATURES.length,...GS_FEATURES.filter(f=>['chat','tasklist','data','shelf'].includes(f.id)));
gsIndex=()=>{
 const rows=GS_FEATURES.map(f=>({kind:'功能',key:'f:'+f.id,label:featureNames[f.id],sub:'侧栏入口',open:f.id==='chat'?newChat:()=>go(f.id),feature:f,hay:[featureNames[f.id],...f.alias].join(' ').toLowerCase()}));
 const add=(kind,id,name,sub,open)=>rows.push({kind,key:id,label:name,sub,open,hay:(name+' '+sub).toLowerCase()});
 SESSIONS.filter(s=>!s.arch).forEach(s=>add('对话','s:'+s.id,s.title,s.at,()=>selectThread(s.id)));
 for(const [id,name] of [['cxg','CZ CELLxGENE Discover'],['scp','scPerturb']])add('数据集','catalog-'+id,name,'公共目录快照',()=>go(id));
 runs().forEach(r=>{add('运行',r.id,r.name,r.id+' · '+r.state,()=>showRun(r.id));if(count(r,'完成'))add('数据集',outputId(r),outputName(r),r.id,()=>openOutput(r));});
 return rows;
};GS_ORDER.push('运行');
function openOutput(r){if(r.virtualCell){showRun(r.id);return;}const d=formDialog('产物预览',outputPreview(r)+btn('来源运行','run',r.id),'关闭',()=>{});d.querySelector('[data-cancel]').hidden=true;}
