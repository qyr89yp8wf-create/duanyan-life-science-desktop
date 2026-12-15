'use strict';
const fs=require('node:fs'),path=require('node:path');
const tokens=require('./icon.tokens.json'),library=require('./library.json');
const icons=Object.fromEntries(library.map(i=>[i.id,i]));
const p=body=>body.match(/^<path d="([^"]+)"\/>$/)?.[1];
const size=tokens.sizes;
function svg(id,px=size.control){
 const icon=icons[id],solid=tokens.filled.includes(id);
 const body=id==='dislike'?'<g transform="rotate(180 12 12)">'+icons.like.body+'</g>':icon.body;
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+px+'" height="'+px+'" viewBox="0 0 '+tokens.grid+' '+tokens.grid+'" fill="'+(solid?tokens.color:'none')+'" stroke="'+(solid?'none':tokens.color)+'" stroke-width="'+tokens.stroke+'" stroke-linecap="'+tokens.cap+'" stroke-linejoin="'+tokens.join+'" aria-hidden="true" data-icon="'+id+'">'+body+'</svg>';
}
function css(){
 return ':root{\n'+Object.entries(size).map(([key,n])=>'  --dy-icon-'+key+':'+n+'px;').join('\n')+
 '\n  --dy-icon-stroke:'+tokens.stroke+';\n  --dy-icon-cap:'+tokens.cap+';\n  --dy-icon-join:'+tokens.join+';\n}\n';
}
// Resolve the existing path dictionaries at build time. No DOM rescans, no external fonts.
function compile(src){
 const use=(id,px)=>svg(id,px).replace(' xmlns="http://www.w3.org/2000/svg"','');
 const edits=new Map();
 function add(old,value,id){
   if(!old||!value)throw Error('Invalid binding '+id);
   if(edits.has(old)&&edits.get(old).value!==value)throw Error('Duplicate icon '+id);
   edits.set(old,{value,id});
 }
 for(const icon of library){
   if(icon.id==='globe')continue;
   for(const legacy of icon.src){
     if(p(legacy.html)&&p(icon.body)){
       // Some paths are passed to a shared helper as bare JS strings.
       for(const q of ["'",'"','\x60'])add(q+p(legacy.html)+q,q+p(icon.body)+q,icon.id);
     }else add(legacy.html,icon.body,icon.id);
   }
 }
 // Only small fixed icon viewports are converted. Data plots keep their own coordinates.
 src=src.replace(/<svg\b[^>]*viewBox="0 0 (?:16 16|20 20)"[^>]*>[\s\S]*?<\/svg>/g,s=>{
   const i=library.find(row=>row.src.some(v=>v.box!==24&&s.includes(v.html)));
   if(i)return s.replace(/viewBox="[^"]+"/,'viewBox="0 0 24 24"').replace(/>[\s\S]*<\/svg>/,'>'+i.body+'</svg>');
   return s;
 });
 src=src.replace(/toolPaths\.externaldb='<circle[^;]+;/,()=>"toolPaths.externaldb='"+icons.globe.body+"';")
   .replace(/const MV_EIC=\{[\s\S]*?\n\};/,()=> 'const MV_EIC='+JSON.stringify(Object.fromEntries(Object.entries({protein:'protein',resist:'gene',darkvirome:'virus',sleep:'brain',vcell:'cell'}).map(([k,id])=>[k,[p(icons[id].body)]])))+';')
   .replace(/const stateIcon=state=>'<svg[^\n]+/,()=>"const stateIcon=state=>("+JSON.stringify({done:use('check'),running:use('running'),exception:use('alert')})+")[state]||'"+use('clock')+"';");
 const re=new RegExp([...edits.keys()].sort((a,b)=>b.length-a.length).map(s=>s.replace(/[.*+?^$()|[\]\\]/g,'\\$&')).join('|'),'g');
 src=src.replace(re,old=>edits.get(old).value);
 // Glyph-only controls retain the original accessible names and event targets.
 src=src.replace("const arrow=svg('"+p(icons['arrow-right'].body)+"');","const arrow='"+use('arrow-up-right',14)+"';")
  .replaceAll('>＋ 新建</button>','>'+use('plus',14)+'<span>新建</span></button>')
  .replaceAll('>＋</button>','>'+use('plus')+'</button>')
  .replaceAll('<span class="ck">＋</span>','<span class="ck">'+use('plus')+'</span>')
  .replaceAll('>···</button>','>'+use('more')+'</button>')
  .replaceAll('>···</summary>','>'+use('more')+'</summary>')
  .replaceAll('>✕</button>','>'+use('close',14)+'</button>')
  .replaceAll('>⋯</button>','>'+use('more')+'</button>')
  .replaceAll('>↗</i>','>'+use('arrow-up-right',14)+'</i>')
  .replaceAll('>↗</span>','>'+use('arrow-up-right',14)+'</span>')
  .replaceAll('class="project-team-add" aria-hidden="true">＋</span>','class="project-team-add" aria-hidden="true">'+use('plus')+'</span>')
  .replaceAll('>×</button>','>'+use('close',14)+'</button>')
  .replaceAll("close.textContent='×'","close.innerHTML='"+use('close',14)+"'")
  .replaceAll("remove.textContent='×'","remove.innerHTML='"+use('close',14)+"'")
  .replace("(expand?'↗':'↙')","(expand?'"+use('expand',14)+"':'"+use('collapse',14)+"')")
  .replace('<span class="stop-mark"></span>','<span class="stop-mark">'+use('stop',18)+'</span>')
  .replace(/(<svg\b[^>]*?)viewBox="0 0 24 24"/g,'$1data-dy-glyph="" viewBox="0 0 24 24"')
  .replace(/<svg\b[^>]+data-dy-glyph[^>]*>/g,tag=>tag.replace(/stroke-width="[\d.]+"/g,'stroke-width="'+tokens.stroke+'"'));
 return src;
}
function writeStyles(){
 const style=css();
 const file=path.join(__dirname,'icon.tokens.css');
 if(!fs.existsSync(file)||fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n').trim()!==style.replace(/\r\n/g,'\n').trim())throw Error('Run node "design token/export.cjs" to update token files.');
 return style+fs.readFileSync(path.join(__dirname,'desktop-icons.css'),'utf8');
}
function taskAssets(dir){
 for(const [file,id] of Object.entries(tokens.taskFiles))fs.writeFileSync(path.join(dir,file+'.svg'),svg(id,size.feature).replaceAll('currentColor','#354251'));
}
module.exports={icons,library,tokens,svg,css,compile,taskAssets,writeStyles};
