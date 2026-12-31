/* 病毒暗物质挖掘。
   上半部分的卡片只给旧存档用：用户在旧示例里追问过的对话还会用到，新的对话不再产生。
   下半部分是现在的三段示例：完整分析、不含 reads、原始 reads。产出文件的内容和预览在 desktop/virome-view.js。 */


/* ── 流水线漏斗 ───────────────────────────────────────────────
   五段的单位不一样（文库 / 基因组 / vOTU / 蛋白 / 蛋白家族），
   所以不画成一个量的漏斗，画成分段的流水线，每段标自己的单位。
   硬把它们画成同一个漏斗会让人以为蛋白是从 vOTU 里「漏」出来的。 */
const dvStages=[
 ['宿主文库',91870,'个','5,653 个宿主物种的宏转录组','平均每个文库判出 4.2 条病毒基因组'],
 ['病毒基因组',381715,'条','组装 + 病毒序列判定后保留','按 90% aa identity，平均 6.0 条并成 1 个 vOTU'],
 ['vOTU',63938,'个','按 90% aa identity 聚类到种级','每个 vOTU 的代表序列平均预测出 36.9 个蛋白'],
 ['蛋白',2360333,'个','从 vOTU 代表序列预测','平均 3.7 个蛋白归进同一个家族'],
 ['蛋白家族',639737,'个','蛋白聚类，No-hit 的那批在这一层','']
];
/* 这里原来画了五根条，长度按平方根缩放，底下再写一句「不能横着比」。
   一张不让比较的条形图没有存在理由——读者第一眼就会去比。
   五段的单位本来就不同（文库 / 条 / vOTU / 蛋白 / 家族），
   真正能比的是段与段之间的收敛比，所以把它写在连接处，条形去掉。 */
CARD.dvFunnel=()=>
  '<div class="kard-h"><strong class="t-md">挖掘流水线</strong>'+
  '<span class="grow"></span><span class="t-xs mut2">NexoMiner 材料规模</span></div>'+
  '<div class="kard-b dv-funnel">'+dvStages.map(([n,v,u,d,r],i)=>
   '<div class="dv-stage"><span class="dv-n"><strong>'+esc(n)+'</strong><span>'+esc(d)+'</span></span>'+
   '<span class="dv-v num">'+v.toLocaleString()+'</span><span class="dv-u">'+esc(u)+'</span></div>'+
   (r?'<div class="dv-link"><span class="dv-rule" aria-hidden="true"></span>'+esc(r)+'</div>':'')).join('')+
  '</div>';

/* ── 新颖度分层 ─────────────────────────────────────────────── */
const dvTiers=[['已知种',21470],['种级新',29850],['属级新',8179],['科级新',4128],['目级及以上新',311]];
CARD.dvTiers=()=>{
  const total=dvTiers.reduce((s,t)=>s+t[1],0),max=Math.max(...dvTiers.map(t=>t[1]));
  return '<div class="kard-h"><strong class="t-md">新颖度分层</strong>'+
    '<span class="grow"></span><span class="t-xs mut2">参照 ICTV MSL40</span></div>'+
    '<div class="kard-b"><div class="bv-bars">'+dvTiers.map(([n,v])=>
     '<div class="bv-bar"><span class="n">'+esc(n)+'</span><span class="t"><i style="width:'+
     (v/max*100).toFixed(1)+'%"></i></span><span class="v num">'+v.toLocaleString()+'</span>'+
     '<span class="p num">'+(v/total*100).toFixed(1)+'%</span></div>').join('')+'</div>'+
    hint('判据是与 ICTV MSL40 最近参考的平均氨基酸一致度。科级及以上的 4,439 个需要人工复核，请导出后在外部完成。')+
    '</div>';
};

/* ── 系统发育树 ───────────────────────────────────────────────
   只画 RdRp 这一支的拓扑，让人看出新的那几个 vOTU 挂在哪里。
   拓扑是示例数据，分支长度不代表进化距离，所以不画标尺。 */
