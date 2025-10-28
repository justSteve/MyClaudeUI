# Phase 3 Extension - Testing Quick Start (30 seconds)

## Prerequisites Check ✅

All prerequisites are met:
- ✅ Extension built: `extension/dist/extension.js` (3.1KB)
- ✅ Dependencies installed: 19 packages in `node_modules/`
- ✅ Test logs exist: 2 test logs in `.claude/logs/`
- ✅ Source files ready: 4 TypeScript files in `src/`

## Launch Extension (5 minutes)

### Step 1: Open Project in VS Code

```bash
cd /root/projects/buildClaudeUI
code .
```

### Step 2: Launch Debug Session

Press **`F5`** (or go to Debug > Start Debugging)

A new VS Code window opens with the extension loaded.

### Step 3: Open Claude Panel

In the **new extension window**, press **`Ctrl+Shift+L`** (or `Cmd+Shift+L` on Mac)

The Claude Session panel appears showing your most recent session log.

## Core Tests (2 minutes each)

### ✅ Test 1: Panel Opens

* Expected: Panel titled "Claude Session" appears on right side
* Command: `Ctrl+Shift+L`
* Pass/Fail: ___

### ✅ Test 2: Content Displays

* Expected: Session log content shows with formatting
* Look for: Headers, timestamps, code blocks
* Pass/Fail: ___

### ✅ Test 3: Select Session Works

* Expected: Click "Select Session" button
* Shows: Quick-pick dialog with available logs
* Pass/Fail: ___

### ✅ Test 4: Files Updates Automatically

* Expected: Create new log in another terminal: `npm run demo`
* Shows: Panel updates without manual refresh
* Pass/Fail: ___

### ✅ Test 5: Error Handling

* Expected: Move/delete `.claude/logs/` directory
* Shows: Helpful error message, not a crash
* Pass/Fail: ___

## Debug Console Output

In the original VS Code window, check Debug Console for:

```
✅ Claude Code extension activating...
✅ Watching log file: /root/projects/buildClaudeUI/.claude/logs/...
✅ Claude Code extension activated
```

No red error messages = Success ✅

## Troubleshooting (30 seconds)

| Problem | Solution |
| --- | --- |
| Panel won't open | Check you're in extension window, not original |
| Panel is blank | Click "Select Session" to reload |
| Hotkey doesn't work | Try Ctrl+Shift+P → "Claude: Open Panel" |
| No logs found | Run `npm run demo` to create test logs |
| Crash/error | Check Debug Console for error message |

## Full Testing Guide

For comprehensive testing with all 8 tests, detailed troubleshooting, and performance benchmarks, see:

📖 **INTERACTIVE-TESTING.md** (complete guide with all details)

## Summary Checklist

- [ ] VS Code opened with project
- [ ] `F5` launches extension window
- [ ] `Ctrl+Shift+L` opens Claude panel
- [ ] Panel shows session log content
- [ ] "Select Session" button works
- [ ] Content updates when logs change
- [ ] Error messages are user-friendly
- [ ] Debug Console shows no errors

**All boxes checked = Phase 3 MVP Complete! ✅**

---

## Next: Phase 4 Features

Once testing confirms everything works:

1. **Terminal Capture** - Implement `Ctrl+Alt+C` hotkey
2. **Send Messages** - Allow asking questions from panel
3. **Syntax Highlighting** - Better markdown rendering
4. **Export/Sharing** - Save sessions for sharing
5. **Marketplace** - Publish to VS Code marketplace

---

**Time to test:** ~15 minutes (core tests)
**Time for comprehensive testing:** ~30 minutes (including performance tests)

Ready? Open VS Code and press `F5`! 🚀
