const sceneTools=[
  {key:'protein',expert:'蛋白质工具',zh:'蛋白质理解与设计',en:'Protein Analysis & Design',name:'蛋白质理解与设计',scene:'蛋白质',summary:'查看蛋白质功能解读，比较候选方案和已有实验记录。'},
  {key:'darkvirome',expert:'暗病毒工具',zh:'病毒暗物质挖掘',en:'NexoMiner',name:'NexoMiner',scene:'病毒暗物质',summary:'从测序样本中发现病毒序列，交付基因组、蛋白注释和 RdRp 位点。'},
  {key:'vcell',expert:'虚拟细胞工具',zh:'虚拟细胞',en:'Virtual Cell',name:'虚拟细胞',scene:'虚拟细胞',summary:'比较不同处理条件下的细胞扰动响应。'},
  {key:'resist',expert:'基因测序工具',zh:'基因序列分析',en:'CENO',name:'CENO',scene:'基因序列分析',summary:'查看作物候选变异的评分，关联基因注释与表型记录。'},
  {key:'sleep',expert:'脑机理工具',zh:'脑机理分析',en:'SeekBrain',name:'SeekBrain',scene:'脑机理',summary:'结合神经活动和行为记录，整理统计结果与证据图。'},
  {key:'lit',expert:'文献工具',zh:'文献检索',en:'Literature Search',name:'文献检索',summary:'围绕研究问题查找相关文献，并查看引用出处。'},
];
// 插件：把表格画成科研图。需要的列、计算和绘制在 desktop/charts.js。
const chartTools=[
  {key:'chart-volcano',zh:'火山图',en:'Volcano plot',group:'差异分析',match:/火山图|volcano/i,summary:'按倍数变化和显著性标出上调、下调基因。',needs:'基因名、log2FC、p 值或校正 p 值',returns:'上调和下调基因数、最显著的基因'},
  {key:'chart-heatmap',zh:'表达热图',en:'Heatmap',group:'表达矩阵',match:/热图|heat ?map/i,summary:'比较多个样本的表达水平，相似的基因相邻排列。',needs:'一列基因名，两列以上样本数值',returns:'按行标准化和聚类后的表达矩阵'},
  {key:'chart-embed',zh:'降维散点图',en:'UMAP / t-SNE / PCA',group:'单细胞',match:/降维|散点图|umap|t-?sne|\bpca\b/i,summary:'按已有的二维坐标展示细胞分群。',needs:'横坐标、纵坐标，分群可选',returns:'各分群的细胞数和位置'},
  {key:'chart-box',zh:'箱线图',en:'Box / violin plot',group:'分组比较',match:/箱线图|箱形图|小提琴图|box ?plot|violin/i,summary:'比较各组数值的分布，可切换为小提琴图。',needs:'一列分组、一列数值；或每列一组数值',returns:'各组的样本数、中位数和四分位数'},
  {key:'chart-line',zh:'折线图',en:'Line plot',group:'时间与剂量',match:/折线图|时间曲线|剂量曲线|line ?(?:plot|chart)/i,summary:'展示指标随时间或剂量的变化，重复测量取均值并绘制误差线。',needs:'横坐标、数值，分组可选',returns:'各组在每个点的均值和误差'},
  {key:'chart-enrich',zh:'富集气泡图',en:'Enrichment dot plot',group:'功能富集',match:/富集|气泡图|bubble|dot ?plot/i,summary:'展示 GO、KEGG 等富集结果中最显著的通路。',needs:'通路名、p 值、基因数，基因比例可选',returns:'按显著性排序的通路'},
  {key:'chart-survival',zh:'生存曲线',en:'Kaplan–Meier curve',group:'临床随访',match:/生存曲线|生存分析|kaplan|\bkm\b/i,summary:'估计各组的生存率，并进行 log-rank 检验。',needs:'随访时间、结局（1 为发生，0 为删失），分组可选',returns:'中位生存时间、检验结果和风险人数'},
  {key:'chart-logo',zh:'序列标识图',en:'Sequence logo',group:'序列保守性',match:/序列标识|标识图|motif|logo/i,summary:'展示一组等长序列在每个位置的保守程度。',needs:'FASTA，或一列等长的 DNA、RNA、蛋白质序列',returns:'每个位置的碱基或氨基酸比例'}
];
for(const t of chartTools)t.name=t.zh;
const everyTool=[...sceneTools,...chartTools];
const isChart=key=>String(key).startsWith('chart-');
const disabledPlugins=new Set(LS.get('disabled_plugins',[]));
const pluginEnabled=key=>!disabledPlugins.has(key);
// 工具、插件、技能共用的启用开关。
function availabilitySwitch(key,name,on,plugin=false){
  const label=on?'停用':'启用',safe=v=>esc(v).replace(/"/g,'&quot;');
  const attrs=plugin?'data-rw="togglePlugin" data-id="'+safe(key)+'"':'data-sk="toggle" data-key="'+safe(key)+'"';
  return '<button type="button" class="skill-switch" role="switch" aria-checked="'+on+'" '+attrs+' aria-label="'+safe(label+name)+'" data-tooltip="'+label+'"></button>';
}
function pluginAction(key,style){
  const button=btn('添加到对话','useChart',key,style);
  return pluginEnabled(key)?button:button.replace('<button ','<button disabled ');
}
S.useTools=(S.useTools||[]).filter(name=>!['数据库检索','外部数据库检索','虚拟细胞评测','证据链检索','eviden','Evidence Search'].includes(name));
function resolveSceneTool(value){
  if(typeof value==='object'&&value?.zh)return value;
  // 旧记录里的「蛋白质专家」和现在的「蛋白质工具」是同一个。
  const named=typeof value==='string'?value.replace(/专家$/,'工具'):value;
  return everyTool.find(t=>t.name===value||t.key===value||t.zh===value||t.en===value||t.expert&&t.expert===named);
}
function toolDisplayName(value){
  const t=resolveSceneTool(value);
  return t?t.expert||t.zh:(value?.name||value);
}
function toolNameMarkup(value){return esc(toolDisplayName(value)||'');}
// 学科归属用于目录展示，对话中的场景路由仍使用工具 key。
const toolTaxonomy={
  protein:{
    group:'生物工程',category:'8. 生物工程与生物制造',path:['蛋白质与酶工程'],
    cross:['1. 分子与细胞生物学 → 生物化学与结构生物学'],
    reason:'同一工具覆盖功能解读、按需求设计和已有蛋白改造，整体归入蛋白质工程。仅就功能解读而言，也涉及生物化学与结构生物学。'
  },
  sleep:{
    group:'神经与行为科学',category:'3. 生理学、神经科学与行为',path:['神经科学'],label:'脑机理（SeekBrain）',
    cross:['3. 行为与认知科学','9. 生物统计与实验设计'],
    reason:'研究神经活动、脑区或神经环路与行为的关系，并通过统计分析检验这些关系。'
  },
  resist:{
    group:'遗传与基因组学',category:'2. 遗传学、基因组学与发育生物学',path:['基因组学与表观遗传学','功能基因组学'],label:'抗病基因簇（CENO）',
    cross:['9. 生物信息学与计算生物学','7. 作物科学（面向作物抗病育种时）'],
    reason:'CENO 分析 DNA 序列和变异效应。按当前能力归入功能基因组学；按作物抗病育种的应用场景建目录时，可归入作物科学。'
  },
  darkvirome:{
    group:'微生物与病毒学',category:'4. 微生物学、病毒学与免疫学',path:['病毒学'],label:'病毒暗物质挖掘（NexoMiner）',
    cross:['5. 分类与系统发育','9. 生物信息学与计算生物学'],
    reason:'研究对象是病毒，研究报告包含候选序列及其注释、评分和分类信息。'
  },
  vcell:{
    group:'计算与组学',category:'9. 计算、组学与实验方法',path:['系统生物学与生物物理学'],
    cross:['1. 分子与细胞生物学 → 细胞生物学'],
    reason:'用模型预测细胞对扰动的响应，并用留出数据评测预测效果，核心任务属于系统生物学建模。'
  }
};
const toolPaths={
  auto:'<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 15v5m-2.5-2.5h5"/>',
  tool:'<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"/>',
  protein:'<path d="M6 17c0-5 10-4 10-9 0-4-7-4-7 0s10 6 10 10c0 3-5 4-7 1"/><circle cx="6" cy="18" r="2"/>',
  darkvirome:'<circle cx="10" cy="10" r="6"/><path d="m14.5 14.5 5 5M7 11l2-3 2 3 2-2"/>',
  vcell:'<path d="M20 11c1 5-2 9-7 9s-10-2-10-7S8 3 12 3s7 3 8 8z"/><circle cx="12" cy="12" r="3"/>',
  resist:'<path d="M6 3c0 7 12 11 12 18M18 3c0 7-12 11-12 18M7 5h10M9 8h6M9 16h6M7 19h10"/>',
  sleep:'<path d="M10 5C8 2 5 4 5 7c-3 1-3 5-1 7-1 4 3 7 6 4m4-13c2-3 5-1 5 2 3 1 3 5 1 7 1 4-3 7-6 4M10 5v13m4-13v13M2 12h4l2-3m14 3h-4l-2 3"/>',
  lit:'<path d="M3 5c4-1 6-1 9 1 3-2 5-2 9-1v13c-4-1-6-1-9 1-3-2-5-2-9-1zM12 6v13"/>',
  database:'<ellipse cx="10" cy="5" rx="7" ry="2.5"/><path d="M3 5v10c0 1.5 3 2.5 6 2.5M17 5v3M3 10c0 1.5 3.2 2.5 7 2.5"/><circle cx="16" cy="15" r="3.5"/><path d="m18.5 17.5 3 3"/>',
  model:'<path d="m12 3 8 4.5v9l-8 4.5-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"/>',
  'chart-volcano':'<path d="M4 4v16h16"/><path d="M12 16.5v.1M10.5 14v.1m3.2.4v.1M8 9.5v.1M7.5 6v.1m8.8 3.4v.1M17.5 6v.1"/>',
  'chart-heatmap':'<rect x="4" y="4" width="16" height="16" rx="1.5"/><path d="M4 9.3h16M4 14.7h16M9.3 4v16M14.7 4v16"/>',
  'chart-embed':'<g fill="currentColor" stroke="none"><circle cx="7" cy="5.5" r="2.05"/><circle cx="4.5" cy="9.5" r="2.05"/><circle cx="9.5" cy="9.5" r="2.05"/><circle cx="17" cy="8" r="2.05"/><circle cx="20" cy="11.5" r="2.05"/><circle cx="15.5" cy="12" r="2.05"/><circle cx="9" cy="16.5" r="2.05"/><circle cx="13" cy="18.5" r="2.05"/><circle cx="8" cy="20.5" r="2.05"/></g>',
  'chart-any':'<path d="M4 4v16h16M8.5 16v-4M13 16V8M17.5 16v-6"/>',
  'skill-unique':'<path d="M4 6h16M4 12h7M4 18h7M15 13l5 5M20 13l-5 5"/>',
  'skill-check':'<path d="m4 6.5 1.6 1.6L8.5 5M4 13l1.6 1.6 2.9-3.1M12 7h8M12 13.5h8M12 19.5h8M4.5 19.5h3"/>',
  'skill-table':'<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M3.5 10h17M10 10v9"/>',
  'skill-any':'<path d="M12 3.5 19.5 7.5v9L12 20.5 4.5 16.5v-9z"/><path d="m9 12 2 2 4-4"/>',
  'chart-box':'<path d="M7 4v3m0 8v5M17 4v5m0 6v5M4 7h6v8H4zm10 2h6v6h-6zM4 11.5h6m4 1h6"/>',
  'chart-line':'<path d="M4 4v16h16"/><path d="m7.5 15 3.5-5 3.5 2.5L20 6"/>',
  'chart-enrich':'<path d="M4 4v16h16"/><circle cx="9" cy="15" r="1.5"/><circle cx="12.5" cy="10.5" r="2"/><circle cx="17" cy="6.5" r="2.5"/>',
  'chart-survival':'<path d="M4 4v16h16"/><path d="M4 6h5v4h4v4h4v3h3"/>',
  'chart-logo':'<path d="M4 20h16M4.5 17 8 5l3.5 12M5.8 13h4.4M14.5 9.5h5M17 9.5V17"/>',
  down:'<path d="m6 9 6 6 6-6"/>'
};
function toolIcon(key){
  return '<svg class="rw-tool-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+toolPaths[key]+'</svg>';
}
function chooseSceneTool(key){
  if(!pluginEnabled(key))return;
  const tool=everyTool.find(t=>t.key===key);
  S.useTools=(S.useTools||[]).filter(name=>!everyTool.some(t=>t.name===name));
  if(tool)S.useTools.push(tool.name);
  MV_EXPERT=tool?.scene?tool.key:null;
  if(S.route==='chat')render();else go('chat');
  document.getElementById('ask')?.focus();
}
function scenePicker(){
  const active=everyTool.find(t=>S.useTools?.includes(t.name))?.key||'auto';
  const chips=(S.useTools||[]).map(name=>{
    const label=esc(name),shown=esc(toolDisplayName(name));
    return '<span class="rw-chosen-tool"><span class="rw-tool-name" title="'+esc(toolDisplayName(name))+'">'+toolNameMarkup(name)+'</span>'+
      '<button type="button" data-rmtool="'+label+'" aria-label="移除 '+shown+'" title="移除工具">'+
      '<svg aria-hidden="true" viewBox="0 0 16 16"><path d="m4 4 8 8m0-8-8 8"/></svg></button></span>';
  }).join('');
  const rows=everyTool.filter(t=>pluginEnabled(t.key)).map(t=>
    '<button type="button" data-rw="chooseTool" data-id="'+t.key+'" aria-pressed="'+(active===t.key)+'">'+toolIcon(t.key)+'<span>'+toolNameMarkup(t)+'</span></button>').join('');
  return '<span class="rw-picker"><button type="button" class="rw-picker-toggle" aria-controls="rw-tool-choices" aria-expanded="false" aria-label="选择工具">'+toolIcon('tool')+'</button>'+
    '<span popover="manual" id="rw-tool-choices" role="group" aria-label="工具设置">'+rows+'</span></span>'+
    (chips?'<span class="rw-chosen-tools">'+chips+'</span>':'');
}
function installScenePicker(){
  function open(button,focus){
    const panel=button.nextElementSibling;
    if(!panel.matches(':popover-open'))panel.showPopover();
    const rect=button.getBoundingClientRect();
    // 先选放得下的一侧，再按这一侧的空间定高度，菜单不会盖住按钮。
    const above=rect.top-13,below=innerHeight-rect.bottom-13;
    panel.style.setProperty('--picker-space',Math.max(above,below)+'px');
    const h=panel.offsetHeight,down=below>=above||h<=below;
    const top=down?rect.bottom+5:Math.max(8,rect.top-h-5);
    panel.style.top=top+'px';panel.style.left=Math.max(8,Math.min(rect.left,innerWidth-panel.offsetWidth-8))+'px';
    button.setAttribute('aria-expanded','true');
    panel.ontoggle=()=>button.setAttribute('aria-expanded',String(panel.matches(':popover-open')));
    if(focus){
      const current=panel.querySelector('[aria-pressed="true"]')||panel.querySelector('button');
      current?.focus({preventScroll:true});
      if(current&&panel.querySelector('.skill-options'))current.scrollIntoView({block:'nearest'});
    }
  }
  document.addEventListener('click',e=>{
    const button=e.target.closest('.rw-picker-toggle');
    if(button){const panel=button.nextElementSibling;if(panel.matches(':popover-open'))panel.hidePopover();else open(button,e.detail===0)}
  });
  function dismissOutside(e){
    if(!e.target.closest?.('.rw-picker'))document.querySelector('#rw-tool-choices:popover-open')?.hidePopover();
  }
  document.addEventListener('pointerdown',dismissOutside,true);
  document.addEventListener('focusin',dismissOutside);
  document.addEventListener('scroll',e=>{
    const panel=document.querySelector('#rw-tool-choices:popover-open');
    if(panel&&!panel.contains(e.target))open(panel.previousElementSibling,false);
  },true);
  window.addEventListener('resize',()=>document.querySelector('#rw-tool-choices:popover-open')?.hidePopover());
  document.addEventListener('keydown',e=>{
    const panel=document.querySelector('#rw-tool-choices:popover-open');
    if(!panel)return;
    if(e.key==='Escape'){
      const focused=panel.contains(document.activeElement);
      e.preventDefault();panel.hidePopover();if(focused)panel.previousElementSibling.focus();return;
    }
    if(e.target===panel.previousElementSibling&&['ArrowDown','ArrowUp'].includes(e.key)){
      e.preventDefault();open(e.target,true);return;
    }
    if(!panel.contains(e.target))return;
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault();const rows=[...panel.querySelectorAll('button')];
      rows[(rows.indexOf(e.target)+(e.key==='ArrowDown'?1:-1)+rows.length)%rows.length].focus();
    }
  });
}
installScenePicker();
function replyToolNames(message){
  const steps=(message.cot?.steps||[]).filter(step=>step.k==='tool'&&step.st==='ok');
  const names=new Set([...(message.usedTools||[]),...(message.usedSkills||[]),...steps.map(step=>step.n)].map(toolDisplayName).filter(Boolean));
  // Older saved replies can identify their tool only through the output card.
  for(const card of message.cards||[]){
    if(card.t==='proteinReply'||card.t==='miniDesign')names.add(toolDisplayName('protein'));
    if(card.t==='dnaContinuation')names.add(toolDisplayName('resist'));
    if(card.t==='reviewRun'){
      const run=getRun(card.run);
      if(run?.largeFasta)names.add(toolDisplayName(run.tool||'resist'));
    }
  }
  return names;
}

