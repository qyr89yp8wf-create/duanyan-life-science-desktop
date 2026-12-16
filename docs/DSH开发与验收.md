# Desktop MVP 开发与 DSH 还原验收

[开始这里](../开始这里.md) · [MVP 需求 M01–M24](端砚生命科学工作台-产品需求文档-Desktop-MVP.md) · [设计还原规范](../design/desktop-v2/README.md) · [插件与 Agent 契约](端砚生命科学Desktop-插件接入与Agent交互规范.md)

## 先确定交付范围

首期从登录进入项目，用文件和工具完成对话，再到结果分栏、我的文件与任务追溯。专家工具包含六个插件、技能和已有连接器管理。账户只读。具体交互和异常判断以 MVP 需求编号为准。

**先跑通一条完整路径**　从默认项目输入文字，查看聚焦状态与发送按钮。打开 Scanpy 示例，切换结果和操作详情，收起后继续输入。先验证这条路径上的状态与布局，再拓展其余页面。

## 一、原型工程如何运行

| 层 | 入口 | 职责 |
| --- | --- | --- |
| Windows 宿主 | [App.cs](../desktop/App.cs)、[Frame.cs](../desktop/Frame.cs)、[Skills.cs](../desktop/Skills.cs) | C#、.NET Framework、WinForms 和 WebView2。宿主加载本地 www，处理窗口、本地文件和技能目录等原生能力。 |
| 页面与状态 | [src/index.html](../src/index.html)、[src](../src/)、[wrap.js](../wrap.js) | HTML、CSS 和原生 JavaScript。按 include 顺序组合页面，视图、事件和后加载的覆盖逻辑共同决定最终表现。 |
| 桌面端适配 | [构建入口](../desktop/build.cjs)、[工作区](../desktop/workspace.js)、[本地项目](../desktop/local.js)、[登录](../desktop/services.js) | Node.js 组装桌面脚本、图标和样式。以构建后的最终计算样式为参照。 |
| 交付与测试 | [build.ps1](../desktop/build.ps1)、[原型构建入口](../desktop/build.cjs)、[体验版](../Windows-2.0.7/)、[测试](../qa/v2/) | 构建写入 dist。体验目录单独同步。Playwright 使用隔离浏览器，验证页面与交互。 |

原型是界面和交互参照。目标工程沿用 DeepSeek Harness（DSH）的会话、权限、流式消息、工具调度与取消机制。下表的目标侧列按职责描述，具体组件名和目录需在实际 DSH 工程中定位。

## 二、按功能还原

| 需求 | 原型入口与状态 | DSH 侧要定位的职责 | 验收证据 |
| --- | --- | --- | --- |
| M01–04 | [登录](../desktop/services.css)、[项目](../desktop/projects.js)、[搜索](../src/skin-a.js) | 身份状态、项目切换、会话与文件索引 | login、sso、home、search、account |
| M05–08 | [首页输入](../desktop/home.css)、[工具](../src/scene-tools.js) | 草稿、附件、模型选择、发送与停止 | home、focus、compact、发送中和停止后 |
| M09–11 | [对话](../src/codex-chat.css)、[分栏](../src/thread-workspace.js)、[反馈](../src/chat-history.js) | 消息流、单次操作记录、产物页签、反馈上下文 | chat、split、code、diff、feedback、[旧记录](../qa/v2/mvp-review/scanpy-restored.png) |
| M12–15 | [插件组件](../src/plugin-components.js)、[技能](../desktop/skills.js)、[连接器](../desktop/connectors.js) | Profile 能力清单、启停、组件详情与参数表单 | skills、plugin、skill-detail、connectors、connector-detail |
| M16–19 | [任务记录](../src/mvp-run-store.js)、[任务视图](../src/mvp-run-views.js)、[计划](../src/research-operations.js) | 运行状态、分项重试、调度和未读标记 | schedule、异常批次和重开记录 |
| M20–24 | [文件索引](../src/database-picker.js)、[我的文件](../src/dataset-workspace.js)、[设置](../src/navigation.js) | 文件引用、来源关联、账户资料、偏好和目录选择 | files、upload、[模型选项](../qa/v2/mvp-review/models.png) |

1. **固定参照。** 记录原型和目标构建、窗口大小、缩放、账号状态与示例。打开[场景实测](../design/desktop-v2/mvp-207/styles.json)，从场景键找到节点、矩形和最终样式。截图有时间差时，最近修订过的对话优先比对[专项截图](../qa/v2/mvp-review/)。
2. **建立映射。** 逐项记录需求编号、原型节点、目标文件与组件、数据来源、变量、状态。例如 `split.nodes.frame` 是分屏会话输入框，收起分屏后对照 `chat.nodes.frame`，首页对照 `home.nodes.frame`。同一个输入组件需要区分这三种布局。
3. **接入设计变量。** 先加载[共用变量](../design/tokens.css)，再加载[桌面增量](../design/desktop-v2/desktop.tokens.css)，给端砚根容器标记 `data-dy-ui="desktop-v2"`。检查挂在根容器外的浮层是否也能继承。按[映射表](../design/Design%20Token%20使用映射.md)从基础值、语义到组件逐层定位差异。原型本身的最终渲染需以实测核对。
4. **接真实状态。** 保持同一会话、消息、运行、操作与文件标识的关联。流式增量只更新当前回复，重开时复用已有记录。对话展示简短步骤，可查看的操作打开对应详情。图表按产物独立建页签，切换时不重新发起任务。全局反馈不携带会话日志。
5. **接插件。** 按[接入规范](端砚生命科学Desktop-插件接入与Agent交互规范.md)由接入方交 Bundle，端砚维护 Profile。把已启用且有权限的能力同步到工具菜单和 @。模拟自动上传与真实服务分开验收，真实外发按授权范围执行，取消授权时不传文件。将进度、结果与错误关联到原运行。
6. **逐状态比对。** 在目标测试工程复制[采集脚本](../design/desktop-v2/capture.cjs)，改为启动目标应用，调整测试夹具、路由拦截与选择器。保留场景键和节点角色，用可访问名称或稳定测试标记定位。目标结果写到独立目录，保留参考原图。

