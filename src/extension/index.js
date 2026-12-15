const vscode = require("vscode");
const { openToolbox } = require("./toolbox-panel");
const { ActivityLauncher } = require("./activity-launcher");

exports.activate = (context) => {
  let panel;
  const showToolbox = () => {
    if (panel) {
      const editor = vscode.window.activeTextEditor;
      const input = editor?.document.getText(editor.selection);
      panel.reveal(vscode.ViewColumn.Active);
      if (input) panel.webview.postMessage({ paste: input });
      return panel;
    }
    panel = openToolbox(vscode, context);
    panel.onDidDispose(() => { panel = undefined; });
    context.subscriptions.push(panel);
    return panel;
  };

  context.subscriptions.push(
    vscode.commands.registerCommand("devutils.open", showToolbox),
    vscode.window.registerWebviewViewProvider(
      "devutils.launcher",
      new ActivityLauncher(vscode, showToolbox),
      { webviewOptions: { retainContextWhenHidden: true } },
    ),
  );
};
