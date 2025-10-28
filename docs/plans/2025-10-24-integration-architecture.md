# Claude Code Integration Architecture

**Date:** 2025-10-24
**Status:** Draft
**Type:** Integration Specification
**Dependencies:** Terminal Integration Design, Console Output Refinements Design

## Executive Summary

This document specifies how Terminal Integration and Console Output Refinements work together as a unified system. It defines shared architecture, data flows, configuration, and coordination between components to deliver a seamless developer experience.

## System Overview

### Unified Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      User's Workspace                        │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────────┐         ┌──────────────────┐          │
│  │   VS Code IDE    │         │   Terminal       │          │
│  │                  │         │   (Any Shell)    │          │
│  │  ┌────────────┐  │         │                  │          │
│  │  │   Claude   │  │         │  $ npm test      │          │
│  │  │   Panel    │  │         │  ✗ 3 tests fail  │          │
│  │  │            │  │         │                  │          │
│  │  │ (Markdown) │  │         │  Ctrl+Shift+C    │          │
│  │  └────────────┘  │         │  [captured]      │          │
│  │                  │         │                  │          │
│  │  ┌────────────┐  │         └────────┬─────────┘          │
│  │  │ Integrated │  │                  │                    │
│  │  │ Terminal   │  │                  │                    │
│  │  │            │  │                  │ PTY                │
│  │  └────────────┘  │                  │ Integration        │
│  └────────┬─────────┘                  │                    │
│           │                            │                    │
│           │ VS Code Extension API      │                    │
│           │                            │                    │
└───────────┼────────────────────────────┼────────────────────┘
            │                            │
            │         WebSocket          │  Terminal
            │         (JSON-RPC)         │  Capture API
            │                            │
        ┌───▼────────────────────────────▼──────┐
        │                                       │
        │      Claude Code Server Process      │
        │                                       │
        │  ┌─────────────────────────────────┐ │
        │  │   Conversation Engine           │ │
        │  │   (Session State, AI Client)    │ │
        │  └─────────────────────────────────┘ │
        │                                       │
        │  ┌──────────────┐  ┌──────────────┐  │
        │  │   Capture    │  │   Output     │  │
        │  │   Manager    │  │   Manager    │  │
        │  │              │  │              │  │
        │  │ - PTY Buffer │  │ - Stream     │  │
        │  │ - Ring Queue │  │ - Format     │  │
        │  │ - Metadata   │  │ - Distribute │  │
        │  └──────────────┘  └──────────────┘  │
        │                                       │
        │  ┌─────────────────────────────────┐ │
        │  │      Session Logger             │ │
        │  │   (Markdown Writer + Metadata)  │ │
        │  └─────────────────────────────────┘ │
        │                                       │
        └───────────────────┬───────────────────┘
                            │
                            │ File System
                            ▼
                ┌──────────────────────────┐
                │  .claude/                │
                │  ├── logs/               │
                │  │   └── 2025-10/        │
                │  │       └── project/    │
                │  │           └── *.md    │
                │  ├── captures/ (opt)     │
                │  └── server.state        │
                └──────────────────────────┘
```

## Core Integration Points

### 1. Capture → Conversation Flow

**When user triggers capture (Ctrl+Shift+C):**

```
1. Terminal Capture System
   ├─→ Detects hotkey in PTY layer
   ├─→ Extracts last command output from ring buffer
   ├─→ Parses command, pwd, exit_code, timestamp
   └─→ Formats as structured capture object

2. Protocol Message
   ├─→ Sends to Server via `capture.inject` method
   └─→ Includes: content, metadata, auto-attach flag

3. Server Processing
   ├─→ Adds to current conversation context
   ├─→ Logs capture with metadata
   ├─→ Broadcasts to all connected clients
   └─→ User sees in VS Code panel or terminal

4. Session Log
   ├─→ Appends to current session markdown
   ├─→ Preserves capture metadata
   └─→ Timestamped entry with command context
```

**Protocol message format:**
```json
{
  "method": "capture.inject",
  "params": {
    "source": "terminal",
    "captured_at": "2025-10-24T14:30:15Z",
    "command": "npm test",
    "working_dir": "/root/projects/myapp",
    "exit_code": 1,
    "duration_ms": 2400,
    "output": "  ✓ auth works\n  ✗ payment fails with timeout\n",
    "auto_attach": true
  }
}
```

**Session log representation:**
```markdown
## Captured Output
[timestamp: 14:30:15] [source: terminal]

**Command:** `npm test`
**Working Directory:** `/root/projects/myapp`
**Exit Code:** 1
**Duration:** 2.4s

