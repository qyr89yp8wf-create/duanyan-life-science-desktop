// 病毒暗物质挖掘的产出文件：记录表、记录详情、序列正文和图。数据在 assets/cases/virome.js。
const vm=window.viromeData;
const vmAt=(row,key)=>key.split('.').reduce((v,k)=>v==null?v:Array.isArray(v)?v.map(x=>x?.[k]):v[k],row);
const vmList=v=>{
 if(Array.isArray(v))return v;
 if(typeof v==='string'&&/^\[.*\]$/.test(v))return [...v.matchAll(/["']([^"']+)["']/g)].map(m=>m[1]);
 return v==null||v===''?[]:[v];
};
const vmLabel=k=>vm.labels[k.split('.').at(-1)]||k;
// 字段值的显示文字：有译名的用译名，空值显示「—」，四位以上的计数加千分位。
function vmSay(key,v){
 const f=key.split('.').at(-1);
 if(v===null||v===undefined||v==='')return '—';
 const raw=typeof v==='string'?v:JSON.stringify(v),said=vm.text[f]?.[raw];
 if(said)return said.replace(/^\[(.*)\]$/,'$1').replace(/, /g,'、');
 if(Array.isArray(v))return v.map(x=>vmSay(key,x)).join('、')||'—';
 if(typeof v==='object')return raw;
 if(/taxid|_id$|acc$/.test(f))return String(v);
 return /^\d{4,}$/.test(raw)?Number(raw).toLocaleString('en-US'):typeof v==='number'?String(v).replace(/e/,'E'):raw;
}
const vmState=new Map();
const vmStateOf=id=>{if(!vmState.has(id))vmState.set(id,{page:0,top:0,left:0,detail:'',from:''});return vmState.get(id)};
const vmRows=(c,k)=>c.tables[k].full??=c.tables[k].rows.map(r=>typeof r==='number'?vm.cases.full.tables[k].rows[r]:r);
const vmItems=(c,k)=>c.figures[k].full??=c.figures[k].items.map(r=>typeof r==='number'?vm.cases.full.figures[k].items[r]:r);
const vmCols=t=>vm.columns[t.kind].map(([key,label,filter,target])=>({key,label,num:/range|count/.test(filter),target}));
// 同一条序列可能对应多条映射，所以按文件自己的主键认记录，不按显示的编号。
const vmId=t=>t.pk||vm.columns[t.kind][0][0];
const vmSample=t=>t.example?'<p class="sheet-say">示例数据</p>':'';
const vmBack='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14.5 6-6 6 6 6"/></svg>';

/* ---- 写成文件 ---- */
function vmWrite(t,rows){
 if(t.format==='jsonl')return rows.map(r=>JSON.stringify(r)).join('\n')+'\n';
 if(t.format==='json')return JSON.stringify(t.container==='choices'?{choices:Object.fromEntries(rows.map(({[t.pk]:id,...r})=>[id,r]))}:t.container==='contigs'?{contigs:rows}:rows,null,2)+'\n';
 const head=[...new Set(rows.flatMap(r=>Object.keys(r).filter(k=>typeof r[k]!=='object'||r[k]===null)))];
 return [head,...rows.map(r=>head.map(k=>String(r[k]??'').replace(/[\t\r\n]+/g,' ')))].map(r=>r.join('\t')).join('\n')+'\n';
}

