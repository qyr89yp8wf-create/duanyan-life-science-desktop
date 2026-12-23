/* PDF 阅读器：连续滚动，上下翻页，缩放以当前看到的位置为中心。100% 等于适合面板宽度。 */
const pdfSpots=new Map(),pdfZooms=[.5,.75,1,1.25,1.5,2,3];
function pdfView(box,pages,key){
 const spot=pdfSpots.get(key)||{page:0,at:0,zoom:1};pdfSpots.set(key,spot);
 const glyph=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>',total=pages.length;
 box.className='pdf-view';box.pdfSource=pages;
 box.innerHTML='<div class="pdf-bar" role="toolbar" aria-label="PDF 工具栏"><div class="pdf-set">'
  +'<button type="button" data-pdf="prev" aria-label="上一页" title="上一页">'+glyph('m6 15 6-6 6 6')+'</button>'
  +'<label class="pdf-no"><input inputmode="numeric" aria-label="页码，共 '+total+' 页" value="1"><span>/ '+total+'</span></label>'
  +'<button type="button" data-pdf="next" aria-label="下一页" title="下一页">'+glyph('m6 9 6 6 6-6')+'</button></div>'
  +'<div class="pdf-set"><button type="button" data-pdf="out" aria-label="缩小" title="缩小">'+glyph('M5 12h14')+'</button>'
  +'<button type="button" class="pdf-pct" data-pdf="fit" title="适合宽度"></button>'
  +'<button type="button" data-pdf="in" aria-label="放大" title="放大">'+glyph('M12 5v14M5 12h14')+'</button></div></div>'
  +'<div class="pdf-scroll" tabindex="0" role="document" aria-label="PDF 页面"><div class="pdf-pages">'
  +pages.map((p,i)=>'<img draggable="false" src="'+p.url+'" width="'+p.width+'" height="'+p.height+'" alt="第 '+(i+1)+' 页">').join('')+'</div></div>';
 const scroller=box.querySelector('.pdf-scroll'),sheet=box.querySelector('.pdf-pages'),shots=[...sheet.children],input=box.querySelector('input'),button=name=>box.querySelector('[data-pdf='+name+']');
 let target=null,settling=0;
 const PAD=16,offset=i=>shots[i].offsetTop-PAD;
 // 视口里某一点落在哪一页的什么位置，缩放前后用它对齐。
 const locate=y=>{const top=scroller.scrollTop+y;let i=shots.findIndex(s=>s.offsetTop+s.offsetHeight>top);if(i<0)i=total-1;return {page:i,at:(top-shots[i].offsetTop)/shots[i].offsetHeight}};
 const paint=()=>{
  const page=target??spot.page;
  if(document.activeElement!==input)input.value=page+1;
  button('prev').disabled=page<=0;button('next').disabled=page>=total-1;
  button('out').disabled=spot.zoom<=pdfZooms[0]+.001;button('in').disabled=spot.zoom>=pdfZooms.at(-1)-.001;
  const pct=Math.round(spot.zoom*100)+'%';button('fit').textContent=pct;button('fit').setAttribute('aria-label','当前 '+pct+'，点击恢复适合宽度');
 };
 const track=()=>{
  if(!scroller.clientHeight)return;
  const end=scroller.scrollTop+scroller.clientHeight>=scroller.scrollHeight-2&&scroller.scrollTop>0;
  spot.top=locate(0);spot.page=end?total-1:locate(scroller.clientHeight*.4).page;paint();
 };
 const zoom=(value,x=scroller.clientWidth/2,y=scroller.clientHeight/2)=>{
  value=Math.max(pdfZooms[0],Math.min(pdfZooms.at(-1),value));
  const was=locate(y),across=(scroller.scrollLeft+x)/sheet.offsetWidth;
  target=null;spot.zoom=value;sheet.style.setProperty('--zoom',value);
  const page=shots[was.page];
  scroller.scrollTop=page.offsetTop+was.at*page.offsetHeight-y;scroller.scrollLeft=across*sheet.offsetWidth-x;track();
 };
 const go=i=>{
  target=Math.max(0,Math.min(total-1,i));paint();
  scroller.scrollTo({top:offset(target),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  // 滚动真正到位才交还页码；电脑慢时动画会拖长，中途不能跳回上一页。
  const until=performance.now()+3000,settle=()=>{
   if(target==null)return;
   const there=Math.abs(scroller.scrollTop-Math.min(offset(target),scroller.scrollHeight-scroller.clientHeight))<=2;
   if(!there&&performance.now()<until){settling=setTimeout(settle,120);return}
   const page=target;target=null;
   if(there){spot.top=locate(0);spot.page=page;paint()}else track();
  };
  clearTimeout(settling);settling=setTimeout(settle,400);
 };
 const step=dir=>zoom(dir>0?pdfZooms.find(z=>z>spot.zoom+.001)??3:[...pdfZooms].reverse().find(z=>z<spot.zoom-.001)??.5);
 box.querySelector('.pdf-bar').onclick=e=>{
  const act=e.target.closest('[data-pdf]')?.dataset.pdf;if(!act)return;
  if(act==='prev'||act==='next')go((target??spot.page)+(act==='next'?1:-1));
  else if(act==='fit')zoom(1);else step(act==='in'?1:-1);
 };
 const jump=()=>{const n=parseInt(input.value,10);if(n>=1&&n<=total&&n-1!==spot.page)go(n-1);input.value=(target??spot.page)+1};
 input.onfocus=()=>input.select();input.onblur=jump;
 input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();input.blur()}};
 scroller.onscroll=()=>{if(target==null)track()};
 scroller.addEventListener('wheel',e=>{target=null;if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();const r=scroller.getBoundingClientRect();zoom(spot.zoom*Math.exp(-e.deltaY*.004),e.clientX-r.left,e.clientY-r.top)},{passive:false});
 scroller.onkeydown=e=>{
  const act={PageDown:()=>go((target??spot.page)+1),PageUp:()=>go((target??spot.page)-1),Home:()=>go(0),End:()=>go(total-1),'+':()=>step(1),'=':()=>step(1),'-':()=>step(-1),'0':()=>zoom(1)}[e.key];
  if(act&&!e.altKey){e.preventDefault();act()}
 };
 // 放大后可以按住拖动。
 scroller.onpointerdown=e=>{target=null;if(e.pointerType==='mouse'&&e.button===0&&spot.zoom>1&&e.target.localName==='img'){scroller.setPointerCapture(e.pointerId);scroller.classList.add('is-pan')}};
 scroller.onpointermove=e=>{if(scroller.classList.contains('is-pan')){scroller.scrollLeft-=e.movementX;scroller.scrollTop-=e.movementY}};
 scroller.onpointerup=scroller.onpointercancel=()=>scroller.classList.remove('is-pan');
 sheet.style.setProperty('--zoom',spot.zoom);paint();
 const place=()=>{const s=spot.top||{page:spot.page,at:0},page=shots[s.page];scroller.scrollTop=spot.top?page.offsetTop+s.at*page.offsetHeight:0};
 let width=0;
 // 拖动面板宽度时，正在看的内容留在原处。
 new ResizeObserver(([entry])=>{const w=entry.contentRect.width;if(w&&w!==width){width=w;place();track()}}).observe(scroller);
}
