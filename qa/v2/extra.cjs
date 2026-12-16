const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict'),path=require('path');
const url=f=>require('url').pathToFileURL(path.resolve(f,'dist/www/index.html')).href;
(async()=>{
 const b=await chromium.launch({channel:'chrome'});const out={};try{
 const p=await b.newPage({viewport:{width:1024,height:768},colorScheme:'light'});p.setDefaultTimeout(4000);
 let errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>localStorage.setItem('dy_keepTest','1'));
 const keys=Array.from(new Set([...(fs.readFileSync('desktop/workspace.css','utf8')+fs.readFileSync('desktop/home.css','utf8')+fs.readFileSync('desktop/details.css','utf8')).matchAll(/var\((--[\w-]+)/g)].map(x=>x[1])));
 const vars=async()=>p.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,getComputedStyle(document.body).getPropertyValue(k)])),keys);
 await p.goto(url('../desktop v1'));const orig=await vars();await p.goto(url('.'));const now=await vars();out.tokens=keys.length;out.unknown=keys.filter(k=>!now[k]);out.delta=keys.filter(k=>now[k]!==orig[k]);
 const C=async s=>p.locator(s).first().click();
 const shot=async id=>{await p.mouse.move(0,0);await p.waitForTimeout(200);await p.screenshot({path:'delivery/checks/'+id+'.png'})};
 const files=await p.evaluateHandle(()=>{const d=new DataTransfer();for(const n of ['甲','乙'])d.items.add(new File([n],n+'.csv',{type:'text/csv'}));return d});
 await p.dispatchEvent('#ask','dragenter',{dataTransfer:files});assert(await p.isVisible('#v2-drop'));await shot('drag');await p.dispatchEvent('#ask','drop',{dataTransfer:files});
 await p.waitForSelector('#desk pre');assert(!await p.isVisible('#v2-drop'));
 await p.fill('#desk [type=search]','乙');assert(!await p.isVisible('[data-desk=toggle]'));await C('.desk-row button');await C('[data-desk=toggle]');assert((await p.innerText('.desk-count')).includes('已选 1'));assert.equal(await p.innerText('.desk-error'),'');await shot('files');await p.keyboard.press('Escape');out.filter=true;
 await p.evaluate(()=>go('tasklist'));await C('.task-state-filter summary');await shot('filter');
 out.filterColors=await p.locator('.task-state-filter>div').evaluate(e=>[getComputedStyle(e).backgroundColor,getComputedStyle(e).color]);
 await p.keyboard.press('Escape');await p.evaluate(()=>go('set'));await shot('settings');
 out.nav=await p.locator('#side .nav[aria-current=page]').count();
 await p.evaluate(()=>newChat());await p.waitForTimeout(180);
 for(const pref of ['no-preference','reduce']){
 await p.emulateMedia({reducedMotion:pref});await C('[data-group-menu]');
 out[pref]=await p.evaluate(()=>document.querySelector('#menu').getAnimations().map(a=>[a.animationName,a.effect.getTiming().duration]));
 await p.keyboard.press('Escape');}
 await p.setViewportSize({width:906,height:556});await p.evaluate(()=>openSession(SESSIONS.find(s=>s.id==='example-hemoglobin')));await shot('compact');
 out.compact=await p.evaluate(()=>[...document.querySelectorAll('#side,#main,#threadDock')].map(e=>[e.id,e.offsetWidth,getComputedStyle(e).position]));
 await p.setViewportSize({width:1440,height:900});await p.waitForTimeout(160);out.expanded=await p.evaluate(()=>!S.collapsed);
 out.errors=errors;console.log(out);fs.writeFileSync('delivery/checks/extra.json',JSON.stringify(out,null,2));
 assert.deepEqual(errors,[]);assert.deepEqual(out.delta,[]);assert.deepEqual(out.reduce,[]);assert(out.expanded);
 }finally{await b.close()}
})()
