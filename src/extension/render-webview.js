const fs = require("node:fs");
const crypto = require("node:crypto");
function renderWebview(webview, extensionUri, Uri) {
  const resource = (name) =>
    webview
      .asWebviewUri(Uri.joinPath(extensionUri, "webview", name))
      .toString();
  return fs
    .readFileSync(
      Uri.joinPath(extensionUri, "webview", "index.html").fsPath,
      "utf8",
    )
    .replaceAll("NONCE", crypto.randomBytes(18).toString("hex"))
    .replaceAll("WEBVIEW_SOURCE", webview.cspSource)
    .replaceAll("STYLES_URI", resource("styles.css"))
    .replaceAll("SCRIPT_URI", resource("app.bundle.js"));
}
module.exports = { renderWebview };
