# Claude Code Console Output Refinements Design

**Date:** 2024-10-24
**Status:** Approved
**Type:** Feature Design

## Executive Summary

Design for IDE Protocol-based Claude Code output management system that solves navigation difficulties, provides automatic session logging, and delivers rich formatting. Transforms Claude responses from terminal-constrained output into a first-class IDE experience with intelligent fallbacks.

## Problem Statement

**Primary pain points:**
1. **Navigation friction:** Page Up/Down keys affect command history, not Claude's output
2. **No persistence:** Console output is ephemeral, lost after scrolling
3. **No structure:** Missing formatted logs for reference and sharing

**User needs:**
- Natural scrolling through Claude responses
- Automatic session logging with rich metadata
- Clean markdown output for documentation

## Solution Overview

IDE Protocol approach - Claude Code operates as a server process that IDEs and terminals connect to, providing rich UI integration while maintaining backward compatibility.

## Architecture

### Core Components

1. **Claude Server Process**
   - Runs on localhost (default port 7669)
   - Manages conversation state and session lifecycle
   - Handles concurrent client connections
   - Performs markdown logging with metadata

2. **Protocol Layer**
   - JSON-RPC inspired messaging protocol
   - WebSocket for real-time streaming
   - HTTP fallback for compatibility
   - Bidirectional communication

3. **Client Adapters**
   - **VS Code Extension:** Native panel with rich UI
   - **Terminal Client:** Enhanced fallback with pager mode
   - **Vim/Neovim Plugin:** Buffer-based integration
   - **API Mode:** Headless for custom integrations

### Connection Modes

| Mode | Experience | Features |
|------|-----------|----------|
| Rich (VS Code) | Native panel beside terminal | Full markdown rendering, natural scrolling |
| Terminal | Enhanced CLI with pager | Review mode, smart pagination |
| Headless | API only | Custom integrations, automation |

## User Experience

### VS Code Integration

**Dedicated Claude Panel:**
- Opens beside terminal, persistent across sessions
- Natural Page Up/Down scrolling
- Rich markdown with syntax highlighting
- Collapsible code blocks
- Auto-focus management

**Keyboard Shortcuts:**
- `Ctrl+Shift+L` - Toggle Claude panel
- `Ctrl+K Ctrl+C` - Focus Claude panel
- `Page Up/Down` - Navigate when focused
- `Ctrl+/` - Quick question input
- `Ctrl+Shift+E` - Export response

### Terminal Fallback

**Enhanced Terminal Mode:**
- Normal streaming output preserved
- `Ctrl+R` - Enter review mode (pager)
- Standard pager navigation (j/k, space, q)
- `Ctrl+L` - Clear screen, preserve history
- Smart prompt return after review

## Logging System

### File Organization

**Hybrid structure (Year-Month/Project/Session):**
```
.claude/logs/
├── 2024-10/
│   ├── buildClaudeUI/
│   │   ├── 2024-10-24-1430-terminal-integration.md
│   │   ├── 2024-10-24-1545-output-refinements.md
│   │   └── 2024-10-24-1630-implementation.md
│   └── another-project/
│       └── 2024-10-24-1000-bugfix-auth.md
```

### Session Files

**Naming convention:**
- Format: `YYYY-MM-DD-HHMM-description.md`
- Auto-detected project from git/directory
- Description from first topic or prompt
- One file per session, append mode

### Markdown Format

**Display (clean):**
```markdown
## User
How can I improve console output?

## Claude
Here's my response about improvements...
```

**File (rich metadata):**
```markdown
---
session_id: uuid-here
started: 2024-10-24T14:30:00Z
project: buildClaudeUI
model: claude-opus-4-1
topic: "Console output refinements"
---

## User
[timestamp: 14:30:15]
How can I improve console output?

## Claude
[timestamp: 14:30:18] [tokens: 1234]
Here's my response about improvements...

## System
[command executed: npm test]
[exit_code: 0]
[duration: 2.4s]
```

## Protocol Design

### Message Format

