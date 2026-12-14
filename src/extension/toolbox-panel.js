const path = require("node:path");
const { WorkerRunner } = require("./worker-runner");
const { renderWebview } = require("./render-webview");
function openToolbox(vscode, context) {
  const editor = vscode.window.activeTextEditor;
  const input = editor?.document.getText(editor.selection) || "";
  const panel = vscode.window.createWebviewPanel(
    "devutils.toolbox",
    "DevUtils VS Code",
    vscode.ViewColumn.Active,
    {
      enableScripts: true,
      retainContextWhenHidden: true,
      localResourceRoots: [
        vscode.Uri.joinPath(context.extensionUri, "webview"),
      ],
    },
  );
  const runner = new WorkerRunner(
    path.join(context.extensionPath, "dist/worker.js"),
  );
  const catalog = require(path.join(context.extensionPath, "catalog.json"));
  const handlers = {
    ready: () => panel.webview.postMessage({ input, tools: catalog }),
    copy: (message) => vscode.env.clipboard.writeText(message.value),
    paste: async () =>
      panel.webview.postMessage({
        paste: await vscode.env.clipboard.readText(),
      }),
    new: async (message) =>
      vscode.window.showTextDocument(
        await vscode.workspace.openTextDocument({ content: message.value }),
      ),
    run: async (message) => {
      const result = await runner.run(message);
      if (!result.cancelled)
        await panel.webview.postMessage({ ...result, id: message.id });
    },
  };
  const subscription = panel.webview.onDidReceiveMessage(async (message) => {
    if (!message || !Object.hasOwn(handlers, message.action)) return;
    try {
      await handlers[message.action](message);
    } catch (error) {
      await panel.webview.postMessage({ error: error.message, id: message.id });
    }
  });
  panel.onDidDispose(() => {
    runner.dispose();
    subscription.dispose();
  });
  panel.webview.html = renderWebview(
    panel.webview,
    context.extensionUri,
    vscode.Uri,
  );
  return panel;
}
module.exports = { openToolbox };