```
  ✓ auth works
  ✗ payment fails with timeout
```

## User
The payment test is timing out
```

### 2. Multi-Client Coordination

**Session Ownership Model:**

- **Single Session, Multiple Clients:** One active conversation, many viewing clients
- **Master Client:** First connected client (usually terminal where Claude started)
- **Observer Clients:** Additional connections (VS Code panels, other terminals)

**State Synchronization:**

```typescript
interface SessionState {
  id: string;
  started_at: string;
  project: string;
  master_client_id: string;
  connected_clients: ClientConnection[];
  message_history: Message[];
  pending_response: boolean;
}

interface ClientConnection {
  client_id: string;
  type: 'terminal' | 'vscode' | 'vim' | 'api';
  connected_at: string;
  capabilities: ClientCapabilities;
  last_seen_message_id: string;
}
```

**Coordination Rules:**

1. **Input:** Only master client can send messages (prevent race conditions)
2. **Output:** All clients receive streaming responses in real-time
3. **Capture:** Any client can inject captures (terminal, VS Code terminal)
4. **History:** Clients can request message history independently
5. **Disconnect:** Master disconnect pauses session until reconnect or new master elected

**Master Election:**
- Initial: First client to connect
- Transfer: Master can explicitly transfer via protocol message
- Automatic: On master disconnect, oldest connected client promoted
- Fallback: If all clients disconnect, session persists 5 minutes for reconnection

### 3. Server Lifecycle

**Startup Sequence:**

```
1. Check for existing server
   ├─→ Test connection to port 7669
   └─→ If alive: connect to existing session
       If dead: clean stale PID, start new

2. Initialize server
   ├─→ Load configuration (.claude/config.yaml)
   ├─→ Initialize capture system (PTY integration)
   ├─→ Start WebSocket server (port 7669)
   ├─→ Initialize session logger
   └─→ Write PID to .claude/server.pid

3. Ready state
   ├─→ Emit server_ready event
   ├─→ Clients can now connect
   └─→ Begin accepting commands
```

**Shutdown Sequence:**

```
1. Graceful shutdown (on SIGTERM, SIGINT)
   ├─→ Send disconnect notice to all clients
   ├─→ Wait for in-flight responses to complete (max 10s)
   ├─→ Flush session logs to disk
   ├─→ Save session state to .claude/server.state
   ├─→ Close WebSocket server
   └─→ Remove PID file

2. Crash recovery
   ├─→ On next start, detect stale PID
   ├─→ Load .claude/server.state if exists
   ├─→ Offer to resume last session or start fresh
   └─→ Log crash details for debugging
```

**Port Conflict Resolution:**

```yaml
# Strategy 1: Try alternate ports
ports:
  primary: 7669
  fallback: [7670, 7671, 7672]
  strategy: "sequential"  # or "random"

# Strategy 2: Explicit error
on_conflict: "error"  # Show clear message with resolution steps

# Strategy 3: Kill existing (dangerous)
on_conflict: "replace"  # Kill stale process (opt-in only)
```

**Recommendation:** Use sequential fallback with user notification.

### 4. Unified Configuration

**Single configuration file:** `.claude/config.yaml`

```yaml
# Claude Code Configuration
version: "1.0"

# Server configuration (Console Output)
server:
  enabled: true
  port: 7669
  fallback_ports: [7670, 7671, 7672]
  auto_start: true
  shutdown_timeout: 10s

# Terminal capture (Terminal Integration)
capture:
  enabled: true

  # Hotkey configuration
  hotkeys:
    last_output: "ctrl+alt+c"      # Changed from ctrl+shift+c (copy conflict)
    visible_buffer: "ctrl+alt+v"   # Changed from ctrl+shift+v (paste conflict)
    clear_buffer: "ctrl+alt+x"

  # Automatic capture rules
  auto_capture:
    on_error: true                 # Auto-capture when exit_code != 0
    patterns:
      - "npm test"
      - "npm run test"
      - "pytest"
      - "cargo test"
      - "go test"
      - "mvn test"
    min_output_lines: 3            # Don't auto-capture trivial outputs

  # Buffer management
  buffer:
    max_size: 10MB
    ring_buffer_commands: 10       # Keep last 10 commands
    persist_to_disk: false         # In-memory only by default
    persist_path: ".claude/captures"  # Used if persist_to_disk: true

  # Security
  exclude_patterns:
    - "*password*"
    - "*secret*"
    - "*token*"
    - "*.env"

