/* 侧栏项目拖动排序：按住项目名上下拖动，松手后保存顺序。键盘用 Alt+↑ / Alt+↓。 */
(()=>{
 const START=5,EDGE=36;
 let press=null,drag=null;
 const rows=()=>[...document.querySelectorAll('#chatGroups>section[data-project-id]')];
 const scrollerOf=e=>{for(e=e.parentElement;e;e=e.parentElement)if(/auto|scroll/.test(getComputedStyle(e).overflowY)&&e.scrollHeight>e.clientHeight)return e;return null};

 // 拖动中有对话更新时先不重画列表，松手后再补一次。
 const draw=researchHistoryList;
 researchHistoryList=function(){
  if(drag){drag.stale=true;return}
  return draw.apply(this,arguments);
 };

 function move(id,to){
  const from=chatGroups.findIndex(g=>g.id===id);
  if(from<0||to<0||to>=chatGroups.length||to===from)return false;
  chatGroups.splice(to,0,...chatGroups.splice(from,1));
  const row=rows().find(e=>e.dataset.projectId===id),rest=rows().filter(e=>e!==row);
  row.parentElement.insertBefore(row,rest[to]||null);
  keepChatGroups();
  return true;
 }

 function begin(e){
  const {row}=press,list=rows();
  if(list.length<2)return press=null;
  document.getElementById('menu')?.matches(':popover-open')&&document.getElementById('menu').hidePopover();
  // 正在拖的项目先收起对话，只移动项目名这一行。
  row.classList.add('is-dragging');row.parentElement.classList.add('is-sorting');
  const scroller=scrollerOf(row),box=list.map(x=>x.getBoundingClientRect()),from=list.indexOf(row);
  drag={row,list,from,to:from,scroller,scroll:scroller?.scrollTop||0,y:press.y,at:e.clientY,
   box,step:box.length>from+1?box[from+1].top-box[from].top:box[from].top-box[from-1].top-box[from-1].height+box[from].height};
  row.setPointerCapture(e.pointerId);
  tick();
 }

 function place(){
  const {row,list,from,box,step,scroller}=drag,last=box.length-1;
  const wanted=drag.at-drag.y+(scroller?scroller.scrollTop-drag.scroll:0);
  const dy=Math.max(box[0].top-box[from].top,Math.min(box[last].bottom-box[from].bottom,wanted));
  const top=box[from].top+dy,bottom=top+box[from].height;
  let to=from;
  for(let i=from+1;i<=last;i++)if(bottom>box[i].top+box[i].height/2)to=i;
  for(let i=from-1;i>=0;i--)if(top<box[i].top+box[i].height/2)to=i;
  drag.to=to;
  row.style.transform='translateY('+dy+'px)';
  list.forEach((x,i)=>{if(x!==row)x.style.transform=i>from&&i<=to?'translateY('+-step+'px)':i<from&&i>=to?'translateY('+step+'px)':''});
 }

 // 靠近列表上下边缘时自动滚动。
 function tick(){
  if(!drag)return;
  const s=drag.scroller;
  if(s){
   const r=s.getBoundingClientRect(),up=r.top+EDGE-drag.at,down=drag.at-(r.bottom-EDGE);
   if(up>0)s.scrollTop-=Math.min(12,up/3);else if(down>0)s.scrollTop+=Math.min(12,down/3);
  }
  place();
  requestAnimationFrame(tick);
 }

 function end(keep){
  press=null;
  if(!drag)return;
  const {row,list,to,stale}=drag,before=row.getBoundingClientRect().top,host=row.parentElement;
  drag=null;
  list.forEach(x=>x.style.transform='');
  row.classList.remove('is-dragging');host.classList.remove('is-sorting');
  if(keep)move(row.dataset.projectId,to);
  const gap=before-row.getBoundingClientRect().top;
  if(gap&&!matchMedia('(prefers-reduced-motion:reduce)').matches)row.animate([{transform:'translateY('+gap+'px)'},{transform:'none'}],{duration:160,easing:'ease-out'});
  // 松手产生的点击不再展开或收起项目。
  const stop=e=>{e.stopPropagation();e.preventDefault()};
  window.addEventListener('click',stop,true);setTimeout(()=>window.removeEventListener('click',stop,true));
  if(stale)researchHistoryList();
 }

 document.addEventListener('pointerdown',e=>{
  if(drag)return;
  const name=e.target.closest?.('#chatGroups .group-name');
  press=name&&e.button===0&&e.pointerType!=='touch'?{row:name.closest('section'),y:e.clientY,id:e.pointerId}:null;
 });
 document.addEventListener('pointermove',e=>{
  if(drag){drag.at=e.clientY;return}
  if(!press||e.pointerId!==press.id)return;
  if(!(e.buttons&1)||!press.row.isConnected)return press=null;
  if(Math.abs(e.clientY-press.y)>=START)begin(e);
 });
 document.addEventListener('pointerup',()=>{if(drag)place();end(true)});
 document.addEventListener('pointercancel',()=>end(false));
 window.addEventListener('blur',()=>end(false));
 document.addEventListener('keydown',e=>{
  if(drag&&e.key==='Escape'){e.preventDefault();e.stopPropagation();return end(false)}
  if(!e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||!['ArrowUp','ArrowDown'].includes(e.key))return;
  const name=e.target.closest?.('#chatGroups .group-name');
  if(!name)return;
  e.preventDefault();
  const row=name.closest('section'),at=rows().indexOf(row);
  if(move(row.dataset.projectId,at+(e.key==='ArrowUp'?-1:1))){name.focus({preventScroll:true});row.scrollIntoView({block:'nearest'})}
 },true);
})();
