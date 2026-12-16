// Prototype bundle metadata. Scene indices refer to detailScenarios or vcTasks.
const pluginParts={
 protein:[
  ['技能','蛋白质解读','区分单链和复合物的功能，标明注释依据。','本机','1.2.0',[0,3]],
  ['连接器','蛋白质资料库','按条目编号读取功能注释与结构出处。','云端','1.1.0',[0,3]],
  ['工具','候选对照','展示已有候选的约束、差异与排名。','云端','1.0.2',[1,2]],
  ['工具','FASTA 预览','展示文件中的记录名称、长度与格式提示。','本机','1.0.1',[1,3]]
 ],
 resist:[
  ['技能','序列报告解读','说明报告的计分口径和适用范围。','本机','1.1.0',[1,2,3]],
  ['工具','序列文件预览','展示输入与返回文件的记录和边界。','本机','1.0.1',[0,4]],
  ['工具','评分汇总','按材料汇总已有分项成绩、权重与排名。','云端','1.2.0',[1,2,3]],
  ['工具','索引查看','按记录编号定位结果文件中的特征条目。','本机','1.0.0',[4]]
 ],
 darkvirome:[
  ['技能','样本报告复核','区分报告中的已有结论和待核实事项。','本机','1.0.2',[0,1]],
  ['工具','报告校验','检查 JSON 字段完整性、重复记录与样本编号。','本机','1.1.0',[0]],
  ['工具','版本对照','并排展示历史报告的注释来源和复核备注。','本机','1.0.1',[1]]
 ],
 vcell:[
  ['技能','扰动结果解读','说明预测结果与实测对照的比较范围。','本机','1.2.0',[0,1]],
  ['工具','H5AD 预览','读取矩阵尺寸、细胞亚型与基因标识。','本机','1.1.0',[0,1]],
  ['工具','表达分布统计','按组汇总表达区间、细胞数和占比。','云端','1.0.2',[1]],


 ],
 sleep:[
  ['技能','行为记录解读','梳理实验分组、观测时间和统计口径。','本机','1.0.0',[0,1,2]],
  ['工具','试次汇总','按个体和刺激条件汇总试次表。','云端','1.1.0',[0]],
  ['工具','事件对齐','将信号与行为事件关联到同一时间轴。','云端','1.0.1',[1]],
  ['工具','分期统计','汇总各睡眠阶段的时长与有效记录数。','云端','1.0.0',[2]]
 ],
 lit:[
  ['子智能体','文献比较助手','按指定指标整理跨论文对照，并返回引用位置。','云端','1.0.0',[1]],
  ['技能','文献筛选','根据研究范围与纳入条件整理入选理由。','本机','1.1.0',[0]],
  ['连接器','文献索引','检索题录、摘要和原文链接。','云端','1.2.0',[0,1]],
  ['工具','引用核对','将比较结论对应到论文段落或图表。','本机','1.0.1',[1]]
 ],

};
const pluginQuestions={
 protein:['这条蛋白质有什么功能？','哪些候选符合给定要求？','候选与原始记录有哪些差异？','哪些记录需要单独复核？'],
 resist:['如何区分原始片段与新增部分？','不同记录的评分能否直接比较？','评分和已有注释是否一致？','总分由哪些分项构成？','如何按编号找到特征记录？'],
 darkvirome:['报告是否完整，有无重复项？','新版注释来自哪条记录？'],
 vcell:['预测与实测对照有何不同？','差异来自哪些表达区间？'],
 sleep:['不同试次的选择有何变化？','信号与行为事件能否对齐？','不同阶段的有效时长是多少？'],
 lit:['哪些论文符合纳入条件？','比较结论在原文哪里？'],

};
function pluginComponents(key){
 const parts=pluginParts[key];
 if(!parts?.length)return '';

 const types=['智能体','子智能体','技能','工具','连接器'].filter(type=>parts.some(p=>p[0]===type));
 const filters=['全部',...types].map(type=>{
   const count=type==='全部'?parts.length:parts.filter(p=>p[0]===type).length;
   return '<button type="button" data-part-filter="'+type+'" aria-pressed="'+(type==='全部')+'">'+type+' <span class="num">'+count+'</span></button>';
 }).join('');
 const rows=parts.map(([type,name,description,location,version,indices])=>{
   const links=indices.map(i=>btn(detailScenarios[key][i].name,'detailExample',String(i),'link')).join('');
   return '<details data-part-type="'+esc(type)+'"><summary><span class="part-name">'+esc(name)+'</span><span class="part-type">'+esc(type)+'</span><span class="part-desc">'+esc(description)+'</span><span class="part-location">'+esc(location)+'</span><span class="num">v'+esc(version)+'</span></summary>'+
    '<div class="part-scenes"><span>关联场景</span>'+links+'</div></details>';
 }).join('');
 return '<section class="plugin-components"><header><h2>所含组件</h2><div class="detail-switch" role="group" aria-label="按组件类型筛选">'+filters+'</div></header><div class="part-list">'+rows+'</div></section>';
}
document.addEventListener('click',e=>{
 const filter=e.target.closest('[data-part-filter]');
 if(!filter)return;
 const section=filter.closest('.plugin-components'),type=filter.dataset.partFilter;
 for(const b of section.querySelectorAll('[data-part-filter]'))b.setAttribute('aria-pressed',String(b===filter));
 for(const row of section.querySelectorAll('[data-part-type]'))row.hidden=type!=='全部'&&row.dataset.partType!==type;
});
