const detailImages={"p1.jpg": {"author": "Rohit Sharma", "license": "CC BY 4.0", "page": "https://commons.wikimedia.org/wiki/File:Lysozyme_Protein_Crystal_in_Hanging-Drop_Crystallization.jpg", "title": "Lysozyme Protein Crystal in Hanging-Drop Crystallization.jpg"}, "d1.jpg": {"author": "National Institute of Allergy and Infectious Diseases (NIAID)", "license": "CC BY 2.0", "page": "https://commons.wikimedia.org/wiki/File:Colorized_transmission_electron_micrograph_of_monkeypox_virus_particles_(green).jpg", "title": "Colorized transmission electron micrograph of monkeypox virus particles (green).jpg"}, "v2.jpg": {"author": "DrBib", "license": "CC BY 4.0", "page": "https://commons.wikimedia.org/wiki/File:DAPI-stained_nuclei_of_HeLa_cells.jpg", "title": "DAPI-stained nuclei of HeLa cells.jpg"}, "s3.jpg": {"author": "Laurens R. Krol", "license": "CC BY 4.0", "page": "https://commons.wikimedia.org/wiki/File:Brain-computer_interface_experiment.jpg", "title": "Brain-computer interface experiment.jpg"}, "r1.jpg": {"author": "Dietmar Rabich", "license": "CC BY-SA 4.0", "page": "https://commons.wikimedia.org/wiki/File:D%C3%BClmen,_Kirchspiel,_Dernekamp,_Getreide_bei_Sonnenaufgang_--_2021_--_8812.jpg", "title": "Dülmen, Kirchspiel, Dernekamp, Getreide bei Sonnenaufgang -- 2021 -- 8812.jpg"}};
const toolDetailContent={
  protein:{
    photo:'p1.jpg',alt:'悬滴结晶中的溶菌酶晶体',
    overview:'从编号或序列解读蛋白质功能，按需求设计候选，或以已有蛋白为起点比较定向改造方案。',
  },
  resist:{
    photo:'r1.jpg',alt:'田间作物材料',
    overview:'基因序列分析支持续写、特征提取、序列评分和变异评分。批量处理材料时，可按文件查看分项得分及汇总排名。',
  },
  darkvirome:{
    photo:'d1.jpg',alt:'病毒颗粒的着色透射电镜图',
    overview:'用于阅读和复核已有样本报告。围绕一条候选记录，可以查看报告列出的注释、证据来源和不确定项，也可以比较不同批次的记录。',
  },
  vcell:{
    photo:'v2.jpg',alt:'荧光染色的细胞核',
    overview:'查看细胞扰动预测结果，比较处理前后的表达分布。',
  },
  sleep:{
    photo:'s3.jpg',alt:'脑机接口实验场景',
    overview:'围绕脑区、神经活动和行为之间的关系，整理实验记录，按时间或分组比较信号，并将统计结果关联到原始片段。',
  },
  lit:{
    facts:['文献主题','细胞扰动、预测模型、评测方法'],
    overview:'从研究问题出发定位论文，按研究对象、数据来源和方法整理结果，再通过引用查看原文。',
  },

};
// The scene index, input/output table and conversation selector share these records.
function detailScene(name,input,output,turns){return {name,input,output,turns};}
function researcher(text,source=''){return {role:'me',text,source};}
function agentReply(text,headers=[],rows=[]){return {role:'ai',text,headers,rows};}
const detailScenarios={
  protein:[
    detailScene('功能理解','蛋白质编号或氨基酸序列','功能解读与序列依据',[
      researcher('这条是人血红蛋白 α 链。我想在组会上解释它为什么能参与运氧。能把单条 α 链的作用和整个血红蛋白的作用分开讲吗？','UniProt · P69905'),
      agentReply('一条 α 链参与形成一个容纳血红素的口袋。氧分子结合在血红素中心的铁上。成人主要的血红蛋白由两条 α 链和两条 β 链组成，四个亚基各带一个血红素，所以一个四聚体最多可以结合四个氧分子。\n讲协同结合时，可以把镜头从口袋拉回整个四聚体。一个亚基结合氧以后，亚基间的构象变化会影响其他位点的亲和力。'),
      researcher('条目写的是 142 aa，我手里的成熟链却只有 141 aa。是我漏了一个位点吗？'),
      agentReply('两个长度对应不同的序列边界。条目保留了翻译起始的甲硫氨酸，成熟 α 链去掉了这个残基。你的示意图可以标成「成熟链 141 aa」；如果沿用条目的位点编号，再注明编号依据。')
    ]),
    detailScene('候选设计','用途、长度与组成约束','候选序列与 FASTA',[
      researcher('给课堂上的双结构域模型配一段连接肽。两个结构域之间只留了 12 个残基的位置，想让学生直接从序列看出甘氨酸和丝氨酸的重复。给一条就够了。'),
      agentReply('我选了一段可以按 5 + 5 + 2 拆读的序列。前两段都是 GGGGS，末尾再接 GS，便于学生边读边核对长度。',['候选','氨基酸序列','长度'],[['LNK-01','GGGGSGGGGSGS','12 aa']]),
      researcher('课件里我想写“这段连接肽让两个结构域保持活性”，现在有依据吗？'),
      agentReply('目前能核对的是组成：9 个 G、3 个 S，符合你给的长度和重复模式。两个结构域连接后的活性还没有测量。课件可以写「为展示富含 G/S 的连接区而设计」，序列页用 LNK-01.fasta 与课件编号对应。')
    ]),
    detailScene('定向改造','父候选、目标和须保留的约束','候选排名、变化位点与父序列对照',[
      researcher('沿用刚才的 LNK-01，长度固定 12 aa。我想增加丝氨酸，同时保留原候选作对照。给我两个改法，标出哪几位变了。','LNK-01 · v1'),
      agentReply('我保留了原来的三个 S，在原为 G 的位置增加 S。位点从 1 开始计数，按 S 的数量排列。',['候选','序列','相对父序列','S 数'],[['改造 A','GGSGSGGSGSGS','第 3、8 位 G→S','5/12'],['改造 B','GGGSSGGGGSGS','第 4 位 G→S','4/12'],['父候选','GGGGSGGGGSGS','原序列','3/12']]),
      researcher('如果这节课只演示一次替换的影响，该留哪一个？'),
      agentReply('留改造 B 和父候选。两条等长，只有第 4 位不同，学生可以直接算出 S 占比从 25% 变为约 33%。这个排序依据是序列组成，构象和功能还需要独立测量。')
    ]),
    detailScene('批量解读','含多条记录的 FASTA','逐条结果与输入问题清单',[
      researcher('这份课件里有三条候选。能读的先统计组成，有问题的保留编号，我晚点回头改。','linkers.fasta · 3 条记录'),
      agentReply('LNK-A 和 LNK-B 都是 12 aa。LNK-C 的第 3 位是问号，无法判断是哪一种残基。我先把这一行列出来，避免把它当成 G 计数。'),
      researcher('可以，先给前两条的结果。'),
      agentReply('两条有效记录已经按输入编号对齐。等你确认 LNK-C 的原始字符后，可以单独补这一条。',['输入','G 个数','S 个数','结果'],[['LNK-A','9','3','完成'],['LNK-B','7','5','完成'],['LNK-C','—','—','第 3 位待核对']])
    ])
  ],
  resist:[
    detailScene('序列续写','起始 DNA 与期望新增长度','续写边界、完整或新增段 FASTA',[
      researcher('这是教学用的串联重复片段，前 100 bp 已经给你了。按这个模式续写后 100 bp，导出的文件里只放新增段，我还要用原片段做练习。','教学重复片段 · 100 bp'),
      agentReply('输入可以完整拆成五个 20 bp 的重复单元。按同一周期延伸五次，新增 100 bp。拼接预览里的第 101 位是续写起点，下载的 DNA_continuation_100bp.fasta 只包含新增段。'),
      researcher('我还有三个 12 bp 的窗口，每个只想补 8 bp。合并导出后怎么找回每条的边界？'),
      agentReply('按 WIN-A、WIN-B、WIN-C 保留三条 FASTA 记录。完整版本每条 20 bp，第 13 位起是新增段；仅新增段的版本每条 8 bp，编号相同。两份文件都可以按编号和原始窗口对齐。')
    ]),
    detailScene('候选序列评分','候选窗口、统一评分设置','逐条似然、有效长度和失败记录',[
      researcher('这三个作物窗口都是 12 bp。我要在同一模型下比较，请把真正参与打分的长度也写出来，避免误读总分。','candidate_windows.tsv · 3 条'),
      agentReply('按同一设置取每个被评分碱基的平均对数似然。没有加入起始标记，每个窗口有 11 个位置参与评分。前两条已完成，WIN-C 首次执行超时。'),
      researcher('只重试 C，前两条分数保留。把最终顺序给我。'),
      agentReply('补齐后顺序是 A、B、C。这个顺序描述模型在相同设置下对序列的偏好，抗病表型要另查同一材料的观测记录。',['窗口','参与评分','平均对数似然'],[['WIN-A','11 bp','−1.18'],['WIN-B','11 bp','−1.26'],['WIN-C','11 bp','−1.37']])
    ]),
    detailScene('变异效应与注释复核','参考窗口、变异位置、注释与表型记录','参考分、变异分、差值和证据缺口',[
      researcher('沿用上轮 WIN-A。我怀疑第 5 位的替换影响了分数。请只比较 T 改为 A 这一处，顺便看手头证据能不能支持抗病性变化。','WIN-A · 12 bp · v1'),
      agentReply('按窗口内从 1 开始的编号，第 5 位与输入的参考碱基 T 一致。其余位置和评分设置保持相同。',['参考分','变异分','差值（变异减参考）'],[['−1.18','−1.26','−0.08']]),
      researcher('报告里可以写“这个替换降低抗病性”吗？'),
      agentReply('这次能写的是「第 5 位替换后，窗口的平均对数似然下降 0.08」。你引用的是局部窗口，还缺染色体坐标、参考组装版本和可关联的表型记录。证据表里可以先保留这个候选，把基因注释和抗病表型两栏标为待补。')
    ]),
    detailScene('材料分项评分','三份作物材料 FASTA 与评分细则','各维度得分、权重及加权总分',[
      researcher('这三份材料上次只给了总分。我想在组会上解释 B 为什么排在 A 前面，能把各项成绩和权重一起列出来吗？','作物材料_A.fasta、作物材料_B.fasta、作物材料_C.fasta'),
      agentReply('按这批任务保存的模拟细则，B 得 91 分，A 得 82 分。下面按总分排序。',['材料','表型匹配 40%','证据支持 30%','预测一致 20%','输入质量 10%','总分'],[['B','95','90','88','84','91'],['A','85','80','75','90','82'],['C','70','78','80','86','76']]),
      researcher('B 的输入质量还低了 6 分，这一项抵消了多少？'),
      agentReply('输入质量让 B 少了 0.6 个加权分。其余三项分别多出 4、3 和 2.6 分，合起来正好多 9 分。汇报时把这张表标为「模拟材料评分」，保留各项权重，便于和窗口的序列似然区分。')
    ]),
    detailScene('特征提取','已选窗口与模型层','逐位置特征数组与编号索引',[
      researcher('我想自己画这三个教学窗口的特征图。刚才的评分 CSV 每条只有一个数，能给我逐位置的表示吗？','WIN-A、WIN-B、WIN-C · v1'),
      agentReply('可以另取同一模型层的特征，保留窗口 ID、输入方向和 token 到碱基位置的映射。你希望按位置对齐，还是把每个窗口汇总成一个向量？'),
      researcher('按位置对齐。我想先看第 5 位，别先求平均。'),
      agentReply('特征预览按「窗口 → 位置 → 特征维度」组织。NPZ 保存数组，索引表把三个窗口的第 5 位分别映射到对应行，特殊标记单列。在同一层上比较这些行即可；如果改用别的层，记得在图注中保留层号。')
    ])
  ],
  darkvirome:[
    detailScene('样本报告导入与校验','已授权的 JSON 报告和样本清单','导入摘要、重复项和缺失字段',[
      researcher('这是上一批的脱敏报告，我手里的交接清单上有两个样本。先帮我核对哪份能入库，免得周会报错数。','批次 B07 · 样本清单、两份 JSON'),
      agentReply('清单里有 S01 和 S02。第一份报告标记为 S01，里面有两个相同的记录编号；第二份的样本字段为空，文件名虽含 S02，还缺少能确认归属的字段。'),
      researcher('先登记能确认的部分，第二份等交付方确认。那两行重复记录保留原始位置。'),
      agentReply('S01 已登记为一份报告，重复编号只计一次。两处原始行号都保留在校验摘要里，后续可以回查。',['报告','处理结果','复核入口'],[['S01 · v2','已登记，1 组重复','记录 R03 · 第 4、7 行'],['未标识 · v2','待确认样本','报告头 · sample_id 为空']])
    ]),
    detailScene('注释溯源与版本复核','样本、记录编号及报告版本','带出处的注释对照与复核备注',[
      researcher('上周报告里 R17 写的是“待判定”，新版汇总表却有分类标签。请对照两版，找出这个标签的出处，我要决定能不能写进结果段。','S01 · R17 · 报告 v1 / v2'),
      agentReply('两份报告指向同一条记录。v1 的分类栏为「待判定」。v2 增加了一条模型预测标签，参考注释字段仍为空。变化发生在报告的预测注释栏。',['版本','原报告位置','记载'],[['v1','R17 / 分类','待判定'],['v2','R17 / 预测注释','有标签，来源标为模型预测'],['v2','R17 / 参考注释','未提供']]),
      researcher('请把这个差别留给下一位复核人，导出时也要能查回旧版。'),
      agentReply('复核摘要写为「v2 新增模型预测标签，参考注释尚缺，分类待复核」。条目同时保留 S01、R17 和两个版本的原报告位置。这样即使再次更新报告，也能追溯本轮判断。')
    ])
  ],
  vcell:[
    detailScene('扰动响应预测','对照 H5AD 与药物条件','预测 H5AD、表达矩阵和分析摘要',[
      researcher('用数据库里这份未处理的 T 细胞预测药物 A1 扰动后的表达。我要把结果接到下游分析里，请保留基因名和细胞亚型，先告诉我 CD4 记忆 T 细胞有什么变化。','T_cells_control.h5ad · 数据库 · v1'),
      agentReply('预测任务已经完成。T_cells_drug_A1_predicted.h5ad 里有 256 份预测表达谱、8 个基因和 3 个细胞亚型。按 CD4 记忆 T 细胞筛选，IL7R 对照平均表达为 1.5，预测均值为 2.7，差值为 +1.2。'),
      researcher('我下载后要继续按亚型做图。这个文件里哪一层适合画表达图？能把每一行都对应回一个处理前的细胞吗？'),
      agentReply('画预测表达时读取 X 里的归一化表达值，用 obs 中的细胞亚型分组，用 var 中的基因标识找列。256 行是模型生成的预测表达谱。这次对照和预测按群体比较，无法用行号推断某个原始细胞处理前后的变化。')
    ]),
    detailScene('表达分布对比','同尺度的两份 H5AD、亚型与基因','分箱占比、组内细胞数与差值',[
      researcher('刚才看到 IL7R 的均值从 1.5 到 2.7。我想知道是少数细胞特别高，还是整个分布都变了。用 CD4 记忆 T 细胞举例，两份文件的细胞数不一样。','T_cells_control.h5ad、T_cells_drug_A1_predicted.h5ad'),
      agentReply('我会在两份文件中分别筛选这个亚型，取相同尺度的 IL7R 表达列。对照有 100 个细胞，预测有 80 份表达谱。用相同分箱算各自组内占比，就能比较分布，也无需逐个配对。'),
      researcher('把零表达单列，再按 2 和 4 分开。每个区间的数量也给我，我想核对分母。'),
      agentReply('两组按相同的归一化尺度分别统计。表达值大于 2 的占比从 25% 升到 50%，中、高两个区间的占比都增加了。两组样本量不同，下面每一列都用本组总数作分母。',['IL7R 表达区间','实测对照 · 100 个','扰动预测 · 80 份'],[['等于 0','40%（40）','20%（16）'],['大于 0 至 2','35%（35）','30%（24）'],['大于 2 至 4','20%（20）','35%（28）'],['大于 4','5%（5）','15%（12）']])
    ]),
  ],
  sleep:[
    detailScene('小鼠视觉决策与试次历史','试次表、动物编号与刺激条件','按动物汇总的选择概率和分析说明',[
      researcher('这是视觉决策实验的试次表。上一轮选了左边，小鼠下一轮是不是更容易再选左？刺激本身也会影响选择，请帮我把这两个因素分开。','visual_trials.csv · 6 只小鼠'),
      agentReply('我会在当前刺激相同的试次内，按上一轮选左或选右分组，先算每只小鼠本轮选左的概率，再按动物汇总。每次会话的首个试次没有可用的上一轮。你希望纳入漏答后的试次吗？'),
      researcher('上一轮漏答就排除，先看低对比度条件。别把几千个试次当成几千只小鼠。'),
      agentReply('按这个范围，6 只小鼠的等权平均选左概率分别为 57%（上轮选左）和 49%（上轮选右），相差 8 个百分点。其中 4 只差值为正。报告可以写「在这批低对比度试次中观察到重复选择倾向」，并附每只小鼠的差值，让读者看到个体差异。')
    ]),
    detailScene('斑马鱼神经活动与行为对齐','全脑活动、游动事件与共同时间基准','事件对齐曲线、样本范围及校验记录',[
      researcher('这段斑马鱼记录里，游动前后有一片区域明显变亮。帮我看信号究竟在游动前就开始升高，还是行为和成像时间戳没对上。','fish_03.nwb · 成像、游动事件'),
      agentReply('两个时间轴的起点不同。我先用共同同步标记校正，再把每次游动开始设为 0 秒。32 个事件里有 4 个靠近记录边界，缺少完整的事件前窗口。'),
      researcher('那就用剩下 28 个。把事件前后同样长的一段列出来，先别解释成脑区在驱动行为。'),
      agentReply('在该个体的 28 个完整事件中，所选区域在游动后窗口的平均荧光变化更高。报告附上了共同时间轴和排除的事件编号，便于回看原始片段。',['相对游动开始','平均 ΔF/F'],[['−1 至 0 秒','0.02'],['0 至 1 秒','0.08']])
    ]),
    detailScene('睡眠阶段比较','信号、睡眠分期及个体编号','分期统计与有效记录时长',[
      researcher('两晚记录中，第二晚的非快速眼动睡眠更长。请比较该阶段的慢波功率，别让记录时间长的那晚把平均值拉偏。','两晚脑电记录 · 分期标签'),
      agentReply('我会切成等长的有效片段，剔除有伪迹的区间，先算每只动物每晚的阶段均值。同一只动物两晚都有合格片段才进入配对比较。'),
      researcher('先把纳入范围给我，只有一晚有效的也要能找回来。'),
      agentReply('6 只动物中有 5 只两晚都有有效片段。配对样本按个体等权汇总，慢波功率从第一晚的 31 增到第二晚的 35 μV²。第 6 只第二晚的有效片段为零，已在排除表保留编号；图里每条连线对应同一只动物。')
    ])
  ],
  lit:[
    detailScene('围绕问题检索文献','研究对象、问题和纳入条件','论文、出处与入选理由',[
      researcher('我在写虚拟细胞的立项背景。只想找两类论文：一类从未处理细胞预测处理后表达，另一类专门检验模型换条件后还能不能用。先从项目资料里找。'),
      agentReply('项目资料里有两篇直接对应。做预测的工作适合放在方法段，专门评测的工作适合用来说明为什么需要留出条件。',['资料','可回查的出处','与问题的关系'],[['SCALE','arXiv:2603.17380 · 方法部分','从对照细胞群体预测扰动后分布'],['VCBench','arXiv:2604.27646 · 图 1','按细胞背景、扰动或数据集构造留出评测']]),
      researcher('目录里还有一篇多证据问答研究，需要一起放在这里吗？'),
      agentReply('如果这段聚焦表达矩阵预测，前两篇就够了。第三篇（arXiv:2610.16346）研究给语言模型不同证据时，它如何回答固定问题。可以把它放在「语言模型如何使用生物证据」一节，读者能区分两种评测对象。')
    ]),
    detailScene('方法比较与出处核对','候选论文及关心的指标','按问题组织的方法对照与引用位置',[
      researcher('同事想用一个“平均表达预测得准”的例子来证明模型能识别不同扰动。我觉得这两件事不一样。帮我从这两篇资料里梳理可以引用什么。','扰动预测论文、标准评测论文'),
      agentReply('预测论文的方法部分解释了为什么比较群体表达分布。标准评测论文的评测设计进一步区分了整体误差、变化基因以及能否匹配正确扰动。只报整体误差，无法回答第三个问题。'),
      researcher('帮我写成评审会上能直接读的一段，两处依据分别留出来。'),
      agentReply('「我们先检验预测群体与实测群体的表达是否接近，再检验同一模型能否区分不同扰动。前者用整体误差描述；后者还需要在留出条件下检查变化基因的方向和扰动匹配结果，并和简单基线比较。」第一句的群体设定可回查预测论文的方法部分，第二句的指标拆分可回查评测论文图 1 及指标说明。')
    ])
  ],

};
// 代码着色：只认注释、字符串、数字和少量关键词，够读就行。README 和执行过程的脚本共用。
const codeWords={py:'and as assert break class continue def del elif else except finally for from global if import in is lambda none not or pass raise return true false try while with yield print len range round sum set sorted',
 sh:'cd echo export for do done if then fi ls cat grep awk sed python pip npm node',
 json:'true false null'};
