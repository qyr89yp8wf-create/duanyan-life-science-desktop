// 序列分析示例数据：全序列评分、逐位预测、单点替换、续写和预测结构。
// 参考序列是人 HBB 编码区（444 位），续写输入是同一转录本的前 300 位；其余序列和数值为示例。
const seqGene='GCGCGCCCTACAGGGCATACACGCCGTGCTTAAATTATGTACCCGACCGCACAGCCAATCATCGTGACCGAATAGAAATGTGATCGAGTAGGGACAATTTGATGGGATGGGTACCGTCCATCGTTGTTGTGCGGCATAGTTGAAAGGGTAGATACCTCATGCGGAGTTTCGAGTACGGTACATTTACCAGTGTGACGCGCGGGCGCGCCCTAATATAAAAGGTGGTCGAAGTGAGATAACATTCCGATACAGTCCCGTTGAAACCAGCATGATTACGACCGTACCGGTATAGCCCATCACGGTCTTCCACTCGACGGAACTTTTAACGCAGGTTTATACACAAATGCGTTAATGCTTGGCAAACACTGCCTATATAGATCCACGTTTTCGGCCCCATATGAGGATGCACTCTTAGCGGCCGCCTCCTCCTCAGCAGCAGCAGCAGCAGCAGCAGCAGCAGCAGCAGCAGCAGTGGTAAGAACCCATCCTCAGCTGATCCAGACCAAAAGACATGTCATGATTAGTTTATTCGGCCGAGTGCTCTGATGCTGATGCCTTGACTTACCTACGCTATATGAACGGTGGGACATGAGTTGGCCAGCACTATTCGGTCCTCCACAGTTAGCCCTAATTAGTGCAGGGTGACGTGGACCTAGGCTAACGATAGGAGCTGGCTACAGGACTCGGAAGCAACTCCTACGCTAGAAAGCTTCCTTCGTGTCTTACCTTCATTTTTTCGACTACTTGGGTTTCTCTTTAAAACTTTCTGACGTCGTTAAGGTCGGAAACTGCGACTCCGCCTACCCTCCCAACCCTTTCACGTAAATAACTCGGCACTTC';
const seqReference='ATGGTGCATCTGACTCCTGAGGAGAAGTCTGCCGTTACTGCCCTGTGGGGCAAGGTGAACGTGGATGAAGTTGGTGGTGAGGCCCTGGGCAGGCTGCTGGTGGTCTACCCTTGGACCCAGAGGTTCTTTGAGTCCTTTGGGGATCTGTCCACTCCTGATGCTGTTATGGGCAACCCTAAGGTGAAGGCTCATGGCAAGAAAGTGCTCGGTGCCTTTAGTGATGGCCTGGCTCACCTGGACAACCTCAAGGGCACCTTTGCCACACTGAGTGAGCTGCACTGTGACAAGCTGCACGTGGATCCTGAGAACTTCAGGCTCCTGGGCAACGTGCTGGTCTGTGTGCTGGCCCATCACTTTGGCAAAGAATTCACCCCACCAGTGCAGGCTGCCTATCAGAAAGTGGTGGCTGGTGTGGCTAATGCCCTGGCCCACAAGTATCACTAA';
const seqPrefix='ACATTTGCTTCTGACACAACTGTGTTCACTAGCAACCTCAAACAGACACCATGGTGCATCTGACTCCTGAGGAGAAGTCTGCCGTTACTGCCCTGTGGGGCAAGGTGAACGTGGATGAAGTTGGTGGTGAGGCCCTGGGCAGGCTGCTGGTGGTCTACCCTTGGACCCAGAGGTTCTTTGAGTCCTTTGGGGATCTGTCCACTCCTGATGCTGTTATGGGCAACCCTAAGGTGAAGGCTCATGGCAAGAAAGTGCTCGGTGCCTTTAGTGATGGCCTGGCTCACCTGGACAACCTCAAGG';
const seqContinued=['GCACCTTTGCCACATTAAGTCAATTACACTGCGACCGACTTCACGTGGATCCTGAGAACTTCCGCCTCCTGGGAAACGTGGTCGTCTGTGTTTTAGCCCACCACTTTGGGAAAGAGTATACCCCGCCAGTGGAGGCAGCATATCAGAAAGTGGTGGCAGGAGTGGCTAGTGCGCTAGCCC', 'GCAGCTTCGCTTCACTGTCTGAGCTGCACTGTGATCAGCTAAATATCGATCCTGAGAGCTTCAAACTGGTTGGCAACTTACTGGTCTGCGTTATGGCCCACCACTTCGCCAAACAGTTCTCCCCACCAGTCCAGGCTAGTTATCAAAAAGTCATAGCTGCAGTCGCTTCAGCCCTTGCCC', 'ACAAGACTCTGACTGTTTCTGAACTAAATTGTGAAAAGCTGAATGTGGACCCTGAAAACTTCCGTATCATAGCAAACGTGCTGCTGTGCGTGCTGGCAAACCAGTTTGGGAAAGAATATACCGCACCCGTTCAGGCTGCGTTTCAAAAAGTAGTCGCAGGTGTGGCGAACGCCCTAGCCC'];
const seqCodons=(()=>{const b='TCAG',a='FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG',m={};let i=0;for(const x of b)for(const y of b)for(const z of b)m[x+y+z]=a[i++];return m})();
const seqAmino={A:['丙氨酸','疏水'],V:['缬氨酸','疏水'],L:['亮氨酸','疏水'],I:['异亮氨酸','疏水'],M:['甲硫氨酸','疏水'],F:['苯丙氨酸','疏水'],W:['色氨酸','疏水'],P:['脯氨酸','疏水'],G:['甘氨酸','疏水'],
 S:['丝氨酸','极性'],T:['苏氨酸','极性'],C:['半胱氨酸','极性'],Y:['酪氨酸','极性'],N:['天冬酰胺','极性'],Q:['谷氨酰胺','极性'],K:['赖氨酸','带正电'],R:['精氨酸','带正电'],H:['组氨酸','带正电'],D:['天冬氨酸','带负电'],E:['谷氨酸','带负电'],'*':['终止','终止']};
