// 对话的过程：先走步骤，再出文字，最后给文件。可以停止、重新生成；没有模型时给出能直接运行的示例。
// 回答的完整内容从一开始就在消息里，这里只控制它显示到哪一步，所以中途切走或刷新都不会丢。
const stepPace=380,stepLead=260;
const inFlight=new Set(),view=document.getElementById('view');
const threadOf=m=>Object.keys(CONV).find(id=>CONV[id].includes(m));
const onScreen=m=>S.route==='chat'&&convOf().includes(m);
// 步数以画面上的行数为准：调用工具的那一步是画的时候补进去的。
const stepCount=m=>m._rows??(m._bare?0:m.cot?.steps?.length||0);
let composing=false;
document.addEventListener('compositionstart',()=>{composing=true});
document.addEventListener('compositionend',()=>{setTimeout(()=>{composing=false},0)});

const textNodes=new WeakMap();
function clipText(box,shown){
 let list=textNodes.get(box);
 if(!list){
  list=[];const walk=document.createTreeWalker(box,NodeFilter.SHOW_TEXT);
  while(walk.nextNode())list.push([walk.currentNode,walk.currentNode.data]);
  textNodes.set(box,list);
 }
 let left=shown;
 for(const [node,text] of list){const part=text.slice(0,Math.max(0,left));if(node.data!==part)node.data=part;left-=text.length;}
 for(const el of box.querySelectorAll('p,li,ol,ul,pre,table'))el.hidden=!el.textContent.trim();
 return list.reduce((n,[,text])=>n+text.length,0);
}
function paintReply(m){
 const turn=document.querySelector('#view .turn-ai[data-i="'+convOf().indexOf(m)+'"]');if(!turn)return;
 const cot=turn.querySelector('.cot');
 m._rows=cot?cot.querySelectorAll('.cot-s').length:0;
 const total=stepCount(m),writing=m._at>=total;
 if(cot&&total){
  [...cot.querySelectorAll('.cot-s')].forEach((row,i)=>{row.hidden=i>m._at;row.classList.toggle('is-now',i===m._at&&!writing)});
  const open=m._open??!writing;
  cot.classList.toggle('is-open',open);cot.querySelector('.cot-t').setAttribute('aria-expanded',open);
  cot.classList.toggle('is-run',!writing);
  const sum=cot.querySelector('.cot-sum');sum.textContent=writing?sum.dataset.sum:'第 '+Math.min(m._at+1,total)+' / '+total+' 步';
 }
 const box=turn.querySelector('.turn-p');
 if(box){box.hidden=!writing;m._size=clipText(box,m._shown||0);}
 // 右侧开着执行过程时，步数变了才跟着更新。
 const seen=m._at+'/'+writing;
 if(m._seen!==seen){m._seen=seen;if(threadDock.open)paintThreadDock();}
}
function tickReply(m){
 if(!m._live){inFlight.delete(m);return;}
 const total=stepCount(m),gone=performance.now()-m._from,lead=stepLead+total*stepPace;
 m._at=gone<stepLead?0:Math.min(total,Math.floor((gone-stepLead)/stepPace));
 if(m._at>=total){
  const size=m._size||(m.text||'').length,span=Math.min(1900,Math.max(420,size*5));
  m._shown=Math.ceil(size*Math.min(1,(gone-lead)/span));
  // 正在用输入法选字时不重画输入框，等选完再收尾。
  if((m._size!=null||!onScreen(m))&&gone-lead>=span&&!(composing&&onScreen(m)))return endReply(m);
 }
 if(onScreen(m)){paintReply(m);scrollEnd();}
 setTimeout(()=>tickReply(m),33);
}
function endReply(m){
 for(const key of ['_live','_at','_shown','_size','_from','_open','_bare','_rows','_seen'])delete m[key];
 inFlight.delete(m);
 const id=threadOf(m);if(!id)return;
 save();keepNow();
 if(onScreen(m)){render();scrollEnd();document.querySelector('#view .turn-ai[data-i="'+convOf().indexOf(m)+'"]')?.classList.add('just-done');return;}
 setHistoryUpdate(id,true);researchHistoryList();
}
function playReply(m){
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
 Object.assign(m,{_live:1,_at:0,_shown:0,_from:performance.now(),_bare:!m.cot});
 inFlight.add(m);render();scrollEnd();
 setTimeout(()=>tickReply(m),33);
}
// 停止：留下已经出来的部分，不留没生成完的文件和任务记录。
window.haltReply=m=>{
 if(!inFlight.has(m))return false;
 const box=document.querySelector('#view .turn-ai[data-i="'+convOf().indexOf(m)+'"] .turn-p');
 m.text=m._at>=stepCount(m)&&box?box.innerText.trim():'';
 // 播放顺序是先文字后工具：停在哪里就留到哪里，还没轮到的工具调用不留。
 if(m.cot&&!m._bare){
  // 右侧面板和对话显示的是同一份步骤，停下来以后也按这一份留。
  const shown=cotShown.get(m.cot.id)?.steps;
  if(shown&&m._at<shown.length)m.cot.steps=shown.slice(0,m._at);
 }
 if(!m.cot?.steps?.length)delete m.cot;
 dropRuns(m);m.cards=[];m.usedTools=[];m.stopped=true;
 for(const key of ['_live','_at','_shown','_size','_from','_open','_bare','_rows','_seen'])delete m[key];
 inFlight.delete(m);return true;
};
// 工作台要显示对话的执行进度，这里把正在回答的几条报出去。
window.liveReplies=()=>[...inFlight].filter(m=>threadOf(m)).map(m=>{
 const id=threadOf(m),total=stepCount(m);
 return {id,title:SESSIONS.find(s=>s.id===id)?.title||'新对话',step:Math.min(m._at+1,total),total,
  stage:m._at>=total?'正在写回答':(m.cot?.steps?.[m._at]?.n||'执行中')};
});
// 右侧面板用：这段过程是不是正在执行、执行到第几步。
window.liveCot=id=>{const m=[...inFlight].find(x=>x.cot?.id===id);return m?{at:m._at,writing:m._at>=stepCount(m)}:null;};
window.keepCotOpen=id=>{const m=[...inFlight].find(x=>x.cot?.id===id);if(m)m._open=true;};
const finishNow=()=>{for(const m of inFlight)if(onScreen(m))endReply(m);};
function dropRuns(m){
 const ids=(m.cards||[]).map(c=>c.run).filter(Boolean),list=runs();
 for(let i=list.length;i--;)if(ids.includes(list[i].id))list.splice(i,1);
}
const keepWhole=keepMsgs;
keepMsgs=list=>keepWhole((list||[]).map(m=>inFlight.has(m)?{...m,_live:0}:m));
document.addEventListener('visibilitychange',()=>{if(document.hidden)for(const m of [...inFlight])endReply(m)});
view.addEventListener('click',event=>{
 const head=event.target.closest?.('.cot-t');if(!head)return;
 const m=convOf().find(x=>inFlight.has(x)&&x.cot?.id===head.dataset.id);
 if(m)m._open=head.getAttribute('aria-expanded')!=='true';
},true);

