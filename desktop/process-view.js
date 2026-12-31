// 执行过程：对话里一步一行，点开在右侧看这一步的脚本、输入和输出。
const cotIcon=(cls,path)=>'<svg class="'+cls+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>';
const cotState=(steps,running)=>running?cotIcon('cot-ok is-run','<path d="M12 3a9 9 0 1 0 9 9"/>'):
 steps.some(x=>x.st==='err')?cotIcon('cot-ok is-err','<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5m0 3.4v.1"/>'):
 cotIcon('cot-ok','<circle cx="12" cy="12" r="9"/><path d="m8 12.3 2.8 2.7L16 9.6"/>');
const asStep=x=>Array.isArray(x)?{n:x[0],d:x[1]}:x;
const isShell=code=>/^\s*(pip|npm|cd|ls|cat|grep|python3?|bash)\s/.test(code);
// 「NexoMiner · 聚类定种」里前半是工具名，只取动作；前半是中文的两段都是动作。
const stepParts=x=>{const [head,...rest]=String(x.n).split(' · ');return rest.length&&/^[\x20-\x7e]+$/.test(head)?[head,rest.join(' ')]:['',[head,...rest].join('，')]};
const stepName=x=>['tool','skill'].includes(x.k)&&!x.det&&!x.d?'调用 '+x.n:stepParts(x)[1];
const stepText=text=>String(text??'').replace(/\n+$/,'').replace(/^插件 {2,}(.+)$/gm,(all,n)=>{const t=resolveSceneTool(n);return t&&!isChart(t.key)?'专家  '+toolDisplayName(t):all;}).replace(/^(状态 {2,})(\S+)$/gm,(all,head,s)=>head+({部分成功:'部分失败',运行中:'进行中'}[s]||s));
// 动作后面带上它处理的文件，最多两个；动作里已经写了就不重复。没有文件的，露出脚本里真正干活的第一行。
// 补齐示例脚本后再读，行上写的和点开看到的是同一份。
const stepDet=x=>window.stepFill?window.stepFill(x):(x.det||{});
function stepObject(x){
 const d=stepDet(x),name=stepName(x),text=[...(x.io||[]).map(p=>p?.[1]),x.d,d.args,d.path,d.code].filter(Boolean).join('\n');
 const files=[...new Set(text.match(/[\w\u4e00-\u9fff-]+(?:\.[\w-]+)*\.(?:csv|tsv|xlsx|fasta|fa|nwb|edf|h5ad|pdb|md|py|jsonl?|pdf|npz)\b/gi)||[])].filter(f=>!name.includes(f));
 if(files.length)return {text:files.slice(0,2).join('、')+(files.length>2?' 等 '+files.length+' 个文件':'')};
 const line=String(d.code||'').split('\n').map(l=>l.trim()).find(l=>l&&!/^(import|from|#)/.test(l)&&l.includes('('));
 return line?{text:line,code:true}:{text:''};
}
const stepIcons={
 read:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zm0 0v5h5M9 13h6m-6 3.5h4"/>',
 search:'<path d="M3.7 10.7A7 7 0 1 1 17.7 10.7A7 7 0 1 1 3.7 10.7zM20.3 20.3L15.7 15.7"/>',
 run:'<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="m7.5 9.5 3 2.5-3 2.5m5.5 0h3.5"/>',
 tool:'<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"/>',
 write:'<path d="M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17zM14.5 7.5l3 3M13 20h7"/>',
 check:'<path d="M10 6.5h10M10 12h10M10 17.5h10M3.5 6.5l1.3 1.3L7.3 5M3.5 12l1.3 1.3 2.5-2.8M3.5 17.5l1.3 1.3 2.5-2.8"/>',
 think:'<path d="M9.5 18h5m-4 3h3M8.8 14.8A6 6 0 1 1 15.2 14.8c-.7.6-1 1.2-1 2H9.8c0-.8-.3-1.4-1-2z"/>'
};
const stepKind=x=>({ctx:'read',search:'search',out:'write',check:'check',think:'think',tool:'tool',skill:'tool'})[x.k]||'run';
const stepIcon=x=>'<svg class="step-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+stepIcons[stepKind(x)]+'</svg>';
const spanOf=ms=>ms>=1?ms<950?Math.max(.1,ms/1000).toFixed(1)+' 秒':ms<60000?(ms/1000).toFixed(1)+' 秒':Math.round(ms/60000)+' 分钟':'';
const stepEnd=x=>x.st==='err'?'失败':x.st==='skip'?'已跳过':spanOf(+x.ms||+x.dur||0);
const stepRow=(x,key)=>stepIcon(x)+'<span class="step-n">'+esc(stepName(x))+'</span>'+(o=>o.text?'<span class="step-o'+(o.code?' is-code':'')+'">'+esc(o.text)+'</span>':'<span class="step-o"></span>')(stepObject(x))+'<span class="step-e">'+stepEnd(x)+'</span>';
// 画对话时登记每段过程显示了哪些步骤；右侧面板读同一份，两边的序号一致。「成稿」只是收尾，不是一个动作，不列出来。
const cotShown=new Map();
CARD.cot=c=>{
 const steps=c.steps.map(asStep).filter(x=>x.n!=='成稿');
 cotShown.set(c.id,{steps,running:!!c.running});
 const failed=steps.filter(x=>x.st==='err').length,took=spanOf(steps.reduce((n,x)=>n+(+x.ms||+x.dur||0),0));
 const sum=[steps.length+' 步',failed?failed+' 步失败':'',took].filter(Boolean).join(' · ');
 return '<div class="cot'+(c.open?' is-open':'')+'"><button class="cot-t" type="button" data-act="cottoggle" data-id="'+c.id+'" aria-expanded="'+!!c.open+'">'+
  cotIcon('cot-car','<path d="m9 6 6 6-6 6"/>')+cotState(steps,c.running)+
  '<span class="cot-h">执行过程</span><span class="cot-sum" data-sum="'+esc(sum)+'">'+sum+'</span></button>'+
  '<div class="cot-fold"><ol class="cot-b">'+steps.map((x,i)=>'<li class="cot-s'+(x.st==='err'?' is-err':x.st==='skip'?' is-skip':'')+'"><button class="cot-r" type="button" data-step="'+c.id+':'+i+'">'+stepRow(x)+cotIcon('step-go','<path d="m9 6 6 6-6 6"/>')+'</button></li>').join('')+'</ol></div></div>';
};
view.addEventListener('click',event=>{
 // 按钮自己绑了点击事件，所以在捕获阶段先接管。原地展开收起，不重画整段对话：焦点和滚动位置都不变。
 const toggle=event.target.closest('.cot-t[data-act=cottoggle]');
 if(toggle){
  event.stopPropagation();
  const card=cardById(toggle.dataset.id);if(!card)return;
  card.open=!card.open;
  toggle.setAttribute('aria-expanded',String(card.open));toggle.closest('.cot').classList.toggle('is-open',card.open);
  return;
 }
 const row=event.target.closest('.cot-r');if(!row)return;
 event.stopPropagation();
 holdPlace('.cot-r[data-step="'+CSS.escape(row.dataset.step)+'"]',()=>openSteps(row.dataset.step));
},true);

/* ---- 右侧：这段对话的全部步骤 ---- */
// 正在回答的那一轮只列到当前这一步，和对话里露出的行一致。
function stepGroups(){
 const groups=[];
 view.querySelectorAll('.turn-ai').forEach((turn,ti)=>{
  const id=turn.querySelector('.cot>.cot-t')?.dataset.id,shown=cotShown.get(id);if(!shown?.steps.length)return;
  const list=convOf(),at=Number(turn.dataset.i),ask=list.slice(0,at).findLast(m=>m.role==='me')?.text||'',live=window.liveCot?.(id);
  const steps=live?shown.steps.slice(0,live.at+1):shown.steps;
  groups.push({id,ti,live,ask:ask.split('\n引用：')[0].replace(/\s+/g,' ').trim()||'本轮回答',steps:steps.map((x,i)=>({x,i,key:id+':'+i,ti,now:!!live&&!live.writing&&i===live.at}))});
 });
 return groups;
}

/* ---- 识别输出的类型 ---- */
const cellSplit=line=>line.split(/\t| {2,}/);
const isNumber=v=>/^[+\-−]?[\d,.]+(e[+-]?\d+)?\s?%?$/i.test(v);
// 把一段文本拆成几块：对齐的多列是表格，两列是键值，「文件名 · 说明」是文件，其余按原文。
function readBlocks(text){
 const raw=text.trim();
 if(/^[\[{]/.test(raw)&&/[\]}]$/.test(raw))try{const value=JSON.parse(raw);if(value&&typeof value==='object')return [{t:'json',text:JSON.stringify(value,null,2)}];}catch{}
 if(/^>/.test(raw)&&/^>.+\n[A-Za-z*\s-]+(\n>.+\n[A-Za-z*\s-]+)*$/.test(raw))return raw.split(/^>/m).filter(Boolean).map(part=>{const [name,...rows]=part.trim().split('\n');return {t:'seq',name,text:rows.join('').replace(/\s/g,'')};});
 if(/^[ACDEFGHIKLMNPQRSTVWYUX*\n]{40,}$/.test(raw))return [{t:'seq',text:raw.replace(/\s/g,'')}];
 const lines=text.split('\n');
 if(lines.length>1){const commas=lines.map(l=>/, /.test(l)?0:l.split(',').length);if(commas[0]>1&&commas.every(n=>n===commas[0]))return [{t:'table',head:true,rows:parseSeparated(text)}];}
 const blocks=[],dict=/^\{('[^']+': ('[^']*'|[-+\d.e]+)(, )?)+\}$/;
 for(const line of lines){
  if(dict.test(line)){blocks.push({t:'kv',rows:[...line.matchAll(/'([^']+)': (?:'([^']*)'|([-+\d.e]+))/g)].map(m=>[m[1],m[2]??m[3]])});continue;}
  const last=blocks.at(-1),cells=/^\s/.test(line)?[line]:cellSplit(line.trimEnd());
  const file=line.match(/^([^\s/\\][^\n]*?\.(?:csv|tsv|xlsx|fasta|fa|h5ad|pdb|md|py|jsonl?|pdf|npz|png|svg|txt|gz|zip))(?: · (.+))?$/i);
  if(file){last?.t==='files'?last.rows.push([file[1],file[2]||'']):blocks.push({t:'files',rows:[[file[1],file[2]||'']]});continue;}
  if(cells.length>2){last?.t==='table'&&last.rows[0].length===cells.length?last.rows.push(cells):blocks.push({t:'table',rows:[cells]});continue;}
  if(cells.length===2&&cells[0].length<=32){last?.t==='kv'?last.rows.push(cells):blocks.push({t:'kv',rows:[cells]});continue;}
  last?.t==='text'?last.rows.push(line):blocks.push({t:'text',rows:[line]});
 }
 // 只有一行的多列不算表格，还原成文字。
 for(const b of blocks)if(b.t==='table'){if(b.rows.length<2){b.t='text';b.rows=[b.rows[0].join('  ')];}else b.head=!b.rows[0].some(isNumber)&&b.rows.slice(1).some(r=>r.some(isNumber));}
 return blocks.filter(b=>b.t!=='text'||b.rows.some(l=>l.trim())).reduce((all,b)=>{const last=all.at(-1);if(b.t==='text'&&last?.t==='text')last.rows.push(...b.rows);else all.push(b);return all;},[]);
}
const foldLines=120;
function preView(html,lines,cls=''){return '<div class="io-code'+cls+(lines>foldLines?' is-fold':'')+'"><pre>'+html+'</pre>'+(lines>foldLines?'<button type="button" class="io-all" data-io-all>显示全部 '+lines+' 行</button>':'')+'</div>';}
const codeView=(text,lang)=>preView((window.hiCode&&lang?window.hiCode(text,lang):esc(text)).split('\n').map((l,i)=>'<span class="io-l"><i aria-hidden="true">'+(i+1)+'</i>'+(l||' ')+'\n</span>').join(''),text.split('\n').length,' has-no');
const diffView=text=>preView(text.split('\n').map(l=>'<span class="io-l'+(/^(\+\+\+|---|@@)/.test(l)?' is-meta':l[0]==='+'?' is-add':l[0]==='-'?' is-del':'')+'">'+(esc(l)||' ')+'\n</span>').join(''),text.split('\n').length,' is-diff');
const tableView=b=>{const [head,body]=b.head?[b.rows[0],b.rows.slice(1)]:[null,b.rows],nums=b.rows[0].map((_,i)=>body.every(r=>!r[i]||isNumber(r[i])));
 const row=(r,tag)=>'<tr>'+r.map((v,i)=>'<'+tag+(nums[i]?' class="is-num"':'')+'>'+esc(v??'')+'</'+tag+'>').join('')+'</tr>';
 return '<div class="io-scroll'+(body.length>foldLines?' is-fold':'')+'"><table class="io-table">'+(head?'<thead>'+row(head,'th')+'</thead>':'')+'<tbody>'+body.map(r=>row(r,'td')).join('')+'</tbody></table>'+(body.length>foldLines?'<button type="button" class="io-all" data-io-all>显示全部 '+body.length+' 行</button>':'')+'</div>';};