const seqTranslate=(seq,from)=>{const out=[];for(let i=from-1;i+3<=seq.length;i+=3){const codon=seq.slice(i,i+3),aa=seqCodons[codon];out.push({n:out.length+1,aa,codon,start:i+1,end:i+3});if(aa==='*')break}return out};
const seqRandom=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
const seqOnce=make=>{let value;return ()=>value??=make()};
const seqInfo=q=>2+q.reduce((h,p)=>h+(p?p*Math.log2(p):0),0);
// 逐位预测：每一位给出四种碱基的概率 q，原碱基的 −ln P 就是负对数似然，2 − H 是信息量。
const seqReading=seqOnce(()=>{
 const random=seqRandom(840),bell=()=>(random()+random()+random()+random()-2)*1.2,bases='ACGT';
 const firstNll=[0,1.322,1.53,1.28,1.27,1.1,1.23,1.53,1.6,2.7905,.99,1.56,1.35,1.37,1.45,1,1.61,1.47,2.27,1.2],firstInfo=[0,.0041,.005,.025,.016,.046,.065,.093,.058,.237,.058,.055,.007,.166,.034,.048,.06,.008,.173,.038];
 const repeat=i=>i>=436&&i<472,rows=[...seqGene].map((base,i)=>({base,nll:i<20?firstNll[i]:repeat(i)?.78+random()*.28:Math.max(.5,Math.min(2.62,1.42+bell()*.62+(random()<.05?.6:0))),info:i<20?firstInfo[i]:repeat(i)?.3+random()*.16:Math.min(.28,.012+random()**3*.24)}));
 for(let k=0;k<40;k++){
  const gap=1.4002*839-rows.slice(1).reduce((s,r)=>s+r.nll,0);
  rows.forEach((r,i)=>{if(i>=20&&!repeat(i))r.nll=Math.max(.5,Math.min(2.66,r.nll+gap/784))});
 }
 rows.forEach((r,i)=>{
  if(!i){r.nll=r.info=null;r.q=null;return}
  const own=bases.indexOf(r.base),p=Math.exp(-r.nll);
  if(i===1)r.q=[.263631,.266608,.250089,.219413];
  else{
   const lean=[0,1,2,3].map(()=>random()),mix=t=>{const w=lean.map((v,j)=>j===own?0:Math.exp(v*t)),sum=w.reduce((a,b)=>a+b);return w.map((v,j)=>j===own?p:v/sum*(1-p))};
   // 原碱基概率定下来以后，信息量有一个下限；目标值要高于它，其余三种碱基才不会完全相等。
   if(i>=20)r.info=Math.max(r.info,seqInfo(mix(0))+.012+random()*.09);
   let lo=0,hi=14;for(let k=0;k<24;k++){const mid=(lo+hi)/2;if(seqInfo(mix(mid))<r.info)lo=mid;else hi=mid}
   r.q=mix(lo);
  }
  const mass=r.q.reduce((a,b)=>a+b),share=r.q.map(v=>v/mass);
  r.info=seqInfo(share);r.parts=share.map(v=>v*r.info);
 });
 return rows;
});
const seqFull=k=>seqPrefix+seqContinued[k];
const seqCodingStart=51;
// 三维坐标取血红蛋白 β 链（PDB 4HHB）的主链走向，用来示意续写产物的折叠；置信度为示例数值。
const seqHelices=[[5,19],[20,35],[36,42],[51,57],[58,77],[86,95],[100,118],[124,143]];
const seqStructure=k=>(seqStructure.cache??={})[k]??=(()=>{
 const chain=hemoglobinBackbone[1],random=seqRandom(97+k*31),wave=[0,1,2].map(()=>[random()*6,.05+random()*.05]);
 const first=chain[0].map((v,j)=>v+(chain[0][j]-chain[1][j]));
 const points=[first,...chain.slice(0,142)].map((p,i)=>p.map((v,j)=>v+(k===2?0:Math.sin(i*wave[j][1]+wave[j][0])*1.6)));
 const inside=i=>seqHelices.some(([a,b])=>i>=a&&i<=b);
 const noise=points.map(()=>random()*7),soft=i=>[-2,-1,0,1,2].reduce((s,d)=>s+(noise[i+d]??3.5),0)/5;
 const raw=points.map((_,i)=>{const n=i+1,edge=Math.min(n,144-n),loop=!inside(n);return Math.max(38,97-(loop?9:0)-(edge<5?(5-edge)*8:0)-(n>=79&&n<=86?13:0)-soft(i))});
 const mean=[86.4,91,89.2][k],pin=k===2?83:-1;if(pin>=0)raw[pin]=75.2;
 for(let r=0;r<30;r++){const gap=mean*143-raw.reduce((a,b)=>a+b);raw.forEach((v,i)=>{if(i!==pin)raw[i]=Math.max(35,Math.min(98.6,v+gap/142))})}
 return {points,plddt:raw.map(v=>Math.round(v*10)/10),mean,inside};
})();
const seqLevel=v=>v>=90?3:v>=70?2:v>=50?1:0;
const seqLevels=[['<50','很低','#E36B4E'],['50–70','较低','#F0B860'],['70–90','较高','#5FB5EB'],['≥90','很高','#2B5BA8']];

