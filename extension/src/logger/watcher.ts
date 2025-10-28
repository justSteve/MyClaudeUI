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
