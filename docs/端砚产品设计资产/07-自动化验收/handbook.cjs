'use strict';
const fs = require('node:fs'), path = require('node:path');
const root = path.resolve(__dirname,'..');
const md = require('../02-Desktop-V2/assets/vendor/markdown-it/markdown-it.min.js')({html:false});
const pages = [
  ['总览','README.md'],
  ['需求基线','01-PRD/README.md'],
  ['产品需求全文','01-PRD/端砚生命科学工作台-产品需求文档-Desktop-V2.md'],
  ['原型源码','02-Desktop-V2/README.md'],
  ['Design Token','03-Design-Token/README.md'],
  ['变量映射','03-Design-Token/使用映射.md'],
  ['组件规范','04-组件规范/README.md'],
  ['交互规范','05-交互规范/README.md'],
  ['视觉基准','06-视觉基准/README.md'],
  ['还原参数','06-视觉基准/还原规范.md'],
  ['自动化验收','07-自动化验收/README.md'],
  ['验收矩阵','07-自动化验收/验收矩阵.md'],
  ['本次检查报告','07-自动化验收/validation/report.md']
];
const nav = pages.map(([t],i)=>'<a href="#p'+i+'"><small>'+String(i+1).padStart(2,'0')+'</small>'+t+'</a>').join('');
const sections = pages.map(([label,file],i)=>{
  const source = fs.readFileSync(path.join(root,file),'utf8');
  let html = md.render(source).replace(/(href|src)="([^"]+)"/g,(all,attr,url)=>{
    if (/^(https?:|#|mailto:)/.test(url)) return all;
    const p = path.posix.normalize(path.posix.join(path.posix.dirname(file),decodeURI(url)));
    const j = pages.findIndex(page=>page[1]===p);
    return attr+'="'+(j>=0?'#p'+j:encodeURI(p))+'"';
  });
  if (i===0) html=html.replace(/<h1>.*?<\/h1>/,'<h1>端砚产品设计资产</h1>')+
  '<h2>核心视图</h2><div class="gallery">'+[['home','新建对话'],['split','结果分屏'],['workbench','工作台'],['skill-list','技能管理']].map(([id,t])=>'<a href="06-视觉基准/baseline/'+id+'.png"><img src="06-视觉基准/baseline/'+id+'.png" alt="'+t+'">'+t+'</a>').join('')+'</div>';
  return '<article id="p'+i+'" hidden><div class="crumb">端砚　/　Desktop V2　/　'+label+'<a href="'+encodeURI(file)+'">打开 Markdown ↗</a></div>'+html+'</article>';
}).join('\n');
const shell=fs.readFileSync(path.join(__dirname,'handbook.template'),'utf8');
fs.writeFileSync(path.join(root,'index.html'),shell.replace('<!--NAV-->',()=>nav).replace('<!--PAGES-->',()=>sections));
