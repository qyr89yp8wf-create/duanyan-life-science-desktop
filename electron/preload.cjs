const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('desktopAPI',{
  mac:process.platform==='darwin',
  request:(action,id,rel,text)=>ipcRenderer.invoke('desktop',{action,id,rel,text}),
  onLogin:fn=>ipcRenderer.on('login',()=>fn()),
  onSaved:fn=>ipcRenderer.on('saved',(_event,name)=>fn(name))
});
