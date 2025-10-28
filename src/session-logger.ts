/**
 * Session Logger for Claude Code
 * Writes real-time markdown logs of conversations
 */

import * as fs from 'fs'
import * as path from 'path'

interface LogEntry {
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp?: Date
  metadata?: {
    tokens?: number
    model?: string
    command?: string
    exitCode?: number
  }
}

interface SessionConfig {
  projectRoot: string
  projectName: string
  description?: string
  sessionId?: string
}

export class SessionLogger {
  private logFilePath: string
  private sessionStartTime: Date
  private config: SessionConfig

  constructor(config: SessionConfig) {
    this.config = config
    this.sessionStartTime = new Date()
    this.logFilePath = this.createLogFilePath()
    this.initializeSession()
  }

  /**
   * Create log file path following convention:
   * .claude/logs/YYYY-MM/project/YYYY-MM-DD-HHMM-description.md
   */
  private createLogFilePath(): string {
    const now = this.sessionStartTime
    const yearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
    const dateTime = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`

    const description = this.config.description
      ? this.sanitizeFilename(this.config.description)
      : 'session'

    const logsDir = path.join(
      this.config.projectRoot,
      '.claude',
      'logs',
      yearMonth,
      this.config.projectName
    )

    // Ensure directory exists
    fs.mkdirSync(logsDir, { recursive: true })

    return path.join(logsDir, `${dateTime}-${description}.md`)
  }

  /**
   * Sanitize filename to remove invalid characters
   */
  private sanitizeFilename(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '-')
      .replace(/-+/g, '-')
      .substring(0, 50)
  }

  /**
   * Initialize session file with metadata header
   */
  private initializeSession(): void {
    const header = `---
session_id: ${this.config.sessionId || 'manual'}
started: ${this.sessionStartTime.toISOString()}
project: ${this.config.projectName}
topic: "${this.config.description || 'Development session'}"
---

# Session Log - ${this.config.projectName}

**Started:** ${this.sessionStartTime.toLocaleString()}

---

`
    fs.writeFileSync(this.logFilePath, header, 'utf-8')
  }

  /**
   * Log a user message
   */
  logUser(content: string, timestamp?: Date): void {
    this.logEntry({
      role: 'user',
      content,
      timestamp
    })
  }

  /**
   * Log an assistant message
   */
  logAssistant(content: string, metadata?: LogEntry['metadata'], timestamp?: Date): void {
    this.logEntry({
      role: 'assistant',
      content,
      timestamp,
      metadata
    })
  }

  /**
   * Log a system event (command execution, tool use, etc.)
   */
  logSystem(content: string, metadata?: LogEntry['metadata'], timestamp?: Date): void {
    this.logEntry({
      role: 'system',
      content,
      timestamp,
      metadata
    })
  }

  /**
   * Write a log entry to the file
   */
  private logEntry(entry: LogEntry): void {
    const timestamp = entry.timestamp || new Date()
    const timeStr = timestamp.toLocaleTimeString('en-US', { hour12: false })

    let markdown = ''

    switch (entry.role) {
      case 'user':
        markdown = `## User\n[${timeStr}]\n\n${entry.content}\n\n`
        break

      case 'assistant':
        const metaStr = entry.metadata ? ` [tokens: ${entry.metadata.tokens || 'N/A'}]` : ''
        markdown = `## Claude\n[${timeStr}]${metaStr}\n\n${entry.content}\n\n`
        break

      case 'system':
        const sysMetaStr = entry.metadata
          ? ` [command: ${entry.metadata.command}] [exit_code: ${entry.metadata.exitCode}]`
          : ''
        markdown = `## System\n[${timeStr}]${sysMetaStr}\n\n${entry.content}\n\n`
        break
    }

    // Append to file
    fs.appendFileSync(this.logFilePath, markdown, 'utf-8')
  }

  /**
   * Get the path to the current log file
   */
  getLogPath(): string {
    return this.logFilePath
  }

  /**
   * Close the session and write footer
   */
  close(): void {
    const endTime = new Date()
    const duration = Math.round((endTime.getTime() - this.sessionStartTime.getTime()) / 1000)

    const footer = `
---

**Session ended:** ${endTime.toLocaleString()}
**Duration:** ${duration}s

`
    fs.appendFileSync(this.logFilePath, footer, 'utf-8')
  }
}

/**
 * Simple usage example
 */
export function createSessionLogger(
  projectRoot: string,
  projectName: string,
  description?: string
): SessionLogger {
  return new SessionLogger({
    projectRoot,
    projectName,
    description
  })
}
