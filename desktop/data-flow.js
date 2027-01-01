// 数据在对话、资料库和任务之间怎么走：对话里的文件进资料库、上传文件认领来源、示例问题给出对应结果。

// 一段对话产出的全部文件。按对话内容缓存，内容没变就不重算。
const outputIndex=new Map();
window.conversationOutputs=id=>{
 if(!window.threadOutputsReady||!CONV[id]?.length)return [];
 // 画对话时会补上执行过程，所以画完再记一次。
 const stampOf=()=>JSON.stringify(CONV[id]).length+'|'+runs().filter(r=>r.session===id).map(r=>r.id+r.state+count(r,'完成')).join()+'|'+Object.keys(runState.collection||{}).length;
 const known=outputIndex.get(id);
 if(known?.stamp===stampOf())return known.files;
 // 借对话页自己的画法在内存里画一遍，再还原当前对话和复制按钮用的数据。
 const now=S.sid,copies={...COPYSRC},root=document.createElement('div');
 let cards=[];
 try{
  S.sid=id;root.innerHTML=V.chat();
  cards=collectThreadCards(root,threadFiles()).cards;
 }catch{}finally{
  S.sid=now;for(const key of Object.keys(COPYSRC))delete COPYSRC[key];Object.assign(COPYSRC,copies);
 }
 const files=cards.filter(card=>!card.file?.r).map(card=>{
  const small=/^(op|code):/.test(card.file?.id||'')?String(card.file.d.make()):'';
  return {key:card.key,name:card.name,body:small&&small.length<1e5?small:undefined,make:()=>artifactBlob(card)};
 });
 outputIndex.set(id,{stamp:stampOf(),files});
 return files;
};

// 上传的文件第一次随消息发出时，记下它属于哪段对话。
const pushLinked=push;
push=function(message){
 const result=pushLinked.apply(this,arguments);
 if(message.role==='me')for(const ref of runState.refs[sid()]||[]){
  const file=(runState.uploads||[]).find(x=>x.id===ref.id);
  if(file&&!liveThread(file.session))file.session=sid();
 }
 return result;
};

// 首页写了一半、去别的页面看了一眼再回来：接着写，不清空。
window.resumeDraft=()=>{
 if(S.route==='chat'||convOf().length)return false;
 if(!S.ask?.trim()&&!runState.refs[sid()]?.length&&!S.askFiles?.length)return false;
 go('chat');document.getElementById('ask')?.focus({preventScroll:true});return true;
};

