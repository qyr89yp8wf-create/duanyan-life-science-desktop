{
 // The desktop prototype stores mock remote objects separately from the conversation index.
 function objectRequest(mode,fn){
   return new Promise((resolve,reject)=>{
     const open=indexedDB.open('duanyan-uploads',1);
     open.onupgradeneeded=()=>open.result.createObjectStore('files');
     open.onerror=()=>reject(open.error);
     open.onsuccess=()=>{
       const db=open.result,tx=db.transaction('files',mode),request=fn(tx.objectStore('files'));
       tx.oncomplete=()=>{db.close();resolve(request.result)};
       tx.onabort=()=>{db.close();reject(tx.error)};
     };
   });
 }
 window.desktopUploads={
   put:(id,file)=>objectRequest('readwrite',store=>store.put(file,id)),
   get:id=>objectRequest('readonly',store=>store.get(id)),
   remove:id=>objectRequest('readwrite',store=>store.delete(id))
 };
 const authKey='desktop_login_v1',loginPage='https://okrabing.github.io/duanyan-desktop-ui/#login';
 const legalLinks='<a href="https://sso.openxlab.org.cn/protocol/service" target="_blank" rel="noopener">《用户协议》</a>和<a href="https://sso.openxlab.org.cn/protocol/privacy" target="_blank" rel="noopener">《隐私政策》</a>';
 window.legalLinks=()=>legalLinks;
 let returned=()=>{};
 window.desktopAPI?.onLogin?.(()=>returned());
 function closeLogin(dialog){dialog.querySelector('canvas')?.destroy?.();dialog.remove();}
 function signIn(){
   // 直接打开某一页时先登录，登录完回到那一页，不要一律丢到新对话
   const wanted=(location.hash.slice(1)||'').replace(/[^\w-]/g,'');
   const dialog=document.createElement('dialog');
   dialog.id='desktop-login';dialog.setAttribute('aria-label','登录端砚');
   dialog.oncancel=e=>e.preventDefault();
   // 用户还没操作过页面时，浏览器会忽略上面这句，按 Esc 就能关掉登录。没登录就重新打开。
   dialog.onkeydown=e=>{if(e.key==='Escape')e.preventDefault()};
   dialog.onclose=()=>{if(dialog.isConnected&&!LS.get(authKey,false))dialog.showModal()};
   const mark=document.querySelector('.brand-mark svg')?.outerHTML||'';
   const icon=path=>'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';
   const arrow=icon('M4 12h16m-7-7 7 7-7 7');
   const shield=icon('M12 2 4 5v6c0 5 4 9 8 11 4-2 8-6 8-11V5z M9 12l2 2 4-5');
   dialog.append(cellField('login'));
   dialog.insertAdjacentHTML('beforeend','<main tabindex="-1" autofocus></main><footer>Desktop<span>v1.6.9</span></footer>');
   const main=dialog.querySelector('main');
   const head='<div class="login-logo">'+mark+'<strong>端砚</strong><span>生命科学</span></div>';
   function start(){
     main.innerHTML=head+'<h1 class="login-slogan">探索生命科学新知</h1><button class="primary">'+shield+'前往网页端登录'+arrow+'</button><p class="login-legal">登录即表示你已阅读并同意'+legalLinks+'</p>';
     main.querySelector('button').onclick=authorize;
     main.focus({preventScroll:true});
   }
   // 授权在下载页完成：客户端打开网页并等待，网页授权后用 duanyan://login 唤起客户端，再由用户确认账号。
   const openSite=async()=>{
     if(!window.desktopAPI?.request){window.open(loginPage,'_blank','noopener');return;}
     const result=await window.desktopAPI.request('login','','','').catch(()=>({error:true})),tip=main.querySelector('.login-tip');
     if(tip)tip.textContent=result?.error?'登录页未能打开，请检查默认浏览器设置后点击「重新打开登录页」。':openedTip;
   };
   const openedTip='登录页已在浏览器中打开。授权后将自动返回此处；如未跳转，请点击「我已完成授权」。';
   function authorize(){
     main.innerHTML=head+'<h1 class="login-auth">在浏览器中完成登录</h1><p class="login-tip">'+openedTip+'</p><button class="primary">我已完成授权'+arrow+'</button><div class="login-links"><button class="login-back" data-reopen>重新打开登录页</button><button class="login-back" data-back>返回</button></div>';
     main.querySelector('.primary').onclick=confirm;
     main.querySelector('[data-reopen]').onclick=openSite;
     main.querySelector('[data-back]').onclick=start;
     openSite();
     main.querySelector('.primary').focus();
   }
   function confirm(){
     main.innerHTML=head+'<h1 class="login-auth">确认登录</h1><div class="login-account"><span>Z</span><div><b>ZHANG</b><small>zhang@example.com</small></div></div><button class="primary">进入端砚'+arrow+'</button><div class="login-links"><button class="login-back">切换账号</button></div>';
     main.querySelector('.primary').onclick=()=>{
       LS.set(authKey,true);dialog.close();closeLogin(dialog);
       go(wanted&&wanted!=='login'&&typeof V[wanted]==='function'?wanted:'chat');
     };
     main.querySelector('.login-back').onclick=authorize;
     main.querySelector('.primary').focus();
   }
   returned=()=>{if(dialog.open)confirm()};
   start();document.body.append(dialog);dialog.showModal();dialog.scrollTop=0;
 }
 if(!LS.get(authKey,navigator.webdriver&&localStorage.getItem('dy_keepTest')==='1'))signIn();
 document.addEventListener('click',e=>{
   const a=e.target.closest('[data-service]')?.dataset.service;
   if(a==='logout'){LS.set(authKey,false);signIn();return;}
 });
 window.addEventListener('storage',e=>{
   if(e.key!=='dy_'+authKey)return;
   const on=e.newValue==='true';
   if(!on&&!document.getElementById('desktop-login'))signIn();
   const shown=document.getElementById('desktop-login');if(on&&shown)closeLogin(shown);
 });
}
