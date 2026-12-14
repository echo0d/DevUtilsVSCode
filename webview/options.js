export class OptionsForm {
  constructor(container, onChange) {
    this.container = container;
    this.onChange = onChange;
    this.controls = new Map();
  }
  render(fields, values = {}) {
    this.controls.clear();
    this.container.replaceChildren();
    this.container.hidden = !fields.length;
    for (const field of fields) {
      const label = document.createElement("label");
      label.className =
        field.type === "checkbox" ? "option checkbox-option" : "option";
      const caption = document.createElement("span");
      caption.textContent = field.label;
      const input = document.createElement(
        field.type === "select"
          ? "select"
          : field.type === "textarea"
            ? "textarea"
            : "input",
      );
      input.id = "option-" + field.key;
      if (field.type === "select")
        for (const choice of field.choices)
          input.add(new Option(choice.label, choice.value));
      else if (field.type === "textarea") {
        input.rows = 3;
        input.spellcheck = false;
        input.autocomplete = "off";
      } else input.type = field.type;
      if (field.type === "number") {
        input.min = field.min;
        input.max = field.max;
        input.step = 1;
      }
      const value = values[field.key] ?? field.default;
      if (field.type === "checkbox") input.checked = value;
      else input.value = value;
      input.oninput = this.onChange;
      if (field.type === "checkbox") label.append(input, caption);
      else label.append(caption, input);
      this.controls.set(field.key, { input, field });
      this.container.append(label);
    }
  }
  values({ persist = false } = {}) {
    return Object.fromEntries(
      [...this.controls]
        .filter(([, { field }]) => !persist || !field.sensitive)
        .map(([key, { input, field }]) => [
          key,
          field.type === "checkbox"
            ? input.checked
            : field.type === "number"
              ? Number(input.value)
              : input.value,
        ]),
    );
  }
}
