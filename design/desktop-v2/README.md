# 端砚 Desktop V2 · Codex 还原与验收规范

2026-12-16 ｜ Desktop 2.0.7 本地构建 ｜ 浅色 ｜ 灰白工作区、墨色正文、蓝色操作

## 桌面端状态索引

[MVP 20 张截图与实测样式](mvp-207/) · [删减前的完整版](current/) · [历史基准](baseline/)

以下场景与下方的首页、会话、分屏及专家工具共用同一份构建。历史基准仅用于追溯。登录和上传使用本地模拟数据。

| 场景 | 交互与验收要点 |
| --- | --- |
| [登录](mvp-207/login.png) · [身份认证](mvp-207/sso.png) | 右侧为 DNA 双螺旋，辅以浅色标尺、图纸网格及神经网络底纹，左侧品牌、两行标语和登录入口。认证页提供确认登录与返回。 |
| [账户](mvp-207/account.png) · [全局反馈](mvp-207/feedback.png) | 28 px 蓝底头像，悬停提示「系统设置」。账户与反馈按钮等高 36 px。全局反馈不展示日志 ID，针对回复的反馈保留日志 ID。 |
| [搜索](mvp-207/search.png) | 应用标识行右侧放大镜或 Ctrl+K 打开，仅模糊匹配对话和文件名。 |
| [代码与输出](mvp-207/code.png) · [文件改动](mvp-207/diff.png) | 主对话保留执行步骤。可查看的步骤增加 12 px 右上箭头，热区 20 × 20 px。侧栏按操作切换详情，文件差异区分增删。多张图表各用独立页签。 |
| [插件组件](mvp-207/plugin.png) · [技能详情](mvp-207/skill-detail.png) | 插件详情按类型筛选组件，展开条目查看参数。技能详情用弹窗。 |
| [连接器](mvp-207/connectors.png) · [参数详情](mvp-207/connector-detail.png) | 仅在专家工具内管理已有 MCP 连接器，不提供注册。两条预置数据。当前视口下参数弹窗与技能弹窗同宽 880 px，长表单内部滚动。 |
| [我的文件](mvp-207/files.png) | 来源对话和来源任务分列，字重均为 400，缺失时显示短横线。常驻引用到对话、下载，其他操作收进省略号。 |
| [设置](../../qa/v2/mvp-review/models.png) | 手机、邮箱和密码只读，默认模型仅显示模型名称。 |
| [上传文件](mvp-207/upload.png) | 我的文件分为全部文件、产出文件、上传文件。对话和任务产出合并。对话附件自动上传，数据库不提供上传按钮。图示为空列表。 |
| [定时任务](mvp-207/schedule.png) | 应用关闭时暂停执行，重新打开后跳过错过的计划。 |

## 交给 Codex 的任务

> 先读本文件和 [styles.json](mvp-207/styles.json)，打开下表中本次要改的场景截图。找出目标项目中负责这些区域的组件，列出“原型节点 → 目标组件 → 变量 → 状态”对应关系。保留 DSH 现有发送、取消、消息流、权限和会话逻辑。只改指定区域的呈现，优先复用已有接口和端砚变量。先完成首页输入、会话再到结果分屏的完整路径。用同样视口、内容和状态截图，逐项比较位置、字号、颜色、边框、交互与溢出。交付前修复差异，列出还未验证的项目，附原图、实现图和差异表。不要用新实现覆盖原型基准。

**判断依据**　以下数据来自 [客户端页面](../../Windows-2.0.7/www/index.html) 在 Chrome 中的最终渲染。发生冲突时，先核对版本、窗口、状态与父容器，再按同版本实测值验收。页面源码里的单条规则可能被后续样式覆盖。跨尺寸按布局规则实现，避免复制单张图的坐标。

## 1　按画面对照

| 原型参考图 | 复现方式 | 重点检查 |
| --- | --- | --- |
| [首页](mvp-207/home.png) | 1440 × 900，新建对话，空输入 | 左栏 252px，首页主体在剩余空间居中，最大宽度 920px。标题和输入框左边缘对齐。下方三组建议。 |
| [聚焦并有内容](mvp-207/focus.png) | 输入“整理这份数据的字段说明”，保留焦点 | 外框变蓝并出现浅蓝环，发送按钮可用，输入框整体尺寸不变。 |
| [窄窗口](mvp-207/compact.png) | 清空输入，失焦，840 × 800 | 侧栏收起，顶部出现导航入口，主体宽 784px。仍有三列建议和完整工具栏。 |
| [结果分屏](mvp-207/split.png) | 1440 × 900，打开历史中的 Scanpy 单细胞分布示例 | 本次左、中、右宽 252 / 618 / 570px。中右顶栏均高 56px，结果链接选中，右侧图例和数据来源可见。保留拖动调宽能力。 |
| [会话](mvp-207/chat.png) | 点击同一条结果链接收起右栏 | 消息流和底部输入区最大宽度 836px，居中。链接恢复灰底，保留对话和当前会话高亮。 |
| [专家工具](mvp-207/skills.png) | 左栏进入专家工具 | 标题 20/28px，搜索框高 40px、圆角 6px，选中的页签高 34px。示例开关 32 × 18px。 |

