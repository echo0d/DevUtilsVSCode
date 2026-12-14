const { createGroup } = require("../registry");
const { json, lines, check, count } = require("../shared");

const { add, tools } = createGroup("格式化");

add("JSON", {
  格式化: (s, extra, pixels, options = {}) => {
    const sort = (value) =>
      Array.isArray(value)
        ? value.map(sort)
        : value && typeof value === "object"
          ? Object.fromEntries(
              Object.keys(value)
                .sort()
                .map((key) => [key, sort(value[key])]),
            )
          : value;
    const value = JSON.parse(s);
    return JSON.stringify(
      options.sortKeys ? sort(value) : value,
      null,
      options.indent === "tab" ? "\t" : Number(options.indent || 2),
    );
  },
  压缩: (s) => JSON.stringify(JSON.parse(s)),
  校验: (s) => {
    JSON.parse(s);
    return "JSON 有效";
  },
});
const prettier = require("prettier/standalone");
const plugins = [
  require("prettier/plugins/html"),
  require("prettier/plugins/postcss"),
  require("prettier/plugins/babel"),
  require("prettier/plugins/estree"),
];
for (const [name, parser] of Object.entries({
  HTML: "html",
  CSS: "css",
  JavaScript: "babel",
  ERB: "html",
  LESS: "less",
  SCSS: "scss",
})) {
  const format = (s, extra, pixels, options = {}) =>
    prettier.format(s, {
      parser,
      plugins,
      tabWidth: Number(options.indent) || 2,
      useTabs: options.indent === "tab",
    });
  const min = async (s) => {
    if (parser === "babel")
      return (
        await require("terser").minify(s, { compress: false, mangle: false })
      ).code;
    if (parser === "html")
      return require("html-minifier-terser").minify(s, {
        collapseWhitespace: true,
        conservativeCollapse: true,
        ignoreCustomFragments: [/<%[\s\S]*?%>/],
      });
    const tree = {
      less: require("postcss-less"),
      scss: require("postcss-scss"),
      css: require("postcss"),
    }[parser].parse(s);
    tree.walk((n) => {
      if (n.type === "comment") return;
      n.raws.before = n.prev()?.raws.inline ? "\n" : "";
      if (n.nodes) n.raws.after = n.last?.raws.inline ? "\n" : "";
      if (n.type === "decl") n.raws.between = ":";
    });
    tree.raws.after = "";
    return tree.toString(
      parser === "less" ? require("postcss-less") : require("postcss-scss"),
    );
  };
  add(name, { 格式化: format, 压缩: min });
}
const xml = require("xml-formatter");
add("XML", {
  格式化: (s, extra, pixels, options = {}) =>
    xml(s, {
      collapseContent: true,
      filter: (node) => options.comments !== false || node.type !== "Comment",
      indentation:
        options.indent === "tab"
          ? "\t"
          : " ".repeat(Number(options.indent || 2)),
    }),
  压缩: (s, e, p, o = {}) =>
    xml.minify(s, {
      filter: (node) => o.comments !== false || node.type !== "Comment",
    }),
});
add("SQL", {
  格式化: (s, extra, pixels, options = {}) =>
    require("sql-formatter").format(s, {
      language: options.language || "sql",
      keywordCase: options.keywordCase || "preserve",
      tabWidth: Number(options.indent) || 2,
      useTabs: options.indent === "tab",
    }),
});

function prepareLines(s, options) {
  let items = lines(s);
  if (options.trim) items = items.map((line) => line.trim());
  if (options.removeEmpty) items = items.filter((line) => line.trim());
  return items;
}
function sortLines(s, options, descending = false) {
  const items = prepareLines(s, options);
  const compare = new Intl.Collator("en", {
    numeric: options.numeric,
    sensitivity: options.ignoreCase ? "accent" : "variant",
  }).compare;
  return items
    .sort((a, b) => (descending ? compare(b, a) : compare(a, b)))
    .join("\n");
}
add("行排序与去重", {
  升序: (s, e, p, o = {}) => sortLines(s, o),
  降序: (s, e, p, o = {}) => sortLines(s, o, true),
  去重: (s, e, p, o = {}) => {
    const seen = new Set();
    return prepareLines(s, o)
      .filter((line) => {
        const key = o.ignoreCase ? line.toLowerCase() : line;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .join("\n");
  },
});

module.exports = tools;
