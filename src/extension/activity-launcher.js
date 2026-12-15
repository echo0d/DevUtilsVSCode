/** 活动栏图标只负责打开编辑器标签页，不再提供另一套工具菜单。 */
class ActivityLauncher {
  constructor(vscode, openToolbox) {
    this.vscode = vscode;
    this.openToolbox = openToolbox;
    this.opening = false;
  }

  resolveWebviewView(view) {
    view.webview.html = '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\';"></head><body>正在编辑区打开工具箱…</body></html>';
    view.onDidChangeVisibility(() => this.launch(view));
    return this.launch(view);
  }

  async launch(view) {
    if (!view.visible || this.opening) return;
    this.opening = true;
    try {
      this.openToolbox();
      await this.vscode.commands.executeCommand("workbench.action.closeSidebar");
    } catch (error) {
      this.vscode.window.showErrorMessage("无法打开 DevUtils：" + error.message);
    } finally {
      this.opening = false;
    }
  }
}

module.exports = { ActivityLauncher };
