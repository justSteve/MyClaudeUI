# Implementation Methodology

**Date:** 2025-10-24
**Type:** Development Process Guide
**Status:** Active

## Purpose

This document defines the implementation approach for Claude Code features, balancing reliability against cost while maintaining operational excellence. It serves as a reference for development sessions and establishes expectations for code quality, testing, and delivery.

## Core Philosophy

### Implementation Priorities

1. **Pragmatic Reliability**
   - Make it work correctly first, optimize later
   - Fail fast with clear error messages
   - Validate inputs at boundaries, trust internally
   - Log enough to debug production, not so much it's noise

2. **Cost-Effective Architecture**
   - Use boring, proven tech (Node.js stdlib > fancy libraries)
   - Start simple, refactor when complexity is earned
   - Avoid premature abstractions (YAGNI - You Aren't Gonna Need It)
   - Delete code aggressively

3. **Testability Over Test Coverage**
   - Test critical paths and edge cases, not every line
   - Integration tests > unit tests for I/O-heavy code
   - Use tests as documentation of intent
   - Mock sparingly (real behavior > test complexity)

4. **Operational Excellence**
   - Errors should tell you what to do next
   - Logs should tell you what happened and why
   - Crashes should preserve user data
   - Degrade gracefully when dependencies fail

## Technology Stack Preferences

### Primary Stack
- **Language:** TypeScript (aligns with user preference and Claude Code ecosystem)
- **Runtime:** Node.js (native WebSocket, excellent tooling, fast startup)
- **Testing:** Vitest (fast, modern, TypeScript-first)
- **Build:** esbuild via tsup (blazing fast, zero config)

### Key Libraries (Minimal Dependencies)
- **Terminal Integration:** `node-pty` (proven in VS Code)
- **WebSocket:** `ws` or native Node.js (mature, well-maintained)
- **Configuration:** YAML parsing with validation
- **Logging:** Structured logging (custom or lightweight library)

### Technology Rationale
- Prefer Node.js stdlib over dependencies
- Choose libraries with:
  - Active maintenance
  - Used in production at scale (VS Code, etc.)
  - Clear documentation
  - Minimal sub-dependencies

## Project Structure

```
project-root/
├── packages/
│   ├── server/           # Core server process
│   │   ├── src/
│   │   │   ├── main.ts              # Entry point, lifecycle
│   │   │   ├── server.ts            # WebSocket server
│   │   │   ├── session/             # Session management
│   │   │   │   ├── manager.ts
│   │   │   │   └── state.ts
│   │   │   ├── capture/             # Terminal capture
│   │   │   │   ├── pty-monitor.ts
│   │   │   │   ├── buffer.ts
│   │   │   │   └── parser.ts
│   │   │   ├── protocol/            # Message handling
│   │   │   │   ├── handler.ts
│   │   │   │   └── types.ts
│   │   │   ├── logger/              # Session logging
│   │   │   │   ├── writer.ts
│   │   │   │   └── formatter.ts
│   │   │   └── utils/
│   │   │       ├── config.ts
│   │   │       ├── errors.ts
│   │   │       └── logging.ts
│   │   ├── tests/
│   │   │   ├── integration/
│   │   │   └── unit/
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   └── vscode-extension/ # IDE integration (later phases)
│       └── ...
│
├── docs/                 # Design documents
├── package.json          # Root workspace config
└── README.md
```

## Development Approach

### Phased Implementation

**Phase 1: Core Server**

1. Scaffold + Config (30 min)
   * Project setup with TypeScript, Vitest
   * Configuration loading system
   * Basic logging infrastructure
   * Smoke test: server starts and stops

2. Session Management (2-3 hours)
   * Session state model
   * Basic lifecycle (create, persist, restore)
   * File-based session logs (markdown)
   * Tests: create session, write message, persist, restore

3. Protocol + WebSocket (2-3 hours)
   * WebSocket server setup
   * JSON message parsing
   * Basic request/response
   * Connection management
   * Tests: connect, send message, receive response, disconnect

4. PTY Integration (3-4 hours)
   * `node-pty` integration
   * Ring buffer for command outputs
   * Command boundary detection (simple first)
   * Tests: capture command output, parse metadata

5. Capture System (2-3 hours)
   * Hotkey detection via terminal input
   * Buffer extraction on trigger
   * Send via protocol
   * Tests: trigger capture, format message

6. Integration Testing (2 hours)
   * End-to-end: start server, connect, capture, log
   * Error scenarios: crash recovery, bad input
   * Manual testing with real terminal

### What to Defer

* VS Code extension (separate phase)
* Auto-capture patterns (start with manual only)
* Advanced command boundary detection (heuristics later)
* Performance optimization (profile first)
* Multi-client master election (start single-client)

## Testing Strategy

### Unit Tests (Critical Logic Only)
Focus on business logic that's independent of I/O:
- Configuration parsing and validation
- Command boundary detection algorithms
- Message formatting and parsing
- Session state transitions
- Error handling paths

### Integration Tests (Primary Focus)
Test components working together with real I/O:
- Server startup/shutdown
- Client connect/disconnect
- Full capture flow
- Session log writing
- Crash recovery
- Port conflict resolution

### Manual Testing (Continuous)
Real-world usage during development:
- Real terminal interaction
- Various shells (bash, zsh, fish if available)
- Stress testing (rapid captures, large outputs)
- Edge cases discovered during use

### Test Environment
- All tests run locally with `npm test`
- Integration tests spin up actual server instances
- Use temp directories for file operations
- Clean up after each test
- Fast feedback loop (<10 seconds for full suite initially)

## Error Handling

### Three-Tier Strategy

**1. Expected Errors (User-Facing, Recoverable)**
```typescript
throw new UserError('Port 7669 in use', {
  code: 'PORT_IN_USE',
  suggestion: 'Use --port flag or stop other process',
  recoverable: true
});
```

**2. Unexpected Errors (Bugs, Handle Gracefully)**
```typescript
try {
  // risky operation
} catch (err) {
  logger.error('Unexpected error in capture', { err, context });
  return Result.failure('Capture failed, try manual copy');
}
```

**3. Fatal Errors (Crash with Dignity)**
```typescript
process.on('uncaughtException', (err) => {
  logger.fatal('Unhandled exception, shutting down', err);
  gracefulShutdown();
  process.exit(1);
});
```

### Error Message Quality
- **What happened:** Clear description
- **Why it matters:** Impact on user
- **What to do:** Actionable next step
- **Context:** Relevant details for debugging

**Example:**
```
Error: Failed to start Claude Code server

Reason: Port 7669 is already in use by another process

Solution: Either stop the other process or use:
  claude --port 7670

Details: PID 12345 is using port 7669
```

## Logging

### Structured Logging with Context

```typescript
logger.info('Session started', {
  session_id: '...',
  project: 'buildClaudeUI',
  client_type: 'terminal'
});

logger.warn('Large output truncated', {
  size_bytes: 12000000,
  threshold_bytes: 10000000,
  action: 'streamed_to_file'
});

logger.error('Capture failed', {
  error: err.message,
  terminal_id: 'xyz',
  recoverable: true
});
```

### Log Levels
- `debug` - Internal state (off by default, enable for troubleshooting)
- `info` - Normal operations (session start, capture, etc.)
- `warn` - Recoverable issues (truncation, retries, degraded mode)
- `error` - Failed operations with context
- `fatal` - Crashing (last words before exit)

### Logging Principles
- Log at decision points, not in loops
- Include context for debugging (IDs, values, state)
- Structured data, not just strings
- Don't log sensitive data (tokens, passwords)
- Log enough to reconstruct what happened

## Quality Standards

### "Obvious Bugs" - Must Fix Before Showing

**Will Catch:**
- Crashes on happy path
- Memory leaks (unbounded buffers, unclosed handles)
- Unhandled promise rejections
- Race conditions in critical paths (session state)
- Security issues (path traversal, command injection)
- Silent failures (errors without logs)
- Data loss scenarios

**Will Accept Temporarily:**
- Edge cases in command boundary detection (refine iteratively)
- Performance not optimized (profile later)
- Missing error messages for rare scenarios
- Test coverage gaps in non-critical code
- Platform-specific quirks (handle as discovered)

### Code Review Checklist (Self-Review)

Before showing code:
- [ ] Does it work end-to-end on happy path?
- [ ] Does it handle expected errors gracefully?
- [ ] Are logs sufficient to debug issues?
- [ ] Are tests passing?
- [ ] Is configuration documented?
- [ ] Are error messages actionable?
- [ ] Is sensitive data protected?
- [ ] Can I explain architectural decisions?

## Cost vs Reliability Balance

### Where to Spend Time (High Value)
- Core data flow correctness (capture → log)
- Error recovery (crash, disconnect, data loss)
- User-facing errors clear and actionable
- Critical path testing
- Security boundaries

### Where to Be Frugal (Lower Value)
- Perfect abstraction layers (YAGNI until needed)
- Comprehensive unit tests (focus integration)
- Performance tuning (works first, fast later)
- Supporting every edge case day one
- Premature optimization

### Decision Framework

When deciding on complexity:
1. **Is this critical path?** (affects core functionality)
2. **Is this security boundary?** (handles external input)
3. **Is this user-facing?** (affects UX directly)
4. **Is this painful to change later?** (file formats, protocols)

If yes to any: invest in doing it right.
If no to all: simplest thing that works.

## Working Method

### Implementation Batches

1. **Implement in working increments**
   - Get something running end-to-end quickly
   - Test thoroughly before showing
   - Commit working code, not broken code

2. **Show working demos**
   - "Here's capture working with basic terminal"
   - Run tests in demonstration
   - Show errors being handled properly

3. **Ask for guidance on UX, not implementation**
   - "Should error message say X or Y?"
   - "Does this behavior make sense to you?"
   - Not "Which abstraction pattern should I use?"

4. **Self-correct bugs found during development**
   - If it crashes during testing, fix it
   - Won't show broken code
   - Will show tradeoffs being considered

### Delivery Expectations

**What to expect:**
- Working end-to-end functionality
- Passing tests
- Clear error handling
- Documented configuration
- Runnable demos

**What not to expect:**
- Perfect code
- 100% test coverage
- Performance optimization
- Every edge case handled
- Production-ready polish

## Clarifying Questions Framework

When starting new features, answer these:

### 1. Scope for "First Version"
**Question:** What's the minimal viable feature set?

**This Project Answer:** Core server with terminal capture only. VS Code extension deferred to Phase 2.

**Principle:** Ship working increments, not everything at once.

### 2. When to Show Progress
**Question:** Show code after each component or wait for end-to-end?

**Preferred Answer:** Wait until end-to-end works. Show working demo, not component soup.

**Principle:** Integration is where bugs hide. Show integrated, tested code.

### 3. External Dependencies
**Question:** Which libraries are acceptable? What's the bar?

**This Project Answer:** `node-pty` and `ws` are acceptable (mature, well-maintained, proven).

**Principle:** Each dependency is a liability. Must be:
- Actively maintained
- Battle-tested
- Solves hard problem (don't depend for easy things)

### 4. Project Organization
**Question:** Monorepo vs separate repos? When to split?

**Preferred Answer:** Start monorepo (simpler), split when pain is real.

**Principle:** Don't prematurely optimize project structure. Refactor when needed.

## YAGNI Principle

**YAGNI = "You Aren't Gonna Need It"**

Don't build features or abstractions until you actually need them, rather than because you think you *might* need them later.

### Example: YAGNI Approach (Preferred)

```typescript
// Simple, direct implementation
class SessionLogger {
  writeMessage(message: string) {
    fs.appendFileSync(this.logPath, message);
  }
}
```

### Example: Anti-YAGNI (Avoid)

```typescript
// Over-engineered "just in case"
interface LoggerBackend {
  write(data: LogEntry): Promise<void>;
}

class FileBackend implements LoggerBackend { ... }
class S3Backend implements LoggerBackend { ... }
class DatabaseBackend implements LoggerBackend { ... }

class SessionLogger {
  constructor(private backends: LoggerBackend[]) {}
  async writeMessage(message: string) {
    await Promise.all(
      this.backends.map(b => b.write(this.serialize(message)))
    );
  }
}
```

**Why avoid?** The second version adds complexity for "maybe we'll log to S3 someday" - but we don't need it now. Building it costs time and creates maintenance burden. If needed later, refactor then.

**The tradeoff:** Sometimes you guess wrong and have to refactor. But more often, you save time by not building things you never use.

### When to Break YAGNI

Build abstractions early when:
- **Interface is public/external** (hard to change later)
- **Multiple implementations exist today** (not theoretical)
- **Refactoring later is very expensive** (file formats, protocols)

Otherwise: simplest thing that works.

## User Preferences Integration

Per `.claude/.claude.md`:

### Coding Standards
- ✅ Prefer TypeScript over JavaScript or Python
- ✅ But don't avoid Python either (use right tool)
- ✅ Use MVC programming patterns where appropriate
- ✅ Write comprehensive error handling
- ✅ Write comprehensive logging of both application and errors
- ✅ Include unit tests for all functions (critical ones)

### Security Practices
- ✅ Always validate input parameters
- ✅ Use environment variables for secrets
- ✅ Implement proper authentication checks
- ✅ Follow OWASP security guidelines

### Documentation Standards
- ✅ Include JSDoc comments for all functions
- ✅ Maintain README files for each module
- ✅ Document API endpoints with examples

## Summary

This methodology prioritizes:
1. **Reliability** - It works correctly and handles errors gracefully
2. **Cost-effectiveness** - Simple solutions, avoid over-engineering
3. **Operational excellence** - Easy to debug, clear errors, good logs
4. **Iterative refinement** - Ship working code, refine based on real use

Success is measured by:
- Does it work end-to-end?
- Can users debug when things go wrong?
- Is it maintainable and understandable?
- Did we avoid building things we don't need?

**This is a living document.** Adjust as we learn what works and what doesn't.
