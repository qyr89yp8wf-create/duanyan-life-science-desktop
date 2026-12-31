// Configuration only. Commands and variable references are never evaluated here.
const connectorKey='desktop_mcp_v1';
const connectors=()=>{
 const saved=LS.get(connectorKey,[]);
 if(!LS.get('connector_examples_v1',false)){
   const examples=[
     {id:'reference-library',name:'文献管理',type:'stdio',command:'reference-mcp',args:['--library','papers'],env:[['LANG','zh_CN.UTF-8'],['LOG_LEVEL','info']],pass:['USERPROFILE','TEMP'],cwd:'~/Documents/Research',enabled:true},
     {id:'research-catalog',name:'研究数据目录',type:'http',url:'https://catalog.example.com/mcp',headers:[['Accept-Language','zh-CN']],enabled:false}
   ];
   for(const entry of examples)if(!saved.some(x=>x.id===entry.id||x.name===entry.name||entry.url&&x.url===entry.url))saved.push(entry);
   LS.set(connectorKey,saved);LS.set('connector_examples_v1',true);
 }
 return saved;
};
const trashIcon='/* CONNECTOR_TRASH */',addIcon='/* CONNECTOR_PLUS */';
let connectorQuery='';
function connectorList(){
 const list=connectors().filter(x=>[x.name,x.command,x.url,x.type==='stdio'?'stdio':'Streamable HTTP'].join(' ').toLowerCase().includes(connectorQuery.trim().toLowerCase()));
 const rows=list.map(x=>{
   const local=x.type==='stdio';
   return '<li class="skill-row" data-connector="'+quoted(x.id)+'"><span class="skill-icon">'+toolIcon(local?'lit':'database')+'</span>'+
    '<div class="skill-label"><strong>'+esc(x.name)+'</strong><p>'+esc(local?'STDIO · '+x.command:'Streamable HTTP · '+x.url)+'</p></div>'+
    '<div class="skill-actions"><button class="rw-btn link" data-service="detail">查看详情</button>'+
    '<button type="button" data-service="toggle" class="skill-switch" role="switch" aria-checked="'+x.enabled+'" aria-label="'+quoted((x.enabled?'停用':'启用')+x.name)+'"></button></div></li>';
 }).join('');
 return '<section class="skill-section"><header><h2>我的连接器</h2><span>'+list.length+'</span></header>'+
 (rows?'<ul>'+rows+'</ul>':'<div class="skill-empty">'+(connectorQuery?'暂无匹配的连接器':'暂无连接器')+'</div>')+'</section>';
}
function connectorPage(){
 return page('<header class="rw-head skill-head"><h1>工具</h1></header><div class="tool-bar">'+tabs()+'<div class="ds-bar"><div class="rw-filters"><input type="search" data-connector-query value="'+quoted(connectorQuery)+'" placeholder="搜索连接器名称或地址" aria-label="搜索连接器"></div></div></div><div class="shelf-list" id="connector-list">'+connectorList()+'</div>');
}
function refreshConnectors(list){
 if(list)LS.set(connectorKey,list);
 const host=document.getElementById('connector-list');
 if(host)host.innerHTML=connectorList();else if(S.route==='connectordetail')render();
}
document.addEventListener('input',e=>{
 if(e.target.matches('[data-connector-query]')){connectorQuery=e.target.value;refreshConnectors()}
});
document.addEventListener('click',e=>{
 const target=e.target.closest('#connector-list [data-service],#connector-list [data-connector]');
 if(!target)return;

 const id=target.closest('[data-connector]').dataset.connector,list=connectors(),item=list.find(x=>x.id===id);
 if(!item)return;
 if(target.dataset.service!=='toggle'){leaveShelf();currentConnector=id;sessionStorage.setItem('connector-detail-key',id);return go('connectordetail');}
 item.enabled=!item.enabled;refreshConnectors(list);
 document.querySelector('#connector-list [data-connector="'+CSS.escape(id)+'"] [role=switch]')?.focus({preventScroll:true});
});
// 连接器详情：和领域工具同一个结构。环境变量和请求头可能含密钥，只列名称。
let currentConnector=sessionStorage.getItem('connector-detail-key')||'';
const connectorOf=()=>connectors().find(x=>x.id===currentConnector);
actions.connectorEdit=()=>connectorDialog(connectorOf());
actions.connectorRemove=async()=>{
 const item=connectorOf();if(!item)return;
 if(!await showDialog('卸载「'+item.name+'」？','<p>卸载后将删除此连接器的配置。</p>',true))return;
 LS.set(connectorKey,connectors().filter(x=>x.id!==item.id));actions.toolShelfBack();toast('已卸载「'+item.name+'」。');
};
actions.connectorToggle=()=>{
 const list=connectors(),item=list.find(x=>x.id===currentConnector);if(!item)return;
 item.enabled=!item.enabled;LS.set(connectorKey,list);render();document.querySelector('#view .detail-actions .skill-switch')?.focus({preventScroll:true});
};
V.connectordetail=()=>{
 const x=connectorOf();
 if(!x)return page('<article class="td-sheet">'+detailHeader(backToShelf(),'连接器详情','')+hint('未找到该连接器，可能已被卸载。')+'</article>');
 const local=x.type==='stdio',kind=local?'STDIO':'Streamable HTTP';
 const rows=(local?['args','env','pass']:['headers']).map(key=>{
  const list=x[key]||[],secret=['env','headers'].includes(key);
  return '<h2>'+parameterKinds[key][0]+'</h2>'+(list.length?'<ul>'+list.map(v=>'<li><code>'+esc(Array.isArray(v)?v[0]:v)+'</code>'+(secret?'　值已设置':'')+'</li>').join('')+'</ul>':'<p>未设置</p>');
 }).join('');
 return page('<article class="td-sheet">'+detailHeader(backToShelf(),x.name,'连接器 · '+kind,
  btn('编辑','connectorEdit')+btn('卸载','connectorRemove','','danger')+
  '<button type="button" class="skill-switch" role="switch" aria-checked="'+!!x.enabled+'" data-rw="connectorToggle" aria-label="'+quoted((x.enabled?'停用':'启用')+x.name)+'" data-tooltip="'+(x.enabled?'停用':'启用')+'"></button>','','<span class="td-icon">'+toolIcon(local?'lit':'database')+'</span>')+
  (x.enabled?'':'<p class="td-off" role="status">该连接器已停用。</p>')+
  detailCards(local?'本机 MCP 服务，通过启动命令连接。':'远程 MCP 服务，通过服务地址连接。',local?[['启动命令',x.command],['工作目录',x.cwd||'未设置']]:[['服务地址',x.url]],'',rows)+'</article>');
};
NAV_PARENT.connectordetail='shelf';NAVNAME.connectordetail='连接器详情';NAV_ROUTE.connectordetail=1;
const parameterKinds={
 args:['参数','添加参数','参数值'],env:['环境变量','添加环境变量','变量名','值'],
 pass:['环境变量传递','添加变量','变量名'],headers:['请求头','添加请求头','名称','值']
};
function paramRow(key,value=''){
 const [label,,...fields]=parameterKinds[key];
 return '<div class="connector-param">'+fields.map((placeholder,i)=>'<input class="input" aria-label="'+label+' '+placeholder+'" placeholder="'+placeholder+'" value="'+quoted(Array.isArray(value)?value[i]:value)+'">').join('')+
 '<button type="button" data-remove aria-label="删除'+label+'">'+trashIcon+'</button></div>';
}
function connectorDialog(item){
 if(!item)return;
 const input=(key,title,hint,required=false)=>'<label>'+title+'<input class="input" name="'+key+'" placeholder="'+hint+'" value="'+quoted(item?.[key]||'')+'" '+(required?'required':'')+'></label>';
 const group=key=>'<section data-params="'+key+'"><strong>'+parameterKinds[key][0]+'</strong>'+
 (item?.[key]||[]).map(value=>paramRow(key,value)).join('')+'<button type="button" data-add>'+addIcon+parameterKinds[key][1]+'</button></section>';
 const type=item?.type||'http';
 const html='<form id="connector-form" autocomplete="off"><div class="connector-fields">'+input('name','连接器名称','输入名称',true)+
 '<label>服务器类型<select data-dressed="1" name="type" class="input" disabled><option value="http">Streamable HTTP</option><option value="stdio" '+(type==='stdio'?'selected':'')+'>STDIO</option></select></label></div>'+
 '<fieldset data-transport="http">'+input('url','服务地址','https://example.com/mcp',true)+group('headers')+'</fieldset>'+
 '<fieldset data-transport="stdio">'+input('command','启动命令','输入可执行文件名称或路径',true)+group('args')+group('env')+group('pass')+input('cwd','工作目录','~/code')+'</fieldset></form>';
 showDialog('编辑「'+item.name+'」',html,false,d=>{
   const form=d.querySelector('form'),fields=form.elements;
   d.classList.add('connector-dialog');
   d.insertAdjacentHTML('beforeend','<footer>'+'<button class="rw-btn" data-close>取消</button><button class="rw-btn primary" form="connector-form">保存</button></footer>');
   function change(){
     for(const section of form.querySelectorAll('fieldset'))section.hidden=section.disabled=section.dataset.transport!==fields.type.value;
   }
   fields.type.onchange=change;change();
   form.onclick=e=>{
     const b=e.target.closest('button');if(!b)return;
     if(b.hasAttribute('data-remove'))b.parentNode.remove();
     else if(b.hasAttribute('data-add')){
       b.insertAdjacentHTML('beforebegin',paramRow(b.parentNode.dataset.params));b.previousElementSibling.firstElementChild.focus();
     }
   };
   function invalid(el,msg){
     el.setCustomValidity(msg);el.reportValidity();el.setCustomValidity('');
   }
   form.onsubmit=e=>{
     e.preventDefault();
     const list=connectors(),others=list.filter(x=>x.id!==item?.id);
     const record={id:item.id,enabled:item?.enabled??true,name:fields.name.value.trim(),type:fields.type.value};
     if(!record.name||record.name.length>60)return invalid(fields.name,'请输入 1 至 60 个字符');
     if(others.some(x=>x.name.toLowerCase()===record.name.toLowerCase()))return invalid(fields.name,'连接器名称已存在');
     if(record.type==='http'){
       let u;try{u=new URL(fields.url.value)}catch{}
       if(!u||u.protocol!=='https:'||u.username||u.password||u.hash||u.search)return invalid(fields.url,'请输入不含凭据、查询参数或片段的 HTTPS 地址');
       if(others.some(x=>x.url===u.href))return invalid(fields.url,'服务地址已注册');
       record.url=u.href;
     }else{
       record.command=fields.command.value.trim();record.cwd=fields.cwd.value.trim();
       if(!record.command)return invalid(fields.command,'请输入启动命令');
     }
     const keys=new Set();
     for(const group of form.querySelectorAll('fieldset:not([hidden]) [data-params]')){
       const key=group.dataset.params;
       record[key]=[];
       for(const row of group.querySelectorAll('.connector-param')){
         const inputs=[...row.querySelectorAll('input')],values=inputs.map(i=>i.value);
         if(!values.some(Boolean))continue;
         if(key!=='args'){
           const name=values[0]=values[0].trim();
           if(!name||/\s|=/.test(name))return invalid(inputs[0],'请输入有效名称');
           if(keys.has(name.toLowerCase()))return invalid(inputs[0],'名称重复');
           keys.add(name.toLowerCase());
         }
         record[key].push(values.length===1?values[0]:values);
       }
     }
     d.close();connectorQuery='';const find=document.querySelector('[data-connector-query]');if(find)find.value='';
     refreshConnectors(list.map(x=>x.id===item.id?record:x));
   };
 });
}
