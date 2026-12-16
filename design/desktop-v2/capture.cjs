// Re-measure the local prototype in an isolated browser. Never overwrite a baseline.
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { createHash } = require('node:crypto');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '../../dist/www');
const out = path.join(__dirname, process.argv[2] || 'review-' + Date.now());
if (path.dirname(out) !== __dirname) throw Error('Choose a new subfolder name');
const files = ['index.html','desktop.css','workspace.css','home.css'];
const source = Object.fromEntries(files.map(f => [f,createHash('sha256').update(fs.readFileSync(path.join(root,f))).digest('hex')]));
const composer = {
  body: '.ask-b', input: '#ask', toolbar: '.ask-bar', project: '.ask-bar [data-desk=project]',
  upload: '.ask-bar [data-act=askfile]', tools: '.rw-picker-toggle', model: '.ask-bar .ctl-dd', send: '.desk-send'
};
const home = {
  content: '.rw-home-inner', heading: '.start-greeting h1', frame: '.start-compose',
  ...composer, suggestions: '.quick-research', suggestion: '.quick-research button'
};
const chat = {
  current: '.history-item.is-current', header: '.rw-chat-title', flow: '.chat-flow', user: '.turn-me .turn-b',
  answer: '.turn-ai .turn-p', result: '.dock-chart-link', footer: '.chat-ask', frame: '.chat-ask .ask', ...composer
};
const variables = ['surface','paper','ink','ink-2','ink-3','line','line-2','dry','dry-ink','dry-soft','on-dry','s1','s2','s3','s4','s5','s6','sans','sh-2'];
async function run() {
  if(fs.existsSync(out)) throw Error('Choose an unused directory');
  fs.mkdirSync(out);
  const browser = await chromium.launch({channel:'chrome',headless:true});
  const errors = [];
  const data = {source,chrome:browser.version(),deviceScaleFactor:1,theme:'light',reducedMotion:true,scenes:{}};
  try {
    const page = await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1,colorScheme:'light',reducedMotion:'reduce'});
    page.setDefaultTimeout(6000);
    page.on('pageerror', e => errors.push(e.message));
    await page.route(/^https?:/, route => route.abort());
    await page.addInitScript(()=>{window.duanyanFrame=true;localStorage.dy_keepTest='1';localStorage.dy_desktop_login_v1='false'});
    const click=selector=>page.locator(selector).first().click();
    await page.goto(pathToFileURL(path.join(root,'index.html')).href);
    const take = async (name,selectors,shot=true) => {
      await page.evaluate(() => document.fonts.ready.then(()=>true));
      await page.waitForTimeout(450);
      const scene = await page.evaluate(({selectors,variables}) => {
        const nodes = {};
        for (const [key,selector] of Object.entries(selectors)) {
          const node = document.querySelector(selector);
          if (!node) throw Error('Missing ' + selector);
          const s = getComputedStyle(node);
          const box = node.getBoundingClientRect();
          const rect = ['x','y','width','height'].map(k => +box[k].toFixed(2));
          const style = {};
          for (const prop of ['display','color','backgroundColor','backgroundImage','border','borderRight','borderBottom','borderRadius','boxShadow','outline','opacity','fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','padding','gap','maxWidth','overflow','whiteSpace','textOverflow']) style[prop] = s[prop];
          nodes[key] = {selector,rect,style};
          if (node.matches('button')) nodes[key].disabled = node.disabled;
        }
        const scope = getComputedStyle(document.querySelector('#view'));
        const vars = Object.fromEntries(variables.map(k=>['--'+k,scope.getPropertyValue('--'+k).trim()]));
        return {viewport:[innerWidth,innerHeight],documentOverflow:document.documentElement.scrollWidth-innerWidth,vars,nodes};
      },{selectors,variables});
      data.scenes[name] = scene;
      if (shot) await page.screenshot({path:path.join(out,name+'.png'),animations:'disabled'});
      console.log(name, Object.entries(scene.nodes).filter(([,n])=>!n.rect[2]).map(([k])=>k));
    };
    await page.locator('#desktop-login .primary').waitFor();
    await take('login',{brand:'.login-logo',slogan:'.login-slogan',submit:'#desktop-login .primary'});
    await click('#desktop-login .primary');
    await take('sso',{title:'.login-auth',submit:'#desktop-login .primary'});
    await click('#desktop-login .primary');
    await page.locator('.start-compose').waitFor();
    await page.mouse.move(0,0);
    await take('home',{side:'#side',nav:'#navA .nav',history:'.history-item',search:'.brand .gs-trigger',account:'.acct-b',avatar:'.acct-b .avatar',feedback:'.app-feedback',...home});
    await page.locator('.acct-b .avatar').first().hover();
    await take('account',{account:'.acct-b',tooltip:'#control-tooltip'});
    await click('.app-feedback');
    await take('feedback',{dialog:'.reply-feedback',input:'.reply-feedback textarea'});
    if(await page.locator('.feedback-log').count()) throw Error('Unexpected global log ID');
    await click('.feedback-close');
    await click('.brand .gs-trigger');
    await page.fill('.gs-input','Scanpy');
    await take('search',{input:'.gs-input',result:'.gs-row'});
    await page.keyboard.press('Escape');
    await page.locator('#navA .nav').first().hover();
    await take('nav-hover',{nav:'#navA .nav'},false);
    await page.mouse.move(0,0);
    await page.locator('#ask').fill('整理这份数据的字段说明');
    await take('focus',{frame:home.frame,input:home.input,send:home.send});
    await page.locator('.desk-send').hover();
    await take('send-hover',{send:home.send},false);
    await page.locator('#ask').fill('');
    await page.keyboard.press('Tab');
    await page.mouse.click(2,2);
    await page.setViewportSize({width:840,height:800});
    await take('compact',{side:'#side',...home});
    await page.setViewportSize({width:1440,height:900});
    await page.locator('.history-open').filter({hasText:'Scanpy'}).first().click();
    await page.mouse.move(0,0);
    await page.locator('.scanpy-body').waitFor();
    await take('split',{...chat,step:'.trace-open',arrow:'.trace-open svg',dock:'#threadDock',tabs:'.dock-bar',chart:'.scanpy-body'});
    await page.locator('.dock-chart-link').first().click();
    await page.mouse.move(0,0);
    await page.locator('#threadDock').waitFor({state:'hidden'});
    await take('chat',chat);
    await page.locator('.trace-open').last().click();
    const log={steps:'.execution-log nav',body:'.execution-log article'};
    await take('diff',log);
    await click('.execution-log nav button');
    await take('code',log);
    await page.locator('#navC .nav').filter({hasText:'专家工具'}).click();
    await page.mouse.move(0,0);
    await page.locator('.skill-row').first().waitFor();
    await take('skills',{current:'#navC .nav[aria-current=page]',heading:'.skill-head h1',filter:'.rw-filters input',tab:'.skill-tabs .on',row:'.skill-row',title:'.skill-label strong',toggle:'.skill-switch'});
    await click('.plugin-entry[data-id=vcell] .skill-actions button');
    await click('.part-list summary');
    await take('plugin',{components:'.part-list',item:'.part-list details'});
    await page.evaluate(()=>go('shelf'));
    await click('[data-key=skills]');
    await click('[data-sk=detail]');
    await take('skill-detail',{dialog:'.skill-detail'});
    await page.keyboard.press('Escape');
    await click('[data-key=connectors]');
    await take('connectors',{row:'[data-connector]'});
    await click('[data-service=edit]');
    await take('connector-detail',{dialog:'.connector-dialog',form:'#connector-form'});
    await page.keyboard.press('Escape');
    await page.evaluate(()=>go('data'));
    await take('files',{table:'[data-dataset-body] table',actions:'.favorite-actions'});
    await click('[data-rw=dbKind][data-id=upload]');
    await take('upload',{tab:'[data-rw=dbKind][data-id=upload]'});
    await page.evaluate(()=>go('researchdesk'));
    await click('[data-rw=watchList]');
    await take('schedule',{view:'#view'});
    if (errors.length) throw Error(errors.join('\n'));
    fs.writeFileSync(path.join(out,'styles.json'),JSON.stringify(data,null,2)+'\n');
  } finally { await browser.close(); }
}
run().catch(e=>{ console.error(e); process.exitCode=1; });
