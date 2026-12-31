const fs=require('node:fs'),cp=require('node:child_process');
process.chdir(__dirname+'/..');
fs.rmSync('dist/www',{recursive:true,force:true});fs.mkdirSync('dist/www',{recursive:true});
cp.execFileSync(process.execPath,['wrap.js','src/index.html','dist/www/index.html']);
const read=name=>fs.readFileSync(name,'utf8').replace(/\r\n/g,'\n');
let src=read('dist/www/index.html');
function replace(target,value){
 if(!src.includes(target))throw Error(target);
 src=src.replace(target,()=>value);
}
replace(read('src/chat-groups.js'),read('desktop/projects.js'));
replace("row('group','移至分组')","row('group','移至项目')");
replace("lbl.textContent='未分组'","lbl.textContent='对话'");
replace('<head>',"<head><meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' data: blob:; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'\">");
replace('data-act="acctna">退出登录','data-service="logout">退出登录');
replace('<body>','<body><script src="./assets/vendor/markdown-it/markdown-it.min.js"></script><script src="./assets/cases/virome.js"></script><script>window.DY_MVP=1</script><link rel="stylesheet" href="desktop.css">');
src=src.replace(/<link rel="stylesheet" href="https:\/\/fonts.googleapis.com[^>]+>/g,'');
replace('<script src="./site-config.js"></script>','<script>window.DUANYAN_CONFIG={managedProxy:false}</script>');
const sample=JSON.parse(read('desktop/scanpy-example.json'));
if(sample.points.length!==sample.shape[0]||require('node:crypto').createHash('sha256').update(fs.readFileSync('assets/examples/'+sample.file)).digest('hex')!==sample.sha256)throw Error('Scanpy example data mismatch');
const scanExample=read('desktop/scanpy-example.js').replace('/* SCANPY_DATA */null',()=>JSON.stringify(sample));
const skills=read('desktop/skills.js').replace('/* TASK_COMPOSER */',()=>read('desktop/task-composer.js')).replace('/* CONNECTORS */',()=>read('desktop/connectors.js')).replace('/* SCANPY_EXAMPLE */',()=>scanExample);
const homeImages=Object.fromEntries(fs.readdirSync('assets/home').filter(f=>f.endsWith('.jpg')).map(f=>[f.slice(0,-4),'data:image/jpeg;base64,'+fs.readFileSync('assets/home/'+f,'base64')]));
replace('/* DESKTOP_MODULES */',read('desktop/page-frame.js')+'\n'+read('desktop/cell-field.js')+'\n'+read('desktop/services.js')+'\n'+read('desktop/local.js').replace('/* DESKTOP_SKILLS */',()=>skills)+'\n'+read('desktop/workspace.js').replace('/* HOME_IMAGES */{}',()=>JSON.stringify(homeImages))+'\n'+read('desktop/project-sort.js')+'\n');
const threadHead='/* Shared, non-modal output workspace for research conversations. */';
const modules=(...names)=>names.map(name=>read('desktop/'+name+'.js')).join('\n')+'\n';
// 序列组件放在 MVP 作用域里，那里才有示例会话和血红蛋白坐标；文件卡片两边都要用，放在外面。
const blockEnd=src.slice(src.lastIndexOf('}',src.indexOf(threadHead)),src.indexOf(threadHead));
replace(blockEnd+threadHead,modules('seq-data','seq-structure','seq-view','data-flow','task-view','chat-flow','chart-draw','charts')+'}\n'+modules('pdf-view','artifacts','step-data','process-view','virome-view')+threadHead);
// 对话流：回答带上序号，停止后的空回答也有操作；没有模型时不走关键词猜测。
replace('<div class="turn turn-ai"><span class="turn-g" aria-hidden="true"></span>','<div class="turn turn-ai${m._live?" is-playing":""}" data-i="${i}"><span class="turn-g" aria-hidden="true"></span>');
replace("!m._live&&m.text?replyToolbar(m,i):''","!m._live&&(m.text||m.stopped)?replyToolbar(m,i):''");
replace('aria-label="上传文件" title="上传文件"','aria-label="添加文件或引用" title="添加文件或引用"');
replace('上传文件</span><span class="sb">从本机选择','添加本地文件</span><span class="sb">从本机选择');
replace('data-go="__mat"','data-go="__project"><span class="ck"></span><span><span class="nm">从本地项目引用</span><span class="sb">浏览当前项目关联的文件夹</span></span></button><button class="menu-i is-go" type="button" data-go="__mat"');
replace("if(v==='__up'){","if(v==='__project'){window.localProjects();return}if(v==='__up'){");
replace("个人收藏、任务结果和导入文件","产出文件和上传文件");
replace("x.name+' · '+x.id","x.name+' · '+(x.local?x.version:x.id)");
const storageRow='<span class="lbl me-lbl">本地文件</span><section class="desk-config"><div><strong>本地数据存储位置</strong><small data-storage-note></small></div><div class="storage-field"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 6a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg><span data-storage-path></span></div><button type="button" class="desk-action" data-desk="storage">更改</button></section>';
replace('<span class="lbl me-lbl">账户管理</span>',storageRow+'<span class="lbl me-lbl">账户管理</span>');
replace('<p class="t-sm mut2" style="margin:0;text-align:center">端砚 · 生命科学　Desktop V2</p>','<span class="lbl me-lbl">关于</span><section class="desk-config"><div><strong>端砚 · 生命科学</strong><small>当前版本　<span data-version>2.0.7</span>　Windows x64</small><small data-update-status role="status" hidden></small><small class="about-legal"><a href="https://sso.openxlab.org.cn/protocol/service" target="_blank" rel="noopener">用户协议</a><a href="https://sso.openxlab.org.cn/protocol/privacy" target="_blank" rel="noopener">隐私政策</a></small></div><div class="about-actions">${window.photoCredits?.()||""}<button type="button" class="desk-action" data-desk="update">检查更新</button></div></section>');
src=src.replace(/if\(v==='__mat'\)ceMaterialsMenu\(el\);\s*\}\);/,match=>match+"window.decorateFileMenu?.();");
// Desktop ships a single light appearance, including when the OS prefers dark.
replace('<html', '<html data-theme="light"');
replace('<head>', '<head><meta name="color-scheme" content="only light">');
src=src.replace(/function themeApply\(\)\{[\s\S]*?\n(?=themeApply\(\);)/,"function themeApply(){document.documentElement.dataset.theme='light'}\n")
 .replace(/@media\s*\(prefers-color-scheme:\s*light\)/gi,'@media all')
 .replace(/@media\s*\(prefers-color-scheme:\s*dark\)/gi,'@media not all');
const end=src.lastIndexOf('</body></html>');
if(end<0)throw Error('Missing application closing tag');
src=src.slice(0,end)+'<link rel="stylesheet" href="workspace.css"><link rel="stylesheet" href="home.css"><link rel="stylesheet" href="v3.css">'+src.slice(end);
// The V3 layer is declared before every other layer, so its !important rules win over the older stacked styles.
replace('<head>','<head><style>@layer v3;</style>');
const glyphs=require('../design token/icons.cjs');
const symbols=require('../design token/project-icons.json');
const projectIcons=Object.fromEntries(symbols.map(([name,id,path])=>{
 if(path){
   if(glyphs.icons[id]||!/^[a-zA-Z0-9., -]+$/.test(path))throw Error('Invalid project icon '+id);
   glyphs.icons[id]={id,body:'<path d="'+path+'"/>'};
 }
 return [name,[glyphs.svg(id,glyphs.tokens.sizes.control),glyphs.svg(id,glyphs.tokens.sizes.heading)]];
}));
if(symbols.length>=50||Object.keys(projectIcons).length!==symbols.length)throw Error('Project icon list');
replace('/* PROJECT_SYMBOLS */{}',JSON.stringify(projectIcons));
replace('/* CONNECTOR_TRASH */',glyphs.svg('trash',16));
replace('/* CONNECTOR_PLUS */',glyphs.svg('plus',16));

if(!process.argv.includes('--webview'))src=src.replace('2.0.7</span>　Windows x64','1.6.9</span>　Desktop');
fs.writeFileSync('dist/www/index.html',glyphs.compile(src));
for(const f of ['desktop.css','workspace.css','home.css'])fs.copyFileSync('desktop/'+f,'dist/www/'+f);
fs.appendFileSync('dist/www/home.css','\n'+read('desktop/details.css')+'\n'+glyphs.writeStyles()+'\n'+read('desktop/files.css')+'\n'+read('desktop/skills.css')+'\n'+read('desktop/services.css'));
const v3=read('desktop/v3.css').replace(/\/\*[\s\S]*?\*\//g,'');
if(/@keyframes|!important|url\([^)]*;/.test(v3))throw Error('v3.css: keyframes, !important and data URLs are not allowed');
fs.writeFileSync('dist/www/v3.css',read('desktop/v3-tokens.css')+'@layer v3{\n'+v3.replace(/([^;{}\s])(\s*})/g,'$1;$2').replace(/;/g,' !important;')+'\n}\n');
// 启动界面单独一页：主界面还在载入时它就能动起来。点阵、logo、颜色和主界面用同一份。
const logoMark=src.match(/class="brand-mark"[^>]*>(?:\s|<!--[\s\S]*?-->)*(<svg[\s\S]*?<\/svg>)/)?.[1];
if(!logoMark)throw Error('launch.html: logo');
let launch=read('desktop/launch.html');
for(const [k,v] of Object.entries({'/* TOKENS */':read('desktop/v3-tokens.css'),'<!-- MARK -->':logoMark,'/* CELL_FIELD */':read('desktop/cell-field.js'),'{{VERSION}}':JSON.parse(read('package.json')).version})){
 if(!launch.includes(k))throw Error('launch.html: '+k);
 launch=launch.split(k).join(v);
}
fs.writeFileSync('dist/www/launch.html',launch);
// 首页照片已写进页面，只带上来源说明，不再重复放一份图片。
fs.cpSync('assets','dist/www/assets',{recursive:true,filter:f=>!/[\\/]home[\\/].*\.jpg$/.test(f)});



