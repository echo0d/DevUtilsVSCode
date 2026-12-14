const { check } = require("./shared");
async function jsonToCode(input, options = {}) {
  JSON.parse(input);
  const {
    quicktype,
    InputData,
    jsonInputForTargetLanguage,
  } = require("quicktype-core");
  const lang = options.language || "typescript",
    name = options.typeName || "Root";
  check(
    /^[A-Za-z_][A-Za-z0-9_]*$/.test(name),
    "类型名需要由英文字母、数字和下划线组成",
  );
  const jsonInput = jsonInputForTargetLanguage(lang);
  await jsonInput.addSource({ name, samples: [input] });
  const inputData = new InputData();
  inputData.addInput(jsonInput);
  const output = await quicktype({
    inputData,
    lang,
    alphabetizeProperties: true,
  });
  return output.lines.join("\n");
}
function curlToCode(input, language) {
  const args = require("shell-quote").parse(input.replace(/\\\r?\n/g, " "));
  check(args.shift() === "curl", "请输入以 curl 开头的命令");
  const options = { headers: Object.create(null) };
  let url;
  const argument = () => {
    const value = args.shift();
    check(typeof value === "string", "参数缺少值");
    return value;
  };
  while (args.length) {
    const arg = argument();
    if (["-X", "--request"].includes(arg)) options.method = argument();
    else if (["-H", "--header"].includes(arg)) {
      const header = argument(),
        colon = header.indexOf(":");
      check(colon > 0, "请求头格式错误");
      options.headers[header.slice(0, colon)] = header.slice(colon + 1).trim();
    } else if (["-d", "--data", "--data-raw", "--data-binary"].includes(arg)) {
      options.body = argument();
      options.method ??= "POST";
    } else if (arg === "--url") {
      check(!url, "仅支持单个 URL");
      url = argument();
    } else if (
      ["-L", "--location", "-s", "--silent", "--compressed"].includes(arg)
    )
      continue;
    else {
      check(
        !url && /^https?:\/\//.test(arg),
        "支持 HTTP URL、-X、-H、-d、-L、-s",
      );
      url = arg;
    }
  }
  check(url && /^https?:\/\//.test(url), "缺少 HTTP URL");
  if (language === "fetch")
    return (
      "const response = await fetch(" +
      JSON.stringify(url) +
      ", " +
      JSON.stringify(options, null, 2) +
      ");"
    );
  if (language === "axios")
    return (
      "const response = await axios(" +
      JSON.stringify(
        { ...options, url, data: options.body, body: undefined },
        null,
        2,
      ) +
      ");"
    );
  const quote = (value) => JSON.stringify(value);
  const headers =
    "{" +
    Object.entries(options.headers)
      .map(([key, value]) => quote(key) + ": " + quote(value))
      .join(", ") +
    "}";
  return (
    "import requests\n\nresponse = requests.request(\n    " +
    quote(options.method || "GET") +
    ",\n    " +
    quote(url) +
    ",\n    headers=" +
    headers +
    (options.body !== undefined ? ",\n    data=" + quote(options.body) : "") +
    "\n)"
  );
}
module.exports = { jsonToCode, curlToCode };
