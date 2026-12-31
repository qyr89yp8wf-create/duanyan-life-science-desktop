'use strict';
const fs=require('node:fs/promises');
const path=require('node:path');
const crypto=require('node:crypto');
// 这些扩展名一定按文本读；其余的先读一段，内容像文本就照样预览（html、py、yaml 这类都能看）。
const textTypes=new Set('md txt tsv csv fa fasta faa fna json log pdb xml bed gtf vcf fastq html htm js mjs cjs ts css py r sh yml yaml toml ini cfg conf sql svg srt gff gff3 sam nwk tree abi'.split(' '));
const binaryTypes=new Set('png jpg jpeg gif webp avif bmp tif tiff ico pdf zip gz tgz bz2 xz 7z rar dmg exe dll so dylib woff woff2 ttf otf mp3 mp4 mov avi mkv wav flac h5 h5ad hdf5 npy npz parquet pkl xlsx xls docx pptx class jar bin wasm'.split(' '));
// 控制字符太多就当成二进制，不把乱码摆给用户看。
function looksText(part){
  if(part.includes(0))return false;
  let odd=0;
  for(const b of part)if(b<9||b===11||b===12||(b>13&&b<32))odd++;
  return odd/Math.max(1,part.length)<0.02;
}
function within(root,file){
  const rel=path.relative(root,file);
  return !path.isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+path.sep);
}
async function resolveInside(root,rel){
  if(!root||typeof rel!=='string'||rel.length>8192)throw Error('请选择有效项目');
  const base=await fs.realpath(root);
  if(base!==root)throw Error('文件夹位置发生变化，请重新关联');
  let current=base;
  if(rel)for(const part of rel.split('/')){
    if(!part||part==='.'||part==='..'||/[\\:\0]/.test(part)||
      (process.platform==='win32'&&/[. ]$/.test(part)))throw Error('无效的项目路径');
    current=path.join(current,part);
    const info=await fs.lstat(current);
    if(info.isSymbolicLink())throw Error('不支持打开目录链接');
  }
  if(!within(base,await fs.realpath(current)))throw Error('超出项目目录');
  return current;
}
async function openLibrary(filename){
  let entries=[];
  try{entries=JSON.parse(await fs.readFile(filename,'utf8'))}
  catch(e){if(e.code!=='ENOENT')throw e}
  const roots=new Map(entries.map(r=>[r.id,r]));
  async function commit(){
    const temp=filename+'.tmp';
    await fs.writeFile(temp,JSON.stringify([...roots.values()]),{mode:0o600});
    await fs.rename(temp,filename);
  }
  async function resolve(id,rel=''){return resolveInside(roots.get(id)?.path,rel)}
  return {
    resolve,
    projects:()=>[...roots.values()],
    async choose(folder){
      const p=await fs.realpath(folder);
      if(!(await fs.stat(p)).isDirectory())throw Error('请选择文件夹');
      for(const item of roots.values())if(item.path===p)return item.id;
      const id=crypto.randomUUID();
      roots.set(id,{id,path:p,name:path.basename(p)||p});
      await commit();
      return id;
    },
    async forget(id){roots.delete(id);await commit();return true},
    async list(id,rel){
      const dir=await resolve(id,rel), rows=[];
      let limited=false;
      for await(const item of await fs.opendir(dir)){
        if(item.name.startsWith('.')||(!item.isDirectory()&&!item.isFile()))continue;
        if(rows.length>=2000){limited=true;break}
        try{
          const st=await fs.lstat(path.join(dir,item.name));
          if(st.isFile()||st.isDirectory())rows.push({name:item.name,folder:st.isDirectory(),size:st.isDirectory()?0:st.size,date:st.mtime.toLocaleString('zh-CN',{hour12:false})});
        }catch(e){if(!['ENOENT','EPERM','EACCES'].includes(e.code))throw e}
      }
      rows.sort((a,b)=>Number(b.folder)-Number(a.folder)||a.name.localeCompare(b.name,'zh-CN',{numeric:true}));
      return {rows,limited,path:dir};
    },
    async uploadChunk(id,rel,offset){
      if(!Number.isSafeInteger(offset)||offset<0)throw Error('无效的文件位置');
      const file=await resolve(id,rel);
      if(!(await fs.lstat(file)).isFile())throw Error('请选择普通文件');
      const fd=await fs.open(file,'r');
      try{
        const buf=Buffer.alloc(512*1024);
        const {bytesRead}=await fd.read(buf,0,buf.length,offset);
        return buf.toString('base64',0,bytesRead);
      }finally{await fd.close()}
    },
    async read(id,rel){
      const file=await resolve(id,rel),st=await fs.lstat(file);
      if(!st.isFile())throw Error('请选择普通文件');
      let body=null;
      const ext=path.extname(file).slice(1).toLowerCase();
      if(st.size&&!binaryTypes.has(ext)){
        const fd=await fs.open(file,'r');
        try{
          const b=Buffer.alloc(32768);
          const {bytesRead}=await fd.read(b,0,b.length,0);
          const part=b.subarray(0,bytesRead);
          if(textTypes.has(ext)?!part.includes(0):looksText(part))body=new TextDecoder().decode(part,{stream:st.size>bytesRead});
        }finally{await fd.close()}
      }
      return {name:path.basename(file),size:st.size,body,limited:st.size>32768};
    }
  };
}
module.exports={openLibrary,within};

