const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
const dir='delivery/previews/';
const [before,after]=['before','after'].map(k=>JSON.parse(fs.readFileSync(dir+k+'/manifest.json')));
assert.equal(after.length,before.length);
const safe=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const pairs=[['settings-0','常规设置'],['about','常规设置 · 关于'],['settings-1','模型服务接入'],['settings-2','平台访问密钥'],['search','数据检索'],['mine','我的文件']].map(([id,name],i)=>({id,name,kind:i<4?'系统设置':'数据库'})).concat(after);
const groups=['全部','系统设置','数据库','个人收藏','文件导入','任务结果'];
const html=`<!DOCTYPE html><html lang="zh-CN"><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>端砚 · 文件预览与系统设置</title>
<style>*{box-sizing:border-box}body{margin:auto;max-width:2100px;padding:28px 3%;background:#f6f8fb;color:#192f4e;font:14px/1.5 "Microsoft YaHei",sans-serif}h1{font-size:23px;margin:0}header{display:flex;gap:14px;align-items:baseline}small{color:#526682;font-size:13px}nav{position:sticky;top:0;background:#f6f8fb;padding:14px 0;display:flex;gap:6px;flex-wrap:wrap;border-bottom:1px solid #d9e2ed}button,input{padding:8px 13px;background:white;color:inherit;font:inherit;border:1px solid #d9e2ed;border-radius:6px}button{cursor:pointer}button[aria-pressed=true]{background:#284e86;color:white}input{margin-left:auto}h2{font-size:16px;margin:0}section{padding:18px 0 12px}section>div{display:grid;grid-template-columns:1fr 1fr;gap:16px}a{color:#526682;text-decoration:none;font-size:13px;cursor:zoom-in}img{display:block;width:100%;border-radius:6px;border:1px solid #d9e2ed;margin-top:6px}img:hover{border-color:#284e86}.grid main{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.grid section{padding:0;min-width:0}.grid section>div{display:block}.grid a:first-child,.grid span,.grid header,.grid nav,.grid small{display:none}.grid h2{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:13px}.grid{padding:12px}.grid img{margin-top:2px}.pair nav,.pair header{display:none}.pair{padding:10px}.pair section{padding:6px}
@media(max-width:760px){section>div{grid-template-columns:1fr}input{margin:0}header{display:block}}
</style><header><h1>端砚生命科学 · 视觉走查</h1><small>36 个文件入口　11 种格式　3 个设置页　点击查看原图</small></header>
<nav>${groups.map((g,i)=>'<button aria-pressed="'+(!i)+'">'+g+'</button>').join('')}<input type="search" placeholder="搜索文件名或格式" aria-label="搜索"></nav>
<main>${pairs.map(({name,kind,format,id},i)=>{
 const old=i>=6?before[i-6]:null;
 if(old){assert.equal(old.id,id);assert.equal(old.kind,kind);assert.equal(old.name.replace(/^RUN-\w+/,''),name.replace(/^RUN-\w+/,''))}
 const title=(format?(i-5+' · '+format+'　'):'')+safe(name);
 return '<section data-key="'+kind+'"><h2>'+title+'　<small>'+kind+'</small></h2><div>'+['before','after'].map((f,j)=>'<a target="_blank" rel="noopener" href="'+f+'/'+id+'.png"><span>'+(j?'改后 · 2.0.3':'改前 · 2.0.2')+'</span><img alt="'+(j?'改后':'改前')+'" src="'+f+'/'+id+'.png"></a>').join('')+'</div></section>'
}).join('')}</main>
<script>
const input=document.querySelector('input'),buttons=[...document.querySelectorAll('button')];
function filter(){const k=buttons.find(b=>b.ariaPressed==='true').textContent;document.querySelectorAll('section').forEach(s=>s.hidden=(k!=='全部'&&k!==s.dataset.key)||!s.textContent.toLowerCase().includes(input.value.trim().toLowerCase()));scrollTo(0,0)}
input.oninput=filter;buttons.forEach(b=>b.onclick=()=>{buttons.forEach(x=>x.ariaPressed=String(x===b));filter()})
</script></html>`;
fs.writeFileSync(dir+'index.html',html);
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 const p=await browser.newPage();
 await p.goto(require('url').pathToFileURL(process.cwd()+'/'+dir+'index.html').href);
 assert.equal(await p.locator('img').evaluateAll(els=>els.filter(x=>!x.naturalWidth).length),0);
 await p.getByText('文件导入',{exact:true}).first().click();
 assert.equal(await p.locator('section:visible').count(),after.filter(x=>x.kind==='文件导入').length);
 for(const [id,a,b,width] of [['settings',0,4,1440],['database',4,6,1320],['grid-1',6,18,1280],['grid-2',18,30,1280],['grid-3',30,42,1280]]){
 await p.setViewportSize({width,height:440});await p.mouse.move(0,0);
 await p.evaluate(([id,a,b])=>{document.body.className=id.startsWith('grid')?'grid':'pair';document.querySelectorAll('section').forEach((s,i)=>s.hidden=i<a||i>=b)},[id,a,b]);
 await p.screenshot({path:dir+id+'.png',fullPage:true})
 }
 }finally{await browser.close()}
})();