const processOf=window.exampleProcess;
window.exampleProcess=(m,thread)=>{
 if(m._bare&&!m.steps&&!m.usedTools?.length)return '';
 // 自己发出的提问，没有记录执行过程就不显示，不拿示例的过程补上。
 if(!m.steps&&!m.usedTools?.length&&!m.cot?.steps?.length&&thread.slice(0,thread.indexOf(m)).findLast(x=>x.role==='me')?.sent)return '';
 if(!m.cot&&m.steps)m.cot={t:'cot',id:uid('cot'),open:false,steps:m.steps.map((line,i)=>({k:i?'exec':'ctx',...stepOf(line)}))};
 if(!m.cot)processOf(m,thread);
 // 看完整回答时过程默认收起，每段对话都一样；用户点开过的保持点开。
 if(m.cot&&!m.cot.set){m.cot.set=1;m.cot.open=false;}
 const html=processOf(m,thread);
 if(m.cot&&m._bare)m._bare=false;
 return html;
};

/* ---- 发送 ---- */
const acceptPlain=acceptMessage;
acceptMessage=function(text){
 const refs=[...(runState.refs[sid()]||[])],files=[...(S.askFiles||[])];
 naming=text;acceptPlain(text);naming='';
 const m=convOf().at(-1);m.asked=text;m.sent=1;
 if(refs.length)m.refs=refs;if(files.length)m.files=files;
};
// 对话标题：示例用自己的短名；其他取第一句，去掉「请、帮我」和句末标点。放不下由界面省略，不硬切。
let naming='';
const allPrompts=()=>[...Object.values(startPrompts),...Object.values(moreStartPrompts),...Object.values(extraPrompts)];
const threadTitle=text=>{
 const known=allPrompts().find(([,ask])=>ask===text);if(known)return known[0];
 const clean=text.replace(/^>\s*(\S+)[\s\S]*/,'$1').split(/\n|(?<=[。？！?!])/)[0].trim().replace(/^(?:请问|请你?帮我|请帮忙|麻烦你?|帮我|请)\s*/,'').replace(/[\s。，；、.!！?？:：…]+$/,'');
 return clean.slice(0,80)||'未命名对话';
};
const nameThread=ensureThread;
ensureThread=function(title){return nameThread(naming?threadTitle(naming):title);};

