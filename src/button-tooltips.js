/* Delegation also covers controls created by dialogs, menus and new messages. */
(()=>{
  const controls='button,[role="button"],[role="tab"],[role="switch"],[role="menuitem"],input:is([type=button],[type=submit],[type=reset]),summary';
  const tip=document.createElement('div');
  tip.id='control-tooltip';tip.popover='manual';tip.setAttribute('role','tooltip');
  document.body.append(tip);
  let anchor=null,timer,last=-1000;
  const titles=new Map(),svgTitles=new Map();
  function close(){
    clearTimeout(timer);
    if(tip.matches(':popover-open')){last=performance.now();tip.hidePopover()}
    if(anchor){
      const ids=(anchor.getAttribute('aria-describedby')||'').split(/\s+/).filter(id=>id&&id!==tip.id);
      if(ids.length)anchor.setAttribute('aria-describedby',ids.join(' '));else anchor.removeAttribute('aria-describedby');
    }
    for(const [el,title] of titles)if(el.getAttribute('title')==='')el.setAttribute('title',title);
    for(const [node,label] of svgTitles)if(!node.textContent)node.textContent=label;
    titles.clear();svgTitles.clear();anchor=null;
  }
  function describe(el){
    const refs=(el.getAttribute('aria-labelledby')||'').split(/\s+/).map(id=>document.getElementById(id)?.textContent).filter(Boolean).join(' ');
    return (el.dataset.tooltip||titles.get(el)||el.getAttribute('aria-label')||refs||el.querySelector('svg title')?.textContent||el.innerText||el.value||'').trim();
  }
  let keyboard=false;
  document.addEventListener('pointerdown',()=>{keyboard=false},true);
  document.addEventListener('keydown',e=>{if(['Tab','ArrowDown','ArrowUp','ArrowLeft','ArrowRight','Home','End'].includes(e.key))keyboard=true},true);
  function hasLabel(el){
    if(el.matches('[role=switch],.history-more,.icx,[data-button=icon]'))return false;
    // Only visible text counts. Collapsed navigation retains hidden accessible labels.
    const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
    while(walker.nextNode()){
      const node=walker.currentNode,owner=node.parentElement;
      if(!/[\p{L}\p{N}]/u.test(node.data)||owner.closest('svg,[aria-hidden=true],.sr-only,.visually-hidden,kbd'))continue;
      const style=getComputedStyle(owner);
      if(style.visibility==='hidden'||!parseFloat(style.fontSize)||style.opacity==='0')continue;
      const range=document.createRange();range.selectNodeContents(node);
      const rect=range.getBoundingClientRect(),bounds=el.getBoundingClientRect();
      if(rect.width>1&&rect.height>1&&rect.left<bounds.right&&rect.right>bounds.left)return true;
    }
    return false;
  }
  function schedule(e){
    if(e.pointerType==='touch'||(e.type==='focusin'&&!keyboard))return;
    const path=e.composedPath().filter(node=>node instanceof Element);
    const el=path.find(node=>node.matches(controls))||path.find(node=>node===anchor||node.matches('[data-tooltip],[title]:not([title=""])')||(node instanceof SVGElement&&node.querySelector(':scope > title')));
    if(!el){close();return}
    // The table overflow menu already opens on hover. Keep its accessible name.
    // 侧栏的项目行和对话行平时不弹提示，只有名称被截断时显示全名。
    const name=el.matches('#side :is(.group-name,[data-history-open])')&&el.querySelector('.project-label,.history-title'),cut=name&&name.scrollWidth>name.clientWidth;
    if(el.matches('#side[data-collapsed="0"] .nav[data-navid],.row-action-more')||name&&!cut){close();return}
    if(anchor!==el)close();
    const same=anchor===el;
    anchor=el;
    const label=(cut&&name.textContent)||el.dataset.tooltip||titles.get(el)||el.getAttribute('title')||describe(el);
    let graphicLabel='';
    for(const n of path){
      if(n.getAttribute('title')){titles.set(n,n.getAttribute('title'));n.setAttribute('title','')}
      const svgTitle=n instanceof SVGElement&&n.querySelector(':scope > title');
      if(svgTitle?.textContent){graphicLabel||=svgTitle.textContent;svgTitles.set(svgTitle,svgTitle.textContent);svgTitle.textContent=''}
      if(n===el)break;
    }
    if(same||!cut&&el.matches(controls)&&hasLabel(el)&&!el.matches('.acct-b[data-tooltip],.is-off'))return;
    const message=el.matches(controls)?label||graphicLabel:el.dataset.tooltip||titles.get(el)||graphicLabel||label;
    if(el.closest('#rw-tool-choices') && ![...el.querySelectorAll('span')].some(n=>n.scrollWidth>n.clientWidth))return;
    if(!message || (el.closest('.row-action-menu') && message===el.innerText.trim()))return;
    timer=setTimeout(()=>{
      if(!el.isConnected||!el.getClientRects().length||el.getAttribute('aria-expanded')==='true'&&el.matches('[aria-haspopup],.rw-picker-toggle')||
        (e.type==='focusin'?!el.matches(':focus-visible'):!el.matches(':hover')))return close();
      tip.textContent=message;tip.showPopover();
      el.setAttribute('aria-describedby',[el.getAttribute('aria-describedby'),tip.id].filter(Boolean).join(' '));
      const r=el.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight;
      // 收起的侧栏里图标上下紧挨着，提示放右边才不会盖住下一个图标。
      const rail=el.closest('#side[data-collapsed="1"]');
      tip.style.left=(rail?rail.getBoundingClientRect().right+8:Math.max(6,Math.min(innerWidth-w-6,(r.left+r.right-w)/2)))+'px';
      tip.style.top=(rail?Math.max(6,Math.min(innerHeight-h-6,(r.top+r.bottom-h)/2)):Math.max(6,r.bottom+h+13<=innerHeight?r.bottom+6:r.top-h-6))+'px';
    },e.type==='focusin'?0:performance.now()-last<300?0:420);
  }
  function leave(e){if(anchor&&!anchor.contains(e.relatedTarget))close()}
  document.addEventListener('pointerover',schedule,true);
  document.addEventListener('focusin',schedule,true);
  document.addEventListener('pointerout',leave,true);
  document.addEventListener('focusout',leave,true);
  document.addEventListener('pointerdown',close,true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')close()},true);
  document.addEventListener('scroll',close,true);
  window.addEventListener('resize',close);
  new MutationObserver(()=>{if(anchor&&!anchor.isConnected)close()}).observe(document.body,{childList:true,subtree:true});
})();