/* 示例对话和文件 */
const seqFasta=(name,seq)=>'>'+name+'\n'+seq.match(/.{1,60}/g).join('\n')+'\n';
const seqTranslationRows=k=>{const s=seqStructure(k);return [['氨基酸编号','氨基酸','密码子','核酸起点','核酸终点','来源','pLDDT'],...seqTranslate(seqFull(k),seqCodingStart).map(a=>[a.n,a.aa,a.codon,a.start,a.end,a.end<=300?'输入':a.start>300?'续写':'跨越续写起点',s.plddt[a.n-1]])]};
const seqPdb=k=>{const s=seqStructure(k),aa=seqTranslate(seqFull(k),seqCodingStart),three={A:'ALA',R:'ARG',N:'ASN',D:'ASP',C:'CYS',Q:'GLN',E:'GLU',G:'GLY',H:'HIS',I:'ILE',L:'LEU',K:'LYS',M:'MET',F:'PHE',P:'PRO',S:'SER',T:'THR',W:'TRP',Y:'TYR',V:'VAL'};
 return 'REMARK   1 EXAMPLE MODEL. CA TRACE ONLY. B-FACTOR COLUMN HOLDS PLDDT.\n'+s.points.map((p,i)=>'ATOM  '+String(i+1).padStart(5)+'  CA  '+three[aa[i].aa]+' A'+String(i+1).padStart(4)+'    '+p.map(v=>v.toFixed(3).padStart(8)).join('')+'  1.00'+s.plddt[i].toFixed(2).padStart(6)+'           C').join('\n')+'\nTER\nEND\n'};
