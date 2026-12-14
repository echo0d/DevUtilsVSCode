const { check } = require("./shared");
function parseInteger(input, base = "auto") {
  const value = input.trim();
  if (base === "auto") {
    if (/^-0[xob]/i.test(value)) return -BigInt(value.slice(1));
    return BigInt(value);
  }
  let digits = value.toLowerCase(),
    sign = 1n;
  if (digits.startsWith("-")) {
    sign = -1n;
    digits = digits.slice(1);
  } else if (digits.startsWith("+")) digits = digits.slice(1);
  const radix = Number(base);
  const prefix = { 2: "0b", 8: "0o", 16: "0x" }[radix];
  if (prefix && digits.startsWith(prefix)) digits = digits.slice(2);
  check(digits.length > 0, "请输入整数");
  let result = 0n;
  for (const digit of digits) {
    const n = parseInt(digit, 36);
    check(Number.isInteger(n) && n < radix, "数字不符合所选进制");
    result = result * BigInt(radix) + BigInt(n);
  }
  return sign * result;
}
module.exports = { parseInteger };
