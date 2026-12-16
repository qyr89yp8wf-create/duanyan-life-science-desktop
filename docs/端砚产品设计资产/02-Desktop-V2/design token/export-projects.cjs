// Export the exact SVGs from the built desktop project picker.
const fs=require('node:fs'),path=require('node:path');
const glyphs=require('./icons.cjs'),symbols=require('./project-icons.json');
const dir=path.join(__dirname,'project-icons');fs.mkdirSync(dir,{recursive:true});
const sections=['通用','数据分析','人工智能与计算','生命科学'];
const html=symbols.map(([name,id,d],i)=>{
 if(d)glyphs.icons[id]={id,body:'<path d="'+d+'"/>'};
 const icon=glyphs.svg(id,glyphs.tokens.sizes.heading);
 fs.writeFileSync(path.join(dir,id+'.svg'),icon);
 return (i%9===0?'<h2>'+sections[i/9]+'</h2>':'')+'<a href="'+id+'.svg">'+icon+name+'</a>';
}).join('');
fs.writeFileSync(path.join(dir,'index.html'),'<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>项目图标</title><style>body{max-width:1040px;margin:48px auto;color:#192f4e;font:14px/1.6 "Microsoft YaHei",sans-serif}main{display:grid;grid-template-columns:repeat(9,1fr);gap:6px}h2{grid-column:1/-1;font-size:16px;border-bottom:1px solid #dbe2ec;padding-bottom:8px}a{display:grid;justify-items:center;gap:12px;padding:12px 2px;color:inherit;text-decoration:none}a:hover{background:#e9eff7}p{color:#526682}@media(max-width:740px){main{grid-template-columns:repeat(3,1fr)}}</style><h1>项目图标 · 36</h1><p>24 × 24　·　描边 1.8　·　圆端点、圆连接　·　侧栏 16 px　·　选择器 18 px</p><main>'+html+'</main></html>');
