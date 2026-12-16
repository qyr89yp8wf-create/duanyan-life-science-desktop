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
 const authKey='desktop_login_v1';
 function signIn(){
   const dialog=document.createElement('dialog');
   dialog.id='desktop-login';dialog.setAttribute('aria-label','登录端砚');
   dialog.oncancel=e=>e.preventDefault();
   const mark=document.querySelector('.brand-mark svg')?.outerHTML||'';
   const icon=path=>'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';
   const arrow=icon('M4 12h16m-7-7 7 7-7 7');
   const shield=icon('M12 2 4 5v6c0 5 4 9 8 11 4-2 8-6 8-11V5z M9 12l2 2 4-5');
   dialog.append(loginArtwork());
   dialog.insertAdjacentHTML('beforeend','<main tabindex="-1" autofocus></main><footer>Desktop<span>2.0.7</span></footer>');
   const main=dialog.querySelector('main');
   const head='<div class="login-logo">'+mark+'<strong>端砚</strong><span>生命科学</span></div>';
   function start(){
     main.innerHTML=head+'<h1 class="login-slogan">探索<br>生命科学<em>新知</em></h1><button class="primary">'+shield+'去网页端登录'+arrow+'</button>';
     main.querySelector('button').onclick=authorize;
     main.focus({preventScroll:true});
   }
   function authorize(){
     main.innerHTML='<h1 class="login-auth">上海人工智能实验室<wbr>统一身份认证</h1><div class="login-account"><span>Z</span><div><b>ZHANG</b><small>zhang@example.com</small></div></div><button class="primary">确认登录'+arrow+'</button><button class="login-back">返回</button>';
     main.querySelector('.primary').focus();
     dialog.querySelector('.primary').onclick=()=>{
       LS.set(authKey,true);dialog.close();dialog.remove();go('chat');
     };
     main.querySelector('.login-back').onclick=start;
   }
   start();document.body.append(dialog);dialog.showModal();dialog.scrollTop=0;
 }
 if(!LS.get(authKey,navigator.webdriver&&localStorage.getItem('dy_keepTest')==='1'))signIn();
 document.addEventListener('click',e=>{
   const a=e.target.closest('[data-service]')?.dataset.service;
   if(a==='logout'){LS.set(authKey,false);signIn();return;}
 });
}
