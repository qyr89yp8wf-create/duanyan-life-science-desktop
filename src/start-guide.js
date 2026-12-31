const startScenes=[
  {name:'分子与序列',tools:['protein','resist','darkvirome']},
  {name:'细胞与神经',tools:['vcell','sleep']},
  {name:'文献检索',tools:['lit']}
];
const startPrompts={
  protein:['解读血红蛋白功能','请解释 UniProt P69905 对应蛋白的功能。'],
  resist:['比较作物材料评分','请对比三份作物材料的分项评分和加权总分。'],
  darkvirome:['完整分析病毒样本','请分析样本 V350286944_L04_14，展示各阶段产物，并汇总最终结果。'],
  vcell:['预测 T 细胞扰动','用 T_cells_control.h5ad 预测药物 A1 扰动后的表达变化，比较 CD4 记忆 T 细胞的 IL7R 表达。'],
  sleep:['比较睡眠阶段','请根据已有的神经活动记录，比较不同睡眠阶段的统计结果。'],

  lit:['检索相关文献','请查找虚拟细胞扰动预测的相关文献，列出研究问题、数据和出处。'],
};
const moreStartPrompts={
  protein:['解读蛋白质序列','请解释这段蛋白质序列的功能，并说明判断依据。'],
  resist:['查看评分细则','请解释各项评分指标、权重和总分的计算方式。'],
  darkvirome:['分析不含 reads 的样本','样本 V350286944_L04_14 没有 reads，请只用组装序列和注释表分析，并列出最终交付。'],
  vcell:['比较表达分布','请比较药物 A1 扰动前后 CD4 记忆 T 细胞的 IL7R 表达分布，列出各区间占比。'],
  sleep:['解读神经活动图','请解读这份神经活动统计图，并说明各组之间的差异。'],

  lit:['按研究方法整理文献','请将相关文献按研究方法整理，并列出每篇论文的出处。'],
};
// 只在首页卡片里出现的示例问题，结果在 data-flow.js。
const extraPrompts={
  'protein/continue':['续写序列并查看结构','请用 hbb-seed-300nt.fasta 续写 3 条序列，每条新增 180 个碱基，并展示翻译后的氨基酸和三维结构。'],
  'protein/design':['设计钙结合微蛋白','设计一个全新的、热稳定性显著的微蛋白，在 70°C、pH 6.0–8.0 的条件下可逆地结合钙离子。'],
  'darkvirome/struct':['从原始 reads 开始分析','请从原始双端 reads 开始分析样本 SRR6051182，展示预处理和各阶段结果。'],
  'sleep/n1':['分析 N1 分期误差','该夜睡眠自动分期中，N1 的一致率为何偏低？请列出混淆矩阵。'],
  'resist/read':['逐位解读基因序列','请逐位解读 gene_fragment_840bp.fasta 中的基因序列。'],
  'resist/variant':['比较单碱基替换','请比较 reference_dna_444nt.fasta 第 6 位 G 替换为 A 前后，整条序列的评分变化。'],
  'resist/score':['为 DNA 片段评分','请为 gene_fragment_840bp.fasta 评分，仅需总分。']
};
const promptFor=id=>extraPrompts[id]||(id.includes('/')?moreStartPrompts:startPrompts)[id.split('/')[0]];
let startScene=0;
function startGuide(){
  const active=sceneTools.find(t=>S.useTools?.includes(t.name));
  if(active)startScene=startScenes.findIndex(g=>g.tools.includes(active.key));
  const scene=startScenes[startScene];
  const sceneButtons=startScenes.map((g,i)=>'<button type="button" data-rw="startScene" data-id="'+i+'" aria-pressed="'+(i===startScene)+'">'+toolIcon(g.tools[0])+g.name+'</button>').join('');
  const tools=scene.tools.map(k=>sceneTools.find(t=>t.key===k));
  const prompts=active?[[active.key,startPrompts[active.key]],[active.key+'/more',moreStartPrompts[active.key]]]:tools.map(t=>[t.key,startPrompts[t.key]]);
  return '<header class="start-greeting"><h1>今天想研究什么？</h1></header>'+
    '<nav class="start-scenes" aria-label="科研场景">'+sceneButtons+'</nav>'+
    '<div class="start-compose"><div class="start-row start-tools" role="group" aria-label="选择工具"><div>'+tools.map(t=>'<button type="button" data-rw="chooseTool" data-id="'+t.key+'" aria-pressed="'+(active?.key===t.key)+'">'+toolIcon(t.key)+toolNameMarkup(t)+'</button>').join('')+'</div></div>'+composer()+'</div>'+
    '<div class="start-row start-prompts" role="group" aria-label="快速开始"><div>'+prompts.map(([id,prompt])=>'<button type="button" data-rw="startPrompt" data-id="'+id+'"><span aria-hidden="true">↗</span>'+esc(prompt[0])+'</button>').join('')+'</div></div>';
}
actions.startPrompt=id=>{
  const [key]=id.split('/');
  setDraft(promptFor(id)[1]);
  const refs=runState.refs[sid()]||=[];
  const prior=refs.findIndex(r=>r.examplePrompt);
  if(prior!==-1)refs.splice(prior,1);
  if(key==='vcell'&&!refs.some(r=>r.id===virtualRef.id)){
    putRefs([{...tcellReference(),examplePrompt:true}]);
  }
  save();
  chooseSceneTool(key);
  const input=document.getElementById('ask');if(input){input.value=S.ask;input.focus();input.setSelectionRange(input.value.length,input.value.length);}
};
