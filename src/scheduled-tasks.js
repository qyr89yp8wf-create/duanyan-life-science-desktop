/* Scheduled plans are local configuration; no fabricated runs or browser timer execution. */
const ST={items:null};
const ST_TEMPLATES=[
 ['data','每日文献追踪','每天追踪课题相关新论文，汇总关键发现与原文链接。'],
 ['lab','实验数据周报','每周整理新增实验数据，汇总结果、异常与待办。'],
 ['model','候选序列评分','按计划使用指定模型评分，保存排序结果与执行记录。'],
 ['layers','课题进展汇总','定期汇总实验与模型任务，梳理下一步研究安排。'],
 ['data','数据集更新检查','定期检查已接入数据源，提示新增数据与版本变化。'],
 ['clock','自定义科研任务','描述任务内容与执行周期，安排自己的科研计划。']
];
const ST_PERIODS={daily:'每天',weekdays:'工作日',weekly:'每周',monthly:'每月',once:'仅一次'};
const ST_ZONES=['Asia/Shanghai','UTC','America/New_York'];

function stBlank(){return {name:'',pid:DB.projects[0]?.id||'',content:'',sources:'PubMed · arXiv · 课题文献库',period:'daily',time:'08:30',zone:'Asia/Shanghai',weekday:5,monthday:1,date:'',destination:'papers',notify:true,enabled:true};}
function stLoad(){
 if(ST.items)return;
 const data=LS.get('scheduled_plans_v1',null);
 if(Array.isArray(data)){ST.items=data.filter(t=>t&&typeof t.id==='string'&&typeof t.name==='string'&&ST_PERIODS[t.period]&&ST_ZONES.includes(t.zone)&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t.time)).map(t=>({...t,enabled:t.enabled===true}));return;}
 ST.items=[0,1,2,3].map((i)=>({...stBlank(),id:'schedule-example-'+i,name:ST_TEMPLATES[i][1],content:ST_TEMPLATES[i][2],period:i===1||i===3?'weekly':'daily',enabled:i<2,example:true}));
}
function stParts(value,zone){const parts=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(value));return Object.fromEntries(parts.filter(x=>x.type!=='literal').map(x=>[x.type,Number(x.value)]));}
function stInstant(y,m,d,time,zone){
 const [h,min]=time.split(':').map(Number),wall=Date.UTC(y,m-1,d,h,min);let at=wall;
 for(let i=0;i<4;i++){const p=stParts(at,zone),offset=Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute)-at;at=wall-offset;}
 const p=stParts(at,zone);return p.year===y&&p.month===m&&p.day===d&&p.hour===h&&p.minute===min?at:null;
}
function stNext(f,now=Date.now()){
 if(!ST_ZONES.includes(f.zone)||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(f.time))return null;
 if(f.period==='once'){if(!/^\d{4}-\d{2}-\d{2}$/.test(f.date||''))return null;const [y,m,d]=f.date.split('-').map(Number),at=stInstant(y,m,d,f.time,f.zone);return at>now?at:null;}
 const p=stParts(now,f.zone);
 for(let i=0;i<400;i++){
  const day=new Date(Date.UTC(p.year,p.month-1,p.day+i));
  if(f.period==='weekdays'&&[0,6].includes(day.getUTCDay()))continue;
  if(f.period==='weekly'&&day.getUTCDay()!==Number(f.weekday))continue;
  if(f.period==='monthly'&&day.getUTCDate()!==Number(f.monthday))continue;
  const at=stInstant(day.getUTCFullYear(),day.getUTCMonth()+1,day.getUTCDate(),f.time,f.zone);if(at>now)return at;
 }return null;
}
/* 「每周」不说星期几等于没说。列表里的短标签也要带上。 */

function stPlan(t){return (t.period==='weekly'?'每周'+['日','一','二','三','四','五','六'][t.weekday]:t.period==='monthly'?'每月 '+t.monthday+' 日':t.period==='once'?t.date:ST_PERIODS[t.period])+' '+t.time;}
function scItems(){stLoad();return ST.items||[]}
