const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
(async()=>{
const browser=await chromium.launch({channel:'chrome'});
const p=await browser.newPage({viewport:{width:1366,height:820},acceptDownloads:true});p.setDefaultTimeout(3500);
const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
await p.addInitScript(()=>{localStorage.setItem('dy_keepTest','1');window.duanyanFrame=true});
const wait=(ms=200)=>p.waitForTimeout(ms),click=s=>p.locator(s).first().click();
const path=require('node:path');
const base='delivery/workbench/';fs.mkdirSync(base,{recursive:true});
const dir=path.resolve(process.argv[2]||'dist/www');
await p.route('**/*',async route=>{
 const u=new URL(route.request().url());
 if(u.origin!=='https://duanyan.local')return route.abort();
 const f=path.resolve(dir,'.'+decodeURIComponent(u.pathname));
 if(!f.startsWith(dir+path.sep)||!fs.existsSync(f))return route.abort();
 return route.fulfill({path:f});
});
const goTo=async r=>{await p.evaluate(r=>go(r),r);await wait(100)};
try{
await p.goto('https://duanyan.local/index.html');
await wait(360);
const shot=async name=>{await wait(300);await p.screenshot({path:base+name+'.png'})};
await goTo('researchdesk');
const section='#desk-exceptions',target='[data-rw=deskAttention] b';
await p.waitForSelector(section);
const headers=async root=>p.locator(root+' th').allTextContents();
const values=async root=>p.locator(root+' tbody tr').evaluateAll(rows=>rows.map(row=>[...[...row.cells].slice(0,5).map(c=>c.textContent),...[...row.querySelectorAll('td:last-child [data-rw]')].map(b=>[b.dataset.rw,b.dataset.id,b.textContent])]));
const expected=await headers(section);assert.deepEqual(expected,['任务名称','总数','完成','失败','状态','操作']);
assert.equal(await p.locator(section+' tbody tr').count(),Number(await p.innerText(target)));
for(const [width,height] of [[1024,768],[1280,800],[1366,768],[1440,900],[1920,1080]]){
 await p.setViewportSize({width,height});await wait(220);
 await p.locator(target).scrollIntoViewIfNeeded();
 await click(target);await p.mouse.move(1,1);await wait(210);
 const state=await p.evaluate(()=>[S.route,document.activeElement.id,document.querySelector('#desk-exceptions').getBoundingClientRect().top]);
 assert.equal(state[0],'researchdesk');assert.equal(state[1],'desk-exception-title');assert(state[2]>=0&&state[2]<height);
 assert.deepEqual(await headers('#desk-active'),expected);
 const active=await values('#desk-active');
 assert(active.length&&active.every(row=>['排队中','运行中'].includes(row[4])));
 assert.equal(await p.locator('.rd-pager').count(),0);
 console.log(width,state,active.length);
 assert(await p.locator('#desk-exceptions').evaluate(el=>el.getBoundingClientRect().right<=innerWidth));
 if([1024,1366].includes(width))await shot('exceptions-'+width);
}
await p.setViewportSize({width:1366,height:900});await goTo('researchdesk');await wait();
await p.locator('.rd-summary').scrollIntoViewIfNeeded();await p.mouse.move(1,1);await shot('overview');
const saved=await values(section);assert(saved.every(row=>['部分成功','失败'].includes(row[4])));
await p.locator(target).hover();await wait(500);{const glass=await p.locator('.rd-summary').first().evaluate(el=>{const c=getComputedStyle(el);return [c.backgroundColor,c.backdropFilter,c.boxShadow];});assert(glass[0].startsWith('rgba(255, 255, 255, 0.7')&&glass[1].includes('blur(')&&glass[2]!=='none',glass.join(' | '));}
await click(section+' [data-rw=batch]');await p.waitForSelector('.detail-progress');
await click('[data-rw=back]');await p.waitForSelector(section);
await click('.rd-heading [data-rw=tab]');await p.waitForSelector('#rw-task-body table');await wait();
assert.deepEqual(await headers('#rw-task-body'),expected);
assert.deepEqual((await values('#rw-task-body')).filter(row=>['部分成功','失败'].includes(row[4])),saved);
await goTo('researchdesk');
const retry=p.locator('#desk-exceptions [data-rw=retry]').first();
if(!await retry.isVisible())await click('#desk-exceptions .row-action-more');
const [download]=await Promise.all([p.waitForEvent('download'),click(section+' [data-rw=download]')]);assert(download.suggestedFilename());
await retry.click();await wait();assert.equal(await p.evaluate(()=>S.route),'researchdesk');
assert.equal(await p.locator(section+' tbody tr').count(),saved.length-1);assert.equal(Number(await p.innerText(target)),saved.length-1);
await click(section+' [data-rw=retry]');await wait();assert.equal(await p.evaluate(()=>S.route),'runview');
await click('[data-rw=back]');await p.waitForSelector(section);
await p.evaluate(()=>{const state=LS.get('research_runs_v1',{});for(const r of state.runs)if(r.batch)r.state='已完成';LS.set('research_runs_v1',state)});
await p.reload();await wait(350);await goTo('researchdesk');await click(target);assert.equal(await p.innerText(target),'0');
assert.match(await p.innerText(section),/暂无待处理/);
await p.evaluate(()=>{
 const state=LS.get('research_runs_v1',{}),plan=Object.values(state.plans).find(p=>p.researchSchedule),batch=state.runs.find(r=>r.batch&&!r.parent);
 for(let i=1;i<=6;i++){
  const id='plan'+i;
  state.plans[id]={...plan,id,name:'计划 '+i,enabled:false,scope:'按周汇总'};
  for(const status of ['运行中','失败']){
    const key=status+i;
    state.runs.unshift({...batch,id:key,batch:key,name:'测试任务 '+key,state:status});
  }
 }
 LS.set('research_runs_v1',state)
});
await p.reload();await wait(350);await goTo('researchdesk');
for(const width of [840,1024,1280,1366,1440,1920]){
 await p.setViewportSize({width,height:850});await wait();
 const cards=await p.locator('#desk-plans .rd-plan').evaluateAll(rows=>rows.map(row=>row.getBoundingClientRect().toJSON()));
 assert.equal(cards.length,4);assert.equal(cards[0].top,cards[1].top);assert(cards[2].top>cards[1].top);assert(cards[1].right<=width);
 assert.deepEqual(await headers('#desk-active'),expected);
 for(const id of ['active','exceptions'])assert.equal((await values('#desk-'+id)).length,5);
 const cardEdges=await p.locator('#desk-plans .rd-card-head').evaluateAll(rows=>rows.map(el=>el.parentElement.getBoundingClientRect().right-el.getBoundingClientRect().right));
 assert(cardEdges.every(x=>x<21));
 const xs=async id=>p.locator('#desk-'+id+' th').evaluateAll(cells=>cells.map(c=>Math.round(c.getBoundingClientRect().x)));
 assert.deepEqual(await xs('active'),await xs('exceptions'));
 if(width===1366){
  const ys=await p.locator('#desk-plans .rd-times').evaluateAll(rows=>rows.map(c=>c.getBoundingClientRect().y));
  console.log('Card times',ys);assert(Math.abs(ys[0]-ys[1])<1);
  await shot('schedule-grid');
 }
}
for(const [key,count] of [['active',1],['exceptions',1],['plans',3]]){
 const root='#desk-'+key;
 await click(root+' .rd-pager button:last-child');await wait();
 assert.equal(await p.locator(root+(key==='plans'?' .rd-plan':' tbody tr')).count(),count);
 assert.deepEqual(await p.locator('.rd-pager span').allTextContents(),['exceptions','active','plans'].map(k=>k===key?'2 / 2':'1 / 2'));
 await click(root+' .rd-pager button:first-child');await wait();
}
await click(target);await wait();await shot('paged-tasks');
assert.deepEqual(errors,[]);console.log('PASS current page, count, pagination, columns, row actions, detail, retry');
}finally{await browser.close()}
})()
