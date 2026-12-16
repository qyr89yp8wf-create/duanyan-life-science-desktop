'use strict';
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const {createHash} = require('node:crypto');
const root = path.join(__dirname, '..');
const baseline = path.join(root, '06-视觉基准', 'baseline');
const source = path.join(root, '02-Desktop-V2', 'dist', 'www');
const load = dir => JSON.parse(fs.readFileSync(path.join(dir, 'styles.json'), 'utf8'));
const expected = load(baseline);
const name = process.argv[2] || 'review-' + Date.now();
if (!/^[a-zA-Z0-9_-]+$/.test(name)) throw Error('Use a new folder name with letters, numbers, - or _');
const out = path.join(__dirname, name);
function run(file, args=[]) {
  const result = cp.spawnSync(process.execPath,[path.join(__dirname,file),...args], {stdio:'inherit'});
  if(result.error) throw result.error;
  return result.status === 0;
}
if (!run('capture.cjs',[name])) throw Error('Capture failed. Check the output above.');
const tokenOK = run('check.cjs',[name]);
const actual = load(out);
const changes = [];
const review = [];
const lines = [];
function check(label, a, b, delta=0) {
  if (a === b || (typeof a==='number' && typeof b==='number' && Math.abs(a-b)<=delta)) return;
  changes.push([label,a,b]);
}
const hash = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
for (const [file, h] of Object.entries(expected.source)) {
  if (hash(path.join(source,file)) !== h) review.push('原型构建变化 · '+file);
}
if (actual.chrome !== expected.chrome) review.push('Chrome 版本变化 · '+actual.chrome);
for(const key of ['theme','reducedMotion','deviceScaleFactor']) check(key,expected[key],actual[key]);
let total=0;
for(const [id,scene] of Object.entries(expected.scenes)) {
  const before=changes.length, found=actual.scenes[id];
  if (!found) { changes.push([id,'场景存在','缺失']); continue; }
  check(id+'.viewport',scene.viewport.join('×'),found.viewport.join('×'));
  check(id+'.overflow',0,found.documentOverflow);
  for(const [k,v] of Object.entries(scene.vars)) check(id+'.'+k,v,found.vars[k]);
  for (const [key, want] of Object.entries(scene.nodes)) {
    total++;
    const label=id+'.'+key, got=found.nodes[key];
    if(!got) { changes.push([label,'节点存在','缺失']); continue; }
    check(label+'.disabled',want.disabled,got.disabled);
    for(const [k,v] of Object.entries(want.style)) check(label+'.'+k,v,got.style[k]);
    ['x','y','width','height'].forEach((k,i)=>check(label+'.'+k,want.rect[i],got.rect[i],1));
  }
  const image=id+'.png', ref=path.join(baseline,image), screenshot=path.join(out,image);
  const hasImage=fs.existsSync(ref);
  if (hasImage && !fs.existsSync(screenshot)) changes.push([image,'存在','缺失']);
  const compare = hasImage ? '[原图](../../06-视觉基准/baseline/'+image+') · [本次]('+image+')' : '仅样式';
  lines.push('| '+id+' | '+Object.keys(scene.nodes).length+' | '+(changes.length-before)+' | '+compare+' |');
}
const passed = !changes.length && tokenOK;
const escape = text => String(text).replaceAll('|','／').replaceAll('\n',' ');
const md = ['# Desktop V2 · 渲染自检报告','', '生成时间 '+new Date().toISOString()+' · Chrome '+actual.chrome,
  '', '**'+(passed?'结构与样式检查通过':'存在需修复差异')+'**　'+total+' 个节点，'+changes.length+' 处差异。18 项 Token 校验'+(tokenOK?'通过':'失败，详情见控制台')+'。',
  '', '范围限于打包原型的浏览器渲染。截图供人工对照，未进行逐像素判定。真实执行、Windows 交互和 DSH 接入仍需单独验收。',
  '',...review.map(t=>'- '+t),'','| 场景 | 节点 | 差异 | 对照 |','| --- | ---: | ---: | --- |',...lines];
if (changes.length) md.push('','| 节点及属性 | 基准 | 本次 |','| --- | --- | --- |',...changes.map(row=>'| '+row.map(escape).join(' | ')+' |'));
fs.writeFileSync(path.join(out,'report.md'),md.join('\n')+'\n');
fs.writeFileSync(path.join(out,'result.json'),JSON.stringify({passed,tokenOK,review,changes},null,2));
console.log('Report:',path.join(out,'report.md'), 'changes:', changes.length, 'review:', review);
if(!passed) process.exitCode=1;
