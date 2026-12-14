const crypto = require("node:crypto");
const { check, json } = require("./shared");
function decode(input) {
  const parts = input.trim().split(".");
  check(parts.length === 3, "JWT 必须包含三个部分");
  const header = JSON.parse(Buffer.from(parts[0], "base64url")),
    payload = JSON.parse(Buffer.from(parts[1], "base64url"));
  const dates = Object.fromEntries(
    ["iat", "nbf", "exp"]
      .filter((key) => typeof payload[key] === "number")
      .map((key) => [key, new Date(payload[key] * 1000).toISOString()]),
  );
  return { parts, header, payload, dates };
}
function inspect(input) {
  const { header, payload, dates } = decode(input);
  return json({ header, payload, dates, signature: "尚未验证" });
}
function verify(input, secret) {
  check(secret, "请先输入 HMAC 密钥或 PEM 公钥");
  const { parts, header, payload, dates } = decode(input),
    data = Buffer.from(parts[0] + "." + parts[1]),
    signature = Buffer.from(parts[2], "base64url");
  let verified;
  if (/^HS(256|384|512)$/.test(header.alg)) {
    const expected = crypto
      .createHmac("sha" + header.alg.slice(2), secret)
      .update(data)
      .digest();
    verified =
      signature.length === expected.length &&
      crypto.timingSafeEqual(signature, expected);
  } else if (/^RS(256|384|512)$/.test(header.alg))
    verified = crypto.verify(
      "RSA-SHA" + header.alg.slice(2),
      data,
      secret,
      signature,
    );
  else throw new Error("当前支持 HS256/384/512 和 RS256/384/512 签名验证");
  return json({
    header,
    payload,
    dates,
    signature: verified ? "验证通过" : "验证失败",
    expired:
      typeof payload.exp === "number" ? payload.exp * 1000 <= Date.now() : null,
  });
}
module.exports = { inspect, verify };
