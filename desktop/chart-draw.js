// 科研图表：每种图写清楚需要的列、怎么算、怎么画。画出来是一段自带样式的 SVG，预览、PNG、SVG 文件用的是同一段。
const plotInk={text:'#1B2B3C',soft:'#5A6B7B',axis:'#8796A5',grid:'#E6EBF0',none:'#B8C4CF',up:'#E8743B',down:'#2B5BA8'};
// 相邻和任意两色在色弱模拟下都分得开；第 8 组起归到灰色，靠图上的文字区分。
const plotHues=['#2B5BA8','#E8743B','#17A398','#F2C14E','#6CC0F0','#17395C','#A2402F'];
const hueOf=i=>plotHues[i]||plotInk.none;
const plotWide=540;
const plotFont='Arial,Helvetica,\'PingFang SC\',\'Microsoft YaHei\',sans-serif';
const blank=v=>/^(|na|n\/a|nan|null|none|-|—)$/i.test(String(v??'').trim());
const numeric=v=>{if(blank(v))return NaN;const s=String(v).trim().replace(/^−/,'-').replace(/(\d),(?=\d{3}\b)/g,'$1');return s===''?NaN:Number(s);};
const plain=v=>esc(String(v));
const fix=(v,d=1)=>String(+v.toFixed(d));
const sig=(v,n=3)=>!Number.isFinite(v)?'—':v===0?'0':Math.abs(v)<1e-3||Math.abs(v)>=1e6?v.toExponential(n-1).replace('e+','e').replace(/^(-?[\d.]+)e(-?\d+)$/,'$1×10^$2'):String(+v.toPrecision(n));
// 上标只在图里用；文字里写成 1.2e-5。
const sci=v=>!Number.isFinite(v)?'—':v!==0&&Math.abs(v)<1e-3?v.toExponential(1):String(+v.toPrecision(3));
const thousands=n=>String(n).replace(/\B(?=(\d{3})+$)/g,',');
const quantile=(a,q)=>{const i=(a.length-1)*q,l=Math.floor(i);return a[l]+(a[Math.min(l+1,a.length-1)]-a[l])*(i-l);};
const average=a=>a.reduce((x,y)=>x+y,0)/a.length;
const spread=a=>{const m=average(a);return a.length>1?Math.sqrt(a.reduce((x,y)=>x+(y-m)**2,0)/(a.length-1)):0;};
function plotTicks(lo,hi,want=5){
 if(!(hi>lo)){hi=lo+(Math.abs(lo)||1);lo-=Math.abs(lo)||1;}
 const raw=(hi-lo)/want,base=10**Math.floor(Math.log10(raw)),step=[1,2,2.5,5,10].map(k=>k*base).find(s=>s>=raw*.999),out=[];
 for(let v=Math.ceil(lo/step-1e-9)*step;v<=hi+step*1e-6;v+=step)out.push(Math.abs(v)<step*1e-6?0:+v.toPrecision(10));
 return out;
}
const label=(x,y,text,{size=12,fill=plotInk.text,at='middle',weight=400,extra=''}={})=>'<text x="'+fix(x)+'" y="'+fix(y)+'" font-size="'+size+'" fill="'+fill+'" text-anchor="'+at+'"'+(weight!==400?' font-weight="'+weight+'"':'')+extra+'>'+plain(text)+'</text>';
const stroke=(x1,y1,x2,y2,color=plotInk.axis,w=1,extra='')=>'<line x1="'+fix(x1)+'" y1="'+fix(y1)+'" x2="'+fix(x2)+'" y2="'+fix(y2)+'" stroke="'+color+'" stroke-width="'+w+'"'+extra+'/>';
const tip=text=>' data-tip="'+plain(text).replace(/"/g,'&quot;')+'"';
// 估算文字宽度：中文按整字宽，拉丁字母按 0.56。
const widthOf=(text,size=12)=>[...String(text)].reduce((n,c)=>n+(c>'\u2e80'?1:/[ilj.,'|]/.test(c)?.3:/[A-Z0-9mw]/.test(c)?.64:.54),0)*size;
const clip=(text,max,size=12)=>{let s=String(text);if(widthOf(s,size)<=max)return s;while(s&&widthOf(s+'…',size)>max)s=s.slice(0,-1);return s+'…';};
// 坐标轴：四周只留左和下两条线，网格很淡。
function axes({x,y,w,h,xs,ys,xt,yt,xl,yl,fx=v=>String(v),fy=v=>String(v),gridX=false,gridY=true}){
 let out='';
 for(const v of yt){const p=ys(v);if(gridY)out+=stroke(x,p,x+w,p,plotInk.grid);out+=stroke(x-4,p,x,p)+label(x-8,p+4,fy(v),{fill:plotInk.soft,at:'end'});}
 for(const v of xt){const p=xs(v);if(gridX)out+=stroke(p,y,p,y+h,plotInk.grid);out+=stroke(p,y+h,p,y+h+4)+label(p,y+h+19,fx(v),{fill:plotInk.soft});}
 out+=stroke(x,y,x,y+h)+stroke(x,y+h,x+w,y+h);
 if(xl)out+=label(x+w/2,y+h+42,clip(xl,w,13),{size:13});
 if(yl)out+='<text transform="translate('+fix(x-50)+' '+fix(y+h/2)+') rotate(-90)" font-size="13" fill="'+plotInk.text+'" text-anchor="middle">'+plain(clip(yl,h,13))+'</text>';
 return out;
}
const legendRow=(items,x,y,max=9999)=>{let out='',cx=x,cy=y;for(const [text,color,shape] of items){const w=widthOf(text)+30;if(cx>x&&cx+w>max){cx=x;cy+=20;}out+=(shape==='line'?stroke(cx,cy-4,cx+14,cy-4,color,2.5):'<circle cx="'+fix(cx+6)+'" cy="'+fix(cy-4)+'" r="4.5" fill="'+color+'"/>')+label(cx+18,cy,text,{at:'start'});cx+=w;}return {out:'<g class="plot-key">'+out+'</g>',rows:(cy-y)/20+1};};
const legendRows=(items,x,max)=>legendRow(items,x,0,max).rows;
const mixHue=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
const ramp=(stops,t)=>{const k=Math.max(0,Math.min(1,t))*(stops.length-1),i=Math.min(stops.length-2,Math.floor(k));return mixHue(stops[i],stops[i+1],k-i);};
const twoWay=['#2B5BA8','#9DB9DE','#F5F6F7','#F3B596','#E8743B'],oneWay=['#EDF3FA','#8FB4DE','#2B5BA8','#17395C'];
// 等距抽样：同一份数据每次抽到的点相同。
const thin=(list,max)=>list.length<=max?list:Array.from({length:max},(_,i)=>list[Math.floor(i*list.length/max)]);

/* ---- 统计 ---- */
// 卡方分布的上尾概率：不完全伽马函数的级数和连分式。
function chiTail(x,k){
 if(!(x>0))return 1;
 const a=k/2,z=x/2,c=[76.18009172947146,-86.50532032941677,24.01409824083091,-1.231739572450155,.001208650973866179,-.000005395239384953];
 const lg=(()=>{let y=a,t=a+5.5;t-=(a+.5)*Math.log(t);let s=1.000000000190015;for(const v of c)s+=v/++y;return -t+Math.log(2.5066282746310005*s/a);})();
 if(z<a+1){let s=1/a,t=s;for(let n=1;n<500;n++){t*=z/(a+n);s+=t;if(Math.abs(t)<Math.abs(s)*1e-14)break;}return 1-s*Math.exp(-z+a*Math.log(z)-lg);}
 let b=z+1-a,c1=1e300,d=1/b,h=d;
 for(let i=1;i<500;i++){const an=-i*(i-a);b+=2;d=an*d+b;if(Math.abs(d)<1e-300)d=1e-300;c1=b+an/c1;if(Math.abs(c1)<1e-300)c1=1e-300;d=1/d;const del=d*c1;h*=del;if(Math.abs(del-1)<1e-14)break;}
 return Math.exp(-z+a*Math.log(z)-lg)*h;
}
// 一组的 Kaplan–Meier 估计，置信区间用 log-log 变换。
function survivalOf(rows){
 const times=[...new Set(rows.map(r=>r[0]))].sort((a,b)=>a-b),steps=[],lost=[];let s=1,v=0,median=null;
 for(const t of times){
  const risk=rows.filter(r=>r[0]>=t).length,dead=rows.filter(r=>r[0]===t&&r[1]).length,gone=rows.filter(r=>r[0]===t&&!r[1]).length;
  if(dead){
   s*=1-dead/risk;v+=risk>dead?dead/(risk*(risk-dead)):0;
   let lo=s,hi=s;if(s>0&&s<1){const e=1.959964*Math.sqrt(v)/Math.log(s);lo=s**Math.exp(-e);hi=s**Math.exp(e);if(lo>hi)[lo,hi]=[hi,lo];}
   steps.push([t,+s.toFixed(5),+lo.toFixed(5),+hi.toFixed(5)]);if(median===null&&s<=.5+1e-12)median=t;
  }
  if(gone)lost.push([t,+s.toFixed(5),gone]);
 }
 return {n:rows.length,events:rows.filter(r=>r[1]).length,steps,lost,median,end:times.at(-1)};
}
function logRank(groups){
 const k=groups.length,times=[...new Set(groups.flat().filter(r=>r[1]).map(r=>r[0]))].sort((a,b)=>a-b);
 const diff=Array(k).fill(0),cov=Array.from({length:k},()=>Array(k).fill(0));
 for(const t of times){
  const risk=groups.map(g=>g.filter(r=>r[0]>=t).length),dead=groups.map(g=>g.filter(r=>r[0]===t&&r[1]).length),n=risk.reduce((a,b)=>a+b),d=dead.reduce((a,b)=>a+b);
  if(!n)continue;
  for(let i=0;i<k;i++){
   diff[i]+=dead[i]-d*risk[i]/n;
   if(n>1)for(let j=0;j<k;j++)cov[i][j]+=d*(n-d)/(n-1)*(risk[i]/n)*((i===j?1:0)-risk[j]/n);
  }
 }
 const m=k-1,a=Array.from({length:m},(_,i)=>[...cov[i].slice(0,m),diff[i]]);
 for(let i=0;i<m;i++){
  let p=i;for(let r=i+1;r<m;r++)if(Math.abs(a[r][i])>Math.abs(a[p][i]))p=r;
  if(Math.abs(a[p][i])<1e-12)return null;
  [a[i],a[p]]=[a[p],a[i]];
  for(let r=0;r<m;r++)if(r!==i){const f=a[r][i]/a[i][i];for(let c=i;c<=m;c++)a[r][c]-=f*a[i][c];}
 }
 const chi=diff.slice(0,m).reduce((s,v,i)=>s+v*a[i][m]/a[i][i],0);
 return {chi,df:m,p:chiTail(chi,m)};
}
// 平均连接法聚类，返回叶子顺序。
function clusterOrder(rows){
 const dist=(a,b)=>{let s=0,n=0;for(let i=0;i<a.length;i++)if(a[i]!=null&&b[i]!=null){s+=(a[i]-b[i])**2;n++;}return n?Math.sqrt(s/n):9e9;};
 const n=rows.length,d=rows.map(a=>rows.map(b=>dist(a,b)));let live=rows.map((_,i)=>({id:i,leaf:[i]}));
 while(live.length>1){
  let best=[0,1],min=Infinity;
  for(let i=0;i<live.length;i++)for(let j=i+1;j<live.length;j++){const v=d[live[i].id][live[j].id];if(v<min){min=v;best=[i,j];}}
  const [i,j]=best,A=live[i],B=live[j];
  for(const c of live)if(c!==A&&c!==B)d[A.id][c.id]=d[c.id][A.id]=(d[A.id][c.id]*A.leaf.length+d[B.id][c.id]*B.leaf.length)/(A.leaf.length+B.leaf.length);
  // 让相邻的两端尽量接近
  const pairs=[[A.leaf,B.leaf],[A.leaf,[...B.leaf].reverse()],[[...A.leaf].reverse(),B.leaf],[[...A.leaf].reverse(),[...B.leaf].reverse()]];
  A.leaf=pairs.sort((p,q)=>dist(rows[p[0].at(-1)],rows[p[1][0]])-dist(rows[q[0].at(-1)],rows[q[1][0]]))[0].flat();live.splice(j,1);
 }
 return n?live[0].leaf:[];
}
const zRow=row=>{const v=row.filter(x=>x!=null),m=average(v),s=spread(v);return row.map(x=>x==null?null:s?(x-m)/s:0);};
const residues={dna:'ACGT',rna:'ACGU',protein:'ACDEFGHIKLMNPQRSTVWY'};
const residueHue={dna:{A:'#14998B',C:'#2B5BA8',G:'#5FB5EB',T:'#E36B4E'},protein:c=>'DE'.includes(c)?'#C8502F':'KRH'.includes(c)?'#2B5BA8':'STNQYGC'.includes(c)?'#17A398':'#1B2B3C'};

/* ---- 每种图 ----
 fields 需要的列；build(取值函数, 行) 返回 {data, facts, notes} 或 {error}；draw(data, 选项) 返回 {w,h,body,notes}；table 是绘图数据。 */
const chartKinds={
'chart-volcano':{
 overview:'每个点是一个基因。横轴是倍数变化，纵轴是显著性，越靠上越显著。超过两条阈值线的基因按上调、下调着色，并标出最显著的几个。',
 accept:'CSV、TSV、TXT',job:'统计上调和下调',
 fields:[{k:'name',label:'基因名',type:'any',need:true,match:/^(gene|symbol|gene.?(name|symbol|id)|id|name|feature|基因(名|名称)?|)$/i,names:'gene、symbol、基因名',note:'用来在图上标注'},
  {k:'lfc',label:'log2FC',type:'num',need:true,match:/log2?.?_?(fc|fold)|^lfc$|avg_log|倍数/i,names:'log2FC、log2FoldChange、avg_log2FC',note:'以 2 为底的倍数变化'},
  {k:'p',label:'p 值',type:'num',need:true,match:/p.?adj|adj.*p|fdr|q.?val|padj|校正/i,second:/^p$|p.?val|^p值$|显著/i,names:'padj、FDR、p_val_adj、pvalue',note:'0 到 1 之间；同时有校正 p 值时优先用校正后的'}],
 opts:[{k:'fc',label:'倍数阈值',list:[['0.5','|log2FC| ≥ 0.5'],['1','|log2FC| ≥ 1'],['1.5','|log2FC| ≥ 1.5'],['2','|log2FC| ≥ 2']],def:'1'},{k:'p',label:'p 值阈值',list:[['0.05','p < 0.05'],['0.01','p < 0.01'],['0.001','p < 0.001']],def:'0.05'},{k:'top',label:'标注基因',list:[['0','不标注'],['5','前 5 个'],['10','前 10 个'],['20','前 20 个']],def:'10'}],
 method:['上调：log2FC 不小于倍数阈值，且 p 值小于 p 阈值；下调方向相反。','标注的基因按 p 值从小到大选取。','p 值为 0 时，按表中最小的非零 p 值除以 10 绘制，并在图下注明。'],
 build(get,rows,cols){
  const pts=[];let bad=0,zero=0,min=Infinity;
  for(const r of rows){const x=numeric(get(r,'lfc')),p=numeric(get(r,'p'));if(!Number.isFinite(x)||!(p>=0&&p<=1)){bad++;continue;}if(p===0)zero++;else min=Math.min(min,p);pts.push([String(get(r,'name')),x,p]);}
  if(pts.length<2)return {error:'「'+cols.p+'」里没有 0 到 1 之间的 p 值，或「'+cols.lfc+'」不是数字'};
  const floor=(min<Infinity?min:1e-300)/10,all=pts.map(([n,x,p])=>[n,+x.toPrecision(5),+(-Math.log10(p||floor)).toPrecision(5),+p.toPrecision(4)]);
  // 任何阈值下都不会入选的点才抽样，所以上调、下调的计数始终准确。
  const maybe=all.filter(a=>Math.abs(a[1])>=.5&&a[3]<.05),rest=all.filter(a=>!(Math.abs(a[1])>=.5&&a[3]<.05)),kept=thin(rest,Math.max(1500,5000-maybe.length));
  return {data:{pts:[...kept,...maybe],n:all.length,cut:rest.length-kept.length,adj:/adj|fdr|q|校正/i.test(cols.p)},skipped:bad,notes:zero?[zero+' 个基因的 p 值为 0，按 '+sci(floor)+' 画出']:[]};
 },
 split(d,o){const up=[],down=[],none=[];for(const a of d.pts)(a[3]<+o.p&&a[1]>=+o.fc?up:a[3]<+o.p&&a[1]<=-o.fc?down:none).push(a);return {up,down,none,same:d.n-up.length-down.length};},
 say(d,o){const s=this.split(d,o),best=[...s.up,...s.down].sort((a,b)=>b[2]-a[2])[0];return '按 |log2FC| ≥ '+o.fc+'、'+(d.adj?'校正 ':'')+'p < '+o.p+' 划分，'+thousands(d.n)+' 个基因里有 '+s.up.length+' 个上调、'+s.down.length+' 个下调。'+(best?'最显著的是 '+best[0]+'，log2FC 为 '+sci(best[1])+'，p 值为 '+sci(best[3])+'。':'没有基因同时满足这两个条件。');},
 facts(d,o){const s=this.split(d,o);return [['参与绘制的基因',d.n],['上调',s.up.length],['下调',s.down.length],['不显著',s.same]];},
 draw(d,o){
  const W=plotWide,H=430,x=66,y=52,w=W-x-20,h=H-y-58,s=this.split(d,o),reach=Math.max(1,...d.pts.map(a=>Math.abs(a[1])))*1.06,top=Math.max(2,...d.pts.map(a=>a[2]))*1.08;
  const xs=v=>x+(v+reach)/(2*reach)*w,ys=v=>y+h-v/top*h,py=ys(-Math.log10(+o.p));
  let b=legendRow([['上调 '+thousands(s.up.length),plotInk.up],['下调 '+thousands(s.down.length),plotInk.down],['不显著 '+thousands(s.same),plotInk.none]],x,24).out+axes({x,y,w,h,xs,ys,xt:plotTicks(-reach,reach,6),yt:plotTicks(0,top,5),xl:'log2 倍数变化',yl:'−log10 '+(d.adj?'校正 p 值':'p 值')});
  const dash=' stroke-dasharray="4 4"';b+=stroke(x,py,x+w,py,plotInk.axis,1,dash)+stroke(xs(-o.fc),y,xs(-o.fc),y+h,plotInk.axis,1,dash)+stroke(xs(+o.fc),y,xs(+o.fc),y+h,plotInk.axis,1,dash);
  const dot=(a,c,r,op)=>'<circle cx="'+fix(xs(a[1]))+'" cy="'+fix(ys(a[2]))+'" r="'+r+'" fill="'+c+'" fill-opacity="'+op+'"'+tip(a[0]+'\nlog2FC '+sci(a[1])+'\np 值 '+sci(a[3]))+'/>';
  b+=s.none.map(a=>dot(a,plotInk.none,2.2,.6)).join('')+s.down.map(a=>dot(a,plotInk.down,3,.8)).join('')+s.up.map(a=>dot(a,plotInk.up,3,.8)).join('');
  // 文字从上往下放，压到别的文字就换位置，放不下就不标。
  const best=[...s.up,...s.down].sort((p,q)=>q[2]-p[2]).slice(0,+o.top),taken=best.map(a=>[xs(a[1])-2.5,ys(a[2])-2.5,xs(a[1])+2.5,ys(a[2])+2.5]);
  for(const a of best){
   const px=xs(a[1]),pz=ys(a[2]),tw=widthOf(a[0],11.5),right=a[1]>=0;
   for(const [dx,dy,at] of [[right?7:-7,4,right?'start':'end'],[right?-7:7,4,right?'end':'start'],[0,-8,'middle'],[0,16,'middle']]){
    const l=at==='start'?px+dx:at==='end'?px+dx-tw:px-tw/2,box=[l-2,pz+dy-11,l+tw+2,pz+dy+3];
    if(box[0]<x||box[2]>x+w||box[1]<y-8||taken.some(t=>box[0]<t[2]&&box[2]>t[0]&&box[1]<t[3]&&box[3]>t[1]))continue;
    taken.push(box);b+=label(px+dx,pz+dy,a[0],{size:11.5,at});break;
   }
  }
  return {w:W,h:H,body:b,notes:d.cut?['为保证显示清晰，不显著的点经抽样绘制，省略 '+thousands(d.cut)+' 个；计数按全部基因计算']:[]};
 },
 table(d,o){const s=this.split(d,o),kind=new Map([...s.up.map(a=>[a,'上调']),...s.down.map(a=>[a,'下调'])]);return [['基因','log2FC','p 值','分类'],...[...d.pts].sort((a,b)=>b[2]-a[2]).map(a=>[a[0],a[1],a[3],kind.get(a)||'不显著'])];},
 sample(){const r=seqRandom(11),g=()=>Math.sqrt(-2*Math.log(r()||1e-9))*Math.cos(6.28318*r()),named=['CXCL10','ISG15','IFIT1','STAT1','IRF7','MX1','OAS1','GBP1','MKI67','TOP2A','CCNB1','CDK1','MYC','TYMS'];
  return ['gene,log2FoldChange,padj',...Array.from({length:900},(_,i)=>{const hit=i<named.length||r()<.13,dir=i<8?1:i<named.length?-1:r()<.55?1:-1,x=hit?dir*(1+Math.abs(g())*1.1+(i<named.length?1.1:0)):g()*.45,p=Math.min(1,10**-(Math.abs(x)*(hit?3.2:.7)*(.35+r())+(i<named.length?5:0)));return (named[i]||'GENE'+String(i).padStart(4,'0'))+','+x.toFixed(4)+','+p.toExponential(3);})].join('\n');}
},
'chart-heatmap':{
 overview:'一行一个基因，一列一个样本，颜色表示表达高低。默认按行标准化后，将变化相似的基因相邻排列。',
 accept:'CSV、TSV、TXT',job:'标准化并聚类',
 fields:[{k:'name',label:'基因名',type:'text',need:true,match:/^(gene|symbol|gene.?(name|symbol|id)|id|name|feature|基因(名|名称)?|)$/i,loose:true,names:'gene、symbol、基因名',note:'每行一个基因'},
  {k:'values',label:'样本数值',type:'many',need:true,names:'其余的数值列',note:'两列以上，每列一个样本'}],
 opts:[{k:'scale',label:'数值',list:[['row','按行标准化'],['raw','原始数值']],def:'row'},{k:'order',label:'基因顺序',list:[['cluster','相似基因相邻排列'],['file','按文件顺序']],def:'cluster'}],
 method:['按行标准化：每个数值减去该基因的均值，再除以标准差。','聚类：基因之间的欧氏距离，平均连接法。','超过 60 个基因时，取方差最大的 60 个；超过 30 个样本时，取前 30 个。'],
 build(get,rows,cols,names){
  const use=names.values.slice(0,30),all=rows.map(r=>[String(get(r,'name')),use.map(c=>{const v=numeric(r[c.i]);return Number.isFinite(v)?+v.toPrecision(5):null;})]).filter(r=>r[1].filter(v=>v!=null).length>1);
  if(all.length<2)return {error:'至少需要 2 个基因，每个基因 2 个以上的数值'};
  let list=all;if(all.length>60){const keep=new Set([...all].sort((a,b)=>spread(b[1].filter(v=>v!=null))-spread(a[1].filter(v=>v!=null))).slice(0,60));list=all.filter(r=>keep.has(r));}
  return {data:{cols:use.map(c=>c.name),rows:list,n:all.length,wide:names.values.length},skipped:rows.length-all.length,notes:[]};
 },
 shown(d,o){const rows=d.rows.map(r=>[r[0],o.scale==='row'?zRow(r[1]):r[1]]),order=o.order==='cluster'?clusterOrder(rows.map(r=>r[1])):rows.map((_,i)=>i);return order.map(i=>[...rows[i],d.rows[i][1]]);},
 say(d,o){const m=d.rows.reduce((n,r)=>n+r[1].filter(v=>v==null).length,0);return '画出 '+d.rows.length+' 个基因在 '+d.cols.length+' 个样本里的表达'+(d.n>d.rows.length?'，是 '+thousands(d.n)+' 个基因里方差最大的 '+d.rows.length+' 个':'')+'。'+(o.scale==='row'?'颜色是按行标准化后的数值，只适合比较同一个基因在样本之间的高低。':'')+(m?'有 '+m+' 个缺失值，在图上留空。':'');},
 facts:d=>[['基因',d.rows.length],['样本',d.cols.length],['缺失值',d.rows.reduce((n,r)=>n+r[1].filter(v=>v==null).length,0)]],
 draw(d,o){
  const list=this.shown(d,o),left=Math.min(130,Math.max(48,...list.map(r=>widthOf(r[0],11)))+14),W=plotWide,ch=Math.max(11,Math.min(24,Math.round(420/list.length))),head=Math.min(96,Math.max(...d.cols.map(c=>widthOf(c,11.5)))*.72+18),x=left+6,y=Math.max(34,head),w=W-x-78,cw=w/d.cols.length,h=ch*list.length;
  const vals=list.flatMap(r=>r[1]).filter(v=>v!=null),z=o.scale==='row',hi=z?Math.max(1,Math.min(2.5,Math.max(...vals.map(Math.abs)))):Math.max(...vals),lo=z?-hi:Math.min(...vals),hue=v=>v==null?'#FFFFFF':ramp(z?twoWay:oneWay,(v-lo)/((hi-lo)||1));
  let b=d.cols.map((c,i)=>'<text transform="translate('+fix(x+cw*(i+.5)+3)+' '+fix(y-8)+') rotate(-45)" font-size="11.5" fill="'+plotInk.text+'">'+plain(clip(c,110,11.5))+'</text>').join('');
  list.forEach((r,j)=>{b+=label(x-7,y+ch*(j+.5)+3.8,clip(r[0],left-10,11),{size:Math.min(11,ch-1),at:'end'});r[1].forEach((v,i)=>{b+='<rect x="'+fix(x+cw*i,2)+'" y="'+fix(y+ch*j,2)+'" width="'+fix(cw-.8,2)+'" height="'+fix(ch-.8,2)+'" fill="'+hue(v)+'"'+(v==null?' stroke="'+plotInk.none+'" stroke-width=".6"':'')+tip(r[0]+' · '+d.cols[i]+'\n'+(r[2][i]==null?'缺失':'数值 '+sci(r[2][i])+(z?'\n标准化后 '+fix(v,2):'')))+'/>';});});
  const bx=x+w+18,bh=Math.min(150,h),n=30;for(let i=0;i<n;i++)b+='<rect x="'+fix(bx)+'" y="'+fix(y+bh*i/n,2)+'" width="12" height="'+fix(bh/n+.5,2)+'" fill="'+ramp(z?twoWay:oneWay,1-i/(n-1))+'"/>';
  b+=label(bx+17,y+9,fix(hi,1),{size:11,at:'start',fill:plotInk.soft})+label(bx+17,y+bh,fix(lo,1),{size:11,at:'start',fill:plotInk.soft})+(z?label(bx+17,y+bh/2+4,'0',{size:11,at:'start',fill:plotInk.soft}):'')+label(bx-2,y+bh+18,z?'标准化值':'数值',{size:11,at:'start',fill:plotInk.soft});
  return {w:W,h:Math.max(y+h,y+bh+22)+16,body:b,notes:[...(d.wide>d.cols.length?['共 '+d.wide+' 个样本，仅绘制前 '+d.cols.length+' 个']:[])]};
 },
 table(d,o){return [['基因',...d.cols],...this.shown(d,o).map(r=>[r[0],...r[1].map(v=>v==null?'':+v.toPrecision(5))])];},
 sample(){const r=seqRandom(23),genes=['ISG15','IFIT1','MX1','STAT1','OAS1','CXCL10','IRF7','GBP1','MKI67','TOP2A','CCNB1','CDK1','TYMS','PCNA','ACTB','GAPDH','IL7R','CCR7'];return ['gene,对照_1,对照_2,对照_3,处理_1,处理_2,处理_3',...genes.map((g,i)=>[g,...Array.from({length:6},(_,c)=>(6+i%4+(i<8?(c>2?2.6:0):i<14?(c>2?-2.2:0):0)+(r()-.5)*1.1).toFixed(2))].join(','))].join('\n');}
},
'chart-embed':{
 overview:'每个点是一个细胞或样本，位置来自表里已有的 UMAP、t-SNE 或 PCA 坐标。本插件仅负责绘图，不重新计算降维。',
 accept:'CSV、TSV、TXT',job:'统计各分群',
 fields:[{k:'x',label:'横坐标',type:'num',need:true,match:/(umap|tsne|t.sne|pc|dim|pca)[ _.-]?1$|^x$|横坐标/i,names:'UMAP_1、tSNE_1、PC1、x',note:'降维后的第一维'},
  {k:'y',label:'纵坐标',type:'num',need:true,match:/(umap|tsne|t.sne|pc|dim|pca)[ _.-]?2$|^y$|纵坐标/i,names:'UMAP_2、tSNE_2、PC2、y',note:'降维后的第二维'},
  {k:'group',label:'分群',type:'any',match:/cluster|cell.?type|label|group|louvain|leiden|condition|分群|分组|类型/i,names:'cluster、cell_type、leiden',note:'未提供时所有点使用同一种颜色'}],
 opts:[{k:'tag',label:'分群名称',list:[['plot','写在图上'],['side','放在图例']],def:'plot'},{k:'size',label:'点大小',list:[['1.6','小'],['2.4','中'],['3.4','大']],def:'2.4'}],
 method:['直接使用表里的坐标，不重新降维。','分群名称置于该群坐标的中位数位置。','细胞数最多的 7 群各用一种颜色，其余用灰色，以名称区分。'],
 build(get,rows,cols){
  const pts=[];for(const r of rows){const x=numeric(get(r,'x')),y=numeric(get(r,'y'));if(Number.isFinite(x)&&Number.isFinite(y))pts.push([+x.toPrecision(5),+y.toPrecision(5),cols.group?String(get(r,'group')).trim()||'未标注':'']);}
  if(pts.length<3)return {error:'「'+cols.x+'」「'+cols.y+'」里可用的坐标不足 3 个'};
  const by=new Map();for(const p of pts)by.has(p[2])?by.get(p[2]).push(p):by.set(p[2],[p]);
  if(by.size>40)return {error:'「'+cols.group+'」有 '+by.size+' 种取值，不符合分群特征，请更换列'};
  const groups=[...by].map(([name,list])=>({name,n:list.length,x:quantile(list.map(p=>p[0]).sort((a,b)=>a-b),.5),y:quantile(list.map(p=>p[1]).sort((a,b)=>a-b),.5)})).sort((a,b)=>b.n-a.n);
  const at=new Map(groups.map((g,i)=>[g.name,i])),kept=thin(pts,5000);
  return {data:{pts:kept.map(p=>[p[0],p[1],at.get(p[2])]),groups,n:pts.length,xl:cols.x,yl:cols.y},skipped:rows.length-pts.length,notes:[]};
 },
 say:d=>{const g=d.groups;return g.length<2?'画出 '+thousands(d.n)+' 个点，未选择分群列，所有点使用同一种颜色。':thousands(d.n)+' 个细胞分成 '+g.length+' 群，最大的是「'+g[0].name+'」，有 '+thousands(g[0].n)+' 个，占 '+fix(g[0].n/d.n*100,1)+'%。';},
 facts:d=>[['细胞',d.n],['分群',d.groups.length],...d.groups.slice(0,8).map(g=>[g.name||'全部',g.n])],
 draw(d,o){
  const many=d.groups.length>1,side=many&&o.tag==='side',W=plotWide,x=24,y=20,h=380,w=side?W-x-176:W-x-24,X=d.pts.map(p=>p[0]),Y=d.pts.map(p=>p[1]),range=a=>[a.reduce((m,v)=>Math.min(m,v)),a.reduce((m,v)=>Math.max(m,v))],[x0,x1]=range(X),[y0,y1]=range(Y),pad=.05;
  const xs=v=>x+(pad+(v-x0)/((x1-x0)||1)*(1-2*pad))*w,ys=v=>y+h-(pad+(v-y0)/((y1-y0)||1)*(1-2*pad))*h,color=i=>many?hueOf(i):plotHues[0];
  let b=[...d.pts].sort((p,q)=>p[2]-q[2]).map(p=>'<circle cx="'+fix(xs(p[0]))+'" cy="'+fix(ys(p[1]))+'" r="'+o.size+'" fill="'+color(p[2])+'" fill-opacity=".75"'+tip((d.groups[p[2]].name||'坐标')+'\n'+fix(p[0],2)+'，'+fix(p[1],2))+'/>').join('');
  if(many&&!side){const taken=[];for(const g of d.groups){const text=clip(g.name,150,12.5),tw=widthOf(text,12.5),px=Math.max(x+tw/2,Math.min(x+w-tw/2,xs(g.x)));let py=ys(g.y);for(let k=0;k<12&&taken.some(t=>Math.abs(t[0]-px)<(t[2]+tw)/2+4&&Math.abs(t[1]-py)<16);k++)py=ys(g.y)+(k%2?-1:1)*16*Math.ceil((k+1)/2);taken.push([px,py,tw]);b+=label(px,py+4,text,{size:12.5,weight:600,extra:' stroke="#fff" stroke-width="3.5" stroke-linejoin="round" paint-order="stroke"'});}}
  if(side)d.groups.slice(0,22).forEach((g,i)=>{const gy=y+14+i*19;b+='<circle cx="'+(x+w+16)+'" cy="'+(gy-4)+'" r="4.5" fill="'+color(i)+'"/>'+label(x+w+28,gy,clip(g.name+' '+thousands(g.n),140),{at:'start'});});
  const ox=x,oy=y+h+14;b+=stroke(ox,oy,ox+54,oy,plotInk.text,1.2)+stroke(ox,oy,ox,oy-54,plotInk.text,1.2)+'<path d="M'+(ox+54)+' '+(oy-3.5)+'l6 3.5-6 3.5zM'+(ox-3.5)+' '+(oy-54)+'l3.5-6 3.5 6z" fill="'+plotInk.text+'"/>'+label(ox+66,oy+4,clip(d.xl,150,11.5),{size:11.5,at:'start'})+'<text transform="translate('+(ox-6)+' '+(oy-66)+') rotate(-90)" font-size="11.5" fill="'+plotInk.text+'">'+plain(clip(d.yl,120,11.5))+'</text>';
  return {w:W,h:oy+18,body:b,notes:d.pts.length<d.n?['共 '+thousands(d.n)+' 个点，均匀抽取 '+thousands(d.pts.length)+' 个画出；各群细胞数按全部数据计算']:[]};
 },
 table:d=>[[d.xl,d.yl,'分群'],...d.pts.map(p=>[p[0],p[1],d.groups[p[2]].name])],
 sample(){const r=seqRandom(31),g=()=>Math.sqrt(-2*Math.log(r()||1e-9))*Math.cos(6.28318*r()),sets=[['CD4 T 细胞',-5,3,1.3,.9,230],['CD8 T 细胞',-3.2,-1.2,1,.8,150],['B 细胞',5.5,4.6,.9,.8,110],['NK 细胞',-6.8,-3.8,.8,.7,80],['单核细胞',4.6,-3.8,1.3,1,170],['树突状细胞',1.6,-5.8,.7,.6,50]];return ['UMAP_1,UMAP_2,cell_type',...sets.flatMap(([n,x,y,a,b,k])=>Array.from({length:k},()=>(x+g()*a).toFixed(3)+','+(y+g()*b).toFixed(3)+','+n))].join('\n');}
},
'chart-box':{
 overview:'每组绘制中位数、四分位数和须线，可切换为小提琴图查看分布形状。样本较少时绘制全部数据点。',
 accept:'CSV、TSV、TXT',job:'计算各组分布',
 fields:[{k:'group',label:'分组',type:'text',match:/group|condition|treat|type|class|genotype|分组|组别|处理|类型/i,loose:true,names:'group、condition、分组',note:'没有分组列时，每个数值列作为一组'},
  {k:'value',label:'数值',type:'num',need:true,match:/value|expr|score|level|count|测量|数值|表达|评分|浓度/i,loose:true,names:'value、expression、score、数值',note:'要比较的指标'}],
 opts:[{k:'shape',label:'图形',list:[['box','箱线图'],['violin','小提琴图']],def:'box'},{k:'dots',label:'数据点',list:[['on','显示'],['off','不显示']],def:'on'}],
 method:['箱体为第 25 到第 75 百分位，中线为中位数。','须线延伸到 1.5 倍四分位距以内最远的数据点。','小提琴图用高斯核密度估计，带宽按 Silverman 规则。','只描述分布，不做组间检验。'],
 build(get,rows,cols,names){
  const by=new Map();let bad=0;
  if(cols.group)for(const r of rows){const v=numeric(get(r,'value')),g=String(get(r,'group')).trim();if(!Number.isFinite(v)||blank(g)){bad++;continue;}by.has(g)?by.get(g).push(v):by.set(g,[v]);}
  else for(const c of names.wide.length>1?names.wide:[{i:names.at.value,name:cols.value}]){const list=rows.map(r=>numeric(r[c.i])).filter(Number.isFinite);bad+=rows.length-list.length;if(list.length)by.set(c.name,list);}
  if(!by.size)return {error:'「'+cols.value+'」里没有数字'};
  if(by.size>16)return {error:(cols.group?'「'+cols.group+'」有 '+by.size+' 组':'有 '+by.size+' 个数值列')+'，一张图最多绘制 16 组，请更换列或先筛选数据'};
  return {data:{yl:cols.group||names.wide.length<2?cols.value:'数值',groups:[...by].map(([name,v])=>{v.sort((a,b)=>a-b);const q1=quantile(v,.25),q3=quantile(v,.75),i=(q3-q1)*1.5;return {name,n:v.length,q:[v.find(a=>a>=q1-i),q1,quantile(v,.5),q3,v.findLast(a=>a<=q3+i)].map(a=>+a.toPrecision(5)),mean:+average(v).toPrecision(5),sd:+spread(v).toPrecision(5),v:thin(v,v.length>400?200:400).map(a=>+a.toPrecision(5)),lo:v[0],hi:v.at(-1)};})},skipped:bad,notes:[]};
 },
 say:d=>{const g=[...d.groups].sort((a,b)=>b.q[2]-a.q[2]);return g.length<2?'共 '+g[0].n+' 个数值，中位数 '+sci(g[0].q[2])+'，四分位范围 '+sci(g[0].q[1])+' 到 '+sci(g[0].q[3])+'。':g.length+' 组里，「'+g[0].name+'」的中位数最高，为 '+sci(g[0].q[2])+'（n = '+g[0].n+'）；「'+g.at(-1).name+'」最低，为 '+sci(g.at(-1).q[2])+'（n = '+g.at(-1).n+'）。本图仅描述分布，未做组间检验。';},
 facts:d=>d.groups.map(g=>[g.name,'n = '+g.n+'，中位数 '+sci(g.q[2])]),
 draw(d,o){
  const W=plotWide,H=400,x=70,y=20,w=W-x-20,k=d.groups.length,tilt=d.groups.some(g=>widthOf(g.name)>w/k-8),h=H-y-(tilt?86:52),lo=Math.min(...d.groups.map(g=>g.lo)),hi=Math.max(...d.groups.map(g=>g.hi)),gap=(hi-lo||1)*.07,ys=v=>y+h-(v-lo+gap)/((hi-lo||1)+2*gap)*h,cx=i=>x+w*(i+.5)/k,bw=Math.min(76,w/k*.56);
  let b=axes({x,y,w,h,xs:v=>v,ys,xt:[],yt:plotTicks(lo-gap,hi+gap,5),yl:d.yl});
  d.groups.forEach((g,i)=>{
   const c=k>7?plotHues[0]:hueOf(i),m=cx(i),info=tip(g.name+'（n = '+g.n+'）\n中位数 '+sci(g.q[2])+'\n四分位 '+sci(g.q[1])+' 到 '+sci(g.q[3])),r=seqRandom(i+5);
   if(o.shape==='violin'&&g.v.length>2){
    const iqr=(g.q[3]-g.q[1])/1.34,s=Math.min(g.sd||Infinity,iqr||Infinity),band=.9*(Number.isFinite(s)?s:1)*g.n**-.2||1,a=Math.max(lo-gap,g.lo-band*2),z=Math.min(hi+gap,g.hi+band*2),pt=Array.from({length:49},(_,j)=>{const v=a+(z-a)*j/48;return [v,g.v.reduce((n,u)=>n+Math.exp(-(((v-u)/band)**2)/2),0)];}),max=Math.max(...pt.map(p=>p[1]))||1,half=Math.min(44,w/k*.4);
    b+='<path d="M'+pt.map(p=>fix(m+p[1]/max*half)+' '+fix(ys(p[0]))).join('L')+'L'+[...pt].reverse().map(p=>fix(m-p[1]/max*half)+' '+fix(ys(p[0]))).join('L')+'Z" fill="'+c+'" fill-opacity=".28" stroke="'+c+'" stroke-width="1.4"'+info+'/>';
    if(o.dots==='on')b+=g.v.map(v=>'<circle cx="'+fix(m+(r()-.5)*bw*.34)+'" cy="'+fix(ys(v))+'" r="2" fill="'+c+'" fill-opacity=".55"/>').join('');
    b+=stroke(m,ys(g.q[1]),m,ys(g.q[3]),plotInk.text,5)+'<circle cx="'+fix(m)+'" cy="'+fix(ys(g.q[2]))+'" r="3" fill="#fff" stroke="'+plotInk.text+'" stroke-width="1.4"/>';
   }else{
    b+=stroke(m,ys(g.q[0]),m,ys(g.q[1]),c,1.4)+stroke(m,ys(g.q[3]),m,ys(g.q[4]),c,1.4)+stroke(m-bw/4,ys(g.q[0]),m+bw/4,ys(g.q[0]),c,1.4)+stroke(m-bw/4,ys(g.q[4]),m+bw/4,ys(g.q[4]),c,1.4)+
     '<rect x="'+fix(m-bw/2)+'" y="'+fix(ys(g.q[3]))+'" width="'+fix(bw)+'" height="'+fix(Math.max(1,ys(g.q[1])-ys(g.q[3])))+'" fill="'+c+'" fill-opacity=".22" stroke="'+c+'" stroke-width="1.4"'+info+'/>';
    b+=(o.dots==='on'?g.v:g.v.filter(v=>v<g.q[0]||v>g.q[4])).map(v=>'<circle cx="'+fix(m+(o.dots==='on'?(r()-.5)*bw*.6:0))+'" cy="'+fix(ys(v))+'" r="2.3" fill="'+c+'" fill-opacity=".65"/>').join('')+stroke(m-bw/2,ys(g.q[2]),m+bw/2,ys(g.q[2]),plotInk.text,2.2);
   }
   b+=tilt?'<text transform="translate('+fix(m+4)+' '+fix(y+h+16)+') rotate(-32)" font-size="12" fill="'+plotInk.text+'" text-anchor="end">'+plain(clip(g.name,96))+'</text>':label(m,y+h+20,g.name)+label(m,y+h+36,'n = '+g.n,{size:11,fill:plotInk.soft});
  });
  const some=d.groups.filter(g=>g.v.length<g.n);
  return {w:W,h:H,body:b,notes:some.length&&o.dots==='on'?['数据点按每组最多 200 个抽样画出，分位数按全部数据计算']:[]};
 },
 table:d=>[['分组','样本数','下须','第 25 百分位','中位数','第 75 百分位','上须','均值','标准差'],...d.groups.map(g=>[g.name,g.n,...g.q,g.mean,g.sd])],
 sample(){const r=seqRandom(41),g=()=>Math.sqrt(-2*Math.log(r()||1e-9))*Math.cos(6.28318*r());return ['group,expression',...[['对照',5.2,.7],['低剂量',6.1,.8],['中剂量',7.4,.9],['高剂量',7.9,1.2]].flatMap(([n,m,s])=>Array.from({length:24},()=>n+','+(m+g()*s).toFixed(3)))].join('\n');}
},
'chart-line':{
 overview:'同一个横坐标有多次测量时，先取均值，再画误差线。适合时间曲线和剂量反应。',
 accept:'CSV、TSV、TXT',job:'计算均值和误差',
 fields:[{k:'x',label:'横坐标',type:'num',need:true,match:/time|hour|day|week|dose|conc|时间|小时|天|剂量|浓度|^x$/i,names:'time、day、dose、时间、剂量',note:'时间、剂量等连续数值'},
  {k:'y',label:'数值',type:'num',need:true,match:/value|expr|score|level|viab|volume|^od|^y$|数值|表达|活力|体积/i,loose:true,names:'value、viability、数值',note:'要展示的指标'},
  {k:'group',label:'分组',type:'any',match:/group|condition|treat|series|strain|genotype|分组|组别|处理/i,names:'group、treatment、分组',note:'未提供时绘制一条线'}],
 opts:[{k:'err',label:'误差线',list:[['sem','标准误'],['sd','标准差'],['none','不显示']],def:'sem'},{k:'scale',label:'横轴',list:[['linear','线性'],['log','对数']],def:'linear'}],
 method:['每组在同一横坐标上的重复测量取算术平均。','标准误 = 标准差 ÷ 样本数的平方根；只有一次测量时不画误差线。','横坐标均大于 0 时方可切换为对数。'],
 build(get,rows,cols){
  const by=new Map();let bad=0;
  for(const r of rows){const x=numeric(get(r,'x')),v=numeric(get(r,'y')),g=cols.group?String(get(r,'group')).trim()||'未标注':cols.y;if(!Number.isFinite(x)||!Number.isFinite(v)){bad++;continue;}const m=by.get(g)||new Map();by.set(g,m);m.has(x)?m.get(x).push(v):m.set(x,[v]);}
  if(!by.size)return {error:'「'+cols.x+'」「'+cols.y+'」里没有成对的数字'};
  if(by.size>12)return {error:'「'+cols.group+'」有 '+by.size+' 组，一张图最多绘制 12 条线，请更换列'};
  const lines=[...by].map(([name,m])=>({name,pts:[...m].sort((a,b)=>a[0]-b[0]).map(([x,v])=>[x,+average(v).toPrecision(5),+spread(v).toPrecision(5),v.length])}));
  if(Math.max(...lines.map(l=>l.pts.length))<2)return {error:'「'+cols.x+'」只有一个取值，无法绘制折线'};
  return {data:{xl:cols.x,yl:cols.y,lines},skipped:bad,notes:[]};
 },
 say:d=>{const end=d.lines.map(l=>({name:l.name,p:l.pts.at(-1)})).sort((a,b)=>b.p[1]-a.p[1]);return '画出 '+d.lines.length+' 条线，每条最多 '+Math.max(...d.lines.map(l=>l.pts.length))+' 个点。'+(end.length>1?'在各自最后一个点上，「'+end[0].name+'」的均值最高，为 '+sci(end[0].p[1])+'；「'+end.at(-1).name+'」最低，为 '+sci(end.at(-1).p[1])+'。':'最后一个点的均值是 '+sci(end[0].p[1])+'。');},
 facts:d=>d.lines.map(l=>[l.name,l.pts.length+' 个点，'+l.pts.reduce((n,p)=>n+p[3],0)+' 次测量']),
 draw(d,o){
  const W=plotWide,x=70,rows=d.lines.length>1?legendRows(d.lines.map(l=>[l.name,'']),70,W-10):0,y=18+rows*20,H=390+rows*8,w=W-x-24,h=H-y-58,all=d.lines.flatMap(l=>l.pts),err=p=>o.err==='none'||p[3]<2?0:o.err==='sd'?p[2]:p[2]/Math.sqrt(p[3]);
  const log=o.scale==='log'&&all.every(p=>p[0]>0),f=v=>log?Math.log10(v):v,x0=Math.min(...all.map(p=>f(p[0]))),x1=Math.max(...all.map(p=>f(p[0]))),a=Math.min(...all.map(p=>p[1]-err(p))),z=Math.max(...all.map(p=>p[1]+err(p))),gap=(z-a||1)*.08,lo=a>=0&&a-gap<0?0:a-gap,xs=v=>x+12+(f(v)-x0)/((x1-x0)||1)*(w-24),ys=v=>y+h-(v-lo)/(z+gap-lo)*h;
  const xt=log?(()=>{const t=[];for(let e=Math.floor(x0);e<=Math.ceil(x1);e++)for(const m of x1-x0<1.5?[1,2,5]:[1]){const v=+(m*10**e).toPrecision(3);if(Math.log10(v)>=x0-1e-9&&Math.log10(v)<=x1+1e-9)t.push(v);}return t.length>1?t:[...new Set(all.map(p=>p[0]))].slice(0,8);})():plotTicks(x0,x1,7);
  let b=(rows?legendRow(d.lines.map((l,i)=>[l.name,hueOf(i),'line']),x,18,W-10).out:'')+axes({x,y,w,h,xs,ys,xt,yt:plotTicks(lo,z+gap,5),xl:d.xl,yl:d.yl});
  d.lines.forEach((l,i)=>{const c=hueOf(i);b+='<path d="M'+l.pts.map(p=>fix(xs(p[0]))+' '+fix(ys(p[1]))).join('L')+'" fill="none" stroke="'+c+'" stroke-width="2" stroke-linejoin="round"/>';for(const p of l.pts){const e=err(p),px=xs(p[0]);if(e)b+=stroke(px,ys(p[1]-e),px,ys(p[1]+e),c,1.3)+stroke(px-4,ys(p[1]-e),px+4,ys(p[1]-e),c,1.3)+stroke(px-4,ys(p[1]+e),px+4,ys(p[1]+e),c,1.3);b+='<circle cx="'+fix(px)+'" cy="'+fix(ys(p[1]))+'" r="4" fill="'+c+'" stroke="#fff" stroke-width="1.2"'+tip(l.name+'\n'+d.xl+' '+p[0]+'\n均值 '+sci(p[1])+(e?' ± '+sci(e):'')+'\nn = '+p[3])+'/>';}});
  return {w:W,h:H,body:b,notes:[...(o.scale==='log'&&!log?['横坐标含 0 或负数，无法使用对数，仍按线性显示']:[]),...(o.err!=='none'&&all.some(p=>p[3]>1)?['误差线为'+(o.err==='sd'?'标准差':'标准误')]:[])]};
 },
 table:d=>[['分组',d.xl,'均值','标准差','标准误','样本数'],...d.lines.flatMap(l=>l.pts.map(p=>[l.name,p[0],p[1],p[2],+(p[2]/Math.sqrt(p[3])).toPrecision(4),p[3]]))],
 sample(){const r=seqRandom(53);return ['time_h,viability,group',...[['对照',0],['5 μM',.022],['20 μM',.05]].flatMap(([n,k])=>[0,12,24,36,48,72].flatMap(t=>[1,2,3,4].map(()=>t+','+(100*Math.exp(-k*t)+(r()-.5)*9).toFixed(2)+','+n)))].join('\n');}
},
'chart-enrich':{
 overview:'每个气泡是一条通路。横轴是基因比例，气泡大小是命中的基因数，颜色越深越显著。',
 accept:'CSV、TSV、TXT',job:'按显著性排序',
 fields:[{k:'term',label:'通路名',type:'text',need:true,match:/term|description|pathway|name|通路|条目|功能/i,loose:true,names:'Term、Description、Pathway、通路',note:'GO、KEGG 等条目名'},
  {k:'p',label:'p 值',type:'num',need:true,match:/p.?adj|adj.*p|fdr|q.?val|校正/i,second:/^p$|p.?val|^p值$/i,names:'p.adjust、FDR、pvalue',note:'0 到 1 之间；优先用校正后的'},
  {k:'count',label:'基因数',type:'ratio',need:true,match:/^count$|overlap|hits|gene.?(num|count)|基因数|命中/i,names:'Count、Overlap、基因数',note:'命中的基因个数；写成 12/200 时同时算出基因比例'},
  {k:'ratio',label:'基因比例',type:'ratio',match:/gene.?ratio|^ratio|rich|比例|富集倍数/i,names:'GeneRatio、RichFactor',note:'可写成 12/345；未提供时横轴使用基因数'}],
 opts:[{k:'top',label:'显示通路',list:[['10','前 10 条'],['15','前 15 条'],['20','前 20 条']],def:'15'}],
 method:['按 p 值从小到大取前 N 条，再按横轴数值排序。','GeneRatio 写成分数时先换算成小数。','仅负责绘图，不重新进行富集分析。'],
 build(get,rows,cols){
  const part=v=>{const m=String(v).trim().match(/^(\d+)\s*\/\s*(\d+)$/);return m?m[1]/m[2]:numeric(v);},list=[];
  const both=!cols.ratio&&rows.some(r=>/^\d+\s*\/\s*\d+$/.test(String(get(r,'count')).trim()));
  for(const r of rows){const p=numeric(get(r,'p')),n=numeric(String(get(r,'count')).split('/')[0]),x=cols.ratio?part(get(r,'ratio')):both?part(get(r,'count')):n;if(p>=0&&p<=1&&n>0&&Number.isFinite(x)&&!blank(get(r,'term')))list.push([String(get(r,'term')).trim(),+x.toPrecision(4),n,+p.toPrecision(4)]);}
  if(!list.length)return {error:'没有同时具备有效 p 值和基因数的通路'};
  list.sort((a,b)=>a[3]-b[3]);const min=list.find(r=>r[3]>0)?.[3]||1e-300;
  return {data:{xl:cols.ratio||(both?cols.count:'基因数'),rows:list.slice(0,20),n:list.length,floor:min/10,adj:/adj|fdr|q|校正/i.test(cols.p)},skipped:rows.length-list.length,notes:[]};
 },
 say(d,o){const s=d.rows.slice(0,+o.top),a=s[0];return '从 '+d.n+' 条通路里画出最显著的 '+s.length+' 条。排在第一的是「'+a[0]+'」，命中 '+a[2]+' 个基因，'+(d.adj?'校正 ':'')+'p 值为 '+sci(a[3])+'。';},
 facts:(d,o)=>[['有效通路',d.n],['画出',Math.min(d.rows.length,+o.top)]],
 draw(d,o){
  const list=d.rows.slice(0,+o.top).sort((a,b)=>b[1]-a[1]),W=plotWide,left=Math.min(214,Math.max(80,...list.map(r=>widthOf(r[0])))+16),x=left,y=18,w=W-left-104,rh=Math.max(20,Math.min(30,340/list.length)),h=rh*list.length,lp=r=>-Math.log10(r[3]||d.floor),pv=list.map(lp),p0=Math.min(...pv),p1=Math.max(...pv),nmax=Math.max(...list.map(r=>r[2])),nmin=Math.min(...list.map(r=>r[2])),r=n=>4+(nmax===nmin?.5:(Math.sqrt(n)-Math.sqrt(nmin))/(Math.sqrt(nmax)-Math.sqrt(nmin)))*Math.min(8,rh/2-3);
  const v0=Math.min(...list.map(a=>a[1])),v1=Math.max(...list.map(a=>a[1])),gap=(v1-v0||v1||1)*.1,xs=v=>x+(v-v0+gap)/(v1-v0+2*gap)*w,ys=i=>y+rh*(i+.5),hue=v=>ramp(oneWay.slice(1),p1===p0?.6:(v-p0)/(p1-p0));
  let b=list.map((a,i)=>stroke(x,ys(i),x+w,ys(i),plotInk.grid)+label(x-10,ys(i)+4,clip(a[0],left-14),{at:'end'})).join('')+axes({x,y,w,h,xs,ys:v=>v,xt:plotTicks(v0-gap,v1+gap,4),yt:[],xl:d.xl});
  b+=list.map((a,i)=>'<circle cx="'+fix(xs(a[1]))+'" cy="'+fix(ys(i))+'" r="'+fix(r(a[2]))+'" fill="'+hue(lp(a))+'"'+tip(a[0]+'\n'+d.xl+' '+sci(a[1])+'\n基因数 '+a[2]+'\np 值 '+sci(a[3]))+'/>').join('');
  const gx=x+w+24;b+=label(gx,y+10,'基因数',{at:'start',fill:plotInk.soft});[...new Set([nmin,Math.round((nmin+nmax)/2),nmax])].forEach((n,i)=>{b+='<circle cx="'+(gx+12)+'" cy="'+(y+30+i*26)+'" r="'+fix(r(n))+'" fill="'+plotInk.axis+'"/>'+label(gx+32,y+34+i*26,n,{at:'start'});});
  b+=label(gx,y+126,'−log10 p',{at:'start',fill:plotInk.soft});for(let i=0;i<24;i++)b+='<rect x="'+gx+'" y="'+fix(y+136+i*3.4)+'" width="12" height="3.9" fill="'+ramp(oneWay.slice(1),1-i/23)+'"/>';b+=label(gx+19,y+146,fix(p1,1),{at:'start'})+label(gx+19,y+218,fix(p0,1),{at:'start'});
  return {w:W,h:Math.max(y+h+56,y+232),body:b,notes:[]};
 },
 table:(d,o)=>[['通路',d.xl,'基因数','p 值'],...d.rows.slice(0,+o.top)],
 sample:()=>['Description,GeneRatio,Count,p.adjust','response to type I interferon,21/312,21,1.2e-11','defense response to virus,28/312,28,3.4e-10','innate immune response,34/312,34,2.1e-8','cytokine-mediated signaling,30/312,30,6.6e-7','antigen processing and presentation,15/312,15,4.5e-6','regulation of viral genome replication,12/312,12,8.8e-6','response to interferon-gamma,14/312,14,3.1e-5','T cell activation,22/312,22,1.9e-4','leukocyte migration,17/312,17,9.2e-4','cell cycle G2/M transition,13/312,13,2.6e-3','DNA replication,11/312,11,7.4e-3','apoptotic signaling pathway,16/312,16,0.012'].join('\n')
},
'chart-survival':{
 overview:'按随访时间和结局估计每组的生存率。竖线是删失，下方列出各时间点仍在随访的人数，两组以上时给出 log-rank 检验。',
 accept:'CSV、TSV、TXT',job:'估计生存率并检验',
 fields:[{k:'time',label:'随访时间',type:'num',need:true,match:/time|days?$|months?$|^os$|^pfs$|follow|时间|随访|生存期/i,names:'time、days、OS、时间',note:'从入组到结局或末次随访，不能为负'},
  {k:'event',label:'结局',type:'any',need:true,match:/status|event|dead|death|censor|vital|结局|状态|死亡/i,names:'status、event、结局',note:'1 为发生、0 为删失；也支持 dead / alive、是 / 否，或 2 / 1'},
  {k:'group',label:'分组',type:'any',match:/group|arm|treat|risk|stage|strata|sex|分组|组别|治疗|风险/i,names:'group、arm、分组',note:'未提供时绘制一条总体曲线'}],
 opts:[{k:'ci',label:'95% 置信区间',list:[['on','显示'],['off','不显示']],def:'on'},{k:'mark',label:'删失标记',list:[['on','显示'],['off','不显示']],def:'on'}],
 method:['生存率用 Kaplan–Meier 法估计，置信区间用 log-log 变换。','组间差异用 log-rank 检验，自由度为组数减 1。','结局取值为 1 和 2 时，按 2 为发生处理。'],
 build(get,rows,cols){
  const raw=rows.map(r=>String(get(r,'event')).trim()),kinds=new Set(raw.filter(v=>!blank(v)).map(v=>String(+v===+v&&v!==''?+v:v.toLowerCase()))),two=kinds.has('2')&&[...kinds].every(v=>v==='1'||v==='2');
  const read=v=>{const s=v.toLowerCase();if(blank(v))return null;if(two)return +v===2;if(/^(1|1\.0|true|yes|y|dead|deceased|death|event|died|死亡|是|发生|复发)$/.test(s))return true;if(/^(0|0\.0|false|no|n|alive|living|censored|censor|存活|否|删失|未发生)$/.test(s))return false;return undefined;};
  const by=new Map(),odd=new Set();let bad=0;
  rows.forEach((r,i)=>{const t=numeric(get(r,'time')),e=read(raw[i]),g=cols.group?String(get(r,'group')).trim()||'未标注':'全部';if(e===undefined)odd.add(raw[i]);if(!(t>=0)||e==null){bad++;return;}by.has(g)?by.get(g).push([t,e]):by.set(g,[[t,e]]);});
  if(!by.size)return {error:odd.size?'「'+cols.event+'」里的「'+[...odd].slice(0,3).join('、')+'」无法判断是否发生':'「'+cols.time+'」里没有可用的时间'};
  if(by.size>7)return {error:'「'+cols.group+'」有 '+by.size+' 组，一张图最多绘制 7 条曲线，请更换列'};
  const list=[...by],test=list.length>1?logRank(list.map(g=>g[1])):null,end=Math.max(...list.flatMap(g=>g[1].map(r=>r[0]))),at=plotTicks(0,end,5).filter(t=>t<=end);
  return {data:{xl:cols.time,at,end,test:test&&{chi:+test.chi.toPrecision(5),df:test.df,p:+test.p.toPrecision(4)},groups:list.map(([name,r])=>({name,...survivalOf(r),risk:at.map(t=>r.filter(v=>v[0]>=t).length)}))},skipped:bad,notes:[...(two?['结局按 1 为删失、2 为发生处理']:[]),...(odd.size?['「'+[...odd].slice(0,3).join('、')+'」无法判断是否发生，已跳过']:[])]};
 },
 say:d=>{const n=d.groups.reduce((a,g)=>a+g.n,0),e=d.groups.reduce((a,g)=>a+g.events,0);return '共 '+n+' 例，发生结局 '+e+' 例。'+d.groups.map(g=>(d.groups.length>1?'「'+g.name+'」的':'')+'中位生存时间'+(g.median==null?'未达到':'为 '+sci(g.median))).join('；')+'。'+(d.test?'log-rank 检验的 χ² 为 '+sci(d.test.chi)+'，p '+(d.test.p<1e-4?'< 0.0001':'= '+sci(d.test.p))+'。':'');},
 facts:d=>[...d.groups.map(g=>[g.name,g.n+' 例，发生 '+g.events+' 例，中位 '+(g.median??'未达到')]),...(d.test?[['log-rank χ²',d.test.chi+'（自由度 '+d.test.df+'）'],['p 值',d.test.p]]:[])],
 draw(d,o){
  const W=plotWide,x=Math.max(74,Math.min(120,Math.max(...d.groups.map(g=>widthOf(g.name)))+16)),many=d.groups.length>1,rows=many?legendRows(d.groups.map(g=>[g.name,'']),x,W-10):0,y=22+rows*20,h=270,w=W-x-24,xs=v=>x+v/(d.end||1)*w,ys=v=>y+h-v*h;
  let b=(many?legendRow(d.groups.map((g,i)=>[g.name,hueOf(i),'line']),x,20,W-10).out:'')+axes({x,y,w,h,xs,ys,xt:d.at,yt:[0,.25,.5,.75,1],fy:v=>v*100+'%',xl:d.xl})+'<text transform="translate('+(x-54)+' '+(y+h/2)+') rotate(-90)" font-size="13" fill="'+plotInk.text+'" text-anchor="middle">生存率</text>';
  d.groups.forEach((g,i)=>{
   const c=hueOf(i),path=k=>{let p='M'+fix(xs(0))+' '+fix(ys(1));for(const s of g.steps)p+='H'+fix(xs(s[0]))+'V'+fix(ys(s[k]));return p+'H'+fix(xs(g.end));};
   if(o.ci==='on'&&g.steps.length){let back='',list=[[0,1,1,1],...g.steps];for(let j=list.length-1;j>=0;j--)back+='V'+fix(ys(list[j][2]))+'H'+fix(xs(list[j][0]));b+='<path d="'+path(3)+back+'Z" fill="'+c+'" fill-opacity=".13"/>';}
   b+='<path d="'+path(1)+'" fill="none" stroke="'+c+'" stroke-width="2"/>'+g.steps.map((s,j)=>'<rect x="'+fix(xs(s[0]))+'" y="'+fix(ys(s[1])-6)+'" width="'+fix(Math.max(6,xs(g.steps[j+1]?.[0]??g.end)-xs(s[0])))+'" height="12" fill="#fff" fill-opacity="0"'+tip(g.name+'\n时间 '+s[0]+'\n生存率 '+fix(s[1]*100,1)+'%\n95% 区间 '+fix(s[2]*100,1)+'% 到 '+fix(s[3]*100,1)+'%')+'/>').join('');
   if(o.mark==='on')b+=g.lost.map(l=>stroke(xs(l[0]),ys(l[1])-5,xs(l[0]),ys(l[1])+5,c,1.4)).join('');
  });
  if(d.test)b+=label(x+14,y+h-16,'log-rank p '+(d.test.p<1e-4?'< 0.0001':'= '+sci(d.test.p)),{at:'start',size:13});
  const ry=y+h+68;b+=label(x,ry,'仍在随访的人数',{at:'start',fill:plotInk.soft});
  d.groups.forEach((g,i)=>{const gy=ry+20+i*19;b+=label(x-14,gy,clip(g.name,x-20),{at:'end'})+g.risk.map((n,j)=>label(xs(d.at[j]),gy,n)).join('');});
  return {w:W,h:ry+20+d.groups.length*19,body:b,notes:o.ci==='on'?['阴影为 95% 置信区间']:[]};
 },
 table:d=>[['分组','时间','生存率','95% 下限','95% 上限'],...d.groups.flatMap(g=>[[g.name,0,1,1,1],...g.steps.map(s=>[g.name,...s])])],
 sample(){const r=seqRandom(67);return ['time,status,group',...[['标准治疗',.052],['联合治疗',.024]].flatMap(([n,k])=>Array.from({length:60},()=>{const t=-Math.log(r()||1e-9)/k,c=Math.min(36,14+r()*40);return Math.min(t,c).toFixed(1)+','+(t<=c?1:0)+','+n;}))].join('\n');}
},
'chart-logo':{
 overview:'字母越高，该位置越保守。适合展示转录因子结合位点、剪接位点、蛋白质模体等已经对齐的短序列。',
 accept:'FASTA、CSV、TSV、TXT',job:'计算每个位置的信息量',
 fields:[{k:'seq',label:'序列',type:'seq',need:true,match:/^seq|sequence|motif|peptide|序列/i,loose:true,names:'sequence、seq、序列；FASTA 直接读取',note:'已经对齐、长度相同；缺口写成 -'}],
 opts:[{k:'unit',label:'字母高度',list:[['bits','信息量'],['freq','出现频率']],def:'bits'}],
 method:['信息量按 Schneider 和 Stephens 的方法计算，并做小样本校正。','缺口和不确定的字符不计入频率。','超过 60 个位置时，只画前 60 个。'],
 build(get,rows,cols){
  const list=rows.map(r=>String(get(r,'seq')).trim().toUpperCase().replace(/\./g,'-')).filter(Boolean);
  if(list.length<2)return {error:'至少需要 2 条序列'};
  const len=new Map();for(const s of list)len.set(s.length,(len.get(s.length)||0)+1);
  if(len.size>1){const m=[...len].sort((a,b)=>b[1]-a[1])[0];return {error:'序列长度不一致：'+m[1]+' 条是 '+m[0]+' 位，另外 '+(list.length-m[1])+' 条长度不同，请先对齐',stop:true};}
  const text=list.join('').replace(/[-NX*?]/g,''),kind=/^[ACGT]*$/.test(text)?'dna':/^[ACGU]*$/.test(text)?'rna':/^[ACDEFGHIKLMNPQRSTVWY]*$/.test(text)?'protein':'';
  if(!kind||!text)return {error:'「'+cols.seq+'」不是 DNA、RNA 或蛋白质序列'};
  const L=Math.min(60,list[0].length),set=residues[kind];
  const data={kind,n:list.length,len:list[0].length,pos:Array.from({length:L},(_,i)=>{const c={};let n=0;for(const s of list)if(set.includes(s[i])){c[s[i]]=(c[s[i]]||0)+1;n++;}return [n,Object.entries(c).sort((a,b)=>a[1]-b[1])];})};
  // 序列太少时小样本校正会把信息量全部扣成 0，改画频率。
  return {data,skipped:0,notes:[],...(data.pos.every(p=>!this.bits(data,p))?{opts:{unit:'freq'}}:{})};
 },
 bits(d,[n,c]){const s=d.kind==='protein'?20:4;if(!n)return 0;const H=-c.reduce((a,[,k])=>a+k/n*Math.log2(k/n),0);return Math.max(0,Math.log2(s)-H-(s-1)/(2*Math.LN2*n));},
 say(d){const b=d.pos.map(p=>this.bits(d,p)),i=b.indexOf(Math.max(...b)),[n,c]=d.pos[i],top=c.at(-1);
  if(!b[i])return d.n+' 条序列，每条 '+d.len+' 位。序列过少，校正后每个位置的信息量均为 0，'+(d.n<20?'可查看出现频率，或增加序列。':'说明各位置没有明显偏好。');
  return d.n+' 条'+({dna:' DNA ',rna:' RNA ',protein:'蛋白质'}[d.kind])+'序列，每条 '+d.len+' 位。最保守的是第 '+(i+1)+' 位，'+fix(top[1]/n*100,0)+'% 是 '+top[0]+'，信息量为 '+fix(b[i],2)+' bits。';},
 facts:d=>[['序列',d.n+' 条'],['长度',d.len+' 位'],['类型',{dna:'DNA',rna:'RNA',protein:'蛋白质'}[d.kind]]],
 draw(d,o){
  const L=d.pos.length,per=30,rows=Math.ceil(L/per),W=plotWide,x=62,w=W-x-16,rh=rows>1?170:220,gap=62,free=o.unit==='freq',top=free?1:d.kind==='protein'?Math.log2(20):2,cw=Math.min(46,w/Math.min(L,per));let b='';
  for(let q=0;q<rows;q++){
   const y=20+q*(rh+gap),part=d.pos.slice(q*per,q*per+per),pw=cw*part.length,ys=v=>y+rh-v/top*rh;
   for(const v of free?[0,.5,1]:d.kind==='protein'?[0,1,2,3,4]:[0,1,2])b+=stroke(x-4,ys(v),x,ys(v))+label(x-8,ys(v)+4,free?v*100+'%':v,{at:'end',fill:plotInk.soft});
   b+=stroke(x,y,x,y+rh)+stroke(x,y+rh,x+pw,y+rh)+'<text transform="translate('+(x-42)+' '+fix(y+rh/2)+') rotate(-90)" font-size="13" fill="'+plotInk.text+'" text-anchor="middle">'+(free?'频率':'信息量（bits）')+'</text>';
   part.forEach((p,i)=>{
    const no=q*per+i+1,[n,c]=p,hi=free?1:this.bits(d,p);let at=y+rh;
    for(const [ch,k] of c){const hh=k/n*hi/top*rh;if(hh<.6)continue;const hue=d.kind==='protein'?residueHue.protein(ch):residueHue.dna[ch==='U'?'T':ch];
     // Arial 粗体大写字母高 0.716 字号；按格子的宽高拉伸。
     b+='<text transform="translate('+fix(x+cw*i+cw*.05,2)+' '+fix(at,2)+') scale(1 '+fix(hh/71.6,4)+')" font-size="100" font-weight="700" fill="'+hue+'" textLength="'+fix(cw*.9,2)+'" lengthAdjust="spacingAndGlyphs">'+ch+'</text>';at-=hh;}
    b+='<rect x="'+fix(x+cw*i,2)+'" y="'+y+'" width="'+fix(cw,2)+'" height="'+rh+'" fill="#fff" fill-opacity="0"'+tip('第 '+no+' 位\n'+[...c].reverse().slice(0,5).map(([ch,k])=>ch+' '+fix(k/n*100,1)+'%').join('\n')+'\n信息量 '+fix(this.bits(d,p),2)+' bits')+'/>';
    if(cw>16||no%5===0||no===1)b+=label(x+cw*(i+.5),y+rh+18,no,{size:11.5,fill:plotInk.soft});
   });
  }
  return {w:W,h:20+rows*(rh+gap)-gap+44,body:b+label(x+Math.min(w,cw*Math.min(L,per))/2,20+rows*(rh+gap)-gap+38,'位置',{size:13}),notes:d.len>L?['共 '+d.len+' 位，仅绘制前 '+L+' 位']:[]};
 },
 table(d){const set=[...residues[d.kind]];return [['位置',...set,'信息量 (bits)'],...d.pos.map((p,i)=>[i+1,...set.map(s=>p[0]?+((p[1].find(c=>c[0]===s)?.[1]||0)/p[0]).toFixed(4):''),+this.bits(d,p).toFixed(4)])];},
 sample(){const r=seqRandom(71),m=[[.3,.2,.3,.2],[.1,.1,.1,.7],[.02,.02,.94,.02],[.95,.01,.02,.02],[.02,.45,.5,.03],[.02,.02,.02,.94],[.02,.94,.02,.02],[.94,.02,.02,.02],[.15,.3,.25,.3],[.25,.25,.2,.3]];return Array.from({length:48},(_,i)=>'>site_'+(i+1)+'\n'+m.map(p=>{let v=r(),k=0;while(k<3&&(v-=p[k])>0)k++;return 'ACGT'[k];}).join('')).join('\n');}
}};
// 图宽 540，字号 11 到 13：缩进右侧分栏后字还看得清，放进论文单栏也合适。
const plotDefaults=kind=>Object.fromEntries(chartKinds[kind].opts.map(o=>[o.k,o.def]));
// 存下来的选项里有不认识的值时用默认值。
const plotOptions=(kind,opts={})=>Object.fromEntries(chartKinds[kind].opts.map(o=>[o.k,o.list.some(v=>v[0]===opts[o.k])?opts[o.k]:o.def]));
// 完整的 SVG：白底、图下的说明都画在图里，单独打开或放进论文时不会丢。
function plotSvg(card,{notes=true,title=''}={}){
 const spec=chartKinds[card.kind],{w,h,body,notes:own}=spec.draw(card.data,plotOptions(card.kind,card.opts)),lines=notes?[...(card.sample?['示例数据，由程序生成，仅用于演示图表样式']:[]),...own,...(card.notes||[])]:[];
 const H=Math.ceil(h+(lines.length?lines.length*17+12:0));
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+H+'" width="'+w+'" height="'+H+'" font-family="'+plotFont+'"'+(title?' role="img" aria-label="'+plain(title).replace(/"/g,'&quot;')+'"':'')+'><rect width="'+w+'" height="'+H+'" fill="#FFFFFF"/>'+body+lines.map((t,i)=>label(24,h+18+i*17,clip(t,w-48,11.5),{size:11.5,at:'start',fill:plotInk.soft})).join('')+'</svg>';
}