**Client → Server:**
```json
{
  "method": "conversation.sendMessage",
  "params": {
    "content": "User's message",
    "context": {
      "cwd": "/path/to/project",
      "lastCommand": "npm test",
      "lastExitCode": 0
    }
  }
}
```

**Server → Client (streaming):**
```json
{
  "method": "conversation.responseChunk",
  "params": {
    "content": "Response part...",
    "metadata": {
      "isCode": false,
      "language": null,
      "isComplete": false
    }
  }
}
```

### Protocol Features

- Real-time response streaming
- Rich metadata for client rendering
- Bidirectional for history requests
- Search and filter capabilities
- Connection resilience

## Configuration

```yaml
output:
  mode: "server"  # or "legacy", "auto"
  server:
    port: 7669
    autoStart: true
  logging:
    enabled: true
    path: ".claude/logs"
    format: "markdown"
    includeMetadata: true
  vscode:
    autoOpenPanel: true
    panelPosition: "beside"  # or "below"
    preserveScroll: true
  terminal:
    reviewMode: true
    pagerCommand: "less -R"
    clearBehavior: "preserve-claude"
```

## Implementation Roadmap

### Phase 1: Core Server (Week 1-2)
- Basic server process and protocol
- Session management
- Markdown logging system
- Simple terminal client

### Phase 2: VS Code Extension (Week 3-4)
- Panel UI implementation
- Markdown rendering
- Keyboard shortcuts
- Focus management

### Phase 3: Terminal Enhancement (Week 5)
- Pager integration
- Smart scrolling
- Cross-platform testing
- Fallback modes

### Phase 4: Extended Features (Week 6+)
- Vim/Neovim plugin
- Search/filter capabilities
- Export formats (PDF, HTML)
- Plugin API

## Backward Compatibility

**Migration strategy:**
- Existing commands continue working
- Server mode is opt-in initially
- `--legacy` flag preserves old behavior
- Gradual feature introduction
- Zero breaking changes

**Compatibility matrix:**
| Feature | Legacy Mode | Server Mode | Notes |
|---------|------------|-------------|-------|
| Basic conversation | ✓ | ✓ | Identical functionality |
| Terminal output | ✓ | ✓ | Enhanced in server mode |
| VS Code integration | ✗ | ✓ | Server mode only |
| Session logging | ✗ | ✓ | New capability |
| Natural scrolling | ✗ | ✓ | Key improvement |

## Technical Implementation

### Server Architecture
- Node.js/TypeScript for consistency with Claude Code
- WebSocket server for real-time communication
- SQLite for session metadata (optional)
- Streaming markdown writer

### Client Requirements
- VS Code Extension API v1.74+
- Terminal: Any terminal with ANSI support
- Vim: Neovim 0.7+ or Vim 8.2+

### Performance Targets
- Server startup: <500ms
- Message latency: <10ms local
- Log write: Non-blocking, <5ms
- Memory: <100MB for typical session

## Benefits

1. **Natural navigation:** Page Up/Down work as expected
2. **Persistent history:** All sessions automatically logged
3. **Rich formatting:** Markdown with metadata preserved
4. **IDE integration:** First-class VS Code experience
5. **Backward compatible:** No disruption to existing workflows
6. **Multi-client:** Switch between terminal and IDE seamlessly

## Success Criteria

1. Page Up/Down navigation works naturally in Claude output
2. 100% of sessions automatically logged with metadata
3. <500ms to enter review mode in terminal
4. VS Code panel updates in real-time during streaming
5. Zero data loss during client disconnection
6. Markdown logs are valid and well-formatted

## Future Extensions

- **Browser extension:** Claude panel in web-based IDEs
- **Mobile client:** Review sessions on mobile devices
- **Team sharing:** Shared session URLs for collaboration
- **AI summaries:** Auto-generated session summaries
- **Voice input:** Dictate questions while coding
- **Multi-language:** Response localization

## Conclusion

This IDE Protocol design transforms Claude Code from a terminal-constrained tool into a rich, multi-client system with natural navigation, automatic logging, and IDE-native experiences. The phased implementation ensures backward compatibility while delivering immediate value through better output management and persistent session history.