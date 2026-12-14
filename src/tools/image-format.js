const { check } = require("./shared");
function detectImageFormat(buffer) {
  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  )
    return "image/png";
  if (
    buffer.length >= 3 &&
    buffer[0] === 255 &&
    buffer[1] === 216 &&
    buffer[2] === 255
  )
    return "image/jpeg";
  if (["GIF87a", "GIF89a"].includes(buffer.subarray(0, 6).toString()))
    return "image/gif";
  if (
    buffer.subarray(0, 4).toString() === "RIFF" &&
    buffer.subarray(8, 12).toString() === "WEBP"
  )
    return "image/webp";
  if (buffer.subarray(0, 2).toString() === "BM") return "image/bmp";
  const text = buffer
    .toString("utf8")
    .trim()
    .replace(/^<\?xml[\s\S]*?\?>\s*/, "");
  if (/^<svg\b[\s\S]*(?:<\/svg>|\/>\s*)$/i.test(text)) return "image/svg+xml";
  throw new Error(
    "无法识别图片，请输入有效的 PNG、JPEG、GIF、WebP、BMP 或 SVG",
  );
}
function imageDataUrl(buffer, declaredType) {
  const mime = detectImageFormat(buffer);
  check(
    !declaredType ||
      declaredType === mime ||
      (declaredType === "image/jpg" && mime === "image/jpeg"),
    "图片内容与声明的 MIME 类型不一致",
  );
  return "data:" + mime + ";base64," + buffer.toString("base64");
}
module.exports = { imageDataUrl };