// 没有模型时的回答：说清楚不能做什么，给出马上能运行的示例。
const plainText='自由提问暂未开放。以下研究示例带有完整数据，点击即可运行。';
window.plainReply=text=>{
 const own=mActive();
 if(own.sid!=='proxy'&&window.DUANYAN_CONFIG?.directModel)return false;
 push({role:'ai',text:plainText,tryIds:window.tryQuestions(text)});
 save();keepNow();render();return true;
};
// 上传的表格真的读一遍再说结果；读不了的格式照实写，不算完成。
const mostBytes=5*1024*1024;
function tableFacts(rows){
 const head=rows[0]||[],body=rows.slice(1),seen=new Set();let missing=0,repeat=0,uneven=0;
 for(const row of body){
  if(row.length!==head.length)uneven++;
  for(let i=0;i<head.length;i++)if(!String(row[i]??'').trim()||/^(na|n\/a|nan|null)$/i.test(row[i].trim()))missing++;
  const key=row.join('\u0001');if(seen.has(key))repeat++;else seen.add(key);
 }
 const columns=head.map((name,i)=>{
  const all=body.map(row=>String(row[i]??'').trim()).filter(v=>v&&!/^(na|n\/a|nan|null)$/i.test(v)),list=all.map(Number);
  if(!list.length||list.some(v=>!Number.isFinite(v)))return null;
  return {name:name||'第 '+(i+1)+' 列',n:list.length,min:list.reduce((a,b)=>Math.min(a,b)),max:list.reduce((a,b)=>Math.max(a,b)),mean:+(list.reduce((a,b)=>a+b,0)/list.length).toPrecision(6)};
 }).filter(Boolean);
 return {rows:body.length,cols:head.length,missing,repeat,uneven,columns};
}
// 没有自己的文件时，用三份内置的小表走一遍同样的检查。
const sampleFiles={
 '示例_基因表达.csv':'gene,control_1,control_2,treated_1,treated_2\nTP53,12.4,11.9,18.2,17.6\nMYC,8.1,8.4,,15.3\nEGFR,22.7,21.8,20.9,21.4\nGAPDH,101.2,99.8,100.4,100.9\nGAPDH,101.2,99.8,100.4,100.9\nCDK4,6.3,6.1,9.7,9.2\n',
 '示例_样本信息.tsv':'sample\tgroup\tage\ncontrol_1\tcontrol\t8\ncontrol_2\tcontrol\t8\ntreated_1\ttreated\tNA\ntreated_2\ttreated\t9\n',
 '示例_Ct值.csv':'well,target,ct\nA1,RdRp,24.8\nA2,RdRp,25.1\nA3,GAPDH,18.3\nA4,GAPDH,18.2\n'
};
async function checkSamples(){
 const refs=[];
 for(const [name,body] of Object.entries(sampleFiles)){
  const id='sample:'+name,blob=new Blob([body]);await window.desktopUploads.put(id,blob);
  refs.push({id,name,local:true,source:'sample:'+name,version:'示例 · '+blob.size+' B',at:Date.now(),session:sid()});
 }
 runState.refs[sid()]=refs;
 checkUploads('用示例文件检查质量',refs);
}
async function checkUploads(text,refs){
 const thread=sid(),summary=/汇总/.test(text)&&!/质量|检查/.test(text),more=/报告/.test(text),charts=/图表|画图/.test(text);
 acceptMessage(text);S.useTools=[];convOf().at(-1).again=true;render();scrollEnd();
 const entries=[];
 for(const ref of refs){
  const e={name:ref.name,version:'v1',status:'输入有误',records:null};entries.push(e);
  if(!/\.(csv|tsv|txt)$/i.test(ref.name)){e.reason='仅支持检查 CSV、TSV 和 TXT';continue;}
  try{
   const blob=await window.desktopUploads.get(ref.id);
   if(!blob)throw 0;
   if(blob.size>mostBytes){e.reason='超过 5 MB，无法检查';continue;}
   const body=await blob.text(),line=body.slice(0,body.indexOf('\n')+1||undefined);
   const rows=parseSeparated(body,line.includes('\t')?'\t':line.includes(';')&&!line.includes(',')?';':',');
   if(!rows.length){e.reason='文件为空';continue;}
   e.facts=tableFacts(rows);e.status='完成';e.records=e.facts.rows;
  }catch{e.reason='文件读取失败，请重新添加';}
 }
 if(!CONV[thread]?.length)return;
 const good=entries.filter(e=>e.facts),bad=entries.filter(e=>!e.facts);
 const describe=e=>{const f=e.facts,issues=[f.missing&&'缺失值 '+f.missing+' 处',f.repeat&&'重复 '+f.repeat+' 行',f.uneven&&'列数不一致 '+f.uneven+' 行'].filter(Boolean);
  return e.name+'\n'+f.rows+' 行，'+f.cols+' 列。'+(summary?(f.columns.length?f.columns.slice(0,6).map(c=>c.name+'：平均 '+c.mean+'，范围 '+c.min+' 到 '+c.max).join('；')+'。':'无数值列。'):issues.length?issues.join('，')+'。':'未发现缺失、重复或列数不一致。');};
 const parts=[...(more?['暂不支持用上传的文件生成报告，已先完成质量检查。']:[]),...(charts?['绘图请单独发送，例如「画一张箱线图」。']:[]),...good.map(describe),...bad.map(e=>e.name+'\n未检查：'+e.reason+'。')];
 const reply={role:'ai',text:parts.join('\n\n'),cards:[],steps:[
  '读取文件|'+entries.length+' 个，已读取 '+good.length+' 个。',
  ...(good.length?[summary?'统计数值列|有效值个数、最小值、最大值、平均值。':'逐行检查|缺失值、重复行、列数是否一致。']:[])]};
 if(good.length){
  const table=summary?[['文件','列','有效值','最小值','最大值','平均值'],...good.flatMap(e=>e.facts.columns.map(c=>[e.name,c.name,c.n,c.min,c.max,c.mean]))]:
   [['文件','结果','行数','列数','缺失值','重复行','列数不一致的行'],...entries.map(e=>e.facts?[e.name,'已检查',e.facts.rows,e.facts.cols,e.facts.missing,e.facts.repeat,e.facts.uneven]:[e.name,e.reason,'','','','',''])];
  const run=record({name:summary?'数据汇总':'文件质量检查',source:'对话分析',session:thread,entries:entries.map(({facts,...e})=>e),state:bad.length?'部分成功':'已完成',scope:refs.map(x=>x.name).join('、')});
  run.tool='文件质量检查';run.artifact={id:run.id,file:summary?'数据汇总.csv':'文件质量检查.csv',body:csvText(table)};
  if(table.length>1)reply.cards.push({t:'reviewRun',id:uid('card'),run:run.id});
 }
 const away=sid();
 if(away!==thread){CONV[thread].push(reply);setHistoryUpdate(thread,true);save();keepNow();researchHistoryList();return;}
 push(reply);save();keepNow();playReply(convOf().at(-1));if(!convOf().at(-1)._live)render();
}
const needsFile=/文件|数据|表|矩阵|结果|批量|两次|运行|\.(?:csv|tsv|xlsx|txt)/i;
let answered=null;
const pushTracked=push;
push=function(message){
 if(message.role==='me'&&!naming)naming=message.text||'';
 const r=pushTracked.apply(this,arguments);naming='';
 if(message.role==='ai')answered=convOf().at(-1);
 return r;
};
const sendRouted=agentSend;
agentSend=function(){
 const text=(document.getElementById('ask')?.value||S.ask||'').trim();if(!text)return;
 finishNow();answered=null;
 const bare=!runState.refs[sid()]?.length&&!S.askFiles?.length&&!S.useTools?.some(n=>n.startsWith?.('skill:'));
 let result;
 const onFiles=/检查|质量|汇总|生成报告|生成图表|画图/.test(text)&&!/比较/.test(text)&&!exampleReplies.some(e=>e[1]===text);
 const mine=runState.refs[sid()]||[];
 if(onFiles&&mine.length&&mine.every(x=>x.local)&&!S.askFiles?.length){checkUploads(text,[...mine]);return;}
 if(bare&&onFiles){
  acceptMessage(text);
  // 说的是文件，就请他添加文件；说的不是文件，按自由提问处理。
  if(needsFile.test(text)){push({role:'ai',text:'检查或汇总前需添加文件。支持 CSV、TSV 和 TXT。',needFile:true});save();render();}
  else window.plainReply(text);
 }
 else result=sendRouted.apply(this,arguments);
 const list=convOf(),m=answered;
 if(m&&list.at(-1)===m&&!m._live){
  const mine=list.at(-2);if(mine?.role==='me'){mine.asked||=text;mine.again=true;}
  S.useTools=[];playReply(m);
 if(!m._live)render();
 }
 return result;
};
// 重新生成只对最后一条回答开放：撤回这一问一答，用原来的问题和文件再发一次，输入框里没发出的草稿不动。
// 删掉的文件不再放回输入框。
const keptRefs=refs=>{const kept=(refs||[]).filter(r=>!refGone(r.id));if(kept.length<(refs||[]).length)toast('部分原文件已删除，未重新引用');return kept;};
function sendAside(refs,files,run){
 const key=sid(),held=runState.refs[key]||[],waiting=S.askFiles||[];
 runState.refs[key]=refs;S.askFiles=files;
 run();
 runState.refs[key]=held;S.askFiles=waiting;save();
 return held.length||waiting.length;
}
function askAgain(index){
 const list=convOf(),mine=list[index-1];if(mine?.role!=='me'||index!==list.length-1)return;
 const draft=document.getElementById('ask')?.value||'';
 dropRuns(list[index]);list.splice(index-1);
 S.ask=mine.asked||mine.text;const box=document.getElementById('ask');if(box)box.value=S.ask;
 if(mine.tool)S.useTools=[mine.tool];
 const held=sendAside(keptRefs(mine.refs),[...(mine.files||[])],()=>agentSend());
 setDraft(draft);
 if(draft||held)render();
}
document.addEventListener('click',event=>{
 const go=event.target.closest('[data-try]');
 if(go){
  finishNow();S.ask=promptFor(go.dataset.try)[1];
  const box=document.getElementById('ask'),draft=box?.value||'';if(box)box.value=S.ask;
  const held=sendAside([],[],()=>agentSend());
  if(draft)setDraft(draft);
  if(draft||held)render();
  return;
 }
 const need=event.target.closest('[data-need]');
 if(need){
  if(need.disabled)return;
  if(need.dataset.need==='sample'){need.disabled=true;const kind=convOf().at(-1)?.chart;kind?runChartSample(kind):checkSamples();return;}
  event.stopPropagation();document.querySelector('.chat-ask [data-act=askfile]')?.click();return;
 }
 const again=event.target.closest('[data-again]');if(again){askAgain(+again.dataset.again);return;}
 const edit=event.target.closest('[data-user-edit]');
 if(edit){
  const m=convOf()[+edit.dataset.userEdit],box=document.getElementById('ask');if(!m||!box)return;
  const text=m.asked||m.text;
  const waiting=(runState.refs[sid()]||[]).some(r=>!m.refs?.some(x=>x.id===r.id))||S.askFiles?.length;
  if((box.value.trim()&&box.value!==text)||waiting){toast('输入框中有未发送的内容，请先发送或清空');box.focus();return;}
  if(m.refs?.length){runState.refs[sid()]=keptRefs(m.refs);save();}
  setDraft(text);render();
  const now=document.getElementById('ask');now.value=text;now.dispatchEvent(new Event('input',{bubbles:true}));now.focus();now.setSelectionRange(text.length,text.length);
  return;
 }
 const more=event.target.closest('[data-user-more]');
 if(more){
  const m=convOf()[+more.dataset.userMore];if(!m)return;
  m.open=!m.open;more.previousElementSibling.classList.toggle('is-cut',!m.open);
  more.textContent=m.open?'收起':'展开全文';more.setAttribute('aria-expanded',!!m.open);
  if(!m.open)more.closest('.turn-me').scrollIntoView({block:'nearest'});
 }
});

