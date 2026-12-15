// Source IDs also resolve conversation outputs saved by earlier desktop builds.
const conversationSources={
  'fav-camini-v3':'example-linker',
  'fav-votu00417-rdrp':'example-nexominer-struct',
  'fav-crop-score':'example-completed-fasta'
};
(function(){
  if(typeof runState!=='object'||!runState)return;
  runState.collection||={};
  const seed=(id,d)=>{if(!runState.collection[id]&&!runState.removedFiles?.favorites?.includes(id))runState.collection[id]={...d,session:conversationSources[id]}};

  seed('fav-camini-v3',{
    name:'钙结合微蛋白 CaM-mini v3',kind:'蛋白质',
    summary:'设计稿 · 64 aa · 演示数据',tags:'蛋白设计,EF-hand',
    source:'对话产物',
    versions:[{file:'CaM-mini_v3.fasta',
      body:'>CaM-mini_v3 designed calcium-binding miniprotein (demo)\n'+
        'SEEEIREAFRVFDKDGNGYISAAELRHVMTNLGEKLTDEEVDEMIREADIDGDGQVNYEEF\nVQMM\n'}]
  });

  seed('fav-votu00417-rdrp',{
    name:'vOTU_00417 RdRp 核心区',kind:'蛋白质',
    summary:'残基 201–468 · pLDDT 89.2 · 演示数据',tags:'暗病毒,RdRp',
    source:'对话产物',
    versions:[{file:'vOTU_00417_rdrp_core.fasta',
      body:'>vOTU_00417|RdRp core 201-468 (demo)\n'+
        'MKNTIYSLSDLSKRLNLPQHIAQTIYDSDFSKRTHFSMDYSKFDSTLSSQLFSAIKQQLLH\n'+
        'LSDHEIDLIDAIYHSNHLYNNRYYIVDGDLVSGDRGTSLFNTIANRLLMEYAFSKLDFNLH\n'+
        'DVKLLAFGDDLIVSVSDEIDTAWLIDTINSTYGMTVTSADKSSTFTQLSYNEATFLKRGFV\n'+
        'KHPKLDKTTWFAPLDRSSILSSLHWVKKGQFHDAIDSLRSLSLHSGPNFYDQLSNQLSTLF\n'+
        'ADSGVKLNFS\n'}]
  });

  seed('fav-crop-score',{
    name:'三份作物材料抗病评分',kind:'评分表',
    summary:'3 份材料 · 4 项指标 · 演示数据',tags:'抗病,评分',
    source:'对话产物',
    versions:[{file:'crop_resistance_score.csv',
      body:'材料,发病率(%),病情指数,产量损失(%),加权总分\n'+
        '材料 A,12.4,18.6,6.1,82.3\n'+
        '材料 B,27.8,35.2,14.7,61.5\n'+
        '材料 C,9.1,13.4,4.8,88.0\n'}]
  });
})();
