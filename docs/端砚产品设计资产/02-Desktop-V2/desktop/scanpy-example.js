// This historical example is independent of the user's installed skills.
{
 const sample=/* SCANPY_DATA */null;
 const thread='example-scanpy-pbmc',seedKey='scanpy_example_added';
 if(!LS.get(seedKey,false)){
  if(!SESSIONS.some(s=>s.id===thread)){
   const at=nowStamp(),[n,m]=sample.shape,[name,amount]=sample.groups[0];
   SESSIONS.unshift({id:thread,title:'Scanpy · 单细胞分布示例',at,example:true});
   CONV[thread]=[
    {role:'me',at,text:'用 Scanpy 读取 '+sample.file+'，按已有的细胞类型标注画出 UMAP，并统计各类细胞的数量。',sources:[sample.file]},
    {role:'ai',at,usedTools:['Scanpy'],text:'文件包含 '+n+' 个细胞和 '+m+' 个基因。按 bulk_labels 统计，共有 '+sample.groups.length+' 类细胞，其中树突状细胞（'+name+'）最多，共 '+amount+' 个，占 '+(100*amount/n).toFixed(1)+'%。图中沿用了文件自带的 UMAP 坐标。',cards:[{t:'scanpyMap',id:'scanpy-pbmc-map'}]}
   ];
   keepSoon();
  }
  LS.set(seedKey,true);
 }
 BARE.scanpyMap=1;
 CARD.scanpyMap=()=>{
  const xs=sample.points.map(p=>p[0]),ys=sample.points.map(p=>p[1]);
  const mid=v=>(Math.max(...v)+Math.min(...v))/2;
  const span=v=>Math.max(...v)-Math.min(...v);
  const scale=Math.min(322/span(xs),248/span(ys)),cx=mid(xs),cy=mid(ys);
  const colors=['var(--dry-ink)','var(--ok)','var(--attention)','var(--ink-3)','var(--dry)','var(--ok)','var(--attention)','var(--ink-2)','var(--dry-ink)','var(--ok-ink)'];
  const tone=i=>i<4?colors[i]:'color-mix(in srgb,'+colors[i]+' '+(i<8?68:44)+'%,var(--surface))';
  const marks=sample.groups.map(([name],i)=>'<g data-cloud="'+i+'" fill="'+tone(i)+'">'+sample.points.filter(p=>p[2]===i).map(([x,y])=>'<circle cx="'+(190+(x-cx)*scale).toFixed(2)+'" cy="'+(137-(y-cy)*scale).toFixed(2)+'" r="2.5"/>').join('')+'</g>').join('');
  const legend=sample.groups.map(([name,n],i)=>'<button type="button" data-cloud-key="'+i+'" aria-pressed="false" aria-label="'+esc(name)+'，'+n+' 个细胞"><i style="background:'+tone(i)+'"></i><span>'+esc(name)+'</span><b>'+n+'</b></button>').join('');
  return '<figure class="scanpy-figure"><figcaption>细胞类型分布 <small>UMAP · bulk_labels</small></figcaption>'+
   '<div class="scanpy-body"><svg role="img" aria-label="700 个细胞的二维 UMAP 分布" viewBox="0 0 372 300"><path d="M21 9V275H360" fill="none" stroke="var(--line)"/><g font-size="11" fill="var(--ink-3)" text-anchor="middle"><text x="190" y="294">UMAP 1</text><text transform="translate(13 139) rotate(-90)">UMAP 2</text></g>'+marks+'</svg>'+
   '<div class="scanpy-key" role="group" aria-label="按细胞类型高亮">'+legend+'</div></div>'+
   '<footer><button type="button" data-scanpy-download data-tooltip="下载 H5AD 文件">'+ic('file')+sample.file+'</button><a target="_blank" rel="noopener" href="'+sample.source+'">数据来源 '+ic('open')+'</a></footer></figure>';
 };
 document.addEventListener('click',async e=>{
  if(e.target.closest('[data-scanpy-download]')){
   try{
    const file=await fetch('./assets/examples/'+sample.file);
    if(!file.ok)throw Error('H5AD');
    downloadDatasetBlob(await file.blob(),sample.file);
   }catch{toast('无法读取示例文件，请检查客户端资源。')}
   return;
  }
  const item=e.target.closest('[data-cloud-key]');if(!item)return;
  const host=item.closest('.scanpy-figure'),mark=item.getAttribute('aria-pressed')==='true'?null:item.dataset.cloudKey;
  for(const row of host.querySelectorAll('[data-cloud-key]'))row.setAttribute('aria-pressed',String(row.dataset.cloudKey===mark));
  for(const group of host.querySelectorAll('[data-cloud]'))group.style.opacity=mark===null||mark===group.dataset.cloud?'1':'.12';
 });
}