[实测文件](mvp-207/styles.json) 的 `scenes.split.nodes.frame` 表示分屏会话输入框。每个节点记录原型选择器、`rect`（左、上、宽、高，CSS px）以及最终样式。悬停另见 `nav-hover` 和 `send-hover`。目标项目按功能角色对照，无须复制原型 DOM。

## 2　怎样选 Token

[共用变量](../tokens.css) 保留 Web V3 的候选命名。[桌面增量](desktop.tokens.css) 仅包含变量声明。本原型尚未加载这两个文件。目标项目采用时先引入共用表，再引入增量，在端砚根容器标记 `data-dy-ui="desktop-v2"`。弹层若挂到容器外，检查其变量继承范围。

| 基础值 | 语义 | 桌面组件示例 |
| --- | --- | --- |
| `--dy-ref-gray-50` · #f5f7f9 | `--dy-sys-surface-paper` | `--dy-cmp-desktop-sidebar-bg` |
| `--dy-ref-slate-950` · #18222e | `--dy-sys-text-primary` | `--dy-cmp-field-text` |
| `--dy-ref-blue-50` · #e9eff8 | `--dy-sys-selection-fill` | `--dy-cmp-nav-current-bg` |
| `--dy-ref-blue-700` · #284e86 | `--dy-sys-action-primary` | `--dy-cmp-nav-current-text` |
| `--dy-ref-size-16` · 16px | `--dy-sys-radius-entry` | `--dy-cmp-home-composer-radius` |
| `--dy-ref-size-10` · 10px | `--dy-sys-radius-panel` | `--dy-cmp-thread-composer-radius` |

以下属性用来示范如何把同一个输入组件分成两种场景。选择器是目标项目可自定义的标记。

```css
[data-dy-ui="desktop-v2"] [data-composer="home"] {
  background: var(--dy-cmp-home-composer-bg);
  border: 1px solid var(--dy-cmp-field-border);
  border-radius: var(--dy-cmp-home-composer-radius);
  box-shadow: var(--dy-cmp-home-composer-shadow);
}
[data-dy-ui="desktop-v2"] [data-composer="home"]:focus-within {
  border-color: var(--dy-cmp-composer-focus);
  box-shadow: var(--dy-cmp-home-composer-focus-shadow);
}
[data-dy-ui="desktop-v2"] [data-composer="thread"] {
  background: var(--dy-cmp-thread-composer-bg);
  border: 1px solid var(--dy-cmp-field-border);
  border-radius: var(--dy-cmp-thread-composer-radius);
  box-shadow: none;
}
```

## 3　迁移到 DSH 时保留的细节

下表按职责描述接入点。实际组件名、插槽和主题接口以目标项目安装的版本为准。

| 目标职责 | 原型参照 | 实现要求 |
| --- | --- | --- |
| 导航与会话选择 | `#side .nav`、`.history-item` | 常规视口下主导航高 40px，历史行高 36px，圆角 5px。悬停 #f0f3f6，当前项浅蓝底深蓝字。按当前路由或会话 ID 设置选中。 |
| 首页内容 | `.rw-home-inner`、`.start-greeting h1` | 标题字重 600，字号 `clamp(26px,2.25vw,34px)`，行高 1.35。沿用[原背景图](../../assets/research-chat-bg.jpg)，右上对齐、cover、不重复，透明度 .76，高 `clamp(300px,54vh,660px)`，从 28% 起向下淡出。 |
| 首页输入区 | `.start-compose`、`.ask-b`、`#ask` | 白底，1px #d5dce4 边框。内层上、左右、下留白 16 / 20 / 12px。正文 16/25.6px，输入高度 `clamp(88px,13vh,144px)`。焦点在任一子控件时保留外框反馈。 |
| 会话输入区 | `.chat-ask .ask`、`.ask-b` | 白底无阴影。内层留白 14 / 16 / 10px。输入正文 14/24px，空态文本区实测高 48px。允许内容增长。 |
| 输入工具栏 | `.ask-bar`、`.desk-send` | 项目、添加文件、工具在左，模型和发送在右。发送始终占 32 × 32px 圆形区域。隐藏文字时保留可访问名称。 |
| 消息渲染 | `.turn-me .turn-b`、`.turn-ai .turn-p` | 用户气泡圆角 20px，留白 12px 20px，正文 14/24px。示例回答为透明底，14/24.5px。执行过程、正文、结果链接和操作行保持分层。 |
| 结果面板 | `.dock-chart-link`、`#threadDock` | 链接选中态与面板可见性同步。保留图表分类颜色、图例、来源与标签关闭操作。品牌蓝不可统一替换图表色。 |
| 专家工具列表 | `.skill-row`、`.skill-switch` | 示例行内边距 16px，间隔 12px，名称 14/20px、字重 600。描述换行可以撑高行，不锁死行高。 |

