// extension/src/panel/provider.ts

import * as vscode from 'vscode'
import * as path from 'path'
import { marked } from 'marked'
import { LogWatcher } from '../logger/watcher'

export class ClaudePanel {
  private panel: vscode.WebviewPanel | undefined
  private logWatcher: LogWatcher
  private context: vscode.ExtensionContext
  private disposables: vscode.Disposable[] = []
  private onDisposeEmitter = new vscode.EventEmitter<void>()
  public onDispose = this.onDisposeEmitter.event

  constructor(context: vscode.ExtensionContext, logWatcher: LogWatcher) {
    this.context = context
    this.logWatcher = logWatcher
    this.setupListeners()
  }

  /**
   * Setup event listeners
   */
  private setupListeners(): void {
    // Listen for log file changes
    this.disposables.push(
      this.logWatcher.onLogChange(() => {
        if (this.panel) {
          this.updatePanelContent()
        }
      })
    )
  }

  /**
   * Show or create the panel
   */
  async show(): Promise<void> {
    if (this.panel) {
      this.panel.reveal(vscode.ViewColumn.Beside)
      return
    }

    // Get or create log file to display
    let logPath = this.logWatcher.getCurrentLog()

    if (!logPath) {
      const logMetadata = await this.logWatcher.getMostRecentLog()

      if (!logMetadata) {
        vscode.window.showWarningMessage('No Claude session logs found. Create one with the session logger.')
        return
      }

      logPath = logMetadata.path
      await this.logWatcher.watchLog(logPath)
    }

    // Create webview panel
    this.panel = vscode.window.createWebviewPanel(
      'claudePanel',
      'Claude Session',
      vscode.ViewColumn.Beside,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [vscode.Uri.file(path.join(this.context.extensionPath, 'dist'))]
      }
    )

    // Set initial content
    this.updatePanelContent()

    // Handle panel disposal
    this.panel.onDidDispose(() => {
      this.panel = undefined
      this.onDisposeEmitter.fire()
    })

    // Handle messages from webview
    this.panel.webview.onDidReceiveMessage((message) => {
      this.handleWebviewMessage(message)
    })
  }

  /**
   * Update panel content from log file
   */
  private updatePanelContent(): void {
    if (!this.panel) {
      return
    }

    const content = this.logWatcher.readLog()

    if (!content) {
      this.panel.webview.html = this.getErrorHtml('Could not read log file')
      return
    }

    const html = this.getWebviewHtml(content)
    this.panel.webview.html = html
  }

  /**
   * Handle messages from webview
   */
  private handleWebviewMessage(message: any): void {
    switch (message.command) {
      case 'selectSession':
        this.logWatcher.selectSession().then(() => {
          this.updatePanelContent()
        })
        break

      case 'copyContent':
        vscode.env.clipboard.writeText(message.content)
        vscode.window.showInformationMessage('Content copied to clipboard')
        break
    }
  }

  /**
   * Generate webview HTML
   */
  private getWebviewHtml(markdownContent: string): string {
    // Parse markdown to HTML
    let htmlContent: string
    try {
      htmlContent = marked.parse(markdownContent) as string
    } catch (error) {
      htmlContent = `<pre>${markdownContent.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</pre>`
    }

    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Claude Session</title>
  <style>
    :root {
      --vscode-font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
      --vscode-foreground: #d4d4d4;
      --vscode-background: #1e1e1e;
      --vscode-editor-background: #252526;
    }

    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    body {
      font-family: var(--vscode-font-family);
      color: var(--vscode-foreground);
      background: var(--vscode-background);
      padding: 16px;
      line-height: 1.6;
      font-size: 13px;
    }

    .toolbar {
      display: flex;
      gap: 8px;
      margin-bottom: 16px;
      padding-bottom: 16px;
      border-bottom: 1px solid #3e3e42;
    }

    button {
      background: #0e639c;
      color: white;
      border: none;
      padding: 6px 12px;
      border-radius: 3px;
      cursor: pointer;
      font-size: 12px;
      font-family: var(--vscode-font-family);
    }

    button:hover {
      background: #1177bb;
    }

    .content {
      background: var(--vscode-editor-background);
      border: 1px solid #3e3e42;
      border-radius: 4px;
      padding: 12px;
      max-height: 600px;
      overflow-y: auto;
      white-space: pre-wrap;
      word-wrap: break-word;
      font-family: 'Consolas', 'Monaco', monospace;
      font-size: 12px;
      line-height: 1.5;
    }

    .error {
      color: #f48771;
    }

    code {
      background: #1e1e1e;
      padding: 2px 6px;
      border-radius: 2px;
      font-family: 'Consolas', 'Monaco', monospace;
    }

    h1, h2, h3 {
      margin-top: 12px;
      margin-bottom: 8px;
      font-weight: 600;
    }

    h1 { font-size: 18px; }
    h2 { font-size: 16px; }
    h3 { font-size: 14px; }

    pre {
      background: #1e1e1e;
      padding: 8px;
      border-radius: 4px;
      border-left: 3px solid #0e639c;
      overflow-x: auto;
    }

    ul, ol {
      margin-left: 20px;
    }

    li {
      margin: 4px 0;
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <button onclick="selectSession()">Select Session</button>
  </div>
  <div class="content">
    ${htmlContent}
  </div>

  <script>
    const vscode = acquireVsCodeApi();

    function selectSession() {
      vscode.postMessage({ command: 'selectSession' });
    }
  </script>
</body>
</html>`
  }

  /**
   * Generate error HTML
   */
  private getErrorHtml(message: string): string {
    return `<!DOCTYPE html>
<html>
<head>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      padding: 16px;
      color: #d4d4d4;
      background: #1e1e1e;
    }
    .error { color: #f48771; }
  </style>
</head>
<body>
  <p class="error">⚠️ ${message}</p>
  <p>Try: <code>claude</code> in a terminal to start a session, then reopen this panel.</p>
</body>
</html>`
  }

  /**
   * Refresh panel content
   */
  refresh(): void {
    this.updatePanelContent()
  }

  /**
   * Cleanup
   */
  dispose(): void {
    if (this.panel) {
      this.panel.dispose()
    }
    this.disposables.forEach((d) => d.dispose())
  }
}