const kvView=rows=>'<dl class="io-kv">'+rows.map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl>';
const seqView=b=>'<div class="io-seq">'+(b.name?'<b>'+esc(b.name)+'</b>':'')+'<ol>'+(b.text.match(/.{1,30}/g)||[]).map((row,i)=>'<li><i aria-hidden="true">'+(i*30+1)+'</i><code>'+esc(row.match(/.{1,10}/g).join(' '))+'</code></li>').join('')+'</ol></div>';
// 产出文件里有同名的，可以直接打开。
const stepFile=(name,ti)=>threadDock.cards.find(c=>c.turn===ti&&(c.name===name||c.file?.path===name||c.file?.path?.split('/').pop()===name));
function fileView(rows,ti){
 return '<ul class="io-files">'+rows.map(([name,note])=>{
  const card=stepFile(name,ti),shown=card?.name||name.split('/').pop();
  const body=artifactIcon(shown)+'<span><b>'+esc(shown)+'</b>'+(note?'<small>'+esc(note)+'</small>':'')+'</span>';
  // 图直接画出来，不用再点开一次。
  const figure=card?.node&&artifactExt(card.name)!=='h5ad'?'<div class="io-figure">'+card.node.outerHTML+'</div>':'';
  return '<li>'+(card?'<button type="button" data-io-file="'+esc(card.key)+'">'+body+'<em>打开</em></button>'+figure:'<div>'+body+'</div>')+'</li>';
 }).join('')+'</ul>';
}
const blockView=(b,ti)=>({json:()=>codeView(b.text,'json'),seq:()=>seqView(b),table:()=>tableView(b),kv:()=>kvView(b.rows),files:()=>fileView(b.rows,ti),text:()=>preView(esc(b.rows.join('\n')),b.rows.length)})[b.t]();
// 一步的输入和输出，各是一张或几张卡片：{side,label,html,raw,copy}
function stepCards(s){
 const x=s.x,d=stepDet(x),cards=[],add=(side,label,text,html,extra)=>cards.push({side,label,text,html,...extra});
 const args=stepText(d.args);
 if(args){
  const blocks=readBlocks(args),plain=blocks.every(b=>b.t==='text');
  add('输入',d.code||d.diff?'参数':'',args,blocks.map(b=>blockView(b,s.ti)).join(''),{raw:!plain});
 }
 if(d.code){const code=stepText(d.code),sh=isShell(code);add('输入',sh?'Shell':'Python',code,codeView(code,sh?'sh':'py'));}
 if(d.diff){const diff=stepText(d.diff);add('输入',(d.path?d.path.split('/').pop()+' ':'')+'改动',diff,diffView(diff));}
 if(s.now)return cards.concat({side:'输出',wait:'执行中'});
 if(x.st==='skip')return cards.concat({side:'输出',wait:'此步骤已跳过，无输出'});
 if(x.st==='err'){const text=stepText(d.err)||'执行失败，未返回错误信息';add('输出','错误',text,preView(esc(text),text.split('\n').length,' is-err'));if(!d.out)return cards;}
 const out=stepText(d.out),known=new Set(out.split('\n').map(l=>cellSplit(l.trim())[0]));
 // 摘要里的数字原始输出里已经有了，就只列一遍。
 const pairs=(x.io||[]).filter(p=>Array.isArray(p)&&p[1]&&!known.has(p[0]));
 const blocks=out?readBlocks(out):[],only=blocks.length===1&&blocks[0].t==='table'?blocks[0]:null;
 if(pairs.length)blocks.unshift({t:'kv',rows:pairs});
 if(blocks.length){
  const text=[pairs.map(p=>p.join('  ')).join('\n'),out].filter(Boolean).join('\n');
  add('输出','',text,blocks.map(b=>blockView(b,s.ti)).join(''),{raw:blocks.some(b=>b.t!=='text'),rows:pairs.length?null:only?.rows,seq:blocks.every(b=>b.t==='seq')?blocks.map(b=>b.text).join('\n'):'' ,json:blocks[0].t==='json'?blocks[0].text:''});
 }
 for(const src of d.images||[])add('输出','图片','','<img class="io-img" alt="'+esc(stepName(x))+'的输出图片" src="'+esc(src)+'">',{image:src});
 // 改动写进了哪份文件，给一个入口。
 const wrote=d.path||x.wrote;
 const own=wrote&&stepFile(wrote,s.ti);
 if(own&&!blocks.some(b=>b.t==='files'&&b.rows.some(([n])=>stepFile(n,s.ti)===own)))add('输出','文件',wrote,fileView([[wrote,'']],s.ti),{nocopy:true});
 return cards;
}
// 搜索用的文字：每行一段，命中时取那一行做摘要。
const stepWords=s=>{const x=s.x,d=stepDet(x);return [stepName(x),stepParts(x)[0],x.d,...(x.io||[]).map(p=>Array.isArray(p)?p.join(' '):''),d.think,d.args,d.path,d.code,d.diff,d.out,d.err].filter(Boolean).map(stepText).join('\n');};

