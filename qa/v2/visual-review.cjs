const {chromium}=require('playwright'),fs=require('fs');
(async()=>{const b=await chromium.launch({channel:'chrome'});try{
const p=await b.newPage({viewport:{width:1366,height:768},colorScheme:"dark"});p.setDefaultTimeout(3000);
p.on('pageerror',e=>console.log('ERROR',e.message));
await p.goto(require("url").pathToFileURL(process.cwd()+'/dist/www/index.html').href);
const snap=async name=>{await p.mouse.move(300,10);await p.waitForTimeout(240);await p.screenshot({path:'qa/v2/test-'+name+'.png'})};
await snap('home');console.log(await p.evaluate(()=>[document.documentElement.dataset.theme,document.querySelector('.ask-bar')?.innerText,getComputedStyle(document.querySelector('.rw-home'),'::before').backgroundImage.slice(0,180)]));
await p.click('[data-add-group]');await snap('project');await p.keyboard.press('Escape');
await p.click('[data-rw=startPrompt][data-id=protein]');await snap('selected');
await p.click('.rw-picker-toggle');await snap('picker');await p.keyboard.press('Escape');
await p.setViewportSize({width:906,height:556});await snap('small');await p.setViewportSize({width:1366,height:768});
for(let r of ['tasklist','data','settings','researchdesk','shelf']){await p.evaluate(r=>go(r),r);await snap(r)}
}finally{await b.close()}})()