// 一步可以只写一行（名称|说明），也可以带上这一步留下的记录。
window.stepOf=line=>typeof line==='string'?{n:line.split('|')[0],d:line.split('|')[1]}:{...line};
const exampleTraceSteps={
  'example-scanpy-pbmc':[
    {n:'打开数据文件',d:'读取细胞索引与基因索引。',k:'ctx',det:{
      args:'文件  10x_pbmc68k_reduced.h5ad\n读取方式  只读',
      code:'import scanpy as sc\n\nadata = sc.read_h5ad("10x_pbmc68k_reduced.h5ad")\nprint(adata.shape)',
      out:'(700, 765)'}},
    {n:'核对坐标',d:'检查已有 UMAP 坐标是否与 700 个细胞逐行对应。',k:'calc',det:{
      code:'xy = adata.obsm["X_umap"]\nprint(xy.shape, xy.shape[0] == adata.n_obs)',
      out:'(700, 2) True'}},
    {n:'汇总细胞类型',d:'按 bulk_labels 分组计数，计算各组占总数的比例。',k:'calc',det:{
      code:'counts = adata.obs["bulk_labels"].value_counts()\nprint(len(counts), counts.sum())\nprint(counts.head(3))\nprint((counts / counts.sum()).round(3).head(1))',
      out:'10 700\nDendritic         240\nCD14+ Monocyte    129\nCD19+ B            95\nDendritic    0.343'}},
    {n:'绘制分布',d:'按细胞类型着色并关联图例。',k:'out',det:{
      path:'plots/umap.py',
      diff:'--- a/plots/umap.py\n+++ b/plots/umap.py\n@@ -1,2 +1,6 @@\n import scanpy as sc\n-sc.pl.umap(data)\n+sc.pl.umap(\n+    adata,\n+    color="bulk_labels",\n+    legend_loc="right margin",\n+)',
      out:'已更新 plots/umap.py · +5 −1\n细胞类型分布_UMAP_bulk_labels.png'}}],
  'example-skill-install':[
    {n:'定位技能目录',d:'读取本地目录中的 SKILL.md。',k:'ctx',det:{
      args:'目录  D:\\Research\\Skills\\paper-notes',
      out:'找到 SKILL.md'}},
    {n:'检查技能信息',d:'核对 paper-notes 名称与技能说明。',k:'check',det:{
      args:'名称  paper-notes\n入口  SKILL.md'}},
    {n:'登记技能',d:'更新本地技能列表与启用状态。',k:'out',det:{
      out:'已登记 paper-notes · 状态 已启用'}}],
  'example-hemoglobin':[
    {n:'解析 UniProt 链接',d:'从链接提取 P69905，定位人血红蛋白 α 亚基条目。',k:'ctx',det:{
      args:'链接  https://www.uniprot.org/uniprotkb/P69905/entry\n登录号  P69905'}},
    {n:'读取功能注释',d:'核对蛋白名称、血红素结合与氧运输注释。',k:'search',det:{
      out:'蛋白名称  Hemoglobin subunit alpha\n基因  HBA1、HBA2\n长度  142 aa\n配体  heme（每条链 1 个）\n功能注释  oxygen transport、oxygen binding'}},
    {n:'整理功能解读',d:'分别说明单条 α 链和完整血红蛋白的作用。',k:'out',det:{
      think:'问的是「这条蛋白质」的功能。单条 α 链结合一个血红素，但协同结合氧、缓冲 pH 这些性质属于 α₂β₂ 四聚体。两层要分开讲，不能混成一句。'}}],
  'example-pasted-protein':[
    {n:'读取粘贴序列',d:'清理空白并确认氨基酸序列边界。',k:'ctx',det:{
      code:'seq = "".join(pasted.split())\nprint(len(seq), seq[:10], seq[-5:])',
      out:'142 MVLSPADKTN VSTVLTSKYR'}},
    {n:'比对参考条目',d:'与人血红蛋白 α 链记录核对，保留序列匹配依据。',k:'search',det:{
      out:'最佳匹配  P69905 · Hemoglobin subunit alpha\n一致度  142 / 142（100%）\n差异位点  无'}},
    {n:'整理注释',d:'结合匹配结果解释氧结合功能。',k:'out',det:{
      think:'序列完全匹配，功能可以直接引用该条目；成熟链为 141 aa，粘贴的 142 aa 含起始甲硫氨酸，这一点要写明。'}}],
  'example-linker':[
    {n:'整理设计要求',d:'从提问提取长度、用途和交付格式。',k:'ctx',det:{
      args:'长度  65–85 aa\n条件  70°C · pH 6.0–8.0\n结合位点  两个类 EF-hand\n禁用残基  Met\n交付  一维序列 + 位点标注'}},
    {n:'读取候选结果',d:'核对示例候选的序列长度与组成。',k:'calc',det:{
      code:'print(len(seq))\nprint(sorted(set(seq)))\nprint("M" in seq)',
      out:'72\n[\'A\', \'G\', \'L\', \'N\', \'Q\', \'S\', \'T\', \'V\']\nFalse'}},
    {n:'整理交付文件',d:'将候选记录与对应的 FASTA 文件关联。',k:'out',det:{
      out:'模拟蛋白质序列.fasta · 1 条 · 72 aa\nCa²⁺ 位点标注  19–24、49–54',
      think:'这条序列是用来示范输出格式的，折叠、钙结合和 70°C 稳定性都没有验证过，回答里要说清楚。'}}],
  'example-seq-score':[
    {n:'读取序列文件',d:'gene_fragment_840bp.fasta，1 条记录，840 bp。',k:'ctx',det:{
      args:'文件  gene_fragment_840bp.fasta\n记录数  1\n长度  840 bp'}},
    {n:'校验碱基',d:'只含 A、C、G、T。',k:'check',det:{
      code:'print(set(seq) <= set("ACGT"), len(seq))',
      out:'True 840'}},
    {n:'计算整体评分',d:'第 2–840 位取平均，−1.4002 nats/base。',k:'calc',det:{
      code:'# 第 1 位没有前文，不参与评分\nnll = [-math.log(p[i][seq[i]]) for i in range(1, len(seq))]\nprint(len(nll), -sum(nll) / len(nll))',
      out:'839 -1.4002'}}],
  'example-seq-read':[
    {n:'读取序列文件',d:'gene_fragment_840bp.fasta，1 条记录，840 bp。',k:'ctx',det:{
      code:'print(len(seq))\nprint(round((seq.count("G") + seq.count("C")) / len(seq) * 100, 2))',
      out:'840\n50.48'}},
    {n:'计算逐位预测',d:'为第 2–840 位给出四种碱基的概率。',k:'calc',det:{
      out:'参与位数  839\n每位输出  P(A)、P(C)、P(G)、P(T)\n最高负对数似然  第 10 位 A · 2.7905 nats'}},
    {n:'换算两项指标',d:'得到负对数似然和信息量。',k:'calc',det:{
      code:'nll  = -math.log(q[base])\ninfo = 2 - entropy(q)   # bits，四种碱基等概率时为 0',
      out:'整体评分  -1.4002 nats/base\n四种碱基等概率时  -1.3863 nats/base'}},
    {n:'写出结果',d:'生成 PDF 报告和 CSV 表格。',k:'out',det:{
      out:'逐位解读报告.pdf · 3 页\n逐位解读_840bp.csv · 840 行 × 8 列'}}],
  'example-seq-variant':[
    {n:'读取参考序列',d:'reference_dna_444nt.fasta，444 bp。',k:'ctx',det:{
      args:'文件  reference_dna_444nt.fasta\n长度  444 bp'}},
    {n:'核对替换位置',d:'第 6 位原碱基为 G，与提问一致。',k:'check',det:{
      code:'print(seq[5])\nalt = seq[:5] + "A" + seq[6:]\nprint(sum(a != b for a, b in zip(seq, alt)))',
      out:'G\n1'}},
    {n:'分别评分',d:'参考序列和 G6A 使用相同设置。',k:'calc',det:{
      out:'参考序列  -1.195333 nats/base\nG6A       -1.199935 nats/base'}},
    {n:'计算分差',d:'−1.199935 减 −1.195333，得 −0.004602。',k:'calc',det:{
      code:'print(round(-1.199935 - (-1.195333), 6))',
      out:'-0.004602'}}],
  'example-seq-continue':[
    {n:'读取输入序列',d:'hbb-seed-300nt.fasta，300 bp。',k:'ctx',det:{
      args:'文件  hbb-seed-300nt.fasta\n长度  300 bp\n要求  续写 3 条，每条新增 180 bp'}},
    {n:'生成候选',d:'续写 3 条，每条新增 180 bp。',k:'calc',det:{
      out:'候选 1  新增 180 bp\n候选 2  新增 180 bp\n候选 3  新增 180 bp'}},
    {n:'拼接完整序列',d:'输入加新增，每条 480 bp。',k:'out',det:{
      code:'for k, tail in enumerate(generated, 1):\n    full = seed + tail\n    print(k, len(full), full[:300] == seed)',
      out:'1 480 True\n2 480 True\n3 480 True'}}],
  'example-seq-continue#3':[
    {n:'读取 3 条完整序列',d:'沿用上一步的续写结果。',k:'ctx',det:{
      args:'来源  上一轮的续写结果\n条数  3\n长度  各 480 bp'}},
    {n:'翻译氨基酸',d:'从第 51 位的 ATG 起，每条 143 个氨基酸。',k:'calc',det:{
      code:'start = full.index("ATG", 40) + 1\nprint(start)\naa = translate(full[start - 1:])\nprint(len(aa), aa[:20])',
      out:'51\n143 MVHLTPEEKSAVTALWGKVN'}},
    {n:'预测三维结构',d:'为 3 条蛋白序列给出结构和 pLDDT。',k:'out',det:{
      out:'候选 1  平均 pLDDT 86.4\n候选 2  平均 pLDDT 91.0\n候选 3  平均 pLDDT 89.2\n第 84 位 D  对应核酸第 300–302 位'}}],
  'example-continuation':[
    {n:'读取输入片段',d:'校验粘贴序列的字符与长度。',k:'ctx',det:{
      code:'print(len(seq), set(seq) <= set("ACGT"))',
      out:'100 True'}},
    {n:'读取续写结果',d:'区分原始输入和示例返回的 100 bp。',k:'calc',det:{
      code:'motif = seq[:20]\nprint(motif, seq == motif * 5)',
      out:'AGTCCGATCACTGATAGCCT True',
      think:'输入是 20 bp 串联重复。按这个规律外推只是规律外推，不是测到的下游序列，回答里要说明。'}},
    {n:'生成 FASTA',d:'核对输出记录和下载文件。',k:'out',det:{
      out:'DNA_continuation_100bp.fasta · 1 条 · 100 bp'}}],
  'example-batch-score':[
    {n:'核对批量输入',d:'读取三个 FASTA 文件的名称和大小，合计 518 MB。',k:'ctx',det:{
      args:'作物材料_A.fasta  168 MB\n作物材料_B.fasta  214 MB\n作物材料_C.fasta  136 MB\n合计  518 MB'}},
    {n:'提交评分任务',d:'为每个文件建立评分条目并加入同一任务。',k:'out',det:{
      out:'批次条目  3\n状态  运行中'}},
    {n:'返回执行进度',d:'关联任务详情，显示已提交文件的处理状态。',k:'out',det:{
      out:'进度可在对话里的任务卡片或「工作台」查看。'}}],
  'example-completed-fasta':[
    {n:'读取任务产物',d:'核对三个文件的完成状态和评分记录。',k:'ctx',det:{
      out:'作物材料_A.fasta  完成\n作物材料_B.fasta  完成\n作物材料_C.fasta  完成'}},
    {n:'汇总评分',d:'按材料对齐各项评分与总分。',k:'calc',det:{
      code:'weights = [40, 30, 20, 10]   # 四项指标的权重（%）\nfor name, s in scores.items():\n    print(name, s, round(sum(v * w for v, w in zip(s, weights)) / 100, 1))',
      out:'作物材料_A [85, 80, 75, 90] 82.0\n作物材料_B [95, 90, 88, 84] 91.0\n作物材料_C [70, 78, 80, 86] 76.0'}},
    {n:'生成结果排名',d:'按总分降序排列，关联原始文件和任务记录。',k:'out',det:{
      out:'1  材料 B  91\n2  材料 A  82\n3  材料 C  76\n第一名领先第二名 9 分',
      think:'分值来自模拟评分，实际抗病效果要靠表型数据确认，结论里要留这句。'}}],
  'example-virtual-cell-drug':[
    {n:'读取对照数据',d:'从资料库引用的 H5AD 读取表达矩阵和细胞亚型。',k:'ctx',det:{
      args:'输入  T_cells_control.h5ad · 资料库 · v1',
      code:'adata = read_h5ad("T_cells_control.h5ad")\nprint(adata.shape)\nprint(adata.obs["cell_type"].value_counts().to_dict())',
      out:"(256, 8)\n{'CD4 memory': 100, 'CD4 naive': 88, 'CD8 effector': 68}"}},
    {n:'执行扰动预测',d:'将药物 A1 作为预测条件，生成 256 个细胞的预测表达谱。',k:'calc',det:{
      args:'扰动条件  drug_A1\n细胞数  256\n基因  CD3D、CD3E、IL7R、CCR7、CD8A、NKG7、GZMK、LTB'}},
    {n:'比较组内表达',d:'在相同尺度上统计 IL7R 平均表达和各表达区间的占比。',k:'calc',det:{
      code:'sub = lambda d: d[d.obs["cell_type"] == "CD4 memory"][:, "IL7R"].X\nprint(round(sub(control).mean(), 1), round(sub(pred).mean(), 1))',
      out:'1.5 2.7'}},
    {n:'写出预测文件',d:'返回 H5AD，关联矩阵预览及细胞分布图。',k:'out',det:{
      out:'T_cells_drug_A1_predicted.h5ad · 256 × 8 · 66.8 KB'}}],
  'example-weekly-literature':[
    {n:'确认检索范围',d:'记录单细胞多组学、空间定位和肿瘤免疫微环境，排除纯算法评测。',k:'ctx',det:{
      args:'核心主题  单细胞多组学在肿瘤免疫微环境中的应用\n重点关注  空间定位与细胞互作\n排除内容  纯算法评测\n用途  方法跟踪'}},
    {n:'登记每周计划',d:'采用北京时间每周一 09:00，首期回看七天。',k:'out',det:{
      args:'执行周期  每周一 09:00\n时区  Asia/Shanghai\n首期窗口  过去 7 天\n之后窗口  上次成功截止时间往前重叠 1 天'}},
    {n:'整理首期周报',d:'按示例摘要快照核对日期和历史收录情况，标明来源覆盖限制。',k:'out',det:{
      out:'窗口  2026-12-14 至 2026-12-21（北京时间）\n本周新研究  0 条\n更新研究  0 条\n补充发现  1 条',
      think:'这一期用的是本地摘要快照，没有逐库检索，也没有往期周报可比。覆盖缺口要写进周报，不能让人误以为是全网检索的结果。'}}]
};
window.exampleProcess=function(message,thread){
  const names=replyToolNames(message);
  const example=SESSIONS.find(s=>s.example&&CONV[s.id]===thread);
  if(!message.cot){
    const id=Object.keys(exampleTraceSteps).find(key=>CONV[key]===thread);
    const clarification=id==='example-weekly-literature'&&thread.indexOf(message)===1;
    if(!clarification&&!names.size&&!example)return '';
    const lines=clarification?['检查检索模板|核心主题、重点关注和排除项仍含占位符。','请求补充范围|等待用户确认主题和运行时间。']:(exampleTraceSteps[id+'#'+thread.indexOf(message)]||exampleTraceSteps[id]||[]);
    message.cot={t:'cot',id:uid('cot'),open:!!lines.length,steps:lines.map((line,i)=>
      ({k:i===0?'ctx':i===lines.length-1?'out':'exec',...stepOf(line)}))};
  }
  // Merge recorded calls at render time. Reopening a thread must not grow its stored trace.
  const trace=message.cot,steps=trace.steps||[];
  for(const step of steps)if(step.k==='tool'||step.k==='skill')names.delete(toolDisplayName(step.n));
  const calls=Array.from(names,n=>({k:message.usedSkills?.includes(n)||message.cards?.some(c=>c.t==='scanpyMap'&&n==='Scanpy')?'skill':'tool',n}));
  const first=steps.findIndex(step=>step.k!=='ctx'&&step.k!=='think');
  const at=first<0?steps.length:first;
  let records=[...steps.slice(0,at),...calls,...steps.slice(at)];
  const model=steps.find(s=>s.det&&!s.det.code&&['calc','exec','tool'].includes(s.k))||steps.find((s,i)=>i&&s.det);
  if(calls.length&&model){
    const line=(calls.some(c=>c.k==='tool')?'工具  ':'技能  ')+calls.map(c=>c.n).join('、');
    records=steps.map(s=>s===model&&!/^(插件|工具|专家|技能)  /.test(s.det.args||'')?{...s,k:s.det.code||s.k==='out'?s.k:'tool',det:{...s.det,args:line+(s.det.args?'\n'+s.det.args:'')}}:s);
  }
  if(example&&steps.length===0&&exampleTraceSteps[example.id]){
    records=[...calls,...exampleTraceSteps[example.id].map(stepOf)];
  }else if(example&&steps.length===0){
    records=[{n:'读取输入',d:example.title},...calls,{n:'整理结果',d:message.text?.slice(0,160)}];
  }
  if(!example&&!records.some(s=>s.code||s.diff||s.command))return cardHTML({...trace,steps:records,running:!!message._live});
  const operations=[];
  const displaySteps=records.map((step,i)=>{
    if(Array.isArray(step))return step;
    const n=step.n||step[0]||'处理',ms=step.ms??null;
    const status=step.st==='err'?'失败':step.st==='skip'?'跳过':ms==null?'':(ms/1000).toFixed(2)+' s';
    const io=(step.io||[]).filter(Array.isArray).map(pair=>pair.join('：'));
    const desc=step.d||step[1]||'';
    const last=i===records.length-1;
    const det=step.det||{};
    let op;
    if(step.command||step.code||step.diff){
      op={kind:step.diff?'文件修改':'终端执行',title:step.path||n,code:step.diff||step.code||step.command,output:step.output||io.join('\n'),diff:!!step.diff,exit:step.exitCode};
    }else if(det.diff){
      op={kind:'文件修改',title:det.path||n,code:det.diff,output:det.out||'',diff:true};
    }else if(example&&step.st!=='skip'&&last&&records.length>2&&!records.some(s=>s.det&&s.det.diff)){
      // 这一轮没有写出别的文件时，把回答本身记进分析记录。
      const file='reports/'+example.id.replace(/^example-/,'')+'.md';
      const summary=String(message.text||desc||n).split('\n').filter(Boolean).flatMap(x=>['',x]);
      op={kind:'文件修改',title:file,diff:true,output:'已更新 '+file+' · +'+summary.length+' −1',
        code:['--- a/'+file,'+++ b/'+file,'@@ -1,2 +1,'+(summary.length+1)+' @@',' # '+example.title,'-状态：整理中',...summary.map(x=>'+'+x)].join('\n')};
    }
    if(!op)return ms==null?step:{...step,ms};
    operations.push({...op,status});
    const wrote=op.diff?{wrote:op.title}:{};
    return ms==null?{...step,...wrote}:{...step,...wrote,ms};
  });
  return cardHTML({...trace,steps:displaySteps,running:!!message._live})+(operations.length?
    '<template class="step-data">'+esc(JSON.stringify(operations))+'</template>':'');
};
