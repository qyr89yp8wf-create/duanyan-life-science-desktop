// 排版检查：在页面里运行，返回发现的问题。每条规则对应一类真实出过的错。
window.auditLayout=()=>{
 const out=[],root=document.querySelector('dialog[open]')||document.body,seen=new Set();
 const add=(rule,el,note='')=>{
  const name=el.tagName.toLowerCase()+[...el.classList].slice(0,3).map(c=>'.'+c).join(''),key=rule+name;
  if(seen.has(key))return;seen.add(key);out.push(rule+'｜'+name+'｜'+(el.innerText||el.getAttribute('aria-label')||'').trim().replace(/\s+/g,' ').slice(0,26)+(note?'｜'+note:''));
 };
 const box=el=>el.getBoundingClientRect();
 const shown=el=>{const b=box(el);return b.width>0&&b.height>0&&el.checkVisibility({opacityProperty:true,visibilityProperty:true})&&b.right>0&&b.left<innerWidth};
 // 被外层滚动区裁掉的部分不算
 const inView=el=>{const b=box(el);let p=el.parentElement;while(p&&p!==document.body){const c=getComputedStyle(p);if(/auto|scroll|hidden|clip/.test(c.overflowX+c.overflowY)){const q=box(p);if(b.bottom<=q.top+1||b.top>=q.bottom-1||b.right<=q.left+1||b.left>=q.right-1)return false}p=p.parentElement}return true};
 const textRaw=el=>{const r=document.createRange();r.selectNodeContents(el);return r.getBoundingClientRect()};
 // 文字真正露出来的范围：省略、裁切之后的
 const textBox=el=>{let {left,right,top,bottom}=textRaw(el),p=el;while(p&&p!==document.body){const c=getComputedStyle(p);if(c.overflowX!=='visible'||c.overflowY!=='visible'){const q=box(p);left=Math.max(left,q.left);right=Math.min(right,q.right);top=Math.max(top,q.top);bottom=Math.min(bottom,q.bottom)}p=p.parentElement}return {left,right,top,bottom,width:right-left,height:bottom-top}};
 const all=[...root.querySelectorAll('*')].filter(e=>!e.closest('svg,canvas,script,style,template,[aria-hidden=true]')&&shown(e));
 // 1 页面横向溢出
 const de=document.scrollingElement;if(de.scrollWidth>innerWidth+1)add('页面横向溢出',de);
 for(const el of all){
  const cs=getComputedStyle(el),b=box(el),own=[...el.childNodes].filter(n=>n.nodeType===3&&n.data.trim()).map(n=>n.data.trim()).join('');
  // 2 文字挤成竖排
  if(own.length>=4&&/[\u4e00-\u9fff]/.test(own)&&cs.writingMode==='horizontal-tb'&&inView(el)){const t=textRaw(el),f=parseFloat(cs.fontSize);if(t.width<f*2.2&&t.height>f*3.2||t.width<f*3.4&&t.height>f*7)add('文字挤成竖排',el)}
  // 3 勾选框、单选框变形
  if(el.matches('input[type=checkbox],input[type=radio]')&&!el.matches('[role=switch]')){if(Math.abs(b.width-b.height)>1||b.width<12)add('勾选框变形',el,Math.round(b.width)+'×'+Math.round(b.height));if(el.type==='checkbox'&&parseFloat(cs.borderRadius)>=b.width/2-1)add('勾选框像单选',el)}
  // 4 程序内部的值漏到界面上
  if(/\b(undefined|NaN|null|Infinity)\b|\[object |Invalid Date/.test(own)&&!el.closest('pre,code,.cot'))add('漏出内部值',el);
  // 5 文字被裁掉，又没有省略号
  if(own&&b.width>4&&b.height>4&&(cs.overflowX==='hidden'||cs.overflowX==='clip')&&el.scrollWidth>el.clientWidth+2&&cs.textOverflow!=='ellipsis'&&!el.closest('textarea,input,select'))add('文字被裁掉',el);
  if(own&&cs.textOverflow==='ellipsis'&&cs.overflowX==='hidden'&&el.scrollWidth>el.clientWidth+2&&el.clientWidth<parseFloat(cs.fontSize)*2.5)add('省略后看不出内容',el,el.clientWidth+'px');
  // 6 按钮没有名称、按钮太小
  if(el.matches('button,a[href],[role=button]')&&inView(el)){if(!(el.innerText.trim()||el.getAttribute('aria-label')||el.title||el.dataset.tooltip))add('按钮没有名称',el);if(b.height<17||b.width<17)add('按钮太小',el,Math.round(b.width)+'×'+Math.round(b.height))}
  // 7 控件贴着圆角框的边
  if(el.matches('input:not([type=hidden]),button,label')&&inView(el)){let p=el.parentElement;for(let i=0;i<4&&p;i++,p=p.parentElement){const pc=getComputedStyle(p),q=box(p);if(parseFloat(pc.borderTopLeftRadius)>=12&&parseFloat(pc.borderTopLeftRadius)<100&&(pc.boxShadow!=='none'||pc.backgroundColor!=='rgba(0, 0, 0, 0)')){if(b.width<q.width*.6&&b.height<q.height*.6&&(b.left-q.left<5&&b.top-q.top<12))add('控件贴着框角',el);break}}}
 }
 // 8 表格：同一行里各列上下没对齐，或行高忽大忽小
 for(const t of root.querySelectorAll('table')){
  if(!shown(t)||t.closest('.md-view,.sheet-box,.watch-report'))continue;
  const rows=[...t.tBodies].flatMap(b=>[...b.rows]).filter(r=>shown(r)&&inView(r)).slice(0,30);
  for(const r of rows){
   if(getComputedStyle(r).display!=='table-row')continue; // 窄屏改成上下两层的行，不按单行量
   const mids=[...r.cells].filter(c=>shown(c)&&c.innerText.trim()).map(c=>{
    const parts=[...c.querySelectorAll('*')].filter(e=>shown(e)&&!e.closest('[popover]')&&getComputedStyle(e).position!=='absolute'&&[...e.childNodes].some(n=>n.nodeType===3&&n.data.trim())).map(textBox);
    if([...c.childNodes].some(n=>n.nodeType===3&&n.data.trim()))parts.push(textBox(c));
    if(!parts.length)return null;const top=Math.min(...parts.map(x=>x.top)),bot=Math.max(...parts.map(x=>x.bottom));return {top,mid:(top+bot)/2}}).filter(Boolean);
   if(mids.length<2)continue;
   const spread=k=>Math.max(...mids.map(m=>m[k]))-Math.min(...mids.map(m=>m[k]));
   if(Math.min(spread('mid'),spread('top'))>9)add('表格一行没对齐',t,Math.round(Math.min(spread('mid'),spread('top')))+'px');
  }
  if(rows.length>=4){const n=rows[0].cells.length;for(let i=0;i<n;i++)if(rows.every(r=>/^[—–-]?$/.test(r.cells[i]?.innerText.trim()||''))&&shown(rows[0].cells[i])&&!rows[0].cells[i].querySelector('input,button,svg'))add('整列都是空的',t,'第 '+(i+1)+' 列')}
 }
 // 固定在一侧的列盖住了别的列
 for(const c of all.filter(e=>/^T[DH]$/.test(e.tagName)&&getComputedStyle(e).position==='sticky'&&getComputedStyle(e).right==='0px'&&inView(e))){const hid=[...c.parentElement.cells].filter(x=>x!==c&&[...x.querySelectorAll('*'),x].some(e=>[...e.childNodes].some(n=>n.nodeType===3&&n.data.trim())&&shown(e)&&textBox(e).right>box(c).left+3));if(hid.length)add('固定列盖住内容',c,'盖住 '+hid.length+' 列')}
 // 单元格里的文字冲出自己的列
 for(const c of all.filter(e=>/^T[DH]$/.test(e.tagName)&&inView(e)))for(const e of [c,...c.querySelectorAll('*')])if([...e.childNodes].some(n=>n.nodeType===3&&n.data.trim())&&shown(e)&&textBox(e).right>box(c).right+1)add('文字超出单元格',e);
 // 卡片里的标题应当靠左，居中说明排版散开了
 for(const c of root.querySelectorAll('.rd-plan,.expert-card')){const t=c.querySelector('.rd-title,strong');if(shown(c)&&t&&textBox(t).left-box(c).left>110)add('卡片内容没有靠左',c,Math.round(textBox(t).left-box(c).left)+'px')}
 // 同一排卡片，底部那一行高低不齐
 for(const g of root.querySelectorAll('.rd-plan-grid,.quick-cards,.start-cards')){const rows={};for(const k of g.children)if(shown(k)&&k.lastElementChild)(rows[Math.round(box(k).top)]??=[]).push(box(k).bottom-box(k.lastElementChild).bottom+'|'+box(k.lastElementChild).height);for(const r of Object.values(rows)){const v=r.map(x=>x.split('|').map(Number));for(const i of [0,1]){const n=v.map(x=>x[i]);if(Math.max(...n)-Math.min(...n)>3)add('同排卡片底部不齐',g,n.map(Math.round).join('/'))}}}
 // 9 文字互相重叠
 const leaf=all.filter(e=>[...e.childNodes].some(n=>n.nodeType===3&&n.data.trim())&&!e.closest('.dock-grip,[popover],#menu')&&inView(e)).slice(0,700).map(e=>({e,b:textBox(e),f:!!e.closest('.dock-bar,.dock-file-head,.to-end,.rw-head,.v2-drop,.login-logo')}));
 for(let i=0;i<leaf.length;i++)for(let j=i+1;j<leaf.length;j++){
  const A=leaf[i],B=leaf[j];if(A.e.contains(B.e)||B.e.contains(A.e))continue;
  let w=Math.min(A.b.right,B.b.right)-Math.max(A.b.left,B.b.left),h=Math.min(A.b.bottom,B.b.bottom)-Math.max(A.b.top,B.b.top);
  if(w>4&&h>7&&(getComputedStyle(A.e).display==='inline'||getComputedStyle(B.e).display==='inline')){let hit=false;for(const p of A.e.getClientRects())for(const q of B.e.getClientRects())if(Math.min(p.right,q.right)-Math.max(p.left,q.left)>4&&Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top)>9)hit=true;if(!hit)w=0}
  if(w>4&&h>7){const x=Math.max(A.b.left,B.b.left)+w/2,y=Math.max(A.b.top,B.b.top)+h/2;if(y<0||y>innerHeight)continue;const top=document.elementFromPoint(x,y);if(!top)continue;
   // 上面那层有底色把下面盖住的（固定表头、悬浮按钮）不算
   let p=top,solid=false;while(p&&!(p.contains(A.e)&&p.contains(B.e))){const c=getComputedStyle(p).backgroundColor;if(!/, 0\)$|transparent/.test(c))solid=true;p=p.parentElement}
   if(!solid)add('文字重叠',A.e,'和「'+B.e.innerText.trim().slice(0,12)+'」')}
 }
 // 10 上下两张卡片贴在一起
 const panel=e=>{const c=getComputedStyle(e),b=box(e);return b.width>240&&b.height>44&&parseFloat(c.borderTopLeftRadius)>=12&&parseFloat(c.borderTopLeftRadius)<100&&(c.boxShadow!=='none'||!/, 0\)$/.test(c.backgroundColor))};
 for(const el of all)if(panel(el)){const n=el.nextElementSibling;if(n&&shown(n)&&panel(n)){const g=box(n).top-box(el).bottom;if(g>-2&&g<6&&box(n).left<box(el).right)add('两张卡片贴在一起',el,Math.round(g)+'px')}}
 // 11 小圆点压着文字
 for(const d of root.querySelectorAll('.desk-chat-dot,[class*=unread-dot],.history-unread')){if(!shown(d))continue;const n=d.nextElementSibling;if(n&&n.innerText?.trim()){const g=textBox(n).left-box(d).right;if(g<3&&g>-20&&Math.abs(box(n).top-box(d).top)<30)add('圆点压着文字',d,Math.round(g)+'px')}}
 // 菜单、弹窗超出窗口
 for(const m of document.querySelectorAll('dialog[open]:not(#desktop-login),#menu:not([hidden]),:popover-open')){const b=box(m);if(b.width&&(b.left<-1||b.right>innerWidth+1||b.top<-1||b.bottom>innerHeight+1))add('弹层超出窗口',m,[b.left,b.top,b.right,b.bottom].map(Math.round).join())}
 return out;
};
