const json = (value) => JSON.stringify(value, null, 2);
const lines = (value) => value.split(/\r?\n/);
function check(ok, message = "输入格式错误") {
  if (!ok) throw new Error(message);
}
function count(value, defaultValue = 1) {
  const number = value.trim() ? Number(value) : defaultValue;
  check(
    Number.isInteger(number) && number >= 1 && number <= 1000,
    "数量范围为 1–1000",
  );
  return number;
}
module.exports = { json, lines, check, count };
