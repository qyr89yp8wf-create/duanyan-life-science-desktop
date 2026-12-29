'use strict';
// 启动界面：盖在主界面上面的一层，主界面在底下载入，两边互不拖慢。
const {ipcMain,WebContentsView}=require('electron');
const path=require('node:path');
const page='duanyan://local/launch.html';
const later=(ms,value)=>new Promise(done=>setTimeout(()=>done(value),ms));
// 主界面里 logo 的位置、接着显示的是登录页还是首页。启动界面的 logo 会缩到这个位置，点阵也从同一姿态接着动。
const TARGET=`(()=>{const d=document.querySelector('#desktop-login[open]'),mark=d?d.querySelector('.login-logo svg'):document.querySelector('#side .brand-mark svg');const r=mark?.getBoundingClientRect(),name=!d&&document.querySelector('#side .brand-home')?.innerText.trim();return {scene:d?'login':document.querySelector('#view .rw-home')?'home':'page',x:r?.x||0,y:r?.y||0,w:r?.width||0,bare:!d&&!name}})()`;
const MATCH=at=>`document.querySelector(document.querySelector('#desktop-login[open]')?'#desktop-login .cell-field':'#app>.cell-field')?.match(${JSON.stringify(at)})`;
async function openLaunch(win,kind){
  const view=new WebContentsView({webPreferences:{preload:path.join(__dirname,'launch-preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false,backgroundThrottling:false}});
  const web=view.webContents,alive=()=>!web.isDestroyed()&&!win.isDestroyed();
  const run=(code,ms=3000)=>alive()?Promise.race([web.executeJavaScript(code).catch(()=>null),later(ms,null)]):Promise.resolve(null);
  const fit=()=>{if(alive()){const [width,height]=win.getContentSize();view.setBounds({x:0,y:0,width,height})}};
  let answer=null,slow=0;
  const reply=(event,action)=>{if(event.sender===web&&answer&&['retry','quit'].includes(action)){answer(action);answer=null}};
  const close=()=>{clearTimeout(slow);ipcMain.off('launch',reply);if(!win.isDestroyed()){win.off('resize',fit);win.contentView.removeChildView(view)}if(!web.isDestroyed())web.close()};
  view.setBackgroundColor('#00000000');
  web.on('will-navigate',event=>event.preventDefault());web.setWindowOpenHandler(()=>({action:'deny'}));
  win.contentView.addChildView(view);fit();win.on('resize',fit);ipcMain.on('launch',reply);
  try{await web.loadURL(page)}catch(err){close();throw err}
  const start=()=>{clearTimeout(slow);slow=setTimeout(()=>run('launch.slow()'),12000);return run('launch.start('+JSON.stringify(kind)+')')};
  return {
    start,close,
    step:n=>run('launch.step('+n+')'),
    // 出错时停在这一页，等用户选重试或退出。
    fail(message){clearTimeout(slow);run('launch.fail('+JSON.stringify(message)+')');web.focus();return new Promise(done=>{answer=done;win.once('closed',()=>done('closed'))})},
    async finish(main){
      clearTimeout(slow);
      const to=await main.executeJavaScript(TARGET).catch(()=>null);
      const at=await run('launch.finish('+JSON.stringify(to)+')',12000);
      if(at&&!main.isDestroyed())await main.executeJavaScript(MATCH(at)).catch(()=>{});
      await run('launch.leave()',1500);close();
      if(!main.isDestroyed())main.focus();
    }
  };
}
module.exports={openLaunch};
