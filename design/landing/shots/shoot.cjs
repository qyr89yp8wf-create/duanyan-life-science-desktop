// 下载页用的界面截图：先 npm run build，再 node design/landing/shots/shoot.cjs，最后跑 design/landing/src/build.py
const {chromium}=require('playwright'),path=require('node:path'),{pathToFileURL}=require('node:url');
const url=pathToFileURL(path.join(__dirname,'../../../dist/www/index.html')).href;
const shots={
 home:p=>p.evaluate(()=>{newChat();go('chat');document.activeElement.blur()}),
 flow1:async p=>{await p.evaluate(()=>{newChat();go('chat')});await p.locator('#ask').fill('帮我解读文件中的基因序列。')},
 flow2:async p=>{await chat(p,'seq-read');await p.locator('.cot-t').first().click();await p.waitForTimeout(400);await p.locator('.cot-r').nth(2).click();await p.mouse.move(700,880);await p.waitForTimeout(700)},
 flow3:async p=>{await chat(p,'seq-read');await file(p,'逐位解读.png')},
 flow4:async p=>{await chat(p,'seq-read');await file(p,'逐位解读报告.pdf')},
 'protein-dock':async p=>{await chat(p,'hemoglobin');await file(p,'三维结构.png')},
 'virus-dock':async p=>{await chat(p,'nexominer-struct');await file(p,'结构比对看板.png')},
 'brain-dock':async p=>{await chat(p,'seekbrain-turn');await file(p,'处理组轨迹.png')},
 'variant-dock':async p=>{await chat(p,'seq-variant');await file(p,'变异对照.png')},
 tasks:p=>tab(p,'批量任务'),plans:p=>tab(p,'定时任务'),data:p=>p.evaluate(()=>go('data')),tools:async p=>{await p.evaluate(()=>go('shelf'));await p.locator('[data-sk=tab][data-key=plugins]').click()}
};
const chat=async(p,id)=>{await p.evaluate(id=>openSession(SESSIONS.find(s=>s.id==='example-'+id)),id);await p.waitForTimeout(500)};
const file=async(p,name)=>{await p.locator('[data-thread-ui=files]').click();await p.locator('.dock-row',{hasText:name}).first().click();await p.mouse.move(700,880);await p.waitForTimeout(1400)};
const tab=async(p,t)=>{await p.evaluate(()=>go('tasklist'));await p.locator('.rw-tabs').getByText(t,{exact:true}).click()};
(async()=>{
 const b=await chromium.launch({channel:'chrome'}),list=Object.entries(shots).filter(([n])=>!process.argv[2]||process.argv[2].split(',').includes(n));
 await Promise.all(Array.from({length:4},async()=>{while(list.length){
  const [name,open]=list.shift(),c=await b.newContext({viewport:{width:1440,height:name.endsWith('-dock')?890:900},deviceScaleFactor:2});
  await c.addInitScript("window.open=()=>null;localStorage.dy_keepTest='1';localStorage.dy_desktop_login_v1='true'");
  const p=await c.newPage();await p.goto(url);await p.waitForTimeout(1200);if(name.endsWith('-dock'))await p.evaluate(()=>{threadDock.width=700});await open(p);await p.waitForTimeout(900);
  // 公开页面不出现个人名字
  await p.evaluate(()=>{const box=document.querySelector('#side .acct-b');const w=document.createTreeWalker(box,NodeFilter.SHOW_TEXT);while(w.nextNode()){const n=w.currentNode;if(/^ZHANG$/.test(n.data.trim()))n.data='研究员';else if(n.data.trim()==='Z')n.data='研'}document.querySelectorAll('.toast,#control-tooltip').forEach(e=>e.remove())});
  const to=path.join(__dirname,name+'.png');
  if(name.endsWith('-dock'))await p.locator('#threadDock').screenshot({path:to});else await p.screenshot({path:to});
  await c.close();console.log(name);
 }}));await b.close();
})();
