# 02　Desktop V2 原型源码

[直接预览浏览器版](dist/www/index.html) · [Windows 客户端说明](desktop/README.txt) · [图标库](design%20token/index.html)

这是 2026-12-16 从本地 `DEMO/desktop v2` 提取的独立快照。已在副本中重建，并与原有视觉基线的四个文件哈希核对。这里保留 UI 与桌面宿主源码、内置示例、Web 构建、图标和构建脚本。未附带安装器、WebView2 SDK、开发依赖、用户工作区或账户配置。

| 要改的区域 | 入口 | 易遗漏的依赖 |
| --- | --- | --- |
| 构建 | [desktop/build.cjs](desktop/build.cjs)、[wrap.js](wrap.js) | 引入 [src/index.html](src/index.html) 后替换项目逻辑，注入桌面脚本、静态示例与图标。请改源码，重建会覆盖 dist |
| 本地能力 | [App.cs](desktop/App.cs)、[Frame.cs](desktop/Frame.cs)、[Skills.cs](desktop/Skills.cs) | WebView2 与原生窗口、目录选择、读写和技能管理需 Windows 单独验证 |
| 首页、项目与导航 | [home.css](desktop/home.css)、[projects.js](desktop/projects.js)、[local.js](desktop/local.js) | 项目选择与材料引用分开，工具栏按容器宽度收缩 |
| 消息、分屏与分享 | [workspace.js](desktop/workspace.js)、[workspace.css](desktop/workspace.css)、[thread-workspace.js](src/thread-workspace.js) | 同一结果再次点击收起，收起后保留草稿，分享只含选定正文 |
| 插件与技能 | [skills.js](desktop/skills.js)、[skills.css](desktop/skills.css)、[tool-details.js](src/tool-details.js) | 浏览器示例与本机扫描分开。图表见 [scanpy-example.js](desktop/scanpy-example.js) |
| 工作台、任务 | [workbench-reference.js](src/workbench-reference.js)、[scheduled-tasks.js](src/scheduled-tasks.js)、[details.css](desktop/details.css) | 表格分页独立，执行端状态另验 |
| 检索与文件 | [global-search.js](src/global-search.js)、[external-search.js](src/external-search.js)、[file-preview.js](src/file-preview.js)、[files.css](desktop/files.css) | 全局搜索、公共检索、产物筛选是三个独立入口 |

在本目录运行 `node desktop/build.cjs` 重建 Web 产物。预览和例行检查只需要这些产物。需要重编 Windows 宿主时，先审阅 [build.ps1](desktop/build.ps1)，它会在缺失 SDK 时尝试联网获取。打包、安装与升级不在本次自检范围。

**迁移建议**　让 DSH 接管运行事件、会话状态和工具调用，在界面层按原型组合项目、对话、预览和导航。先核实所用 DSH 版本提供的组件与扩展点，避免直接把原型模拟数据接到生产任务流。
