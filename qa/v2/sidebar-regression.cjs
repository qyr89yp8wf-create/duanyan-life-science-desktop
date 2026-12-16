const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
const out='delivery/checks/navigation';
const url=require('url').pathToFileURL(process.cwd()+'/dist/www/index.html').href;
const result=[];
function measure(){
 const side=document.getElementById('side'), q=s=>side.querySelector(s);
 function info(e){let c=getComputedStyle(e),r=e.getBoundingClientRect();
 return [c.fontSize,c.lineHeight,c.fontWeight,c.fontFamily,c.letterSpacing,r.x,r.y,r.width,r.height]}
 return {wordmark:info(q('.brand-wordmark')),logo:info(q('.brand-mark')),search:info(q('.gs-trigger svg')),feedback:info(q('.app-feedback svg')),
   nav:[...side.querySelectorAll('.nav[data-navid]')].filter(e=>e.offsetWidth).map(e=>[e.dataset.navid,info(e),info(e.querySelector('svg')),info(e.querySelector('.nav-tx'))])}
}
async function suite(b,[width,height,deviceScaleFactor],colorScheme){
 const p=await b.newPage({viewport:{width,height},deviceScaleFactor,colorScheme});
 const errors=[];p.on('pageerror',err=>errors.push(err.message));p.setDefaultTimeout(4200);
 await p.addInitScript(()=>localStorage.setItem('dy_keepTest','1'));await p.goto(url);
 await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(120);
 const button=id=>p.locator('#side .nav[data-navid="'+id+'"]');
 if(width<1024){assert(await p.evaluate(()=>!!S.collapsed));await p.click('.side-toggle');await p.waitForTimeout(200)}
 const initial=await p.evaluate(measure),photos=width===1366&&colorScheme==='light';
 assert.equal(initial.wordmark[0],'16px');assert.equal(initial.search[7],18);assert.equal(initial.feedback[7],18);assert.equal(initial.nav.length,5);
 for(const [id,row,icon,label] of initial.nav){
  assert.equal(label[0],'14px');assert.equal(label[1],'20px');assert.equal(label[5],initial.nav[0][3][5]);assert.equal(row[8],height<=650?34:40);assert.equal(icon[7],icon[8]);
  assert.equal(await button(id).getAttribute('aria-label'),await button(id).innerText());
 }
 let count=0;
 for(const id of ['researchdesk','chat','tasklist','data','shelf','settings','set','apikey','chat']){
  if(['settings','set','apikey'].includes(id))await p.evaluate(id=>go(id),id);
  else await button(id).click();
  await p.waitForTimeout(photos?540:80);
  assert.equal(await p.evaluate(()=>S.route),id);
  assert.deepEqual(await p.evaluate(measure),initial,id+' '+width+' '+colorScheme);
  assert.equal(await p.isVisible('#control-tooltip'),false);
  if(photos)await p.screenshot({path:out+'/'+id+'.png',clip:{x:0,y:0,width:252,height:347}});
  count++;
 }
 await button('chat').press('Tab');assert(await p.locator('#side .nav:focus-visible').count());
 await p.locator('.side-toggle').first().click();await p.waitForTimeout(220);
 await button('researchdesk').hover();await p.waitForSelector('#control-tooltip:visible');assert.equal(await p.innerText('#control-tooltip'),'工作台');
 await p.locator('.side-toggle').first().click();await p.waitForTimeout(260);
 assert.deepEqual(await p.evaluate(measure),initial);assert.deepEqual(errors,[]);
 result.push({width,height,deviceScaleFactor,colorScheme,count,initial,keyboard:true,collapsedTooltip:true});await p.close()
}
(async()=>{let b=await chromium.launch({channel:'chrome'});try{
 fs.mkdirSync(out,{recursive:true});
 for(const dims of [[1366,768,1],[1024,768,1],[1280,800,1],[1440,900,1],[1920,1080,1],[1093,614,1.25],[906,556,1.5]]){
 await Promise.all(['light','dark'].map(t=>suite(b,dims,t)));console.log('PASS',dims)
 }
 fs.writeFileSync(out+'/results.json',JSON.stringify(result,null,2));
 const page=await b.newPage({viewport:{width:510,height:347}});
 await page.setContent('<body style="margin:0;display:flex;gap:6px;background:#dce1eb">'+['chat','researchdesk'].map(x=>'<img src="data:image/png;base64,'+fs.readFileSync(out+'/'+x+'.png').toString('base64')+'">').join('')+'</body>');await page.screenshot({path:out+'/pair.png'});
 }finally{await b.close()}})()
