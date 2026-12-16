const { chromium } = require('playwright');
const path = require('node:path');
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
const page=await browser.newPage();await page.setContent('<main data-dy-ui="desktop-v2"><div></div></main>');
for(let file of ['../tokens.css','desktop.tokens.css'])await page.addStyleTag({path:path.join(__dirname,file)});
const {scenes}=require(path.join(__dirname,process.argv[2] || 'mvp-207','styles.json'));
const tests=[
['home','side','backgroundColor','desktop-sidebar-bg'],
  ['home','nav','height','desktop-nav-height'],
  ['home','history','height','desktop-history-height'],
  ['home','content','maxWidth','home-max-width'],
  ['home','frame','backgroundColor','home-composer-bg'],
  ['home','frame','borderRadius','home-composer-radius'],
  ['home','frame','boxShadow','home-composer-shadow'],
  ['focus','frame','boxShadow','home-composer-focus-shadow'],
  ['chat','flow','maxWidth','thread-max-width'],
  ['split','header','height','thread-header-height'],
  ['chat','frame','backgroundColor','thread-composer-bg'],
  ['chat','frame','borderRadius','thread-composer-radius'],
  ['home','send','width','send-size'],
  ['focus','send','backgroundImage','send-bg'],
  ['send-hover','send','backgroundImage','send-hover-bg'],
  ['home','send','backgroundColor','send-disabled-bg'],
  ['home','send','color','send-disabled-fg'],
  ['skills','filter','borderRadius','skills-search-radius']];
if(scenes.login) tests.push(
  ['home','account','height','account-height'],
  ['home','feedback','height','feedback-height'],
  ['home','avatar','backgroundColor','desktop-avatar-bg'],
  ['home','search','width','search-size'],
  ['split','step','width','step-detail-size'],
  ['split','arrow','width','step-detail-icon']);
const failures=await page.evaluate(({tests,scenes})=>{
let failures=[];const el=document.querySelector('div');
for(const [scene,key,prop,suffix] of tests){
el.removeAttribute('style');el.style[prop]='var(--dy-cmp-'+suffix+')';
let value=getComputedStyle(el)[prop],src=scenes[scene].nodes[key],ref=prop==='height'?src.rect[3]+'px':prop==='width'?src.rect[2]+'px':src.style[prop];
if(value!==ref) failures.push([suffix,value,ref])
}
return failures;
},{tests,scenes});
console.log(tests.length + ' checks, ' + failures.length + ' differences (token, candidate, reference)');
if (failures.length) { console.table(failures); process.exitCode = 1; }
}finally{await browser.close()}
})().catch(e => { console.error(e); process.exitCode = 1; });