/* ---- 记录表 ---- */
// 从关联编号打开另一份文件里的那条记录；「返回」回到来处。
function vmOpen(from,run,table,id){
 const key=run+':'+table,s=vmStateOf(key);
 if(key===from){s.detail=id;return vmPaint(document.querySelector('#threadDock .vm-view'),key)}
 s.detail=id;s.from=from;openThreadWorkspace('file:'+key);
}
function vmLink(c,run,target,id){
 const t=c.tables[target],key=t&&vmId(t),show=t&&vm.columns[t.kind][0][0],row=t&&(vmRows(c,target).find(r=>r[key]===id)||vmRows(c,target).find(r=>r[show]===id));
 return row?'<button type="button" class="vm-link" data-vm-open="'+esc(target)+'" data-vm-id="'+esc(row[key])+'">'+esc(id)+'</button>':'<span>'+esc(id)+'</span>';
}
function vmCell(c,t,col,row,first){
 const v=vmAt(row,col.key);
 if(first)return '<button type="button" class="vm-link" data-vm-detail="'+esc(row[vmId(t)])+'">'+esc(v)+'</button>';
 if(col.target){const ids=[...new Set(vmList(v).flat())];return ids.length?'<span class="vm-ids">'+ids.map(id=>vmLink(c,'',col.target,id)).join('')+'</span>':'—'}
 return esc(vmSay(col.key,v));
}
function vmTable(box,key){
 const [run,k]=vmSplit(key),c=vmCase(run),t=c.tables[k],rows=vmRows(c,k),cols=vmCols(t);
 box.innerHTML='<p class="sheet-note">'+rows.length+' 行 × '+cols.length+' 列</p><div class="sheet-box vm-box" tabindex="0" role="region" aria-label="'+esc(t.name)+'"><table class="sheet vm-sheet"><thead><tr>'+
  cols.map(x=>'<th'+(x.num?' class="is-num"':'')+'>'+esc(x.label)+'</th>').join('')+'</tr></thead><tbody>'+
  rows.map(r=>'<tr>'+cols.map((x,i)=>'<td'+(x.num?' class="is-num"':'')+'>'+vmCell(c,t,x,r,!i)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'+vmSample(t);
}

/* ---- 记录详情 ---- */
const vmKv=(c,rows)=>'<dl class="vm-kv">'+rows.map(([k,v,target])=>'<div><dt>'+esc(k)+'</dt><dd>'+(target&&vmList(v).length?'<span class="vm-ids">'+[...new Set(vmList(v).flat())].map(id=>vmLink(c,'',target,id)).join('')+'</span>':esc(v))+'</dd></div>').join('')+'</dl>';
const vmSection=(title,html,note='')=>'<section class="vm-part"><h4>'+esc(title)+'</h4>'+(note?'<p class="vm-note">'+esc(note)+'</p>':'')+html+'</section>';
const vmGrid=(cols,rows)=>rows.length?'<div class="sheet-box"><table class="sheet"><thead><tr>'+cols.map(([,l])=>'<th>'+esc(l)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+cols.map(([k])=>{const v=vmSay(k,k==='query_coverage'&&r[k]!==''&&r[k]!=null?(r[k]*100).toFixed(1)+'%':r[k]);return '<td title="'+esc(v)+'">'+esc(v)+'</td>'}).join('')+'</tr>').join('')+'</tbody></table></div>':'<p class="vm-none">未检出结构域命中</p>';
const vmHits=[['analysis','数据库'],['signature_acc','结构域编号'],['signature_desc','描述'],['aa_start','起点 / aa'],['aa_end','终点 / aa'],['score_or_evalue','得分 / E 值'],['score_type','得分类型'],['query_coverage','查询覆盖比例']];
const vmTargets={contig_id:'contigs',genome_id:'genomes',rdrp_ids:'rdrps',source_species_id:'labeling',species_id:'labeling',rdrp_final_contig_ids:'assembly',original_contig_ids:'discovery'};
const vmTarget=(c,k,f)=>{const same={rdrpLabels:{contig_id:'assembly'},annotation:{contig_id:'assembly'}}[k]?.[f]||vmTargets[f];return same&&same!==k&&c.tables[same]?same:''};
const vmSeqBlock=(name,seq,unit,note='')=>'<div class="vm-seq-block" data-vm-seq="'+esc(name)+'"><header><strong>'+esc(name)+'</strong><span>'+(seq?seq.length.toLocaleString('en-US')+' '+unit:'')+'</span></header>'+(note?'<p class="vm-note">'+esc(note)+'</p>':'')+
 (seq?'<div class="vm-seq-scroll" tabindex="0" role="region" aria-label="'+esc(name)+'">'+seq.match(/.{1,60}/g).map((row,i)=>'<div><i>'+(i*60+1)+'</i><code>'+row.match(/.{1,10}/g).join(' ')+'</code><i>'+(i*60+row.length)+'</i></div>').join('')+'</div>':'<p class="vm-none">本条记录未提供序列正文</p>')+'</div>';
const vmFold=(title,html)=>'<details class="vm-sub"><summary>'+esc(title)+'</summary>'+html+'</details>';
// 只有最终交付的三份文件带序列正文，默认收起。
function vmSequence(k,r){
 const n=v=>(v?.length||0).toLocaleString('en-US');
 if(k==='rdrps')return ['AA','氨基酸 · '+n(r.rdrp_aa_seq)+' aa',()=>vmSeqBlock('RdRp 氨基酸序列',r.rdrp_aa_seq,'aa')];
 if(k==='contigs')return ['NT','核酸与蛋白 · '+n(r.nt_seq)+' nt',()=>vmSeqBlock('组装核酸序列',r.nt_seq,'nt')+(r.cds||[]).map((x,i)=>vmFold('CDS '+(i+1)+' · '+x.cds_id,vmSeqBlock('CDS 核酸序列',x.nt_seq,'nt','按结果文件中的 CDS 方向展示。')+vmSeqBlock('蛋白氨基酸序列',x.aa_seq,'aa'))).join('')];
 if(k!=='genomes')return null;
 const s=r.nt_sequence,joined=r.nt_sequence_representation==='artificial_100N_join_not_assembly';
 return ['NT','核酸 · '+n(s)+' nt'+(joined?' · 人工串联':''),()=>!joined||!s?vmSeqBlock('基因组核酸序列',s,'nt'):
  '<p class="vm-note">按片段展示。导出的串联序列在相邻片段之间插入 '+r.artificial_gap_nt+' 个 N，这些间隔不属于真实序列。</p>'+
  r.segments.map(x=>vmSeqBlock(x.contig_id,s.slice(x.start-1,x.end),'nt','在串联序列中的位置：'+vmSay('start',x.start)+'–'+vmSay('end',x.end)+' nt')).join('')+vmFold('导出串联序列 · 含人工间隔',vmSeqBlock('串联核酸序列',s,'nt'))];
}
function vmDetail(box,key){
 const [run,k]=vmSplit(key),c=vmCase(run),t=c.tables[k],s=vmStateOf(key),id=vmId(t),r=vmRows(c,k).find(x=>x[id]===s.detail);
 if(!r){s.detail='';return vmTable(box,key)}
 const seq=vmSequence(k,r),parts=[];
 const kv=(keys,src=r)=>vmKv(c,keys.filter(x=>vmAt(src,x)!==undefined).map(x=>{const target=vmTarget(c,k,x),v=vmAt(src,x);return [vmLabel(x),target?vmList(v).length?v:'—':vmSay(x,v),target]}));
 parts.push(vmSection('基本信息',kv(vm.basics[t.kind])));
 for(const [title,from,keys,note] of vm.sections[k==='annotation'&&t.kind!=='annotation'?'':k]||[]){
  if(from){const src=r[from];if(src&&keys.some(x=>src[x]!==undefined))parts.push(vmSection(title,kv(keys,src),note));else if(k==='assembly')parts.push(vmSection(title,vmKv(c,[['覆盖率','—'],['平均深度','—']]),run.includes('noreads')?'未提供 reads，没有读段支持指标。':'本次未附覆盖率和平均深度。'));continue}
  if(title==='nt_locations')parts.push(vmSection('核酸位置',vmGrid([['start','起点 / nt'],['end','终点 / nt'],['strand','链方向'],['coordinate_system','坐标体系']],r.nt_locations||[])));
  if(title==='annotation_hits')parts.push(vmSection('蛋白结构域',vmGrid(vmHits,r.annotation_hits||[])));
  if(title==='segments')parts.push(vmSection('包含的序列','<ul class="vm-segments">'+(r.segments||[]).map(x=>'<li>'+vmLink(c,'','contigs',x.contig_id)+'<span>长度 '+vmSay('nt_length',x.nt_length)+' nt · 位置 '+vmSay('start',x.start)+'–'+vmSay('end',x.end)+' nt</span></li>').join('')+'</ul>'));
  if(title==='cds')parts.push(vmSection('注释与结构信息',(r.cds||[]).map((x,i)=>'<details class="vm-cds" open><summary>CDS '+(i+1)+' · '+esc(x.cds_id)+'</summary>'+
   vmKv(c,['start','end','strand','aa_length','annotation_status.status','annotation_status.databases_completed','translation_validation'].filter(f=>vmAt(x,f)!==undefined).map(f=>[vmLabel(f),vmSay(f,vmAt(x,f))]))+
   '<h5>蛋白结构域</h5>'+vmGrid(vmHits,Object.entries(x.annotation||{}).flatMap(([db,hits])=>Array.isArray(hits)?hits.map(h=>({...h,analysis:db})):[]))+'</details>').join('')||'<p class="vm-none">未提供 CDS 记录</p>'));
  if(title==='members')parts.push(vmSection('节段成员',vmGrid([['segment_slot','节段'],['contig_id','序列编号'],['contig_length','长度 / nt'],['reference_protein','参考蛋白'],['ref_start','参考起点 / aa'],['ref_end','参考终点 / aa'],['coverage','参考覆盖比例 / %']],(r.members||[]).map(x=>({...x})))));
 }
 box.innerHTML='<button type="button" class="vm-back" data-vm-back>'+vmBack+'返回</button><h3 class="vm-title">'+esc(r[vm.columns[t.kind][0][0]])+'</h3>'+vmSample(t)+
  (seq?'<section class="vm-seq"><button type="button" class="vm-seq-top" data-vm-seqs aria-expanded="false"><b>'+seq[0]+'</b><span><strong>序列正文</strong><small>'+seq[1]+'</small></span><em>展开</em></button><div class="vm-seq-body" hidden></div></section>':'')+parts.join('');
 box._seq=seq?.[2]&&(()=>(c===vm.cases.raw&&t.example?'<p class="vm-note">占位序列：N 和 X 仅用于占位，不是真实的核酸或蛋白序列。</p>':'')+seq[2]());
}
const vmSplit=key=>{const i=key.lastIndexOf(':');return [key.slice(0,i),key.slice(i+1)]};
const vmCase=run=>vm.cases[run.split('/')[1]];
function vmPaint(box,key){const s=vmStateOf(key);s.detail?vmDetail(box,key):vmTable(box,key)}
function vmMount(host,key){
 const box=document.createElement('div');box.className='vm-view';host.replaceChildren(box);
 const page=()=>box.closest('.dock-page'),s=vmStateOf(key),[run]=vmSplit(key);
 const keep=()=>{s.top=page()?.scrollTop||0;s.left=box.querySelector('.vm-box')?.scrollLeft||0};
 const place=()=>{const p=page(),wide=box.querySelector('.vm-box');if(wide)wide.scrollLeft=s.left;if(p)p.scrollTop=s.top};
 vmPaint(box,key);
 if(!s.detail)requestAnimationFrame(()=>requestAnimationFrame(place));
 box.addEventListener('click',event=>{
  const b=event.target.closest('button');if(!b)return;const d=b.dataset;
  if('vmDetail' in d){keep();s.detail=d.vmDetail;s.from='';vmDetail(box,key);page()?.scrollTo(0,0);box.querySelector('.vm-back').focus({preventScroll:true})}
  else if('vmOpen' in d){if(!s.detail)keep();vmOpen(key,run,d.vmOpen,d.vmId)}
  else if('vmBack' in d){const from=s.from;s.detail='';s.from='';if(from)return openThreadWorkspace('file:'+from);vmTable(box,key);place()}
  else if('vmSeqs' in d){
   const body=b.nextElementSibling,open=body.hidden;body.hidden=!open;b.setAttribute('aria-expanded',String(open));b.querySelector('em').textContent=open?'收起':'展开';
   if(open&&!body.childElementCount){body.innerHTML=box._seq();body.querySelectorAll('.vm-seq-block').forEach(part=>{const text=()=>[...part.querySelectorAll('code')].map(x=>x.textContent).join('').replace(/\s/g,'');if(part.querySelector('code'))part.querySelector('header').append(dockCopy('复制 '+part.dataset.vmSeq,{text},()=>part.querySelector('.vm-seq-scroll')))})}
  }
 });
}

/* ---- 图 ---- */
const vmInk={ink:'#0B1A2E',text:'#2C3E54',mute:'#566B80',line:'#D3DCE4',soft:'#EAF1F8',mark:'#D65A3C',markSoft:'#FDEEE8',markInk:'#A2402F'};
const vmHues=['#1F4E8C','#4F8FCB','#8DB8DF','#2F7F8F','#7FB7B5','#B9CBDC'];
const vmCats={RNA_Virus:'RNA 病毒',DNA_Virus:'DNA 病毒',Phage:'噬菌体',Host:'宿主',Bacteria:'细菌',Fungi:'真菌',Plant:'植物',Archaea:'古菌',Other:'其他',ERV:'内源逆转录',Unknown:'分类未知',Unclassified:'分类未知',No_Hit:'无 nr 命中',No_hit:'无 nr 命中','Unannotated (no nr hit)':'无 nr 命中'};
const vmPen=document.createElement('canvas').getContext('2d'),vmFont='"PingFang SC","Microsoft YaHei",system-ui,sans-serif';
const vmWide=(s,size=12,weight=400)=>{vmPen.font=weight+' '+size+'px '+vmFont;return vmPen.measureText(s).width};
const vmCut=(s,room,size=12,weight=400)=>{if(vmWide(s,size,weight)<=room)return s;let a=s;while(a.length>1&&vmWide(a+'…',size,weight)>room)a=a.slice(0,-1);return a+'…'};
const vmT=(x,y,s,o={})=>'<text x="'+x+'" y="'+y+'" font-size="'+(o.size||12)+'" font-weight="'+(o.weight||400)+'" fill="'+(o.fill||vmInk.text)+'"'+(o.end?' text-anchor="'+o.end+'"':'')+'>'+esc(s)+'</text>';
const vmR=(x,y,w,h,fill,o='')=>'<rect x="'+x+'" y="'+y+'" width="'+Math.max(1,w)+'" height="'+h+'" rx="3" fill="'+fill+'" '+o+'/>';
const vmFmt=n=>Number(n).toLocaleString('en-US');
const vmStep=(max,w)=>{const raw=max/Math.max(2,Math.floor(w/90)),p=10**Math.floor(Math.log10(raw));return [1,2,5,10].map(n=>n*p).find(n=>n>=raw)};
function vmAxis(x,y,w,max,label){
 const step=Math.max(1,vmStep(max,w));let out='<path d="M'+x+' '+y+'h'+w+'" stroke="'+vmInk.line+'"/>';
 for(let v=0;v<=max;v+=step)out+='<path d="M'+(x+v/max*w)+' '+y+'v4" stroke="'+vmInk.line+'"/>'+vmT(x+v/max*w,y+18,vmFmt(v),{size:11,fill:vmInk.mute,end:v?'middle':'start'});
 return out+vmT(x+w/2,y+38,label,{size:11,fill:vmInk.mute,end:'middle'});
}
const vmDraw={
 discovery(d,W){
  const cats=[...d.cats].sort((a,b)=>b[1]-a[1]),side=W>=620,ring=170,left=16+Math.max(...cats.map(([k])=>vmWide(vmCats[k]||k))),right=side?W-ring-56:W,room=right-left-118,max=cats[0][1],pc=n=>(n/d.total*100).toFixed(n/d.total<.001?2:1)+'%';
  let y=side?20:ring+44,out='',hue=0;const tone=cats.map(([k])=>k==='RNA_Virus'?vmInk.mark:/no_?hit|unanno/i.test(k)?'#D5DEE7':vmHues[hue++%vmHues.length]);
  const cx=side?W-ring/2-10:W/2,cy=side?20+ring/2:ring/2+14,R=ring/2,r=R*.62;let a=-Math.PI/2;
  cats.forEach(([,n],i)=>{const b=a+n/d.total*Math.PI*2,p=(q,t)=>(cx+q*Math.cos(t)).toFixed(2)+' '+(cy+q*Math.sin(t)).toFixed(2),big=b-a>Math.PI?1:0;out+='<path d="M'+p(R,a)+'A'+R+' '+R+' 0 '+big+' 1 '+p(R,b)+'L'+p(r,b)+'A'+r+' '+r+' 0 '+big+' 0 '+p(r,a)+'Z" fill="'+tone[i]+'" stroke="#fff" stroke-width="1"/>';a=b});
  out+=vmT(cx,cy+2,vmFmt(d.total),{size:20,weight:600,fill:vmInk.ink,end:'middle'})+vmT(cx,cy+20,'条组装序列',{size:11,fill:vmInk.mute,end:'middle'});
  cats.forEach(([k,n],i)=>{const hot=k==='RNA_Virus',o={fill:hot?vmInk.markInk:vmInk.text,weight:hot?600:400};out+=vmT(left-10,y+13,vmCats[k]||k,{...o,end:'end'})+vmR(left,y+3,n/max*room,13,tone[i])+vmT(left+Math.max(1,n/max*room)+8,y+13,vmFmt(n)+'（'+pc(n)+'）',o);y+=26});
  return [Math.max(y+8,side?ring+40:0),out];
 },
 assembly(d,W){
  const verdict={tileable:'可拼合',single_per_segment:'每节段一条'}[d.verdict]||d.verdict,sure={high:'高置信度',medium:'中等置信度',low:'低置信度'}[d.confidence]||d.confidence;
  const names={'RNA-dependent RNA polymerase':'RNA 依赖的 RNA 聚合酶','glycoprotein precursor':'糖蛋白前体',nucleoprotein:'核蛋白',nucleocapsid:'核衣壳蛋白','nucleocapsid protein':'核衣壳蛋白','nonstructural protein':'非结构蛋白'};
  let y=18,out=vmT(0,y,vmCut([d.family,'节段 '+d.seen+' / '+d.expect,'总长 '+vmFmt(d.nt)+' nt',verdict,sure].join(' · '),W),{fill:vmInk.mute});y+=30;
  d.slots.forEach(([slot,nt,members],i)=>{
   const max=Math.max(...members.map(m=>m.len)),x=0,w=W-14,tone=vmHues[[0,3,1][i%3]];
   out+=vmT(0,y,'节段 '+slot,{size:14,weight:600,fill:vmInk.ink})+vmT(vmWide('节段 '+slot,14,600)+10,y,members.length+' 条序列 · '+vmFmt(nt)+' nt',{fill:vmInk.mute});y+=12;
   for(const m of members){
    const rw=m.len/max*w;out+=vmR(x,y,rw,20,vmInk.soft,'stroke="'+vmInk.line+'"')+vmT(x+8,y+14,vmCut(m.ref+' · '+(names[m.product]||m.product)+' · '+vmFmt(m.len)+' aa',rw-14,11),{size:11});
    out+=vmR(x+(m.a-1)/max*w,y+24,(m.b-m.a+1)/max*w,14,tone);y+=54;
    out+=vmT(0,y,vmCut(m.id+(m.rdrp?' · 含 RdRp':''),W),{size:12,weight:500,fill:vmInk.ink});y+=17;
    out+=vmT(0,y,vmCut([vmFmt(m.nt)+' nt',m.role==='primary'?'主片段':'补片段','氨基酸一致性 '+(m.identity==null?'—':m.identity+'%'),'参考覆盖 '+m.cover+'%','深度 '+(m.depth==null?'—':vmFmt(Math.round(m.depth))+'×')].join(' · '),W,11),{size:11,fill:vmInk.mute});y+=16;
   }
   out+=vmAxis(x,y,w,max,'参考蛋白位置（aa）');y+=70;
  });
  return [y-20,out];
 },
 hits(rows,y,W,max){
  let out='';const w=W-14;
  for(const [db,acc,desc,a,b] of [...rows].sort((p,q)=>p[3]-q[3])){
   const range=vmFmt(a)+'–'+vmFmt(b),rw=vmWide(range,11);
   out+=vmT(0,y+12,vmCut(acc+' · '+(desc&&desc!=='-'?desc:db),W-rw-22),{fill:vmInk.text})+vmT(W-2,y+12,range,{size:11,fill:vmInk.mute,end:'end'})+vmR(0,y+19,w,8,'#F1F5F9')+vmR((a-1)/max*w,y+19,(b-a+1)/max*w,8,/Pfam/.test(db)?vmHues[0]:/示例/.test(db)?'#8DA0B3':vmHues[1]);y+=40;
  }
  return [y,out];
 },
 arrow(x,y,w,back,hot,label){
  const h=30,t=Math.min(14,w/2),path=back?'M'+x+' '+(y+h/2)+'l'+t+' -'+h/2+'H'+(x+w)+'v'+h+'H'+(x+t)+'z':'M'+x+' '+y+'H'+(x+w-t)+'l'+t+' '+h/2+'l-'+t+' '+h/2+'H'+x+'z',fits=vmWide(label,12,500)<w-24;
  return '<path d="'+path+'" fill="'+(hot?vmInk.markSoft:vmInk.soft)+'" stroke="'+(hot?vmInk.mark:vmHues[1])+'" stroke-width="1.2" stroke-linejoin="round"/>'+(fits?vmT(x+w/2,y+19,label,{weight:500,fill:hot?vmInk.markInk:vmInk.ink,end:'middle'}):vmT(x,y+h+15,vmCut(label,400),{size:11,fill:hot?vmInk.markInk:vmInk.ink}));
 },
 annotation(d,W){
  let out=vmT(0,16,vmFmt(d.aa)+' aa · '+d.hits.length+' 个结构域命中',{fill:vmInk.mute})+vmDraw.arrow(1,32,W-15,false,false,'蛋白 · '+vmFmt(d.aa)+' aa'),y=82;
  const [end,rows]=vmDraw.hits(d.hits,y,W,d.aa);out+=rows;y=end;
  if(!d.hits.length){out+=vmT((W-14)/2,y+8,'未检出结构域命中',{fill:vmInk.mute,end:'middle'});y+=30}
  return [y+58,out+vmAxis(0,y+8,W-14,d.aa,'蛋白位置（aa）')];
 },
 export(d,W){
  const level=vm.text.level[d.level]||d.level,kind=[d.species&&d.species!==d.id&&!/^unknown|unassigned/i.test(d.species)?d.species:'',d.family&&!/^unknown|unassigned/i.test(d.family)?d.family:'','完整度：'+level].filter(Boolean).join(' · ');
  let out=vmT(0,16,vmCut(kind,W),{fill:vmInk.mute}),y=46;const w=W-14;
  for(const t of d.tracks){
   const slot=/^contig$/i.test(t.slot||'')?'':t.slot||'';
   out+=vmT(0,y,vmCut(t.id,W),{size:13,weight:600,fill:vmInk.ink});y+=18;out+=vmT(0,y,vmCut([slot,vmFmt(t.nt)+' nt',t.hits.length+' 个结构域命中'].filter(Boolean).join(' · '),W,11),{size:11,fill:vmInk.mute});y+=14;
   out+='<path d="M0 '+(y+15)+'H'+w+'" stroke="'+vmInk.line+'" stroke-width="2"/>';
   t.cds.forEach(([a,b,strand,aa,hot],i)=>out+=vmDraw.arrow((a-1)/t.nt*w,y,Math.max(8,(b-a+1)/t.nt*w),strand==='-',hot,'ORF'+(i+1)+'（'+(strand==='-'?'−':'+')+'，'+vmFmt(aa)+' aa）'+(hot?' · 含 RdRp':'')));y+=56;
   const [end,rows]=vmDraw.hits(t.hits,y,W,t.nt);out+=rows;y=end;
   if(!t.hits.length){out+=vmT(w/2,y+4,'未检出结构域命中',{fill:vmInk.mute,end:'middle'});y+=22}
   out+=vmAxis(0,y+6,w,t.nt,'组装序列核酸位置（nt）');y+=86;
  }
  return [y-26,out];
 }
};
const vmFigure={discovery:['文库组成','','library'],assembly:['节段组装','选择节段组','segments'],annotation:['蛋白结构域','选择蛋白','domains'],export:['ORF 与蛋白结构域','选择基因组','orf']};
const vmFigName=(k,d)=>k==='assembly'?d.name:k==='discovery'?'文库组成':d.id;
function vmSvg(k,d,W){const [h,body]=vmDraw[k](d,W);return '<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+h+'" viewBox="0 0 '+W+' '+h+'" font-family="'+vmFont.replace(/"/g,"'")+'" role="img" aria-label="'+esc(vmFigure[k][0]+'，'+vmFigName(k,d))+'">'+body+'</svg>'}
// 图片文件带标题，单独拿出去也知道画的是哪一条。
async function vmPng(c,k,d){
 const W=960,pad=32,svg=vmSvg(k,d,W),h=+svg.match(/height="([\d.]+)"/)[1],title=vmFigure[k][0]+' · '+(k==='discovery'?c.sample:vmFigName(k,d));
 const whole='<svg xmlns="http://www.w3.org/2000/svg" width="'+(W+pad*2)+'" height="'+(h+pad*2+36)+'" font-family="'+vmFont.replace(/"/g,"'")+'"><rect width="100%" height="100%" fill="#fff"/>'+vmT(pad,pad+16,title,{size:18,weight:600,fill:vmInk.ink})+(c.figures[k].example?vmT(W+pad,pad+14,'示例数据',{fill:vmInk.mute,end:'end'}):'')+svg.replace('<svg ','<svg x="'+pad+'" y="'+(pad+36)+'" ')+'</svg>';
 const image=new Image();image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(whole);await image.decode();
 const canvas=document.createElement('canvas');canvas.width=image.width*2;canvas.height=image.height*2;const ctx=canvas.getContext('2d');ctx.scale(2,2);ctx.drawImage(image,0,0);
 return new Promise((ok,no)=>canvas.toBlob(b=>b?ok(b):no(Error('png')),'image/png'));
}
const vmPngName=(k,d)=>vmFigure[k][0].replace(/\s/g,'')+(k==='discovery'?'':'_'+vmFigName(k,d).replace(/[\\/:*?"<>|\s]+/g,'_'))+'.png';
function vmPicture(host,key){
 const [run,name]=vmSplit(key),k=name.slice(4),c=vmCase(run),items=vmItems(c,k),s=vmStateOf(key),box=document.createElement('div');box.className='vm-view';host.replaceChildren(box);
 const many=items.length>1;let width=0;
 box.innerHTML=(many?'<div class="vm-pick"><select aria-label="'+vmFigure[k][1]+'">'+items.map((d,i)=>'<option value="'+i+'"'+(i===s.page?' selected':'')+'>'+esc(vmFigName(k,d))+'</option>').join('')+'</select></div>':'')+'<div class="vm-figure"></div>'+vmSample(c.figures[k]);
 const stage=box.querySelector('.vm-figure'),pick=box.querySelector('select');
 const draw=()=>{const W=Math.floor(stage.clientWidth-32);if(W<200)return;width=stage.clientWidth;stage.innerHTML=vmSvg(k,items[s.page],Math.min(W,1040))};
 pick?.addEventListener('change',()=>{s.page=+pick.value;draw()});
 new ResizeObserver((_,watch)=>{if(!stage.isConnected&&width)return watch.disconnect();if(stage.clientWidth!==width)draw()}).observe(stage);
 draw();
}

/* ---- 文件清单 ---- */
const vmFileCache=new Map();
function vmFiles(run,name){
 if(vmFileCache.has(run))return vmFileCache.get(run);
 const c=vm.cases[name],table=k=>{const t=c.tables[k],key=run+':'+k;return t&&{id:key,name:t.file,d:{kind:t.name,mime:'text/plain;charset=utf-8',view:box=>vmMount(box,key),make:()=>vmWrite(t,vmRows(c,k)),text:()=>vmRows(c,k).map(r=>vmCols(t).map(x=>vmSay(x.key,vmAt(r,x.key))).join('  ')).join('\n')}}};
 const figure=k=>{if(!c.figures[k])return null;const items=vmItems(c,k),many=items.length>1,key=run+':fig-'+k,title=vmFigure[k][0].replace(/\s/g,'');
  const one=()=>vmPng(c,k,items[0]);
  return {id:key,name:title+(many?'_'+items.length+'张.zip':'.png'),d:{kind:'图片',view:box=>vmPicture(box,key),text:()=>items.map(d=>vmFigName(k,d)).join('\n'),...(many?{make:async()=>{const list=[];for(const d of items)list.push([vmPngName(k,d),new Uint8Array(await (await vmPng(c,k,d)).arrayBuffer())]);return zipBlob(list)}}:{png:one,make:one})}}};
 const p=c.preparation,ready=p&&{id:run+':preparation',name:'preparation_manifest.json',d:{kind:'预处理结果',make:()=>JSON.stringify({sample:c.sample,statistics:Object.fromEntries(p.values),outputs:p.files.map(([file,label,bytes])=>({file,label,bytes}))},null,2)+'\n',
  view:box=>{box.innerHTML='<div class="vm-view">'+vmSection('统计',vmKv(c,p.values.map(([k,v])=>[k,vmFmt(v)])))+vmSection('产出',vmKv(c,p.files.map(([file,label,bytes])=>[label,file+' · '+vmBytes(bytes)])))+'</div>'}}};
 // 图排在数据表前面，打开分栏先看到图。
 const files=[figure('discovery'),figure('assembly'),figure('export'),figure('annotation'),table('genomes'),table('contigs'),table('rdrps'),ready,table('discovery'),table('assembly'),table('segmentDemo'),table('annotation'),table('labeling'),table('rdrpLabels')].filter(Boolean);
 vmFileCache.set(run,files);return files;
}
const vmBytes=n=>n>=1e9?(n/1e9).toFixed(1)+' GB':(n/1e6).toFixed(1)+' MB';
if(vm)(window.artifactSources??=[]).push(messages=>messages.flatMap((m,index)=>m.role==='ai'&&vm.cases[m.virome]?vmFiles('vm'+S.sid+'-'+index+'/'+m.virome,m.virome).map(f=>({...f,index})):[]));
