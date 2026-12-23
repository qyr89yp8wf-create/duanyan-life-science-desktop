import re
LOGO=re.search(r'<g transform.*</g></g>',open('../../v3/app-icon.svg').read(),re.S)[0]
MARK=f'<svg viewBox="270 290 490 450" aria-hidden="true">{LOGO}</svg>'
DOWN='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 19.5h14"/></svg>'
PRE='https://okrabing.github.io/duanyan-preview/'
REL='https://github.com/OkraBing/duanyan-desktop-ui/releases/tag/desktop-mvp-v1.2'
MAIN=f'<a class="btn pri" data-main href="#download">{DOWN}<b style="font-weight:500">下载桌面版</b></a>'
TRY=f'<a class="btn sec" href="{PRE}" target="_blank" rel="noopener">在线体验</a>'
def nav(links): return f'<header class="nav"><div class="in"><a class="brand" href="#top" aria-label="端砚生命科学，回到顶部">{MARK}端砚<i>生命科学</i></a><ul>'+''.join(f'<li><a href="{h}">{t}</a></li>' for h,t in links)+f'<li><a href="{PRE}" target="_blank" rel="noopener">在线体验</a></li></ul><a class="btn pri" href="#download">下载</a></div></header>'
ROWS='<div class="dl-card dl-list">'+''.join(f'<div class="dl-row"><div><b>{n}</b><span>{d}</span></div><em>{s}</em><a class="btn" data-pack="{k}" href="#" aria-label="下载 {n} 安装包">下载</a></div>' for k,n,d,s in [('arm','Mac · Apple 芯片','M1 及以后的机型','125 MB'),('intel','Mac · Intel','2020 年及以前的多数机型','135 MB'),('win','Windows','Windows 10 / 11，64 位','127 MB')])+'</div>'
HELPS=f'''<div class="helps"><div><h3>体验版能做什么</h3><p>运行 12 个内置示例，查看完整的过程和结果；检查自己的 CSV、TSV 和 TXT 文件。还没有接入大模型，暂时不能回答自由提问。</p></div>
<div><h3>首次打开被系统拦截</h3><p>Mac：在「系统设置 → 隐私与安全性」点「仍要打开」。<br>Windows：点「更多信息 → 仍要运行」。</p></div></div>'''
def foot(extra=''): return f'<footer><div class="wrap"><span>端砚生命科学 v1.2 体验版。界面为实际截图，数据为示例。{extra}</span><div><a href="{REL}" target="_blank" rel="noopener">版本说明</a><a href="https://github.com/OkraBing/duanyan-desktop-ui" target="_blank" rel="noopener">GitHub</a></div></div></footer>'
