const examples = require("./examples.json");
const select = (key, label, values, initial = values[0]) => ({
  key,
  label,
  type: "select",
  choices: values.map((v) => ({ value: String(v), label: String(v) })),
  default: String(initial),
});
const number = (key, label, initial, min = 1, max = 1000) => ({
  key,
  label,
  type: "number",
  default: initial,
  min,
  max,
});
const checkbox = (key, label, initial = false) => ({
  key,
  label,
  type: "checkbox",
  default: initial,
});
const text = (key, label, initial = "") => ({
  key,
  label,
  type: "text",
  default: initial,
});
const profiles = Object.fromEntries(
  Object.entries(examples).map(([name, example]) => [
    name,
    {
      inputLabel: "输入",
      outputLabel: "输出",
      placeholder: example.value,
      example,
      fields: [],
      result: "text",
    },
  ]),
);
function set(name, settings) {
  Object.assign(profiles[name], settings);
}
const indent = select("indent", "缩进", ["2", "4", "tab"]);
for (const name of [
  "JSON",
  "HTML",
  "CSS",
  "JavaScript",
  "ERB",
  "LESS",
  "SCSS",
  "XML",
])
  set(name, {
    fields: [indent],
    inputLabel: name + " 源码",
    outputLabel: "处理结果",
  });
profiles.JSON.fields.push(checkbox("sortKeys", "按键名排序"));
set("SQL", {
  fields: [
    select("language", "SQL 方言", [
      "sql",
      "mysql",
      "postgresql",
      "sqlite",
      "transactsql",
    ]),
    select("keywordCase", "关键字大小写", ["preserve", "upper", "lower"]),
    indent,
  ],
  inputLabel: "SQL 语句",
});
set("行排序与去重", {
  fields: [
    checkbox("numeric", "按数字排序"),
    checkbox("ignoreCase", "忽略大小写"),
    checkbox("trim", "去除行首尾空格"),
    checkbox("removeEmpty", "删除空行"),
  ],
  inputLabel: "每行一项",
});
set("Unix 时间戳", {
  fields: [
    select("unit", "输入单位", ["auto", "seconds", "milliseconds", "date"]),
    text(
      "timezone",
      "显示时区（IANA）",
      Intl.DateTimeFormat().resolvedOptions().timeZone,
    ),
  ],
  result: "properties",
  inputLabel: "时间戳 / 日期 / 算式",
  placeholder: "留空使用当前时间，例如 1700000000 或 1700000000 + 3600",
});
set("URL 解析", {
  result: "properties",
  inputLabel: "完整 URL",
  outputLabel: "URL 组成及查询参数",
});
set("整数进制", {
  fields: [select("base", "输入进制", ["auto", "2", "8", "10", "16"])],
  result: "lines",
  inputLabel: "整数，支持负数与大整数",
});
for (const name of ["JSON → CSV", "CSV → JSON"])
  set(name, {
    fields: [
      text("delimiter", "分隔符", ","),
      checkbox("header", "包含表头", true),
    ],
    inputLabel: name.split(" → ")[0],
    outputLabel: name.split(" → ")[1],
  });
