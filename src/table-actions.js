/* Enhance action columns in both table renderers, including filtered and paginated rows. */
(()=>{
  const layouts=new WeakMap();
  let openMenu=null;
  function closeMenu(){
    if(!openMenu)return;
    const {menu,more}=openMenu;
    if(menu.isConnected && menu.matches(':popover-open'))menu.hidePopover();
    more.setAttribute('aria-expanded','false');
    openMenu=null;
  }
  function enhanceCell(cell){
    cell.classList.add('table-action-cell');
    if(layouts.has(cell))return;
    let host=cell;
    while(host.children.length===1 && host.firstElementChild.matches('div,span'))host=host.firstElementChild;
    const items=[...host.children];
    if(!items.length||!items.every(el=>el.matches('button,a')))return;
    host.classList.add('row-action-strip');
    // A table cell must keep its table display even when the actions have no wrapper.
    if(host===cell){
      host=document.createElement('div');host.className='row-action-strip';
      cell.classList.remove('row-action-strip');cell.append(host);host.append(...items);
    }
    const more=document.createElement('button');
    more.type='button';more.textContent='···';more.className='row-action-more';more.hidden=true;
    more.setAttribute('aria-label','更多操作');more.setAttribute('aria-expanded','false');
    const menu=document.createElement('div');menu.className='row-action-menu';menu.popover='manual';
    menu.setAttribute('role','group');menu.setAttribute('aria-label','更多操作');
    host.append(more,menu);
    let timer;
    function show(){
      clearTimeout(timer);
      if(openMenu?.menu===menu)return;
      closeMenu();menu.showPopover();
      more.setAttribute('aria-expanded','true');
      const r=more.getBoundingClientRect();
      openMenu={menu,more,anchor:r};
      menu.style.left=Math.max(4,r.right-menu.offsetWidth)+'px';
      menu.style.top=(r.bottom+menu.offsetHeight<innerHeight-4?r.bottom:Math.max(4,r.top-menu.offsetHeight))+'px';
    }
    function leave(){
      clearTimeout(timer);timer=setTimeout(()=>{
        if(openMenu?.menu===menu&&!menu.matches(':hover,:focus-within')&&!more.matches(':hover'))closeMenu();
      },150);
    }
    more.onpointerenter=e=>{if(e.pointerType==='mouse')show()};
    more.onclick=e=>{e.stopPropagation();show();if(e.detail===0)menu.querySelector(':is(button,a):not(:disabled)')?.focus()};
    more.onpointerleave=menu.onpointerleave=leave;
    menu.onpointerenter=()=>clearTimeout(timer);
    menu.addEventListener('click',()=>queueMicrotask(()=>{if(openMenu?.menu===menu)closeMenu()}));
    layouts.set(cell,{host,items,menu,more});
  }
  function layout(table){
    const head=table.tHead?.rows[0]||table.rows[0];
    if(!head)return;
    const col=[...head.cells].findIndex(th=>th.textContent.trim()==='操作');
    if(col<0)return;
    const cells=Array.from(table.tBodies).flatMap(b=>[...b.rows]).filter(r=>r.cells.length===head.cells.length).map(r=>r.cells[col]);
    const scroll=table.parentElement;
    scroll.classList.add('table-action-scroll');
    table.classList.add('has-row-actions');head.cells[col].classList.add('table-action-cell');
    cells.forEach(enhanceCell);
    const rows=cells.map(c=>layouts.get(c)).filter(Boolean);
    if(!rows.length)return;
    // 我的文件的操作固定为「引用到对话、下载、更多」，不用逐行量宽度，也不动已经排好的行。
    if(table.closest('[data-dataset-body]')&&innerWidth>600){
      table.style.setProperty('--row-action-width','188px');
      for(const r of rows){
        if(r.fixed)continue;
        r.fixed=true;
        for(const item of r.items)if(item.parentElement===r.menu)r.host.insertBefore(item,r.more);
        r.more.hidden=r.items.length<3;r.menu.append(...r.items.slice(2));
      }
      return;
    }
    for(const r of rows)r.fixed=false;
    if(openMenu&&table.contains(openMenu.menu))closeMenu();
    let desired=68;
    for(const r of rows){
      for(const item of r.items)if(item.parentElement===r.menu)r.host.insertBefore(item,r.more);
      r.more.hidden=true;
    }
    // Measure in batches. A layout read after every row write reflows the whole view.
    for(const r of rows){
      r.gap=parseFloat(getComputedStyle(r.host).columnGap)||0;
      r.widths=r.items.map(item=>item.getBoundingClientRect().width);
      const style=getComputedStyle(r.host.closest('td'));
      desired=Math.max(desired,r.widths.reduce((a,b)=>a+b,0)+r.gap*(r.items.length-1)+parseFloat(style.paddingLeft)+parseFloat(style.paddingRight)+2);
    }
    const share=table.closest('.ext-results') ? .25 : .22;
    const width=table.closest('[data-dataset-body]')?(innerWidth<=600?68:188):Math.min(Math.ceil(desired),Math.max(94,Math.min(320,Math.round(scroll.clientWidth*share))));
    table.style.setProperty('--row-action-width',width+'px');
    // Keep reference and download aligned across files with different extra actions.
    const myFiles=!!table.closest('[data-dataset-body]')&&innerWidth>600;
    const overflow=rows.filter(r=>{
      r.available=r.host.clientWidth;
      return r.available && ((myFiles&&r.items.length>2)||r.widths.reduce((a,b)=>a+b,0)+r.gap*(r.items.length-1)>r.available+1);
    });
    for(const r of overflow)r.more.hidden=false;
    for(const r of overflow)r.reserve=r.more.offsetWidth;
    for(const r of overflow){
      const available=r.available;
      let used=r.reserve,full=false;
      r.items.forEach((item,i)=>{
        used+=r.widths[i]+r.gap;
        if(myFiles?i>=2:used>available)full=true;
        if(full)r.menu.append(item);
      });
    }
  }
  const pending=new Set(),sizes=new WeakMap(),known=new WeakSet();
  let frame=0;
  function schedule(table){
    pending.add(table);
    if(!frame)frame=requestAnimationFrame(flush);
  }
  function flush(){cancelAnimationFrame(frame);frame=0;const all=[...pending];pending.clear();for(const t of all)if(t.isConnected)layout(t);}
  const resize=new ResizeObserver(entries=>{
    for(const entry of entries){
      const w=entry.contentRect.width,el=entry.target;
      if(sizes.get(el)===w)continue;
      sizes.set(el,w);for(const t of el.children)if(t.matches('table'))schedule(t);
    }
  });
  function inspect(root){
    if(root.nodeType!==1)return;
    for(const el of [root,...root.querySelectorAll('button,a')]){
      if(el.matches('button,a')&&/^(删除|确认删除)$/.test(el.textContent.trim()))el.classList.add('delete-action');
    }
    const tables=root.matches('table')?[root]:[...root.querySelectorAll('table')];
    if(root.matches('thead,tbody,tr,td,th'))tables.push(root.closest('table'));
    for(const t of tables){
      if(!t||![...(t.tHead?.rows[0]||t.rows[0])?.cells||[]].some(c=>c.textContent.trim()==='操作'))continue;
      if(!known.has(t.parentElement)){known.add(t.parentElement);resize.observe(t.parentElement)}
      schedule(t);
    }
  }
  new MutationObserver(changes=>{
    for(const {addedNodes} of changes)for(const node of addedNodes)if(node.isConnected)inspect(node);
    if(pending.size)flush(); // 画出来之前就排好，行高不会先高后矮地跳一下
    if(openMenu&&!openMenu.more.isConnected)closeMenu();
  }).observe(document.body,{childList:true,subtree:true});
  inspect(document.body);
  document.addEventListener('pointerdown',e=>{if(openMenu&&!openMenu.menu.contains(e.target)&&!openMenu.more.contains(e.target))closeMenu()},true);
  document.addEventListener('focusin',e=>{if(openMenu&&!openMenu.menu.contains(e.target)&&openMenu.more!==e.target)closeMenu()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&openMenu){const b=openMenu.more;closeMenu();b.focus();e.preventDefault();e.stopPropagation()}},true);
  document.addEventListener('scroll',e=>{
    if(!openMenu||openMenu.menu.contains(e.target))return;
    // A queued scroll can arrive after pointerenter, with the trigger already in place.
    const {more,anchor}=openMenu,rect=more.getBoundingClientRect();
    if(!more.isConnected||rect.top!==anchor.top||rect.left!==anchor.left)closeMenu();
  },true);
})();
