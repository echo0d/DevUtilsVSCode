/** 创建一个类别的工具集合。类别通过闭包绑定，无全局注册状态。 */
function createGroup(group) {
  const tools = Object.create(null);
  function add(name, actions, hint = "", input = {}) {
    if (Object.hasOwn(tools, name)) throw new Error(`工具重复注册：${name}`);
    tools[name] = { name, group, actions, hint, input };
  }
  return { add, tools };
}
function createRegistry(groups, { profiles = {} } = {}) {
  const tools = Object.create(null);
  for (const group of groups) {
    for (const [name, tool] of Object.entries(group)) {
      if (Object.hasOwn(tools, name)) throw new Error(`工具重复注册：${name}`);
      if (
        !Object.keys(tool.actions).length ||
        Object.values(tool.actions).some(
          (action) => typeof action !== "function",
        )
      ) {
        throw new Error(`工具缺少有效操作：${name}`);
      }
      tools[name] = tool;
    }
  }
  const catalog = Object.values(tools).map(
    ({ name, group, actions, hint, input }) => ({
      name,
      group,
      actions: Object.keys(actions),
      hint,
      input,
      ...(profiles[name] ? { presentation: profiles[name] } : {}),
    }),
  );
  async function execute({
    name,
    op,
    value,
    extra = "",
    pixels,
    options = {},
  }) {
    if (!Object.hasOwn(tools, name)) throw new Error("工具不存在");
    const tool = tools[name];
    if (!Object.hasOwn(tool.actions, op)) throw new Error("工具不支持该操作");
    if (typeof value !== "string" || typeof extra !== "string")
      throw new Error("输入必须为文本");
    const settings = require("./options").resolveOptions(
      profiles[name]?.fields || [],
      options,
    );
    const result = await tool.actions[op](value, extra, pixels, settings);
    return typeof result === "string" ? { text: result } : result;
  }
  return { tools, catalog, execute };
}
module.exports = { createGroup, createRegistry };
