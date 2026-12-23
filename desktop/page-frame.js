// 页面骨架：标题、返回、页签和筛选固定，只有内容区滚动。
// 滚动位置只在三种情况下改变：用户自己滚、换页或换页签回到顶部、点了明确的定位入口。
{
const view=document.getElementById('view');
// [放标题的容器, 固定在上面的部分, 固定在下面的部分]
const frames=[
 ['.page.chat:not(.is-land)','.rw-chat-title','.chat-ask'],
 ['.research-desk','.rw-head'],
 ['.td-sheet','.detail-header'],
 ['.ms-main','.ms-header,.ms-toolbar'],
 ['.page.rw-page','.rw-head,.rw-tabs,.rw-filters,.tool-bar,.my-files-title,.file-controls,.detail-header,.settings-menu'],
 ['.page:not(.rs):has(>.pg-hd):not(:has(.experiment-composer,[data-rs-form-scroll]))','.pg-hd,.lv-toolbar,.lv-filters','.al-footer,.pe-foot'],
];
window.framePage=root=>{
 for(const [where,top,bottom] of frames){
  const box=root.querySelector(where);if(!box)continue;
  const kids=[...box.children],from=kids.findIndex(el=>!el.matches(top));
  if(from<1)return;
  const foot=bottom?kids.findIndex((el,i)=>i>from&&el.matches(bottom)):-1;
  const body=document.createElement('div');
  body.className='page-scroll';
  kids[from].before(body);
  body.append(...kids.slice(from,foot<0?undefined:foot));
  for(let el=box;el&&el!==root;el=el.parentElement)el.classList.add('is-framed');
  return;
 }
};
// 现有代码都读写 view.scrollTop，这里转给真正在滚的内容区。
const own=Object.fromEntries(['scrollTop','scrollHeight','clientHeight'].map(name=>[name,Object.getOwnPropertyDescriptor(Element.prototype,name)]));
const scroller=()=>{const body=view.querySelector('.page-scroll');return body&&getComputedStyle(body).overflowY!=='visible'?body:view;};
let wanted=0,read=0; // 代码最后一次要求的滚动位置；读出来又原样写回的不算
for(const name of Object.keys(own))Object.defineProperty(view,name,{configurable:true,
 get(){const value=own[name].get.call(scroller());if(name==='scrollTop')read=value;return value;},
 set(value){if(name==='scrollTop'&&value!==read)wanted=value;own[name].set?.call(scroller(),value);}});
// 定位入口统一走这里：只滚内容区，平滑移动。
window.revealSection=el=>el?.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});

// 报错后带到要改的那一栏：已经看得见就不滚，看不见才平滑移过去。
window.revealField=el=>{if(!el)return;el.focus({preventScroll:true});el.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});};

const control='button,a,summary,select,input,textarea,label,[role=tab],[role=switch],[data-act],[data-rw]';
const find=(el,text)=>{
 if(el.isConnected)return el;
 const data=Object.entries(el.dataset);
 return [...view.querySelectorAll(el.localName)].find(x=>x.name===el.name&&data.every(([k,v])=>x.dataset[k]===v)&&(data.length||x.textContent===text));
};
// 挂在 window 上，抢在其他点击处理之前记下位置。
window.addEventListener('click',event=>{
 const el=event.target.closest?.(control);if(!el||!view.contains(el))return;
 const form='.rs-form-scroll',inForm=!!el.closest(form),pick=()=>inForm&&view.querySelector(form)||scroller();
 const box=pick(),page=S._skey,inside=box.contains(el),text=el.textContent;
 wanted=own.scrollTop.get.call(box);
 if(inForm)box.dispatchEvent(new Event('scroll')); // 刚滚完就点时，表单还没记下新位置，先补记
 const tab=!inside&&el.closest('.rw-tabs,.detail-switch,.db-tabs')&&!el.matches('.active,.on,[aria-pressed=true],[aria-selected=true]');
 requestAnimationFrame(()=>{
  const now=pick();if(S._skey!==page||now===view)return;
  if(tab){now.scrollTop=0;return;}
  if(!inside||S.route==='chat'||now.scrollTop>=wanted)return;
  if(inForm&&!el.isConnected)return; // 表单自己记着滚动位置
  // 重画时内容可能短了一截，位置被往回拉：先放回去，还差的在底部补空白，让刚点的控件留在原处。
  now.scrollTop=wanted;
  const lost=Math.ceil(wanted-now.scrollTop),same=lost>0&&find(el,text);
  if(same&&now.contains(same)){now.style.setProperty('--hold',lost+'px');now.scrollTop=wanted;}
 });
},true);
// 开合侧栏、结果面板或改窗口宽度会让文字重新换行：让刚点的控件（没有就取最上面看到的一段）留在原来的高度。
let anchor=null,offset=0,text='',clicked=0,width=view.offsetWidth;
const pin=el=>{anchor=el;text=el.textContent;offset=el.getBoundingClientRect().top;};
window.addEventListener('click',event=>{
 const el=event.target.closest?.(control);
 if(el&&scroller()!==view&&scroller().contains(el)){pin(el);clicked=performance.now();}
},true);
let marking=0;
const mark=()=>{
 marking=0;
 const wait=clicked+700-performance.now();
 if(wait>0){marking=setTimeout(mark,wait);return;}
 const box=scroller();if(box===view)return;
 const r=box.getBoundingClientRect();
 const el=document.elementsFromPoint(r.left+r.width/2,r.top+40).find(x=>box.contains(x)&&x!==box&&x.offsetHeight<r.height);
 if(el)pin(el);else anchor=null;
};
view.addEventListener('scroll',event=>{
 if(event.target.matches?.('.page-scroll')&&!marking)marking=setTimeout(mark,120);
},{capture:true,passive:true});
new ResizeObserver(()=>{
 if(view.offsetWidth===width)return;
 width=view.offsetWidth;clicked=performance.now();
 const box=scroller(),el=anchor&&box!==view&&own.scrollTop.get.call(box)>0&&find(anchor,text);
 if(el&&box.contains(el))box.scrollTop+=el.getBoundingClientRect().top-offset;
}).observe(view);
// 往回滚时，把补的空白收掉。
view.addEventListener('scroll',event=>{
 const box=event.target,hold=parseFloat(box.style?.getPropertyValue('--hold'));if(!hold)return;
 const spare=box.scrollHeight-box.clientHeight-box.scrollTop;
 if(spare>1)box.style.setProperty('--hold',Math.max(0,hold-spare)+'px');
},{capture:true,passive:true});
}
