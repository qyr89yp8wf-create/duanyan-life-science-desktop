# 端砚生命科学 Desktop MVP v1.0

**[开始这里](开始这里.md)** · [下载 Windows 与 Mac 客户端](https://github.com/qyr89yp8wf-create/duanyan-life-science-desktop/releases/tag/desktop-mvp-v1.0) · [版本说明](RELEASE.md)

评审请从「开始这里」进入，按 M01–M24 核对产品需求、设计规范、DSH 还原资料和验收记录。下载源码后请完整解压，保留目录结构。

## 跨平台开发

使用 Node.js 24，在仓库根目录依次运行 `npm ci`、`node node_modules/electron/install.js` 和 `npm start`。运行 `npm test` 验证本地项目、技能、文件引用及重启恢复。浏览器走查还需要 Chrome，详见 [DSH 开发与验收](docs/DSH开发与验收.md)。

Windows 运行 `npm run pack -- --win --x64`。macOS 运行 `npm run pack -- --mac --arm64` 或 `npm run pack -- --mac --x64`。输出位于 release 目录。原生 Windows 宿主另用 desktop/build.ps1 构建。
