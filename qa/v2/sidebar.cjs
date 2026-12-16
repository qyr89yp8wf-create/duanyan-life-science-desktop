const {chromium}=require('playwright'),fs=require('fs');
(async()=>{let b=await chromium.launch({channel:"chrome"});try{
let p=await b.newPage({viewport:{width:1366,height:768}});await p.addInitScript(()=>localStorage.setItem('dy_keepTest','1'));p.on('pageerror',e=>console.log(e.message));
await p.goto(require('url').pathToFileURL(process.cwd()+'/dist/www/index.html').href);
const out='qa/v2/sidebar-'+process.argv[2]; fs.mkdirSync(out,{recursive:true});
let data={};
for(let r of ['chat','researchdesk','tasklist','data','shelf','settings','set','apikey','thread','chat2']){
 if(r!=='chat')await p.evaluate(r=>{if(r==='thread')openSession(SESSIONS.find(s=>s.id==='example-hemoglobin'));else if(r==='chat2')newChat();else go(r)},r);
 await p.mouse.move(700,12);await p.waitForTimeout(300);
 data[r]=await p.evaluate(()=>{
 let q=s=>document.querySelector(s);
 let all=[q('html'),q('body'),q('#app'),q('#side'),q('.brand'),q('.brand-home'),...q('.brand-home').querySelectorAll('span,strong,b,img,svg'),q('.side-toggle'),q('.gs-trigger'),...q('.gs-trigger').querySelectorAll('span,kbd,svg'),...document.querySelectorAll('#side .nav,#side .nav-tx,#side .nav svg,#chatGroups .lbl,#chatGroups .group-name,#navAcct .acct-b,#navAcct .acct-b span')].filter(Boolean);
 return Object.fromEntries(all.map((e,i)=>{
 let c=getComputedStyle(e),{x,y,width,height}=e.getBoundingClientRect();
 return [i+' '+e.tagName+'.'+(e.classList[0]||e.id),[c.fontSize,c.fontWeight,c.lineHeight,c.letterSpacing,c.fontFamily,c.transform,x,y,width,height,c.padding,c.gap,c.color,c.textRendering]]}))
 });
 if(r==='chat')console.log(await p.evaluate(()=>[...document.querySelectorAll('#side .brand,.gs-trigger,#side .nav,#navAcct')].map(e=>e.outerHTML.slice(0,800)).filter((x,i)=>i<3||i>6)));
 await p.screenshot({path:out+'/'+r+'.png',clip:{x:0,y:0,width:254,height:768}});
}
fs.writeFileSync(out+'/results.json',JSON.stringify(data,null,2));
for(let [k,a] of Object.entries(data.chat))console.log(k,a[0],a[1],a[2],a[3],a.slice(6,10).join(','));
for(let [r,d] of Object.entries(data))console.log(r,Object.entries(d).filter(([k,v])=>JSON.stringify(v.slice(0,12))!==JSON.stringify(data.chat[k]?.slice(0,12))).map(([k,v])=>k+' '+v[0]+' '+v[1]+' '+v[2]+' '+v.slice(6,10)).join(' | ').slice(0,420));
}finally{await b.close()}})()