const dvTree=[
 {d:0,y:0,n:'Riboviria',k:'ref'},
 {d:1,y:1,n:'Picornavirales',k:'ref'},
 {d:2,y:2,n:'Picornaviridae（ICTV）',k:'ref'},
 {d:2,y:3,n:'vOTU_00418 · 属级新',k:'new'},
 {d:1,y:4,n:'Lenarviricota',k:'ref'},
 {d:2,y:5,n:'Narnaviridae（ICTV）',k:'ref'},
 {d:2,y:6,n:'vOTU_01902 · 科级新',k:'new'},
 {d:1,y:7,n:'未定科支系',k:'open'},
 {d:2,y:8,n:'vOTU_00417 · 科级新',k:'new'},
 {d:2,y:9,n:'vOTU_07311 · 目级及以上新',k:'new'}
];
CARD.dvTree=()=>{
  const W=760,rowH=30,H=dvTree.length*rowH+30,colW=150;
  const nodes=dvTree.map(n=>{
    const x=24+n.d*colW,y=22+n.y*rowH;
    return '<g class="dv-node is-'+n.k+'"><line x1="'+(x-colW+8)+'" y1="'+y+'" x2="'+x+'" y2="'+y+'"/>'+
      '<circle cx="'+x+'" cy="'+y+'" r="4"/>'+
      '<text x="'+(x+10)+'" y="'+(y+4)+'">'+esc(n.n)+'</text></g>';
  }).join('');
  const spines=[[24,22,22+7*rowH],[24+colW,22+rowH,22+3*rowH],[24+colW,22+4*rowH,22+6*rowH],[24+colW,22+7*rowH,22+9*rowH]]
    .map(([x,y1,y2])=>'<line class="dv-spine" x1="'+x+'" y1="'+y1+'" x2="'+x+'" y2="'+y2+'"/>').join('');
  return '<div class="kard-h"><strong class="t-md">RdRp 支系位置</strong>'+
    '<span class="grow"></span><span class="t-xs mut2">拓扑为示例数据</span></div>'+
    '<div class="kard-b"><div class="dv-tree"><svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="新 vOTU 在 RdRp 系统发育树上的位置">'+
    '<title>新 vOTU 挂在树上的位置</title>'+spines+nodes+'</svg></div>'+
    hint('分支长度不代表进化距离，这里只表示拓扑归属。vOTU_07311 挂在一个没有 ICTV 参考的支系下，所以它的层级定到目级及以上。')+
    '</div>';
};

/* ── 召回率对照 ───────────────────────────────────────────────
   这个方向的「达标」是和最强基线比，不是和一个绝对数比。
   基线出处必须露出来——来历不明的基线比没有基线更糟。 */
CARD.dvRecall=()=>{
  const rows=[['本次流水线',71.2,'ok'],['最强基线',59.4,'ref'],['仅序列筛（不补结构）',52.8,'low']];
  return '<div class="kard-h"><strong class="t-md">召回率对照</strong>'+
    '<span class="grow"></span><span class="t-xs mut2">同一套标注集</span></div>'+
    '<div class="kard-b"><div class="bv-bars">'+rows.map(([n,v,k])=>
     '<div class="bv-bar is-'+k+'"><span class="n">'+esc(n)+'</span>'+
     '<span class="t"><i style="width:'+v+'%"></i><em class="sb-ref" style="left:59.4%"></em></span>'+
     '<span class="v num">'+v.toFixed(1)+'%</span>'+
     '<span class="p num">'+(k==='ref'?'基线':(v-59.4>0?'+':'')+(v-59.4).toFixed(1))+'</span></div>').join('')+'</div>'+
    hint('基线 59.4% 来自病毒暗物质挖掘（NexoMiner）材料。本次 71.2% 和第三行 52.8% 是示例数据——差值说明结构比对补发散序列这一步值多少。')+
    '</div>';
};

