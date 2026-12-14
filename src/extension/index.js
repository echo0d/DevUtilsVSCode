const vscode = require("vscode");
const { openToolbox } = require("./toolbox-panel");
exports.activate = (context) => {
  context.subscriptions.push(
    vscode.commands.registerCommand("devutils.open", () => {
      const panel = openToolbox(vscode, context);
      context.subscriptions.push(panel);
    }),
  );
};
