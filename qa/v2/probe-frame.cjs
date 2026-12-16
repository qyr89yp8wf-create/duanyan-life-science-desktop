const {chromium}=require('playwright');
(async()=>{let b=await chromium.launch({channel:"chrome"}),p=await b.newPage({viewport:{width:1366,height:768}});p.setDefaultTimeout(2500)
try{
p.on('pageerror',e=>console.log('ERROR',e.message));await p.addInitScript(()=>{localStorage.setItem('dy_keepTest','1');window.duanyanFrame=true});await p.goto(require('url').pathToFileURL(process.cwd()+'/dist/www/index.html').href)
const click=s=>p.locator(s).first().click(),ss=async n=>{await p.waitForTimeout(300);await p.screenshot({path:'delivery/checks/'+n+'.png'})}
const inspect=async (s,rule)=>console.log(await p.evaluate(([s,rule])=>{let e=document.querySelector(s);if(!e)return s+' missing';let c=getComputedStyle(e);return [s,e.outerHTML.slice(0,490),[c.borderRadius,c.background,c.width,c.height,c.opacity,c.padding],Object.keys({'--surface-2':1,'--line-2':1}).map(k=>c.getPropertyValue(k)),[...document.styleSheets].flatMap(sheet=>{try{return [...sheet.cssRules].filter(r=>r.selectorText&&e.matches(r.selectorText)&&r.style.getPropertyPriority(rule)).map(r=>r.selectorText.slice(0,155)+'='+r.style[rule])}catch{return []}}).slice(-14)]},[s,rule]))
await p.setViewportSize({width:820,height:610});await pageWait();await p.evaluate(()=>toggleDesktopSidebar());await pageWait();
async function pageWait(){await p.waitForTimeout(350)}
console.log(await p.evaluate(()=>[...document.querySelectorAll('#side,#side *')].filter(x=>{let r=x.getBoundingClientRect();return x.clientWidth>140&&r.y<=333&&r.bottom>=280}).map(x=>{let c=getComputedStyle(x),r=x.getBoundingClientRect();return [x.tagName,x.className,x.id,r.y,r.bottom,c.borderTop,c.borderBottom,c.boxShadow,c.backgroundColor,getComputedStyle(x,'::after').content]})))
}finally{await b.close()}})()

