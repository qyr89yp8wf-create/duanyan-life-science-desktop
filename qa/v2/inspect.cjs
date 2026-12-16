const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({channel:'chrome'});const p=await b.newPage({viewport:{width:1366,height:768}});
await p.goto(require('url').pathToFileURL(process.cwd()+'/dist/www/index.html').href);
for(const [route,list] of Object.entries({home:['#app','#side','#navScroll','.rw-home-inner','.start-compose','.research-composer','.ask','.ask-bar','.start-tools>div','.start-prompts>div','.desk-strip'],chat:['#main','#view','.page.chat','.rw-chat-title','.chat-ask','.dock-bar'],researchdesk:['.research-desk','.rd-summary','.rd-stat','.rd-card-head','.rd-batch-grid','.rd-plan-grid>article'],shelf:['.rw-tool-groups','.rw-tool-grid','.rw-tool-grid>article','.rw-tool-card>div'],data:['.rw-page','.rw-panel'],settings:['.settings-layout','.settings-content'],tasklist:['.rw-page','.rw-table']})){
 if(route==='chat')await p.evaluate(()=>openSession(SESSIONS.find(s=>s.id==='example-hemoglobin')));else if(route!=='home')await p.evaluate(r=>go(r),route);
 console.log(route,await p.evaluate(list=>list.map(sel=>{const e=document.querySelector(sel); if(!e)return sel+'?'; const style=getComputedStyle(e);return sel+' '+[e.offsetWidth,e.offsetHeight,style.display,style.padding,style.maxWidth].join(' ')+' -> '+[...e.children].slice(0,10).map(t=>t.tagName.toLowerCase()+(t.id?'#'+t.id:'')+'.'+t.className+' '+[...t.attributes].filter(a=>a.name.startsWith('data-')).map(x=>x.name+'='+x.value).join('/')).join('|')}).join('\n'),list));
}
await b.close()})();
