'use strict';
const {app,BrowserWindow,dialog,ipcMain,Menu,net,protocol,shell,session}=require('electron');
const path=require('node:path');
const fs=require('node:fs/promises');
const {pathToFileURL}=require('node:url');
const {openLibrary,within}=require('./library.cjs');
const home='duanyan://local/index.html';
const loginPage='https://okrabing.github.io/duanyan-desktop-ui/#login';
const isMac=process.platform==='darwin';
const testing=!app.isPackaged&&process.env.DUANYAN_TEST_DIR;
if(testing)app.setPath('userData',testing);
// 应用改名后沿用原来的数据目录，升级不丢记录；命令行另外指定目录时以命令行为准。
else if(!app.commandLine.hasSwitch('user-data-dir'))app.setPath('userData',path.join(app.getPath('appData'),'Duanyan MVP'));
protocol.registerSchemesAsPrivileged([{scheme:'duanyan',privileges:{secure:true,standard:true,supportFetchAPI:true}}]);
const {manage}=require('./workspace.cjs');
let win,db,lastSaved='',busy=false;
function saved(file){
  lastSaved=file;
  if(win&&!win.isDestroyed())win.webContents.send('saved',path.basename(file));
}
// 网页授权完成后用 duanyan://login 唤起客户端。链接只把登录窗口带到确认账号这一步，不携带也不接受任何凭据。
const isLogin=url=>/^duanyan:\/\/login\/?(?:[?#]|$)/i.test(url||'');
function focusWindow(){if(win){if(win.isMinimized())win.restore();win.show();win.focus()}}
function returnFromLogin(url){
  if(!isLogin(url))return;
  focusWindow();
  if(win&&!win.isDestroyed())win.webContents.send('login');
}
function isApp(url){return url.split('#')[0]===home}
async function handle({action,id,rel,text}){
  if([action,id,rel,text].some(x=>typeof x!=='string'))throw Error('无效的请求');
  if(action==='workspace'||action==='storage'||action.startsWith('skill'))return manage(win,action,id,text);
  if(action==='login'){if(!testing)await shell.openExternal(loginPage);return true}
  if(action==='checkUpdate')return {status:'unconfigured'};
  if(id==='workspace'&&['uploadChunk','list','read','show','save'].includes(action))id=await db.choose((await manage(win,'workspace')).path);
  switch(action){
    case 'projects':return db.projects();
    case 'choose':{
      const dir=testing?path.join(testing,'测试项目'):(await dialog.showOpenDialog(win,{title:'选择研究项目文件夹',properties:['openDirectory','createDirectory']})).filePaths[0];
      return dir?db.choose(dir):null;
    }
    case 'forget':return db.forget(id);
    case 'list':return db.list(id,rel);
    case 'uploadChunk':return db.uploadChunk(id,rel,Number(text));
    case 'read':return db.read(id,rel);
    case 'show':{
      const dir=await db.resolve(id,rel);
      if(!(await fs.stat(dir)).isDirectory())throw Error('请选择文件夹');
      shell.showItemInFolder(dir);
      return true;
    }
    case 'locate':if(!lastSaved)throw Error('尚未保存文件');
      await fs.access(lastSaved);shell.showItemInFolder(lastSaved);return true;
    case 'save':{
      const base=id?await db.resolve(id).catch(()=>app.getPath('documents')):app.getPath('documents');
      const dest=testing?path.join(testing,'export.txt'):(await dialog.showSaveDialog(win,{
        title:'另存对话正文',defaultPath:path.join(base,'科研对话-'+Date.now()+'.txt'),filters:[{name:'文本文件',extensions:['txt']}]
      })).filePath;
      if(!dest)return null;
      if(!/\.txt$/i.test(dest))throw Error('请保存为 TXT 文本文件');
      await fs.writeFile(dest,'\uFEFF'+text,'utf8');lastSaved=dest;
      return path.basename(dest);
    }
    default:throw Error('不支持的操作');
  }
}
function configure(){
  const site=path.join(app.getAppPath(),'dist','www');
  protocol.handle('duanyan',request=>{
    const u=new URL(request.url);
    let file;
    try{file=path.resolve(site,'.'+decodeURIComponent(u.pathname))}catch{return new Response(null,{status:400})}
    if(u.host!=='local'||!within(site,file))return new Response(null,{status:403});
    return net.fetch(pathToFileURL(file).href);
  });
  // 只允许写剪贴板（复制按钮要用），读取剪贴板和其他权限一律拒绝。
  const allowed=permission=>permission==='clipboard-sanitized-write';
  session.defaultSession.setPermissionRequestHandler((_web,permission,callback)=>callback(allowed(permission)));
  session.defaultSession.setPermissionCheckHandler((_web,permission)=>allowed(permission));
  session.defaultSession.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*']},(_d,done)=>done({cancel:true}));
  session.defaultSession.on('will-download',(event,item,sender)=>{
    if(sender!==win?.webContents||!isApp(sender.getURL())||!(/^(blob:|duanyan:|data:)/.test(item.getURL()))){event.preventDefault();return}
    item.once('done',(_e,state)=>{if(state==='completed')saved(item.getSavePath())});
  });
  ipcMain.handle('desktop',async(e,msg)=>{
    if(e.sender!==win?.webContents||e.senderFrame!==e.sender.mainFrame||!isApp(e.senderFrame.url))return {error:'来源无效'};
    const modal=['choose','save','forget','storage','skillInstall','skillRemove'].includes(msg.action);
    if(modal&&busy)return {error:'请先完成当前操作'};
    if(modal)busy=true;
    try{return {value:await handle(msg)}}catch(err){
      return {error:err.code?'无法访问，请检查文件路径和读写权限。':err.message};
    }finally{if(modal)busy=false}
  });
  Menu.setApplicationMenu(isMac?Menu.buildFromTemplate([{role:'appMenu'},{role:'editMenu'},{role:'windowMenu'}]):null);
}
async function openWindow(){
  win=new BrowserWindow({show:false,width:1380,height:890,minWidth:840,minHeight:580,title:'端砚 · 生命科学',
    // 不要系统标题栏（里面有图标和名字），只留窗口按钮，按钮下面透出页面底色
    titleBarStyle:'hidden',trafficLightPosition:{x:18,y:8},...(!isMac&&{titleBarOverlay:{color:'#00000000',symbolColor:'#0b1a2e',height:28}}),
    webPreferences:{
    preload:path.join(__dirname,'preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true,webviewTag:false
  }});
  win.webContents.on('will-navigate',(event,url)=>{if(!isApp(url))event.preventDefault()});
  win.webContents.setWindowOpenHandler(({url})=>{
    if(/^https:\/\//i.test(url)&&!testing){
      dialog.showMessageBox(win,{message:'在默认浏览器中打开外部链接？',detail:url,buttons:['取消','打开'],defaultId:0,cancelId:0}).then(({response})=>{if(response===1)shell.openExternal(url)});
    }
    return {action:'deny'};
  });
  win.on('closed',()=>{win=null});
  await win.loadURL(home);
  if(testing){await require('../test/check-window.cjs')(win,testing);app.exit(0)}
  else win.show();
}
if(!app.requestSingleInstanceLock())app.quit();
else{
  if(app.isPackaged)app.setAsDefaultProtocolClient('duanyan');
  app.on('open-url',(event,url)=>{event.preventDefault();returnFromLogin(url)});
  app.on('second-instance',(_event,argv)=>{focusWindow();returnFromLogin(argv.find(isLogin))});
  app.on('window-all-closed',()=>{if(!isMac)app.quit()});
  app.whenReady().then(async()=>{
    if(isMac&&!app.isPackaged)app.dock?.setIcon(path.join(__dirname,'../desktop/logo.png')); // 从源码运行时也用端砚图标
    db=await openLibrary(path.join(app.getPath('userData'),'projects.json'));
    configure();
    await openWindow();
    app.on('activate',()=>{if(!win)openWindow()});
  }).catch(err=>{console.error(err);if(!testing)dialog.showErrorBox('端砚启动失败',err.message);app.exit(1)});
}
