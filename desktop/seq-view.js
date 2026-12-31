/* 序列组件：整体评分、逐位解读、变异对照、续写、续写后的蛋白。
   五种内容共用一套操作：概览条选区间，轨道看碱基，点一位看详情。切换区间不丢选中的位置。 */
const seqStates=new Map();
// 一套颜色，三种深浅：深色画数据，浅色铺底，字始终用墨色。
const seqBaseColor={A:'#14998B',C:'#2B5BA8',G:'#5FB5EB',T:'#E36B4E'},seqBaseTint={A:'#D9EFEC',C:'#DCE7F7',G:'#DFF0FB',T:'#FAE4DF'},seqBaseName={A:'腺嘌呤',C:'胞嘧啶',G:'鸟嘌呤',T:'胸腺嘧啶'};
const seqClassColor={'疏水':'#F9E3BF','极性':'#D9F0DB','带正电':'#C2D4F0','带负电':'#F2B8A6','终止':'#DDE4EB'};
const seqSource={input:['#EDF1F6','#D3DCE7','#8798AD'],fresh:['#DCF0EE','#A1D6D1','#14998B']};
const seqMark='#C9502F';
const seqSpans=[20,60,120];
const seqMetric=(label,value,unit='nats/base')=>'<div class="metric"><span>'+label+'</span><strong>'+value+'</strong><small>'+unit+'</small></div>';
const seqKinds={
 seqScore:{title:'整体评分',seq:()=>seqGene,start:1,sel:10,over:'GC 占比',
  head:()=>'<div class="metrics">'+seqMetric('平均对数似然','−1.4002')+'<dl><div><dt>参与评分</dt><dd>839 / 840 位</dd></div><div><dt>四种碱基等概率时</dt><dd>−1.3863</dd></div></dl></div>'},
 seqRead:{title:'逐位解读',seq:()=>seqGene,start:1,sel:10,over:'负对数似然',chart:true,
  head:()=>'<div class="metrics">'+seqMetric('平均对数似然','−1.4002')+'<dl><div><dt>参与评分</dt><dd>839 / 840 位</dd></div><div><dt>GC 含量</dt><dd>50.48%</dd></div></dl></div>'},
 seqVariant:{title:'变异对照',seq:()=>seqReference,start:1,sel:6,over:'替换位置',mark:6,home:[6,'回到第 6 位'],
  head:()=>'<div class="metrics three">'+seqMetric('参考序列','−1.195333')+seqMetric('变异序列 G6A','−1.199935')+seqMetric('分差（变异 − 参考）','−0.004602')+'</div>'},
 seqGrow:{title:'续写结果',cands:true,start:291,sel:301,split:300,over:'来源',home:[301,'到续写起点']},
 seqProtein:{title:'氨基酸与三维结构',cands:true,start:291,sel:300,split:300,over:'来源',protein:true,home:[301,'到续写起点']}
};
const seqViewCSS=seqBaseCSS+`
.card{container-type:inline-size;padding:20px;border-radius:16px;background:var(--v3-bg-surface);box-shadow:0 0 0 1px var(--v3-border-default)}
/* 在右侧面板里：面板本身就是底，标题用面板上的，不再套一层 */
:host-context(.dock-page) .card{padding:0;border-radius:0;background:transparent;box-shadow:none}:host-context(#threadDock:not(.art-stage)) h3{display:none}
/* 导出图片：留标题、数据和图，不画按钮和操作提示 */
:host([export]) h3{display:block!important}:host([export]) :is(.ctl,[data-copy],.home,.cap>span,.seg [aria-pressed=false],.tabs [aria-selected=false]){display:none}
.top{display:flex;align-items:center;flex-wrap:wrap;gap:8px 10px;min-height:32px}
h3{margin:0;font:600 15px/22px var(--sans)}
.top .cand{margin-left:auto}.sample{color:var(--v3-text-tertiary);font-size:12px}
.metrics{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:12px 32px;margin-top:12px}
.metric span{display:block;color:var(--v3-text-tertiary)}
.metric strong{font:600 28px/36px var(--sans);letter-spacing:-.01em}
.metric small{margin-left:6px;color:var(--v3-text-tertiary);font-size:12px}
.three{justify-content:flex-start;gap:12px 40px}.three .metric strong{font-size:22px;line-height:30px}
dl{display:flex;gap:8px 28px;margin:0 0 4px}dt{color:var(--v3-text-tertiary);font-size:12px}dd{margin:0;font-weight:500}
.bar{display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px;margin-top:20px;padding-top:16px;border-top:1px solid var(--v3-border-subtle)}
.where{display:flex;align-items:center;gap:10px;flex:1 1 auto;min-width:0;white-space:nowrap}.where b{font-weight:600}.where>span{font-variant-numeric:tabular-nums}.room{display:block;height:0;visibility:hidden}.where i{font-style:normal;color:var(--v3-text-tertiary)}.where .bad{color:var(--v3-status-danger)}
.ctl{display:flex;align-items:center;gap:8px}
.seg{display:flex;gap:2px;padding:2px;border-radius:var(--v3-radius-control);background:var(--v3-bg-surface);box-shadow:inset 0 0 0 1px var(--v3-border-strong)}
.btn{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 12px;border:0;border-radius:var(--v3-radius-small);background:var(--v3-bg-surface);box-shadow:inset 0 0 0 1px var(--v3-border-strong);color:var(--v3-text-secondary);font-weight:500;white-space:nowrap}
.btn svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linejoin:round}
.btn:hover:not(:disabled),.pager .ico:hover:not(:disabled){background:var(--v3-blue-50);box-shadow:inset 0 0 0 1px var(--v3-blue-700);color:var(--v3-blue-700)}
.btn:disabled{background:transparent;box-shadow:inset 0 0 0 1px var(--v3-border-default);color:var(--v3-text-disabled);cursor:default}
.seg button{min-width:40px;height:28px;padding:0 10px;border:0;border-radius:var(--v3-radius-small);background:transparent;color:var(--v3-text-secondary);font-size:13px;white-space:nowrap}
.seg button:hover{background:var(--v3-blue-50);color:var(--v3-blue-700)}
.seg button[aria-pressed=true]{background:var(--v3-blue-700);color:#fff}
.pager{display:flex}.pager .ico{border-radius:0;background:var(--v3-bg-surface);box-shadow:inset 0 0 0 1px var(--v3-border-strong)}.pager .ico:first-child{border-radius:8px 0 0 8px}.pager .ico:last-child{margin-left:-1px;border-radius:0 8px 8px 0}.pager .ico:hover{position:relative}.pager .ico:disabled{opacity:1;color:var(--v3-ink-300)}
form{display:flex;margin:0;border-radius:var(--v3-radius-small);background:var(--v3-bg-surface);box-shadow:inset 0 0 0 1px var(--v3-border-strong)}
form:focus-within{box-shadow:0 0 0 2px var(--v3-border-focus)}
form.bad{box-shadow:0 0 0 2px var(--v3-status-danger)}
form input{width:64px;height:32px;padding:0 4px 0 10px;border:0;background:transparent;outline:0}
form input::placeholder{color:var(--v3-text-tertiary)}
form button{height:32px;padding:0 12px;border:0;border-left:1px solid var(--v3-border-strong);border-radius:0 8px 8px 0;background:transparent;color:var(--v3-text-secondary);font-weight:500}
form button:hover{background:var(--v3-blue-50);box-shadow:inset 0 0 0 1px var(--v3-blue-700);color:var(--v3-blue-700)}
.text{height:32px;padding:0 10px;border:0;border-radius:var(--v3-radius-small);background:transparent;color:var(--v3-text-link);font-weight:500;white-space:nowrap}
.text:hover:not(:disabled){background:var(--v3-bg-selected)}.text:disabled{color:var(--v3-text-tertiary);cursor:default}.home{margin-left:auto}
.nav,.plot{position:relative;margin-top:12px;user-select:none;-webkit-user-select:none}
.nav{touch-action:none}.plot{border-radius:8px;cursor:pointer;touch-action:pan-y}
svg.g{display:block;width:100%;overflow:visible}
svg text{fill:var(--v3-text-tertiary);font:400 12px var(--sans)}
svg .base{fill:var(--v3-text-primary);font:500 14px var(--mono);text-anchor:middle}
svg .on{fill:#fff;font-weight:600}svg .same{fill:var(--v3-text-tertiary);font-weight:400}
svg .halo{paint-order:stroke;stroke:#fff;stroke-width:4px;stroke-linejoin:round}svg .now{fill:var(--v3-text-primary);font-weight:600}
.m{text-anchor:middle}.e{text-anchor:end}
.view{fill:#2B5BA8;fill-opacity:.12;stroke:var(--v3-blue-700);stroke-width:2}.grip{fill:var(--v3-blue-700)}.nav:hover .view{fill-opacity:.2}
.cell{stroke:#B9C8D8;stroke-width:1}.pick{fill:var(--v3-blue-700)}
.cap{display:flex;align-items:center;flex-wrap:wrap;justify-content:space-between;gap:4px 16px;margin-top:16px;color:var(--v3-text-tertiary);font-size:12px}.cap b{color:var(--v3-text-secondary);font-weight:500}.cap+.nav,.cap+.plot{margin-top:8px}
.plot:focus-visible{outline-offset:5px}.nav .hit{cursor:grab}.nav .edge{cursor:ew-resize}.nav.drag,.nav.drag *{cursor:grabbing}.nav.size,.nav.size *{cursor:ew-resize}
.hover{fill:var(--v3-ink-900);opacity:0;pointer-events:none}.plot:hover .hover.on{opacity:.06}
.tabs{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:20px}
.tabs button{padding:10px 14px;border:0;border-radius:var(--v3-radius-field);background:var(--v3-bg-surface);box-shadow:inset 0 0 0 1px var(--v3-border-strong);text-align:left}
.tabs span{display:block;font-weight:600;line-height:20px}.tabs small{display:block;color:var(--v3-text-tertiary);font-size:12px;line-height:18px}
.tabs button:hover{background:var(--v3-blue-50)}.tabs button[aria-selected=true]{background:var(--v3-blue-50);box-shadow:inset 0 0 0 2px var(--v3-blue-700)}
.panel{position:relative;margin-top:14px;padding:12px 16px;border-radius:var(--v3-radius-field);background:var(--v3-bg-subtle)}
.panel.aim::before{content:"";position:absolute;left:var(--x);top:-7px;width:14px;height:8px;margin-left:-7px;background:var(--v3-bg-subtle);clip-path:polygon(50% 0,100% 100%,0 100%)}
.line{display:flex;align-items:center;flex-wrap:wrap;gap:4px 16px;min-height:32px}
.line .grow{flex:1 1 auto;min-width:0}.line b{font-weight:600}.line em{font-style:normal;color:var(--v3-text-tertiary)}
.line .grow{display:flex;flex-wrap:wrap;gap:2px 18px}.line .key{margin-left:auto}
.odds{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px 24px;min-height:44px;margin-top:8px}
.odds div{display:grid;grid-template-columns:auto 1fr;gap:4px 6px;align-items:baseline}
.odds span{font:600 13px/20px var(--mono)}.odds span small{margin-left:6px;color:var(--v3-text-tertiary);font:400 12px/20px var(--sans)}
.odds output{text-align:right}.odds i{grid-column:1/-1;position:relative;height:6px;border-radius:3px;background:var(--v3-mist-200)}
.odds i::before{content:"";position:absolute;inset:0 auto 0 0;width:var(--w);border-radius:3px;background:var(--c)}
.odds i.q::after{content:"";position:absolute;left:25%;top:-2px;bottom:-2px;width:1px;background:var(--v3-text-tertiary)}
.none{grid-column:1/-1;align-self:center;margin:0;color:var(--v3-text-tertiary)}
.peaks{display:flex;align-items:center;flex-wrap:wrap;gap:6px;margin-top:12px;color:var(--v3-text-tertiary)}
.peaks button{height:30px;padding:0 10px;border:0;border-radius:var(--v3-radius-small);background:var(--v3-bg-surface);box-shadow:inset 0 0 0 1px var(--v3-border-strong);color:var(--v3-text-primary)}
.peaks button:hover{background:var(--v3-blue-50);box-shadow:inset 0 0 0 1px var(--v3-blue-700)}.peaks button[aria-pressed=true]{background:var(--v3-blue-700);color:#fff}
.peaks button{min-width:7.8em;font-variant-numeric:tabular-nums}.peaks span{min-width:8.6em;margin-right:4px}.peaks small{opacity:.75;font-size:12px}
.foot{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 16px;margin-top:12px}
.fold{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:24px;margin-top:20px;padding-top:20px;border-top:1px solid var(--v3-border-subtle)}
.fold h4{display:flex;justify-content:space-between;gap:12px;margin:0 0 10px;font:600 14px/20px var(--sans)}.fold h4 small{color:var(--v3-text-tertiary);font:400 13px/20px var(--sans)}
.fold section{min-width:0}.fold .plot{margin-top:0}
.spot{margin-top:14px;padding-top:12px;border-top:1px solid var(--v3-border-subtle)}.spot div{display:flex;justify-content:space-between;gap:12px;padding:3px 0}.spot dt{font-size:13px}.spot dl{display:block}
@container (max-width:600px){.fold{grid-template-columns:minmax(0,1fr)}.where{flex-basis:100%}.odds{grid-template-columns:repeat(2,minmax(0,1fr))}.peaks>span{flex-basis:100%}.three{display:block}.three .metric{display:flex;align-items:baseline;padding:1px 0}.three .metric span{flex:1}.three .metric strong{font-size:18px;line-height:28px}.codon .line,.one .line{min-height:44px}.odds{min-height:74px}.foot.long{align-items:flex-start;min-height:44px}}
@container (max-width:430px){.cap{flex-direction:column;align-items:flex-start}.cap .key{order:1;min-height:20px}.seg button{min-width:34px;padding:0 7px}form input{width:52px}.ctl{flex-wrap:wrap}}
@container (max-width:360px){.codon{box-sizing:border-box;min-height:88px}.where{flex-wrap:wrap}.home{margin-left:0}.duo .line{min-height:44px}.foot{align-items:flex-start;min-height:44px}.foot.long{min-height:68px}}
`;
class SeqView extends HTMLElement{
 connectedCallback(){
  if(!this.shadowRoot)this.build();
  this.paint();
  this.watch.observe(this.$('.plot'));
 }
 disconnectedCallback(){this.watch?.disconnect()}
 $(q){return this.shadowRoot.querySelector(q)}
 build(){
  const kind=this.getAttribute('kind'),k=this.kind=seqKinds[kind],id=this.getAttribute('cid')||kind;
  if(!seqStates.has(id))seqStates.set(id,{start:k.start,span:20,sel:k.sel,tab:'nll',cand:2});
  this.st=seqStates.get(id);
  const tabs=(name,items)=>'<div class="seg '+name+'" role="group">'+items.map(([v,t])=>'<button type="button" data-'+name+'="'+v+'">'+t+'</button>').join('')+'</div>';
  this.attachShadow({mode:'open'}).innerHTML='<style>'+seqViewCSS+'</style><section class="card" aria-label="'+k.title+'"><div class="top"><h3>'+k.title+'</h3><span class="sample">示例数据</span>'
   +(k.cands?tabs('cand',[[0,'候选 1'],[1,'候选 2'],[2,'候选 3']]):'')+'</div>'+(k.head?.()||'')
   +'<div class="bar"><div class="where"><span aria-live="polite"></span><button class="btn" type="button" data-copy title="复制此段序列">'+seqGlyph(seqGlyphs.copy)+'复制</button>'+(k.home?'<button type="button" class="btn home" data-go="'+k.home[0]+'">'+k.home[1]+'</button>':'')+'</div><div class="ctl">'+tabs('span',[...seqSpans.map(n=>[n,n]),['all','全部']])
   +'<div class="pager"><button class="ico" type="button" data-page="-1" aria-label="上一段" title="上一段">'+seqGlyph(seqGlyphs.prev)+'</button><button class="ico" type="button" data-page="1" aria-label="下一段" title="下一段">'+seqGlyph(seqGlyphs.next)+'</button></div>'
   +'<form novalidate><input inputmode="numeric" aria-label="跳到第几位" placeholder="第几位" autocomplete="off"><button>定位</button></form></div></div>'
   +'<div class="cap"><b></b><span>拖动方框移动，拖动两端调整范围</span></div><div class="nav"></div>'
   +(k.chart?'<div class="tabs" role="tablist" aria-label="指标"><button type="button" role="tab" data-tab="nll"><span>逐位负对数似然</span><small>越高，该位越难预测</small></button><button type="button" role="tab" data-tab="info"><span>逐位信息量</span><small>越高，预测越集中</small></button></div><div class="cap"><span>点击任一列查看详情</span><ul class="key" aria-label="图例"></ul></div>':'')
   +(k.chart?'':'<div class="cap"><b>碱基序列</b>'+(kind==='seqScore'?'<ul class="key" aria-label="图例"></ul>':'')+'<span>点击任一位查看详情</span></div>')+'<div class="plot main" tabindex="0" role="group" aria-label="序列，左右方向键移动选中的位置"><div class="art"></div><div class="tip"></div></div>'
   +'<div class="read" aria-live="polite"></div>'+(k.chart?'<div class="peaks"></div>':'')
   +(kind==='seqScore'||k.chart?'':'<div class="foot'+(k.cands&&!k.protein?'':' long')+'"><ul class="key"></ul></div>')
   +(k.protein?'<div class="fold"><section><h4>预测结构 <small class="mean"></small></h4><seq-structure></seq-structure></section><section><h4>每个氨基酸的 pLDDT <small>点击柱子定位</small></h4><div class="plot conf"><div class="art"></div><div class="tip"></div></div><div class="spot"></div></section></div>':'')+'</section>';
  if(k.protein){this.model=this.$('seq-structure');this.model.linked=true;this.model.addEventListener('pick',e=>this.pickAmino(e.detail))}
  this.load();this.listen();
  let last=0;this.watch=new ResizeObserver(([e])=>{const w=Math.round(e.contentRect.width);if(w&&w!==last){last=w;this.paint()}});
 }
 load(){
  const k=this.kind;this.seq=k.cands?seqFull(this.st.cand):k.seq();this.total=this.seq.length;
  if(k===seqKinds.seqVariant)this.aa=seqTranslate(this.seq,1);
  if(k.protein){this.aa=seqTranslate(this.seq,seqCodingStart);this.fold=seqStructure(this.st.cand);if(this.model.getAttribute('cand')!==String(this.st.cand))this.model.setAttribute('cand',this.st.cand);this.$('.mean').textContent='平均 pLDDT '+this.fold.mean.toFixed(1)}
 }
 range(){const st=this.st,span=Math.min(st.span,this.total),start=Math.max(1,Math.min(this.total-span+1,Math.round(st.start)));return {start,span,end:start+span-1}}
 amino(pos){return this.aa?.find(a=>pos>=a.start&&pos<=a.end)}
 // 换区间：选中的位置还在里面就不动，不在了取新区间的中点。
 show(start,span=this.st.span){
  this.clear();
  this.st.span=Math.max(10,Math.min(this.total,Math.round(span)));this.st.start=start;const r=this.range();this.st.start=r.start;
  if(this.st.sel<r.start||this.st.sel>r.end)this.choose(Math.floor((r.start+r.end)/2),false);
  this.paint();
 }
 clear(){if(this.bad){this.bad=false;this.$('form').classList.remove('bad');this.$('form input').removeAttribute('aria-invalid');this.where()}}
 choose(pos,reveal=true){
  this.clear();
  pos=Math.max(1,Math.min(this.total,pos));const changed=pos!==this.st.sel;this.st.sel=pos;
  if(reveal){const r=this.range();if(pos<r.start||pos>r.end)this.st.start=Math.max(1,Math.min(this.total-r.span+1,pos-Math.floor((r.span-1)/2)));this.paint()}
  if(changed)this.dispatchEvent(new CustomEvent('positionchange',{detail:{position:pos,base:this.seq[pos-1]},bubbles:true}));
 }
 pickAmino(n){const a=this.aa[n-1];if(a)this.choose(a.start)}
 listen(){
  const root=this.shadowRoot,form=this.$('form'),input=this.$('form input');
  root.addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b)return;const d=b.dataset,r=this.range();
   if(d.span)this.zoomTo(d.span==='all'?this.total:Number(d.span));
   else if(d.page)this.show(r.start+Number(d.page)*r.span);
   else if(d.cand){this.st.cand=Number(d.cand);this.load();this.paint()}
   else if(d.tab){this.st.tab=d.tab;this.paint()}
   else if(d.go)this.choose(Number(d.go));
   else if('copy' in d)this.copy();
  });
  form.onsubmit=e=>{
   e.preventDefault();const n=Number(input.value.trim()),ok=Number.isInteger(n)&&n>=1&&n<=this.total;this.bad=!ok;
   form.classList.toggle('bad',!ok);input.setAttribute('aria-invalid',String(!ok));
   if(ok){input.value='';this.choose(n)}else this.where();
  };
  input.oninput=()=>this.clear();
  const plot=this.$('.main'),at=e=>{const r=this.range(),x=e.clientX-plot.getBoundingClientRect().left-this.G;return x<-2?0:Math.max(r.start,Math.min(r.end,r.start+Math.floor(x/this.cw)))};
  plot.onclick=e=>{const n=at(e);if(n)this.choose(n)};
  plot.onpointermove=e=>{const n=e.pointerType==='mouse'?at(e):0;this.hover(n)};plot.onpointerleave=()=>this.hover(0);
  plot.onkeydown=e=>{
   const r=this.range(),n={ArrowLeft:e.shiftKey?-r.span:-1,ArrowRight:e.shiftKey?r.span:1,PageUp:-r.span,PageDown:r.span,Home:-1e6,End:1e6}[e.key];
   if(n){e.preventDefault();this.choose(this.st.sel+n)}
  };
  // 概览条：按住窗口平移，拖两边改范围，点别处直接过去。
  const nav=this.$('.nav');let grab=null;
  nav.onpointerdown=e=>{
   if(e.button)return;const x=e.clientX-nav.getBoundingClientRect().left,v=this.window,r=this.range();if(x<0)return;
   nav.setPointerCapture(e.pointerId);
   const mode=Math.abs(x-v.x)<=10?'left':Math.abs(x-v.x-v.w)<=10?'right':x>v.x&&x<v.x+v.w?'pan':'jump';
   if(mode==='jump')this.show(Math.round((x-this.nG)/this.nW*this.total-r.span/2)+1);
   grab={x,mode:mode==='jump'?'pan':mode,...this.range()};nav.classList.add(grab.mode==='pan'?'drag':'size');
  };
  nav.onpointermove=e=>{
   if(!grab)return;const d=Math.round((e.clientX-nav.getBoundingClientRect().left-grab.x)/this.nW*this.total);if(!d&&!grab.moved)return;grab.moved=true;
   if(grab.mode==='pan')this.show(grab.start+d,grab.span);
   else if(grab.mode==='left'){const s=Math.max(1,Math.min(grab.end-9,grab.start+d));this.show(s,grab.end-s+1)}
   else{const n=Math.max(grab.start+9,Math.min(this.total,grab.end+d));this.show(grab.start,n-grab.start+1)}
  };
  nav.onpointerup=nav.onpointercancel=()=>{grab=null;nav.classList.remove('drag','size')};
  const conf=this.$('.conf');
  if(conf){
   const pick=e=>{const n=Math.floor((e.clientX-conf.getBoundingClientRect().left-this.pG)/this.pw)+1;return n>=1&&n<=this.aa.length?n:0};
   conf.onclick=e=>{const n=pick(e);if(n)this.pickAmino(n)};
   conf.onpointermove=e=>{const n=e.pointerType==='mouse'?pick(e):0;this.tip(conf,n&&this.pG+(n-.5)*this.pw,n&&'<b>'+this.aa[n-1].aa+n+'</b> pLDDT '+this.fold.plddt[n-1].toFixed(1))};
   conf.onpointerleave=()=>this.tip(conf,0,'');
  }
 }
 zoomTo(span){const r=this.range(),keep=this.st.sel;this.show(span>=this.total?1:span<r.span?keep-Math.floor((span-1)/2):r.start-Math.floor((span-r.span)/2),span)}
 async copy(){const r=this.range(),text=this.seq.slice(r.start-1,r.end);try{await navigator.clipboard.writeText(text);this.note='已复制 '+r.span+' 位'}catch{this.note='复制失败'}this.where();clearTimeout(this.back);this.back=setTimeout(()=>{this.note='';this.where()},1600)}
 where(){
  const r=this.range(),el=this.$('.where span'),t=this.total;
  // 宽度按最长的一种文字预留，工具条折不折行只取决于卡片宽度。
  el.innerHTML=this.bad?'<span class="bad">请输入 1–'+this.total+'</span>':'<b>第 '+r.start+'–'+r.end+' 位</b> <i>'+(this.note||'共 '+t+' bp')+'</i>';
  el.insertAdjacentHTML('beforeend','<span class="room" aria-hidden="true"><b>第 '+t+'–'+t+' 位</b> <i>共 '+t+' bp</i></span>');
 }
 paint(){
  const width=this.$('.main').clientWidth;if(!width)return;
  const st=this.st,r=this.range(),k=this.kind;
  this.G=width<420?58:64;this.W=width-this.G-1;this.cw=this.W/r.span;
  this.shadowRoot.querySelectorAll('[data-span]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.span==='all'?r.span===this.total:Number(b.dataset.span)===r.span)));
  this.shadowRoot.querySelectorAll('[data-cand]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.cand)===st.cand)));
  this.shadowRoot.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===st.tab)));
  this.$('[data-page="-1"]').disabled=r.start<=1;this.$('[data-page="1"]').disabled=r.end>=this.total;
  const home=this.$('.home');if(home)home.disabled=st.sel===k.home[0];
  this.where();this.nav(width);this.tracks(width);this.read();this.legend();
  if(k.chart)this.peaks();
  if(k.protein){this.confidence();const a=this.amino(st.sel);this.model.select(a&&a.n<=this.fold.points.length?a.n:0)}
 }
 profile(){
  const k=this.kind,n=Math.min(140,Math.floor(this.$('.nav').clientWidth/5)),size=this.total/n,out=[];
  if(k!==seqKinds.seqScore&&!k.chart)return null;
  const key=k.chart?this.st.tab:'gc',rows=k.chart&&seqReading();
  // 碱基占比看趋势，取前后共 25 位的平均；逐位指标看峰值，取每一格里的最高值。
  for(let i=0;i<n;i++){
   const a=Math.floor(i*size),b=Math.max(a+1,Math.floor((i+1)*size));
   if(k.chart)out.push(Math.max(...rows.slice(a,b).map(v=>v[key]??0)));
   else{const part=this.seq.slice(Math.max(0,a-9),b+9);out.push([...part].filter(c=>c==='G'||c==='C').length/part.length)}
  }
  const top=key==='gc'?1:key==='nll'?3:Math.max(...out);return out.map(v=>v/top);
 }
 nav(width){
  const r=this.range(),{total}=this,G=this.nG=7,W=this.nW=width-14,k=this.kind,H=36,x=p=>G+p/total*W;
  const raw=[x(r.start-1),x(r.end)],w=Math.max(36,raw[1]-raw[0]),left=Math.max(G,Math.min(G+W-w,(raw[0]+raw[1])/2-w/2));this.window={x:left,w};
  const shape=this.profile();let art='';
  if(k.split){const cut=x(k.split);art='<rect x="'+G+'" y="5" width="'+(cut-G-1)+'" height="26" rx="4" fill="'+seqSource.input[1]+'"/><rect x="'+(cut+1)+'" y="5" width="'+(G+W-cut-1)+'" height="26" rx="4" fill="'+seqSource.fresh[1]+'"/><text class="now" x="'+(G+10)+'" y="22" style="font-weight:500">输入 300</text><text class="now" x="'+(G+W-10)+'" y="22" style="font-weight:500;text-anchor:end">新增 180</text>'}
  else if(shape){const s=W/shape.length;art='<rect x="'+G+'" width="'+W+'" height="'+H+'" rx="6" fill="var(--v3-mist-50)"/>'+[false,true].map(near=>'<path fill="'+(near?seqBaseColor.C:'#A9C2EA')+'" d="'+shape.map((v,i)=>{const at=G+(i+.5)*s;return (at>=left&&at<=left+w)===near?'M'+(G+i*s+.5).toFixed(1)+' '+H+'v'+(-v*(H-4)).toFixed(1)+'h'+(s-1).toFixed(1)+'V'+H:''}).join('')+'"/>').join('')}
  else art='<rect x="'+G+'" y="5" width="'+W+'" height="26" rx="4" fill="'+seqSource.input[1]+'"/>';
  const step=[10,20,50,100,200,500].find(s=>s/total*W>=52)||500,ticks=[1];for(let t=step;t<total;t+=step)if((total-t)/total*W>44&&t/total*W>24)ticks.push(t);ticks.push(total);
  art+=ticks.map(t=>'<text x="'+(t===1?G:t===total?G+W:x(t-.5))+'" y="'+(H+18)+'" class="'+(t===1?'':t===total?'e':'m')+'">'+t+'</text>').join('');
  const handle=p=>'<rect class="grip" x="'+(p-6)+'" y="3" width="12" height="'+(H-6)+'" rx="4"/><path d="M'+(p-1.5)+' '+(H/2-4)+'v8M'+(p+1.5)+' '+(H/2-4)+'v8" stroke="#fff" stroke-width="1.2" stroke-linecap="round" pointer-events="none"/><rect class="edge" x="'+(p-10)+'" y="-3" width="20" height="'+(H+6)+'" fill="transparent"/>';
  this.$('.cap b').textContent='全长概览 · '+(k.chart?(this.st.tab==='info'?'信息量峰值':'负对数似然峰值'):k.over);
  this.$('.nav').innerHTML='<svg class="g" height="'+(H+22)+'" role="img" aria-label="全长概览，当前显示第 '+r.start+' 到 '+r.end+' 位">'+art+'<rect class="view hit" x="'+left+'" y="0" width="'+w+'" height="'+H+'" rx="6"/>'+handle(left)+handle(left+w)+(k.mark?'<path d="M'+x(k.mark-.5)+' '+(H+1)+'l4.5 7h-9z" fill="'+seqMark+'"/>':'')+'</svg>';
 }
 tracks(width){
  const k=this.kind,st=this.st,r=this.range(),{G,W,cw}=this,X=p=>G+(p-r.start)*cw,letters=cw>=7.4,binned=cw<2,size=cw>=16?14:cw>=9.5?12:11,out=[];
  const inside=st.sel>=r.start&&st.sel<=r.end;let y=0;
  const label=(text,at)=>out.push('<text x="0" y="'+at+'">'+text+'</text>');
  // 位置
  const step=[1,2,5,10,20,50,100,200].find(s=>s*cw>=32)||200;label('位置',14);
  const sx=X(st.sel)+cw/2,edge=v=>Math.max(G+8,Math.min(G+W-10,v));
  for(let p=r.start;p<=r.end;p++)if(p!==st.sel&&(p%step===0||(p===r.start&&r.start%step<step/2+1&&(step-r.start%step)*cw>28))){const px=X(p)+cw/2;if(!inside||Math.abs(px-sx)>=Math.min(28,cw>=26?cw-1:28))out.push('<text class="m" x="'+edge(px).toFixed(1)+'" y="14">'+p+'</text>')}
  if(inside)out.push('<text class="m now" x="'+edge(sx).toFixed(1)+'" y="14">'+st.sel+'</text>');
  y=24;const top=y;
  const row=(name,seq,opt={})=>{
   const h=34;label(name,y+22);
   const tiles=cw>=14;
   if(tiles)for(let p=r.start;p<=r.end;p++){
    // 一位一格，看起来就是可以按的键。
    const tint=k.chart?seqBaseTint[seq[p-1]]:opt.tint?opt.tint.find(t=>p>=t[0]&&p<=t[1])[2]:'#fff';
    out.push('<rect class="cell" x="'+(X(p)+1).toFixed(2)+'" y="'+(y+.5)+'" width="'+(cw-2).toFixed(2)+'" height="'+(h-1)+'" rx="'+Math.min(6,cw/4.5).toFixed(1)+'" fill="'+tint+'"/>');
   }else if(!binned&&k.chart){
    // 和下面的柱子同一套颜色；放不下字母时加深，靠颜色认碱基。
    for(let p=r.start;p<=r.end;p++)out.push('<rect x="'+X(p).toFixed(2)+'" y="'+y+'" width="'+(cw+.2).toFixed(2)+'" height="'+h+'" fill="'+(letters?seqBaseTint:seqBaseColor)[seq[p-1]]+'"'+(letters?'':' fill-opacity=".5"')+'/>');
   }else if(letters){
    for(const [a,b,fill] of opt.tint||[[1,this.total,'#fff']]){const from=Math.max(a,r.start),to=Math.min(b,r.end);if(from<=to)out.push('<rect class="cell" x="'+X(from)+'" y="'+(y+.5)+'" width="'+(to-from+1)*cw+'" height="'+(h-1)+'" rx="6" fill="'+fill+'"/>')}
   }else{
    // 放不下字母时只看明暗：越深，G 和 C 越多。
    const n=binned?Math.ceil(4/cw):1;
    for(let p=r.start;p<=r.end;p+=n){const part=seq.slice(p-1,Math.min(r.end,p+n-1)),gc=[...part].filter(b=>b==='G'||b==='C').length/part.length;out.push('<rect x="'+X(p).toFixed(2)+'" y="'+y+'" width="'+(part.length*cw+(binned?.3:-.6)).toFixed(2)+'" height="'+h+'" fill="#2B5BA8" fill-opacity="'+(.12+gc*.5).toFixed(2)+'"/>')}
   }
   // 字母放不下时，用底部细条继续标出输入和新增。
   if(!letters&&opt.tint)for(const [a,b,,strong] of opt.tint){const from=Math.max(a,r.start),to=Math.min(b,r.end);if(from<=to)out.push('<rect x="'+X(from)+'" y="'+(y+h-6)+'" width="'+(to-from+1)*cw+'" height="6" fill="'+strong+'"/><path d="M'+X(from)+' '+(y+h-6.5)+'h'+(to-from+1)*cw+'" stroke="#fff"/>')}
   const mut=opt.mark&&opt.mark>=r.start&&opt.mark<=r.end;
   if(mut){const w=Math.max(cw,3);out.push('<rect x="'+(X(opt.mark)+cw/2-w/2)+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+Math.min(6,w/4.5).toFixed(1)+'" fill="'+seqMark+'"/>')}
   if(inside&&!(mut&&opt.mark===st.sel)){const w=Math.max(cw,3);out.push('<rect class="pick" x="'+(X(st.sel)+cw/2-w/2)+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+Math.min(6,w/4.5).toFixed(1)+'" fill="var(--v3-blue-700)"/>')}
   if(letters)for(let p=r.start;p<=r.end;p++)out.push('<text class="base'+(mut&&p===opt.mark?' on':p===st.sel?' on':opt.quiet?' same':'')+'" style="font-size:'+size+'px'+(mut&&p===opt.mark?';font-weight:700':'')+'" x="'+(X(p)+cw/2).toFixed(2)+'" y="'+(y+22)+'">'+seq[p-1]+'</text>');
   y+=h+6;
  };
  if(k===seqKinds.seqVariant){
   const alt=this.seq.slice(0,5)+'A'+this.seq.slice(6);row('参考序列',this.seq);row('变异 G6A',alt,{mark:6,quiet:true});
  }else row(k.cands?'核酸':'原序列',this.seq,k.split?{tint:[[1,300,seqSource.input[0],seqSource.input[2]],[301,480,seqSource.fresh[0],seqSource.fresh[2]]]}:{});
  if(this.aa){
   label('氨基酸',y+19);const h=28,now=this.amino(st.sel);
   for(const a of this.aa){
    const from=Math.max(a.start,r.start),to=Math.min(a.end,r.end);if(from>to)continue;const w=(to-from+1)*cw,gap=cw>4?1.5:cw>1.5?.5:0;
    out.push('<rect x="'+(X(from)+gap/2)+'" y="'+y+'" width="'+Math.max(.5,w-gap)+'" height="'+h+'" rx="'+Math.min(5,w/4)+'" fill="'+seqClassColor[seqAmino[a.aa][1]]+'"/>');
    if(cw>=3.4&&w>=9)out.push('<text class="base" style="font-size:'+(cw>=9.5?13:11)+'px" x="'+(X(from)+w/2)+'" y="'+(y+19)+'">'+a.aa+'</text>');
   }
   if(now&&now.start<=r.end&&now.end>=r.start){const from=Math.max(now.start,r.start),to=Math.min(now.end,r.end);out.push('<rect x="'+X(from)+'" y="'+y+'" width="'+Math.max(4,(to-from+1)*cw)+'" height="'+h+'" rx="5" fill="none" stroke="var(--v3-blue-700)" stroke-width="2"/>')}
   y+=h+6;
   if(k.protein){
    label('pLDDT',y+9);for(const a of this.aa){const v=this.fold.plddt[a.n-1],from=Math.max(a.start,r.start),to=Math.min(a.end,r.end);if(v==null||from>to)continue;out.push('<rect x="'+(X(from)+(cw>4?.75:0))+'" y="'+y+'" width="'+Math.max(.5,(to-from+1)*cw-(cw>4?1.5:0))+'" height="8" rx="'+(cw>4?2:0)+'" fill="'+seqLevels[seqLevel(v)][2]+'"/>')}
    y+=14;
   }
  }
  if(k.split&&k.split>=r.start&&k.split<r.end){const b=X(301),flag='续写起点 301';y+=18;const right=b+90<G+W;out.push('<path d="M'+b+' '+(top-2)+'V'+(y-5)+'" stroke="#0B7268" stroke-width="1.5" stroke-dasharray="3 3"/><text x="'+(right?b+6:b-6)+'" y="'+(y-3)+'" class="'+(right?'':'e')+'" style="fill:#0B665C;font-weight:500">'+flag+'</text>')}
  else if(k.split)y+=18;
  if(k.chart){y=this.chart(out,y+26,r,X,inside,binned)}
  out.push('<rect class="hover" y="'+top+'" width="'+Math.max(2,cw)+'" height="'+(y-top)+'" rx="4"/>');
  this.$('.main .art').innerHTML='<svg class="g" height="'+y+'" aria-hidden="true">'+out.join('')+'</svg>';this.plotTop=top;
 }
 chart(out,y,r,X,inside,binned){
  const st=this.st,rows=seqReading(),{G,W,cw}=this,H=150,nll=st.tab==='nll',top=nll?3:.55,ticks=nll?[0,1,2,3]:[0,.1,.2,.3,.4,.5],base=y+H,Y=v=>base-v/top*H;
  out.push('<text class="e" x="'+(G-10)+'" y="'+(y-13)+'">'+(nll?'nats':'bits')+'</text>');
  for(const t of ticks)out.push('<path d="M'+G+' '+Y(t)+'h'+W+'" stroke="var(--v3-mist-'+(t?100:300)+')"/><text class="e" x="'+(G-10)+'" y="'+(Y(t)+4)+'">'+t+'</text>');
  if(inside)out.push('<rect x="'+(X(st.sel)+cw/2-Math.max(cw,3)/2)+'" y="'+y+'" width="'+Math.max(cw,3)+'" height="'+H+'" fill="#17395C" fill-opacity=".08"/>');
  const w=binned?0:Math.min(28,cw>6?cw*.66:cw>3?cw-1:cw*.8),d={A:'',C:'',G:'',T:'',mix:''};
  const bar=(x,v,from,bw,round)=>{const a=Y(from),b=Y(from+v),h=a-b,q=round?Math.min(3,bw/2,h):0;return 'M'+x.toFixed(2)+' '+a.toFixed(2)+'V'+(b+q).toFixed(2)+(q?'q0 '+-q+' '+q+' '+-q:'')+'h'+(bw-2*q).toFixed(2)+(q?'q'+q+' 0 '+q+' '+q:'')+'V'+a.toFixed(2)+'z'};
  if(binned){
   const n=Math.ceil(4/cw);for(let p=r.start;p<=r.end;p+=n){const part=rows.slice(p-1,Math.min(r.end,p+n-1)).filter(v=>v.q);if(!part.length)continue;const x=X(p),bw=Math.max(1,part.length*cw-1),avg=f=>part.reduce((s,v)=>s+f(v),0)/part.length;
    if(nll)d.mix+=bar(x,avg(v=>v.nll),0,bw,false);else{let from=0;[...'ACGT'].forEach((b,j)=>{const v=avg(q=>q.parts[j]);d[b]+=bar(x,v,from,bw,false);from+=v})}}
   out.push('<text class="e" x="'+(G+W)+'" y="'+(y-8)+'">每 '+n+' 位取平均</text>');
  }else for(let p=r.start;p<=r.end;p++){
   const v=rows[p-1],x=X(p)+(cw-w)/2;
   if(!v.q){if(cw>12)out.push('<text class="m" x="'+(X(p)+cw/2)+'" y="'+(base-8)+'">—</text>');continue}
   if(nll)d[v.base]+=bar(x,v.nll,0,w,cw>6);
   else{let from=0;[...'ACGT'].forEach((b,j)=>{const seg=v.parts[j],air=cw>6&&seg/top*H>4&&j<3?1/H*top:0;d[b]+=bar(x,Math.max(0,seg-air),from,w,cw>6&&j===3);from+=seg})}
  }
  for(const b in d)if(d[b])out.push('<path fill="'+(seqBaseColor[b]||'#6B8CC2')+'" d="'+d[b]+'"/>');
  if(nll)out.push('<path d="M'+G+' '+Y(1.3863)+'h'+W+'" stroke="var(--v3-ink-700)" stroke-dasharray="4 4"/>');
  const now=rows[st.sel-1];
  if(inside&&now.q&&!binned){const v=nll?now.nll:now.info,text=nll?v.toFixed(2):v.toFixed(3),px=Math.max(G+18,Math.min(G+W-18,X(st.sel)+cw/2)),py=Math.max(y-2,Y(v)-5);out.push('<text class="m now halo" x="'+px+'" y="'+py+'">'+text+'</text>')}
  return base+4;
 }
 describe(p){
  const k=this.kind,b=this.seq[p-1],rows=k.chart&&seqReading()[p-1],a=this.amino(p);let s='<b>第 '+p+' 位 '+b+'</b>';
  if(rows)s+=rows.q?(this.st.tab==='nll'?' · '+rows.nll.toFixed(4)+' nats':' · '+rows.info.toFixed(4)+' bits'):' · 不参与评分';
  if(k.mark===p)s+=' → A';if(k.split)s+=p<=k.split?' · 输入':' · 新增';if(a)s+=' · '+a.aa+a.n+' '+seqAmino[a.aa][1];return s;
 }
 tip(plot,x,html,y=0){const t=plot.querySelector('.tip');t.classList.toggle('on',!!html);if(!html)return;t.innerHTML=html;const w=t.offsetWidth;t.style.transform='translate('+Math.round(Math.max(0,Math.min(plot.clientWidth-w,x-w/2)))+'px,'+(y-t.offsetHeight-4)+'px)'}
 hover(p){
  const h=this.$('.main .hover');if(!h)return;h.classList.toggle('on',!!p);const plot=this.$('.main');
  if(!p){this.tip(plot,0,'');return}
  const r=this.range(),x=this.G+(p-r.start)*this.cw;h.setAttribute('x',x);this.tip(plot,x+this.cw/2,this.describe(p),this.plotTop);
 }
 read(){
  const k=this.kind,st=this.st,p=st.sel,b=this.seq[p-1],r=this.range(),el=this.$('.read'),a=this.amino(p);
  const g=(...parts)=>parts.filter(Boolean).map(t=>'<span>'+t+'</span>').join(''),pos='<b>第 '+p+' 位</b> ',name=a&&seqAmino[a.aa][0]+(a.aa==='*'?'':' '+a.aa+a.n);let html='';
  if(k.chart){
   const v=seqReading()[p-1],nll=st.tab==='nll';
   html='<div class="line"><span class="grow">'+g(pos+b+' '+seqBaseName[b])+'</span><span>'+(v.q?(nll?'<em>负对数似然</em> <b>'+v.nll.toFixed(4)+'</b> nats':'<em>信息量</em> <b>'+v.info.toFixed(4)+'</b> bits'):'<em>不参与评分</em>')+'</span></div><div class="odds">'
    +(v.q?[...'ACGT'].map((c,j)=>'<div><span>'+c+(c===b?'<small>原碱基</small>':'')+'</span><output>'+(nll?(v.q[j]*100).toFixed(2)+'%':v.parts[j].toFixed(4))+'</output><i class="'+(nll?'q':'')+'" style="--c:'+seqBaseColor[c]+';--w:'+(nll?v.q[j]*100:v.parts[j]/v.info*100).toFixed(1)+'%"></i></div>').join(''):'<p class="none">第 1 位没有前文，模型从第 2 位开始预测。</p>')+'</div>';
  }else if(k===seqKinds.seqVariant){
   const codon=a.codon,i=p-a.start,alt=codon.slice(0,i)+'A'+codon.slice(i+1);
   html='<div class="line"><span class="grow">'+(p===6?g(pos+'G → A','<em>密码子</em> '+codon+' → '+alt,'<em>氨基酸</em> '+name+'，不变'):g(pos+b,'<em>两条序列相同</em>','<em>密码子</em> '+codon,'<em>氨基酸</em> '+name))+'</span></div>';
  }else if(k.split){
   let more='';
   if(k.protein)more=a?g('<em>氨基酸</em> '+name,'<em>密码子</em> '+a.codon+' <em>第 '+a.start+'–'+a.end+' 位</em>'):g(p<seqCodingStart?'<em>在起始密码子之前，不翻译</em>':'<em>不足一个密码子</em>');
   html='<div class="line"><span class="grow">'+g(pos+b+(k.protein?'':' '+seqBaseName[b]),p<=k.split?'<em>输入</em>':'<em>新增的第</em> '+(p-k.split)+' <em>位</em>')+more+'</span></div>';
  }else html='<div class="line"><span class="grow">'+g(pos+b+' '+seqBaseName[b],'<em>前后共 25 位的 GC 占比</em> '+this.gc(p),p===1&&'<em>不参与评分</em>')+'</span></div>';
  el.className='read panel'+(k.chart?' duo':k===seqKinds.seqVariant||k.protein?' codon':' one');el.innerHTML=html;const shown=p>=r.start&&p<=r.end;el.classList.toggle('aim',shown);if(shown)el.style.setProperty('--x',Math.max(16,Math.min(this.G+this.W-16,this.G+(p-r.start+.5)*this.cw))+'px');
 }
 gc(p){const part=this.seq.slice(Math.max(0,p-13),p+12);return Math.round([...part].filter(c=>c==='G'||c==='C').length/part.length*100)+'%'}
 peaks(){
  const key=this.st.tab,rows=seqReading(),list=(this.best??={})[key]??=rows.map((v,i)=>({p:i+1,b:v.base,v:v[key]})).filter(v=>v.v!=null).sort((a,b)=>b.v-a.v).slice(0,5);
  this.$('.peaks').innerHTML='<span>'+(key==='nll'?'最难预测的 5 位':'预测最集中的 5 位')+'</span>'+list.map(v=>'<button type="button" data-go="'+v.p+'" aria-pressed="'+(v.p===this.st.sel)+'">'+v.p+' '+v.b+' <small>'+v.v.toFixed(key==='nll'?2:3)+'</small></button>').join('');
 }
 legend(){
  const k=this.kind,cw=this.cw,item=(c,t)=>'<li><i style="background:'+c+'"></i>'+t+'</li>',items=[];
  if(k.chart&&!(cw<2&&this.st.tab==='nll'))for(const b of 'ACGT')items.push(item(seqBaseColor[b],b));
  if(k.chart?cw<2:cw<7.4)items.push(item('rgba(43,91,168,.18)',cw<2?'GC 少':'A / T'),item('rgba(43,91,168,.62)',cw<2?'GC 多':'G / C'));
  if(k===seqKinds.seqVariant)items.unshift(item(seqMark,'替换位置'));
  if(k.chart&&this.st.tab==='nll')items.push('<li><svg width="18" height="10"><path d="M0 5h18" stroke="#2C3E54" stroke-dasharray="4 3"/></svg>等概率 1.3863</li>');
  if(k.split)items.unshift(item(seqSource.input[1],'输入 1–300'),item(seqSource.fresh[1],'新增 301–480'));
  if(this.aa)for(const c of Object.keys(seqClassColor))if(c!=='终止'||!k.protein)items.push(item(seqClassColor[c],c));
  this.$('.foot .key,.cap .key,.line .key').innerHTML=items.join('');
 }
 confidence(){
  const plot=this.$('.conf'),width=plot.clientWidth,H=176,G=this.pG=30,N=this.fold.plddt.length,w=this.pw=(width-G)/N,Y=v=>H-v/100*H,now=this.amino(this.st.sel),by=['','','',''];
  this.fold.plddt.forEach((v,i)=>{by[seqLevel(v)]+='M'+(G+i*w).toFixed(2)+' '+H+'V'+Y(v).toFixed(1)+'h'+Math.max(1,w-(w>2.4?.8:.3)).toFixed(2)+'V'+H+'z'});
  let art=[0,50,70,90].map(t=>'<path d="M'+G+' '+Y(t)+'H'+width+'" stroke="var(--v3-mist-'+(t?200:300)+')"/><text class="e" x="'+(G-8)+'" y="'+(Y(t)+4)+'">'+t+'</text>').join('');
  if(now)art+='<rect x="'+(G+(now.n-.5)*w-4)+'" y="0" width="8" height="'+H+'" rx="3" fill="#17395C" fill-opacity=".14"/>';
  art+=by.map((d,i)=>d?'<path fill="'+seqLevels[i][2]+'" d="'+d+'"/>':'').join('');
  art+=[1,50,100,N].map(n=>'<text class="'+(n===1?'':n===N?'e':'m')+'" x="'+(n===1?G:n===N?width:G+(n-.5)*w)+'" y="'+(H+18)+'">'+n+'</text>').join('');
  plot.querySelector('.art').innerHTML='<svg class="g" height="'+(H+22)+'" role="img" aria-label="143 个氨基酸的 pLDDT 柱状图">'+art+'</svg>';
  const v=now&&this.fold.plddt[now.n-1];
  this.$('.spot').innerHTML='<dl><div><dt>选中</dt><dd>'+(now?now.aa+now.n+' '+seqAmino[now.aa][0]+'（'+seqAmino[now.aa][1]+'）':'此位不翻译')+'</dd></div><div><dt>pLDDT</dt><dd>'+(now?v.toFixed(1)+' '+seqLevels[seqLevel(v)][1]:'—')+'</dd></div><div><dt>密码子</dt><dd>'+(now?now.codon+'，第 '+now.start+'–'+now.end+' 位':'—')+'</dd></div></dl>';
 }
}
customElements.define('seq-view',SeqView);
for(const kind of Object.keys(seqKinds)){BARE[kind]=true;CARD[kind]=c=>'<seq-view kind="'+kind+'" cid="'+esc(c.id)+'"></seq-view>'}