## 三、本地构建与走查

在 desktop mvp 根目录打开 PowerShell。页面自检依赖 Node.js、项目锁定的 Playwright 和本机 Chrome。缺少依赖时先按 [package-lock.json](../package-lock.json) 执行 `npm ci`。原生构建另需 Windows .NET Framework 编译器及 WebView2 SDK。缺少 SDK 时，[构建脚本](../desktop/build.ps1)会尝试联网获取并解压到 sdk/。

```powershell
# 修改网页源码后重新生成 dist/www
node desktop/build.cjs
# 修改了宿主或准备同步 Windows 客户端时，使用完整构建，已包含上一行
.\desktop\build.ps1
```

关闭待更新的 MVP 客户端，核对 dist 构建后，将 Duanyan.exe、完整 www 和依赖同步到本项目 Windows-2.0.7。核对目标路径后再操作，保留另一版本和用户数据。首次从 GitHub 获取源码时请先运行页面构建以生成 dist/www。已有构建可直接运行下列检查。

```powershell
node qa/v2/mvp.cjs
node qa/v2/mvp-dialogs.cjs Windows-2.0.7
node design/desktop-v2/check.cjs
$review = "review-" + (Get-Date -Format "yyyyMMdd-HHmmss")
node design/desktop-v2/capture.cjs $review
node design/desktop-v2/check.cjs $review
```

- [MVP 测试](../qa/v2/mvp.cjs)读取 dist/www，覆盖插件、连接器、文件列与操作、设置和对话。第二条[对话测试](../qa/v2/mvp-dialogs.cjs)读取体验目录的页面，验证旧步骤、分屏、矩阵下载。两者会刷新 [mvp-review](../qa/v2/mvp-review/) 同名截图，留档前先另存。
- 默认 [check.cjs](../design/desktop-v2/check.cjs) 核对已存基准的 24 项变量。另两条命令生成并检查新快照。核实 styles.json 中的构建哈希、浏览器版本和页面溢出。变量通过只说明所检查属性一致，仍需对比实际画面。
- 主视口 1440 × 900，浅色、缩放 100%、减少动画。另查 840 × 800 首页和 960 × 900 文件表。建议关键边缘与尺寸偏差不超过 1 CSS px。逐项核对字重、行高、间距、颜色、圆角、焦点、禁用、截断和滚动。时间戳、字体抗锯齿单独记录。

## 四、人工验收矩阵

| 需求 | 操作与通过条件 | 补充联调 |
| --- | --- | --- |
| M01–04 | 登录返回、确认，建项目后移动会话，Ctrl+K 模糊查找。移除项目后核对对话仍在、磁盘文件未动 | 真实登录回调、登出与重启，原生目录授权 |
| M05–08 | 手动加附件后切换示例，手动附件保留。发送期间重复点击，停止后可编辑 | 验证仅发起一次、断流恢复、授权取消及上传失败 |
| M09–11 | 打开 Scanpy 旧记录，五步标题横排。打开药物扰动矩阵并下载，切换图表不丢草稿。分别提交两类反馈，核对日志字段与第七张图提示 | 实际操作内容、下载文件一致性和反馈送达 |
| M12–15 | 依次打开六项详情。停用、重开并恢复，核对可选项。取消编辑已有连接器后值不变 | 验证 Profile 加载、工具权限、真实返回与异常提示 |
| M16–19 | 部分成功批次只重试失败项。关闭应用跨过计划时间，重开不补跑 | 查任务记录去重、下次执行时间和已读同步 |
| M20–24 | 检查上传与产出分类、来源跳转、短横线、批量勾选及窄屏菜单。确认账户只读、模型仅显示名称 | 原生文件读写、目录切换、重启持久化 |

每条差异按下表留证。标注通过、待修复、待联调或未测。修复共享变量后复测所有受影响场景。

| 需求与场景 | 构建与环境 | 重现步骤 | 原图与原型值 | 实现图与实测值 | 差异及处理 | 复测结论 |
| --- | --- | --- | --- | --- | --- | --- |
| M09 · 旧记录 | 待填 | 打开旧 Scanpy 对话 | [参考图](../qa/v2/mvp-review/scanpy-restored.png)，标题横排 | 待附 | 待填 | 未测 |

## 五、本地 DSH 迁移参考资料

下列资料已随 MVP 收录在 docs/端砚产品设计资产 中。历史资料用于查方法和组件结构，需求编号、页面范围与截图以本项目为准。

[交付总览](端砚产品设计资产/README.md) · [源码说明](端砚产品设计资产/02-Desktop-V2/README.md) · [变量映射](端砚产品设计资产/03-Design-Token/使用映射.md) · [组件规范](端砚产品设计资产/04-组件规范/README.md) · [交互规范](端砚产品设计资产/05-交互规范/README.md) · [视觉还原流程](端砚产品设计资产/06-视觉基准/还原规范.md) · [自动化验收方法](端砚产品设计资产/07-自动化验收/README.md) · [历史验收矩阵](端砚产品设计资产/07-自动化验收/验收矩阵.md)