# Output management (Console Output)
output:
  # Logging configuration
  logging:
    enabled: true
    path: ".claude/logs"
    format: "markdown"
    include_metadata: true
    organization: "year-month/project"
    naming: "{date}-{time}-{topic}.md"

  # VS Code integration
  vscode:
    auto_open_panel: true
    panel_position: "beside"       # "beside" | "below"
    preserve_scroll: true
    focus_on_response: false       # Don't steal focus during responses

  # Terminal fallback
  terminal:
    review_mode: true              # Enable Ctrl+R pager mode
    pager_command: "less -R"
    clear_behavior: "preserve-claude"  # Ctrl+L clears but preserves history
    stream_output: true            # Real-time streaming in terminal

# Protocol configuration
protocol:
  websocket:
    enabled: true
    heartbeat_interval: 30s
    reconnect_timeout: 5m          # Keep session alive for reconnection

  http_fallback:
    enabled: true                  # For clients without WebSocket support
    polling_interval: 1s

# Model and AI settings
model:
  default: "claude-sonnet-4-5"
  temperature: 1.0
  max_tokens: 8000

# Privacy and security
privacy:
  telemetry: false                 # No usage data sent
  crash_reports: true              # Anonymous crash logs only

# Advanced
advanced:
  debug: false
  log_protocol_messages: false
  performance_monitoring: false
```

**Configuration precedence:**
1. Command-line flags (highest)
2. Environment variables (`CLAUDE_*`)
3. Project config (`.claude/config.yaml`)
4. User config (`~/.claude/config.yaml`)
5. System defaults (lowest)

### 5. VS Code Extension Architecture

**Single unified extension:** `claude-code-vscode`

**Responsibilities:**

1. **Claude Panel (Console Output)**
   - Markdown rendering with syntax highlighting
   - Natural Page Up/Down scrolling
   - Collapsible code blocks
   - Keyboard shortcuts
   - Export functionality

2. **Integrated Terminal Capture (Terminal Integration)**
   - Monitor VS Code integrated terminals
   - Detect hotkeys (registered via VS Code API)
   - Extract terminal buffer content
   - Send captures to server via protocol

3. **Server Management**
   - Auto-start server if not running
   - Display connection status
   - Handle reconnection
   - Show errors and diagnostics

**Extension structure:**

```
claude-code-vscode/
├── src/
│   ├── extension.ts              # Extension entry point
│   ├── server/
│   │   ├── manager.ts            # Server lifecycle
│   │   └── connection.ts         # WebSocket client
│   ├── panel/
│   │   ├── provider.ts           # Webview provider
│   │   ├── renderer.ts           # Markdown rendering
│   │   └── ui/                   # React components
│   ├── terminal/
│   │   ├── monitor.ts            # Terminal tracking
│   │   ├── capture.ts            # Buffer extraction
│   │   └── hotkeys.ts            # Keyboard handling
│   ├── protocol/
│   │   ├── client.ts             # Protocol implementation
│   │   └── types.ts              # Message types
│   └── utils/
├── package.json                  # VS Code extension manifest
└── README.md
```

**Activation events:**

```json
{
  "activationEvents": [
    "onStartupFinished",           // Auto-activate
    "onCommand:claude.openPanel",
    "onTerminal:*"                 // Terminal capture
  ]
}
```

**Commands:**

- `claude.openPanel` - Open/focus Claude panel
- `claude.captureTerminal` - Manual capture trigger
- `claude.toggleServer` - Start/stop server
- `claude.exportSession` - Export current session
- `claude.clearHistory` - Clear conversation

### 6. Error Recovery

**Failure Modes and Recovery:**

| Failure | Detection | Recovery | User Impact |
|---------|-----------|----------|-------------|
| Capture fails | PTY read error | Log warning, continue | User can retry manually |
| Server crash | Client disconnect | Auto-restart, load state | Brief interruption (~2s) |
| Network disconnect | Heartbeat timeout | Reconnect with backoff | Seamless (buffered) |
| Log write fails | File I/O error | Buffer in memory, retry | No lost data |
| Port conflict | Bind error on startup | Try fallback ports | Transparent |
| Client timeout | No heartbeat 60s | Close connection | Clean disconnect |
| Large output (>10MB) | Size check during capture | Stream to temp file | Shows file reference |
| Binary output | Encoding detection | Show metadata only | Prevents corruption |
| Memory exhaustion | Process monitoring | Drop oldest buffers | Warn user |

**Error Message Protocol:**

```json
{
  "method": "error.notify",
  "params": {
    "severity": "warning",  // "info" | "warning" | "error" | "fatal"
    "code": "CAPTURE_FAILED",
    "message": "Failed to capture terminal output: PTY read timeout",
    "recoverable": true,
    "suggested_action": "Try capturing again or copy output manually",
    "details": {
      "error": "ETIMEDOUT",
      "terminal_id": "abc123"
    }
  }
}
```

**Crash Recovery Flow:**

```
1. Detect crash
   ├─→ Client connects, no server
   ├─→ Check for .claude/server.state
   └─→ Check for crash logs

