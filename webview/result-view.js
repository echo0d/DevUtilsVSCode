const labels = {
  local: "本地时间",
  seconds: "秒级时间戳",
  milliseconds: "毫秒时间戳",
  timezone: "时区",
  zoned: "指定时区时间",
  relative: "相对时间",
  dayOfYear: "年内第几天",
  weekOfYear: "ISO 周数",
  isLeapYear: "是否闰年",
  fields: "表达式字段",
  executions: "执行时间",
  minute: "分钟",
  hour: "小时",
  dayOfMonth: "日期",
  month: "月份",
  dayOfWeek: "星期",
  second: "秒",
  signature: "签名状态",
  expired: "是否过期",
  dates: "声明时间",
};
function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
export class ResultView {
  constructor({ container, output, preview, toggle, copy, onError }) {
    Object.assign(this, { container, output, preview, toggle, copy, onError });
    this.revision = 0;
    toggle.onclick = () => {
      this.raw = !this.raw;
      this.updateVisibility();
    };
  }
  clear() {
    this.revision++;
    this.container.replaceChildren();
    this.preview.replaceChildren();
    this.output.value = "";
    this.output.hidden = false;
    this.toggle.hidden = true;
    this.raw = false;
  }
  updateVisibility() {
    this.container.hidden = this.raw;
    this.output.hidden = !this.raw;
    this.toggle.textContent = this.raw ? "查看结构化结果" : "查看原始结果";
  }
  properties(value, depth = 0) {
    if (value === null || typeof value !== "object")
      return element("pre", "value", String(value));
    const list = element("div", "property-list");
    for (const [key, item] of Object.entries(value)) {
      const row = element("div", "property-row"),
        label = element("span", "property-key", labels[key] || key);
      row.append(label);
      const text =
          typeof item === "object"
            ? JSON.stringify(item, null, 2)
            : String(item),
        body = element("div", "property-value");
      if (item && typeof item === "object" && depth < 3) {
        const details = element("details");
        details.open = depth === 0;
        details.append(
          element(
            "summary",
            "",
            Array.isArray(item) ? `${item.length} 项` : "详细信息",
          ),
          this.properties(item, depth + 1),
        );
        body.append(details);
      } else body.append(element("pre", "", text));
      const button = element("button", "quiet", "复制");
      button.onclick = () => this.copy(text);
      row.append(body, button);
      list.append(row);
    }
    return list;
  }
  render(message, mode) {
    this.clear();
    this.output.value = message.text ?? message.html ?? message.image ?? "";
    let structured = false;
    if (message.changes) {
      const diff = element("pre", "diff");
      for (const part of message.changes)
        diff.append(
          element(
            "span",
            part.added ? "added" : part.removed ? "removed" : "unchanged",
            part.value,
          ),
        );
      this.container.append(diff);
      structured = true;
    } else if (message.matches) {
      this.container.append(
        element("p", "result-summary", `${message.matches.length} 个匹配`),
      );
      const table = element("table", "matches"),
        head = element("tr");
      for (const title of ["位置", "匹配内容", "捕获组"])
        head.append(element("th", "", title));
      table.append(head);
      for (const match of message.matches) {
        const row = element("tr");
        for (const value of [
          match.index,
          match.match,
          JSON.stringify(match.namedGroups || match.groups),
        ])
          row.append(element("td", "", String(value)));
        table.append(row);
      }
      this.container.append(table);
      structured = true;
    } else if (mode === "properties" || mode === "color") {
      try {
        this.container.append(this.properties(JSON.parse(message.text)));
        structured = true;
      } catch {}
    } else if (mode === "lines" && message.text) {
      this.container.append(
        ...message.text.split("\n").map((line) => {
          const row = element("div", "line-result");
          row.append(element("code", "", line));
          const button = element("button", "quiet", "复制");
          button.onclick = () => this.copy(line);
          row.append(button);
          return row;
        }),
      );
      structured = true;
    }
    if (message.color) {
      const swatch = element("div", "swatch");
      swatch.style.backgroundColor = message.color;
      swatch.setAttribute("aria-label", "颜色预览 " + message.color);
      this.preview.append(swatch);
    }
    if (message.html !== undefined) {
      const frame = element("iframe");
      frame.setAttribute("sandbox", "");
      frame.title = "内容预览";
      frame.srcdoc =
        '<meta http-equiv="Content-Security-Policy" content="default-src &#39;none&#39;; style-src &#39;unsafe-inline&#39;; img-src data:">' +
        message.html;
      this.preview.append(frame);
    }
    if (message.image?.startsWith("data:image/")) {
      const image = element("img");
      image.alt = "图片结果";
      const revision = this.revision;
      image.onerror = () => {
        if (revision === this.revision) {
          this.output.value = "";
          image.remove();
          this.onError?.("图片无法解码，请检查格式与完整性");
        }
      };
      image.src = message.image;
      this.preview.append(image);
    }
    if (structured) {
      this.toggle.hidden = false;
      this.updateVisibility();
    }
  }
}
