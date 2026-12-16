const fs=require('fs');
const read=f=>fs.readFileSync(f,'utf8').replace(/\r/g,'');
let rows=[];
const capture=(f,label,src,box=24)=>{
 src=src.trim().replace(/'\s*\+\s*'/g,'').replace(/"\s*\+\s*"/g,'');
 if(!src||src.includes('${')||src.includes("'+")||src.includes('data:'))return;
 const path=/^[mM][0-9.\- ]+/.test(src);
 if(!path&&!/^<(?:path|rect|circle|ellipse|g|line|poly)/.test(src))return;
 if(path&&!/^[MmZzLlHhVvCcSsQqTtAaEe0-9.\-,\s]+$/.test(src))return;
 if(path&&src.length<10)return;
 if(src.length>1800)return;
 const html=path?'<path d="'+src+'"/>':src;
 let row=rows.find(r=>r.html===html&&r.box===box);if(!row)rows.push(row={html,box,refs:[]});
 row.refs.push(f+':'+label);
};
for(const f of ['src/index.html','desktop/build.cjs','desktop/local.js','desktop/projects.js','desktop/workspace.js',...fs.readdirSync('src').filter(f=>f.endsWith('.js')&&!/chat-groups|example|brainvirome|autonomous-lab|tcell-preview|cell-distribution/.test(f)).sort().map(f=>'src/'+f)]){
 let s=read(f);const label=i=>s.slice(0,i).split('\n').length;
 for(const m of s.matchAll(/<svg\b([^>]*?)>([\s\S]*?)<\/svg>/g)){
 const box=Number(m[1].match(/viewBox="0 0 (16|20|24) /)?.[1]);if(!box)continue;
 capture(f,label(m.index),m[2],box);
 }
 const skip=/(?:<svg[^>]*>[\s\S]*?<\/svg>)/g;
 const q=s.replace(skip,m=>m.replace(/[^\n]/g,' '));
 for(const m of q.matchAll(/(['"\x60])((?:[mM][\d.\- ][MmZzLlHhVvCcSsQqTtAaEe0-9.\-, ]{8,})|(?:<(?:path|rect|circle|ellipse|line|poly)[^>]+\/>)+)\1/g)){
 const key=q.slice(Math.max(0,m.index-55),m.index).match(/(?:['"]?([\w\u4e00-\u9fff-]+)['"]?)\s*[:=]\s*$/)?.[1];
 capture(f,label(m.index)+(key?' '+key:''),m[2]);
 }
}
fs.writeFileSync('qa/v2/geometry.json',JSON.stringify(rows));console.log(rows.length);
