/**
 * Log Viewer for Claude Code
 * Real-time markdown log viewer with file watching and terminal rendering
 */

import * as fs from 'fs'
import * as path from 'path'
import * as readline from 'readline'
import { watch } from 'chokidar'
import { marked } from 'marked'

// @ts-ignore - marked-terminal doesn't have proper type definitions
import { terminal } from 'marked-terminal'

// Configure marked for terminal output
marked.setOptions({
  renderer: terminal({
    showHeadings: true,
    showLinks: true
  })
})

interface ViewerConfig {
  logFilePath: string
  autoScroll?: boolean
  renderDelay?: number
}

/**
 * Terminal control sequences
 */
const ANSI = {
  CLEAR_SCREEN: '\x1B[2J',
  CURSOR_HOME: '\x1B[H',
  HIDE_CURSOR: '\x1B[?25l',
  SHOW_CURSOR: '\x1B[?25h',
  CLEAR_LINE: '\x1B[2K'
}

export class LogViewer {
  private config: ViewerConfig
  private fileWatcher: any
  private lastContent: string = ''
  private scrollOffset: number = 0
  private isWatching: boolean = false
  private renderPending: boolean = false
  private renderDelay: NodeJS.Timeout | null = null

  constructor(config: ViewerConfig) {
    this.config = {
      autoScroll: true,
      renderDelay: 100,
      ...config
    }

    this.setupKeyboardHandling()
  }

  /**
   * Start watching and displaying the log file
   */
  async start(): Promise<void> {
    if (this.isWatching) {
      console.error('Viewer is already running')
      return
    }

    this.isWatching = true

    // Check if file exists
    if (!fs.existsSync(this.config.logFilePath)) {
      console.error(`Log file not found: ${this.config.logFilePath}`)
      this.isWatching = false
      return
    }

    // Clear screen and display initial content
    this.renderLogFile()

    // Set up file watcher
    this.fileWatcher = watch(this.config.logFilePath, {
      persistent: true,
      ignoreInitial: true,
      awaitWriteFinish: {
        stabilityThreshold: 50,
        pollInterval: 100
      }
    })

    this.fileWatcher.on('change', () => {
      this.scheduleRender()
    })

    // Show cursor and status
    process.stdout.write(ANSI.SHOW_CURSOR)
    this.displayStatus()

    // Keep process alive
    await new Promise(() => {})
  }

  /**
   * Schedule a render with debouncing to avoid too many renders
   */
  private scheduleRender(): void {
    if (this.renderDelay) {
      if (this.renderPending) {
        return
      }

      this.renderPending = true

      if (this.renderDelay) {
        clearTimeout(this.renderDelay)
      }

      this.renderDelay = setTimeout(() => {
        this.renderLogFile()
        this.renderPending = false
      }, this.config.renderDelay)
    }
  }

  /**
   * Render the log file to terminal
   */
  private renderLogFile(): void {
    try {
      const content = fs.readFileSync(this.config.logFilePath, 'utf-8')

      // Only re-render if content changed
      if (content === this.lastContent) {
        return
      }

      this.lastContent = content

      // Clear screen
      process.stdout.write(ANSI.CLEAR_SCREEN + ANSI.CURSOR_HOME)

      // Get terminal dimensions
      const terminalHeight = process.stdout.rows || 24
      const usableHeight = terminalHeight - 3 // Reserve 3 lines for status

      // Split content into lines
      const lines = content.split('\n')

      // Calculate visible range
      let startLine = 0
      if (this.config.autoScroll) {
        // Auto-scroll to show last lines
        this.scrollOffset = Math.max(0, lines.length - usableHeight)
        startLine = this.scrollOffset
      } else {
        startLine = this.scrollOffset
      }

      const endLine = Math.min(startLine + usableHeight, lines.length)

      // Render markdown
      const visibleContent = lines.slice(startLine, endLine).join('\n')
      const rendered = marked.parse(visibleContent) as string

      process.stdout.write(rendered)

      // Display status bar
      this.displayStatus()
    } catch (error) {
      console.error('Error rendering log file:', error)
    }
  }

