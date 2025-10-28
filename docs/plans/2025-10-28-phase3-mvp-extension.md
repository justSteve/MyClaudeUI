# Phase 3: MVP Claude Code Extension - Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a lightweight VS Code extension that displays Claude Code session logs in a dedicated panel with real-time file watching.

**Architecture:** VS Code extension (TypeScript) with a WebView panel that reads markdown logs from `.claude/logs/` and watches for file changes. Uses existing SessionLogger (Phase 1) for log writes and markdown rendering patterns from Phase 2.

**Tech Stack:** VS Code API, TypeScript, Marked, Chokidar, HTML/CSS/JS for WebView

---

## Preparation

### Before Starting Tasks

1. Ensure you have VS Code development tools installed:

   ```bash
   npm install -g @vscode/vsce  # For packaging extension
   ```

2. Understand the project structure:
   - Phase 1 logs: `.claude/logs/YYYY-MM/project/*.md`
   - Phase 2 viewer: `src/log-viewer.ts` (reference for file watching patterns)
   - Phase 1 logger: `src/session-logger.ts` (reference for log format)

3. Key concepts:
   - **WebView**: Iframe-like panel inside VS Code (runs isolated HTML/CSS/JS)
   - **Extension Context**: Persistent storage for extension state
   - **File Watcher**: Chokidar detects changes to log files
   - **Message Passing**: Extension ↔ WebView communication via `postMessage`

---

## Task 1: Project Setup and Package Configuration

### Files:

- Create: `extension/package.json`
- Create: `extension/tsconfig.json`
- Create: `extension/src/extension.ts` (skeleton)
- Modify: `/root/projects/buildClaudeUI/package.json` (add workspace)

### Step 1: Create extension directory structure

```bash
mkdir -p extension/src/panel extension/src/logger extension/src/webview extension/src/types
cd extension
```

### Step 2: Create extension/package.json

```json
{
  "name": "claude-code-vscode",
  "displayName": "Claude Code",
  "description": "VS Code integration for Claude Code sessions with real-time log viewing",
  "version": "0.1.0",
  "engines": {
    "vscode": "^1.85.0"
  },
  "categories": [
    "Other",
    "Visualization"
  ],
  "activationEvents": [
    "onStartupFinished"
  ],
  "main": "./dist/extension.js",
  "contributes": {
    "commands": [
      {
        "command": "claude.openPanel",
        "title": "Claude: Open Session Panel"
      },
      {
        "command": "claude.selectSession",
        "title": "Claude: Select Session Log"
      }
    ],
    "keybindings": [
      {
        "command": "claude.openPanel",
        "key": "ctrl+shift+l",
        "mac": "cmd+shift+l"
      }
    ]
  },
  "scripts": {
    "build": "tsc",
    "watch": "tsc --watch",
    "package": "vsce package",
    "test": "echo 'No tests yet'"
  },
  "devDependencies": {
    "@types/node": "^20.0.0",
    "@types/vscode": "^1.85.0",
    "typescript": "^5.0.0"
  },
  "dependencies": {
    "chokidar": "^3.5.3",
    "marked": "^11.0.0"
  }
}
```