set("JSON → YAML", { fields: [number("indent", "缩进", 2, 1, 8)] });
set("JWT", {
  result: "properties",
  inputLabel: "JWT Token",
  outputLabel: "Header 与 Payload",
  notice: "此处只解码 JWT 内容，不验证签名。",
});
set("正则 RegExp", {
  fields: [text("flags", "匹配标志", "gu")],
  inputLabel: "待匹配文本",
  extraLabel: "正则表达式（不含两侧 /）",
  extraPlaceholder: "[a-z]+@[a-z]+\\.[a-z]+",
  result: "matches",
  outputLabel: "匹配结果",
});
set("文本 Diff", {
  inputLabel: "原文",
  extraLabel: "新文",
  extraPlaceholder: "输入修改后的文本",
  result: "diff",
  outputLabel: "差异",
  fields: [
    select("mode", "比较方式", ["characters", "words", "lines"], "lines"),
    checkbox("ignoreWhitespace", "忽略空白差异"),
  ],
});
set("字符串检查", {
  fields: [checkbox("caseSensitive", "词频区分大小写", true)],
  result: "properties",
  inputLabel: "待统计的字符串",
});
set("Cron", {
  fields: [
    text(
      "timezone",
      "执行时区（IANA）",
      Intl.DateTimeFormat().resolvedOptions().timeZone,
    ),
    number("count", "执行次数", 10, 1, 50),
  ],
  result: "properties",
  inputLabel: "Cron 表达式",
  placeholder: "*/5 * * * *",
});
set("颜色 Color", {
  result: "color",
  inputLabel: "HEX / RGB / HSL / 颜色名称",
  outputLabel: "颜色与格式",
});
set("UUID · ULID", {
  fields: [number("count", "生成数量", 1), checkbox("uppercase", "大写输出")],
  inputLabel: "仅解析时需要输入 ID",
  placeholder: "点击 UUIDv4 或 ULID 生成，解析时粘贴 ID",
});
set("Lorem Ipsum", {
  fields: [
    number("count", "生成数量", 3),
    select("units", "单位", ["sentences", "words", "paragraphs"]),
  ],
  inputLabel: "可留空，使用上方数量设置",
});
set("随机字符串", {
  fields: [
    number("length", "字符串长度", 24),
    text(
      "alphabet",
      "字符集",
      "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",
    ),
  ],
  inputLabel: "可留空，使用上方长度设置",
});
set("二维码 QR", {
  fields: [
    number("width", "图片宽度", 360, 128, 2048),
    select("errorCorrectionLevel", "纠错等级", ["L", "M", "Q", "H"], "M"),
  ],
  inputLabel: "编码内容 / 选择图片识别",
  outputLabel: "二维码与解码内容",
});
set("哈希 Hash", {
  fields: [
    select("encoding", "输出格式", ["hex", "base64"]),
    checkbox("uppercase", "十六进制大写"),
  ],
  inputLabel: "待计算摘要的文本",
  result: "properties",
});
set("Base64 文本", {
  fields: [checkbox("urlSafe", "使用 Base64URL")],
  inputLabel: "原文 / Base64 编码文本",
});
set("Base64 图片", {
  fields: [select("imageFormat", "编码输出", ["raw", "dataUrl", "css"])],
  inputLabel: "Base64 / Data URL，或选择图片",
  outputLabel: "编码文本与图片预览",
});
set("URL 编码", { fields: [select("mode", "编码范围", ["component", "url"])] });
set("HTML 实体", { fields: [checkbox("named", "优先使用命名实体", true)] });
set("X.509 证书", {
  inputLabel: "PEM 证书",
  result: "properties",
  outputLabel: "证书信息",
});
set("字符串命名", { result: "properties", outputLabel: "各类命名格式" });
set("cURL → Code", {
  fields: [select("language", "目标代码", ["fetch", "axios", "python"])],
  inputLabel: "cURL 命令",
  outputLabel: "生成代码",
});
set("JSON → Code", {
  fields: [
    select("language", "目标语言", [
      "typescript",
      "go",
      "python",
      "java",
      "csharp",
      "swift",
      "rust",
      "kotlin",
    ]),
    text("typeName", "顶层类型名", "Root"),
  ],
  inputLabel: "JSON 示例",
  outputLabel: "生成类型与解析代码",
});
profiles["文本 Diff"].fields[0].choices.forEach(
  (choice) =>
    (choice.label = { characters: "字符", words: "单词", lines: "行" }[
      choice.value
    ]),
);
profiles["Unix 时间戳"].fields[0].choices.forEach(
  (choice) =>
    (choice.label = {
      auto: "自动识别",
      seconds: "秒",
      milliseconds: "毫秒",
      date: "日期",
    }[choice.value]),
);
profiles["UUID · ULID"].result = "properties";
profiles.JWT.fields = [
  {
    key: "secret",
    label: "HMAC 密钥 / PEM 公钥",
    type: "textarea",
    sensitive: true,
    default: "",
  },
];
profiles.JWT.notice =
  "解码不会验证签名；输入密钥后点击「验证签名」。密钥不保存在面板状态中。";
profiles.XML.fields.push(checkbox("comments", "保留注释", true));
set("SVG → CSS", {
  fields: [select("encoding", "编码方式", ["url", "base64"])],
  inputLabel: "SVG 源码",
  outputLabel: "CSS background-image",
});
set("字符串命名", {
  fields: [
    select("caseStyle", "命名风格", [
      "all",
      "camelCase",
      "snakeCase",
      "kebabCase",
      "startCase",
      "lowerCase",
      "upperCase",
    ]),
  ],
  result: "properties",
});
for (const name of [
  "Unix 时间戳",
  "URL 解析",
  "整数进制",
  "Cron",
  "颜色 Color",
  "UUID · ULID",
  "Lorem Ipsum",
  "随机字符串",
])
  profiles[name].compact = true;
for (const name of ["Lorem Ipsum", "随机字符串"]) {
  profiles[name].hideInput = true;
  profiles[name].example = { value: "", extra: "" };
}
module.exports = profiles;
