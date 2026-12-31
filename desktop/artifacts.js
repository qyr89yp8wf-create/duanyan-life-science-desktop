// 产出文件：文件类型、导出内容、对话里的入口、右侧预览。
// 图片、PDF、CSV、Excel 都是真实可打开的文件，内容取自对话里已有的数据。
const artifactTypes={
 png:['图片','image'],svg:['图片','image'],jpg:['图片','image'],
 csv:['表格','sheet'],tsv:['表格','sheet'],xlsx:['表格','sheet'],
 pdf:['文档','doc'],md:['报告','doc'],txt:['文本','doc'],
 py:['代码','code'],js:['代码','code'],ts:['代码','code'],sh:['代码','code'],sql:['代码','code'],html:['代码','code'],css:['代码','code'],xml:['代码','code'],yaml:['代码','code'],r:['代码','code'],json:['数据','code'],jsonl:['数据','code'],zip:['图片','image'],
 gz:['序列','seq'],fastq:['序列','seq'],fq:['序列','seq'],fasta:['序列','seq'],fa:['序列','seq'],fna:['序列','seq'],pdb:['结构','seq'],h5ad:['矩阵','matrix']
};
const artifactExt=name=>(String(name).match(/\.([a-z0-9]+)$/i)?.[1]||'').toLowerCase();
const artifactMime={png:'image/png',csv:'text/csv;charset=utf-8',pdf:'application/pdf',md:'text/markdown;charset=utf-8',py:'text/x-python;charset=utf-8',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'};
function artifactIcon(name){
 const ext=artifactExt(name),kind=artifactTypes[ext]?.[1]||'doc';
 return '<span class="art-icon" data-kind="'+kind+'" aria-hidden="true"><svg viewBox="0 0 36 44"><path class="art-page" d="M5 1h18l12 12v26a4 4 0 0 1-4 4H5a4 4 0 0 1-4-4V5a4 4 0 0 1 4-4z"/><path class="art-fold" d="M23 1v8a4 4 0 0 0 4 4h8"/></svg><b>'+esc(ext.slice(0,5).toUpperCase()||'FILE')+'</b></span>';
}
const artifactDown='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 19.5h14"/></svg>';
// 对话里只留一行入口，文件清单和预览都在右侧面板。
function artifactEntry(cards){
 return '<button type="button" class="art-open" data-artifact="'+esc(cards[0].key)+'" data-turn="'+cards[0].turn+'" aria-expanded="false" aria-controls="threadDock">'+
  '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.7 3.5L13.3 3.5L19 9.2L19 17.5A3 3 0 0 1 16 20.5L7.7 20.5A3 3 0 0 1 4.7 17.5L4.7 6.5A3 3 0 0 1 7.7 3.5zM13.3 3.5L13.3 6.7A2.5 2.5 0 0 0 15.8 9.2L19 9.2L15.8 9.2A2.5 2.5 0 0 1 13.3 6.7L13.3 3.5"/></svg>'+
  '<span>产出 '+cards.length+' 个文件</span><svg class="art-go" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button>';
}

/* ---- 表格 ---- */
// 单元格以 = + @ - 开头又不是数字时，表格软件会当公式执行，前面补一个单引号。
const csvText=rows=>'\uFEFF'+rows.map(row=>row.map(v=>{let s=String(v??'');if(/^([=+@\t\r]|-.)/.test(s)&&!Number.isFinite(Number(s)))s="'"+s;return /[",\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s}).join(',')).join('\r\n');
function parseSeparated(text,sep=','){
 const rows=[];let row=[],field='',quoted=false;
 text=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
 for(let i=0;i<=text.length;i++){
  const ch=text[i];
  if(ch==='"'&&(quoted||field==='')){if(quoted&&text[i+1]==='"'){field+='"';i++}else quoted=!quoted;}
  else if(i===text.length||(!quoted&&(ch===sep||ch==='\n'))){
   row.push(field);field='';
   if(ch!==sep){if(row.length>1||row[0])rows.push(row);row=[];}
  }else field+=ch;
 }
 return rows;
}
const tableRows=root=>[...root.querySelectorAll('table')].flatMap((t,i)=>[...(i?[[]]:[]),...[...t.rows].map(r=>[...r.cells].map(c=>c.innerText.trim().replace(/\s*\n\s*/g,' ')))]);
const sheetLimit=200;
function sheetView(rows,numbered){
 if(!rows.length)return '<p>文件为空</p>';
 const width=Math.max(...rows.map(r=>r.length)),head=rows[0],body=rows.slice(1,sheetLimit+1);
 const numeric=Array.from({length:width},(_,i)=>body.some(r=>r[i]!=null&&r[i]!=='')&&body.every(r=>r[i]==null||r[i]===''||r[i]==='—'||/^[+\-−]?[\d,.]+%?$/.test(String(r[i]))));
 const cell=(tag,v,i)=>'<'+tag+(numeric[i]?' class="is-num"':'')+'>'+esc(String(v??''))+'</'+tag+'>';
 return '<p class="sheet-note">'+(rows.length-1)+' 行 × '+width+' 列'+(rows.length-1>sheetLimit?'，显示前 '+sheetLimit+' 行':'')+'</p><div class="sheet-box"><table class="sheet"><thead><tr>'+(numbered?'<th class="sheet-no">1</th>':'')+
  Array.from({length:width},(_,i)=>cell('th',head[i],i)).join('')+'</tr></thead><tbody>'+
  body.map((r,n)=>'<tr>'+(numbered?'<th class="sheet-no">'+(n+2)+'</th>':'')+Array.from({length:width},(_,i)=>cell('td',r[i],i)).join('')+'</tr>').join('')+'</tbody></table></div>';
}

// 一份文件里有几张表时分开显示，各用各的表头。
const sheetBlocks=rows=>rows.reduce((list,row)=>{row.length?list.at(-1).push(row):list.push([]);return list},[[]]).filter(t=>t.length).map(t=>sheetView(t)).join('');
// 把说明类卡片还原成 Markdown：标题、代码块、表格、段落。
function nodeMarkdown(node){
 const line=el=>el.textContent.trim().replace(/\s*\n\s*/g,' '),cell=el=>line(el).replace(/\|/g,'\\|');
 const out=['# '+(node.querySelector('.kard-h strong,h2,h3')?.textContent.trim()||'说明')];
 for(const el of node.querySelectorAll('pre,table,p')){
  if(el.parentElement.closest('pre,table'))continue;
  if(el.localName==='pre')out.push('```\n'+el.textContent.trim()+'\n```');
  else if(el.localName==='p'){if(line(el))out.push(line(el));}
  else{const rows=[...el.rows].map(r=>'| '+[...r.cells].map(cell).join(' | ')+' |');rows.splice(1,0,'|'+' --- |'.repeat(el.rows[0].cells.length));out.push(rows.join('\n'));}
 }
 return out.join('\n\n')+'\n';
}

/* ---- ZIP（只存储不压缩），供 Excel 和全部下载使用 ---- */
function zipBlob(entries,type='application/zip'){
 const text=new TextEncoder(),parts=[],central=[];let offset=0;
 const pack=(size,fields)=>{const v=new DataView(new ArrayBuffer(size));let at=0;for(const [n,value] of fields){n===2?v.setUint16(at,value,true):v.setUint32(at,value,true);at+=n}return new Uint8Array(v.buffer)};
 for(const [name,data] of entries){
  const label=text.encode(name),bytes=typeof data==='string'?text.encode(data):data,crc=crc32(bytes);
  const common=[[2,20],[2,0x800],[2,0],[2,0],[2,0x21],[4,crc],[4,bytes.length],[4,bytes.length],[2,label.length],[2,0]];
  const local=pack(30,[[4,0x04034b50],...common]);
  central.push(pack(46,[[4,0x02014b50],[2,20],...common,[2,0],[2,0],[2,0],[4,0],[4,offset]]),label);
  parts.push(local,label,bytes);offset+=local.length+label.length+bytes.length;
 }
 const size=central.reduce((n,p)=>n+p.length,0);
 return new Blob([...parts,...central,pack(22,[[4,0x06054b50],[2,0],[2,0],[2,entries.length],[2,entries.length],[4,size],[4,offset],[2,0]])],{type});
}
function workbookBlob(sheets){
 const xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n',main='http://schemas.openxmlformats.org/spreadsheetml/2006/main',rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships',pkg='http://schemas.openxmlformats.org/package/2006/';
 const column=i=>(i>25?String.fromCharCode(64+Math.floor(i/26)):'')+String.fromCharCode(65+i%26);
 const safe=s=>esc(String(s)).replace(/"/g,'&quot;');
 return zipBlob([
  ['[Content_Types].xml',xml+'<Types xmlns="'+pkg+'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'+sheets.map((_,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'</Types>'],
  ['_rels/.rels',xml+'<Relationships xmlns="'+pkg+'relationships"><Relationship Id="rId1" Type="'+rel+'/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
  ['xl/workbook.xml',xml+'<workbook xmlns="'+main+'" xmlns:r="'+rel+'"><sheets>'+sheets.map((s,i)=>'<sheet name="'+safe(s.name)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>'],
  ['xl/_rels/workbook.xml.rels',xml+'<Relationships xmlns="'+pkg+'relationships">'+sheets.map((_,i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+rel+'/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')+'</Relationships>'],
  ...sheets.map((s,i)=>['xl/worksheets/sheet'+(i+1)+'.xml',xml+'<worksheet xmlns="'+main+'"><cols><col min="1" max="'+Math.max(...s.rows.map(r=>r.length))+'" width="18" customWidth="1"/></cols><sheetData>'+s.rows.map((r,y)=>'<row r="'+(y+1)+'">'+r.map((v,x)=>typeof v==='number'?'<c r="'+column(x)+(y+1)+'"><v>'+v+'</v></c>':'<c r="'+column(x)+(y+1)+'" t="inlineStr"><is><t>'+safe(v??'')+'</t></is></c>').join('')+'</row>').join('')+'</sheetData></worksheet>'])
 ],artifactMime.xlsx);
}

/* ---- PDF：把 Markdown 排成 A4 页面 ---- */
function pdfPages(markdown){
 const W=1240,H=1754,M=132,X=2,pages=[];let canvas,ctx,y,head=null;
 const font=(size,weight=400)=>weight+' '+size+'px '+(getComputedStyle(document.body).fontFamily||'sans-serif');
 const next=()=>{canvas=document.createElement('canvas');canvas.width=W*X;canvas.height=H*X;ctx=canvas.getContext('2d');ctx.scale(X,X);ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);ctx.textBaseline='top';y=M;pages.push(canvas)};
 const write=(text,size,weight,color,gap,indent=0)=>{
  const line=size*1.6;ctx.font=font(size,weight);
  const tokens=text.match(/[\x21-\x7e]+|\s+|[^\x21-\x7e\s]/g)||[];let row='';
  const flush=()=>{if(y+line>H-M){next();ctx.font=font(size,weight)}ctx.fillStyle=color;ctx.fillText(row.trim(),M+indent,y);y+=line;row=''};
  for(const token of tokens){
   if(row&&ctx.measureText(row+token).width>W-2*M-indent)flush();
   for(const ch of ctx.measureText(token).width>W-2*M-indent?token:[token]){if(row&&ctx.measureText(row+ch).width>W-2*M-indent)flush();row+=ch}
  }
  if(row)flush();y+=gap;
 };
 const row=cells=>{
  if(cells.every(v=>/^:?-+:?$/.test(v)))return;
  // 列宽按表头字数分；换页时重复表头。
  if(!head){ctx.font=font(23,600);const need=cells.map(v=>Math.max(80,ctx.measureText(v).width)+20),sum=need.reduce((a,b)=>a+b);let at=0;head={cells,ends:need.map(v=>M+(at+=v/sum*(W-2*M)))}}
  if(y+44>H-M){next();if(cells!==head.cells)row(head.cells)}
  ctx.font=font(23,cells===head.cells?600:400);ctx.fillStyle='#2C3E54';
  cells.forEach((v,i)=>{ctx.textAlign=i?'right':'left';ctx.fillText(v,i?head.ends[i]:M,y+9)});ctx.textAlign='left';
  ctx.fillStyle='#D3DCE4';ctx.fillRect(M,y+43,W-2*M,1);y+=44;
 };
 next();
 for(const raw of markdown.replace(/^\uFEFF/,'').split(/\r?\n/)){
  if(/^\|/.test(raw)){row(raw.split('|').slice(1,-1).map(v=>v.trim()));continue}
  head=null;
  const line=raw.trim().replace(/\*\*([^*]+)\*\*/g,'$1').replace(/`([^`]+)`/g,'$1').replace(/\[([^\]]+)\]\(([^)]+)\)/g,'$1');
  if(!line||/^[-=]{3,}$/.test(line)){y+=8;continue}
  const title=line.match(/^(#{1,6})\s+(.*)/);
  if(title)write(title[2],title[1].length===1?44:title[1].length===2?31:27,600,'#0B1A2E',title[1].length===1?26:12);
  else if(/^[-*]\s+/.test(line))write('· '+line.replace(/^[-*]\s+/,''),24,400,'#2C3E54',8,14);
  else write(line,24,400,'#2C3E54',14);
 }
 pages.forEach((page,i)=>{const c=page.getContext('2d');c.font=font(19);c.fillStyle='#566B80';c.textAlign='center';c.fillText((i+1)+' / '+pages.length,W/2,H-84)});
 return pages.map(page=>({width:W*X,height:H*X,url:page.toDataURL('image/jpeg',.9)}));
}
function pdfBlob(pages){
 const text=new TextEncoder(),parts=[],offsets=[];let size=0;
 const add=data=>{const bytes=typeof data==='string'?text.encode(data):data;parts.push(bytes);size+=bytes.length};
 const object=(n,...body)=>{offsets[n]=size;add(n+' 0 obj\n');body.forEach(add);add('\nendobj\n')};
 add('%PDF-1.4\n');
 object(1,'<</Type/Catalog/Pages 2 0 R>>');
 object(2,'<</Type/Pages/Count '+pages.length+'/Kids['+pages.map((_,i)=>(3+i*3)+' 0 R').join(' ')+']>>');
 pages.forEach((p,i)=>{
  const n=3+i*3,image=Uint8Array.from(atob(p.url.split(',')[1]),c=>c.charCodeAt(0)),draw='q 595 0 0 842 0 0 cm /I Do Q';
  object(n,'<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents '+(n+1)+' 0 R/Resources<</XObject<</I '+(n+2)+' 0 R>>>>>>');
  object(n+1,'<</Length '+draw.length+'>>stream\n'+draw+'\nendstream');
  object(n+2,'<</Type/XObject/Subtype/Image/Width '+p.width+'/Height '+p.height+'/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length '+image.length+'>>stream\n',image,'\nendstream');
 });
 const start=size,total=offsets.length;
 add('xref\n0 '+total+'\n0000000000 65535 f \n'+offsets.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer<</Size '+total+'/Root 1 0 R>>\nstartxref\n'+start+'\n%%EOF');
 return new Blob(parts,{type:artifactMime.pdf});
}

/* ---- PNG：把图表节点画成图片。样式全部内联，画布和自定义元素按当前画面取像素 ---- */
function flattenNode(node){
 if(node.nodeType===3)return document.createTextNode(node.data);
 if(node.nodeType!==1||/^(style|script|template)$/i.test(node.localName))return null;
 const cs=getComputedStyle(node);
 if(cs.display==='none')return null;
 const copy=node.localName==='canvas'?new Image():node.localName.includes('-')||node.localName==='button'?document.createElement('div'):node.cloneNode(false);
 if(node.localName==='canvas')copy.src=node.toDataURL();
 copy.removeAttribute('class');copy.removeAttribute('id');
 const inline=from=>{let css='';for(const key of from)if(!/^(-webkit-(locale|user|app)|transition|animation|cursor|content-visibility)/.test(key))css+=key+':'+from.getPropertyValue(key)+';';return css};
 let css=inline(cs);
 if(node.localName==='button'&&!node.children.length)css+='display:flex;align-items:center;justify-content:center;';
 // 图片里用不了网页字体，字会略宽：原本一行的保持一行。
 if(!node.ownerSVGElement&&node.getBoundingClientRect().height<parseFloat(cs.lineHeight)*1.7)css+='white-space:nowrap;flex-wrap:nowrap;';
 copy.setAttribute('style',css);
 for(const child of (node.shadowRoot||node).childNodes){const c=flattenNode(child);if(c)copy.append(c)}
 // 条形、色块有些是伪元素画的
 if(!node.ownerSVGElement&&node.localName!=='svg')for(const side of ['::before','::after']){
  const ps=getComputedStyle(node,side);
  if(ps.display==='none'||!/^["']/.test(ps.content))continue;
  const mark=document.createElement('span');mark.setAttribute('style',inline(ps));mark.textContent=ps.content.replace(/^["']|["']$/g,'');
  side==='::before'?copy.prepend(mark):copy.append(mark);
 }
 return copy;
}
async function nodePng(node){
 let stage;
 if(!node.isConnected){
  // 预览没打开时，先在屏幕外按右侧面板的样式摆好再取图。
  if(!document.getElementById('threadDock'))createThreadDock();
  const dock=document.getElementById('threadDock');
  stage=document.createElement('div');stage.className='art-stage';stage.id='threadDock';
  stage.innerHTML='<div class="dock-page"></div>';stage.firstChild.append(node);dock.after(stage);
  await new Promise(done=>requestAnimationFrame(()=>setTimeout(done,60)));
 }
 const seq=node.querySelector('seq-view');
 try{
  seq?.toggleAttribute('export',true);
  const box=node.getBoundingClientRect(),w=Math.ceil(box.width),h=Math.ceil(Math.max(box.height,node.scrollHeight)),pad=24;
  const copy=flattenNode(node);copy.style.margin='0';seq?.removeAttribute('export');
  const holder=document.createElement('div');holder.setAttribute('xmlns','http://www.w3.org/1999/xhtml');
  holder.setAttribute('style','box-sizing:border-box;width:'+(w+pad*2)+'px;height:'+(h+pad*2)+'px;padding:'+pad+'px;background:#fff');holder.append(copy);
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+(w+pad*2)+'" height="'+(h+pad*2)+'"><foreignObject width="100%" height="100%">'+new XMLSerializer().serializeToString(holder)+'</foreignObject></svg>';
  const image=new Image();image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);await image.decode();
  const canvas=document.createElement('canvas');canvas.width=(w+pad*2)*2;canvas.height=(h+pad*2)*2;
  const ctx=canvas.getContext('2d');ctx.scale(2,2);ctx.drawImage(image,0,0);
  return await new Promise((ok,no)=>canvas.toBlob(b=>b?ok(b):no(Error('png')),'image/png'));
 }finally{seq?.removeAttribute('export');if(stage){node.remove();stage.remove()}}
}

/* ---- 取内容、下载 ---- */
function saveBlob(blob,name){
 const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
}
async function artifactBlob(card){
 const {file,name}=card,ext=artifactExt(name);
 if(file?.r?.virtualCell){const r=await fetch('./assets/cases/'+name);if(!r.ok)throw Error(name);return r.blob()}
 if(file?.r)return outputBlob(file.r);
 if(file){const data=await file.d.make();return data instanceof Blob?data:new Blob([data],{type:file.d.mime||artifactMime[ext]||'text/plain;charset=utf-8'})}
 return nodePng(card.node);
}
async function artifactDownload(card){
 try{
  if(card.file?.r)return window.threadWorkspaceDownload(card.file);
  const blob=await artifactBlob(card);
  dlLog(card.name,blob);saveBlob(blob,card.name);
 }catch{toast('下载失败，请重试')}
}
async function artifactDownloadAll(cards,button){
 const title=(SESSIONS.find(s=>s.id===S.sid)?.title||'对话').replace(/[\\/:*?"<>|\s]+/g,'_').slice(0,40),say=button.querySelector('span');
 button.disabled=true;say.textContent='正在打包';
 try{
  const entries=[];
  for(const card of cards)entries.push([card.name,new Uint8Array(await (await artifactBlob(card)).arrayBuffer())]);
  saveBlob(zipBlob(entries),title+'_产出文件.zip');
 }catch{toast('打包失败，请逐个下载')}
 button.disabled=false;say.textContent='全部下载';
}

/* ---- 同一份结果的其他格式 ---- */
const artifactCache=new Map();
const cached=(key,make)=>{if(!artifactCache.has(key))artifactCache.set(key,make());return artifactCache.get(key)};
function artifactSiblings(file){
 const r=file.r;
 if(r?.largeFasta&&r.artifact){
  const rows=parseSeparated(r.artifact.body).map((row,y)=>row.map((v,x)=>y&&x&&v!==''&&!isNaN(v)?Number(v):v));
  const sheets=[{name:'评分汇总',rows},{name:'评分维度',rows:[['评分维度','权重（%）','含义'],...fastaScoreDims.map(d=>[d.label,d.weight,d.meaning])]}];
  return [{id:file.id+':xlsx',index:file.index,name:'作物材料评分汇总.xlsx',d:{sheets,make:()=>workbookBlob(sheets),mime:artifactMime.xlsx}}];
 }
 if(r?.artifact&&/周报.*\.md$/.test(file.name)){
  const pages=()=>cached(file.id+':'+r.artifact.body.length,()=>pdfPages(r.artifact.body));
  return [{id:file.id+':pdf',index:file.index,name:file.name.replace(/\.md$/,'.pdf'),d:{pages,text:()=>r.artifact.body,make:()=>pdfBlob(pages()),mime:artifactMime.pdf}}];
 }
 return [];
}
window.artifactExtras=files=>[
 ...files.flatMap(artifactSiblings),
 ...(window.artifactSources||[]).flatMap(source=>source(CONV[S.sid]||[]))
];
window.artifactPreview=async(f,box)=>{
 const ext=artifactExt(f.name);
 if(f.d?.view){f.d.view(box);return true}
 if(ext==='pdf'&&f.d?.pages){
  pdfView(box,f.d.pages(),f.id);return true;
 }
 if(ext==='xlsx'&&f.d?.sheets){
  const tabs=f.d.sheets,show=i=>{
   box.innerHTML='<div class="sheet-tabs" role="tablist" aria-label="工作表">'+tabs.map((s,n)=>'<button type="button" role="tab" aria-selected="'+(n===i)+'">'+esc(s.name)+'</button>').join('')+'</div>'+sheetView(tabs[i].rows,true);
   box.querySelectorAll('[role=tab]').forEach((b,n)=>b.onclick=()=>show(n));
  };
  show(0);return true;
 }
 if(!/^(csv|tsv|md|fasta|fa|fna)$/.test(ext))return false;
 const data=f.r?outputBlob(f.r):await f.d.make(),text=data instanceof Blob?await data.text():String(data);
 if(/^f/.test(ext)){
  const records=text.split(/^>/m).filter(part=>part.trim()).map(part=>{const [name,...rows]=part.trim().split(/\r?\n/);return {name,seq:rows.join('').replace(/\s/g,'')}});
  box.className='seq-view';
  box.innerHTML=records.map(r=>'<section><header><strong>'+esc(r.name)+'</strong><span>'+r.seq.length+(/^[ACGTUN]+$/i.test(r.seq)?' bp':' aa')+'</span></header><ol>'+(r.seq.match(/.{1,30}/g)||[]).map((row,i)=>'<li><i>'+(i*30+1)+'</i><code>'+esc(row.match(/.{1,10}/g).join(' '))+'</code></li>').join('')+'</ol></section>').join('');
  box.querySelectorAll('section').forEach((part,i)=>part.querySelector('header').append(dockCopy('复制序列',{text:()=>records[i].seq},()=>part.querySelector('ol'))));
  return true;
 }
 if(ext==='md'){
  box.className='md-view';
  box.innerHTML=window.markdownit?window.markdownit({html:false,linkify:true,breaks:true}).render(text.replace(/^\uFEFF/,'')):'<pre>'+esc(text)+'</pre>';
  box.querySelectorAll('a[href]').forEach(a=>{a.target='_blank';a.rel='noopener';});return true;
 }
 box.innerHTML=sheetView(parseSeparated(text,ext==='csv'?',':'\t'));return true;
};
document.addEventListener('click',event=>{
 const open=event.target.closest('[data-artifact]'),all=event.target.closest('[data-artifact-all]');
 if(open)toggleArtifact(open.dataset.artifact);
 else if(all)artifactDownloadAll(threadDock.cards,all);
});
