# Phase 2: File Watcher Viewer - Implementation Tasks

**Status:** Ready to start
**Phase 1 Status:** ✅ Complete (session logger working)
**Estimated Time:** 1-2 hours

## Context

We've successfully built a session logger that writes markdown logs to `.claude/logs/`. Now we need a real-time viewer that watches these logs and displays them as they update.

**Reference:**
- Existing project: https://github.com/esc5221/claude-viewer (Electron-based)
- Reddit thread: `/docs/redditthread-on-esc5221claude-viewer.txt`
- Our design: `/docs/plans/2025-10-24-console-output-refinements-design.md`

## Tasks Checklist

### 1. Dependencies

* [ ] Add `chokidar` for file watching: `npm install chokidar @types/chokidar`
* [ ] Add `marked-terminal` for markdown rendering: `npm install marked-terminal marked @types/marked`
* [ ] Add `blessed` or similar for terminal UI (optional): `npm install blessed @types/blessed`

### 2. Core Viewer Module (`src/log-viewer.ts`)

* [ ] Create `LogViewer` class
* [ ] Implement file watcher using `chokidar`
* [ ] Read and parse markdown content
* [ ] Render markdown to terminal using `marked-terminal`
* [ ] Handle file updates (debounced to avoid flicker)
* [ ] Auto-scroll to latest content
* [ ] Error handling for missing files

### 3. Terminal UI Features

* [ ] Clear screen and re-render on updates
* [ ] Show file path being watched in header
* [ ] Display "Last updated" timestamp
* [ ] Show "Watching..." indicator
* [ ] Handle terminal resize events

### 4. Keyboard Controls

* [ ] `q` - Quit viewer
* [ ] `r` - Force reload
* [ ] `↑/↓` - Manual scroll (if using blessed)
* [ ] `Ctrl+C` - Exit gracefully

### 5. CLI Interface

* [ ] Create executable script: `src/watch-session.ts`
* [ ] Accept log file path as argument
* [ ] If no argument, watch most recent log file
* [ ] Add to package.json scripts:
  ```json
  "watch-session": "ts-node src/watch-session.ts"
  ```

### 6. Integration Testing

* [ ] Test: Run logger in one terminal, viewer in another
* [ ] Test: Verify updates appear in real-time
* [ ] Test: Check latency (<100ms)
* [ ] Test: Keyboard controls work
* [ ] Test: Graceful handling of viewer starting before log exists

## Implementation Notes

### File Watching Pattern
```typescript
import chokidar from 'chokidar'

const watcher = chokidar.watch(logFilePath, {
  persistent: true,
  ignoreInitial: false
})

watcher.on('change', (path) => {
  // Re-read and render
})
```

### Markdown Rendering Pattern
```typescript
import marked from 'marked'
import TerminalRenderer from 'marked-terminal'

marked.setOptions({
  renderer: new TerminalRenderer()
})

const html = marked(markdownContent)
console.log(html)
```

### Alternative: Simple Approach
If blessed/marked-terminal is complex, start simpler:
1. Watch file with `chokidar`
2. On change, clear terminal with `console.clear()`
3. Read file with `fs.readFileSync()`
4. Print raw markdown (readable in terminal)
5. Add ANSI colors for headings manually

## Success Criteria

✅ Viewer starts and watches log file
✅ Updates appear within 100ms of writes
✅ Markdown renders cleanly
✅ Keyboard controls work
✅ No crashes on rapid updates
✅ Can run demo logger + viewer simultaneously

## Next Steps After Phase 2

**Phase 3: Integration**

* Hook into actual Claude Code sessions
* Create VS Code extension
* Bidirectional navigation

## Quick Start for Next Agent

```bash
# 1. Review what's built
cat src/session-logger.ts
npm run demo

# 2. Start Phase 2
npm install chokidar marked-terminal marked @types/chokidar @types/marked

# 3. Create src/log-viewer.ts (see tasks above)

# 4. Test
# Terminal 1: npm run demo
# Terminal 2: npm run watch-session .claude/logs/2025-10/buildClaudeUI/[latest].md
```
