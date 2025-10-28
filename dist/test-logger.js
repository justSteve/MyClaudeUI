#!/usr/bin/env ts-node
"use strict";
/**
 * Test/Demo script for SessionLogger
 * Simulates a Claude Code session with logging
 */
Object.defineProperty(exports, "__esModule", { value: true });
const session_logger_1 = require("./session-logger");
function demo() {
    console.log('🔍 Session Logger Demo');
    console.log('=======================\n');
    // Create a logger for this session
    const logger = (0, session_logger_1.createSessionLogger)('/root/projects/buildClaudeUI', 'buildClaudeUI', 'session-logger-demo');
    console.log(`📝 Log file created at:\n   ${logger.getLogPath()}\n`);
    // Simulate a conversation
    console.log('Simulating session...\n');
    // User asks a question
    logger.logUser('I need help implementing a markdown viewport for Claude Code sessions.');
    // Simulate a small delay
    setTimeout(() => { }, 100);
    // Assistant responds
    logger.logAssistant(`I'll help you implement a markdown viewport! Let's start by creating a session logger that writes to \`.claude/logs/\`.

Here's the approach:

1. Create a logger module
2. Write markdown formatted messages
3. Include metadata like timestamps and tokens

Let me create the implementation...`, { tokens: 150, model: 'claude-sonnet-4-5' });
    // System logs a command execution
    logger.logSystem('```bash\nmkdir -p .claude/logs/2025-10/buildClaudeUI\n```\n\nOutput: Directory created successfully', { command: 'mkdir', exitCode: 0 });
    // User follows up
    logger.logUser('Great! Can you also add a file watcher?');
    // Assistant continues
    logger.logAssistant(`Absolutely! We can add a file watcher using Node.js \`fs.watch()\` or \`chokidar\` for more reliability.

This will enable **real-time updates** like the claude-viewer project does.

**Benefits:**
- Automatic refresh when log updates
- No manual reload needed
- Smooth UX for viewing long sessions`, { tokens: 120 });
    // Close the session
    logger.close();
    console.log('✅ Demo complete!\n');
    console.log('View the log file:');
    console.log(`   cat "${logger.getLogPath()}"`);
}
// Run demo
demo();
//# sourceMappingURL=test-logger.js.map