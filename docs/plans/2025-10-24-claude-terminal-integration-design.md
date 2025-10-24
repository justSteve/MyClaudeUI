# Claude Code Terminal Integration Design

**Date:** 2025-10-24
**Status:** Approved
**Type:** Feature Design

## Executive Summary

Design for native Claude Code integration to eliminate copy-paste friction when sharing terminal output during collaborative coding sessions. Implements hotkey-triggered capture that automatically injects command outputs into Claude's conversation context.

## Problem Statement

**Primary challenge:** Collaborative coding workflow friction
**Key pain point:** Constant copy-paste of terminal outputs (test results, build errors, application logs, console output)
**User need:** Seamless sharing of all types of development output with Claude without manual intervention

## Solution Overview

Claude Code Native approach - built directly into the Claude CLI as a first-class feature with zero configuration required.

## Architecture

### Core Components

1. **Terminal Buffer Monitor**
   - PTY (pseudo-terminal) integration for terminal awareness
   - Maintains rolling buffer of recent command outputs
   - Intelligent command boundary detection

2. **Capture System**
   - Hotkey-triggered capture (Ctrl+Shift+C default)
   - Smart context injection without manual pasting
   - Memory-efficient ring buffer (last ~10 commands)

3. **Context Integration**
   - Automatic formatting and syntax highlighting
   - Metadata preservation (command, pwd, timestamp, exit code)
   - Collapsible long outputs with smart previews

### Data Flow

```
User runs command → Terminal buffer captures output →
User presses hotkey → Claude Code snapshots buffer →
Output formatted as markdown → Injected into conversation →
User continues typing → Claude has full context
```

### Storage Architecture

- **Active session:** In-memory ring buffer
- **Persistent cache:** Optional `.claude/captures/` directory
- **Format:** Markdown with metadata headers
- **Size limits:** Configurable max buffer (default 10MB)

## User Experience

### Hotkeys
- `Ctrl+Shift+C` - Capture last command output
- `Ctrl+Shift+V` - Capture visible terminal buffer
- `Ctrl+Shift+X` - Clear capture buffer

### Smart Features
- Auto-capture on error (exit code != 0)
- Pattern-based auto-capture (test commands, builds)
- ANSI color preservation as markdown
- Intelligent output grouping
- Execution metrics (time, resources)

### Configuration

```yaml
capture:
  enabled: true
  hotkeys:
    last_output: "ctrl+shift+c"
    visible_buffer: "ctrl+shift+v"
  auto_capture:
    on_error: true
    patterns: ["npm test", "pytest"]
  max_buffer_size: 10MB
  format_output: true
```

## Integration Points

### VS Code
- Native support in integrated terminal
- Optional extension for enhanced UI
- Multi-terminal instance support
- Debug Console and Output panel capture

### Terminal Environments
- Works in standalone terminals
- Compatible with tmux/screen
- SSH session support
- Remote development compatible

## Edge Case Handling

| Case | Solution |
|------|----------|
| Large outputs (>10MB) | Stream to temp file with reference |
| Binary output | Exclude content, show metadata only |
| Interactive commands | Capture final state after interaction |
| Parallel processes | Separate buffers per terminal pane |
| Capture failure | Fallback to clipboard integration |

## Workflow Example

```bash
# Developer runs tests
$ npm test
  ✓ auth works
  ✗ payment fails with timeout

# Press Ctrl+Shift+C - no copy needed!
# Claude sees test output immediately in context

Developer: "The payment test is timing out"
Claude: "I can see the timeout in the payment test. Let me check the implementation..."
```

## Benefits

1. **Zero friction:** No manual file management or copy-paste
2. **Context preservation:** Full command context included
3. **Natural flow:** Seamless conversation integration
4. **Extensible:** Ready for screenshots, DevTools, diffs
5. **Backwards compatible:** Existing workflows continue working

## Future Extensions

- Browser DevTools integration (console, network capture)
- Screenshot capture with same hotkey pattern
- Diff capture for before/after states
- Session replay for complex debugging scenarios
- Multi-modal captures (combine terminal + screenshot)

## Implementation Considerations

### Technical Requirements
- PTY multiplexer implementation
- Efficient ring buffer for output storage
- Robust command boundary detection
- Fast markdown formatting
- Thread-safe buffer access

### Performance Targets
- Capture latency: <50ms
- Memory overhead: <50MB per session
- CPU usage: <1% idle, <5% during capture

### Security
- No sensitive data persistence by default
- Configurable exclusion patterns
- Secure temp file handling for large outputs
- Session-isolated buffers

## Success Criteria

1. Eliminate 90% of copy-paste actions during development
2. Capture to context injection in <100ms
3. Zero configuration required for basic use
4. Works across all major terminals and shells
5. No disruption to existing Claude Code features

## Conclusion

This design provides a native, frictionless solution for sharing terminal output with Claude during collaborative coding sessions. The hotkey-triggered capture with automatic context injection eliminates the primary pain point of copy-paste friction while maintaining simplicity and extensibility.