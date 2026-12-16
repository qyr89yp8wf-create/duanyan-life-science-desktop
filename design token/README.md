# 端砚生命科学 Desktop 2.0.7 图标规范

直接打开 [index.html](index.html)，可按中文、英文标识和原组件路径搜索，切换尺寸与对齐线。点击图标下载 SVG。[等大对照](等大对照.png) · [修改前后](修改前后.png) · [全部图标](图标总览.png)

## 桌面端补充

Windows 使用[蓝色渐变底应用图标](brand/logo.ico)。侧栏搜索使用 32 × 32 px 按钮，反馈按钮为 32 × 36 px。步骤详情使用 12 px 右上箭头，在 20 px 热区内向上微调 1.5 px，与标题文字视觉居中。参见[桌面端实测](../design/desktop-v2/mvp-207/styles.json)。

## 范围

界面图标库包含 120 个语义图标，覆盖导航与布局、文件与项目、对话与操作、生命科学与工具、任务与执行、账户与设置。包括常用界面、隐藏菜单、状态图标及保留模块所需图标。按语义去重，同一图标的状态、颜色与尺寸不重复计数。

- [icons](icons) 为单枚 SVG，默认 24 × 24，适合导入设计工具。[icons.svg](icons.svg) 汇总为 symbol，按英文标识引用。推荐内联 SVG 以便继承前景色。
- [native](native) 单列 5 个 Windows 标题栏图形供比对。实际客户端由 desktop/Frame.cs 以 GDI 绘制，100% 缩放时线宽 1 像素，按 DPI 缩放。保留原生按钮热区。
- [brand](brand) 保留黑白 Logo、应用 ICO 和时钟插图。科研图表、曲线数据、图片和用户文件预览不套用界面图标的线宽。正文中的箭头、标点、系统原生复选框和滚动条也不作为独立图标计数。
- 原工程的 design/tokens.css 与 design/Design Token 使用映射.md 是已有设计变量参考。此处在现有色彩和排版体系上补充图标规则。

## 尺寸与线宽

| CSS 变量 | 显示尺寸 | 用途 | 等效线宽 |
| --- | ---: | --- | ---: |
| --dy-icon-caret | 12 px | 下拉指示 | 0.90 px |
| --dy-icon-inline | 14 px | 标签、快捷问题、行内关闭 | 1.05 px |
| --dy-icon-control | 16 px | 左侧导航、项目、菜单、输入工具栏、执行过程、分栏 | 1.20 px |
| --dy-icon-heading | 18 px | 对话标题操作、发送、工作台小标题 | 1.35 px |
| --dy-icon-feature | 20 px | 工具卡、场景标题、项目图标选择器、工作台指标 | 1.50 px |
| --dy-icon-drop | 24 px | 拖放区域 | 1.80 px |
| --dy-icon-detail | 28 px | 详情页主图标 | 2.10 px |

- 画布固定为 0 0 24 24，中心为 (12, 12)。常规轮廓以 16 至 18 单位为主，圆形、尖角和斜线可按视觉重量补偿。线帽与连接均为 round，线宽 1.8 个画布单位，等效线宽为显示尺寸乘以 1.8 / 24。禁止非等比缩放。播放三角略靠右以补偿左侧重量，方向箭头保留较小轮廓。
- 使用 currentColor，继承控件文字状态。常规用 --ink-2 或 --ink-3，选中使用 --dry-ink，反白用 --on-dry，项目沿用用户选色。更多和停止为实心例外。独立 img 无法继承宿主前景色，旧任务页的外链 SVG 以既有 --ink-2 对应值导出。
- 相同位置使用同一档尺寸。区分图标、背景底座和按钮热区。工作台指标图标为 20 px，含内边距的底座为 40 px。仅图标的常用按钮优先保留至少 32 px 的操作空间，鼠标悬停与按下时不改变图形线宽。焦点轮廓由按钮承载，装饰图标设置 aria-hidden，单独使用时必须给控件提供可访问名称。
- 文件夹、搜索、分栏、复制、下载等同义操作复用相同轮廓。数据库以圆柱表示，数据库检索额外带放大镜。蛋白质使用折叠曲线，基因使用双螺旋，细胞保留细胞核，脑机理采用左右对称轮廓。

## 修改与验收

旧版 16 px 导航、搜索和项目图标分别使用 1.6、1.7 和 2 单位描边。设置中的文件夹和部分复制、分栏按钮采用平头线。项目图标选择器原为 19 px，工具卡为 21 px。现按表中用途统一。新建会话与历史会话的模型、工具入口对齐，项目新建、展开、更多与页签关闭改用矢量图形。

[测量表](measurements.csv) 给出 24 单位画布中不含线宽的边界与中心偏差。对比页旧稿来自 2.0.1 的页面快照，按所选尺寸等比展示。120 枚均做过边界和七档展示检查，另从实际渲染中抽查 74 个去重样本的形状、线宽和线帽。样本仅覆盖走查路径。见 [新建对话](screens/new.png)、[工作台](screens/researchdesk.png)、[项目编辑](screens/project.png)、[专家工具](screens/shelf.png)、[分栏](screens/thread.png)、[文件菜单](screens/files.png)、[分享](screens/share.png)。

## 开发维护

1. 编辑 [icon.tokens.json](icon.tokens.json) 和 [library.json](library.json)。英文 id 是稳定引用，body 为标准轮廓，src 存放原型旧形状及初始来源，供桌面构建时匹配。修改以路径字符串传入的旧图标时保留单 path 形式。修改图标前后请检查所有入口。
2. 在项目根目录依次执行下列命令。图标导出文件与图库为自动生成，避免直接编辑。截图和自动化验证依赖 Chrome、Playwright 和完整工程。

```powershell
node "design token/export.cjs"
node "design token/verify.cjs"
node desktop/build.cjs
node qa/v2/icons.cjs after
```

3. desktop/build.cjs 在构建时加载 icons.cjs，统一旧路径表和文本图形，并将 [icon.tokens.css](icon.tokens.css) 及 desktop-icons.css 合入客户端样式。新增入口可通过 require('../design token/icons.cjs').svg('folder',16) 在构建时输出。既有脚本若重写旧图形字符串，需同步更新 src 映射并重新截图确认。
