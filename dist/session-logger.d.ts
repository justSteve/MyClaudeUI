/**
 * Session Logger for Claude Code
 * Writes real-time markdown logs of conversations
 */
interface LogEntry {
    role: 'user' | 'assistant' | 'system';
    content: string;
    timestamp?: Date;
    metadata?: {
        tokens?: number;
        model?: string;
        command?: string;
        exitCode?: number;
    };
}
interface SessionConfig {
    projectRoot: string;
    projectName: string;
    description?: string;
    sessionId?: string;
}
export declare class SessionLogger {
    private logFilePath;
    private sessionStartTime;
    private config;
    constructor(config: SessionConfig);
    /**
     * Create log file path following convention:
     * .claude/logs/YYYY-MM/project/YYYY-MM-DD-HHMM-description.md
     */
    private createLogFilePath;
    /**
     * Sanitize filename to remove invalid characters
     */
    private sanitizeFilename;
    /**
     * Initialize session file with metadata header
     */
    private initializeSession;
    /**
     * Log a user message
     */
    logUser(content: string, timestamp?: Date): void;
    /**
     * Log an assistant message
     */
    logAssistant(content: string, metadata?: LogEntry['metadata'], timestamp?: Date): void;
    /**
     * Log a system event (command execution, tool use, etc.)
     */
    logSystem(content: string, metadata?: LogEntry['metadata'], timestamp?: Date): void;
    /**
     * Write a log entry to the file
     */
    private logEntry;
    /**
     * Get the path to the current log file
     */
    getLogPath(): string;
    /**
     * Close the session and write footer
     */
    close(): void;
}
/**
 * Simple usage example
 */
export declare function createSessionLogger(projectRoot: string, projectName: string, description?: string): SessionLogger;
export {};
//# sourceMappingURL=session-logger.d.ts.map