const seqReadRows=()=>[['位置','原碱基','负对数似然 (nats)','信息量 (bits)','P(A)','P(C)','P(G)','P(T)'],...seqReading().map((r,i)=>[i+1,r.base,...(r.q?[r.nll.toFixed(4),r.info.toFixed(4),...r.q.map(v=>v.toFixed(6))]:['','','','','',''])])];
const seqCompare={ref:-1.195333,alt:-1.199935,delta:-.004602,pos:6,from:'G',to:'A'};
const seqReport=()=>{const rows=seqReading(),top=key=>rows.map((r,i)=>({...r,n:i+1})).filter(r=>r.q).sort((a,b)=>b[key]-a[key]).slice(0,40),line=r=>'| '+[r.n,r.base,r.nll.toFixed(4),r.info.toFixed(4),...r.q.map(v=>(v*100).toFixed(1)+'%')].join(' | ')+' |',head='| 位置 | 原碱基 | 负对数似然 | 信息量 | A | C | G | T |';
 return ['# DNA 逐位解读报告','gene_fragment_840bp.fasta · 示例数据','## 整体结果','- 全长 840 bp，GC 含量 50.48%','- 整体评分 −1.4002 nats/base，第 2–840 位参与评分','- 四种碱基等概率时，评分为 −1.3863 nats/base','## 怎么读','负对数似然越高，模型越没有料到这一位的原碱基。信息量越高，模型对这一位的预测越集中在少数碱基上。','## 负对数似然最高的 40 位',head,...top('nll').map(line),'','## 信息量最高的 40 位',head,...top('info').map(line)].join('\n')};