function paintSteps(){
 const d=threadDock,el=document.getElementById('threadDock');if(!el)return;
 const groups=stepGroups(),all=groups.flatMap(g=>g.steps),failed=all.filter(s=>s.x.st==='err').length;
 if(!failed)d.failed=false;
 const mine=d.list==='steps',q=mine?foldText(d.query):'',hits=dockItems('steps');
 const only=el.querySelector('.dock-failed');only.hidden=!mine||!failed;only.setAttribute('aria-pressed',String(!!d.failed));only.querySelector('.num').textContent=failed;
 // 没有手动选过：正在执行的跟着最新一步；否则停在最近一轮，先看失败的那步。
 if(!all.some(s=>s.key===d.step)){d.step='';d.stepPicked=false;}
 const last=groups.at(-1);
 if(!d.stepPicked&&last&&(last.live||!d.step))d.step=(last.live?last.steps.at(-1):last.steps.find(s=>s.x.st==='err')||last.steps[0]).key;
 const step=all.find(s=>s.key===d.step),visible=d.open&&S.route==='chat',open=visible&&dockShown().view&&d.tab==='steps';
 view.querySelectorAll('.cot-r').forEach(b=>{const on=open&&b.dataset.step===step?.key;if(on)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');});
 if(visible&&mine)paintStepList(el.querySelector('[data-list=steps]'),groups,hits,q,open&&step);
 if(open&&step)paintStepPage(el.querySelector('[data-pane=steps] .dock-page'),step,q);
}
function paintStepList(list,groups,hits,q,step){
 const d=threadDock,keys=new Set(hits.map(s=>s.key));
 const stamp=JSON.stringify([d.session,q,d.failed,groups.map(g=>[g.ask,g.steps.filter(s=>keys.has(s.key)).map(s=>[s.key,s.now,s.x.n,s.x.st,s.x.ms])])]);
 if(list._stamp!==stamp){
  const focus=list.contains(document.activeElement)&&document.activeElement.dataset.step,fresh=list._session!==d.session;
  list._stamp=stamp;list._session=d.session;if(fresh)list.scrollTop=0;
  list.innerHTML=groups.map(g=>{const rows=g.steps.filter(s=>keys.has(s.key));return rows.length?'<section class="step-group"><ol>'+rows.map(s=>
   '<li><button type="button" class="step-row'+(s.x.st==='err'?' is-err':s.x.st==='skip'?' is-skip':'')+'" data-step="'+s.key+'">'+(s.now?cotIcon('step-ic is-run','<path d="M12 3a9 9 0 1 0 9 9"/>'):stepIcon(s.x))+
   '<span class="step-n">'+markText(stepName(s.x),d.query)+'</span><span class="step-e">'+(s.now?'执行中':stepEnd(s.x))+'</span>'+
   (o=>o?'<span class="step-o">'+o+'</span>':'')(q?hitLine(stepWords(s),d.query,stepName(s.x)):esc(stepObject(s.x).text))+'</button></li>').join('')+'</ol></section>':'';}).join('');
  if(!hits.length)list.innerHTML='<div class="dock-empty">'+(q?'<p>未找到「'+esc(d.query.trim())+'」</p>'+otherHits('files'):'<p>当前对话暂无执行过程</p>')+'</div>';
  if(focus)list.querySelector('[data-step="'+CSS.escape(focus)+'"]')?.focus({preventScroll:true});
 }
 pickRow(list,'.step-row',b=>b.dataset.step===step?.key,0);
}
function paintStepPage(page,step,q){
 const d=threadDock;
 const stampOne=JSON.stringify([step.key,step.now,step.x,d.cards.map(c=>c.key)]);
 if(page._stamp===stampOne){if(page._query!==q){page._query=q;paintHits(true);}return;}
 const same=page._key===step.key;page._stamp=stampOne;page._query=q;page._key=step.key;
 const x=step.x,tool=x.k==='tool'&&stepParts(x)[0]||(stepDet(x).code?isShell(stepDet(x).code)?'Shell':'Python':''),state=step.now?'进行中':x.st==='err'?'失败':x.st==='skip'?'已跳过':'已完成';
 const cards=stepCards(step),took=spanOf(+x.ms||+x.dur||0),scroll=page.scrollTop;
 page.innerHTML='<header class="step-head"><div><h2 title="'+esc(stepName(x))+'">'+esc(stepName(x))+'</h2><p><span class="rw-status" data-tone="'+({进行中:'run',失败:'error',已完成:'ok'}[state]||'neutral')+'">'+state+'</span>'+(tool?'<span>'+esc(tool)+'</span>':'')+(took&&!step.now?'<span>用时 '+took+'</span>':'')+'</p></div></header>'+
  (x.d?'<p class="step-say">'+esc(x.d)+'</p>':'')+(stepDet(x).think?'<section class="step-think"><h3>思考</h3><p>'+esc(stepDet(x).think)+'</p></section>':'')+
  cards.map((c,i)=>'<section class="io-card" data-io="'+i+'"><header><h3>'+c.side+'</h3>'+(c.label?'<span>'+esc(c.label)+'</span>':'')+'<div>'+(c.raw?'<button type="button" class="io-raw" data-io-raw aria-pressed="false">原文</button>':'')+'</div></header><div class="io-body">'+(c.wait?'<p class="io-wait">'+c.wait+'</p>':c.html)+'</div></section>').join('')+
  (cards.length||x.d||stepDet(x).think?'':'<p class="step-say is-none">此步骤未记录输入和输出</p>');
 page.querySelector('.step-head').append(dockViewTools());
 cards.forEach((c,i)=>{
  if(c.wait||c.nocopy)return;
  const box=page.querySelector('[data-io="'+i+'"]'),bar=box.querySelector('header>div'),main=box.querySelector('.io-body'),raw=bar.querySelector('[data-io-raw]');
  const get=c.image?{png:()=>fetch(c.image).then(r=>r.blob()).then(toPng)}:{text:()=>raw?.getAttribute('aria-pressed')==='true'?c.text:c.json||c.seq||(c.rows?tsvText(c.rows):c.text),html:()=>c.rows&&raw?.getAttribute('aria-pressed')!=='true'?htmlTable(c.rows):''};
  bar.append(dockCopy('复制'+c.side,get,()=>main));
  if(raw)raw.onclick=()=>{const on=raw.getAttribute('aria-pressed')!=='true';raw.setAttribute('aria-pressed',String(on));main.innerHTML=on?preView(esc(c.text),c.text.split('\n').length):c.html;paintHits();};
 });
 page.scrollTop=same?scroll:0;
 paintHits(!same);
}
// 打开面板并选中一步。conversation 里折叠着的过程一并展开，那一行不在视野里才滚动。
function openSteps(key){
 const d=threadDock;
 // 正在看这一步时再点一次，清单和详情一起关掉。
 if(key&&dockShown().view&&d.tab==='steps'&&d.step===key){closeKind('steps');return paintThreadDock();}
 // 从对话里点一步：清单和详情一起打开。
 if(d.list!=='steps')Object.assign(d,{list:'steps',query:'',failed:false});
 // 正在搜索时点了没命中的一步：以用户点的为准，清空搜索。
 if(key&&d.list==='steps'&&(d.query||d.failed)&&!dockItems('steps').some(s=>s.key===key)){d.query='';d.failed=false;}
 if(key)return showInDock('steps',key);
 d.tab='steps';d.view=true;d.front='view';paintThreadDock();
}
function revealStep(key){
 const row=view.querySelector('.cot-r[data-step="'+CSS.escape(key)+'"]'),cot=row?.closest('.cot');if(!row)return;
 const head=cot.querySelector('.cot-t'),closed=!cot.classList.contains('is-open'),card=cardById(head.dataset.id);
 if(closed){if(card)card.open=true;window.keepCotOpen?.(head.dataset.id);cot.classList.add('is-open');head.setAttribute('aria-expanded','true');}
 setTimeout(()=>{
  const box=row.closest('.page-scroll')||view;if(!row.isConnected)return;
  const r=row.getBoundingClientRect(),v=box.getBoundingClientRect(),end=(document.querySelector('.chat-ask')?.getBoundingClientRect().top||v.bottom)-8;
  if(r.top<v.top+64||r.bottom>end)box.scrollTo({top:box.scrollTop+r.top-(v.top+end)/2,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
 },closed?340:0);
}

/* ---- 搜索：空白和大小写不影响匹配，换行、按 10 位分组的序列也能搜到 ---- */
const foldText=text=>String(text||'').toLowerCase().replace(/\s+/g,'');
function hitRange(text,q){
 q=foldText(q);if(!q)return null;
 const map=[];let flat='';for(let i=0;i<text.length;i++)if(!/\s/.test(text[i])){flat+=text[i].toLowerCase()[0];map.push(i);}
 const at=flat.indexOf(q);return at<0?null:[map[at],map[at+q.length-1]+1];
}
function markText(text,q){const r=hitRange(text,q);return r?esc(text.slice(0,r[0]))+'<mark>'+esc(text.slice(...r))+'</mark>'+esc(text.slice(r[1])):esc(text);}
// 命中的那一行，前后各留一点。标题里已经有了就不重复。
function hitLine(text,q,title){
 if(hitRange(title,q))return '';
 for(const line of text.split('\n')){
  const r=hitRange(line,q);if(!r)continue;
  const from=Math.max(0,r[0]-14);return (from?'…':'')+markText(line.slice(from,r[1]+80).trim(),q);
 }
 return '';
}
const otherHits=tab=>{const q=foldText(threadDock.query),n=tab==='steps'?stepGroups().flatMap(g=>g.steps).filter(s=>foldText(stepWords(s)).includes(q)).length:matchFiles(threadDock.cards).length;return n?'<button type="button" class="dock-link" data-tab-go="'+tab+'">'+(tab==='files'?'产出文件':'执行过程')+'中有 '+n+' 项</button>':'';};
// 正文里的命中用浏览器的高亮接口标出来，不改动内容本身。
let hitList=[],hitAt=0;
function paintHits(jump){
 const el=document.getElementById('threadDock'),nav=el.querySelector('.dock-nav'),page=el.querySelector('[data-pane='+threadDock.tab+'] .dock-page'),q=threadDock.list===threadDock.tab?foldText(threadDock.query):'';
 hitList=[];
 if(q&&window.Highlight){
  let flat='',home=null;const map=[],walk=document.createTreeWalker(page,NodeFilter.SHOW_TEXT);
  while(walk.nextNode()){
   const node=walk.currentNode,own=node.parentElement;
   if(!own||own.closest('.dock-empty,i,button,style,script,[aria-hidden=true],[hidden]'))continue;
   const block=own.closest('pre,td,th,p,h1,h2,h3,li:not(ol li),ol,dd,dt,text');
   if(block!==home){flat+='\0';map.push(null);home=block;}
   for(let i=0;i<node.data.length;i++)if(!/\s/.test(node.data[i])){flat+=node.data[i].toLowerCase()[0];map.push([node,i]);}
  }
  for(let at=flat.indexOf(q);at>=0&&hitList.length<2000;at=flat.indexOf(q,at+q.length)){
   const a=map[at],b=map[at+q.length-1];if(!a||!b)continue;
   const range=new Range();range.setStart(a[0],a[1]);range.setEnd(b[0],b[1]+1);hitList.push(range);
  }
 }
 if(jump||hitAt>=hitList.length)hitAt=0;
 nav.hidden=!hitList.length;
 if(window.Highlight){CSS.highlights.set('dock-hit',new Highlight(...hitList));showHit(jump);}
}
function showHit(scroll){
 const range=hitList[hitAt],el=document.getElementById('threadDock');
 CSS.highlights.set('dock-now',range?new Highlight(range):new Highlight());
 if(!range)return;
 el.querySelector('.dock-nav span').textContent=(hitAt+1)+' / '+hitList.length;
 if(!scroll)return;
 const own=range.startContainer.parentElement;own.closest('.is-fold')?.classList.remove('is-fold');
 const page=own.closest('.dock-page'),r=range.getBoundingClientRect(),v=page.getBoundingClientRect();
 if(r.top<v.top+84||r.bottom>v.bottom-20)page.scrollTop+=r.top-v.top-v.height/3;
 for(let box=own;box!==page;box=box.parentElement)if(box.scrollWidth>box.clientWidth+1&&/auto|scroll/.test(getComputedStyle(box).overflowX)){const b=box.getBoundingClientRect(),n=range.getBoundingClientRect();if(n.left<b.left+30||n.right>b.right-10)box.scrollLeft+=n.left-b.left-b.width/3;}
}
// 这一项看完了就接着看列表里的下一项。
function stepHit(dir){
 if(!hitList.length&&!foldText(threadDock.query))return;
 const next=hitAt+dir;
 if(next>=0&&next<hitList.length){hitAt=next;return showHit(true);}
 const el=document.getElementById('threadDock'),rows=[...el.querySelectorAll('.dock-list:not([hidden]) :is(.step-row,.dock-row)')],i=rows.findIndex(b=>b.getAttribute('aria-current')==='true');
 const row=rows[(i+dir+rows.length)%rows.length];
 if(row&&row!==rows[i])row.click();
 hitAt=dir<0?Math.max(0,hitList.length-1):0;showHit(true);
}

/* ---- 复制 ---- */
const cellText=v=>String(v??'').replace(/[\t\r\n]+/g,' ');
const tsvText=rows=>rows.map(r=>r.map(cellText).join('\t')).join('\n');
const htmlTable=rows=>'<table>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+esc(String(v??''))+'</td>').join('')+'</tr>').join('')+'</table>';
async function toPng(blob){
 if(blob.type==='image/png')return blob;
 const image=new Image(),url=URL.createObjectURL(blob);image.src=url;await image.decode();URL.revokeObjectURL(url);
 const c=document.createElement('canvas');c.width=image.naturalWidth;c.height=image.naturalHeight;c.getContext('2d').drawImage(image,0,0);
 return new Promise(done=>c.toBlob(done,'image/png'));
}
// get：{text,html,png}，都是函数。图片要现场生成，按钮先显示「正在复制」。
function dockCopy(label,get,shown){
 const copy=document.createElement('button');copy.type='button';copy.className='dock-copy';copy.title=label;copy.setAttribute('aria-label',label);
 copy.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h1"/></svg><span aria-live="polite">复制</span>';
 const say=copy.lastElementChild,icon=copy.firstElementChild,drawn=icon.innerHTML;let timer;
 copy.onclick=async()=>{
  if(copy.disabled)return;
  clearTimeout(timer);copy.disabled=true;const slow=setTimeout(()=>{say.textContent='正在复制';},180);
  try{
   if(get.png)await navigator.clipboard.write([new ClipboardItem({'image/png':get.png()})]);
   else{
    const text=await get.text(),html=await get.html?.();
    if(html&&window.ClipboardItem)await navigator.clipboard.write([new ClipboardItem({'text/plain':new Blob([text],{type:'text/plain'}),'text/html':new Blob([html],{type:'text/html'})})]);
    else await navigator.clipboard.writeText(text);
   }
   clearTimeout(slow);say.textContent='已复制';copy.classList.add('is-done');icon.innerHTML='<path d="m5 12.5 4.5 4.5L19 7.5"/>';timer=setTimeout(()=>{say.textContent='复制';copy.classList.remove('is-done');icon.innerHTML=drawn;},1600);
  }catch{
   clearTimeout(slow);say.textContent='复制';
   if(get.png)toast('图片复制失败，可改用下载');
   else{const selection=getSelection(),range=document.createRange();range.selectNodeContents(shown());selection.removeAllRanges();selection.addRange(range);toast('已选中，可按 Ctrl+C 或 ⌘C 复制');}
  }
  copy.disabled=false;
 };
 return copy;
}
const blobText=async data=>data instanceof Blob?data.text():String(data);
const fileText=async f=>(await blobText(f.r?outputBlob(f.r):await f.d.make())).replace(/^\uFEFF/,'');
const textFile=/^(svg|py|js|ts|sh|jsonl?|sql|html|css|xml|yaml|r|txt|fasta|fa|fna|pdb)$/;
// PDF 复制的是读到的文字，不带排版记号；表格按列分开，能直接贴进表格软件。
const plainText=text=>text.split('\n').filter(l=>!/^\s*\|?[\s:|-]+\|[\s:|-]*$/.test(l)).map(l=>/^\s*\|.*\|\s*$/.test(l)?l.trim().slice(1,-1).split('|').map(c=>c.trim()).join('\t'):l.replace(/^#+\s+/,'').replace(/\*\*/g,'')).join('\n');
// 一份产出文件复制时取什么。
function cardCopy(card,box){
 const ext=artifactExt(card.name),f=card.file;
 if(card.node)return ext==='h5ad'?{text:()=>tsvText(tableRows(card.node)),html:()=>htmlTable(tableRows(card.node))}:textFile.test(ext)?{text:async()=>blobText(await artifactBlob(card))}:{png:()=>nodePng(card.node)};
 if(f?.d?.png)return {png:f.d.png};
 if(ext==='csv'||ext==='tsv'){const rows=()=>fileText(f).then(t=>parseSeparated(t,ext==='csv'?',':'\t'));return {text:()=>rows().then(tsvText),html:()=>rows().then(htmlTable)};}
 if(f.d?.sheets){const now=()=>f.d.sheets[Math.max(0,[...box().querySelectorAll('.sheet-tabs [role=tab]')].findIndex(b=>b.getAttribute('aria-selected')==='true'))].rows;return {text:()=>tsvText(now()),html:()=>htmlTable(now())};}
 if(ext==='md')return {text:()=>fileText(f),html:async()=>window.markdownit?window.markdownit({html:false,linkify:true,breaks:true}).render(await fileText(f)):''};
 if(ext==='pdf')return f.d?.text?{text:async()=>plainText(f.d.text())}:null;
 if(f.r?.virtualCell)return {text:()=>tsvText(tableRows(box())),html:()=>htmlTable(tableRows(box()))};
 return textFile.test(ext)?{text:()=>fileText(f)}:null;
}
// 搜索文件正文：第一次搜索时读取，之后用缓存。图片、结构只搜名称和图上的文字。
const wordsCache=new Map();
async function cardWords(card){
 const id=threadDock.session+'/'+card.key+'/'+convOf().length;
 if(!wordsCache.has(id))wordsCache.set(id,(async()=>{
  const ext=artifactExt(card.name),f=card.file;
  if(card.node)return card.node.textContent;
  if(f.d?.sheets)return f.d.sheets.map(s=>s.name+'\n'+s.rows.map(r=>r.join('  ')).join('\n')).join('\n');
  if(f.d?.text)return f.d.text();
  return textFile.test(ext)||/^(csv|tsv|md)$/.test(ext)?(await fileText(f)).slice(0,2e6):'';
 })().catch(()=>''));
 return wordsCache.get(id);
}
