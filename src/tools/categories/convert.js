const { createGroup } = require("../registry");
const { json, lines, check, count } = require("../shared");
const _ = require("lodash");
const yaml = require("yaml"),
  csv = require("papaparse"),
  php = require("php-serialize");
const { add, tools } = createGroup("数据转换");

add("URL 解析", {
  解析: (s) => {
    const u = new URL(s);
    return json({
      ..._.pick(u, ["protocol", "hostname", "port", "pathname", "hash"]),
      filename: u.pathname.split("/").pop(),
      query: [...u.searchParams],
    });
  },
});
add("YAML → JSON", { 转换: (s) => json(yaml.parse(s, { maxAliasCount: 50 })) });
add("JSON → YAML", {
  转换: (s, e, p, o = {}) =>
    yaml.stringify(JSON.parse(s), { indent: Number(o.indent) || 2 }),
});
add(
  "整数进制",
  {
    转换: (s, e, p, o = {}) => {
      const n = require("../number-base").parseInteger(s, o.base || "auto");
      return [2, 8, 10, 16]
        .map((b) => b + " 进制  " + n.toString(b))
        .join("\n");
    },
  },
  "支持十进制及 0b、0o、0x 前缀",
);
function csvDelimiter(options) {
  const delimiter = options.delimiter ?? ",";
  check(
    delimiter.length > 0 && !/[\r\n"\uFEFF]/.test(delimiter),
    "分隔符不能为空，且不能包含换行、双引号或 BOM",
  );
  return delimiter;
}
add(
  "JSON → CSV",
  {
    转换: (s, e, p, o = {}) =>
      csv.unparse(JSON.parse(s), {
        delimiter: csvDelimiter(o),
        header: o.header ?? true,
      }),
  },
  "输入对象数组",
);
add("CSV → JSON", {
  转换: (s, e, p, o = {}) => {
    const r = csv.parse(s, {
      header: o.header ?? true,
      skipEmptyLines: true,
      delimiter: csvDelimiter(o),
    });
    check(!r.errors.length, r.errors[0]?.message);
    return json(r.data);
  },
});
add("HTML → JSX", {
  转换: (s) => require("parse5").parseFragment(s).childNodes.map(jsx).join(""),
});
add("字符串命名", {
  转换: (s, e, p, o = {}) =>
    o.caseStyle && o.caseStyle !== "all"
      ? _[o.caseStyle](s)
      : json(
          Object.fromEntries(
            [
              "camelCase",
              "snakeCase",
              "kebabCase",
              "startCase",
              "lowerCase",
              "upperCase",
            ].map((k) => [k, _[k](s)]),
          ),
        ),
});
function literal(node) {
  switch (node.kind) {
    case "string":
    case "boolean":
      return node.value;
    case "number":
      return Number(node.value);
    case "nullkeyword":
      return null;
    case "unary":
      check(node.type === "-");
      return -literal(node.what);
    case "array": {
      let index = 0;
      const pairs = node.items.map((item) => {
        check(item.kind === "entry" && !item.unpack);
        const key = item.key ? literal(item.key) : index;
        if (Number.isInteger(key)) index = Math.max(index, key + 1);
        return [key, literal(item.value)];
      });
      return pairs.every(([k], i) => k === i)
        ? pairs.map((p) => p[1])
        : Object.fromEntries(pairs);
    }
    default:
      throw Error("仅支持 PHP 数组和标量字面量");
  }
}
function toPHP(x) {
  if (typeof x === "string") return "'" + x.replace(/[\\']/g, "\\$&") + "'";
  if (!x || typeof x !== "object") return String(x);
  return (
    "[" +
    Object.entries(x)
      .map(([k, v]) => (Array.isArray(x) ? "" : toPHP(k) + " => ") + toPHP(v))
      .join(", ") +
    "]"
  );
}
add("PHP → JSON", {
  转换: (s) => {
    const ast = require("php-parser").parseEval(s.trim().replace(/;?$/, ";"));
    check(ast.children.length === 1);
    return json(literal(ast.children[0].expression));
  },
});
add("JSON → PHP", { 转换: (s) => toPHP(JSON.parse(s)) });
add("PHP 序列化", { 序列化: (s) => php.serialize(JSON.parse(s)) }, "输入 JSON");
add("PHP 反序列化", {
  解析: (s) => json(php.unserialize(s, {}, { strict: true })),
});
add("SVG → CSS", {
  转换: (s, e, p, o = {}) =>
    'background-image: url("data:image/svg+xml' +
    (o.encoding === "base64"
      ? ";base64," + Buffer.from(s).toString("base64")
      : "," + encodeURIComponent(s)) +
    '");',
});
add("cURL → Code", {
  生成代码: (s, e, p, o = {}) =>
    require("../code-generation").curlToCode(s, o.language || "fetch"),
});
add("JSON → Code", {
  生成代码: (s, e, p, o = {}) => require("../code-generation").jsonToCode(s, o),
});
add("Hex → ASCII", {
  解码: (s) => {
    s = s.replace(/\s/g, "");
    check(/^([a-f\d]{2})*$/i.test(s));
    return Buffer.from(s, "hex").toString();
  },
});
add("ASCII → Hex", { 编码: (s) => Buffer.from(s).toString("hex") });
function jsx(n) {
  if (n.nodeName === "#text") return "{" + JSON.stringify(n.value) + "}";
  if (!n.tagName) return "";
  const attrs = n.attrs
    .map(({ name, value }) => {
      if (name === "style") {
        const props = {};
        require("postcss")
          .parse("a{" + value + "}")
          .walkDecls(
            (d) =>
              (props[d.prop.startsWith("--") ? d.prop : _.camelCase(d.prop)] =
                d.value),
          );
        value = props;
      }
      const key =
        new Map([
          ["class", "className"],
          ["for", "htmlFor"],
          ["tabindex", "tabIndex"],
        ]).get(name) || name;
      return " " + key + "={" + JSON.stringify(value) + "}";
    })
    .join("");
  const body = n.childNodes.map(jsx).join("");
  return (
    "<" +
    n.tagName +
    attrs +
    (body ? ">" + body + "</" + n.tagName + ">" : " />")
  );
}

module.exports = tools;