/* ---- 消息下面的操作 ---- */
const icons={
 go:'<path d="m9 6 6 6-6 6"/>',
 again:'<path d="M20 11a8 8 0 1 0-2.3 6M20 5v6h-6"/>',
 edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13 7 4 4"/>',
 file:'<path d="M7.7 3.5L13.3 3.5L19 9.2L19 17.5A3 3 0 0 1 16 20.5L7.7 20.5A3 3 0 0 1 4.7 17.5L4.7 6.5A3 3 0 0 1 7.7 3.5zM13.3 3.5L13.3 6.7A2.5 2.5 0 0 0 15.8 9.2L19 9.2L15.8 9.2A2.5 2.5 0 0 1 13.3 6.7L13.3 3.5"/>'
};
const glyph=name=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[name]+'</svg>';
const plainToolbar=replyToolbar;
replyToolbar=function(m,index){
 const last=index===convOf().length-1;
 // 还在等用户填内容或做选择，没有回答可以评价。
 if(m.cards?.some(c=>['batchPlan','choosePurpose','teachingConfirm','missingProtein','chartColumns'].includes(c.t)&&!c.done))return '';
 if(m.chartOff)return last?'<div class="card-actions"><button type="button" class="rw-btn primary" data-rw="toolDetail" data-id="'+m.chartOff+'">查看插件</button></div>':'';
 if(m.needFile)return last?'<div class="card-actions"><button type="button" class="rw-btn primary" data-need="add">添加文件</button><button type="button" class="rw-btn" data-need="sample">使用示例文件</button></div>':'';
 if(m.tryIds)return last?'<div class="try-list" role="group" aria-label="可以运行的示例">'+m.tryIds.map(id=>'<button type="button" data-try="'+id+'"><span>'+esc(promptFor(id)[0])+'</span>'+glyph('go')+'</button>').join('')+'</div>':'';
 const redo=last&&convOf()[index-1]?.again;
 if(m.stopped)return '<div class="reply-stopped"><span>已停止</span>'+(redo?'<button type="button" data-again="'+index+'">'+glyph('again')+'重新生成</button>':'')+'</div>';
 const html=plainToolbar(m,index);
 return redo?html.replace(/(<button[^>]*data-reply-action="up")/,'<button type="button" data-again="'+index+'" aria-label="重新生成" title="重新生成">'+glyph('again')+'</button>$1'):html;
};
const plainCopy=userCopyButton;
userCopyButton=(index,session)=>'<div class="user-actions">'+plainCopy(index,session)+
 '<button type="button" class="user-copy" data-user-edit="'+index+'" aria-label="重新编辑" title="重新编辑">'+glyph('edit')+'</button></div>';