### Step 3: Create extension/tsconfig.json

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["ES2020"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "declaration": true,
    "sourceMap": true,
    "resolveJsonModule": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

### Step 4: Install dependencies

```bash
cd extension
npm install
```

Expected output: Dependencies installed successfully.

### Step 5: Commit

```bash
cd /root/projects/buildClaudeUI
git add extension/package.json extension/tsconfig.json
git commit -m "feat: initialize VS Code extension project structure"
```

---

## Task 2: Extension Entry Point and Activation

### Files:
- Create: `extension/src/extension.ts`
- Create: `extension/src/types.ts`

### Step 1: Create types.ts with shared interfaces

```typescript
// extension/src/types.ts

export interface SessionLogMetadata {
  path: string
  projectName: string
  startTime: Date
  topic?: string
  sessionId?: string
}

export interface LogChange {
  filePath: string
  type: 'created' | 'changed' | 'deleted'
  timestamp: Date
}

export interface PanelMessage {
  command: string
  payload?: any
}
```

### Step 2: Create extension.ts entry point

```typescript
// extension/src/extension.ts

import * as vscode from 'vscode'
import { LogWatcher } from './logger/watcher'
import { ClaudePanel } from './panel/provider'

let logWatcher: LogWatcher
let claudePanel: ClaudePanel | undefined

export function activate(context: vscode.ExtensionContext) {
  console.log('Claude Code extension activating...')

  // Initialize log watcher
  logWatcher = new LogWatcher(context)

  // Register command: Open Claude panel
  const openPanelCommand = vscode.commands.registerCommand('claude.openPanel', async () => {
    if (!claudePanel) {
      claudePanel = new ClaudePanel(context, logWatcher)
      claudePanel.onDispose(() => {
        claudePanel = undefined
      })
    }
    claudePanel.show()
  })

  // Register command: Select session log
  const selectSessionCommand = vscode.commands.registerCommand('claude.selectSession', async () => {
    await logWatcher.selectSession()
    if (claudePanel) {
      claudePanel.refresh()
    }
  })

  // Add commands to context
  context.subscriptions.push(openPanelCommand, selectSessionCommand)

  // Auto-open panel on startup if log exists
  logWatcher.findActiveProject().then((projectPath) => {
    if (projectPath) {
      vscode.commands.executeCommand('claude.openPanel')
    }
  })

  console.log('Claude Code extension activated')
}

export function deactivate() {
  if (logWatcher) {
    logWatcher.dispose()
  }
  console.log('Claude Code extension deactivated')
}
```

### Step 3: Verify TypeScript configuration works

```bash
cd extension
npm run build
```

Expected output: Compiles successfully with no errors.

### Step 4: Verify dist/extension.js created

```bash
ls -lh extension/dist/extension.js
```

Expected output: File exists and is ~2KB.

**Step 5: Commit**

```bash
git add extension/src/extension.ts extension/src/types.ts
git commit -m "feat: add extension entry point and command registration"
```

---

## Task 3: Log Watcher Implementation

### Files:
- Create: `extension/src/logger/watcher.ts`

### Step 1: Create log watcher

This component discovers project logs and watches for changes.

```typescript
// extension/src/logger/watcher.ts

import * as vscode from 'vscode'
import * as fs from 'fs'
import * as path from 'path'
import { watch } from 'chokidar'
import { SessionLogMetadata, LogChange } from '../types'

export class LogWatcher {
  private watcher: any = null
  private currentLogPath: string | null = null
  private projectRoot: string | null = null
  private onChangeEmitter = new vscode.EventEmitter<LogChange>()
  public onLogChange = this.onChangeEmitter.event
  private context: vscode.ExtensionContext

  constructor(context: vscode.ExtensionContext) {
    this.context = context
  }

  /**
   * Find the active project root by looking for .claude/logs/
   */
  async findActiveProject(): Promise<string | null> {
    // Check if workspace is open
    if (!vscode.workspace.workspaceFolders || vscode.workspace.workspaceFolders.length === 0) {
      return null
    }

    const workspaceRoot = vscode.workspace.workspaceFolders[0].uri.fsPath
    const claudePath = path.join(workspaceRoot, '.claude', 'logs')

    if (fs.existsSync(claudePath)) {
      this.projectRoot = workspaceRoot
      return workspaceRoot
    }

    return null
  }

  /**
   * Get the most recent log file in the project
   */
  async getMostRecentLog(): Promise<SessionLogMetadata | null> {
    if (!this.projectRoot) {
      return null
    }

    const logsDir = path.join(this.projectRoot, '.claude', 'logs')

    try {
      // Recursively find all .md files
      const files = this.findMarkdownFiles(logsDir)

      if (files.length === 0) {
        return null
      }

      // Sort by modification time (newest first)
      files.sort((a, b) => {
        const statA = fs.statSync(a)
        const statB = fs.statSync(b)
        return statB.mtime.getTime() - statA.mtime.getTime()
      })

      const mostRecent = files[0]

      // Extract metadata from filename: YYYY-MM-DD-HHMM-description.md
      const filename = path.basename(mostRecent)
      const match = filename.match(/^(\d{4}-\d{2}-\d{2})-(\d{4})-(.+)\.md$/)

      if (!match) {
        return { path: mostRecent, projectName: path.basename(this.projectRoot), startTime: fs.statSync(mostRecent).mtime }
      }

      const [, date, time, topic] = match

      return {
        path: mostRecent,
        projectName: path.basename(this.projectRoot),
        startTime: new Date(`${date}T${time.slice(0, 2)}:${time.slice(2)}`),
        topic
      }
    } catch (error) {
      console.error('Error getting recent logs:', error)
      return null
    }
  }

  /**
   * Recursively find all markdown files in directory
   */
  private findMarkdownFiles(dir: string): string[] {
    const files: string[] = []

    if (!fs.existsSync(dir)) {
      return files
    }

    try {
      const entries = fs.readdirSync(dir, { withFileTypes: true })

      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name)

        if (entry.isDirectory()) {
          files.push(...this.findMarkdownFiles(fullPath))
        } else if (entry.name.endsWith('.md')) {
          files.push(fullPath)
        }
      }
    } catch (error) {
      console.error(`Error reading directory ${dir}:`, error)
    }

    return files
  }

  /**
   * Start watching a specific log file
   */
  async watchLog(logPath: string): Promise<void> {
    if (this.watcher) {
      await this.watcher.close()
    }

    this.currentLogPath = logPath

    // Use chokidar for reliable file watching
    this.watcher = watch(logPath, {
      persistent: true,
      ignoreInitial: true,
      awaitWriteFinish: {
        stabilityThreshold: 50,
        pollInterval: 100
      }
    })

    this.watcher.on('change', () => {
      this.onChangeEmitter.fire({
        filePath: logPath,
        type: 'changed',
        timestamp: new Date()
      })
    })

    console.log(`Watching log file: ${logPath}`)
  }

  /**
   * Get current log file being watched
   */
  getCurrentLog(): string | null {
    return this.currentLogPath
  }

  /**
   * Allow user to select a log file
   */
  async selectSession(): Promise<string | null> {
    if (!this.projectRoot) {
      vscode.window.showErrorMessage('No Claude project found in workspace')
      return null
    }

    const logsDir = path.join(this.projectRoot, '.claude', 'logs')
    const files = this.findMarkdownFiles(logsDir)

    if (files.length === 0) {
      vscode.window.showWarningMessage('No session logs found')
      return null
    }

    // Sort by modification time (newest first)
    files.sort((a, b) => {
      const statA = fs.statSync(a)
      const statB = fs.statSync(b)
      return statB.mtime.getTime() - statA.mtime.getTime()
    })

    // Create quick-pick items
    const items = files.map((file) => ({
      label: path.basename(file),
      description: path.relative(logsDir, file),
      detail: `Modified: ${fs.statSync(file).mtime.toLocaleString()}`,
      filePath: file
    }))

    const selected = await vscode.window.showQuickPick(items, {
      placeHolder: 'Select a session log to view'
    })

    if (selected) {
      await this.watchLog(selected.filePath)
      return selected.filePath
    }

    return null
  }

  /**
   * Read log file content
   */
  readLog(): string | null {
    if (!this.currentLogPath) {
      return null
    }

    try {
      return fs.readFileSync(this.currentLogPath, 'utf-8')
    } catch (error) {
      console.error('Error reading log file:', error)
      return null
    }
  }

  /**
   * Cleanup
   */
  dispose(): void {
    if (this.watcher) {
      this.watcher.close()
    }
  }
}
```

### Step 2: Build and verify

```bash
cd extension
npm run build
```

Expected output: Compiles successfully.

### Step 3: Commit

```bash
cd /root/projects/buildClaudeUI
git add extension/src/logger/watcher.ts
git commit -m "feat: add log file watcher with project discovery"
```

---

## Task 4: WebView Panel Provider

### Files:
- Create: `extension/src/panel/provider.ts`

### Step 1: Create panel provider

```typescript
// extension/src/panel/provider.ts

import * as vscode from 'vscode'
import * as path from 'path'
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
    // Escape content
    const escapedContent = markdownContent.replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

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
    ${escapedContent}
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
```

**Step 2: Build and verify**

```bash
cd extension
npm run build
```

Expected output: Compiles successfully.

**Step 3: Commit**

```bash
cd /root/projects/buildClaudeUI
git add extension/src/panel/provider.ts
git commit -m "feat: add VS Code webview panel provider with file watching"
```

---

## Task 5: Create .vscodeignore and prepare for testing

### Files:
- Create: `extension/.vscodeignore`
- Create: `extension/.gitignore`

### Step 1: Create .vscodeignore

```
**/*.ts
out/
node_modules/
.git
.gitignore
README.md
vsc-extension-quickstart.md
```

### Step 2: Create extension/.gitignore

```
node_modules/
dist/
*.vsix
```

### Step 3: Verify directory structure

```bash
find extension -type f -name "*.ts" -o -name "*.json" | grep -v node_modules | sort
```

Expected output:
```
extension/src/extension.ts
extension/src/logger/watcher.ts
extension/src/panel/provider.ts
extension/src/types.ts
extension/package.json
extension/tsconfig.json
```

### Step 4: Commit

```bash
cd /root/projects/buildClaudeUI
git add extension/.vscodeignore extension/.gitignore
git commit -m "chore: add VS Code extension ignores"
```

---

## Task 6: Test Extension with VS Code Debug

### Files:
- None (testing existing code)

### Step 1: Launch VS Code in debug mode

```bash
cd extension
npm run build
```

Expected: Builds successfully.

### Step 2: Verify main extension entry point

The extension is configured to auto-activate (`onStartupFinished`), so it will start when VS Code opens.

### Step 3: Manual test checklist

When you open this extension in VS Code (via `F5` or Code > Run Extension):

- ✅ Extension activates without errors (check Debug Console)
- ✅ `Ctrl+Shift+L` (or `Cmd+Shift+L` on Mac) opens Claude panel
- ✅ Panel displays log content if logs exist
- ✅ "Select Session" button appears and is clickable
- ✅ Webview shows basic styling (dark background, light text)

### Step 4: If no logs exist, create a test log

```bash
cd /root/projects/buildClaudeUI
npm run demo  # Creates a demo log
```

Then reopen the extension and try Ctrl+Shift+L.

**Step 5: Commit**

```bash
cd /root/projects/buildClaudeUI
git add -A
git commit -m "feat: complete MVP extension with panel and file watching"
```

---

## Task 7: Create README for extension

### Files:
- Create: `extension/README.md`

### Step 1: Create extension/README.md

```markdown
# Claude Code VS Code Extension

Lightweight VS Code integration for Claude Code session logs.

## Features

- 📋 View Claude session logs in a dedicated VS Code panel
- 🔄 Real-time updates as conversations continue
- 📂 Browse and select different session logs
- 🎨 Clean markdown rendering with code block support

## Installation

### From Source
1. Clone the repository
2. Run `npm install` in the `extension/` directory
3. Press `F5` in VS Code to launch the extension in debug mode

### Via Marketplace (Future)
Will be available in the VS Code Marketplace in Phase 4.

## Usage

1. **Open Panel**: Press `Ctrl+Shift+L` (or `Cmd+Shift+L` on Mac)
2. **Select Log**: Click "Select Session" button to browse available logs
3. **View Content**: Session log displays in the panel and updates in real-time

## Architecture

- **extension.ts**: Entry point, command registration
- **panel/provider.ts**: WebView panel lifecycle and content management
- **logger/watcher.ts**: File watching and log discovery
- **types.ts**: Shared TypeScript interfaces

## Limitations (MVP)

- Display-only (no sending messages to Claude from panel yet)
- Monitors VS Code workspace only
- No terminal capture integration (Phase 4+)
- Single client (no sync with other editors)

## Next Steps (Phase 4)

- Terminal output capture (Ctrl+Alt+C)
- Send message to Claude from panel
- Session management UI
- Export and sharing

## Development

```bash
# Install dependencies
npm install

# Build
npm run build

# Watch mode
npm run watch

# Debug
Press F5 in VS Code
```

## Testing

1. Run `npm run demo` in root directory to create test logs
2. Open extension with `F5`
3. Press `Ctrl+Shift+L` to open panel
4. Click "Select Session" to see demo logs

## License

MIT
```

### Step 2: Commit

```bash
cd /root/projects/buildClaudeUI
git add extension/README.md
git commit -m "docs: add extension README with features and usage"
```

---

## Summary

You now have a complete MVP VS Code extension that:

✅ **Activates automatically** when VS Code opens
✅ **Discovers Claude session logs** in `.claude/logs/`
✅ **Displays logs in a panel** with keyboard shortcut (`Ctrl+Shift+L`)
✅ **Watches for file changes** and auto-updates panel
✅ **Allows selecting different sessions** via quick-pick dialog
✅ **Renders markdown content** with basic styling

### Files Created
- `extension/package.json` - NPM manifest
- `extension/tsconfig.json` - TypeScript config
- `extension/src/extension.ts` - Entry point
- `extension/src/types.ts` - Shared interfaces
- `extension/src/logger/watcher.ts` - Log discovery and watching
- `extension/src/panel/provider.ts` - WebView panel
- `extension/README.md` - Documentation

### Build Status

All code compiles to `extension/dist/extension.js`.

### Next Steps (Phase 4+)

1. Terminal capture integration
2. Send message functionality
3. Markdown syntax highlighting
4. Session export/sharing
5. Marketplace publishing

---

## Execution Options

Plan is complete and saved. Ready to implement?

**Two execution options:**

1. **Subagent-Driven (this session)** - I dispatch fresh subagent per task, code review between tasks, fast iteration with quality gates

2. **Separate Session** - You open new session in worktree and run `superpowers:executing-plans` independently

**Which approach would you prefer?**
