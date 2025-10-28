/**
 * Log Viewer for Claude Code
 * Real-time markdown log viewer with file watching and terminal rendering
 */
interface ViewerConfig {
    logFilePath: string;
    autoScroll?: boolean;
    renderDelay?: number;
}
export declare class LogViewer {
    private config;
    private fileWatcher;
    private lastContent;
    private scrollOffset;
    private isWatching;
    private renderPending;
    private renderDelay;
    constructor(config: ViewerConfig);
    /**
     * Start watching and displaying the log file
     */
    start(): Promise<void>;
    /**
     * Schedule a render with debouncing to avoid too many renders
     */
    private scheduleRender;
    /**
     * Render the log file to terminal
     */
    private renderLogFile;
    /**
     * Display status bar at bottom of screen
     */
    private displayStatus;
    /**
     * Set up keyboard event handling
     */
    private setupKeyboardHandling;
    /**
     * Stop the viewer and clean up
     */
    stop(): void;
}
/**
 * Create and start a log viewer
 */
export declare function startLogViewer(logFilePath: string): Promise<void>;
export {};
//# sourceMappingURL=log-viewer.d.ts.map