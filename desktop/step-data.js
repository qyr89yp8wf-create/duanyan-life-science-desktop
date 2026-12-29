// 执行过程的示例脚本：每一步都要能点开看到脚本、输入和输出。
// 旧版本存档里没有记录这些字段，这里只在显示时补齐，不写回存档；
// 补的内容一律跟着这一步自己记下的数字走，脚本跑出来就是它的输出。
const FILL={
  /* ---- 安装技能 ---- */
  '定位技能目录':{code:'folder = r"D:\\Research\\Skills\\paper-notes"\nentry  = os.path.join(folder, "SKILL.md")\nprint("找到 SKILL.md" if os.path.isfile(entry) else "没有 SKILL.md")'},
  '检查技能信息':{code:'# SKILL.md 开头的声明\nhead = front_matter(entry)\nfor key in ["name", "description", "entry"]:\n    print(key, head[key])',
    out:'名称  paper-notes\n说明  把论文 PDF 整理成读书笔记\n入口  SKILL.md'},
  '登记技能':{args:'技能  paper-notes\n来源  D:\\Research\\Skills\\paper-notes\n启用  是',
    code:'skills["paper-notes"] = {"path": folder, "enabled": True}\nsave("skills.json", skills)\nprint("已登记 paper-notes · 状态 已启用")'},

  /* ---- 每周文献检索 ---- */
  '检查检索模板':{args:'模板  weekly-literature.md\n核心主题  <待填写>\n重点关注  <待填写>\n排除内容  <待填写>',
    code:'need = [k for k, v in template.items() if v.startswith("<")]\nprint(need)',out:"['核心主题', '重点关注', '排除内容']"},
  '请求补充范围':{args:'要补充  核心主题、重点关注、排除内容、用途\n建议周期  每周一 09:00（北京时间）',
    code:'ask = [k for k in need] + ["用途"]\nprint("等待确认：" + "、".join(ask))',out:'等待确认：核心主题、重点关注、排除内容、用途'},
  '确认检索范围':{code:'# answer 是用户这次填的四项\nscope.update(answer)\nprint({k: ("已填写" if v else "缺") for k, v in scope.items()})',
    out:"{'核心主题': '已填写', '重点关注': '已填写', '排除内容': '已填写', '用途': '已填写'}"},
  '登记每周计划':{code:'plan = {"period": "weekly", "weekday": 1, "time": "09:00", "zone": "Asia/Shanghai"}\nprint("已登记", st_plan(plan), "· 首期回看", 7, "天")',
    out:'已登记 每周一 09:00 · 首期回看 7 天'},
  '整理首期周报':{args:'窗口  2026-12-14 至 2026-12-21（北京时间）\n来源  本地摘要快照\n覆盖  摘要 100% · 全文 0%',
    code:'hits = snapshot.between(start, end)\nnew, updated, extra = split(hits, history)\nprint(len(new), len(updated), len(extra))'},

  /* ---- 暗病毒：回传核对 ---- */
  '取送检清单与回传表':{code:'sent = read_list("送检清单")\nback = pd.read_csv("qpcr_ct_results.csv")\nprint(len(sent), len(back))\nprint(list(back.columns))'},
  '阴性要不要直接认':{think:'覆盖度按引物比对到目标区的碱基比例算，这次把 0.6 当成分界：低于 0.6 的先按引物问题处理，重设计后复测，复测仍不出峰才记阴性。32 条阴性全部低于这条线。'},
  '引物覆盖度复核':{code:'# 32 条阴性逐条比对引物\ncov = primer_coverage(negatives)\nlow = cov[cov["coverage"] < 0.6]\nprint(len(cov), len(low))\nprint(low.head(2)[["votu_id", "mismatch"]].to_string(index=False))'},
  '重设计引物后复测':{args:'复测对象  覆盖度 < 0.6 的 32 条\n引物      按比对结果重新设计\n判读阈值  Ct < 35 记阳性',
    code:'ct = requery(redesigned)\nprint((ct < 35).sum(), (ct >= 35).sum())\nprint(round(ct.min(), 1), round(ct.max(), 1))'},

  /* ---- 暗病毒：结构 ---- */
  '序列比不出来，换结构这条路':{think:'这条 vOTU 有预测模型可用，平均 pLDDT 81.4，够做结构比对。两端是低置信区，拿它们去撞库只会撞出噪声，所以只取中间的高置信核心区。'},
  '取结构预测模型':{code:'model = load_pdb("vOTU_00417_rdrp_model.pdb")\nplddt = [r.b_factor for r in model["A"]]\nprint(len(plddt), round(mean(plddt), 1))'},
  '先看置信度能不能用':{code:'core = longest_run([i for i, v in enumerate(plddt, 1) if v >= 85])\nprint(core[0], core[-1], round(mean(plddt[core[0] - 1:core[-1]]), 1))'},
  '结构比对，比 PDB 与 AFDB 代表集':{args:'专家  暗病毒专家\n查询  核心区 残基 201–468\n比对库  PDB 代表集、AFDB 代表集\n采信线  TM-score ≥ 0.5',
    code:'hits = tmalign(core_pdb, ["PDB_rep", "AFDB_rep"])\nprint(hits[["pdb", "family", "tm", "rmsd"]].head(4).to_string(index=False))'},
  '定保守基序':{args:'查找范围  核心区 残基 201–468\n基序      RdRp motif A / B / C',
    code:'for name, pattern in MOTIFS.items():\n    m = re.search(pattern, core_seq)\n    print(name, m.start() + 201, m.end() + 200, m.group())'},

  /* ---- 暗病毒：挖掘 ---- */
  '识别 RdRp':{code:'hmm    = hmmsearch(contigs, "HMM009")   # 7 个模型\nstruct = foldseek(contigs.drop(hmm.index), "RdRp_rep")\nprint(len(hmm), len(struct), len(hmm) + len(struct))'},
  '聚类定种':{code:'# 90% aa identity，种级\nclusters = cluster(rdrp_seqs, identity=0.90)\nprint(len(clusters))'},
  '和最强基线比召回率':{args:'评测集  已知 RdRp 标注集\n本次    序列筛 + 结构比对补回\n对照    只做序列筛、最强公开基线',
    code:'for name, found in runs.items():\n    print(name, str(round(100 * len(found & truth) / len(truth), 1)) + "%")'},

  /* ---- 脑机理：分期 ---- */
  '先确认跟谁比':{},
  '按分期拆开算':{code:'for stage in ["W", "N1", "N2", "N3", "REM"]:\n    m = agreed & (scorer_a == stage)\n    print(stage, str(round(100 * (model[m] == stage).mean(), 1)) + "%")'},
  '看 N1 错到哪儿去了':{args:'对象  人工判为 N1 的 epoch\n矩阵  行归一化的混淆矩阵',
    code:'row = confusion.loc["N1"] / confusion.loc["N1"].sum() * 100\nprint(row.round(0).sort_values(ascending=False).to_dict())'},

  /* ---- 脑机理：转向 ---- */
  '先把问题写成可检验的对照':{think:'同一尾鱼的 30 个试次不是独立样本，所以指标要先落到个体上：每尾鱼算一个左转比例，n 按 60 尾算，不按 1,800 个试次算。'},
  '取数':{code:'trials = nwb.acquisition["trials"].to_dataframe()\nevents = pd.read_csv("trial_events.csv")\nok = trials[trials["responded"]]\nprint(events["fish_id"].nunique(), len(trials), len(ok), len(trials) - len(ok))'},
  '两组比左转比例':{args:'指标  每尾鱼的左转比例\n分组  处理组 30 尾 / 对照组 30 尾',
    code:'left = ok.groupby(["group", "fish_id"])["turn"].apply(lambda s: (s == "left").mean())\nprint(left.groupby("group").mean().round(2).to_dict())'},

  /* ---- 虚拟细胞 ---- */
  '执行扰动预测':{code:'pred = model.predict(adata, perturbation="drug_A1", n_cells=256)\nprint(pred.shape[0], pred.shape[1])\nprint(pred.obs["cell_type"].value_counts().to_dict())',
    out:'预测细胞  256\n基因      8\n细胞类型  CD4 memory 112 · CD4 naive 86 · CD8 effector 58'},
  '写出预测文件':{args:'文件  T_cells_drug_A1_predicted.h5ad\n矩阵  256 × 8\n归一化  与对照同一套尺度',
    code:'pred.write_h5ad(path)\nprint(path.name, pred.shape, f"{path.stat().st_size / 1024:.1f} KB")'},

  /* ---- 蛋白质 ---- */
  '解析 UniProt 链接':{code:'acc = re.search(r"/uniprotkb/(\\w+)/", link).group(1)\nprint(acc)',out:'P69905'},
  '读取功能注释':{code:'entry = uniprot.get("P69905")\nfor key in ["proteinName", "genes", "length", "ligands", "function"]:\n    print(key, entry[key])'},
  '整理功能解读':{code:'path = write_report("reports/hemoglobin.md", sections)\nprint("已写入", path)\nfor key, line in summary.items():\n    print(key, line)',args:'依据  UniProt P69905 的注释\n分层  单条 α 链 / α₂β₂ 四聚体',
    out:'已写入 reports/hemoglobin.md\n单条 α 链  结合 1 个血红素，可逆结合 O₂\n四聚体     协同结合、CO₂ 运输与 pH 缓冲\n序列长度   142 aa（成熟链 141 aa）'},
  '比对参考条目':{code:'hit = blastp(seq, "SwissProt")[0]\nprint(hit.acc, hit.name)\nprint(f"{hit.ident}/{hit.length}", f"{100 * hit.ident / hit.length:.0f}%")'},
  '整理注释':{code:'path = write_report("reports/pasted-protein.md", sections)\nprint("已写入", path)\nfor key, line in summary.items():\n    print(key, line)',args:'依据    P69905 · 一致度 142 / 142\n要写明  粘贴的序列含起始甲硫氨酸',
    out:'已写入 reports/pasted-protein.md\n功能  气体运输、协同结合、CO₂ 与酸碱缓冲\n临床  HBA1、HBA2 变异可致 α-地中海贫血'},
  '整理设计要求':{code:'need = parse_spec(prompt)\nfor key in ["长度", "条件", "结合位点", "禁用残基"]:\n    print(key, need[key])',
    out:'长度      65–85 aa\n条件      70°C · pH 6.0–8.0\n结合位点  2 个类 EF-hand\n禁用残基  Met'},
  '整理交付文件':{args:'序列  72 aa\n标注  Ca²⁺ 位点 19–24、49–54\n交付  FASTA + 序列图 + 三维结构',
    code:'write_fasta("模拟蛋白质序列.fasta", [("mini_Ca_72aa", seq)])\nprint(len(seq), "Met" not in seq, sites)'},

  /* ---- 基因序列 ---- */
  '生成 FASTA':{args:'来源  粘贴的 100 bp\n规律  20 bp motif AGTCCGATCACTGATAGCCT 重复 5 次\n输出  紧接着的 100 bp',
    code:'motif = seq[:20]\ntail  = motif * 5\nwrite_fasta("DNA_continuation_100bp.fasta", [("continuation_100bp", tail)])\nprint(len(tail), tail == seq)'},
  '读取输入序列':{code:'rec = next(SeqIO.parse("hbb-seed-300nt.fasta", "fasta"))\nprint(len(rec.seq), set(rec.seq) <= set("ACGT"))',out:'300 True'},
  '生成候选':{code:'cands = model.continue_seq(seed, n=3, length=180)\nfor i, c in enumerate(cands, 1):\n    print("候选", i, len(c), "bp")'},
  '读取 3 条完整序列':{code:'for i, full in enumerate(fulls, 1):\n    print(i, len(full))',out:'1 480\n2 480\n3 480'},
  '预测三维结构':{args:'输入  3 条候选 · 各 480 bp\n翻译  第 1 阅读框 · 160 aa\n输出  结构与 pLDDT',
    code:'for i, aa in enumerate(proteins, 1):\n    st = fold(aa)\n    print("候选", i, round(st.plddt.mean(), 1))'},
  '读取参考序列':{code:'rec = next(SeqIO.parse("reference_dna_444nt.fasta", "fasta"))\nprint(len(rec.seq))',out:'444'},
  '分别评分':{code:'for name, s in [("参考序列", ref), ("G6A", alt)]:\n    print(name, round(score(s), 6), "nats/base")'},
  '计算逐位预测':{code:'probs = model.per_base(seq)        # 第 2–840 位\nnll = [-math.log(p[b]) for p, b in zip(probs, seq[1:])]\ntop = max(range(len(nll)), key=nll.__getitem__)\nprint(len(probs), top + 2, seq[top + 1], round(nll[top], 4))'},
  '写出结果':{args:'来源  839 个位点的预测\n交付  PDF 报告 + CSV 表',
    code:'make_pdf("逐位解读报告.pdf", figures)\ntable.to_csv("逐位解读_840bp.csv", index=False)\nprint(pages, table.shape)'},
  '读取序列文件':{code:'rec = next(SeqIO.parse("gene_fragment_840bp.fasta", "fasta"))\nprint(len(rec.seq), round(gc_percent(rec.seq), 2))',out:'840 50.48'},

  /* ---- 批量任务 ---- */
  '核对批量输入':{code:'for f in files:\n    print(f.name, f"{f.stat().st_size / 1024 ** 2:.0f} MB")\nprint("合计", f"{total / 1024 ** 2:.0f} MB")',
    out:'作物材料_A.fasta  168 MB\n作物材料_B.fasta  214 MB\n作物材料_C.fasta  136 MB\n合计  518 MB'},
  '提交评分任务':{code:'batch = submit([f.name for f in files], tool="基因测序专家")\nprint(batch.id, len(batch.entries), batch.state)'},
  '返回执行进度':{args:'批次  3 个条目\n入口  对话里的任务卡片、任务管理',
    code:'print("进度可在对话里的任务卡片或「任务管理」查看。")'},
  '读取任务产物':{args:'批次  3 个条目\n产物  每个条目的评分记录',
    code:'for e in batch.entries:\n    print(e.name, e.status)'},
  '生成结果排名':{args:'来源  3 个条目的评分记录\n排序  总分降序',
    code:'rank = scores.sort_values("total", ascending=False).reset_index(drop=True)\nprint(rank.to_string(index=False))\nprint("第一名领先第二名", rank.total[0] - rank.total[1], "分")'},
};
// 名字一样、数字不同的几步：按这一步自己记下的输入生成。
const lineOf=(text,key)=>(String(text||'').split('\n').find(l=>l.startsWith(key))||'').split(/ {2,}/)[1]||'';
const BY_ARGS={
  '读取输入清单':x=>{const n=lineOf(x.det?.args,'条数');return {code:'items = read_snapshot("本地输入快照")\nprint(len(items), len(set(items)))',out:n?n+' '+n:''};},
  '提交批量任务':x=>({code:'batch = submit(items, tool="'+(lineOf(x.det?.args,'专家')||'专家')+'")\nprint(batch.id, len(batch.entries), batch.state)'}),
  '读取已引用的数据':()=>({}),
};
// 自检：检查项写在输入里，逐项的结论写在输出里。
const CHECK={
  '自检':{'改判是最贵的一次判断，依据必须逐条留痕，这一项记为必须可点开':{
      args:'检查项  改判依据是否逐条可查',
      out:'改判      32 条 · 每条记下错配位置、覆盖度和重测 Ct\n阳性率    83.6% → 100%\n结论      依据可逐条点开'},
    '第 4 条命中 TM-score 0.41，低于 0.5，不写进结论':{
      args:'采信线  TM-score ≥ 0.5',
      out:'命中      4 条\n写进结论  3 条 · TM-score 0.71 / 0.64 / 0.58\n不采信    3OL6_A · TM-score 0.41'},
    '列名归一化这一步记了一条：MSL40 的列名和 MSL38 有三处不同，已按归一化表读':{
      args:'检查项  参照版本、列名归一化、待人工复核的量',
      out:'参照版本  ICTV MSL40\n列名归一化  记 1 条 · 与 MSL38 有 3 处不同\n待人工复核  科级及以上 4,439 个'}},
  '自检四项':{'*':{args:'检查项  数据完整性、统计前提、多重比较、可复现'}},
};
const CHECK_CODE='checks = run_checklist(run)\nfor name, ok, note in checks:\n    print(name, "通过" if ok else "记一条", note)';
window.stepFill=function(x){
  const d=x.det||{},k=x.k,name=stepParts(x)[1];
  let fill=FILL[name]||BY_ARGS[name]?.(x)||CHECK[name]?.[x.d]||CHECK[name]?.['*']||null;
  if(k==='exec'&&!fill)fill={};
  if(k==='exec')fill={code:CHECK_CODE,...fill};
  // 没有登记过的步骤（含旧版本存档）：按它自己记下的名字给出调用参数，不补数字。
  if(!fill&&['tool','skill'].includes(k)&&!d.args&&!d.code)fill={args:'专家  '+(stepParts(x)[0]||name)};
  if(!fill)return d;
  const out={...d};
  for(const key of ['args','code','out','think'])if(fill[key]&&!out[key])out[key]=fill[key];
  return out;
};
