const { check } = require("./shared");
function arithmetic(input) {
  const parts = input.match(/(?:\d+(?:\.\d+)?|[()+*/-])/g);
  check(
    parts && parts.join("") === input.replace(/\s/g, ""),
    "时间算式格式错误",
  );
  let position = 0;
  function atom() {
    const token = parts[position++];
    if (token === "+" || token === "-")
      return (token === "-" ? -1 : 1) * atom();
    if (token === "(") {
      const value = sum();
      check(parts[position++] === ")");
      return value;
    }
    check(token && /^\d/.test(token));
    return Number(token);
  }
  function product() {
    let value = atom();
    while (["*", "/"].includes(parts[position])) {
      const op = parts[position++],
        right = atom();
      value = op === "*" ? value * right : value / right;
    }
    return value;
  }
  function sum() {
    let value = product();
    while (["+", "-"].includes(parts[position])) {
      const op = parts[position++],
        right = product();
      value = op === "+" ? value + right : value - right;
    }
    return value;
  }
  const result = sum();
  check(position === parts.length && Number.isFinite(result), "时间算式无效");
  return result;
}
function parseTimestampInput(input, options = {}) {
  const value = input.trim().replace(/(?<=\d),(?=\d)/g, "");
  if (!value) return new Date(Date.now());
  let date;
  if (options.unit === "date") date = new Date(value);
  else if (
    /^[\d\s()+*/.-]+$/.test(value) &&
    !/^\d{4}-\d{2}-\d{2}/.test(value)
  ) {
    const n = arithmetic(value);
    const milliseconds =
      options.unit === "milliseconds" ||
      (options.unit !== "seconds" && Math.abs(n) >= 1e11);
    date = new Date(n * (milliseconds ? 1 : 1000));
  } else date = new Date(value);
  check(
    Number.isFinite(date.getTime()),
    "请输入有效的秒、毫秒时间戳或 ISO 日期",
  );
  return date;
}
function inspectDate(input, options = {}) {
  const date = parseTimestampInput(input, options),
    timezone =
      options.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone;
  const formatter = new Intl.DateTimeFormat("zh-CN", {
    timeZone: timezone,
    dateStyle: "full",
    timeStyle: "long",
  });
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en", {
      timeZone: timezone,
      year: "numeric",
      month: "numeric",
      day: "numeric",
    })
      .formatToParts(date)
      .map((x) => [x.type, x.value]),
  );
  const year = Number(parts.year),
    localDay = new Date(
      Date.UTC(year, Number(parts.month) - 1, Number(parts.day)),
    );
  const dayOfYear =
    Math.floor((localDay - Date.UTC(year, 0, 1)) / 86400000) + 1;
  const thursday = new Date(localDay);
  thursday.setUTCDate(thursday.getUTCDate() + 4 - (thursday.getUTCDay() || 7));
  const weekOfYear = Math.ceil(
    ((thursday - Date.UTC(thursday.getUTCFullYear(), 0, 1)) / 86400000 + 1) / 7,
  );
  const delta = Math.round((date - Date.now()) / 1000);
  const [unit, divisor] =
    Math.abs(delta) >= 31536000
      ? ["year", 31536000]
      : Math.abs(delta) >= 2592000
        ? ["month", 2592000]
        : Math.abs(delta) >= 86400
          ? ["day", 86400]
          : Math.abs(delta) >= 3600
            ? ["hour", 3600]
            : Math.abs(delta) >= 60
              ? ["minute", 60]
              : ["second", 1];
  const relative = new Intl.RelativeTimeFormat("zh-CN", {
    numeric: "auto",
  }).format(Math.round(delta / divisor), unit);
  return {
    UTC: date.toISOString(),
    local: date.toString(),
    seconds: Math.floor(+date / 1000),
    milliseconds: +date,
    timezone,
    zoned: formatter.format(date),
    relative,
    dayOfYear,
    weekOfYear,
    isLeapYear: year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0),
  };
}
module.exports = { parseTimestampInput, inspectDate };