window.hiCode=function(text,lang){
  const kind=/^(py|python)$/.test(lang||'')?'py':/^(sh|bash|zsh|shell)$/.test(lang||'')?'sh':/^json$/.test(lang||'')?'json':'';
  const words=new Set((codeWords[kind]||'').split(' '));
  const out=[];let i=0;
  const push=(cls,s)=>out.push(cls?'<span class="hi-'+cls+'">'+esc(s)+'</span>':esc(s));
  while(i<text.length){
    const rest=text.slice(i);
    let m;
    if(kind&&(m=/^#[^\n]*/.exec(rest))&&kind!=='json'){push('cm',m[0]);i+=m[0].length;continue;}
    if((m=/^("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')/.exec(rest))){push('st',m[0]);i+=m[0].length;continue;}
    if((m=/^\d[\d_.]*(e-?\d+)?/i.exec(rest))){push('nu',m[0]);i+=m[0].length;continue;}
    if((m=/^[A-Za-z_][\w]*/.exec(rest))){push(words.has(m[0].toLowerCase())?'kw':'',m[0]);i+=m[0].length;continue;}
    push('',rest[0]);i+=1;
  }
  return out.join('');
};
// 介绍：提供方写的 README；没有单独写的，按已登记的信息排出来。概述单独放在上面那张卡片里，这里不重复。
function pluginReadme(t,d){
  if(d.readme)return d.readme;
  const scenes=detailScenarios[t.key]||[],questions=pluginQuestions[t.key]||[],lines=[];
  if(scenes.length){
    lines.push('## 能做什么','','| 场景 | 适合解决的问题 | 需要你提供 | 返回 |','| --- | --- | --- | --- |',
      ...scenes.map((s,i)=>'| '+[s.name,questions[i]||s.name,s.input,s.output].join(' | ')+' |'),'');
  }
  lines.push('## 使用说明','','- 在对话输入框的「工具」里选中本插件后提问，或在这一页点「添加到对话」。',
    '- 产出的文件在对话右侧的产出文件面板里查看和下载。',
    '- 结果中的数值以本次运行的输入为准，示例数据会在界面上标明。');
  return lines.join('\n');
}
// 领域专家：每位对应一个研究领域，对话时调用该领域的工具。
const domainExperts=[
  {key:'protein',zh:'蛋白质专家',domain:'蛋白质',summary:'解读蛋白质功能，按用途和长度设计候选序列，比较改造方案。',
   overview:'面向蛋白质功能与工程问题。先确认你手上的编号、序列和约束条件，再决定是解读功能、设计候选，还是在已有蛋白上改造。',
   duties:['说明结论对应的条目、位点和编号依据','设计候选时逐条核对长度与组成','区分「序列符合要求」和「功能已验证」'],needs:'蛋白质编号、氨基酸序列或 FASTA 文件，以及用途、长度等约束'},
  {key:'darkvirome',zh:'暗病毒专家',domain:'暗病毒',summary:'核对样本报告，追溯候选病毒的注释来源，标出证据缺口。',
   overview:'面向宏病毒组里尚未归类的序列。按样本阅读报告，查清每个分类标签来自参考注释还是模型预测，再给出需要复核的条目。',
   duties:['登记报告时列出重复项和缺失字段','对照不同版本，保留原报告位置','把模型预测和参考注释分开写'],needs:'样本清单、研究报告或候选序列记录'},
  {key:'sleep',zh:'脑机理专家',domain:'脑机理',summary:'对齐神经活动和行为记录，按个体汇总统计，附上原始片段。',
   overview:'面向神经活动与行为的关系。先确认实验对象、时间基准和对照条件，再做分组比较，结果关联到原始记录。',
   duties:['按个体汇总，不把试次数当成样本量','统一时间轴，列出被排除的事件','写明结论适用的条件和局限'],needs:'试次表、神经活动记录或脑电记录，以及分组条件'},
  {key:'resist',zh:'基因测序专家',domain:'基因测序',summary:'续写和评分 DNA 序列，比较单碱基替换，批量给材料排序。',
   overview:'面向 DNA 序列分析。可以续写片段、逐位评分、比较变异前后的分数，也可以批量处理多份 FASTA 并按分项得分排序。',
   duties:['核对位点编号与参考碱基','说明分数的计算范围和单位','区分模型分数和表型结论'],needs:'DNA 片段或 FASTA 文件，以及要比较的位点或评分细则'}
];
const expertTool=x=>sceneTools.find(t=>t.key===x.key);
function expertReadme(x){
  const scenes=detailScenarios[x.key]||[],questions=pluginQuestions[x.key]||[];
  return ['## 可以交给它的工作','','| 工作 | 可以这样问 | 你会得到 |','| --- | --- | --- |',
    ...scenes.map((s,i)=>'| '+[s.name,questions[i]||s.name,s.output].join(' | ')+' |'),'',
    '## 分析时会做到','',...x.duties.map(d=>'- '+d)].join('\n');
}
function readmeHtml(md){
  if(!window.markdownit)return '<pre>'+esc(md)+'</pre>';
  const base=location.pathname.includes('/mvp/')?'../':'';
  const html=window.markdownit({html:false,linkify:true,typographer:false}).render(md)
    .replace(/src="assets\//g,'src="'+base+'assets/');
  // 代码块按语言着色
  return html.replace(/<pre><code( class="language-([\w+-]+)")?>([\s\S]*?)<\/code><\/pre>/g,(all,attr,lang,body)=>{
    const text=body.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&');
    return '<pre class="md-code"><code>'+window.hiCode(text,lang||'')+'</code></pre>';
  });
}
let currentDetailTool=sessionStorage.getItem('tool-detail-key')||'protein';
if(!sceneTools.some(t=>t.key===currentDetailTool))currentDetailTool='protein';
let detailSceneIndex=0;
actions.toolDetail=key=>{currentDetailTool=key;detailSceneIndex=0;sessionStorage.setItem('tool-detail-key',key);go('tooldetail');};
actions.toolShelfBack=()=>go('shelf');
// 详情分两张卡片：概述（是什么、需要什么）和介绍（能做什么、怎么用）。
function detailCards(overview,facts,photo,alt,readme){
  const base=location.pathname.includes('/mvp/')?'../':'',shot=photo&&detailImages[photo];
  return '<section class="td-intro"><h2>概述</h2><div class="td-card td-overview"><div class="td-lead"><p>'+esc(overview)+'</p>'+
    (facts.length?'<dl>'+facts.map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl>':'')+'</div>'+
    (shot?'<figure class="td-photo"><img src="'+base+'assets/cases/'+photo+'" alt="'+esc(alt||'')+'"><figcaption><a target="_blank" rel="noopener" href="'+esc(shot.page)+'">图片：'+esc(shot.author.replace('&amp;','&'))+' · '+esc(shot.license)+'</a></figcaption></figure>':'')+
    '</div></section><section class="td-intro"><h2>介绍</h2><div class="td-card td-readme md-view">'+readmeHtml(readme)+'</div></section>';
}
actions.expertDetail=key=>{currentExpert=key;sessionStorage.setItem('expert-detail-key',key);go('expertdetail');};
// 找专家开始：新开一段对话，并带上这个领域的工具。
actions.expertChat=key=>{if(!pluginEnabled(key))return;newChat();window.startExpert={thread:sid(),key};chooseSceneTool(key);};
let currentExpert=sessionStorage.getItem('expert-detail-key')||'protein';
const expertStart=(x,style)=>pluginEnabled(x.key)?btn('开始对话','expertChat',x.key,style):btn('开始对话','expertChat',x.key,style).replace('<button ','<button disabled ');
V.expertdetail=()=>{
  const x=domainExperts.find(e=>e.key===currentExpert)||domainExperts[0],t=expertTool(x),d=toolDetailContent[x.key]||{};
  return page('<article class="td-sheet">'+detailHeader(btn('← 返回专家工具','toolShelfBack','','back'),x.zh,'领域专家 · '+toolTaxonomy[x.key].group,expertStart(x,'primary'),'',
    '<span class="td-icon">'+toolIcon(x.key)+'</span>')+
    detailCards(x.overview,[['需要你提供',x.needs],['调用的工具',t.zh+(pluginEnabled(x.key)?'':'（已停用，启用后才能开始对话）')]],d.photo,d.alt,expertReadme(x))+'</article>');
};
NAV_PARENT.expertdetail='shelf';NAVNAME.expertdetail='专家详情';NAV_ROUTE.expertdetail=1;
V.tooldetail=()=>{
  const t=sceneTools.find(tool=>tool.key===currentDetailTool)||sceneTools[0];
  const d=toolDetailContent[t.key]||{overview:t.summary||''},scenes=detailScenarios[t.key]||[];
  return page('<article class="td-sheet">'+detailHeader(btn('← 返回专家工具','toolShelfBack','','back'),t.zh,
    t.en+' · '+(toolTaxonomy[t.key]?.group||'通用工具'),pluginAction(t.key,'primary'),'',
    '<span class="td-icon">'+toolIcon(t.key)+'</span>')+
    detailCards(d.overview,[...(scenes.length?[['主要能力',scenes.map(s=>s.name).join('、')]]:[]),...(d.facts?[d.facts]:[])],d.photo,d.alt,pluginReadme(t,d))+'</article>');
};
NAV_PARENT.tooldetail='shelf';NAVNAME.tooldetail='工具详情';NAV_ROUTE.tooldetail=1;