### 发送状态

- 空输入禁用时使用 `--dy-cmp-send-disabled-bg` 和 `--dy-cmp-send-disabled-fg`。透明度为 1，清除可用态渐变。不要套用旧通用按钮的 .48。
- 可发送时用 `background: var(--dy-cmp-send-bg)` 配白色图标。悬停切换 `--dy-cmp-send-hover-bg`，另加 3px 浅蓝外环。渐变需设置整个 background。
- 按下、生成中及减少动画规则见 [home.css](../../desktop/home.css) 的 `.desk-send`。生成中显示停止标记，按真实任务状态切换。上述动态行为只核对了源规则，需在 DSH 中另测取消、失败恢复和防重复发送。

### 窗口和容器分别判断

| 触发范围 | 应检查的行为 |
| --- | --- |
| 窗口宽 ≤ 1060px、≤ 790px | 首页左右边距改为 28px，进入第二个断点后建议区变单列。 |
| 窗口高 ≤ 700px | 首页文本区高 72px，压缩上下留白。 |
| `composer` 宽 ≤ 620 / 520px | 先收起首页工具文字，再收起附件文字并缩小按钮间距。按工具栏实际宽度计算。 |
| `composer` 宽 ≤ 400 / 320px | 先限制项目和模型名称，已选工具时可隐藏项目名。最窄时项目名、模型名都隐藏，保留操作入口。 |
| `split-chat` 宽 ≤ 590 / 470px | 收紧会话内容和顶栏边距，再压缩工具栏间隔。窗口宽 ≤ 870px 时结果面板宽度用 `min(96vw,580px)`。 |

断点由 [home.css](../../desktop/home.css) 和 [workspace.css](../../desktop/workspace.css) 整理。上表中未出现在参考图里的边界需单独拖动验证，重点检查长项目名、长模型名与已选工具同时出现时的遮挡。

## 4　验收和更新

1. 在目标程序用相同内容和窗口复现本次涉及的参考图。建议关键边缘和控件尺寸误差控制在 1 CSS px 内，字号、字重、色值和状态按表核对。时间戳、字体抗锯齿单独标记。区分文字被截断与容器位置偏移。
2. 用键盘走一次输入、工具选择、发送和收起分屏。确认焦点可见、不重复发送、对话保留、无非预期横向滚动。真实调用和权限另做功能验收。
3. 每个差异记成一行，包含场景、节点、原型值、实现值、截图和结论。先修共享变量，再处理组件差异。新需求与原型冲突时记录明确变更，保留旧基准。
4. 本次覆盖渲染区的浅色示例。原生 Windows 标题栏、系统缩放、真实 WebView2、其他业务页与弹窗需另测。建议下一批补工具调用审批、运行失败、长对话和文件预览。

### 原型更新后重新采集

从 `DEMO/desktop mvp` 目录运行。依赖 Node.js、本项目的 Playwright 和本机 Chrome。使用隔离浏览器和内置示例，阻止 HTTP(S) 请求。采集脚本读取现有构建，先核实 [构建脚本](../../desktop/build.cjs) 已产出你要对照的版本。

```powershell
node design/desktop-v2/check.cjs
node design/desktop-v2/capture.cjs review-01
node design/desktop-v2/check.cjs review-01
```

首条命令用浏览器核对桌面增量的 24 个组件变量。后两条在新目录生成并检查快照，目录名已存在时采集会停止。核对 `styles.json` 的四项构建文件哈希、截图和差异后再决定是否更新基准。脚本只检查原型与变量，目标 DSH 项目需要按上文映射另行截图比对。
