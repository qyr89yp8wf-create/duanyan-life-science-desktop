// Source IDs also resolve conversation outputs saved by earlier desktop builds.
const conversationSources={
  'fav-virome-rdrp':'example-virome-full',
  'fav-crop-score':'example-completed-fasta'
};
(function(){
  if(typeof runState!=='object'||!runState)return;
  runState.collection||={};
  // 旧版示例和对话里的结果对不上：评分表换成同一组总分，64 aa 的设计稿去掉（对话里是 72 aa）。
  if(runState.collection['fav-crop-score']?.versions?.[0]?.body?.includes('9.1,13.4,4.8,88.0'))delete runState.collection['fav-crop-score'];
  delete runState.collection['fav-camini-v3'];
  const seed=(id,d)=>{if(!runState.collection[id]&&!runState.removedFiles?.favorites?.includes(id))runState.collection[id]={...d,session:conversationSources[id]}};

  // 旧示例的 RdRp 收藏随旧对话一起换掉；用户改过名称或内容的留着。
  if(runState.collection['fav-votu00417-rdrp']?.name==='vOTU_00417 RdRp 核心区')delete runState.collection['fav-votu00417-rdrp'];
  const rdrp=window.viromeData?.cases.full.tables.rdrps.rows.find(r=>r.rdrp_aa_length===691);
  if(rdrp)seed('fav-virome-rdrp',{
    name:'Uukuvirus dabieshanense RdRp',kind:'蛋白质',
    summary:'691 aa · 样本 V350286944_L04_14 · 示例数据',tags:'暗病毒,RdRp',
    source:'对话产物',
    versions:[{file:'Uukuvirus_dabieshanense_RdRp.fasta',
      body:'>'+rdrp.rdrp_id+' '+rdrp.contig_id+' 691 aa\n'+rdrp.rdrp_aa_seq.match(/.{1,60}/g).join('\n')+'\n'}]
  });

  seed('fav-crop-score',{
    name:'三份作物材料抗病评分',kind:'评分表',
    summary:'3 份材料 · 4 项指标 · 示例数据',tags:'抗病,评分',
    source:'对话产物',
    versions:[{file:'crop_resistance_score.csv',
      body:'材料,发病率(%),病情指数,产量损失(%),加权总分\n'+
        '材料 A,12.4,18.6,6.1,82\n'+
        '材料 B,9.1,13.4,4.8,91\n'+
        '材料 C,27.8,35.2,14.7,76\n'}]
  });
})();
