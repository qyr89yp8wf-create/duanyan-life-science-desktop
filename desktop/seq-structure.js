/* 预测结构：Cα 主链画成飘带，颜色按 pLDDT 分四档。拖动旋转，按钮或 ⌘ / Ctrl + 滚轮缩放，点击选中氨基酸。 */
const seqGlyph=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';
const seqGlyphs={prev:'m14 6-6 6 6 6',next:'m10 6 6 6-6 6',plus:'M12 5v14M5 12h14',minus:'M5 12h14',reset:'M4 12a8 8 0 1 0 2.6-5.9M4 4v4.5h4.5',copy:'M9 9h11v12H9zM15 9V4H4v12h5'};
const seqBaseCSS=`
:host{display:block;color:var(--v3-text-primary);font:400 13px/20px var(--sans);font-variant-numeric:tabular-nums}
*{box-sizing:border-box}
button,input{margin:0;color:inherit;font:inherit}
button{cursor:pointer;-webkit-tap-highlight-color:transparent}
.ico{display:grid;place-items:center;flex:none;width:32px;height:32px;padding:0;border:0;border-radius:var(--v3-radius-small);background:transparent;color:var(--v3-text-secondary)}
.ico:hover:not(:disabled){background:var(--v3-bg-selected);color:var(--v3-text-primary)}
.ico:disabled{opacity:.4;cursor:default}
.ico svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
:focus-visible{outline:2px solid var(--v3-border-focus);outline-offset:1px}
.key{display:flex;flex-wrap:wrap;gap:4px 14px;margin:0;padding:0;list-style:none;color:var(--v3-text-tertiary);font-size:12px}
.key li{display:flex;align-items:center;gap:6px;white-space:nowrap}
.key i{flex:none;width:10px;height:10px;border-radius:3px}
.tip{position:absolute;z-index:3;left:0;top:0;max-width:240px;padding:6px 10px;border-radius:8px;background:var(--v3-ink-900);color:#fff;font-size:12px;line-height:18px;white-space:nowrap;pointer-events:none;opacity:0;transition:opacity .12s}
.tip.on{opacity:1}
.tip b{font-weight:600}
`;
customElements.define('seq-structure',class extends HTMLElement{
 static get observedAttributes(){return ['cand']}
 connectedCallback(){
  if(!this.shadowRoot)this.build();
  this.watch.observe(this.canvas);
 }
 disconnectedCallback(){this.watch?.disconnect()}
 attributeChangedCallback(){if(this.canvas){this.mesh();this.paint()}}
 build(){
  const root=this.attachShadow({mode:'open'});
  root.innerHTML='<style>'+seqBaseCSS+`
.stage{position:relative;height:var(--stage,290px);border-radius:var(--v3-radius-field);background:var(--v3-bg-subtle);overflow:hidden}
canvas{display:block;width:100%;height:100%;cursor:grab;touch-action:pan-y;border-radius:inherit}
canvas:active{cursor:grabbing}canvas.hit{cursor:pointer}canvas:focus-visible{outline-offset:-2px}
.tools{position:absolute;right:10px;top:10px;display:flex;border-radius:8px;background:var(--v3-bg-surface);box-shadow:0 0 0 1px var(--v3-border-strong)}.hint{position:absolute;left:12px;bottom:10px;color:var(--v3-text-tertiary);font-size:12px;pointer-events:none}
:host-context(seq-view[export]) :is(.tools,.hint){display:none}
.under{display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px 16px;margin-top:10px}
.under small{color:var(--v3-text-tertiary);font-size:12px}
</style><div class="stage"><canvas tabindex="0" role="img"></canvas><div class="tools"><button class="ico" type="button" data-do="out" aria-label="缩小结构" title="缩小">`+seqGlyph(seqGlyphs.minus)+'</button><button class="ico" type="button" data-do="in" aria-label="放大结构" title="放大">'+seqGlyph(seqGlyphs.plus)+'</button><button class="ico" type="button" data-do="reset" aria-label="恢复默认视角" title="恢复默认视角">'+seqGlyph(seqGlyphs.reset)+'</button></div><span class="hint">拖动旋转，点一处看氨基酸</span><div class="tip" role="status"></div></div><div class="under"><ul class="key" aria-label="pLDDT 分档"><li>pLDDT</li>'+[...seqLevels].reverse().map(l=>'<li><i style="background:'+l[2]+'"></i>'+l[0]+'</li>').join('')+'</ul><small>示意构象</small></div>';
  this.canvas=root.querySelector('canvas');this.tip=root.querySelector('.tip');
  this.view={yaw:-.5,pitch:.25,zoom:1};this.sel=0;this.mesh();
  this.watch=new ResizeObserver(()=>this.paint());
  const c=this.canvas,spin=(dx,dy)=>{this.view.yaw+=dx;this.view.pitch=Math.max(-1.5,Math.min(1.5,this.view.pitch+dy));this.queue()},scale=k=>{this.view.zoom=Math.max(.7,Math.min(4,this.view.zoom*k));this.queue()};
  let down=null;
  c.onpointerdown=e=>{if(e.button)return;c.setPointerCapture(e.pointerId);down={x:e.clientX,y:e.clientY,moved:false};this.tip.classList.remove('on')};
  c.onpointermove=e=>{
   if(!down){this.hover(e);return}
   const dx=e.clientX-down.x,dy=e.clientY-down.y;
   if(!down.moved&&Math.hypot(dx,dy)<4)return;
   down.moved=true;down.x=e.clientX;down.y=e.clientY;spin(dx*.01,dy*.01);
  };
  c.onpointerup=e=>{if(down&&!down.moved){const n=this.nearest(e);if(n)this.dispatchEvent(new CustomEvent('pick',{detail:n,bubbles:true}));if(n&&!this.linked)this.select(n)}down=null};
  c.onpointercancel=()=>{down=null};c.onpointerleave=()=>{this.tip.classList.remove('on')};
  c.onkeydown=e=>{const k={ArrowLeft:[-.15,0],ArrowRight:[.15,0],ArrowUp:[0,-.15],ArrowDown:[0,.15]}[e.key];if(k){e.preventDefault();spin(...k)}else if(e.key==='+'||e.key==='='){scale(1.25)}else if(e.key==='-'){scale(.8)}};
  c.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();scale(Math.exp(-e.deltaY*.004))},{passive:false});
  root.querySelector('.tools').onclick=e=>{const act=e.target.closest('[data-do]')?.dataset.do;if(act==='in')scale(1.25);else if(act==='out')scale(.8);else if(act){this.view={yaw:-.5,pitch:.25,zoom:1};this.queue()}};
 }
 queue(){if(this.frame)return;this.frame=requestAnimationFrame(()=>{this.frame=0;this.paint()})}
 // 每个 Cα 之间插值 6 段；螺旋处加宽成飘带，其余收成细带。
 mesh(){
  const k=Number(this.getAttribute('cand')||0),s=this.data=seqStructure(k),aa=this.aa=seqTranslate(seqFull(k),seqCodingStart),P=s.points,N=P.length;
  const add=(a,b,t=1)=>a.map((v,i)=>v+b[i]*t),less=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const mid=[0,1,2].map(j=>P.reduce((n,p)=>n+p[j],0)/N);this.points=P.map(p=>less(p,mid));this.radius=Math.max(...this.points.map(p=>Math.hypot(...p)));
  const Q=this.points,at=i=>Q[Math.max(0,Math.min(N-1,i))];
  let side=Q.map((_,i)=>unit(cross(less(at(Math.max(1,Math.min(N-2,i))),at(Math.max(0,Math.min(N-3,i-1)))),less(at(Math.max(2,Math.min(N-1,i+1))),at(Math.max(1,Math.min(N-2,i)))))));
  for(let i=1;i<N;i++)if(dot(side[i],side[i-1])<0)side[i]=side[i].map(v=>-v);
  side=side.map((v,i)=>unit(add(add(v,side[Math.max(0,i-1)],.6),side[Math.min(N-1,i+1)],.6)));
  const wide=Q.map((_,i)=>s.inside(i+1)?1.55:.42),smooth=wide.map((w,i)=>(w*2+(wide[i-1]??w)+(wide[i+1]??w))/4);
  const STEP=6,ribs=[];
  for(let i=0;i<N-1;i++)for(let t=0;t<STEP;t++){
   const u=t/STEP,[a,b,c,d]=[at(i-1),at(i),at(i+1),at(i+2)];
   const p=b.map((_,j)=>.5*(2*b[j]+(c[j]-a[j])*u+(2*a[j]-5*b[j]+4*c[j]-d[j])*u*u+(3*b[j]-a[j]-3*c[j]+d[j])*u*u*u));
   const n=unit(side[i].map((v,j)=>v*(1-u)+side[i+1][j]*u)),w=smooth[i]*(1-u)+smooth[i+1]*u;
   ribs.push({l:add(p,n,-w),r:add(p,n,w),i:u<.5?i:i+1});
  }
  this.quads=ribs.slice(1).map((r,j)=>{const o=ribs[j];return {p:[o.l,o.r,r.r,r.l],n:unit(cross(less(r.l,o.l),less(o.r,o.l))),i:r.i}});
  this.canvas.setAttribute('aria-label','候选 '+(k+1)+' 的预测结构，'+N+' 个氨基酸，平均 pLDDT '+s.mean+'。拖动或用方向键旋转');
 }
 project(p){const {yaw,pitch}=this.view,cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),x=p[0]*cy+p[2]*sy,z=p[2]*cy-p[0]*sy;return [x,p[1]*cp-z*sp,z*cp+p[1]*sp]}
 paint(){
  const c=this.canvas,w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;
  const dpr=Math.min(3,devicePixelRatio||1),ctx=c.getContext('2d');
  if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)}
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
  const R=this.radius,s=Math.min(w,h*1.15)/(2*R+4)*this.view.zoom,eye=R*5,put=p=>{const f=eye/(eye-p[2]);return [w/2+p[0]*s*f,h/2-p[1]*s*f,p[2]]};
  const tone=seqLevels.map(l=>[1,3,5].map(i=>parseInt(l[2].slice(i,i+2),16)));
  const faces=this.quads.map(q=>{const v=q.p.map(p=>this.project(p));return {v,z:(v[0][2]+v[1][2]+v[2][2]+v[3][2])/4,n:this.project(q.n),i:q.i}}).sort((a,b)=>a.z-b.z);
  ctx.lineJoin='round';
  for(const f of faces){
   // 正面朝向光源的更亮；离得越远越接近底色，拉开前后。
   const lit=Math.min(1,Math.abs(f.n[2]*.8+f.n[1]*.45+f.n[0]*.2)),far=Math.max(0,Math.min(.5,(R-f.z)/(2*R)*.5)),base=tone[seqLevel(this.data.plddt[f.i])],shade=(1-lit)*.34,shine=lit*lit*.2;
   ctx.fillStyle=ctx.strokeStyle='rgb('+base.map((v,j)=>Math.round(((v*(1-shade)+[11,26,46][j]*shade)*(1-shine)+255*shine)*(1-far)+[241,244,247][j]*far)).join()+')';
   ctx.beginPath();f.v.map(put).forEach((p,j)=>j?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fill();ctx.lineWidth=.7;ctx.stroke();
  }
  this.spots=this.points.map(p=>put(this.project(p)));
  const css=getComputedStyle(this),ink=css.getPropertyValue('--v3-text-primary').trim()||'#0B1A2E',sans=css.getPropertyValue('--sans')||'sans-serif';
  const label=(i,text,strong)=>{
   const [x,y]=this.spots[i];ctx.font=(strong?'600 12px ':'400 11px ')+sans;
   const tw=ctx.measureText(text).width,left=x+tw+22>w;
   ctx.fillStyle='#fff';ctx.globalAlpha=.88;ctx.beginPath();ctx.roundRect(left?x-tw-20:x+9,y-9,tw+11,18,5);ctx.fill();ctx.globalAlpha=1;
   ctx.fillStyle=ink;ctx.textBaseline='middle';ctx.fillText(text,left?x-tw-14.5:x+14.5,y+.5);
  };
  label(0,'N 端');label(this.points.length-1,'C 端');
  if(this.sel){
   const i=this.sel-1,[x,y]=this.spots[i];
   ctx.beginPath();ctx.arc(x,y,6,0,7);ctx.fillStyle='#fff';ctx.fill();ctx.beginPath();ctx.arc(x,y,4,0,7);ctx.fillStyle=ink;ctx.fill();
   label(i,this.aa[i].aa+this.sel,true);
  }
 }
 nearest(e){
  const r=this.canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;let best=0,gap=16,depth=-1e9;
  this.spots?.forEach((p,i)=>{const d=Math.hypot(p[0]-x,p[1]-y);if(d<16&&(d<gap-5||(d<gap+5&&p[2]>depth))){best=i+1;gap=d;depth=p[2]}});
  return best;
 }
 hover(e){
  const n=this.nearest(e),t=this.tip;this.canvas.classList.toggle('hit',!!n);t.classList.toggle('on',!!n);if(!n)return;
  const a=this.aa[n-1],[x,y]=this.spots[n-1],W=this.canvas.clientWidth;
  t.innerHTML='<b>'+a.aa+n+'</b> '+seqAmino[a.aa][0]+' · pLDDT '+this.data.plddt[n-1].toFixed(1);
  const w=t.offsetWidth;t.style.transform='translate('+Math.round(Math.max(6,Math.min(W-w-6,x-w/2)))+'px,'+Math.round(y>44?y-42:y+14)+'px)';
 }
 select(n){this.sel=n;this.queue()}
});
