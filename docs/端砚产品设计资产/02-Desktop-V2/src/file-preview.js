// Read-only viewer for the three My Files sources. Never render file text as HTML.
if(typeof MVP!=='undefined'&&MVP){
 const limit=256*1024;
 const plain=s=>'<pre>'+esc(s)+'</pre>';
 const section=(name,content)=>'<section><h2>'+esc(name)+'</h2>'+content+'</section>';
 const cell=value=>{
   const text=String(value??'');
   return text.length>48?'<span class="fp-wide">'+esc(text)+'</span>':esc(text);
 };
 const grid=rows=>table(rows[0].map(cell),rows.slice(1).map(row=>tr(row.map(cell))));
 function separated(text,sep){
   const rows=[];
   let field='',row=[],quoted=false;
   for(let i=0;i<=text.length;i++){
     const ch=text[i];
     if(ch==='"'&&(quoted||field==='')){
       if(quoted&&text[i+1]==='"'){field+='"';i++}
       else quoted=!quoted;
     }else if(i===text.length||(!quoted&&(ch===sep||ch==='\n'))){
       row.push(field);field='';
       if(ch!==sep){
         if(row.length>1||row[0])rows.push(row);
         row=[];
       }
     }else field+=ch;
   }
   const width=rows.reduce((max,row)=>Math.max(max,row.length),0);
   if(!width||width>128)return plain(text);
   const count=Math.min(300,Math.floor(6000/width));
   return section((rows.length-1)+' 行 × '+width+' 列'+(rows.length>count+1?' · 前 '+count+' 行':''),
     grid(rows.slice(0,count+1).map(r=>Array.from({length:width},(_,i)=>r[i]??''))));
 }
 function sequence(text){
   const records=parseSequenceRecords(text);
   if(!records.length)return plain(text);
   return records.slice(0,80).map(({name,seq})=>{
     const lines=[];
     for(let i=0;i<seq.length;i+=60)lines.push('<div><span>'+(i+1)+'</span><code>'+esc(seq.slice(i,i+60).match(/.{1,10}/g).join(' '))+'</code></div>');
     return section('>'+name,'<div class="fp-seq">'+lines.join('')+'</div>');
   }).join('')+(records.length>80?'<small>仅显示前 80 条记录</small>':'');
 }
 function markdown(text){
   let code=null,html='';
   const inline=s=>esc(s).replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/\x60([^\x60]+)\x60/g,'<code>$1</code>');
   for(const s of text.split('\n')){
     if(/^\x60{3}/.test(s)){
       if(code===null)code=[];else{html+=plain(code.join('\n'));code=null}
     }else if(code)code.push(s);
     else if(/^#{1,6}\s+/.test(s))html+='<h2>'+inline(s.replace(/^#+\s+/,''))+'</h2>';
     else if(s.trim())html+='<p>'+inline(s.replace(/^[-*]\s+/,'• '))+'</p>';
   }
   return '<article>'+html+(code?plain(code.join('\n')):'')+'</article>';
 }
 function cellView(d){
   const ids=d.ids.map((_,i)=>i);
   return section('细胞分布 · UMAP',cellScatter(d,ids,{color:'细胞亚型'}))+
     section('表达矩阵 · '+ids.length+' 个细胞 × '+d.genes.length+' 个基因',
       grid([['细胞','细胞亚型',...d.genes],...ids.map(i=>[d.ids[i],cellLabels[d.types[i]],...d.x[i]])]));
 }
 function scientific(d){
   // Trusted, bundled data only. Do not use these plots for similarly named uploads.
   const t=document.createElement('template');
   t.innerHTML=d.kind==='signal'?bvSignal(d)+bvTree(d):BV_VIEW[d.kind](d);
   t.content.querySelectorAll('button,.rw-hint,a,input,select,textarea').forEach(n=>n.remove());
   t.content.querySelectorAll('.rw-panel').forEach(n=>n.classList.remove('rw-panel'));
   if(d.kind==='struct')t.content.querySelector('h2').textContent+=' · 示意图';
   return t.innerHTML+(d.kind==='contigs'?sequence(d.body):'');
 }
 async function renderFile(row,d,dialog){
   if(d)return [d.kind,scientific(d)];
   if(row.id===virtualRef.id||row.r?.virtualCell)return ['h5ad',cellView(cellDatasets[row.r?.virtualCell?'predicted':'control'])];
   let {blob}=await datasetFile(row);
   if(!dialog.open||!blob.size)return ['empty','<p>文件为空</p>'];
   if(/\.(png|jpe?g|gif|webp|svg)$/i.test(row.name)){
     const url=URL.createObjectURL(blob);
     dialog.addEventListener('close',()=>URL.revokeObjectURL(url),{once:true});
     return ['image','<img alt="图片预览" src="'+url+'">'];
   }
   if(/\.(fastq|fq)\.gz$/i.test(row.name))blob=await unpackPrefix(blob);
   const clipped=blob.size>limit;
   const data=await blob.slice(0,limit).arrayBuffer();
   const text=new TextDecoder().decode(data,{stream:clipped}).replace(/\r\n?/g,'\n').trimEnd();
   if(/[\0\uFFFD]/.test(text))return ['binary','<p>暂不支持预览此格式</p>'];
   if(!text)return ['empty','<p>文件为空</p>'];
   const note=clipped?'<small>仅显示文件前 256 KB</small>':'';
   let fmt=row.name.split('.').pop().toLowerCase(),html;
   if(['fa','faa','fna','fasta','fas'].includes(fmt))html=sequence(text);
   else if(fmt==='csv'||fmt==='tsv')html=separated(text,fmt==='csv'?',':'\t');
   else if(fmt==='md'||fmt==='markdown')html=markdown(text);
   else if(/\.(fastq|fq)(\.gz)?$/i.test(row.name)){
     const lines=text.split('\n');
     html='<div class="bv-fastq">'+lines.slice(0,320).map((line,i,part)=>(i%4?'':'<div class="bv-read">')+
       '<code class="'+['h','s','p','q'][i%4]+'">'+esc(line)+'</code>'+(i%4===3||i===part.length-1?'</div>':'')).join('')+'</div>'+
       (lines.length>320?'<small>仅显示前 80 条记录</small>':'');
   }else html=plain(text);
   return [fmt,note+html];
 }
 async function unpackPrefix(blob){
   const reader=blob.stream().pipeThrough(new DecompressionStream('gzip')).getReader(),parts=[];
   try{
     let size=0;
     while(size<=limit){
       const {value,done}=await reader.read();if(done)break;
       parts.push(value);size+=value.length;
     }
     return new Blob(parts);
   }finally{await reader.cancel()}
 }
 actions.previewMyFile=async key=>{
   const cut=key.indexOf(':'),kind=key.slice(0,cut),id=key.slice(cut+1);
   const row=datasetRows(kind).find(r=>r.id===id);
   if(!row)return toast('文件不存在');
   if(document.querySelector('#file-preview[open]'))return;
   const d=kind==='imports'&&!row.file?bvById(id):null;
   const title=row.name;
   const format=!row.name.includes('.')?'文件':/\.(fastq|fq)\.gz$/i.test(row.name)?'FASTQ.GZ':row.name.split('.').pop().toUpperCase();
   const meta=[format,datasetTabs[kind],d?'内置样本 · '+d.scale:row.name!==title?row.name:''].filter(Boolean).join('　·　');
   const dialog=document.createElement('dialog');
   dialog.id='file-preview';dialog.setAttribute('aria-labelledby','fp-title');
   dialog.innerHTML='<header><div><h1 id="fp-title"></h1><small></small></div>'+
     '<button type="button" aria-label="关闭" autofocus data-button="icon">×</button></header>'+
     '<div class="fp-body" tabindex="0" aria-busy="true">正在读取…</div>';
   const heading=dialog.querySelector('h1'),body=dialog.querySelector('.fp-body');
   heading.title=heading.textContent=title;
   dialog.querySelector('small').textContent=meta;
   dialog.querySelector('button').onclick=()=>dialog.close();
   dialog.onclose=()=>dialog.remove();
   document.body.append(dialog);dialog.showModal();
   try{
     const [type,html]=await renderFile(row,d,dialog);
     if(!dialog.open)return;
     body.innerHTML=html;body.dataset.rendered=type;
   }catch{
     body.textContent=row.unavailable?'来源文件不可用':'无法读取文件内容';
     body.dataset.rendered='error';
   }finally{body.setAttribute('aria-busy','false')}
 };
}
