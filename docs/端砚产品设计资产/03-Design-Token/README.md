# 03　Design Token 与图标

[共用变量](tokens.css) → [桌面增量](desktop.tokens.css) → [场景应用示例](../06-视觉基准/还原规范.md)　｜　[Web V3 历史映射](使用映射.md)　｜　[界面文字](界面文字规范.md)

从组件角色开始查找。颜色、留白和字重先选已有组件变量，缺少时再查语义与基础值。目标项目按上面的顺序加载两份 CSS，在端砚根容器声明 `data-dy-ui="desktop-v2"`。挂在容器外的菜单或弹窗要检查变量继承。原型快照保持现有样式加载方式。

| 场景 | 变量或规则 | 基准 |
| --- | --- | --- |
| 工作区 / 正文 | `--dy-sys-surface-paper` / `--dy-sys-text-primary` | #f5f7f9 / #18222e |
| 悬停 / 当前项 | `--dy-cmp-nav-hover-bg` / `--dy-cmp-nav-current-bg` | #f0f3f6 / #e9eff8。当前项文字 #284e86 |
| 首页 / 会话输入 | `--dy-cmp-home-composer-radius` / `--dy-cmp-thread-composer-radius` | 16px / 10px。内层留白见组件 C03、C04 |
| 侧栏与历史 | `--dy-cmp-desktop-nav-height` / `--dy-cmp-desktop-history-height` | 常规视口 40px / 36px |
| 发送 | `--dy-cmp-send-size` / `--dy-cmp-send-bg` | 32px 圆形，渐变用 background。禁用使用专属色值，透明度 1 |
| 内容区域 | `--dy-cmp-home-max-width` / `--dy-cmp-thread-max-width` | 920px / 836px，按可用空间收缩 |
| 正文 / 控件 / 注释 | `--dy-sys-font-body` / `--dy-sys-font-control` / `--dy-sys-font-caption` | 14/24、14/20、12/18。回答段落以实测 14/24.5 为准 |

### 图标和数据颜色

查看 [图标目录](../02-Desktop-V2/design%20token/index.html)、[尺寸定义](../02-Desktop-V2/design%20token/icon.tokens.json) 和 [项目图标](../02-Desktop-V2/design%20token/project-icons.json)。24 单位网格、线宽 1.8、圆角端点，颜色跟随 currentColor。插入符 12、行内 14、控制按钮 16、标题 18、功能图标 20、拖放 24、详情 28px。Windows 标题栏独立按 DPI 绘制。图库沿用其原版标识，实际快照以构建读取的 JSON 为准。

图表分类色、观测与预测色分别表达数据含义。更换品牌色时，检查图例和数据点是否仍一一对应。

### 变更规则

1. 明确要改的是哪种组件、哪种状态。首页圆角变化只影响首页组件变量。
2. 修改共用语义前，列出引用该值的全部组件。默认、悬停、聚焦、禁用和窄窗各自复测。
3. [自检](../07-自动化验收/README.md) 针对当前 18 项桌面组件变量。新增变量时扩充检查清单并单独记录设计变更，不用更新基准来掩盖回归。
