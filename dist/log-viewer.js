"use strict";
/**
 * Log Viewer for Claude Code
 * Real-time markdown log viewer with file watching and terminal rendering
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.LogViewer = void 0;
exports.startLogViewer = startLogViewer;
const fs = __importStar(require("fs"));
const chokidar_1 = require("chokidar");
const marked_1 = require("marked");
// @ts-ignore - marked-terminal doesn't have proper type definitions
const marked_terminal_1 = require("marked-terminal");
// Configure marked for terminal output
marked_1.marked.setOptions({
    renderer: (0, marked_terminal_1.terminal)({
        showHeadings: true,
        showLinks: true
    })
});
/**
 * Terminal control sequences
 */
const ANSI = {
    CLEAR_SCREEN: '\x1B[2J',
    CURSOR_HOME: '\x1B[H',
    HIDE_CURSOR: '\x1B[?25l',
    SHOW_CURSOR: '\x1B[?25h',
    CLEAR_LINE: '\x1B[2K'
};
class LogViewer {
    constructor(config) {
        this.lastContent = '';
        this.scrollOffset = 0;
        this.isWatching = false;
        this.renderPending = false;
        this.renderDelay = null;
        this.config = {
            autoScroll: true,
            renderDelay: 100,
            ...config
        };
        this.setupKeyboardHandling();
    }
    /**
     * Start watching and displaying the log file
     */
    async start() {
        if (this.isWatching) {
            console.error('Viewer is already running');
            return;
        }
        this.isWatching = true;
        // Check if file exists
        if (!fs.existsSync(this.config.logFilePath)) {
            console.error(`Log file not found: ${this.config.logFilePath}`);
            this.isWatching = false;
            return;
        }
        // Clear screen and display initial content
        this.renderLogFile();
        // Set up file watcher
        this.fileWatcher = (0, chokidar_1.watch)(this.config.logFilePath, {
            persistent: true,
            ignoreInitial: true,
            awaitWriteFinish: {
                stabilityThreshold: 50,
                pollInterval: 100
            }
        });
        this.fileWatcher.on('change', () => {
            this.scheduleRender();
        });
        // Show cursor and status
        process.stdout.write(ANSI.SHOW_CURSOR);
        this.displayStatus();
        // Keep process alive
        await new Promise(() => { });
    }
    /**
     * Schedule a render with debouncing to avoid too many renders
     */
    scheduleRender() {
        if (this.renderDelay) {
            if (this.renderPending) {
                return;
            }
            this.renderPending = true;
            if (this.renderDelay) {
                clearTimeout(this.renderDelay);
            }
            this.renderDelay = setTimeout(() => {
                this.renderLogFile();
                this.renderPending = false;
            }, this.config.renderDelay);
        }
    }
    /**
     * Render the log file to terminal
     */
    renderLogFile() {
        try {
            const content = fs.readFileSync(this.config.logFilePath, 'utf-8');
            // Only re-render if content changed
            if (content === this.lastContent) {
                return;
            }
            this.lastContent = content;
            // Clear screen
            process.stdout.write(ANSI.CLEAR_SCREEN + ANSI.CURSOR_HOME);
            // Get terminal dimensions
            const terminalHeight = process.stdout.rows || 24;
            const usableHeight = terminalHeight - 3; // Reserve 3 lines for status
            // Split content into lines
            const lines = content.split('\n');
            // Calculate visible range
            let startLine = 0;
            if (this.config.autoScroll) {
                // Auto-scroll to show last lines
                this.scrollOffset = Math.max(0, lines.length - usableHeight);
                startLine = this.scrollOffset;
            }
            else {
                startLine = this.scrollOffset;
            }
            const endLine = Math.min(startLine + usableHeight, lines.length);
            // Render markdown
            const visibleContent = lines.slice(startLine, endLine).join('\n');
            const rendered = marked_1.marked.parse(visibleContent);
            process.stdout.write(rendered);
            // Display status bar
            this.displayStatus();
        }
        catch (error) {
            console.error('Error rendering log file:', error);
        }
    }
    /**
     * Display status bar at bottom of screen
     */
    displayStatus() {
        const lines = this.lastContent.split('\n').length;
        const scrollPercentage = lines > 0
            ? Math.round(((this.scrollOffset + (process.stdout.rows || 24)) / lines) * 100)
            : 100;
        let status = `[${this.config.logFilePath}] Lines: ${lines} | Scroll: ${scrollPercentage}% | Commands: (q)uit (r)eload (↑↓)scroll (a)uto-scroll`;
        // Truncate if too long
        const terminalWidth = process.stdout.columns || 80;
        if (status.length > terminalWidth) {
            status = status.substring(0, terminalWidth - 3) + '...';
        }
        process.stdout.write('\n' + ANSI.CLEAR_LINE + '\r');
        process.stdout.write('\x1B[7m' + status + '\x1B[0m'); // Inverse video for status bar
    }
    /**
     * Set up keyboard event handling
     */
    setupKeyboardHandling() {
        const stdin = process.stdin;
        // Set raw mode to capture individual key presses
        if (stdin.isTTY) {
            stdin.setRawMode(true);
        }
        stdin.on('data', (key) => {
            const char = key.toString();
            switch (char) {
                case 'q':
                case 'Q':
                    this.stop();
                    break;
                case 'r':
                case 'R':
                    this.renderLogFile();
                    break;
                case 'a':
                case 'A':
                    this.config.autoScroll = !this.config.autoScroll;
                    this.renderLogFile();
                    break;
                // Arrow keys - up
                case '\x1B': {
                    // Escape sequence
                    const next1 = key[1];
                    const next2 = key[2];
                    if (next1 === 0x5b) {
                        // CSI sequence
                        if (next2 === 0x41) {
                            // Up arrow
                            this.scrollOffset = Math.max(0, this.scrollOffset - 3);
                            this.config.autoScroll = false;
                            this.renderLogFile();
                        }
                        else if (next2 === 0x42) {
                            // Down arrow
                            const lines = this.lastContent.split('\n').length;
                            const terminalHeight = process.stdout.rows || 24;
                            const maxScroll = Math.max(0, lines - terminalHeight + 3);
                            this.scrollOffset = Math.min(maxScroll, this.scrollOffset + 3);
                            this.config.autoScroll = false;
                            this.renderLogFile();
                        }
                    }
                    break;
                }
            }
        });
    }
    /**
     * Stop the viewer and clean up
     */
    stop() {
        if (!this.isWatching) {
            return;
        }
        this.isWatching = false;
        // Clean up file watcher
        if (this.fileWatcher) {
            this.fileWatcher.close();
        }
        // Clean up render timeout
        if (this.renderDelay) {
            clearTimeout(this.renderDelay);
        }
        // Clean up keyboard handling
        const stdin = process.stdin;
        if (stdin.isTTY) {
            stdin.setRawMode(false);
        }
        // Show cursor and exit message
        process.stdout.write(ANSI.SHOW_CURSOR);
        console.log('\nLog viewer closed.');
        process.exit(0);
    }
}
exports.LogViewer = LogViewer;
/**
 * Create and start a log viewer
 */
async function startLogViewer(logFilePath) {
    const viewer = new LogViewer({
        logFilePath,
        autoScroll: true,
        renderDelay: 100
    });
    await viewer.start();
}
/**
 * Command-line entry point
 */
if (require.main === module) {
    const logFilePath = process.argv[2];
    if (!logFilePath) {
        console.error('Usage: ts-node src/log-viewer.ts <log-file-path>\n' +
            'Example: ts-node src/log-viewer.ts .claude/logs/2025-10/buildClaudeUI/2025-10-27-1522-session.md');
        process.exit(1);
    }
    startLogViewer(logFilePath).catch((error) => {
        console.error('Error starting log viewer:', error);
        process.exit(1);
    });
}
//# sourceMappingURL=log-viewer.js.map