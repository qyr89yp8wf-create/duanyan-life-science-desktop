const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const calmMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),span=(v,a,b)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
// 滚动时每帧只算一次
const onScroll=f=>{let q=0;const run=()=>{q=0;f(scrollY);};addEventListener('scroll',()=>{q||=requestAnimationFrame(run);},{passive:true});addEventListener('resize',run);run();};
onScroll(y=>$('.nav').classList.toggle('on',y>24));
// 认出电脑系统，主按钮直接给对应的安装包
const FILES='https://github.com/OkraBing/duanyan-desktop-ui/releases/download/v1.6.2/Duanyan-v1.6.2-';
const PACK={arm:['mac-arm64.dmg','下载 Mac 版'],intel:['mac-x64.dmg','下载 Mac 版'],win:['win-x64.exe','下载 Windows 版']};
async function detect(){
 const ua=navigator.userAgent,touch=navigator.maxTouchPoints>1;
 if(/Android|iPhone|iPad/.test(ua)||(/Macintosh/.test(ua)&&touch))return 'phone';
 if(/Windows/.test(ua))return 'win';
 if(!/Macintosh/.test(ua))return '';
 try{const v=await navigator.userAgentData?.getHighEntropyValues(['architecture']);if(v?.architecture==='x86')return 'intel';}catch{}
 return 'arm';
}
$$('[data-pack]').forEach(a=>a.href=FILES+PACK[a.dataset.pack][0]);
detect().then(os=>{
 const p=PACK[os];
 $$('[data-main]').forEach(a=>{const t=$('b',a)||a.lastChild;
  if(p){a.href=FILES+p[0];if(!a.dataset.short)t.textContent=p[1];}
  else{a.href='#download';t.textContent=os==='phone'?'复制本页链接':'选择安装包';}
  // 手机上装不了，主按钮改成复制链接，带回电脑打开
  if(os==='phone')a.onclick=async e=>{e.preventDefault();try{await navigator.clipboard.writeText(location.href.split('#')[0]);t.textContent='已复制';setTimeout(()=>t.textContent='复制本页链接',2000);}catch{t.textContent='请从地址栏复制';}};});
 $$('[data-for]').forEach(e=>{$('span',e).textContent={arm:'适用于 Apple 芯片的 Mac',intel:'适用于 Intel 芯片的 Mac',win:'适用于 Windows 10 和 11',phone:'请在电脑上打开本页下载'}[os]||'支持 macOS 和 Windows';});
 if(p){const row=$(`[data-pack=${os}]`)?.closest('.dl-row');if(row&&os!=='arm'||os==='arm'){row.classList.add('mine');$('b',row).insertAdjacentHTML('beforeend','<i class="tag" style="font-style:normal">当前系统</i>');}}
});
// 页签：左右方向键可切换
$$('[role=tablist]').forEach(list=>{
 const tabs=$$('[role=tab]',list),pick=(i,focus)=>{tabs.forEach((t,k)=>{const on=k===i;t.setAttribute('aria-selected',on);t.tabIndex=on?0:-1;const p=document.getElementById(t.getAttribute('aria-controls'));if(p&&!('cam' in list.dataset||'peek' in list.dataset))p.hidden=!on;});list.dispatchEvent(new CustomEvent('pick',{detail:i}));
  if(focus)tabs[i].focus({preventScroll:true});tabs[i].parentElement.scrollTo({left:tabs[i].offsetLeft-40,behavior:calmMotion?'auto':'smooth'});};
 list.pick=pick;
 tabs.forEach((t,i)=>{t.onclick=()=>pick(i);t.onkeydown=e=>{const d={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];if(d){e.preventDefault();pick((i+d+tabs.length)%tabs.length,true);}};});
});

// 客户端把登录页开在浏览器里：只显示这一屏，点按钮用 duanyan:// 回到客户端。
function showLogin(){
 const on=location.hash==='#login',box=$('#login');
 if(!box)return;
 box.hidden=!on;document.body.dataset.view=on?'login':'';
 if(on)scrollTo(0,0);
}
addEventListener('hashchange',showLogin);showLogin();