/* ── 结构看板 ───────────────────────────────────────────────── */
const dvHits=[
 ['7XKQ_A','RNA 依赖的 RNA 聚合酶 · Picornaviridae',0.71,2.1,'核心折叠一致，motif C 的 GDD 对上'],
 ['6I2H_A','RdRp · Narnaviridae',0.64,2.8,'拇指域偏短，掌心域一致'],
 ['5A22_B','RdRp · Totiviridae',0.58,3.4,'仅掌心域一致'],
 ['3OL6_A','反转录酶',0.41,5.2,'只在 motif A 附近局部相似，不足以定功能']];
CARD.dvStruct=()=>'<div class="kard-h"><strong class="t-md">结构比对看板</strong>'+
  '<span class="grow"></span><span class="t-xs mut2">vOTU_00417 · No-hit 家族</span></div>'+
  '<div class="kard-b dv-struct">'+
  '<div class="dv-plddt"><span class="sb-cap">预测置信度 pLDDT</span>'+
  /* 原来这张图只有「100」和「30」两个游离的数字，没有坐标轴、没有刻度，
     曲线还被 Math.min(97,…) 削平成一条直线。补上 50 / 70 / 90 三条刻度，
     70 那条是判低置信的阈值，单独画成虚线并标出来——这张图的全部意义
     就是「哪一段能用」，阈值不画出来等于没画。 */
  (()=>{const W=560,H=124,L=34,R=10,T=10,B=22,rnd=bvRand(7),pts=[];
    const N=604,lo=30,hi=100;
    const y=v=>T+(hi-v)/(hi-lo)*(H-T-B);
    const x=t=>L+t*(W-L-R);
    const ss=(e,a0,b0)=>{const u=Math.max(0,Math.min(1,(e-a0)/(b0-a0)));return u*u*(3-2*u)};
    for(let i=0;i<=160;i++){
      const t=i/160,edge=Math.min(t,1-t)*2;
      const v=36+56*ss(edge,.08,.42)+(rnd()-0.5)*7;
      pts.push(x(t).toFixed(1)+','+y(Math.max(lo,Math.min(hi,v))).toFixed(1));
    }
    const ticks=[50,90].map(v=>'<line class="bv-grid" x1="'+L+'" y1="'+y(v).toFixed(1)+'" x2="'+(W-R)+'" y2="'+y(v).toFixed(1)+'"/>'+
      '<text class="bv-unit" x="'+(L-6)+'" y="'+(y(v)+3.5).toFixed(1)+'" text-anchor="end">'+v+'</text>').join('');
    const xt=[[1,0],[200,200/N],[400,400/N],[604,1]].map(([lab,t])=>
      '<text class="bv-unit" x="'+x(t).toFixed(1)+'" y="'+(H-7)+'" text-anchor="'+(t===0?'start':t===1?'end':'middle')+'">'+lab+'</text>').join('');
    return '<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="沿残基的预测置信度曲线，阈值 70">'+
      '<title>pLDDT 沿残基分布</title>'+
      '<rect class="dv-band" x="'+L+'" y="'+y(70).toFixed(1)+'" width="'+(W-L-R)+'" height="'+(y(lo)-y(70)).toFixed(1)+'"/>'+
      ticks+
      '<line class="dv-thr" x1="'+L+'" y1="'+y(70).toFixed(1)+'" x2="'+(W-R)+'" y2="'+y(70).toFixed(1)+'"/>'+
      '<text class="dv-thr-t" x="'+(L-6)+'" y="'+(y(70)+3.5).toFixed(1)+'" text-anchor="end">70</text>'+
      '<polyline class="dv-plddt-l" points="'+pts.join(' ')+'"/>'+
      '<line class="bv-ax" x1="'+L+'" y1="'+T+'" x2="'+L+'" y2="'+y(lo).toFixed(1)+'"/>'+
      '<line class="bv-ax" x1="'+L+'" y1="'+y(lo).toFixed(1)+'" x2="'+(W-R)+'" y2="'+y(lo).toFixed(1)+'"/>'+
      xt+'</svg>';})()+
  hint('横轴是残基编号。虚线 70 以下为低置信区，集中在 N 端 1–46 和 C 端 571–604；比对只用核心区 201–468。')+'</div>'+
  table(['参考结构','注释','TM-score','RMSD (Å)','判断'],
    dvHits.map(([id,ann,tm,rms,note])=>tr(['<code>'+esc(id)+'</code>',esc(ann),
      '<b class="num'+(tm>=0.5?' dv-ok':' dv-weak')+'">'+tm.toFixed(2)+'</b>',
      '<span class="num">'+rms.toFixed(1)+'</span>',esc(note)])))+
  hint('TM-score ≥ 0.5 才算折叠相同。最后一条 0.41 达不到这条线，所以它不写进结论，只记为局部相似。')+
  '</div>';