// 很长的输入先收起，不把回答推到几屏以外。
const plainBody=userMessageBody;
// 随消息发出的文件：[名称, 说明, 点击后的动作]，放在气泡上方。
const sentList=m=>{
 if(m.fastaFiles)return fastaFiles.map(([name,mb])=>[name,mb+' MB']);
 if(seqUploads[m.seqFile])return [[m.seqFile,seqUploads[m.seqFile]().length+' bp']];
 if(window.viromeData?.cases[m.virome])return dvInputs(m.virome).map(([name,label,bytes])=>[name,label+' · '+dvSize(bytes)]);
 if(m.virtualInput)return [[virtualRef.name,'资料库 · v1','tcellOpen']];
 return (quoted(m)?m.sources:m.files||[]).map(name=>[name,'']);
};
const quoted=m=>m.sources?.length&&/\n引用：/.test(m.text||'');
userMessageFiles=m=>{
 const files=sentList(m);
 return files.length?'<div class="sent-files" role="group" aria-label="附件">'+files.map(([name,note,act])=>{
  const inner=artifactIcon(name)+'<span class="sent-text"><b>'+esc(name)+'</b>'+(note?'<small>'+esc(note)+'</small>':'')+'</span>';
  return act?'<button type="button" class="sent-file" data-rw="'+act+'" data-id="" title="'+esc(name)+'">'+inner+'</button>':'<span class="sent-file" title="'+esc(name)+'">'+inner+'</span>';
 }).join('')+'</div>':'';
};
userMessageBody=m=>{
 const html=plainBody(quoted(m)?{...m,text:m.text.split('\n引用：')[0]}:m),long=(m.text||'').length>600||(m.text||'').split('\n').length>14;
 return long?'<div class="long-text'+(m.open?'':' is-cut')+'">'+html+'</div><button type="button" class="long-more" data-user-more="'+convOf().indexOf(m)+'" aria-expanded="'+!!m.open+'">'+(m.open?'收起':'展开全文')+'</button>':html;
};

