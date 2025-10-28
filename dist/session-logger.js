"use strict";
/**
 * Session Logger for Claude Code
 * Writes real-time markdown logs of conversations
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
exports.SessionLogger = void 0;
exports.createSessionLogger = createSessionLogger;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
class SessionLogger {
    constructor(config) {
        this.config = config;
        this.sessionStartTime = new Date();
        this.logFilePath = this.createLogFilePath();
        this.initializeSession();
    }
    /**
     * Create log file path following convention:
     * .claude/logs/YYYY-MM/project/YYYY-MM-DD-HHMM-description.md
     */
    createLogFilePath() {
        const now = this.sessionStartTime;
        const yearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        const dateTime = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
        const description = this.config.description
            ? this.sanitizeFilename(this.config.description)
            : 'session';
        const logsDir = path.join(this.config.projectRoot, '.claude', 'logs', yearMonth, this.config.projectName);
        // Ensure directory exists
        fs.mkdirSync(logsDir, { recursive: true });
        return path.join(logsDir, `${dateTime}-${description}.md`);
    }
    /**
     * Sanitize filename to remove invalid characters
     */
    sanitizeFilename(name) {
        return name
            .toLowerCase()
            .replace(/[^a-z0-9-]/g, '-')
            .replace(/-+/g, '-')
            .substring(0, 50);
    }
    /**
     * Initialize session file with metadata header
     */
    initializeSession() {
        const header = `---
session_id: ${this.config.sessionId || 'manual'}
started: ${this.sessionStartTime.toISOString()}
project: ${this.config.projectName}
topic: "${this.config.description || 'Development session'}"
---

# Session Log - ${this.config.projectName}

**Started:** ${this.sessionStartTime.toLocaleString()}

---

`;
        fs.writeFileSync(this.logFilePath, header, 'utf-8');
    }
    /**
     * Log a user message
     */
    logUser(content, timestamp) {
        this.logEntry({
            role: 'user',
            content,
            timestamp
        });
    }
    /**
     * Log an assistant message
     */
    logAssistant(content, metadata, timestamp) {
        this.logEntry({
            role: 'assistant',
            content,
            timestamp,
            metadata
        });
    }
    /**
     * Log a system event (command execution, tool use, etc.)
     */
    logSystem(content, metadata, timestamp) {
        this.logEntry({
            role: 'system',
            content,
            timestamp,
            metadata
        });
    }
    /**
     * Write a log entry to the file
     */
    logEntry(entry) {
        const timestamp = entry.timestamp || new Date();
        const timeStr = timestamp.toLocaleTimeString('en-US', { hour12: false });
        let markdown = '';
        switch (entry.role) {
            case 'user':
                markdown = `## User\n[${timeStr}]\n\n${entry.content}\n\n`;
                break;
            case 'assistant':
                const metaStr = entry.metadata ? ` [tokens: ${entry.metadata.tokens || 'N/A'}]` : '';
                markdown = `## Claude\n[${timeStr}]${metaStr}\n\n${entry.content}\n\n`;
                break;
            case 'system':
                const sysMetaStr = entry.metadata
                    ? ` [command: ${entry.metadata.command}] [exit_code: ${entry.metadata.exitCode}]`
                    : '';
                markdown = `## System\n[${timeStr}]${sysMetaStr}\n\n${entry.content}\n\n`;
                break;
        }
        // Append to file
        fs.appendFileSync(this.logFilePath, markdown, 'utf-8');
    }
    /**
     * Get the path to the current log file
     */
    getLogPath() {
        return this.logFilePath;
    }
    /**
     * Close the session and write footer
     */
    close() {
        const endTime = new Date();
        const duration = Math.round((endTime.getTime() - this.sessionStartTime.getTime()) / 1000);
        const footer = `
---

**Session ended:** ${endTime.toLocaleString()}
**Duration:** ${duration}s

`;
        fs.appendFileSync(this.logFilePath, footer, 'utf-8');
    }
}
exports.SessionLogger = SessionLogger;
/**
 * Simple usage example
 */
function createSessionLogger(projectRoot, projectName, description) {
    return new SessionLogger({
        projectRoot,
        projectName,
        description
    });
}
//# sourceMappingURL=session-logger.js.map