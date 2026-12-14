# DevUtils VS Code

面向 VS Code 的离线工具箱，按 DevUtils 官网的工具类别实现 47 个工具入口。所有转换在本机执行，无遥测或云端接口。

## 安装与使用

在 VS Code 扩展面板选择「从 VSIX 安装」，选择本目录的 devutils-vscode-0.1.0.vsix。通过命令面板运行「DevUtils VS Code：打开」，也可从编辑器右键打开。编辑器选区会自动带入输入框。

搜索工具、输入内容后点击对应的操作按钮。结果支持复制和打开为新文档。图片工具可选择图片。内容会保留在当前面板状态中，请在关闭工作区前清空敏感输入。

## 功能范围

包含格式化、数据转换、检查与预览、生成器及编码解码五组工具。工具清单由 catalog.json 生成，输入提示显示在工具标题下。

每个工具拥有独立的选项区、示例和输入状态。操作按钮直接执行，结果区支持逐项复制、查看原始结果及用作输入。可选「实时处理」会在输入停止 350 毫秒后重新执行最近一次操作。

- 格式化支持缩进设置，JSON 支持递归键排序，SQL 支持方言和关键字大小写。
- Unix 时间戳支持秒、毫秒、日期及四则算式，展示时区、相对时间、周数和闰年信息。空输入生成当前时间。
- RegExp 支持自定义标志、匹配位置及捕获组。Diff 支持字符、单词和行模式，并高亮增删内容。
- Cron 展示字段值及指定时区的执行时间。颜色工具提供预览与 HEX、RGB、HSL、HSV、HWB、CMYK 结果。
- UUID 支持 v1、v4、v7，ULID 支持生成和解析。生成数量、大小写、Lorem Ipsum 单位、随机字符集均可配置。
- JWT 可解码或使用 HMAC 密钥、PEM 公钥验证 HS256/384/512、RS256/384/512 签名。密钥不写入面板保存状态。
- JSON 转代码支持 TypeScript、Go、Python、Java、C#、Swift、Rust、Kotlin，cURL 转代码支持 Fetch、Axios、Python Requests。转换过程不发送请求。
- CSV 支持分隔符与表头设置，Base64 支持 URL-safe 模式，图片编码支持原始文本、Data URL 和 CSS。

每次处理限时 10 秒。图片上限为 5 MB、1600 万像素。HTML / Markdown 预览禁用脚本及外部资源。当前支持桌面版 VS Code。

已核对的原软件控件、当前实现和剩余差异见源码目录中的 `docs/devutils-comparison.md`。例如 MD2/MD4、更多代码生成选项及原生编辑器能力尚未覆盖。PHP 转换仅解析数组和标量字面量，ERB 使用 HTML 解析器处理模板标记。

功能参考 https://devutils.com/ ，本项目使用独立界面实现。

## 开发

需要 Node.js 22 或更新版本。

```sh
npm ci
npm run build
npm run package
```

使用 VS Code 打开本目录，按 F5 启动扩展开发宿主。打包后的扩展无需另装 npm 依赖。

## 代码结构

```text
src/
  extension/
    index.js            扩展生命周期和命令注册
    toolbox-panel.js    面板创建与消息分发
    render-webview.js   页面资源路径和 CSP 注入
    worker-runner.js    Worker 执行、取消、超时与清理
  runtime/
    worker.js           线程入口和错误返回
  tools/
    index.js            组合工具类别，导出统一注册表
    registry.js         注册校验、元数据目录和执行入口
    profiles.js         各工具的输入配置、示例与结果类型
    options.js          工具参数默认值及校验
    shared.js           JSON、行处理、输入校验等公共函数
    categories/
      format.js         格式化
      convert.js        数据转换
      inspect.js        检查与预览
      generate.js       生成器
      encode.js         编码解码
webview/
  index.html            页面结构
  styles.css            VS Code 主题样式
  app.js                页面状态和交互
  options.js            参数控件渲染
  result-view.js        属性列表、Diff、匹配和预览展示
  app.bundle.js         自动生成的浏览器入口
scripts/build.js        生成目录与 Worker bundle
catalog.json            自动生成的工具元数据
dist/worker.js         自动生成的执行产物
```

界面通过消息调用面板控制器，控制器交给 WorkerRunner 启动线程，线程通过注册表执行工具。工具模块不依赖 VS Code 或 DOM。

新增工具时，在所属类别调用 `add(name, actions, hint, input)`。`actions` 为操作名到处理函数的映射，函数接收文本、补充文本、图片像素及校验后的 options。返回字符串或 `{html}`、`{image}`。注册表统一将字符串转换为 `{text}`。工具名必须唯一。

`input.extra` 控制补充文本框。`input.image` 可为 `pixels` 或 `dataUrl`，分别用于二维码识别和图片编码。界面根据元数据展示输入控件。新增类别时在 `src/tools/index.js` 显式引入，再运行构建。生成文件无需手工维护。

在 `src/tools/profiles.js` 声明工具的字段、示例和结果展示类型。字段参数由注册表填充默认值并校验，再交给处理函数。UI 只负责渲染与消息通信。


## 本地仓库

项目目录为 `/Users/echo0d/myDaily/DevUtilsVSCode`，使用独立 Git 仓库。

依赖、构建目录、自动生成的工具目录、Webview bundle 和 VSIX 安装包均不纳入版本控制。首次获取源码后执行 `npm ci`，按 F5 时会自动运行构建任务。
