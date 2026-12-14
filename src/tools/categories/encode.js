const { createGroup } = require("../registry");
const { json, lines, check, count } = require("../shared");
const crypto = require("node:crypto");
const _ = require("lodash");
const { add, tools } = createGroup("编码与解码");

function from64(s) {
  s = s.replace(/\s/g, "");
  const buf = Buffer.from(s, "base64");
  check(
    buf.toString("base64").replace(/=+$/, "") === s.replace(/={1,2}$/, ""),
    "无效 Base64",
  );
  return buf;
}
add("Base64 文本", {
  编码: (s, e, p, o = {}) =>
    Buffer.from(s).toString(o.urlSafe ? "base64url" : "base64"),
  解码: (s, e, p, o = {}) =>
    new TextDecoder("utf8", { fatal: true }).decode(
      from64(o.urlSafe ? s.replace(/-/g, "+").replace(/_/g, "/") : s),
    ),
});
add(
  "Base64 图片",
  {
    编码: (s, e, p, o = {}) => {
      check(/^data:image\//.test(s), "请选择图片");
      return o.imageFormat === "dataUrl"
        ? s
        : o.imageFormat === "css"
          ? 'background-image: url("' + s + '");'
          : s.split(",")[1];
    },
    解码: (s) => {
      const match = s
        .trim()
        .match(/^(?:data:(image\/[a-zA-Z0-9.+-]+);base64,)?([\s\S]*)$/);
      const buffer = from64(match[2]);
      return {
        image: require("../image-format").imageDataUrl(buffer, match[1]),
      };
    },
  },
  "选择图片编码，或粘贴 Base64 解码",
  { image: "dataUrl" },
);
add("URL 编码", {
  编码: (s, e, p, o = {}) =>
    o.mode === "url" ? encodeURI(s) : encodeURIComponent(s),
  解码: (s, e, p, o = {}) =>
    o.mode === "url" ? decodeURI(s) : decodeURIComponent(s),
});
add("HTML 实体", {
  编码: (s, e, p, o = {}) =>
    require("he").encode(s, { useNamedReferences: o.named ?? true }),
  解码: (s) => require("he").decode(s),
});
add("反斜杠转义", {
  转义: (s) => JSON.stringify(s).slice(1, -1),
  还原: (s) => JSON.parse('"' + s + '"'),
});
add(
  "X.509 证书",
  {
    解析: (s) => {
      const c = new crypto.X509Certificate(s);
      return json(
        _.pick(c, [
          "subject",
          "issuer",
          "validFrom",
          "validTo",
          "serialNumber",
          "fingerprint256",
          "subjectAltName",
        ]),
      );
    },
  },
  "输入 PEM 证书",
);

module.exports = tools;
