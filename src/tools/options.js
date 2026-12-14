function resolveOptions(fields, input) {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw new Error("工具参数格式错误");
  return Object.fromEntries(
    fields.map((field) => {
      const value = input[field.key] ?? field.default;
      let valid = typeof value === "string";
      if (field.type === "checkbox") valid = typeof value === "boolean";
      if (field.type === "number")
        valid =
          Number.isInteger(Number(value)) &&
          Number(value) >= field.min &&
          Number(value) <= field.max;
      if (field.type === "select")
        valid = field.choices.some((choice) => choice.value === String(value));
      if (!valid) throw new Error(`参数「${field.label}」无效`);
      return [field.key, field.type === "number" ? Number(value) : value];
    }),
  );
}
module.exports = { resolveOptions };
