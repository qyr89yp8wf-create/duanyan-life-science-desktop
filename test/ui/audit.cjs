// 界面排版检查：每个页面 × 多种宽度 × 多份数据（全新、旧版本存档、边界数据）。
// 用法：node test/ui/audit.cjs [--app=目录] [--data=new,v1.1,edge] [--width=840,1440] [--height=720] [--page=定时任务] [--shots=目录]
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const arg=(k,d)=>(process.argv.find(a=>a.startsWith('--'+k+'='))||'').split('=').slice(1).join('=')||d;
const root=path.join(__dirname,'../..'),app=pathToFileURL(path.join(arg('app',path.join(root,'dist/www')),'index.html')).href;
const archive=n=>JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(__dirname,'archives',n+'.json.gz'))));
const olds=fs.readdirSync(path.join(__dirname,'archives')).map(f=>f.replace('.json.gz',''));
const datas=arg('data','new,edge,empty,many,fuzz1,fuzz2,fuzz3,'+olds.join()).split(','),widths=arg('width','420,840,1000,1280,1440,1920').split(',').map(Number),only=arg('page',''),shots=arg('shots','');
// 边界数据：缺字段的旧记录、各种执行状态、很长的名称、很多条、空条目
function edge(){
 const k='dy_research_runs_v1',v=JSON.parse(localStorage[k]),p=Object.values(v.plans)[0],now=Date.now(),D=864e5,L='单细胞多组学与肿瘤免疫微环境长期跟踪课题第二阶段补充实验批次汇总';
 const items=(a,b)=>[...Array(a).keys()].map(i=>({name:'条目 '+(i+1),status:'完成',version:'v1',records:3})).concat([...Array(b).keys()].map(i=>({name:L+i,status:'失败',reason:'数据源没有响应，已重试三次仍然失败，请检查网络后再试',version:'v1'})));
 const old=(name,state,n,entries,more)=>v.runs.push({id:'RUN-old'+n,name,source:'定时执行',session:'',plan:'sc-'+n,batch:'',parent:'',entries,state,at:now-(16+n)*D,scope:'示例输入',...more});
 old('候选序列评分','失败',1,items(0,2));old('每日文献追踪','已完成',2,items(4,0));old('研究进展汇总','已完成',3,[]);old('每日文献追踪','失败',4,[]);old(L,'已完成',5,items(2,1),{scope:undefined});
 const mk=o=>v.runs.unshift({id:'RUN-n'+v.runs.length,name:p.name,source:'定时执行',session:p.session,plan:p.id,entries:[],scope:p.scope,snapshot:{name:p.name,scope:p.scope,content:p.content},steps:['a','b'],step:2,trigger:'定时触发',...o});
 mk({state:'失败',at:now-36e5,ended:now-359e4,reason:'应用在执行过程中关闭'});mk({state:'已跳过',at:now-2*D,due:now-9*D,missed:3,reason:'只补跑最近一次',steps:[]});mk({state:'已停止',at:now-3*D,ended:now-3*D+5e3,reason:'用户已停止本次执行'});
 mk({state:'已完成',at:now-4*D,due:now-4*D-72e5,ended:now-4*D+4e3,trigger:'补跑',fresh:true,summary:'补充发现 1 条',watchReport:[['本周概览','补跑的一期。']],artifact:{file:L+'_2026-12-20.md',body:'a'}});
 v.plans['PLAN-long']={...p,id:'PLAN-long',name:L,session:'',enabled:false,until:'2026-01-01',scope:L+L};v.plans['PLAN-x']={...p,id:'PLAN-x',name:'每日检查',period:'daily',session:'',scope:'短'};
 for(let i=0;i<12;i++)v.runs.push({id:'RUN-b9'+i,name:i%3?'批量评分 '+i:L+i,source:'批量执行',batch:'b9'+i,plan:'',session:i%2?'gone':'',parent:'',entries:items(i%4,1+i%2),state:i%4?'部分成功':'失败',at:now-i*D/3,scope:'边界数据'});
 localStorage[k]=JSON.stringify(v);
 const g=JSON.parse(localStorage.dy_chat_groups||'[]');if(g[0]){g[0].name=L;localStorage.dy_chat_groups=localStorage.dy_desk_sidebar=JSON.stringify(g)}
}
// 什么都没有的用户
function empty(){
 const v=JSON.parse(localStorage.dy_research_runs_v1);
 localStorage.dy_research_runs_v1=JSON.stringify({...v,runs:[],plans:{},uploads:[],refs:{},drafts:{},removedPlans:['PLAN-LIT-WEEKLY'],removedThreads:[...new Set((window.SESSIONS||[]).map(s=>s.id))].concat(JSON.parse(localStorage.auditIds||'[]'))});localStorage.dy_chat_groups='[]';localStorage.dy_chat_unread_v1='{}';
}
// 用了很久的用户：执行记录、批次、计划都很多
function many(){
 const v=JSON.parse(localStorage.dy_research_runs_v1),p=Object.values(v.plans)[0],now=Date.now(),st=['已完成','已完成','已完成','失败','已跳过'];
 for(let i=0;i<180;i++)v.runs.push({id:'RUN-m'+i,name:p.name,source:'定时执行',session:p.session,plan:'PLAN-m'+i%9,entries:[],scope:p.scope,snapshot:{name:'每日检查 '+i%9,scope:p.scope,content:p.content},steps:['a'],step:1,trigger:'定时触发',state:st[i%5],at:now-i*4e7,ended:now-i*4e7+(i%7)*1e6+3e3,reason:i%5>2?'应用没有运行':'',summary:'没有新内容',fresh:i%6===0});
 for(let i=0;i<9;i++)v.plans['PLAN-m'+i]={...p,id:'PLAN-m'+i,name:'每日检查 '+i,period:'daily',session:'',enabled:i%2===0};
 for(let i=0;i<60;i++)v.runs.push({id:'RUN-c'+i,name:'批量评分 '+i,source:'批量执行',batch:'nb'+(7000+i),plan:'',session:'',parent:'',entries:Array.from({length:i%3?12:12345},(_,k)=>({name:'条目'+k,version:'v1',status:k%5?'完成':'失败',reason:k%5?'':'超时'})).slice(0,i%3?12:400),state:'部分成功',at:now-i*9e6,scope:'长期数据'});
 localStorage.dy_research_runs_v1=JSON.stringify(v);
}
// 旧数据什么都可能缺：按固定种子随机删字段、换成空值，每次结果一样
function fuzz(seed){
 let s=seed*7919;const rnd=()=>(s=(s*1103515245+12345)&0x7fffffff)/0x7fffffff,v=JSON.parse(localStorage.dy_research_runs_v1);
 const hurt=(o,keep,rate)=>{for(const k of Object.keys(o))if(!keep.includes(k)&&rnd()<rate){const z=rnd();if(z<.6)delete o[k];else o[k]=z<.8?null:''}};
 for(const r of v.runs){hurt(r,['id','plan','batch'],.25);for(const e of r.entries||[])if(rnd()<.1)hurt(e,['status'],.5)}
 for(const p of Object.values(v.plans))hurt(p,['id','researchSchedule','period','time','zone','weekday'],.3);
 localStorage.dy_research_runs_v1=JSON.stringify(v);
}
const auditGo=(a,id='')=>{const b=document.createElement('button');b.dataset.rw=a;b.dataset.id=id;document.getElementById('view').append(b);b.click();b.remove()};
const runsOf=f=>JSON.parse(localStorage.dy_research_runs_v1).runs.map(r=>({...r,entries:r.entries||[]})).filter(f);
// 每个页面怎么到达；返回 false 表示这份数据里没有这一页
const pages={
 '首页':()=>{newChat();go('chat')},'工作台':()=>go('researchdesk'),'工作台底部':()=>{go('researchdesk');setTimeout(()=>{const s=document.querySelector('#view .page-scroll')||document.getElementById('view');s.scrollTop=1e5},60)},
 '定时任务':()=>go('tasklist'),
 '计划详情':()=>{const p=Object.values(JSON.parse(localStorage.dy_research_runs_v1).plans)[0];if(!p)return false;auditGo('watchOpen',p.id)},
 '计划详情-到期长名':()=>{const p=JSON.parse(localStorage.dy_research_runs_v1).plans['PLAN-long'];if(!p)return false;auditGo('watchOpen',p.id)},
 '执行结果':()=>{const r=auditRuns(r=>r.watchReport)[0];if(!r)return false;auditGo('run',r.id)},
 '执行-失败':()=>{const r=auditRuns(r=>r.snapshot&&r.state==='失败')[0];if(!r)return false;auditGo('run',r.id)},'执行-跳过':()=>{const r=auditRuns(r=>r.state==='已跳过')[0];if(!r)return false;auditGo('run',r.id)},
 '旧定时记录':()=>{const r=auditRuns(r=>r.source==='定时执行'&&!r.watchReport&&!r.snapshot)[0];if(!r)return false;auditGo('run',r.id)},
 '批次详情':()=>{const r=auditRuns(r=>r.batch&&r.entries.length>5)[0];if(!r)return false;auditGo('batch',r.batch)},'批量条目':()=>{const r=auditRuns(r=>r.batch&&!r.parent&&r.state==='部分成功')[0];if(!r)return false;auditGo('run',r.id)},
 '资料库':()=>go('data'),'工具':()=>{go('shelf');[...document.querySelectorAll('.skill-tabs button')].find(b=>b.innerText.trim()==='领域工具').click()},'插件':()=>{go('shelf');[...document.querySelectorAll('.skill-tabs button')].find(b=>b.innerText.trim()==='插件').click()},'技能':()=>{go('tools');[...document.querySelectorAll('#view button,#view [role=tab]')].find(b=>b.innerText.trim()==='技能')?.click()},'连接器':()=>{go('tools');[...document.querySelectorAll('#view button,#view [role=tab]')].find(b=>b.innerText.trim()==='连接器')?.click()},
 ...Object.fromEntries(['protein','darkvirome','vcell','sleep','resist','lit'].map(k=>['工具详情-'+k,new Function("go('shelf');auditGo('expertDetail','"+k+"')")])),
 '工作台-搜索':()=>{go('researchdesk');if(!document.querySelector('[data-desk-query]'))auditGo('deskFind')},
 ...Object.fromEntries(['有更新','进行中','已完成','待处理'].map(k=>['工作台-'+k,new Function("go('researchdesk');auditGo('deskGroup','"+k+"')")])),
 ...Object.fromEntries(['volcano','heatmap','embed','box','line','enrich','survival','logo'].map(k=>['插件详情-'+k,new Function("go('tools');auditGo('toolDetail','chart-"+k+"')")])),
 ...Object.fromEntries(['volcano','heatmap','embed','box','line','enrich','survival','logo'].map(k=>['画图-'+k,new Function("newChat();go('chat');runChartSample('chart-"+k+"');return new Promise(r=>{const t=setInterval(()=>{const b=document.querySelector('.chart-shot');if(!b)return;clearInterval(t);b.click();setTimeout(r,300)},100);setTimeout(()=>{clearInterval(t);r(false)},9000)})")])),
 '系统设置':()=>go('settings'),'搜索':()=>{go('chat');gsOpen()},'新建定时任务':()=>{go('tasklist');auditGo('watchEdit','')},
 // 弹窗和菜单
 '项目菜单':()=>{newChat();go('chat');document.querySelector('.desk-strip [data-desk=project]').click()},'模型菜单':()=>{newChat();go('chat');document.querySelector('.ctl-mdl .ctl-dd').click()},'添加文件菜单':()=>{newChat();go('chat');document.querySelector('[data-act=askfile]').click()},'工具菜单':()=>{newChat();go('chat');document.querySelector('.rw-picker-toggle').click()},
 '状态筛选':()=>{go('tasklist');document.querySelector('.task-state-filter summary').click()},'编辑计划':()=>{const p=Object.values(JSON.parse(localStorage.dy_research_runs_v1).plans)[0];if(!p)return false;auditGo('watchOpen',p.id);auditGo('watchEdit',p.id)},'删除计划':()=>{const p=Object.values(JSON.parse(localStorage.dy_research_runs_v1).plans)[0];if(!p)return false;auditGo('watchOpen',p.id);auditGo('watchRemove',p.id)},
 '账户页':()=>{go('chat');document.querySelector('#side .acct-b')?.click()},'项目操作菜单':()=>{const b=document.querySelector('#chatGroups [data-group-more],#chatGroups .group-more,#chatGroups [aria-label*=更多]');if(!b)return false;b.click()},
 ...Object.fromEntries(['scanpy-pbmc','weekly-literature','virome-full','virome-raw','seekbrain-psg','seekbrain-turn','virtual-cell-drug','hemoglobin','linker','continuation','batch-score','completed-fasta','seq-continue','seq-read','skill-install','task-b1','task-b2','task-b3','task-b5','task-failed','task-confirm','task-score'].map(k=>['对话-'+k,new Function("const s=SESSIONS.find(s=>s.id==='example-"+k+"');if(!s)return false;openSession(s)")])),
 ...Object.fromEntries(['virome-full','seekbrain-turn','virtual-cell-drug','hemoglobin','completed-fasta','seq-continue','seq-read','weekly-literature'].map(k=>['右侧文件-'+k,new Function("const s=SESSIONS.find(s=>s.id==='example-"+k+"');if(!s)return false;openSession(s);[...document.querySelectorAll('#view .art-open')].at(-1)?.click()")])),
 ...Object.fromEntries(['task-b1','task-b2','task-b5','task-failed','virtual-cell-drug','weekly-literature'].flatMap(k=>[['右侧任务-'+k,''],['右侧任务结果-'+k,"[...document.querySelectorAll('#threadDock [data-rw=taskResult]')].at(0)?.click()"]].map(([n,then])=>[n,new Function("const s=SESSIONS.find(s=>s.id==='example-"+k+"');if(!s)return false;openSession(s);[...document.querySelectorAll('.dock-tool[data-tab=tasks]')].find(b=>b.offsetWidth)?.click();"+then)]))),
 ...Object.fromEntries(['virome-full','seekbrain-turn','virtual-cell-drug','hemoglobin','completed-fasta','seq-continue','seq-read','weekly-literature'].map(k=>['右侧过程-'+k,new Function("const s=SESSIONS.find(s=>s.id==='example-"+k+"');if(!s)return false;openSession(s);document.querySelector('.cot-t')?.click();document.querySelectorAll('.cot-r')[1]?.click()")]))
};
// 先确认真的到了这一页再检查，否则查的是别的页面，等于没查
const arrived={'首页':'今天想研究','工作台':'工作台','定时任务':'新建定时任务','计划详情':'执行计划','执行结果':'触发方式','执行-':'触发方式','旧定时记录':'返回','批次详情':'执行记录','批量条目':'执行明细与结果','资料库':'全部文件','工具':'搜索工具或领域','工具详情':'适用工作','工作台-':'待处理','插件':'搜索图表或数据类型','技能':'技能目录','连接器':'连接器','插件详情':'介绍','系统设置':'关于','搜索':'@弹层','新建定时任务':'截止日期','项目菜单':'新建项目','模型菜单':'管理模型接入','添加文件菜单':'@弹层','工具菜单':'@弹层','状态筛选':'已到期','编辑计划':'保存','删除计划':'取消','账户页':'退出登录','项目操作菜单':'@弹层','对话-':'执行过程','右侧文件':'@预览','右侧过程':'@预览','画图-':'重新选择列'};
const mark=name=>arrived[Object.keys(arrived).filter(k=>name.startsWith(k)).sort((a,b)=>b.length-a.length)[0]]??'';
// 数据驱动的页面全查；内容固定的只在新数据上查
const fixed=/^(工具|模型菜单|工具菜单|添加文件|账户|插件|技能|连接器|系统设置|对话-|右侧|画图|新建)/;
(async()=>{
 const browser=await chromium.launch({channel:'chrome'}),bad=[];let count=0;
 const jobs=[];for(const d of datas)for(const w of widths)jobs.push([d,w]);
 async function run([d,w]){
  const ctx=await browser.newContext({viewport:{width:w,height:+arg('height','')||(w<900?760:900)},reducedMotion:'reduce',bypassCSP:d!=='new'}),base="window.open=()=>null;localStorage.dy_keepTest='1';localStorage.dy_desktop_login_v1='true';window.auditGo="+auditGo+";window.auditRuns="+runsOf+";";
  await ctx.addInitScript(base+(olds.includes(d)?"if(!sessionStorage.x){sessionStorage.x=1;Object.assign(localStorage,"+JSON.stringify(archive(d))+")}":''));
  await ctx.addInitScript(fs.readFileSync(path.join(__dirname,'rules.js'),'utf8'));
  const page=await ctx.newPage();let now='打开';page.setDefaultTimeout(8000);
  page.on('pageerror',e=>bad.push([d,w,now,'脚本报错｜'+e.message.slice(0,120)+(arg('stack','')?e.stack.split('\n').slice(1,4).join(' '):'')]));
  await page.goto(app);await page.waitForTimeout(1100);
  const seed={edge:'('+edge+')()',empty:'('+empty+')()',many:'('+many+')()'}[d]||(/^fuzz/.test(d)?(d==='fuzz1'?'':'('+edge+')();')+'('+fuzz+')('+d.slice(4)+')':'');
  if(seed){await page.waitForFunction(()=>localStorage.dy_research_runs_v1);await page.evaluate(()=>localStorage.auditIds=JSON.stringify(SESSIONS.map(s=>s.id)));await page.addInitScript("if(!sessionStorage.e&&localStorage.dy_research_runs_v1){sessionStorage.e=1;"+seed+"}");await page.evaluate(()=>{for(const k of ['keepNow','save'])try{eval(k)()}catch{}});for(let i=0;i<4;i++){await page.reload();await page.waitForTimeout(1100);if(await page.evaluate(()=>sessionStorage.e))break}}
  for(const [name,open] of Object.entries(pages)){
   if(only&&!name.includes(only)||d!=='new'&&fixed.test(name))continue;
   // 手机宽度只有在线预览会用到，先查工作台和任务列表
   if(w<600&&!/^(工作台|批量任务|画图|右侧|插件$)/.test(name))continue;now=name;
   try{
    if(await page.evaluate('(('+open+')())')===false)continue;
    await page.waitForTimeout(name.startsWith('右侧')?420:140);count++;
    const text=mark(name),there=await page.evaluate(t=>!t||t==='@预览'&&!!document.querySelector('#threadDock .dock-body:not([hidden]) .dock-page')?.offsetHeight||t==='@弹层'&&[...document.querySelectorAll('dialog[open]:not(#desktop-login),#menu:not([hidden]),:popover-open')].some(m=>m.offsetHeight>20)||(document.body.innerText+[...document.querySelectorAll('input')].map(i=>i.placeholder).join()).includes(t),text);
    if(!there){bad.push([d,w,name,'没有到达这一页｜应出现「'+text+'」']);if(shots)await page.screenshot({path:path.join(shots,'没到_'+d+'_'+w+'_'+name+'.png')});continue}
    for(const x of await page.evaluate(()=>auditLayout()))if(!(/^(fuzz|empty)/.test(d)&&x.startsWith('整列都是空的')))bad.push([d,w,name,x]);
    if(shots)await page.screenshot({path:path.join(shots,d+'_'+w+'_'+name.replace(/\W/g,m=>/[\u4e00-\u9fff]/.test(m)?m:'-')+'.png')});
    await page.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(x=>x.id!=='desktop-login'&&x.close());document.querySelectorAll(':popover-open').forEach(x=>x.hidePopover());document.querySelectorAll('details[open]').forEach(x=>x.open=false);document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))});
   }catch(e){bad.push([d,w,name,'打不开｜'+e.message.split('\n')[0].slice(0,120)])}
  }
  await ctx.close();
 }
 await Promise.all(Array.from({length:5},async()=>{while(jobs.length)await run(jobs.shift())}));
 await browser.close();
 const group=new Map();for(const [d,w,p,x] of bad){const g=group.get(x)||{pages:new Set(),where:new Set()};g.pages.add(p);g.where.add(d+'/'+w);group.set(x,g)}
 for(const [x,g] of [...group].sort((a,b)=>b[1].where.size-a[1].where.size))console.log('✗ '+x+'\n   '+[...g.pages].slice(0,4).join('、')+(g.pages.size>4?' 等 '+g.pages.size+' 页':'')+' @ '+[...g.where].slice(0,5).join(' ')+(g.where.size>5?' …':''));
 console.log('检查了 '+count+' 个画面，发现 '+group.size+' 类问题');process.exitCode=group.size?1:0;
})();