/* ---- 回到最新、记住每段对话看到哪里 ---- */
const places=new Map();
const chatBox=()=>S.route==='chat'?view.querySelector('.page.chat>.page-scroll'):null;
const nearEnd=el=>el.scrollHeight-el.clientHeight-el.scrollTop<200;
const drawJump=()=>{const el=chatBox(),b=view.querySelector('.to-end');if(el&&b)b.hidden=nearEnd(el);};
const chatView=V.chat;
V.chat=()=>chatView().replace('<div class="chat-ask">','<div class="chat-ask"><button type="button" class="to-end" hidden aria-label="回到最新消息" title="回到最新消息"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14m-6-6 6 6 6-6"/></svg></button>');
view.addEventListener('scroll',event=>{
 const el=chatBox();if(!el||event.target!==el)return;
 places.set(S.sid,nearEnd(el)?-1:el.scrollTop);drawJump();
},true);
view.addEventListener('click',event=>{
 if(!event.target.closest('.to-end'))return;
 const el=chatBox();window.followLatest();
 el.scrollTo({top:el.scrollHeight,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
});
// 换到另一段对话：回到上次看的位置；第一次打开时，多轮对话从最后一个问题看起。
window.openPlace=()=>{
 const el=chatBox();if(!el)return;
 const at=places.get(S.sid);
 if(at===-1){el.scrollTop=el.scrollHeight;return;}
 if(at!=null){el.scrollTop=at;return;}
 const asks=view.querySelectorAll('.turn-me');
 if(asks.length>1)el.scrollTop=Math.max(0,asks[asks.length-1].getBoundingClientRect().top-el.getBoundingClientRect().top-24);
};
// Esc 先清空搜索，再收起右侧面板；焦点回到对话里打开它的那一行。菜单、弹窗、选词面板开着时，Esc 先归它们。
document.addEventListener('keydown',event=>{
 if(!threadDock.open||S.route!=='chat'||event.isComposing)return;
 if((event.metaKey||event.ctrlKey)&&!event.altKey&&!event.shiftKey&&event.key.toLowerCase()==='f'&&!document.querySelector('dialog[open]')){event.preventDefault();if(!dockShown().list){threadDock.list=threadDock.list||threadDock.tab;threadDock.front='list';paintThreadDock();}const box=document.querySelector('.dock-find input');box.focus();box.select();return;}
 if(event.key!=='Escape'||event.defaultPrevented)return;
 if(AT.open||document.querySelector('dialog[open],#menu:not([hidden]),:popover-open'))return;
 if(event.target.closest?.('.dock-find')&&threadDock.query)return searchDock('');
 if(threadDock.full)return fullDock(false); // 放大时先回到分栏
 // 先关预览，再关清单。
 if(dockShown().view)return shutView();
 closeKind(threadDock.list);paintThreadDock();dockButton('.dock-fold')?.focus({preventScroll:true});
});
let watched=null;const sized=new ResizeObserver(drawJump);
window.afterChatRender=()=>{for(const m of inFlight)if(onScreen(m))paintReply(m);drawJump();const el=chatBox();if(el&&el!==watched){watched=el;sized.disconnect();sized.observe(el);sized.observe(el.firstElementChild);}};
