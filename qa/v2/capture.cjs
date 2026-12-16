const {chromium}=require('playwright'),fs=require('fs'),{pathToFileURL}=require('url'),path=require('path');
const phase=process.argv[2]||'after',out='delivery/'+phase,base=pathToFileURL(path.resolve('dist/www/index.html')).href;
(async()=>{
 const b=await chromium.launch({channel:'chrome'}),report={};
 try{
 const p=await b.newPage({viewport:{width:1366,height:768}});p.setDefaultTimeout(3200);
 p.on('pageerror',e=>console.log('ERROR',e.message));await p.addInitScript(()=>localStorage.setItem('dy_keepTest','1'));
 const snap=async id=>{
 await p.mouse.move(0,0);await p.waitForTimeout(390);
 await p.screenshot({path:out+'/'+id+'.png'});
 report[id]=await p.evaluate(()=>{let view=document.querySelector('#view'),all=[...document.querySelectorAll('button,input,select,a[href]')].filter(e=>e.getClientRects().length);
 return {route:document.body.dataset.route,first:view.innerText.slice(0,50),classes:[...new Set([...view.querySelectorAll('[class]')].map(e=>e.getAttribute('class').split(' ')[0]))].slice(0,65),n:all.length,small:all.filter(e=>e.offsetHeight<32||e.offsetWidth<28).length,unnamed:all.filter(e=>!e.innerText?.trim()&&!e.ariaLabel&&!e.title&&!e.placeholder&&!e.labels?.length&&!e.getAttribute('aria-labelledby')).map(e=>e.outerHTML.slice(0,110)),scroll:[view.scrollWidth-view.clientWidth,document.documentElement.scrollWidth-innerWidth]}});
 };
 const click=async s=>p.locator(s).first().click();
 await p.goto(base);await snap('home');await click('[data-add-group]');await snap('project');await p.keyboard.press('Escape');
 await p.keyboard.press('Control+k');await snap('search');await p.keyboard.press('Escape');
 for(const [id,route] of Object.entries({work:'researchdesk',tasks:'tasklist',db:'data',tools:'shelf',settings:'settings',models:'set'})){
 await p.evaluate(r=>go(r),route);await snap(id);
 }
 await p.evaluate(()=>openSession(SESSIONS.find(s=>s.id==='example-hemoglobin')));await snap('chat');
 await p.setViewportSize({width:1024,height:768});await snap('narrow');
 await p.setViewportSize({width:1366,height:768});await p.evaluate(()=>newChat());await click('[data-rw=startPrompt][data-id=protein]');await snap('selected');
 await click('.rw-picker-toggle');await snap('picker');await p.keyboard.press('Escape');await p.evaluate(()=>newChat());await click('.side-toggle');await snap('collapsed');
 const chooser=p.waitForEvent('filechooser');await click('[data-act=askfile]');await click('[data-go=__up]');await(await chooser).setFiles([{name:'研究数据_2026_12_15_重复样本_技术验证_极长文件名_第二批样本_分析报告_v3.csv',mimeType:'text/csv',buffer:Buffer.from('记录,数值,批次\n样本 A,32,01\n样本 B,48,02')}]);await snap('file');
 fs.writeFileSync(out+'/metrics.json',JSON.stringify(report,null,2));
 const sheet=await b.newPage({viewport:{width:1230,height:720}});
 for(const [i,names] of [['a',['home','chat','work','tasks']],['b',['tools','db','settings','file']],['c',['selected','picker','narrow','collapsed']]]){
 await sheet.goto(base);await sheet.setContent('<style>body{margin:0;display:grid;grid-template-columns:1fr 1fr;gap:6px;background:#888}img{width:612px;height:354px;object-fit:contain;background:white}</style>'+names.map(id=>'<img src="'+pathToFileURL(path.resolve(out,id+'.png')).href+'">').join(''));
 await sheet.waitForTimeout(150);await sheet.screenshot({path:out+'/sheet-'+i+'.png'});
 }
 }finally{await b.close()}
})()
