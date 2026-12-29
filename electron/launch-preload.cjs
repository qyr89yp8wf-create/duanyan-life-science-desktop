const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('launchHost',action=>ipcRenderer.send('launch',action));