2. Load state
   ├─→ Parse .claude/server.state
   ├─→ Extract session_id, message_history
   └─→ Check log file exists and matches

3. Offer recovery
   ┌─────────────────────────────────────┐
   │ Previous session crashed            │
   │                                     │
   │ Would you like to:                  │
   │  [Resume] Continue where you left   │
   │  [Fresh]  Start new session         │
   │  [View]   View crash report         │
   └─────────────────────────────────────┘

4. Resume
   ├─→ Restore message history
   ├─→ Reconnect to log file
   ├─→ Notify user: "Session resumed"
   └─→ Continue normally
```

## Data Flow Examples

### Example 1: Test Failure → Fix Cycle

```
1. Developer runs tests
   $ npm test
   [3 tests fail]

2. Press Ctrl+Alt+C (auto-capture also triggers on error)
   → Capture Manager extracts output
   → Sends to Server via capture.inject
   → Server adds to conversation context
   → VS Code panel shows captured output with metadata

3. Developer asks question
   VS Code: "Why is the payment test failing?"
   → VS Code extension sends via conversation.sendMessage
   → Server processes with full context (including capture)
   → Streams response back to all clients

4. Claude responds with analysis
   → VS Code panel renders markdown with code suggestions
   → Terminal shows same content (if watching)
   → Session log writes complete exchange

5. Developer implements fix
   [Makes code changes]

6. Runs tests again
   $ npm test
   [All pass]

7. Optional: capture success
   Ctrl+Alt+C
   → New capture shows passing tests
   → Added to same session log
   → Complete debugging history preserved
```

### Example 2: Multi-Client Session

```
1. Developer starts in terminal
   $ claude
   → Server starts (port 7669)
   → Terminal client connects as master

2. Opens VS Code
   → Extension auto-connects to server
   → Syncs message history
   → Shows in Claude panel

3. Developer asks question in terminal
   > How can I optimize this query?
   → Sent via terminal client (master)
   → Server broadcasts to VS Code
   → Both see response in real-time

4. VS Code captures terminal output
   [Runs query in VS Code integrated terminal]
   [Slow query warning]
   Ctrl+Alt+C in VS Code
   → VS Code extension captures terminal buffer
   → Sends to server via capture.inject
   → Appears in both VS Code panel AND terminal

5. Developer switches focus
   [Closes VS Code]
   → VS Code client disconnects gracefully
   → Terminal remains as master
   → Session continues uninterrupted
   → Full history still in terminal

6. Reopens VS Code later
   → Extension reconnects
   → Requests history since last disconnect
   → Syncs seamlessly
