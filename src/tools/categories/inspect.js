const { createGroup } = require("../registry");
const { json, lines, check, count } = require("../shared");

const { add, tools } = createGroup("检查与预览");

const { parseTimestampInput, inspectDate } = require("../date-time");
add(
  "Unix 时间戳",
  {
    转换: (s, e, p, o = {}) => json(inspectDate(s, o)),
    生成时间戳: (s, e, p, o = {}) =>
      String(Math.floor(+parseTimestampInput(s, o) / 1000)),
    生成毫秒时间戳: (s, e, p, o = {}) => String(+parseTimestampInput(s, o)),
    当前时间: (s, e, p, o = {}) => json(inspectDate("", o)),
  },
  "支持秒、毫秒、ISO 日期及时间算式，留空使用当前时间",
);
add(
  "JWT",
  {
    解码: (s) => require("../jwt").inspect(s),
    验证签名: (s, e, p, o = {}) => require("../jwt").verify(s, o.secret),
  },
  "解码 Header、Payload，或使用 HMAC 密钥 / PEM 公钥验证签名",
);
add(
  "正则 RegExp",
  {
    匹配: (s, b, p, o = {}) => {
      const flags = o.flags ?? "gu";
      check(/^[dgimsuvy]*$/.test(flags), "正则标志无效");
      const pattern = new RegExp(b, flags);
      const matches = [];
      if (pattern.global) {
        for (const match of s.matchAll(pattern))
          matches.push({
            index: match.index,
            match: match[0],
            groups: match.slice(1),
            namedGroups: match.groups,
          });
      } else {
        const match = pattern.exec(s);
        if (match)
          matches.push({
            index: match.index,
            match: match[0],
            groups: match.slice(1),
            namedGroups: match.groups,
          });
      }
      return { text: json(matches), matches };
    },
  },
  "输入表达式与标志，展示匹配位置及捕获组",
  { extra: true },
);
add("HTML 预览", { 预览: (s) => ({ html: s }) });
add(
  "文本 Diff",
  {
    比较: (s, b, p, o = {}) => {
      const diff = require("diff");
      const before = o.ignoreWhitespace ? s.replace(/\s+/g, " ").trim() : s;
      const after = o.ignoreWhitespace ? b.replace(/\s+/g, " ").trim() : b;
      const operation = {
        characters: diff.diffChars,
        words: diff.diffWordsWithSpace,
        lines: diff.diffLines,
      }[o.mode || "lines"];
      return {
        text: diff.createTwoFilesPatch("原文", "新文", before, after),
        changes: operation(before, after),
      };
    },
  },
  "输入原文与新文，选择字符、单词或行差异",
  { extra: true },
);
add("字符串检查", {
  统计: (s, e, p, o = {}) => {
    const words = s.match(/[\p{L}\p{N}_]+/gu) || [];
    const distribution = Object.create(null);
    for (const word of words) {
      const key = o.caseSensitive === false ? word.toLowerCase() : word;
      distribution[key] = (distribution[key] || 0) + 1;
    }
    return json({
      UTF8字节: Buffer.byteLength(s),
      UTF16单元: s.length,
      码点: [...s].length,
      字素: [
        ...new Intl.Segmenter("zh", { granularity: "grapheme" }).segment(s),
      ].length,
      单词: words.length,
      行数: s ? lines(s).length : 0,
      词频: distribution,
      字符: [...s].slice(0, 200).map((character) => ({
        字符: character,
        Unicode:
          "U+" +
          character.codePointAt(0).toString(16).toUpperCase().padStart(4, "0"),
        ASCII: character.codePointAt(0) < 128 ? character.codePointAt(0) : null,
      })),
    });
  },
});
add("Markdown 预览", { 预览: (s) => ({ html: require("marked").parse(s) }) });
add("Cron", {
  解析: (s, e, p, o = {}) => {
    try {
      new Intl.DateTimeFormat("zh-CN", {
        timeZone:
          o.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
      });
    } catch {
      throw new Error("请输入有效的 IANA 时区，例如 Asia/Shanghai");
    }
    const schedule = require("cron-parser").CronExpressionParser.parse(s, {
      tz: o.timezone || undefined,
    });
    const fields = Object.fromEntries(
      ["second", "minute", "hour", "dayOfMonth", "month", "dayOfWeek"].map(
        (key) => [key, schedule.fields[key].values],
      ),
    );
    const timezone =
      o.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone;
    return json({
      timezone,
      fields,
      executions: schedule.take(o.count || 10).map((date) => ({
        UTC: date.toISOString(),
        local: new Intl.DateTimeFormat("zh-CN", {
          timeZone: timezone,
          dateStyle: "full",
          timeStyle: "long",
        }).format(date.toDate()),
      })),
    });
  },
});
add("颜色 Color", {
  转换: (s) => {
    const c = require("tinycolor2")(s);
    check(c.isValid(), "请输入有效颜色");
    const rgb = c.toRgb(),
      max = Math.max(rgb.r, rgb.g, rgb.b) / 255,
      min = Math.min(rgb.r, rgb.g, rgb.b) / 255,
      k = 1 - max;
    const percent = (n) => Math.round(n * 100) + "%";
    const formats = {
      HEX: c.toHexString(),
      HEXA: c.toHex8String(),
      RGB: c.toRgbString(),
      HSL: c.toHslString(),
      HSV: c.toHsvString(),
      HWB:
        "hwb(" +
        Math.round(c.toHsv().h) +
        " " +
        percent(min) +
        " " +
        percent(1 - max) +
        ")",
      CMYK: [
        k === 1 ? 0 : (1 - rgb.r / 255 - k) / (1 - k),
        k === 1 ? 0 : (1 - rgb.g / 255 - k) / (1 - k),
        k === 1 ? 0 : (1 - rgb.b / 255 - k) / (1 - k),
        k,
      ]
        .map(percent)
        .join(", "),
    };
    return { text: json(formats), color: c.toRgbString() };
  },
});

module.exports = tools;
