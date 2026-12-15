# DevUtils

喜欢 **All in VS Code**，并且 macOS 上想用的工具要付费，于是做了 DevUtils，把常用功能集中到 VS Code 中。

说不定哪天我也写个 Mac 版本，然后开始收费～

目前提供 47 项工具，数据在本地处理，支持离线使用。

- JSON、HTML、CSS、JavaScript、XML、SQL 格式化。
- YAML、CSV、PHP、进制与字符串转换。
- 时间戳、JWT、正则、Diff、Cron、颜色及内容预览。
- UUID、ULID、二维码、哈希、随机字符串与常用编解码。

## 环境要求

- 使用插件需要桌面版 VS Code 1.99.0 或以上，不支持网页版 VS Code。
- 安装 VSIX 后，无需额外安装 Node.js、PHP、Python、Java 或 DevUtils 原软件，工具可离线使用。
- 开发和打包需要 Node.js 22.12+ 及 npm，首次安装依赖需要联网。
- 当前已在 macOS 验证，Windows 和 Linux 尚未测试。

## 使用

从 VS Code 扩展面板选择「从 VSIX 安装」，安装 `devutils-vscode-0.1.0.vsix`。

点击左侧工具箱图标，在编辑区打开工具页面；也可运行命令「DevUtils：打开」或通过编辑器右键打开。选区内容会自动带入输入框。

选择工具后点击对应操作，结果支持复制、用作输入和打开为文档。

## 开发

```sh
npm ci
npm run build
npm run package
```

按 F5 启动调试，启动前会自动构建。安装包生成在项目根目录。

工具实现位于 `src/tools/`，扩展入口位于 `src/extension/`，界面位于 `webview/`。

每次处理限时 10 秒，上传图片上限为 5 MB、1600 万像素。HTML / Markdown 预览禁用脚本和外部资源。

功能参考 [DevUtils](https://devutils.com/)，本项目独立实现。

## 发布

本地生成通用版及 macOS、Windows、Linux 的 x64/ARM64 安装包，输出到 `release/`，同时生成 SHA-256 校验文件。

```sh
npm run package:release
```

通常安装文件名含 `universal` 的通用版即可。平台专用包携带 VS Code 的平台标记，当前功能相同；其他平台仍需实际运行验证。

推送与 `package.json` 版本一致的标签后，GitHub Actions 会自动构建并上传到对应 Release。例如当前版本为 `0.1.0`。

```sh
git tag v0.1.0
git push origin v0.1.0
```

也可在 Actions 中手动运行 `Release VSIX`，填写已有标签。流程使用仓库自带的 `GITHUB_TOKEN`，无需另外配置发布令牌。上传至 GitHub Release 不会发布到 VS Code Marketplace。
