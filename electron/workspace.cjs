const fs=require('node:fs/promises'),path=require('node:path');
const {app,dialog,shell}=require('electron');
const config=path.join(app.getPath('userData'),'storage.json');
// 记录损坏或缺少路径时回到默认位置，不影响启动。
function savedStorage(){
 try{const dir=JSON.parse(require('node:fs').readFileSync(config,'utf8')).storage;if(typeof dir==='string'&&path.isAbsolute(dir))return dir}catch{}
 return path.join(app.getPath('userData'),'Workspace');
}
const initial=savedStorage();
let storage=initial;
app.commandLine.appendSwitch('disk-cache-dir',path.join(storage,'.duanyan','Cache'));
async function folder(base,name){
 const dir=path.join(base,name);
 await fs.mkdir(dir,{recursive:true});
 if((await fs.lstat(dir)).isSymbolicLink())throw Error('不支持链接目录');
 return fs.realpath(dir);
}
async function setup(base){
 const dir=await folder(base,'默认项目');
 await folder(base,'Skills');
 return {id:'workspace',name:'默认项目',path:dir,storage:base,restart:base!==initial};
}
async function read(dir){
 const file=path.join(dir,'SKILL.md');
 const stat=await fs.lstat(file);
 if(!stat.isFile()||stat.size>524288)throw Error('需要 512 KB 以内的 SKILL.md');
 return fs.readFile(file,'utf8');
}
async function manage(win,action,id,text){
 if(action==='workspace')return setup(storage);
 if(action==='storage'){
  const dest=(await dialog.showOpenDialog(win,{properties:['openDirectory','createDirectory']})).filePaths[0];
  if(!dest)return null;
  const info=await setup(await fs.realpath(dest));
  await fs.writeFile(config+'.tmp',JSON.stringify(info));
  await fs.rename(config+'.tmp',config);
  storage=info.storage;return info;
 }
 const root=await folder(storage,'Skills');
 const valid=s=>s&&!s.startsWith('.')&&!/[\\/:]/.test(s)&&s.trim()===s;
 if(action==='skillList'){
  const items=[],invalid=[];
  for(const d of await fs.readdir(root,{withFileTypes:true})){
   if(!d.isDirectory()||!valid(d.name))continue;
   const dir=path.join(root,d.name);
   try{items.push({id:d.name,head:(await read(dir)).slice(0,2048),stamp:String((await fs.stat(path.join(dir,'SKILL.md'))).mtimeMs)})}catch(e){invalid.push({id:d.name,reason:e.code==='ENOENT'?'缺少 SKILL.md':e.code?'无法读取':e.message})}
  }
  return {root,items,invalid};
 }
 if(action==='skillInstall'){
  const src=(await dialog.showOpenDialog(win,{title:'确认要导入 SKILL.md 的文件夹',defaultPath:text,properties:['openDirectory']})).filePaths[0];
  if(!src)throw Error('已取消');
  id=path.basename(src);
  if(!valid(id))throw Error('文件夹名称不可用');
  const body=await read(src).catch(e=>{throw e.code==='ENOENT'?Error('所选文件夹中缺少 SKILL.md'):e}),dest=path.join(root,id);
  if(await fs.realpath(src)===dest)return id;
  await fs.mkdir(dest).catch(e=>{throw e.code==='EEXIST'?Error('已有同名技能「'+id+'」，请先卸载'):e});
  try{await fs.writeFile(path.join(dest,'SKILL.md'),body,{flag:'wx'})}
  catch(e){await fs.rm(path.join(dest,'SKILL.md'),{force:true}).catch(()=>{});await fs.rmdir(dest).catch(()=>{});throw e}
  return id;
 }
 if(id&&!valid(id))throw Error('无效的技能名称');
 const dir=id?path.join(root,id):root;
 if(!(await fs.lstat(dir)).isDirectory())throw Error('无效目录');
 if(action==='skillOpen'){const error=await shell.openPath(dir);if(error)throw Error('打开失败');return true}
 if(!id)throw Error('未选择技能');
 if(action==='skillRead')return read(dir);
 if(action==='skillRemove'&&text===root){
  const trash=await folder(root,'.removed');
  await fs.rename(dir,path.join(trash,id+'-'+Date.now()));return true;
 }
 throw Error('请刷新技能目录');
}
module.exports={manage};
