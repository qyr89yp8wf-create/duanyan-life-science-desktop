// 数据在对话、数据库和任务之间怎么走：对话里的文件进数据库、上传文件认领来源、示例问题给出对应结果。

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
const exampleReplies=[
 ['resist',startPrompts.resist[1],()=>{
  const r=makeFastaRun(sid(),'三份作物材料的评分对比');r.started=Date.now()-180000;fastaProgress(r);
  return {text:'三份示例材料里，材料 B 的加权总分最高，为 91 分；材料 A 82 分，材料 C 76 分。\n\nB 在四项里有三项领先：抗病表型匹配度 95、参考证据支持度 90、预测一致性 88。输入数据质量是 A 最高，为 90 分。\n\n分值是模拟结果，实际抗病效果还需要表型试验确认。',cards:[card('reviewRun',{run:r.id})]};
 }],
 ['resist',moreStartPrompts.resist[1],()=>({text:'评分有四项指标，每项满分 100：\n\n'+fastaRubric.map(d=>d.label+'，权重 '+d.weight+'%：'+d.meaning+'。').join('\n')+'\n\n总分是各项分数乘以权重后相加。以材料 A 为例：85×40% + 80×30% + 75×20% + 90×10% = 82 分。\n\n指标、权重和分值都是示例设定。',cards:[card('cropRubric')]})],
 ['darkvirome',startPrompts.darkvirome[1],()=>({text:'示例样本报告里有三项注释，来源各不相同。\n\n新颖度分层：63,938 个 vOTU 中，科级新 4,128 个，目级及以上新 311 个。来源是与 ICTV MSL40 最近参考的平均氨基酸一致度。\n\n功能注释：vOTU_00417 的核心区标为「推定 RdRp」，最高 TM-score 0.71，376–384 位有 GDD 基序。来源是与 PDB 和 AFDB 代表集的结构比对。\n\n检出结果：送检 195 条，首轮 163 条阳性，其余 32 条复核后改判为阳性。来源是 qPCR 回传表和引物覆盖度复核。',cards:[card('dvTiers'),card('dvStruct'),card('dvRecon')]})],
 ['darkvirome',moreStartPrompts.darkvirome[1],()=>({text:'我对照了送检清单和 qPCR 回传表，两份都是 195 条，按 votu_id 全部对得上，没有遗漏或重复。\n\n首轮判读有 163 条阳性，出处是回传表的 Ct 值。另外 32 条首轮阴性，引物覆盖度都低于 0.6，重设计引物后复测为阳性，出处是复核记录。\n\n改判的每一条都要能查到依据，明细在文件里。',cards:[card('dvRecon')]})],
 ['sleep',startPrompts.sleep[1],()=>{
  const m=sbPsgMessages()[1];
  return {...m,text:'五个睡眠阶段里，REM 的自动分期一致率最高，为 90.5%；N1 最低，为 63.0%；N3 为 67.4%。总体一致率 82.6%，Cohen κ 为 0.76。\n\nN1 的误判主要有两个去向：21% 判成 N2，11% 判成 W。N1 是清醒到浅睡的过渡阶段，人工评分也最容易在这里出现分歧。\n\n这些结果来自一夜、一个中心的示例记录，只比较了两名评分者一致的 912 个 epoch，不能直接推广到其他数据。'};
 }],
 ['sleep',moreStartPrompts.sleep[1],()=>sbTurnMessages()[1]],
 ['lit',startPrompts.lit[1],()=>({text:'找到 3 篇和虚拟细胞扰动预测直接相关的论文。\n\n'+papers.map((p,i)=>(i+1)+'. '+p.name+'\n研究问题：'+p.ask+'\n数据：'+p.data+'\n出处：'+p.by+'，'+doi(p)).join('\n\n')+'\n\n'+paperNote,cards:[card('litTable')]})],
 ['lit',moreStartPrompts.lit[1],()=>({text:'按研究方法，这 3 篇论文分成两类。\n\n隐空间模型：先把表达谱压缩到低维空间，再推算扰动后的位置。\n'+papers.filter(p=>p.kind==='隐空间模型').map(p=>'· '+p.name+'，'+p.by+'，'+doi(p)).join('\n')+'\n\n知识图谱模型：把基因之间的关系加进模型，用来预测没有做过实验的基因组合。\n'+papers.filter(p=>p.kind==='知识图谱模型').map(p=>'· '+p.name+'，'+p.by+'，'+doi(p)).join('\n')+'\n\n'+paperNote,cards:[card('litTable',{byMethod:true})]})],
 ['protein',promptFor('protein/continue')[1],()=>({text:seqTurn('example-seq-continue',0).text+'\n\n'+seqTurn('example-seq-continue',1).text,cards:[card('seqGrow'),card('seqProtein')]}),'hbb-seed-300nt.fasta'],
 ['darkvirome',promptFor('darkvirome/struct')[1],()=>dvStructMessages()[1]],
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
 if(found[3])convOf().at(-1).seqFile=found[3];
 push({role:'ai',usedTools:[toolOf(found[0])],...found[2]()});
 save();keepNow();render();
 document.querySelector('.desk-send')?.classList.add('just-sent');
};
// 安装版没有连接模型服务，照实说明，不让人反复检查网络。
const describeModelError=modelErr;
modelErr=function(error){
 return String(error?.message||error).startsWith('NET:')?'这个版本没有连接模型服务，暂时不能回答自由提问。可以从首页的示例问题开始，或引用文件后做质量检查和汇总。':describeModelError(error);
};

// 用户删掉的示例对话，启动时补建的这一份也去掉。
for(const id of runState.removedThreads||[])if(SESSIONS.some(s=>s.id===id))forgetThread(id);

// 旧版批次结果用编号当文件名，换成任务名称。
for(const r of runs())if(r.teachingMethod&&r.artifact?.file?.startsWith(r.id))r.artifact.file=r.name+r.artifact.file.slice(r.id.length);
