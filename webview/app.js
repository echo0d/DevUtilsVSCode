import { OptionsForm } from "./options";
import { ResultView } from "./result-view";
const api = acquireVsCodeApi(),
  $ = (id) => document.getElementById(id);
const saved = api.getState() || {},
  states = saved.tools || {};
let tools = [],
  current,
  id = 0,
  pixels,
  timer,
  lastOperation,
  uploadVersion = 0;
const options = new OptionsForm($("settings"), changed);
const result = new ResultView({
  container: $("result"),
  output: $("output"),
  preview: $("preview"),
  toggle: $("raw-toggle"),
  copy: (value) => api.postMessage({ action: "copy", value }),
  onError: (message) => {
    $("status").textContent = message;
    $("status").className = "error";
  },
});
function remember() {
  if (!current) return;
  states[current.name] = {
    input: $("input").value,
    extra: $("extra").value,
    options: options.values({ persist: true }),
    operation: lastOperation,
  };
  api.setState({ name: current.name, tools: states, live: $("live").checked });
}
function updateCount() {
  $("input-count").textContent = `${[...$("input").value].length} 字符`;
}
function changed() {
  remember();
  updateCount();
  clearTimeout(timer);
  id++;
  result.clear();
  $("status").textContent = $("live").checked
    ? "等待处理…"
    : "输入已更改，请点击操作按钮";
  $("status").className = "idle";
  if ($("live").checked)
    timer = setTimeout(
      () => runOperation(lastOperation || current.actions[0]),
      350,
    );
}
function choose(tool, initialInput) {
  remember();
  clearTimeout(timer);
  id++;
  current = tool;
  uploadVersion++;
  pixels = undefined;
  $("upload").value = "";
  const presentation = tool.presentation,
    stored = states[tool.name];
  $("title").textContent = tool.name;
  $("category").textContent = tool.group;
  $("hint").textContent = tool.hint || "输入内容，点击下方操作按钮";
  $("notice").hidden = !presentation.notice;
  $("notice").textContent = presentation.notice || "";
  $("input-label").textContent = presentation.inputLabel;
  $("output-label").textContent = presentation.outputLabel;
  $("input").placeholder = presentation.placeholder;
  $("input").value = stored?.input ?? initialInput ?? "";
  $("extra").value = stored?.extra || "";
  $("extra").placeholder = presentation.extraPlaceholder || "";
  $("extra-label").textContent = presentation.extraLabel || "补充输入";
  $("extra-pane").hidden = !tool.input.extra;
  $("workbench").classList.toggle("comparison", presentation.result === "diff");
  $("workbench").classList.toggle("compact-input", !!presentation.compact);
  document.querySelector(".primary-input").hidden = !!presentation.hideInput;
  $("upload").hidden = !tool.input.image;
  options.render(presentation.fields, stored?.options);
  lastOperation =
    stored?.operation && tool.actions.includes(stored.operation)
      ? stored.operation
      : tool.actions[0];
  $("operations").replaceChildren(
    ...tool.actions.map((operation) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = operation;
      button.onclick = () => runOperation(operation);
      return button;
    }),
  );
  $("status").textContent = "";
  result.clear();
  draw();
  updateCount();
  remember();
}
function draw() {
  const query = $("search").value.toLowerCase();
  $("nav").replaceChildren();
  let group;
  for (const tool of tools.filter((tool) =>
    (tool.name + " " + tool.group).toLowerCase().includes(query),
  )) {
    if (tool.group !== group) {
      const title = document.createElement("p");
      title.textContent = group = tool.group;
      $("nav").append(title);
    }
    const button = document.createElement("button");
    button.textContent = tool.name;
    button.className = tool === current ? "active" : "";
    button.setAttribute("aria-current", tool === current ? "page" : "false");
    button.onclick = () => choose(tool);
    $("nav").append(button);
  }
}
function runOperation(operation) {
  clearTimeout(timer);
  lastOperation = operation;
  remember();
  $("status").textContent = "处理中…";
  $("status").className = "working";
  result.clear();
  api.postMessage({
    action: "run",
    id: ++id,
    name: current.name,
    op: operation,
    value: $("input").value,
    extra: $("extra").value,
    pixels,
    options: options.values(),
  });
}
$("search").oninput = draw;
$("input").oninput = changed;
$("extra").oninput = changed;
$("live").checked = saved.live || false;
$("live").onchange = changed;
$("paste").onclick = () => api.postMessage({ action: "paste" });
for (const action of ["copy", "new"])
  $(action).onclick = () =>
    api.postMessage({ action, value: $("output").value });
$("sample").onclick = () => {
  $("input").value = current.presentation.example.value;
  $("extra").value = current.presentation.example.extra;
  changed();
};
$("clear").onclick = () => {
  clearTimeout(timer);
  id++;
  uploadVersion++;
  pixels = undefined;
  $("input").value = "";
  $("extra").value = "";
  $("upload").value = "";
  result.clear();
  $("status").textContent = "";
  remember();
  updateCount();
};
$("use-input").onclick = () => {
  $("input").value = $("output").value;
  changed();
};
$("upload").onchange = async () => {
  const tool = current,
    version = ++uploadVersion;
  pixels = undefined;
  id++;
  result.clear();
  let bitmap;
  try {
    const file = $("upload").files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) throw Error("图片请小于 5 MB");
    bitmap = await createImageBitmap(file);
    if (bitmap.width * bitmap.height > 16000000) throw Error("图片尺寸过大");
    if (current !== tool || version !== uploadVersion) return;
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext("2d");
    context.drawImage(bitmap, 0, 0);
    pixels = {
      width: canvas.width,
      height: canvas.height,
      data: context.getImageData(0, 0, canvas.width, canvas.height).data,
    };
    if (tool.input.image === "dataUrl")
      $("input").value = canvas.toDataURL("image/png");
    changed();
    $("status").textContent = `图片已就绪 · ${canvas.width} × ${canvas.height}`;
    $("status").className = "success";
  } catch (error) {
    if (current === tool && version === uploadVersion) {
      $("status").textContent = error.message;
      $("status").className = "error";
    }
  } finally {
    bitmap?.close();
  }
};
window.addEventListener("message", ({ data: message }) => {
  if (message.tools) {
    tools = message.tools;
    $("tool-count").textContent = tools.length;
    choose(
      tools.find((tool) => tool.name === saved.name) || tools[0],
      message.input,
    );
    return;
  }
  if (message.paste !== undefined) {
    $("input").value = message.paste;
    changed();
    return;
  }
  if (message.id !== id) return;
  $("status").textContent = message.error || "处理完成";
  $("status").className = message.error ? "error" : "success";
  if (!message.error) result.render(message, current.presentation.result);
});
api.postMessage({ action: "ready" });