// 首页示例问题都要有对应的结果。数据取自产品里已有的示例，文献取自 PubMed。
const papers=[
 {name:'scGen predicts single-cell perturbation responses',by:'Lotfollahi 等，Nature Methods 2019, 16: 715–721',ask:'没有见过的细胞类型、研究和物种，能不能预测扰动后的表达？',way:'变分自编码器加隐空间向量运算',kind:'隐空间模型',data:'单细胞表达数据，覆盖多种细胞类型、研究和物种',doi:'10.1038/s41592-019-0494-8'},
 {name:'Predicting transcriptional outcomes of novel multigene perturbations with GEARS',by:'Roohani 等，Nature Biotechnology 2024, 42: 927–935',ask:'没有做过实验的多基因组合，扰动后转录组会怎么变？',way:'深度学习结合基因关系知识图谱',kind:'知识图谱模型',data:'扰动筛选的单细胞 RNA 测序数据',doi:'10.1038/s41587-023-01905-6'},
 {name:'Homogeneous Space Construction and Projection for Single-Cell Expression Prediction Based on Deep Learning',by:'Yeh 等，Bioengineering 2023, 10: 996',ask:'不同细胞类型差异很大时，怎样把扰动规律迁移过去？',way:'信息引导的变分自编码器（INVAE）',kind:'隐空间模型',data:'3 个真实数据集，与 3 种方法对比',doi:'10.3390/bioengineering10090996'}
];
const paperNote='以上根据 PubMed 摘要整理，是 2026-12-23 保存的检索结果，没有实时检索，也没有阅读全文。';
CARD.litTable=c=>{
 const rows=c.byMethod?[...papers].sort((a,b)=>b.kind.localeCompare(a.kind,'zh')):papers;
 const columns=c.byMethod?[['论文','name'],['研究方法','kind'],['具体做法','way'],['出处','by'],['DOI','doi']]:[['论文','name'],['研究问题','ask'],['方法','way'],['数据','data'],['出处','by'],['DOI','doi']];
 return '<div class="lit-list"><table><thead><tr>'+columns.map(([label])=>'<th>'+label+'</th>').join('')+'</tr></thead><tbody>'+
  rows.map(p=>'<tr>'+columns.map(([label,key])=>'<td data-label="'+label+'">'+(key==='doi'?'<a href="'+doi(p)+'" target="_blank" rel="noopener">'+p.doi+'</a>':esc(p[key]))+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
};
CARD.cropRubric=()=>fastaRubricView(fastaFiles.map(([name])=>{const e={name};scoreFastaEntry(e);return e}));
const paperReply=replyBody;
replyBody=m=>m.cards?.some(c=>c.t==='litTable')?
 m.text.split('\n\n').map(p=>'<p>'+esc(p).replace(/https:\/\/doi\.org\/[^\s，。；）]+/g,url=>'<a href="'+url+'" target="_blank" rel="noopener" class="doi">'+url.slice(16)+'</a>')+'</p>').join(''):paperReply(m);
const toolOf=key=>sceneTools.find(t=>t.key===key).name;
const card=(t,more)=>({t,id:uid('card'),...more});
const doi=p=>'https://doi.org/'+p.doi;
const seqTurn=(id,n)=>seqExamples.find(e=>e.id===id).turns[n];
// 每一步写的都是回答里能对上的内容。
const stepsOf={
 resist:[
  {n:'读取评分记录',d:'三份作物材料，每份四项指标。',k:'ctx',det:{out:'作物材料_A.fasta  [85, 80, 75, 90]\n作物材料_B.fasta  [95, 90, 88, 84]\n作物材料_C.fasta  [70, 78, 80, 86]'}},
  {n:'计算加权总分',d:'权重 40%、30%、20%、10%。',k:'calc',det:{
   code:'weights = [40, 30, 20, 10]\nfor name, s in scores.items():\n    print(name, round(sum(v * w for v, w in zip(s, weights)) / 100, 1))',
   out:'作物材料_A 82.0\n作物材料_B 91.0\n作物材料_C 76.0'}},
  {n:'按总分排序',d:'材料 B 91，材料 A 82，材料 C 76。',k:'out',det:{think:'分值来自模拟评分，实际抗病效果要靠表型试验确认，这句要留在结论里。'}}],
 'resist/more':[
  {n:'读取评分细则',d:'四项指标，每项满分 100。',k:'ctx',det:{out:'抗病表型匹配度  40%\n参考证据支持度  30%\n预测一致性      20%\n输入数据质量    10%'}},
  {n:'核对算例',d:'材料 A 按权重相加得 82。',k:'calc',det:{code:'print(85*0.40 + 80*0.30 + 75*0.20 + 90*0.10)',out:'82.0'}}],
 sleep:[
  {n:'读取分期记录',d:'985 个 epoch，两名评分者一致的有 912 个。',k:'ctx',det:{out:'记录    psg_night_01.edf\nepoch   985（30 s/epoch）\n两人一致  912\n两人分歧  73（单独留出）'}},
  {n:'计算各阶段一致率',d:'REM 90.5% 最高，N1 63.0% 最低。',k:'calc',det:{out:'W    84.1%\nN1   63.0%\nN2   85.2%\nN3   67.4%\nREM  90.5%\n总体  82.6% · κ 0.76'}},
  {n:'查看误判去向',d:'N1 有 21% 判成 N2，11% 判成 W。',k:'out',det:{out:'人工判 N1 的 epoch，模型判成：\nN1 63% · N2 21% · W 11% · REM 4% · N3 1%'}}],
 lit:[
  {n:'打开保存的检索结果',d:'PubMed，2026-12-23 保存。',k:'ctx',det:{out:'来源  PubMed 摘要快照\n保存时间  2026-12-23\n条数  3'}},
  {n:'筛选相关论文',d:'3 篇，都研究虚拟细胞扰动预测。',k:'search',det:{think:'这是本地快照，不是这次去各库检索的结果。回答里要说明覆盖范围，不能让人当成全网检索。'}},
  {n:'提取信息',d:'研究问题、数据和出处。',k:'out',det:{out:'每篇提取：研究问题、使用数据、作者与出处、DOI'}}],
 'lit/more':[
  {n:'打开保存的检索结果',d:'PubMed，2026-12-23 保存。',k:'ctx',det:{out:'来源  PubMed 摘要快照 · 3 条'}},
  {n:'按研究方法分组',d:'隐空间模型 2 篇，知识图谱模型 1 篇。',k:'calc',det:{out:'隐空间模型    2 篇\n知识图谱模型  1 篇'}}],
 protein:[
  {n:'定位条目',d:'UniProt P69905，人血红蛋白 α 链。',k:'ctx',det:{args:'登录号  P69905\n基因  HBA1、HBA2'}},
  {n:'读取功能注释',d:'血红素结合、氧运输。',k:'search',det:{out:'蛋白名称  Hemoglobin subunit alpha\n配体  heme（每条链 1 个）\n功能  oxygen transport、oxygen binding'}},
  {n:'核对序列特征',d:'142 个氨基酸，标出铁配位的组氨酸。',k:'calc',det:{out:'长度  142 aa（含起始甲硫氨酸）\n成熟链  141 aa\n配位铁的组氨酸  His87（成熟链编号，对应条目 His88）'}}],
 'protein/continue':[
  {n:'读取序列文件',d:'hbb-seed-300nt.fasta，300 bp。',k:'ctx',det:{args:'文件  hbb-seed-300nt.fasta\n长度  300 bp'}},
  {n:'续写序列',d:'3 条，每条新增 180 bp。',k:'calc',det:{out:'候选 1/2/3  各新增 180 bp，拼接后各 480 bp'}},
  {n:'翻译氨基酸',d:'从第 51 位的 ATG 起，每条 143 个。',k:'calc',det:{code:'start = full.index("ATG", 40) + 1\naa = translate(full[start - 1:])\nprint(start, len(aa))',out:'51 143'}},
  {n:'给出三维结构',d:'每条附 pLDDT。',k:'out',det:{out:'候选 1  平均 pLDDT 86.4\n候选 2  平均 pLDDT 91.0\n候选 3  平均 pLDDT 89.2'}}],
 'resist/read':[
  {n:'读取序列文件',d:'gene_fragment_840bp.fasta，840 bp。',k:'ctx',det:{code:'print(len(seq), round((seq.count("G") + seq.count("C")) / len(seq) * 100, 2))',out:'840 50.48'}},
  {n:'计算逐位预测',d:'第 2–840 位，四种碱基的概率。',k:'calc',det:{out:'参与位数  839\n最高负对数似然  第 10 位 A · 2.7905 nats'}},
  {n:'换算指标',d:'负对数似然和信息量。',k:'out',det:{code:'nll  = -math.log(q[base])\ninfo = 2 - entropy(q)   # bits',out:'整体评分  -1.4002 nats/base'}}],
 'resist/variant':[
  {n:'读取参考序列',d:'reference_dna_444nt.fasta，444 bp。',k:'ctx',det:{args:'文件  reference_dna_444nt.fasta\n长度  444 bp'}},
  {n:'核对替换位置',d:'第 6 位原碱基是 G。',k:'check',det:{code:'print(seq[5])',out:'G'}},
  {n:'分别评分并相减',d:'−1.199935 减 −1.195333，得 −0.004602。',k:'calc',det:{out:'参考序列  -1.195333\nG6A       -1.199935\n分差      -0.004602'}}],
 'resist/score':[
  {n:'读取序列文件',d:'gene_fragment_840bp.fasta，840 bp。',k:'ctx',det:{args:'文件  gene_fragment_840bp.fasta\n长度  840 bp'}},
  {n:'校验碱基',d:'只含 A、C、G、T。',k:'check',det:{code:'print(set(seq) <= set("ACGT"))',out:'True'}},
  {n:'计算整体评分',d:'第 2–840 位取平均。',k:'calc',det:{out:'参与位数  839\n整体评分  -1.4002 nats/base'}}]
};
// 执行过程在外层作用域，步骤里的工具名从这里取。
window.stepToolName=name=>{const t=resolveSceneTool(name);return t&&!isChart(t.key)?toolDisplayName(t):'';};
const exampleReplies=[
 ['protein',startPrompts.protein[1],()=>proteinReply('hemoglobin')],
 ['resist',startPrompts.resist[1],()=>{
  const r=makeFastaRun(sid(),'三份作物材料的评分对比');r.started=Date.now()-180000;fastaProgress(r);
  return {text:'三份示例材料里，材料 B 的加权总分最高，为 91 分；材料 A 82 分，材料 C 76 分。\n\nB 在四项里有三项领先：抗病表型匹配度 95、参考证据支持度 90、预测一致性 88。输入数据质量是 A 最高，为 90 分。\n\n分值是模拟结果，实际抗病效果还需要表型试验确认。',cards:[card('reviewRun',{run:r.id})]};
 }],
 ['resist',moreStartPrompts.resist[1],()=>({text:'评分有四项指标，每项满分 100：\n\n'+fastaRubric.map(d=>d.label+'，权重 '+d.weight+'%：'+d.meaning+'。').join('\n')+'\n\n总分是各项分数乘以权重后相加。以材料 A 为例：85×40% + 80×30% + 75×20% + 90×10% = 82 分。\n\n指标、权重和分值都是示例设定。',cards:[card('cropRubric')]})],
 ...[[startPrompts.darkvirome,'full'],[moreStartPrompts.darkvirome,'noreads'],[promptFor('darkvirome/struct'),'raw']].map(([prompt,name])=>['darkvirome',prompt[1],()=>dvMessages(name)[1],name]),
 ['sleep',startPrompts.sleep[1],()=>{
  const m=sbPsgMessages()[1];
  return {...m,text:'五个睡眠阶段里，REM 的自动分期一致率最高，为 90.5%；N1 最低，为 63.0%；N3 为 67.4%。总体一致率 82.6%，Cohen κ 为 0.76。\n\nN1 的误判主要有两个去向：21% 判成 N2，11% 判成 W。N1 是清醒到浅睡的过渡阶段，人工评分也最容易在这里出现分歧。\n\n这些结果来自一夜、一个中心的示例记录，只比较了两名评分者一致的 912 个 epoch，不能直接推广到其他数据。'};
 }],
 ['sleep',moreStartPrompts.sleep[1],()=>sbTurnMessages()[1]],
 ['lit',startPrompts.lit[1],()=>({text:'找到 3 篇和虚拟细胞扰动预测直接相关的论文。\n\n'+papers.map((p,i)=>(i+1)+'. '+p.name+'\n研究问题：'+p.ask+'\n数据：'+p.data+'\n出处：'+p.by+'，'+doi(p)).join('\n\n')+'\n\n'+paperNote,cards:[card('litTable')]})],
 ['lit',moreStartPrompts.lit[1],()=>({text:'按研究方法，这 3 篇论文分成两类。\n\n隐空间模型：先把表达谱压缩到低维空间，再推算扰动后的位置。\n'+papers.filter(p=>p.kind==='隐空间模型').map(p=>'· '+p.name+'，'+p.by+'，'+doi(p)).join('\n')+'\n\n知识图谱模型：把基因之间的关系加进模型，用来预测没有做过实验的基因组合。\n'+papers.filter(p=>p.kind==='知识图谱模型').map(p=>'· '+p.name+'，'+p.by+'，'+doi(p)).join('\n')+'\n\n'+paperNote,cards:[card('litTable',{byMethod:true})]})],
 ['protein',promptFor('protein/continue')[1],()=>({text:seqTurn('example-seq-continue',0).text+'\n\n'+seqTurn('example-seq-continue',1).text,cards:[card('seqGrow'),card('seqProtein')]}),'hbb-seed-300nt.fasta'],
 ['sleep',promptFor('sleep/n1')[1],()=>sbPsgMessages()[1]],
 ...[['resist/read','example-seq-read'],['resist/variant','example-seq-variant'],['resist/score','example-seq-score']].map(([id,from])=>['resist',promptFor(id)[1],()=>({text:seqTurn(from,0).text,cards:[card(seqTurn(from,0).card)]}),seqTurn(from,0).file]),
 ['protein',moreStartPrompts.protein[1],()=>({text:'请先补充要解读的序列：粘贴 FASTA 记录，或填写蛋白质编号。',cards:[card('missingProtein')]})]
];
const sendExample=agentSend;
agentSend=function(){
 const text=(document.getElementById('ask')?.value||S.ask||'').trim();
 const found=exampleReplies.find(([key,prompt])=>prompt===text&&pluginEnabled(key));
 // 带了自己的文件，就按文件来处理，不套用示例。
 if(!found||runState.refs[sid()]?.length||S.askFiles?.length)return sendExample.apply(this,arguments);
 acceptMessage(text);
 if(found[3])convOf().at(-1)[found[0]==='darkvirome'?'virome':'seqFile']=found[3];
 const id=[...Object.keys(startPrompts),...Object.keys(moreStartPrompts).map(k=>k+'/more'),...Object.keys(extraPrompts)].find(k=>promptFor(k)[1]===text);
 const reply=found[2]();
 push({role:'ai',usedTools:[toolOf(found[0])],...(!reply.cot&&stepsOf[id]?{steps:stepsOf[id]}:{}),...reply});
 save();keepNow();render();
 document.querySelector('.desk-send')?.classList.add('just-sent');
};
// 安装版没有连接模型服务，照实说明，不让人反复检查网络。
const describeModelError=modelErr;
modelErr=function(error){
 return String(error?.message||error).startsWith('NET:')?'自由提问暂未开放，暂无法回答此问题。':describeModelError(error);
};

// 示例任务都有发起它的对话，任务名称上的「返回来源对话」才有地方可回。
// 对话用提问的说法起名，任务用自己的名称，放在一起时分得清。
for(const [id,tool,project,title,ask,scope,call] of [
 ['b1','protein','蛋白质序列研究','R5 候选的热稳定性评估','请给 R5 的 240 条候选逐条做 ΔTm 打分，结果写回候选库。','R5 候选库，240 条。','ΔTm 打分'],
 ['b2','protein','蛋白质序列研究','Barnase 界面位点分析','请对 Barnase 界面上的 96 个位点各做一次结构预测。','界面位点清单，96 个。','结构预测'],
 ['b3','protein','蛋白质序列研究','48 条序列的同源查找','请给这 48 条序列各查一次同源。','序列清单，48 条。','同源检索'],
 ['b5','vcell','虚拟细胞','K562 扰动和基线的比较','请预测这 320 条 K562 扰动，并和基线比较。','K562 扰动清单，320 条。','扰动预测'],
 ['score','resist','基因序列分析','给 3 条候选序列打分','请给这 3 条候选评分。','候选清单，3 条。','候选评分']
]){
 const r=runs().find(r=>r.batch&&!r.parent&&(id==='score'?r.teachingMethod==='score'&&(!r.session||r.session==='example-task-score'):r.batch===id));
 const thread='example-task-'+id;
 if(!r||runState.removedThreads?.includes(thread)||r.session&&r.session!==thread)continue;
 const old=SESSIONS.find(s=>s.id===thread);if(old?.title===r.name)old.title=title;
 if(!old){
  const d=new Date(r.at),z=n=>String(n).padStart(2,'0'),at=d.getFullYear()+'-'+z(d.getMonth()+1)+'-'+z(d.getDate())+' '+z(d.getHours())+':'+z(d.getMinutes());
  SESSIONS.push({id:thread,title,at,example:true});MV_DIR[thread]=tool;
  CONV[thread]=[{role:'me',at,text:ask},{role:'ai',at,text:'已提交任务，共 '+r.entries.length+' 条，进度和结果可以在下面的任务卡片或「工作台」里查看。',usedTools:[toolOf(tool)],cards:[card('reviewRun',{run:r.id})],
   steps:[{n:'读取输入清单',d:scope,k:'ctx',det:{args:'来源  本地输入快照\n条数  '+r.entries.length}},
    {n:'提交任务',d:call+'，共 '+r.entries.length+' 条。',k:'out',det:{out:'任务编号  '+batchCode(r.batch)+'\n条数  '+r.entries.length+'\n状态  '+stateName(r.state)+'\n进度和结果在「工作台」里查看。'}}]}];
  const group=chatGroups.find(g=>g.name===project);
  if(group&&!group.members.includes(thread))group.members.push(thread);
 }
 r.session=thread;
}
// 待确认和执行失败的示例各一段，只补一次。
{
const put=(id,tool,project,title,ask,reply)=>{const at=nowStamp();SESSIONS.push({id,title,at,example:true});MV_DIR[id]=tool;CONV[id]=[{role:'me',at,text:ask},{role:'ai',at,usedTools:[toolOf(tool)],...reply}];const group=chatGroups.find(g=>g.name===project);if(group&&!group.members.includes(id))group.members.push(id);};
if(!runState.stateExamples){
 runState.stateExamples=true;
 put('example-task-confirm','protein','蛋白质序列研究','连接肽候选的性质计算','请逐条计算这批连接肽候选的性质。',{text:'请核对输入，提交后可在此处查看进度。',steps:[{n:'读取输入清单',d:'连接肽候选，3 条。',k:'ctx',det:{args:'来源  本地输入快照\n条数  3'}}],cards:[{t:'batchPlan',id:uid('plan'),method:'protein',records:planSample('protein')}]});
 const at=Date.now()-54e5,entries=['PRM-01','PRM-02','PRM-03','PRM-04'].map(name=>({name,version:'v1',status:'失败',reason:'打分服务响应超时',records:null}));
 const r=record({id:'RUN-promoter',name:'启动子候选评分',source:'批量执行',batch:'b6',session:'example-task-failed',state:'失败',at,scope:'启动子候选清单 v1，4 条',entries});
 Object.assign(r,{started:at,ended:at+31e3});noticeReads[r.id]='失败';
 put('example-task-failed','resist','基因序列分析','启动子候选序列打分','请给这 4 条启动子候选评分。',{text:'已提交任务，共 4 条，进度和结果可以在下面的任务卡片或「工作台」里查看。',steps:[{n:'读取输入清单',d:'启动子候选清单，4 条。',k:'ctx',det:{args:'来源  本地输入快照\n条数  4'}},{n:'提交任务',d:'候选评分，共 4 条。',k:'out',det:{out:'任务编号  '+batchCode('b6')+'\n条数  4\n状态  失败'}}],cards:[card('reviewRun',{run:r.id})]});
}
// 已停止和待补充的示例各一段，只补一次。
if(!runState.moreStates){
 runState.moreStates=true;
 const said='已提交任务，进度和结果可以在下面的任务卡片或「工作台」里查看。',step=(from,n,name,no,state)=>[{n:'读取输入清单',d:from,k:'ctx',det:{args:'来源  本地输入快照\n条数  '+n}},{n:'提交任务',d:name+'，共 '+n+' 条。',k:'out',det:{out:'任务编号  '+no+'\n条数  '+n+'\n状态  '+state}}];
 const at=Date.now()-72e5,stop=record({id:'RUN-soluble',name:'突变体溶解度预测',source:'批量执行',batch:'b7',session:'example-task-stopped',state:'已停止',at,scope:'突变体清单，60 条',
  entries:Array.from({length:60},(_,i)=>({name:'MUT-'+String(i+1).padStart(2,'0'),version:'v1',status:i<22?'完成':'已停止',reason:'',records:null,...(i<22?{score:(.38+(i*37%50)/100).toFixed(2)}:{})}))});
 Object.assign(stop,{about:'预测 60 条突变体序列的溶解度',metric:'溶解度评分',started:at,ended:at+26e4});noticeReads[stop.id]='已停止';
 put('example-task-stopped','protein','蛋白质序列研究','突变体的溶解度筛选','请预测这 60 条突变体的溶解度。',{text:said,steps:step('突变体清单，60 条。',60,'溶解度预测',batchCode('b7'),'已停止'),cards:[card('reviewRun',{run:stop.id})]});
 const need=record({id:'RUN-matrix',name:'表达矩阵差异比较',source:'对话分析',session:'example-task-need',state:'待补充',at:Date.now()-18e5,scope:'对照组_matrix.csv',entries:[{name:'对照组_matrix.csv',version:'v1',status:'完成',records:null}]});
 Object.assign(need,{about:'比较两组细胞的基因表达矩阵，找出差异基因',need:'需要两份矩阵文件，目前已引用 1 份。'});noticeReads[need.id]='待补充';
 put('example-task-need','vcell','虚拟细胞','两组表达矩阵的差异','请比较这两组表达矩阵，找出差异基因。',{text:'目前只引用了一份矩阵文件，补充另一份后即可开始比较。',steps:[{n:'读取输入文件',d:'对照组_matrix.csv，1 份。',k:'ctx',det:{args:'来源  本地输入快照\n文件数  1'}}],cards:[card('reviewRun',{run:need.id})]});
}
}
// 旧版的三段病毒示例已换成新案例；没有追问过的去掉，追问过的留着。
for(const id of ['example-nexominer-mine','example-nexominer-struct','example-nexominer-recon'])if(SESSIONS.some(s=>s.id===id)&&(CONV[id]||[]).length<=2)forgetThread(id);
// 旧版本补建示例对话时会把同一个编号重复记进项目，侧栏因此出现几行相同的对话。
for(const g of chatGroups)g.members=[...new Set(g.members)];
save();keepChatGroups();
// 旧版本存下来的示例对话没有每一步的记录，换成新的；用户自己的对话不动。
const freshSteps={'example-seekbrain-turn':()=>sbTurnMessages()[1],'example-seekbrain-psg':()=>sbPsgMessages()[1],'example-linker':miniReply};
for(const s of SESSIONS.filter(s=>s.example))for(const m of CONV[s.id]||[]){
 if(m.role!=='ai'||m.cot?.steps?.some(x=>x.det)||m.steps?.some(x=>x.det))continue;
 const fresh=freshSteps[s.id]?.();
 // 用户在示例里继续追问得到的回答，不是示例本身，保持原样。
 if(fresh?m.text===fresh.text:exampleTraceSteps[s.id]&&CONV[s.id].indexOf(m)<=(exampleTraceSteps[s.id+'#3']||s.id==='example-weekly-literature'?3:1)){
  delete m.cot;delete m.steps;
  if(fresh?.cot)m.cot={...fresh.cot,open:false,set:1};else if(fresh?.steps)m.steps=fresh.steps;
 }
}
// 扰动预测跑完以后，回答要给出结论，不能停在「已提交」。
for(const m of CONV['example-virtual-cell-drug']||[]){
 const r=m.role==='ai'&&m.cards?.find(c=>c.t==='virtualCell')&&runs().find(r=>r.id===m.cards.find(c=>c.t==='virtualCell').run);
 if(r?.state!=='已完成'||!m.text.startsWith('我已引用'))continue;
 const mean=(d,group)=>cellStats(d,'IL7R',group).mean.toFixed(1),pair=group=>mean(tcellData,group)+' → '+mean(predictedTcells,group);
 m.text='预测完成。药物 A1 处理后，变化最明显的是 CD4 记忆 T 细胞里的 IL7R：平均表达 '+pair('CD4 memory')+'。\n\n另外两个亚型里，IL7R 基本不变：CD4 初始 T 细胞 '+pair('CD4 naive')+'，CD8 效应 T 细胞 '+pair('CD8 effector')+'。\n\n预测的 H5AD 文件包含 256 份表达谱和 8 个基因，和对照用同一套归一化尺度。数值为示意，不能代替实验验证。';
}
save();keepNow();
// 用户删掉的示例对话，启动时补建的这一份也去掉。
for(const id of runState.removedThreads||[])if(SESSIONS.some(s=>s.id===id))forgetThread(id);

// 旧版批次结果用编号当文件名，换成任务名称。
for(const r of runs())if(r.teachingMethod&&r.artifact?.file?.startsWith(r.id))r.artifact.file=r.name+r.artifact.file.slice(r.id.length);
// 任务只有一种，不再叫「批量任务」：旧存档里的名称、步骤名和回答换成新叫法，只换一次。
if(!runState.oneTask){
 runState.oneTask=true;
 const names={'同源序列批量检索':'同源序列检索','文件质量批量检查':'文件质量检查'},steps={'提交批量任务':'提交任务','核对批量输入':'核对输入文件'};
 for(const r of runs())if(names[r.name])r.name=names[r.name];
 for(const list of Object.values(CONV))for(const m of list||[])if(m.role==='ai'){
  for(const x of [...(m.steps||[]),...(m.cot?.steps||[])]){
   if(!steps[x.n]&&x.n!=='提交评分任务')continue;
   x.n=steps[x.n]||x.n;if(x.det?.out)x.det.out=x.det.out.replace(/^批次条目  /,'条目  ').replace(/^批次  /,'任务编号  ');
  }
  if(m.text)m.text=m.text.replace('我已把它们放进同一个批量评分任务，','我已提交评分任务，').replace('你可以在这里看进度，也可以从任务列表打开这个批次。','').replace(/^已提交 (\d+) 条任务，进度/,'已提交任务，共 $1 条，进度').replace(/^批次已加入队列/,'任务已加入队列');
 }
 const about={'RUN-b1':'对 R5 候选库的 240 条序列计算 ΔTm，结果写回候选库','RUN-b2':'对 Barnase 界面的 96 个位点各做一次结构预测','RUN-b3':'为 48 条序列各检索一次同源序列','RUN-b5':'预测 320 条 K562 扰动的表达变化，并与基线比较','RUN-promoter':'对启动子候选清单中的 4 条序列评分'};
 for(const [id,text] of Object.entries(about)){const r=getRun(id);if(r)r.about=text;}
 for(const [id,text] of Object.entries({'RUN-b1':'R5 候选库，240 条','RUN-b2':'界面位点清单，96 个','RUN-b3':'序列清单，48 条','RUN-b5':'K562 扰动清单，320 条'})){const r=getRun(id);if(r)r.scope=text;}
 // 示例任务的结果表要有数值：按条目序号算出固定的示意值。
 for(const [id,metric,low,span,digits] of [['RUN-b1','预测 ΔTm（℃）',-4.2,11.6,1],['RUN-b2','pLDDT',71,24,1],['RUN-b5','与基线的相关系数',.42,.46,2]]){
  const r=getRun(id);if(!r||r.metric)continue;
  r.metric=metric;r.entries.forEach((e,i)=>{if(e.status==='完成')e.score??=(low+span*((Math.sin(i*12.9898+id.length)*43758.5453%1+1)%1)).toFixed(digits);});
 }
 // 两条已结束的示例任务标为有新状态，任务图标上能看到角标。
 Object.assign(runState.taskNews||={},{'RUN-b2':'已完成','RUN-promoter':'失败'});
 save();keepNow();
}
