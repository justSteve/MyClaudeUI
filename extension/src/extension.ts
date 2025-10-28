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