```

## Testing Strategy

### Unit Tests

**Terminal Integration:**
- PTY buffer parsing (various shells: bash, zsh, fish, PowerShell)
- Command boundary detection (multi-line, pipes, redirects)
- Ring buffer edge cases (overflow, wrap-around)
- Hotkey detection and conflicts
- Output format handling (ANSI colors, UTF-8, binary detection)

**Console Output:**
- Protocol message serialization/deserialization
- WebSocket connection handling
- Markdown formatting with code blocks
- Log file writing and rotation
- Session state persistence

**Integration:**
- Capture → protocol → logging flow
- Multi-client synchronization
- Master election on disconnect
- Configuration precedence and merging

### Integration Tests

**Cross-Component:**
- End-to-end capture flow (terminal → server → VS Code)
- Multi-client coordination (terminal + VS Code)
- Server restart with state recovery
- Large output handling (stream to file)
- Error injection and recovery

**Platform Tests:**
- Linux (Ubuntu, Fedora)
- macOS (Intel, Apple Silicon)
- Windows (WSL2, native PowerShell)
- Various terminals (iTerm2, Windows Terminal, GNOME Terminal)

### Performance Tests

**Benchmarks:**
- Capture latency: target <50ms (measure 10KB, 100KB, 1MB outputs)
- Protocol round-trip: target <10ms (local WebSocket)
- Log write latency: target <5ms non-blocking
- Memory usage: target <50MB idle, <200MB under load
- Server startup: target <500ms cold start

**Load Tests:**
- Rapid captures (10/second for 1 minute)
- Long-running session (8 hours continuous)
- Many clients (5 simultaneous connections)
- Large session history (1000+ messages)

### User Acceptance Tests

**Scenarios:**
1. First-time setup (zero config required)
2. Daily workflow (capture → ask → implement → verify)
3. Multi-window workflow (terminal + VS Code)
4. Remote development (SSH, VS Code Remote)
5. Crash recovery (kill server, reconnect)
6. Export and share session logs

## Security Considerations

### Sensitive Data Protection

**Capture Exclusions:**
- Pattern-based filtering (`*password*`, `*secret*`, `*token*`)
- Configurable exclusion rules
- Binary output auto-excluded
- Environment variable filtering (AWS_SECRET_ACCESS_KEY, etc.)

**Log Security:**
- Session logs stay local (`.claude/logs/`)
- No remote transmission without explicit user action
- Configurable log retention policy
- Clear logs via `claude clear-logs --before <date>`

**Network Security:**
- Server binds to localhost only (127.0.0.1)
- No external network access
- WebSocket connections authenticated with session token
- Rate limiting on protocol messages

### Privacy

**Data Collection:**
- No telemetry by default
- Opt-in crash reports (stack traces only, no user data)
- No AI training on captured outputs
- Clear privacy policy in documentation

## Performance Monitoring

### Metrics Collection (Optional)

```typescript
interface PerformanceMetrics {
  capture: {
    latency_ms: Histogram;
    success_rate: Counter;
    buffer_size_bytes: Gauge;
  };
  protocol: {
    message_latency_ms: Histogram;
    messages_sent: Counter;
    messages_received: Counter;
    connection_errors: Counter;
  };
  logging: {
    write_latency_ms: Histogram;
    bytes_written: Counter;
    write_errors: Counter;
  };
  server: {
    uptime_seconds: Gauge;
    memory_bytes: Gauge;
    cpu_percent: Gauge;
    active_connections: Gauge;
  };
}
```

**Monitoring Dashboard (Development):**
- Real-time metrics visualization
- Alert on performance threshold violations
- Export metrics for analysis

**User-Facing Diagnostics:**
```bash
$ claude diagnostics
Claude Code Diagnostics
━━━━━━━━━━━━━━━━━━━━━━━━━
Server Status:    Running (PID 12345)
Uptime:          2h 34m
Memory Usage:     48.2 MB
Active Clients:   2 (terminal, vscode)

Capture System:
  Success Rate:   98.5% (197/200)
  Avg Latency:    23ms
  Buffer Size:    2.1 MB

Session:
  Messages:       45
  Log Size:       124 KB
  Captures:       12
```

## Migration and Rollout

### Phase 1: Alpha (Internal Testing)
- Core server + terminal capture
- Basic VS Code extension
- Single-client only
- Manual testing on Linux/macOS

### Phase 2: Beta (Limited Release)
- Multi-client support
- Full error recovery
- Windows support
- Beta user feedback program

### Phase 3: Stable Release
- All features complete
- Comprehensive documentation
- Performance validated
- Security audit complete

### Rollout Strategy

**Gradual Enablement:**
```yaml
# Default in v1.0
server:
  enabled: false  # Opt-in initially

# After 1 month of stability
server:
  enabled: true   # Default on, can opt-out
```

**Backwards Compatibility:**
- Legacy mode always available via `--legacy` flag
- Existing commands work identically
- Configuration is additive (no breaking changes)
- Clear migration guide for custom setups

## Success Metrics

### Primary Metrics

1. **Capture Adoption:** % of sessions with ≥1 capture
   - Target: >60% within 3 months

2. **Performance:** Capture latency p95
   - Target: <50ms maintained

3. **Reliability:** Server uptime per session
   - Target: >99.9% (crashes <1 per 1000 sessions)

4. **User Satisfaction:** NPS score
   - Target: >50

### Secondary Metrics

- VS Code extension installs
- Multi-client session usage
- Session log exports (sharing behavior)
- Error recovery success rate
- Configuration customization usage

## Conclusion

This integration architecture provides a complete specification for unifying Terminal Integration and Console Output Refinements into a cohesive system. Key achievements:

1. **Unified data flow** - Captures seamlessly feed into conversations and logs
2. **Robust coordination** - Multi-client support with clear ownership rules
3. **Comprehensive error handling** - Graceful degradation and recovery
4. **Single configuration** - Simplified setup and management
5. **Testable design** - Clear testing strategy across all layers

With this specification, implementation can proceed with confidence that both designs will work together harmoniously.
