// 科研图表插件的对话流程：读文件 → 对应列 → 计算 → 出图。图和三份产出文件都从同一张卡片算出来。
const chartTool=kind=>chartTools.find(t=>t.key===kind);
window.chartSpec=kind=>chartKinds[kind];
const chartFileMost=5*1024*1024;

/* ---- 读表格 ---- */
function readTable(name,text){
 text=text.replace(/^\uFEFF/,'');
 if(/^\s*>/.test(text)){
  const rows=text.split(/^>/m).filter(p=>p.trim()).map(p=>{const [id,...seq]=p.trim().split(/\r?\n/);return [id.trim(),seq.join('').replace(/\s/g,'')];});
  return tableOf(['名称','sequence'],rows,true);
 }
 const line=text.slice(0,text.indexOf('\n')+1||undefined),rows=parseSeparated(text,line.includes('\t')?'\t':line.includes(';')&&!line.includes(',')?';':',');
 if(!rows.length)return null;
 let head=rows[0].map(h=>h.trim()),body=rows.slice(1);
 // R 导出的表第一列常常没有列名。
 if(body[0]?.length===head.length+1)head=['',...head];
 if(head.length>1&&head.every(h=>Number.isFinite(numeric(h)))){body=rows;head=head.map((_,i)=>'第 '+(i+1)+' 列');}
 return tableOf(head,body);
}
function tableOf(head,body,fasta=false){
 const seen=new Map(),names=head.map((h,i)=>{const n=h||'第 '+(i+1)+' 列',k=(seen.get(n)||0)+1;seen.set(n,k);return k>1?n+'（'+k+'）':n;});
 body=body.filter(r=>r.some(v=>!blank(v)));
 const probe=body.slice(0,2000),cols=names.map((name,i)=>{
  const all=probe.map(r=>String(r[i]??'').trim()).filter(v=>!blank(v)),nums=all.filter(v=>Number.isFinite(numeric(v))).length;
  return {i,name,raw:head[i],num:all.length>0&&nums/all.length>=.8,ratio:all.length>0&&all.every(v=>/^\d+\s*\/\s*\d+$/.test(v)||Number.isFinite(numeric(v))),seq:all.length>1&&all.every(v=>/^[A-Za-z*.-]{3,}$/.test(v)),kinds:new Set(all).size,eg:[...new Set(all)].slice(0,3).join('、')};
 });
 return {cols,rows:body,fasta};
}
const fits=(field,c)=>({num:c.num,text:!c.num&&c.kinds>0,ratio:c.ratio,seq:c.seq})[field.type]??c.kinds>0;
// 先按列名找，再看内容：只剩一列能对上时直接用，不止一列就留给用户选。
function matchColumns(kind,table){
 const at={},used=new Set(),fields=chartKinds[kind].fields,take=(f,c)=>{at[f.k]=c.i;used.add(c.i);};
 for(const rule of ['match','second'])for(const f of fields){
  if(at[f.k]!==undefined||!f[rule])continue;
  const c=table.cols.find(c=>!used.has(c.i)&&fits(f,c)&&f[rule].test(c.raw));if(c)take(f,c);
 }
 for(const f of fields){
  if(at[f.k]!==undefined||!f.loose)continue;
  const list=table.cols.filter(c=>!used.has(c.i)&&fits(f,c));
  // 箱线图：分组列要像分组，不能是每行都不同的名字。
  if(kind==='chart-box'&&f.k==='group'){const own=list.filter(c=>c.kinds<=16&&c.kinds<table.rows.length);if(own.length===1)take(f,own[0]);continue;}
  if(list.length===1||f.type==='text'&&list[0]?.i===0)take(f,list[0]);
 }
 return at;
}
const wideColumns=(table,at)=>table.cols.filter(c=>c.num&&!Object.values(at).includes(c.i));
// 箱线图没有分组列时，每个数值列就是一组，不用再选「数值」。
const boxWide=(kind,table,at)=>kind==='chart-box'&&at.group===undefined&&table.cols.filter(c=>c.num).length>1;
const lacking=(kind,table,at)=>chartKinds[kind].fields.filter(f=>f.need&&!(f.k==='value'&&boxWide(kind,table,at))&&(f.type==='many'?wideColumns(table,at).length<2:at[f.k]===undefined));
function buildChart(kind,table,at){
 const spec=chartKinds[kind],cols=Object.fromEntries(Object.entries(at).map(([k,i])=>[k,table.cols[i].name])),wide=table.cols.filter(c=>c.num);
 return {cols,...spec.build((r,k)=>r[at[k]]??'',table.rows,cols,{at,values:wideColumns(table,at),wide})};
}