/* ── 对账视图 ─────────────────────────────────────────────────
   送检清单和回传结果要逐条对上。改判过的那几条必须单独看得见——
   「阴性」改成「阳性」是整条线上最贵的一次判断。 */
const dvRecon=[['送检',195],['首轮阳性',163],['首轮阴性',32],['复核改判为阳性',32],['最终阳性',195]];
CARD.dvRecon=()=>{
  const max=195;
  return '<div class="kard-h"><strong class="t-md">送检对账</strong>'+
    '<span class="grow"></span><span class="t-xs mut2">RT-qPCR 回传</span></div>'+
    '<div class="kard-b"><div class="bv-bars">'+dvRecon.map(([n,v])=>
     '<div class="bv-bar'+(n.includes('改判')?' is-flip':'')+'"><span class="n">'+esc(n)+'</span>'+
     '<span class="t"><i style="width:'+(v/max*100).toFixed(1)+'%"></i></span>'+
     '<span class="v num">'+v+'</span><span class="p num">'+(v/max*100).toFixed(1)+'%</span></div>').join('')+'</div>'+
    table(['vOTU','引物','首轮 Ct','首轮判读','复核','最终'],[
      tr(['<code>vOTU_00417</code>','P-0417-F/R','<span class="num">24.8</span>','阳性','—','阳性']),
      tr(['<code>vOTU_01902</code>','P-1902-F/R','<span class="bv-na">未出</span>','阴性','引物错配 3 处，重设计后 Ct 31.4','<span class="bv-flip">阳性（改判）</span>']),
      tr(['<code>vOTU_07311</code>','P-7311-F/R','<span class="bv-na">未出</span>','阴性','覆盖度 0.42，重设计后 Ct 33.9','<span class="bv-flip">阳性（改判）</span>']),
      tr(['<code>vOTU_02884</code>','P-2884-F/R','<span class="num">29.6</span>','阳性','—','阳性'])])+
    hint('32 条首轮阴性全部改判为假阴性，改判依据逐条记在表里。改判后精确率 100%——这个 100% 的前提是改判成立，所以依据必须能点开看。')+
    '</div>';
};

