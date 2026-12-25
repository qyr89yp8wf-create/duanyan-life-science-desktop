import re
LOGO=re.search(r'<g transform.*</g></g>',open('../../v3/app-icon.svg').read(),re.S)[0]
MARK=f'<svg viewBox="270 290 490 450" aria-hidden="true">{LOGO}</svg>'
DOWN='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 19.5h14"/></svg>'
REL='https://github.com/OkraBing/duanyan-desktop-ui/releases/tag/v1.6.4'
MAIN=f'<a class="btn pri" data-main href="#download">{DOWN}<b style="font-weight:500">下载桌面版</b></a>'
LOGIN='''<section class="ch login" id="login" hidden><div class="wrap"><div class="login-card">
<h2>返回端砚客户端</h2>
<p>客户端正在等待登录。点下面的按钮回到客户端继续。</p>
<p><a class="btn pri" href="duanyan://login">打开客户端</a></p>
<p class="fine">没有自动返回时，回到客户端点「我已完成授权」。<br>账号登录暂未开放，这一步不收集任何信息。</p>
<p class="fine">继续即表示你已阅读并同意<a href="https://sso.openxlab.org.cn/protocol/service" target="_blank" rel="noopener">《用户协议》</a>和<a href="https://sso.openxlab.org.cn/protocol/privacy" target="_blank" rel="noopener">《隐私政策》</a></p>
<p class="fine">还没有装客户端？<a href="#download">下载端砚</a></p>
</div></div></section>'''
def nav(links): return f'<header class="nav"><div class="in"><a class="brand" href="#top" aria-label="端砚生命科学，回到顶部">{MARK}端砚<i>生命科学</i></a><ul>'+''.join(f'<li><a href="{h}">{t}</a></li>' for h,t in links)+'</ul><a class="btn pri" href="#download">下载</a></div></header>'
ROWS='<div class="dl-card dl-list">'+''.join(f'<div class="dl-row"><div><b>{n}</b><span>{d}</span></div><em>{s}</em><a class="btn" data-pack="{k}" href="#" aria-label="下载 {n} 安装包">下载</a></div>' for k,n,d,s in [('win','Windows','Windows 10 / 11，64 位','124 MB'),('arm','Mac · Apple 芯片','M1 及以后的机型','122 MB'),('intel','Mac · Intel','2020 年及以前的多数机型','130 MB')])+'</div>'
HELPS=f'''<div class="helps"><div><h3>当前版本支持</h3><p>打开 24 段示例对话，查看完整的过程、图表和报告。<br>用 CSV、TSV 和 TXT 表格检查数据质量、画科研图表。<br>自由提问暂未开放。</p></div>
<div><h3>首次打开被系统拦截</h3><p>Mac：在「系统设置 → 隐私与安全性」点「仍要打开」。<br>Windows：点「更多信息 → 仍要运行」。</p></div></div>'''
def foot(extra=''): return f'<footer><div class="wrap"><span>端砚生命科学 v1.6.4{extra}</span><div><a href="https://sso.openxlab.org.cn/protocol/service" target="_blank" rel="noopener">用户协议</a><a href="https://sso.openxlab.org.cn/protocol/privacy" target="_blank" rel="noopener">隐私政策</a><a href="{REL}" target="_blank" rel="noopener">版本说明</a><a href="https://github.com/OkraBing/duanyan-desktop-ui" target="_blank" rel="noopener">GitHub</a></div></div></footer>'
