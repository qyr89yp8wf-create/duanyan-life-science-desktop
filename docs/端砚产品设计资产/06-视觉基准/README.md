# 06　视觉基准

[详细还原参数](还原规范.md) · [浏览器样式 JSON](baseline/styles.json) · [本次检查报告](../07-自动化验收/validation/report.md) · [22 张 PRD 插图](PRD插图/)

**统一环境**　Windows 本地 Chrome、浅色、设备比例 1、减少动效、隔离存储、禁用 HTTP(S) 请求。常规 1440 × 900，窄窗 840 × 800。以下 14 张截图和 2 个悬停状态共 117 条节点记录。Chrome 版本和源文件哈希保存在 JSON 顶层。

| 场景键与图 | 如何复现 | 优先对照 |
| --- | --- | --- |
| [home](baseline/home.png) | 空白首页，鼠标移出控件 | 侧栏、背景和三组示例 |
| nav-hover | 悬停工作台 | 读取 `scenes["nav-hover"].nodes.nav`，灰底不改变尺寸 |
| [focus](baseline/focus.png) | 填入“整理这份数据的字段说明” | 蓝色聚焦环、发送可用 |
| send-hover | 已填内容，悬停发送 | 读取 `scenes["send-hover"].nodes.send`，渐变和外环 |
| [compact](baseline/compact.png) | 清空失焦，改为 840 × 800 | 导航抽屉入口，隐藏侧栏的矩形为零 |
| [split](baseline/split.png) | 恢复宽屏，打开 Scanpy 示例 | 双顶栏、图例、链接当前态 |
| [chat](baseline/chat.png) | 再点当前结果链接 | 收起分屏、消息与输入区居中 |
| [skills](baseline/skills.png) | 打开专家工具 | **这是插件页**，场景键为兼容旧记录保留 |
| [skill-list](baseline/skill-list.png) | 点击技能页签 | 技能目录、刷新、说明与列表 |
| [workbench](baseline/workbench.png) | 点击工作台 | 统计行、计划卡片、进行中表格 |
| [tasks](baseline/tasks.png) | 点击批量任务 | 搜索、状态筛选与表格 |
| [database](baseline/database.png) | 点击数据库 | 推荐词、检索框、星标 |
| [files](baseline/files.png) | 切换我的文件 | 来源、搜索、行操作 |
| [settings](baseline/settings.png) | 侧栏底部进入设置 | 二级导航、存储路径与更改按钮 |
| [global](baseline/global.png) | 新建对话后按 Ctrl+K | 搜索浮层、默认选中项 |
| [mention](baseline/mention.png) | Esc 关闭搜索，在输入框键入 @ | 分组、候选高亮、菜单位置 |

**读数示例**　`scenes.split.nodes.frame.rect` 依次为左、上、宽、高。样式对象记录的是浏览器计算值。图标细节、背景、截字、字体回退和动态内容由人对照两张图。PRD 插图用于解释业务状态，不参与自动数值比较。

### 更新步骤

先在新目录复测，逐项确认变化缘由。设计批准后再同步受影响场景、对应变量、组件说明和测试。不要把 PRD 示例插图直接当成浏览器截图，也不要用目标实现生成的新图覆盖原型参考。