/* ── 三段示例对话 ─────────────────────────────────────────── */
const dvSize=n=>n>=1e9?(n/1e9).toFixed(1)+' GB':(n/1e6).toFixed(1)+' MB';
const dvInputs=name=>viromeData.cases[name].inputs;
const dvStep=(k,n,d,out,ms,more)=>({k,n,d,...(ms?{ms}:{}),det:{out,...more}});
const dvPhases={
 full:()=>[
  dvStep('tool','候选发现','候选序列表共 27 条记录。','候选序列  27 条\n节段组  5 组\nV350286944_L04_14_results.json · 候选序列表\n文库组成.png · 3,845 条组装序列的来源',25957),
  dvStep('tool','组装与节段配对','27 条组装序列均有覆盖率和平均深度记录。','组装序列  27 条\n配对成功的节段组  2 组，共 6 条序列\nV350286944_L04_14.json · 组装序列表\n节段组装_2张.zip · 2 个节段组',628214),
  dvStep('tool','蛋白功能注释','共 28 条蛋白记录，20 条已注释，8 条无命中。','蛋白  28 条\n有注释命中  20 条\n无命中  8 条\nprotein_annotation_status.tsv · 蛋白注释表\n蛋白结构域_28张.zip · 每条蛋白一张',68085),
  dvStep('check','分类、新颖性与完整度评估','共 23 条完整度评估记录，10 条 RdRp 分类与新颖性记录。','完整  1 条\n部分完整  13 条\n未确定  9 条\ncompleteness.tsv · 完整度评估表\nrdrp_labels.jsonl · RdRp 分类与新颖性表',46143),
  dvStep('out','最终结果','8 条基因组记录、12 条组装序列和 8 个 RdRp 位点。','genomes.jsonl · 基因组，8 条\ncontigs.jsonl · 序列与蛋白注释，12 条\nrdrps.jsonl · RdRp 位点，8 条\nORF与蛋白结构域_8张.zip · 每个基因组一张')],
 noreads:()=>[
  dvStep('tool','候选发现','候选序列表共 27 条记录。','候选序列  27 条\nV350286944_L04_14_results.json · 候选序列表\n文库组成.png · 3,845 条组装序列的来源'),
  dvStep('tool','组装与节段配对','共 27 条组装序列，本次未提供 reads。','组装序列  27 条\n读段覆盖率  —\n平均深度  —\nV350286944_L04_14.json · 组装序列表\n节段组装_2张.zip · 2 个节段组'),
  dvStep('tool','蛋白功能注释','共 28 条蛋白记录，20 条已注释，8 条无命中。','蛋白  28 条\n有注释命中  20 条\n无命中  8 条\nprotein_annotation_status.tsv · 蛋白注释表\n蛋白结构域_28张.zip · 每条蛋白一张'),
  dvStep('check','分类、新颖性与完整度评估','共 23 条完整度评估记录，10 条 RdRp 分类与新颖性记录。','completeness.tsv · 完整度评估表\nrdrp_labels.jsonl · RdRp 分类与新颖性表'),
  dvStep('out','最终结果','8 条基因组记录、12 条组装序列和 8 个 RdRp 位点。','genomes.jsonl · 基因组，8 条\ncontigs.jsonl · 序列与蛋白注释，12 条\nrdrps.jsonl · RdRp 位点，8 条\nORF与蛋白结构域_8张.zip · 每个基因组一张')],
 raw:()=>[
  dvStep('tool','输入预处理','质控后保留 24,541,204 对读段，组装得到 41,915 条序列。','原始读段  27,824,118 对\n质控后读段  24,541,204 对\n全量组装序列  41,915 条\nDIAMOND 命中  70,178 行\npreparation_manifest.json · 预处理结果',9850220),
  dvStep('tool','候选发现','候选序列表共 60 条记录。','候选序列  60 条\nSRR6051182_1_results.json · 候选序列表\n文库组成.png · 41,915 条组装序列的来源'),
  dvStep('tool','组装与节段配对','共 63 条映射，对应 57 条组装序列，本次未附覆盖率和平均深度。','映射  63 条\n组装序列  57 条\nSRR6051182_1.json · 组装序列表\nsegment_demo.json · 节段配对表\n节段组装.png · 节段组示意'),
  dvStep('tool','蛋白功能注释','共 65 条蛋白记录，31 条有标准 InterPro 命中。','蛋白  65 条\n有标准 InterPro 命中  31 条\nannotation_status.tsv · 蛋白注释表\n蛋白结构域_65张.zip · 每条蛋白一张'),
  dvStep('check','分类、新颖性与完整度评估','共 60 条完整度评估记录，33 条 RdRp 分类与新颖性记录。','completeness.tsv · 完整度评估表\nrdrp_labels.jsonl · RdRp 分类与新颖性表'),
  dvStep('out','最终结果','3 条基因组记录、3 条组装序列和 3 个 RdRp 位点。','genomes.jsonl · 基因组，3 条\ncontigs.jsonl · 序列与蛋白注释，3 条\nrdrps.jsonl · RdRp 位点，3 条\nORF与蛋白结构域_3张.zip · 每个基因组一张')]
};
const dvCases={
 full:{title:'病毒样本完整分析',ask:()=>startPrompts.darkvirome[1],
  text:'样本 V350286944_L04_14 已完成分析，最终交付 8 个基因组、12 条组装序列和 8 个 RdRp 位点。\n\n完整度为「完整」的有 1 个：Orthonairovirus nairobiense（Nairoviridae），由 3 个节段组成，长 18,635 nt。另有 Uukuvirus dabieshanense（Phenuiviridae），由 3 条序列组成，长 8,715 nt，评估为部分完整。\n\n其余 6 个没有匹配到参考物种：1 个归入 Hepeviridae，1 个未匹配到参考科，4 个的 RdRp 不足 200 个氨基酸，未做分类评估。'},
 noreads:{title:'不含 reads 的样本分析',ask:()=>moreStartPrompts.darkvirome[1],
  text:'样本 V350286944_L04_14 已完成分析，最终交付 8 个基因组、12 条组装序列和 8 个 RdRp 位点。\n\n本次没有提供 reads，组装序列没有覆盖率和平均深度，读段支持未验证。\n\n候选发现、蛋白注释和完整度评估的明细为示例数据，已在对应文件中标出。'},
 raw:{title:'从原始 reads 分析样本',ask:()=>promptFor('darkvirome/struct')[1],
  text:'样本 SRR6051182 已完成预处理和各阶段分析。质控后保留 24,541,204 对读段，组装得到 41,915 条序列，其中 60 条进入候选序列表；65 条蛋白里，31 条有标准 InterPro 命中。\n\n最终结果列出 3 个基因组、3 条组装序列和 3 个 RdRp 位点。完整度评估和最终结果为示例数据，序列用 N 和 X 占位，不能用于分析。'}
};
function dvMessages(name){
 const c=dvCases[name],read=dvStep('ctx','读取输入文件',dvInputs(name).length+' 个文件',dvInputs(name).map(([file,label,bytes])=>file+' · '+label+'，'+dvSize(bytes)).join('\n'));
 return [{role:'me',text:c.ask(),virome:name},{role:'ai',cot:{t:'cot',id:uid('cot'),open:true,steps:[read,...dvPhases[name]()]},text:c.text,usedTools:['病毒暗物质挖掘'],virome:name,cards:[]}];
}

function dvRestore(){
  if(!window.viromeData)return;
  let changed=false;
  let group=chatGroups.find(g=>g.name==='病毒暗物质');
  if(!group){group={id:uid('group'),name:'病毒暗物质',members:[],folded:false};chatGroups.unshift(group);changed=true;}
  for(const name of ['raw','noreads','full']){
    const id='example-virome-'+name;
    if(!SESSIONS.some(s=>s.id===id)){SESSIONS.unshift({id,title:dvCases[name].title,at:nowStamp(),example:true});changed=true;}
    if(!(CONV[id]||[]).length){CONV[id]=dvMessages(name);changed=true;}
    // 只在第一次放进分组，用户移走以后不再放回。
    if(!runState.viromeSeeded&&!group.members.includes(id)){group.members.unshift(id);changed=true;}
    MV_DIR[id]='darkvirome';
  }
  runState.viromeSeeded=true;
  if(changed){LS.set('chat_groups',chatGroups);save();keepNow();}
}
dvRestore();
