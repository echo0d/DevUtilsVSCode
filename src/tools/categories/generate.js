const { createGroup } = require("../registry");
const { json, lines, check, count } = require("../shared");
const crypto = require("node:crypto");
const { add, tools } = createGroup("生成器");

const ulid = require("ulid");
const repeat =
  (f) =>
  (s, e, p, o = {}) => {
    const value = Array.from({ length: count("", o.count || 1) }, () =>
      f(),
    ).join("\n");
    return o.uppercase ? value.toUpperCase() : value;
  };
add(
  "UUID · ULID",
  {
    UUIDv4: repeat(crypto.randomUUID),
    UUIDv1: repeat(require("uuid").v1),
    UUIDv7: repeat(require("uuid").v7),
    ULID: repeat(ulid.ulid),
    解析: (s) => {
      s = s.trim();
      if (s.length === 26)
        return json({
          format: "ULID",
          standard: s,
          raw: s,
          time: new Date(ulid.decodeTime(s)).toISOString(),
          randomness: s.slice(10),
        });
      const uuid = require("uuid");
      check(uuid.validate(s), "UUID 格式无效");
      const version = uuid.version(s),
        raw = s.replace(/-/g, "").toLowerCase();
      const details = {
        standard: s.toLowerCase(),
        raw,
        version,
        variant: "RFC 9562",
      };
      if (version === 1) {
        const timestamp = BigInt(
          "0x" + raw.slice(13, 16) + raw.slice(8, 12) + raw.slice(0, 8),
        );
        details.time = new Date(
          Number((timestamp - 122192928000000000n) / 10000n),
        ).toISOString();
        details.clockId = raw.slice(16, 20);
        details.node = raw.slice(20);
      }
      if (version === 7)
        details.time = new Date(parseInt(raw.slice(0, 12), 16)).toISOString();
      return json(details);
    },
  },
  "使用上方数量生成，解析时输入 ID",
);
add(
  "Lorem Ipsum",
  {
    生成: (s, e, p, o = {}) =>
      require("lorem-ipsum").loremIpsum({
        count: count("", o.count || 3),
        units: o.units || "sentences",
      }),
  },
  "使用上方数量与单位生成文本",
);
add(
  "二维码 QR",
  {
    生成: async (s, e, p, o = {}) => ({
      image: await require("qrcode").toDataURL(s, {
        width: o.width || 360,
        errorCorrectionLevel: o.errorCorrectionLevel || "M",
      }),
    }),
    识别: (s, b, pixels) => {
      check(pixels, "请先选择图片");
      const r = require("jsqr")(pixels.data, pixels.width, pixels.height);
      check(r, "未识别到二维码");
      return r.data;
    },
  },
  "",
  { image: "pixels" },
);
const algorithms = [
  "md5",
  "sha1",
  "sha224",
  "sha256",
  "sha384",
  "sha512",
  "keccak256",
];
function hash(s, algorithm, options) {
  if (algorithm === "keccak256") {
    const { keccak_256 } = require("@noble/hashes/sha3.js");
    const bytes = keccak_256(Buffer.from(s));
    const result = Buffer.from(bytes).toString(options.encoding || "hex");
    return options.uppercase && options.encoding !== "base64"
      ? result.toUpperCase()
      : result;
  }
  const value = crypto
    .createHash(algorithm)
    .update(s)
    .digest(options.encoding || "hex");
  return options.uppercase && options.encoding !== "base64"
    ? value.toUpperCase()
    : value;
}
add("哈希 Hash", {
  ...Object.fromEntries(
    algorithms.map((k) => [k, (s, e, p, o = {}) => hash(s, k, o)]),
  ),
  全部计算: (s, e, p, o = {}) =>
    json(Object.fromEntries(algorithms.map((k) => [k, hash(s, k, o)]))),
});
add(
  "随机字符串",
  {
    生成: (s, e, p, o = {}) => {
      const length = count("", o.length || 24);
      const alphabet = [
        ...new Set([
          ...(o.alphabet ??
            "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"),
        ]),
      ];
      check(
        alphabet.length >= 2 && alphabet.length <= 256,
        "字符集需要包含 2–256 个不同字符",
      );
      return Array.from(
        { length },
        () => alphabet[crypto.randomInt(alphabet.length)],
      ).join("");
    },
  },
  "在上方设置长度与字符集",
);

module.exports = tools;