  /**
   * Display status bar at bottom of screen
   */
  private displayStatus(): void {
    const lines = this.lastContent.split('\n').length
    const scrollPercentage =
      lines > 0
        ? Math.round(((this.scrollOffset + (process.stdout.rows || 24)) / lines) * 100)
        : 100

    let status = `[${this.config.logFilePath}] Lines: ${lines} | Scroll: ${scrollPercentage}% | Commands: (q)uit (r)eload (↑↓)scroll (a)uto-scroll`

    // Truncate if too long
    const terminalWidth = process.stdout.columns || 80
    if (status.length > terminalWidth) {
      status = status.substring(0, terminalWidth - 3) + '...'
    }

    process.stdout.write('\n' + ANSI.CLEAR_LINE + '\r')
    process.stdout.write('\x1B[7m' + status + '\x1B[0m') // Inverse video for status bar
  }

  /**
   * Set up keyboard event handling
   */
  private setupKeyboardHandling(): void {
    const stdin = process.stdin

    // Set raw mode to capture individual key presses
    if (stdin.isTTY) {
      stdin.setRawMode(true)
    }

    stdin.on('data', (key: Buffer) => {
      const char = key.toString()

      switch (char) {
        case 'q':
        case 'Q':
          this.stop()
          break

        case 'r':
        case 'R':
          this.renderLogFile()
          break

        case 'a':
        case 'A':
          this.config.autoScroll = !this.config.autoScroll
          this.renderLogFile()
          break

        // Arrow keys - up
        case '\x1B': {
          // Escape sequence
          const next1 = key[1]
          const next2 = key[2]

          if (next1 === 0x5b) {
            // CSI sequence
            if (next2 === 0x41) {
              // Up arrow
              this.scrollOffset = Math.max(0, this.scrollOffset - 3)
              this.config.autoScroll = false
              this.renderLogFile()
            } else if (next2 === 0x42) {
              // Down arrow
              const lines = this.lastContent.split('\n').length
              const terminalHeight = process.stdout.rows || 24
              const maxScroll = Math.max(0, lines - terminalHeight + 3)
              this.scrollOffset = Math.min(maxScroll, this.scrollOffset + 3)
              this.config.autoScroll = false
              this.renderLogFile()
            }
          }
          break
        }
      }
    })
  }

  /**
   * Stop the viewer and clean up
   */
  stop(): void {
    if (!this.isWatching) {
      return
    }

    this.isWatching = false

    // Clean up file watcher
    if (this.fileWatcher) {
      this.fileWatcher.close()
    }

    // Clean up render timeout
    if (this.renderDelay) {
      clearTimeout(this.renderDelay)
    }

    // Clean up keyboard handling
    const stdin = process.stdin
    if (stdin.isTTY) {
      stdin.setRawMode(false)
    }

    // Show cursor and exit message
    process.stdout.write(ANSI.SHOW_CURSOR)
    console.log('\nLog viewer closed.')

    process.exit(0)
  }
}

/**
 * Create and start a log viewer
 */
export async function startLogViewer(logFilePath: string): Promise<void> {
  const viewer = new LogViewer({
    logFilePath,
    autoScroll: true,
    renderDelay: 100
  })

  await viewer.start()
}

/**
 * Command-line entry point
 */
if (require.main === module) {
  const logFilePath = process.argv[2]

  if (!logFilePath) {
    console.error(
      'Usage: ts-node src/log-viewer.ts <log-file-path>\n' +
        'Example: ts-node src/log-viewer.ts .claude/logs/2025-10/buildClaudeUI/2025-10-27-1522-session.md'
    )
    process.exit(1)
  }

  startLogViewer(logFilePath).catch((error) => {
    console.error('Error starting log viewer:', error)
    process.exit(1)
  })
}