/* ---- 卡片和文件 ---- */
const chartBase=card=>card.base+'.png';
function newChart(kind,ref,table,at){
 const built=buildChart(kind,table,at);if(built.error)return built;
 const stem=ref.name.replace(/\.[^.]+$/,'').replace(/[\\/:*?"<>|\s]+/g,'_').replace(new RegExp('_?'+chartTool(kind).zh+'$'),'')+'_'+chartTool(kind).zh,used=new Set(convOf().flatMap(m=>m.cards||[]).filter(c=>c.t==='chart').map(c=>c.base));
 let base=stem;for(let i=2;used.has(base);i++)base=stem+'_'+i;
 return {card:{t:'chart',id:uid('card'),kind,base,file:ref.name,ref:ref.id,sample:/^sample:/.test(ref.source||''),cols:built.cols,data:built.data,skipped:built.skipped,notes:built.notes,opts:{...plotDefaults(kind),...built.opts}}};
}
const chartTitle=card=>chartTool(card.kind).zh+'：'+card.file;
function chartSay(card){
 const spec=chartKinds[card.kind];
 return spec.say(card.data,plotOptions(card.kind,card.opts))+(card.skipped?'有 '+card.skipped+' 行缺少数值或格式不对，没有画出。':'');
}
const chartJob=card=>{const spec=chartKinds[card.kind],opts=plotOptions(card.kind,card.opts);return {args:spec.opts.map(o=>o.label+'  '+o.list.find(v=>v[0]===opts[o.k])[1]).join('\n'),out:[...spec.facts(card.data,opts).map(p=>p.join('  ')),...(card.skipped?['跳过的行  '+card.skipped]:[])].join('\n')};};
function chartSteps(card,table){
 const spec=chartKinds[card.kind],name=chartTool(card.kind).zh;
 return [
  {n:'读取文件',k:'ctx',det:{args:'文件  '+card.file,out:'行数  '+table.rows.length+'\n列数  '+table.cols.length+'\n列名  '+table.cols.slice(0,12).map(c=>c.name).join('、')+(table.cols.length>12?' 等':'')}},
  {n:'对应列',k:'check',det:{out:spec.fields.map(f=>f.label+'  '+(f.type==='many'?wideColumns(table,Object.fromEntries(Object.entries(card.cols).map(([k,n])=>[k,table.cols.find(c=>c.name===n).i]))).length+' 列':card.cols[f.k]||(f.k==='value'&&!card.cols.group?'每个数值列一组':'没有使用'))).join('\n')}},
  {n:spec.job,k:'calc',det:chartJob(card)},
  {n:'绘制'+name,k:'out',det:{args:'插件  '+name,out:[card.base+'.png',card.base+'.svg',card.base+'_绘图数据.csv'].join('\n')}}
 ];
}
// PNG 按 3 倍像素输出，放进文档和幻灯片仍然清楚。
async function chartPng(card){
 const svg=plotSvg(card),image=new Image();image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);await image.decode();
 const canvas=document.createElement('canvas');canvas.width=image.naturalWidth*3;canvas.height=image.naturalHeight*3;
 canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
 return new Promise((ok,no)=>canvas.toBlob(b=>b?ok(b):no(Error('png')),'image/png'));
}
const chartRows=card=>chartKinds[card.kind].table(card.data,plotOptions(card.kind,card.opts));
const chartCards=()=>convOf().flatMap(m=>m.cards||[]).filter(c=>c.t==='chart');
window.artifactSources.push(messages=>messages.flatMap((m,index)=>(m.cards||[]).filter(c=>c.t==='chart'&&chartKinds[c.kind]).flatMap(c=>{
 const text=()=>chartTitle(c)+'\n'+chartKinds[c.kind].facts(c.data,plotOptions(c.kind,c.opts)).map(p=>p.join(' ')).join('\n'),view=box=>chartView(c,box),of=(tail,d)=>({id:c.id+':'+tail,index,name:c.base+tail,d});
 return [of('.png',{png:()=>chartPng(c),make:()=>chartPng(c),view,text}),
  of('.svg',{make:()=>'<?xml version="1.0" encoding="UTF-8"?>\n'+plotSvg(c),mime:'image/svg+xml',view,text}),
  of('_绘图数据.csv',{chart:true,make:()=>csvText(chartRows(c)),mime:'text/csv;charset=utf-8'})];
})));
// 对话里直接看到图；点一下在右侧打开，那里能调选项、复制和下载。
const shots=new Map();
function chartShot(card){
 const key=card.id+JSON.stringify(plotOptions(card.kind,card.opts));
 if(!shots.has(key)){const svg=plotSvg(card),[,w,h]=svg.match(/width="(\d+)" height="(\d+)"/);shots.set(key,{url:URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'})),w,h});}
 return shots.get(key);
}
const shotHtml=card=>{const s=chartShot(card);return '<img src="'+s.url+'" width="'+s.w+'" height="'+s.h+'" alt="'+esc(chartTitle(card))+'">';};
CARD.chart=c=>chartKinds[c.kind]?'<button type="button" class="chart-shot" data-chart-show="'+c.id+'" title="在右侧打开">'+shotHtml(c)+'</button>':'';BARE.chart=true;
// 预览：图上面一排是这种图能调的选项，改了马上重画，三份文件跟着变。
function chartView(card,box){
 const spec=chartKinds[card.kind],opts=plotOptions(card.kind,card.opts);
 box.className='chart-view';
 box.innerHTML='<div class="chart-set">'+spec.opts.map(o=>'<label><span>'+o.label+'</span><select data-chart-opt="'+o.k+'">'+o.list.map(([v,t])=>'<option value="'+v+'"'+(v===opts[o.k]?' selected':'')+'>'+t+'</option>').join('')+'</select></label>').join('')+
  '<button type="button" class="chart-cols" data-chart-cols="'+card.id+'">重新选择列</button></div><div class="chart-plot">'+plotSvg(card,{title:chartTitle(card)})+'</div>';
 box.onchange=event=>{
  const key=event.target.dataset.chartOpt;if(!key)return;
  const before=chartSay(card),m=convOf().find(m=>m.cards?.includes(card));
  card.opts={...plotOptions(card.kind,card.opts),[key]:event.target.value};
  // 回答和执行过程里的数字跟着图一起变
  if(m){m.text=m.text.replace(before,()=>chartSay(card));const at=m.cards.filter(c=>c.t==='chart').indexOf(card)*4+2,step=(m.cot?.steps||m.steps)?.[at];if(step?.n===spec.job)step.det=chartJob(card);}
  box.querySelector('.chart-plot').innerHTML=plotSvg(card,{title:chartTitle(card)});keepSoon();render();
 };
}
const thumbs=new Map();
window.chartThumb=kind=>{
 if(!thumbs.has(kind)){const spec=chartKinds[kind],table=readTable('',spec.sample()),card={kind,data:buildChart(kind,table,matchColumns(kind,table)).data,opts:{}};thumbs.set(kind,plotSvg(card,{notes:false}).replace(/ data-tip="[^"]*"/g,'').replace(/ width="\d+" height="\d+" font/,' font'));}
 return thumbs.get(kind);
};
// 指针停在数据点上时显示数值。
const plotTip=document.createElement('div');plotTip.className='plot-tip';plotTip.hidden=true;document.body.append(plotTip);
document.addEventListener('pointermove',event=>{
 const mark=event.target.closest?.('.chart-plot [data-tip]');
 if(!mark){plotTip.hidden=true;return;}
 if(plotTip._mark!==mark||plotTip.hidden){plotTip._mark=mark;plotTip.hidden=false;const [first,...rest]=mark.dataset.tip.split('\n');plotTip.innerHTML='<b>'+esc(first)+'</b>'+rest.map(t=>'<span>'+esc(t)+'</span>').join('');}
 const w=plotTip.offsetWidth,h=plotTip.offsetHeight;
 plotTip.style.left=Math.max(8,Math.min(innerWidth-w-8,event.clientX+14))+'px';plotTip.style.top=(event.clientY+18+h>innerHeight-8?event.clientY-h-12:event.clientY+18)+'px';
});
document.addEventListener('pointerdown',()=>{plotTip.hidden=true;});
document.addEventListener('scroll',()=>{plotTip.hidden=true;},true);

/* ---- 对话 ---- */
async function readChartFile(ref){
 if(!ref.local)return {reason:'不是你添加的文件，不能直接用来画图'};
 if(!/\.(csv|tsv|txt|fasta|fa|fna|faa)$/i.test(ref.name))return {reason:'支持 CSV、TSV、TXT 和 FASTA，不支持这种格式'};
 try{
  const blob=await window.desktopUploads.get(ref.id);if(!blob)throw 0;
  if(blob.size>chartFileMost)return {reason:'超过 5 MB'};
  const table=readTable(ref.name,await blob.text());
  if(!table?.rows.length)return {reason:'文件里没有数据'};
  return {table};
 }catch{return {reason:'文件读取失败，请重新添加'};}
}
// 只说「画图」时，按列挑第一种能画的；要求多的图先试。
const chartOrder=['chart-volcano','chart-enrich','chart-embed','chart-survival','chart-logo','chart-line','chart-box','chart-heatmap'];
const guessChart=table=>chartOrder.find(kind=>{if(!pluginEnabled(kind))return false;const at=matchColumns(kind,table);return !lacking(kind,table,at).length&&(kind!=='chart-box'||at.group!==undefined)&&(kind!=='chart-heatmap'||table.cols[at.name].kinds>=Math.min(table.rows.length,2000)*.9)&&!buildChart(kind,table,at).error;});
const columnAsk=(kind,ref,table,at,why)=>({t:'chartColumns',id:uid('card'),kind,ref:ref.id,file:ref.name,source:ref.source||'',cols:table.cols.map(c=>({i:c.i,name:c.name,eg:c.eg,num:c.num,ratio:c.ratio,seq:c.seq,kinds:c.kinds})),at,why});
async function drawFiles(text,kind,refs){
 const thread=sid();
 acceptMessage(text);const mine=convOf().at(-1);Object.assign(mine,{again:true,...(kind?{tool:chartTool(kind).name}:{})});S.useTools=[];render();scrollEnd();
 const cards=[],steps=[],good=[],bad=[];let ask=null;
 for(const ref of refs){
  const {table,reason}=await readChartFile(ref);
  if(!table){bad.push(ref.name+'：'+reason);continue;}
  const type=kind||guessChart(table);
  if(sid()!==thread&&!CONV[thread]?.length)return;
  if(!type){if(ask)bad.push(ref.name+'：没有能直接对应的图表，请单独发送');else ask={ref,table,kind:'',at:{},why:'这份表格没有能直接对应的图表。'};continue;}
  const at=matchColumns(type,table),miss=lacking(type,table,at),made=miss.length?null:newChart(type,ref,table,at);
  if(made?.card){
   // 同一次里两份同名文件也不重名
   while(cards.some(c=>c.base===made.card.base))made.card.base+='_2';
   cards.push(made.card);steps.push(...chartSteps(made.card,table));good.push([made.card,chartSay(made.card)]);continue;
  }
  const why=miss.length?'没有找到可以当作'+miss.map(f=>'「'+f.label+'」').join('')+'的列。':made.error+'。';
  if(made?.stop)bad.push(ref.name+'：'+made.error);
  else if(ask)bad.push(ref.name+'：'+why.replace(/。$/,'')+'，请单独发送');else ask={ref,table,kind:type,at,why};
 }
 if(!CONV[thread]?.length)return;
 const parts=good.map(([c,say])=>(refs.length>1?c.file+'\n':'')+say);
 if(bad.length)parts.push((good.length||ask?'有 '+bad.length+' 个文件没有画出：\n':'没有画出图：\n')+bad.join('。\n')+'。');
 if(ask)parts.push((refs.length>1?ask.ref.name+'：':'')+ask.why+'请选择后继续。');
 const reply={role:'ai',text:parts.join('\n\n'),cards:[...cards,...(ask?[columnAsk(ask.kind,ask.ref,ask.table,ask.at,ask.why)]:[])],...(steps.length?{steps}:{})};
 deliverReply(thread,reply);
}
function deliverReply(thread,reply){
 if(sid()!==thread){CONV[thread].push(reply);setHistoryUpdate(thread,true);save();keepNow();researchHistoryList();return;}
 push(reply);save();keepNow();playReply(convOf().at(-1));if(!convOf().at(-1)._live)render();
}
async function runChartSample(kind){
 const spec=chartKinds[kind],body=spec.sample(),name='示例_'+chartTool(kind).zh+(body.startsWith('>')?'.fasta':'.csv'),id=uid('upload');
 await window.desktopUploads.put(id,new Blob([body]));
 const ref={id,name,local:true,source:'sample:'+name,version:'示例 · '+body.length+' B',at:Date.now(),session:sid()};
 runState.refs[sid()]=[ref];
 return drawFiles('用示例数据画一张'+chartTool(kind).zh,kind,[ref]);
}
window.runChartSample=runChartSample;
actions.sampleChart=kind=>{if(!pluginEnabled(kind)||!chartKinds[kind])return;newChat();go('chat');runChartSample(kind);};
// 从插件页选用：挂到当前对话，输入框是空的就写好一句，用户只要再加文件。
actions.useChart=kind=>{if(!pluginEnabled(kind))return;if(!S.ask?.trim())setDraft('画一张'+chartTool(kind).zh);chooseSceneTool(kind);};
const sendOther=agentSend;
agentSend=function(){
 const text=(document.getElementById('ask')?.value||S.ask||'').trim();if(!text)return;
 const picked=chartTools.find(t=>S.useTools?.includes(t.name)),refs=runState.refs[sid()]||[],local=refs.filter(r=>r.local);
 const example=allPrompts().some(p=>p[1]===text),draws=/画|绘|作图|出图|生成|做成|做一张|可视化|plot|draw/i.test(text),checks=/质量|检查|汇总|周报|报告/.test(text);
 const named=!picked&&!example&&(draws||local.length&&!checks)?chartTools.find(t=>t.match.test(text)):null;
 const plainDraw=!picked&&!named&&!example&&!checks&&local.length&&!S.useTools?.length&&/画图|作图|出图|绘图|图表|可视化|画成|画一张|画个|plot/i.test(text);
 if(!picked&&!named&&!plainDraw||S.askFiles?.length)return sendOther.apply(this,arguments);
 finishNow();
 const tool=picked||named,kind=tool?.key||'';
 if(tool&&!pluginEnabled(kind)){acceptMessage(text);push({role:'ai',text:'「'+tool.zh+'」插件已停用，启用后才能画图。',chartOff:kind});save();render();return;}
 if(!refs.length){
  acceptMessage(text);push({role:'ai',text:'画'+tool.zh+'需要一份表格，包含：'+tool.needs+'。支持 '+chartKinds[kind].accept+'。',needFile:true,chart:kind});
  S.useTools=[tool.name];save();render();return;
 }
 drawFiles(text,kind,[...refs]);
};

/* ---- 选择列 ---- */
const askCard=id=>convOf().flatMap(m=>m.cards||[]).find(c=>c.t==='chartColumns'&&c.id===id);
const askTable=c=>({cols:c.cols});
const dated=eg=>/^\d{4}[-\/.年]\d{1,2}/.test(eg||'');
function columnForm(c){
 const spec=chartKinds[c.kind],kinds=chartTools.filter(t=>pluginEnabled(t.key)||t.key===c.kind),used=c.at||{};
 const ready=spec&&!lacking(c.kind,askTable(c),used).length,wide=spec&&boxWide(c.kind,askTable(c),used);
 return '<h3>选择绘图用的列</h3><p class="rw-hint">'+esc(c.file)+'</p><div class="chart-pick"><label><span>图表类型</span><select data-chart-kind>'+(spec?'':'<option value="" selected>请选择</option>')+kinds.map(t=>'<option value="'+t.key+'"'+(t.key===c.kind?' selected':'')+'>'+t.zh+'</option>').join('')+'</select></label>'+
  (spec?spec.fields.map(f=>{
   if(f.type==='many'){const n=wideColumns(askTable(c),used).length;return '<div><span>'+f.label+'</span><p>'+(n?'其余 '+n+' 个数值列':'没有其余的数值列')+'</p></div>';}
   if(wide&&f.k==='value')return '<div><span>'+f.label+'</span><p>'+c.cols.filter(v=>v.num).length+' 个数值列，每列一组</p></div>';
   const list=c.cols.filter(v=>fits(f,v)),none=f.need?'请选择':c.kind==='chart-box'?'没有，每个数值列一组':'不使用';
   return '<label><span>'+f.label+(f.need?'':'（可选）')+'</span><select data-chart-field="'+f.k+'"><option value="">'+none+'</option>'+list.map(v=>'<option value="'+v.i+'"'+(used[f.k]===v.i?' selected':'')+'>'+esc(v.name)+(v.eg?'（'+esc(v.eg.length>24?v.eg.slice(0,24)+'…':v.eg)+'）':'')+'</option>').join('')+'</select>'+(f.type==='num'&&used[f.k]===undefined&&c.cols.some(v=>dated(v.eg)&&f.k==='x')?'<small>日期不能直接当横坐标，请先换算成第几天</small>':list.length?'':'<small>表里没有合适的列：'+esc(f.note)+'</small>')+'</label>';
  }).join(''):'')+'</div>'+(c.why?'<p class="chart-why" role="alert">'+esc(c.why)+'</p>':'')+'<div class="card-actions"><button type="button" class="rw-btn primary" data-chart-draw="'+c.id+'"'+(ready?'':' disabled')+'>开始绘制</button></div>';
}
CARD.chartColumns=c=>c.done?hint('已按选择的列绘制'+chartTool(c.kind).zh):'<section class="rw-run-card chart-ask" data-ask="'+c.id+'">'+columnForm(c)+'</section>';
waitingCards.chartColumns=c=>c.done?null:{name:'选择绘图用的列',why:c.file};
document.addEventListener('change',event=>{
 const form=event.target.closest?.('.chart-ask'),c=form&&askCard(form.dataset.ask);if(!c)return;
 const key=event.target.dataset.chartField;delete c.why; // 换了列，上一次的原因不再适用
 if(event.target.matches('[data-chart-kind]')){c.kind=event.target.value;c.at=c.kind?matchColumns(c.kind,{cols:c.cols.map(v=>({...v,raw:/^第 \d+ 列$/.test(v.name)?'':v.name})),rows:{length:Infinity}}):{};}
 else if(key){
  if(event.target.value==='')delete c.at[key];
  else{const i=+event.target.value;for(const k in c.at)if(c.at[k]===i)delete c.at[k];c.at[key]=i;}
 }
 const focus=key?'[data-chart-field="'+key+'"]':'[data-chart-kind]';
 const was=form.offsetHeight+(parseFloat(form.style.marginBottom)||0);
 form.innerHTML=columnForm(c);form.style.marginBottom=Math.max(0,was-form.offsetHeight)+'px'; // 表单变矮时补上差的高度，正在操作的下拉框不会移动
 form.querySelector(focus)?.focus({preventScroll:true});keepSoon();
});
document.addEventListener('click',async event=>{
 const show=event.target.closest('[data-chart-show]');
 if(show){const file=threadDock.cards.find(c=>c.file?.id===show.dataset.chartShow+':.png');if(file)holdPlace('[data-chart-show="'+show.dataset.chartShow+'"]',()=>openThreadWorkspace(file.key));return;}
 const start=event.target.closest('[data-chart-draw]'),again=event.target.closest('[data-chart-cols]');
 if(start){
  const c=askCard(start.dataset.chartDraw),thread=sid();if(!c||c.done||c.busy)return;
  // 画不出来的原因留在表单里，改了列才消失。
  const stay=why=>{c.why=why;const form=document.querySelector('.chart-ask[data-ask="'+c.id+'"]');if(form){form.innerHTML=columnForm(c);form.querySelector('[data-chart-draw]').focus({preventScroll:true});}keepSoon();};
  if(!pluginEnabled(c.kind)){stay('「'+chartTool(c.kind).zh+'」插件已停用，请先启用');return;}
  c.busy=true;start.disabled=true;
  const ref={id:c.ref,name:c.file,source:c.source,local:true},{table,reason}=await readChartFile(ref);delete c.busy;start.disabled=false;
  if(!table){stay(reason==='文件读取失败，请重新添加'?'原文件已经删除，请重新添加后再画':reason);return;}
  const made=newChart(c.kind,ref,table,c.at);
  if(made.error){stay(made.error);return;}
  delete c.why;c.done=true;
  deliverReply(thread,{role:'ai',text:chartSay(made.card),cards:[made.card],steps:chartSteps(made.card,table)});
 }
 if(again){
  const card=chartCards().find(c=>c.id===again.dataset.chartCols),last=convOf().at(-1);if(!card)return;
  if(last?.cards?.some(c=>c.t==='chartColumns'&&!c.done)||last?._live){toast(last._live?'请等这条回答结束':'对话里已经有一张没有完成的选择');return;}
  again.disabled=true;const ref={id:card.ref,name:card.file,source:card.sample?'sample:'+card.file:'',local:true},{table}=await readChartFile(ref);again.disabled=false;
  if(!table){toast('原文件已经删除，不能重新选择列');return;}
  const at=Object.fromEntries(Object.entries(card.cols).map(([k,n])=>[k,table.cols.find(c=>c.name===n)?.i]).filter(p=>p[1]!==undefined));
  push({role:'ai',text:'请重新选择列。原来的图会保留。',cards:[columnAsk(card.kind,ref,table,at,'')]});save();keepNow();render();scrollEnd();
 }
});
// 产出文件里的表格可以直接带回输入框画图。
window.chartFromFile=card=>{
 if(!/^(csv|tsv)$/.test(artifactExt(card.name))||card.file?.d?.chart||!chartTools.some(t=>pluginEnabled(t.key)))return null;
 const button=document.createElement('button');button.type='button';button.className='dock-plot';button.innerHTML=toolIcon('chart-volcano')+'<span>绘制图表</span>';button.title='把这份表格带到输入框';
 button.onclick=async()=>{
  const thread=sid(),refs=runState.refs[thread]||=[];
  if(!refs.some(r=>r.source==='output:'+card.name)){
   if(refs.length>=REF_LIMIT){toast('最多引用 '+REF_LIMIT+' 个文件');return;}
   const blob=await artifactBlob(card),id=uid('upload');await window.desktopUploads.put(id,blob);if(sid()!==thread)return;
   refs.push({id,name:card.name,local:true,source:'output:'+card.name,version:'本次对话的产出文件',at:Date.now(),session:thread});
  }
  if(!document.getElementById('ask')?.value.trim())setDraft('用这份表格画图');
  save();render();document.getElementById('ask')?.focus();
 };
 return button;
};
