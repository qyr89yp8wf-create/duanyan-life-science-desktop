'use strict';
const fs=require('node:fs'),path=require('node:path');
const {library,tokens,svg,css}=require('./icons.cjs');
const root=__dirname,put=(f,s)=>fs.writeFileSync(path.join(root,f),s);
for(const dir of ['icons','native','brand','screens'])fs.mkdirSync(path.join(root,dir),{recursive:true});
put('icon.tokens.css',css());
const items=library.map(({id,name,group,src})=>{
 const context=[...new Set(src.flatMap(r=>r.refs.map(ref=>ref.split(':')[0])))].join(' · ')||group;
 const shape=svg(id,24);
 put('icons/'+id+'.svg',shape+'\n');
 return {id,name,group,context,svg:shape};
});
const native=[
 ['sidebar','切换侧栏','M5 6h14v12H5zM10 6v12'],
 ['minimize','最小化','M7 12h10'],
 ['maximize','最大化','M7 7h10v10H7z'],
 ['restore','还原','M7 9h8v8H7zM9 8V7h8v8h-1'],
 ['close','关闭','M7 7l10 10M7 17 17 7']
];
for(const [id,name,d] of native)put('native/'+id+'.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" fill="none" stroke-width="1"><title>'+name+'</title><path d="'+d+'"/></svg>');
for(const f of ['src/assets/logo/mark-black.svg','src/assets/logo/mark-white.svg','desktop/logo.ico','assets/tasks/hero-clock.svg'])fs.copyFileSync(path.join(root,'..',f),path.join(root,'brand',path.basename(f)));
const changes=require('./before.json');
put('index.html',fs.readFileSync(path.join(root,'gallery.template.html'),'utf8').replace('/*DATA*/',()=>JSON.stringify({items,changes,native,sizes:tokens.sizes})));
put('icons.svg','<svg xmlns="http://www.w3.org/2000/svg">\n'+items.map(({id,svg})=>svg.replace(/^<svg .*?viewBox=/,'<symbol id="'+id+'" viewBox=').replace('</svg>','</symbol>')).join('\n')+'\n</svg>\n');
console.log(items.length+' desktop icons, '+Object.keys(changes).length+' comparison groups, '+native.length+' native references');