// 每种组件对应的产出文件。
const seqFiles={
 seqScore:[['整体评分.csv',()=>csvText([['序列','全长 (bp)','参与评分位数','平均对数似然 (nats/base)'],['gene_fragment_840bp',840,839,'-1.4002']])]],
 seqRead:[['逐位解读报告.pdf',null,{pages:seqOnce(()=>pdfPages(seqReport()))}],['逐位解读_840bp.csv',()=>csvText(seqReadRows())]],
 seqVariant:[['G6A_评分对照.csv',()=>csvText([['序列','替换','全序列评分 (nats/base)','分差'],['参考序列','','-1.195333',''],['变异序列','G6A','-1.199935','-0.004602']])]],
 seqGrow:[['续写结果_3条.fasta',()=>[0,1,2].map(k=>seqFasta('candidate_'+(k+1)+' input=1-300 generated=301-480',seqFull(k))).join('')]],
 seqProtein:[['翻译对照_3条.xlsx',null,{sheets:seqOnce(()=>[0,1,2].map(k=>({name:'候选 '+(k+1),rows:seqTranslationRows(k)})))}],['候选3_预测结构.pdb',()=>seqPdb(2),{view:box=>{box.innerHTML='<seq-structure cand="2"></seq-structure>'}}]]
};
(window.artifactSources??=[]).push(messages=>messages.flatMap((m,index)=>(m.cards||[]).filter(c=>seqFiles[c.t]).flatMap(c=>seqFiles[c.t].map(([name,make,more={}])=>{
 const d={make};
 if(more.view)d.view=more.view;
 if(more.pages){d.pages=more.pages;d.make=()=>pdfBlob(more.pages())}
 if(more.sheets){Object.defineProperty(d,'sheets',{get:more.sheets});d.make=()=>workbookBlob(more.sheets())}
 return {id:c.id+':'+name,index,name,d};
}))));
const seqExamples=[
 {id:'example-seq-score',group:'基因序列分析',title:'DNA 片段的整体评分',turns:[
  {file:'gene_fragment_840bp.fasta',ask:'帮我给附件里的 DNA 打个分，只看总分就好。',card:'seqScore',
   text:'这条 DNA 的总分是 −1.4002 nats/base。第 1 位没有前文，评分从第 2 位开始，共有 839 个位置参与评分。'}]},
 {id:'example-seq-read',group:'基因序列分析',title:'逐位解读一段基因序列',turns:[
  {file:'gene_fragment_840bp.fasta',ask:'帮我解读文件中的基因序列。',card:'seqRead',
   text:'这条 DNA 全长 840 位，GC 含量为 50.48%，整体评分为 −1.4002 nats/base。第 10 位 A 的负对数似然最高，为 2.7905 nats。切换到逐位信息量，可以查看各位置的预测偏好有多集中。'}]},
 {id:'example-seq-variant',group:'基因序列分析',title:'G6A 替换前后的评分对照',turns:[
  {file:'reference_dna_444nt.fasta',ask:'附件是我的参考 DNA。把第 6 位 G 改成 A 后，整条序列的评分有什么变化？',card:'seqVariant',
   text:'这条 444 位的参考序列评分为 −1.195333，G6A 对应的评分为 −1.199935 nats/base。分差为 −0.004602 nats/base，表示本次模型评分略有下降。'}]},
 {id:'example-seq-continue',group:'蛋白质序列研究',title:'续写三条序列并查看蛋白结构',turns:[
  {file:'hbb-seed-300nt.fasta',ask:'基于附件续写 3 条，每条新增 180 个碱基。请展示完整序列，并标出新增部分。',card:'seqGrow',
   text:'三条完整记录各有 480 位。第 1–300 位为原始输入，第 301–480 位为各自新增的 180 位。选择候选后可查看完整序列，也可以直接定位到新增起点。'},
  {ask:'再看一下刚才三条完整结果的氨基酸和三维结构。',card:'seqProtein',
   text:'这三条结果各有 143 个氨基酸。候选 3 的平均 pLDDT 为 89.2。点击第 84 个氨基酸 D，可以查看对应的第 300–302 位核酸和它在结构里的位置。'}]}
];
if(!LS.get('seq_examples_added',false)){
 for(const e of [...seqExamples].reverse()){
  if(SESSIONS.some(s=>s.id===e.id))continue;
  const at=nowStamp();
  SESSIONS.push({id:e.id,title:e.title,at,example:true});MV_DIR[e.id]='resist';
  CONV[e.id]=e.turns.flatMap(t=>[{role:'me',at,text:t.ask,...(t.file?{seqFile:t.file}:{})},{role:'ai',at,text:t.text,usedTools:['CENO'],cards:[{t:t.card,id:uid('card')}]}]);
  let group=chatGroups.find(g=>g.name===e.group);
  if(!group){group={id:uid('group'),name:e.group,members:[],folded:true,pinned:false};chatGroups.push(group);}
  group.members.unshift(e.id);
 }
 LS.set('chat_groups',chatGroups);LS.set('seq_examples_added',true);save();keepNow();
}
const seqUploads={'gene_fragment_840bp.fasta':()=>seqGene,'reference_dna_444nt.fasta':()=>seqReference,'hbb-seed-300nt.fasta':()=>seqPrefix};
const userBodyBeforeSeq=userMessageBody;
userMessageBody=m=>seqUploads[m.seqFile]?'<div class="fasta-uploads"><span><b>'+esc(m.seqFile)+'</b><small>FASTA · '+seqUploads[m.seqFile]().length+' bp</small></span></div>'+esc(m.text):userBodyBeforeSeq(m);
