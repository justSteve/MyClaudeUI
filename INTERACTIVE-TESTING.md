# Phase 3 MVP Extension - Interactive Testing Guide

## Prerequisites

Before running the extension in VS Code, ensure you have all required software installed.

### System Requirements

- **VS Code:** Version 1.85.0 or later
- **Node.js:** Version 18.x or later (LTS recommended)
- **npm:** Version 9.x or later
- **TypeScript:** Version 5.0 or later (installed via npm)

### Verify Prerequisites

Run these commands to check your environment:

```bash
# Check VS Code version
code --version
# Expected output: Should be ≥ 1.85.0

# Check Node.js version
node --version
# Expected output: Should be ≥ v18.0.0

# Check npm version
npm --version
# Expected output: Should be ≥ 9.0.0
```

### Install VS Code Extension Development Tools

The extension uses VS Code's extension development tools. These are built into VS Code and don't require separate installation, but you should install the vsce packaging tool for future reference:

```bash
npm install -g @vscode/vsce
# This allows you to package extensions with: vsce package
```

---

## Pre-Test Setup

### Step 1: Verify Extension Files Are Built

The extension should already be compiled from Phase 3 implementation. Verify the build artifacts exist:

```bash
cd /root/projects/buildClaudeUI

# Check that dist/ directory exists with compiled JavaScript
ls -la extension/dist/

# Expected output:
# extension.js       (3.1 KB) - Entry point
# extension.d.ts     - Type definitions
# extension.js.map   - Source map
# logger/            - Compiled log watcher
# panel/             - Compiled panel provider
# types.js           - Type definitions
```

If the `dist/` directory is empty or doesn't exist, rebuild:

```bash
cd extension
npm run build

# Expected output: TypeScript compilation completes with zero errors
```

### Step 2: Verify Test Log Files Exist

The extension needs at least one session log to display. Check if test logs exist:

```bash
ls -la /root/projects/buildClaudeUI/.claude/logs/2025-10/buildClaudeUI/

# Expected output: Should show at least one .md file
# 2025-10-27-1522-session-logger-demo.md
# 2025-10-27-1808-log-viewer-test.md
```

If no logs exist, create test logs:

```bash
cd /root/projects/buildClaudeUI

# Run the demo to create a test log
npm run demo

# Expected output:
# ✅ Demo log created at: .claude/logs/2025-10/...
```

### Step 3: Verify Dependencies Are Installed

The extension requires npm dependencies to be installed:

```bash
cd /root/projects/buildClaudeUI/extension

# Check that node_modules/ exists
ls node_modules/ | head -5

# Expected output: Should show installed packages like:
# chokidar
# marked
# @types
# typescript
```

If dependencies are missing:

```bash
cd /root/projects/buildClaudeUI/extension
npm install
```

### Step 4: Open the Project in VS Code

```bash
cd /root/projects/buildClaudeUI
code .

# Or if you prefer opening just the extension directory:
# code ./extension
```

---

## Launch Extension in Debug Mode

### Method 1: Using Keyboard Shortcut (Recommended)

1. With the project open in VS Code, press **`F5`**
2. Select **"Run Extension"** from the debug configuration dropdown if prompted
3. A new VS Code window will open with the extension loaded

### Method 2: Using Debug Menu

1. Click the **Debug icon** in the left sidebar (play button with a bug)
2. Select **"Run Extension"** from the dropdown at the top
3. Click the **Play button** (green triangle) to start debugging

### Method 3: Using Command Palette

1. Press **`Ctrl+Shift+P`** (Windows/Linux) or **`Cmd+Shift+P`** (Mac)
2. Type **"Debug: Start Debugging"**
3. Press Enter
4. Select **"Run Extension"** if prompted

---

## Interactive Testing Checklist

Once the extension debug window opens, work through this checklist:

### Test 1: Extension Activation ✅

**Objective:** Verify the extension loads and activates without errors

**Steps:**
1. Look at the **Debug Console** in the original VS Code window
2. You should see logs like:
   ```
   Claude Code extension activating...
   Claude Code extension activated
   ```

**Success Criteria:**

* ✅ Debug console shows activation logs
* ✅ No error messages appear
* ✅ New VS Code window opened successfully

**Troubleshooting:**

* If no activation logs appear, check that you pressed `F5` in the correct window
* If you see TypeScript errors, run `npm run build` in the extension/ directory first

---

### Test 2: Open Claude Panel with Hotkey ✅

**Objective:** Verify the keyboard shortcut opens the Claude panel

**Steps:**
1. In the **extension debug window**, press **`Ctrl+Shift+L`** (Windows/Linux)
   - Or **`Cmd+Shift+L`** (Mac)
2. Wait 1-2 seconds for the panel to appear

**Expected Behavior:**

* A new panel titled **"Claude Session"** appears on the right side
* The panel contains the content from the most recent session log
* Text is displayed with basic formatting (headers, code blocks visible)

**Success Criteria:**

* ✅ Panel appears immediately after hotkey
* ✅ Panel title is "Claude Session"
* ✅ Panel position is on the right side (Beside layout)
* ✅ Log content is visible and readable

**Troubleshooting:**

* If panel doesn't appear:
  * Check Debug Console for errors
  * Verify `.claude/logs/` directory exists and has `.md` files
  * Ensure you're in the extension debug window (new window), not the original
* If panel is empty:
  * Check that test logs were created (`npm run demo`)
  * Panel will show error message if logs not found

---

### Test 3: Verify Panel Content ✅

**Objective:** Check that markdown content is rendered correctly

**Steps:**
1. Look at the Claude Session panel that opened
2. Scroll through the content to verify formatting

**Expected Content Elements:**

* ✅ Session metadata (start time, project name)
* ✅ User/Claude messages separated by headers
* ✅ Timestamps for each entry
* ✅ Code blocks visible (marked with different styling)
* ✅ Metadata in brackets (tokens, exit codes, etc.)

**Example Expected Format:**
```
# Session Log - buildClaudeUI

**Started:** 10/27/2025, 6:08:27 PM

## User
[18:08:28]

Can you help me implement a file viewer for real-time log monitoring?

## Claude
[18:08:29] [tokens: 250]

Sure! I can help you build a real-time log viewer...
```

**Success Criteria:**

* ✅ Content is readable and properly formatted
* ✅ Headers are visible as bold text
* ✅ Code blocks are clearly distinguished
* ✅ Timestamps are visible
* ✅ No HTML entities or encoding issues

**Troubleshooting:**

* If content appears as plain text without formatting:
  * This is acceptable for MVP (basic text rendering)
  * Full markdown syntax highlighting comes in Phase 4
* If content has strange characters:
  * Check that log file is valid UTF-8
  * May indicate encoding issue in log creation

---

### Test 4: Select Different Session ✅

**Objective:** Verify the "Select Session" button works

**Steps:**
1. In the Claude Session panel, locate the **"Select Session"** button at the top
2. Click the button
3. A **Quick Pick dialog** will appear showing available sessions

**Expected Behavior:**

* Quick Pick dialog appears with list of session files
* Each session shows:
  * Label: Filename (e.g., "2025-10-27-1522-session-logger-demo.md")
  * Description: Relative path from logs directory
  * Detail: Modified timestamp
* Can select different sessions from the list

**Success Criteria:**

* ✅ Button is visible and clickable
* ✅ Quick Pick dialog appears after click
* ✅ List shows available session logs
* ✅ Each entry has label, description, and timestamp
* ✅ Selecting a session updates the panel content

**Troubleshooting:**

* If "Select Session" button doesn't appear:
  * Check console for errors
  * Verify panel created successfully
* If Quick Pick is empty:
  * Check that `.claude/logs/` directory has `.md` files
  * Verify file structure: `.claude/logs/YYYY-MM/project/*.md`
* If clicking doesn't open Quick Pick:
  * Check Debug Console for error messages
  * May indicate message passing issue between extension and webview

---

### Test 5: Real-Time File Updates ✅

**Objective:** Verify the panel updates when log files change

**Steps:**
1. Keep the Claude Session panel open
2. In **another terminal** (or terminal in original VS Code), create a new log:
   ```bash
   cd /root/projects/buildClaudeUI
   npm run test-logger  # Or create test logs another way
   ```
3. Watch the Claude Session panel in the extension window

**Expected Behavior:**

* Panel content updates automatically
* Update happens within ~500ms of file change
* Panel shows new log content
* No manual refresh needed

**Success Criteria:**

* ✅ Panel detects file changes
* ✅ Content updates without manual action
* ✅ Update latency < 500ms
* ✅ No error messages in console

**Troubleshooting:**

* If panel doesn't update:
  * Check Debug Console for file watching errors
  * Verify chokidar is properly watching the file
  * Try manual "Select Session" to reload
* If update is very slow (>1 second):
  * This may be acceptable depending on file size
  * Monitor performance in Debug Console
  * May indicate I/O bottleneck

---

### Test 6: Switch Projects ✅

**Objective:** Verify the panel works with different workspace folders

**Steps:**
1. Close current extension debug window
2. Open VS Code in a **different project** that has `.claude/logs/` directory
   ```bash
   cd /some/other/project
   code .
   ```
3. Press `F5` to launch extension
4. Press `Ctrl+Shift+L` to open panel

**Expected Behavior:**

* Extension discovers logs in the new project's `.claude/logs/`
* Panel displays that project's most recent log
* "Select Session" shows that project's sessions

**Success Criteria:**

* ✅ Extension works in different workspaces
* ✅ Correct logs displayed per project
* ✅ No hard-coded paths or project-specific issues

**Troubleshooting:**

* If extension doesn't find logs:
  * Verify directory structure: `.claude/logs/YYYY-MM/project/*.md`
  * Check that project has at least one log file
  * May need to create test logs in that project

---

### Test 7: Keyboard Shortcut Across Different Scenarios ✅

**Objective:** Verify hotkey works consistently

**Steps:**
1. In extension window, press `Ctrl+Shift+L` to open panel
2. Press `Ctrl+Shift+L` again while panel is open
3. Click in editor area to focus editor
4. Press `Ctrl+Shift+L` again
5. Close the panel (click X button)
6. Press `Ctrl+Shift+L` to re-open

**Expected Behavior:**

* First press: Opens panel
* Second press: Panel comes to focus (reveals if hidden)
* After editor focus: Still works from any focus location
* After panel close: Opens new panel instance

**Success Criteria:**

* ✅ Hotkey is responsive (<100ms to respond)
* ✅ Works from any VS Code context
* ✅ Focuses panel if already open
* ✅ Can toggle panel on/off

---

### Test 8: Error Handling ✅

**Objective:** Verify graceful error handling

**Steps:**
1. Move or delete the `.claude/logs/` directory
2. Close and reopen the extension panel
3. In another terminal, restore the logs:
   ```bash
   npm run demo
   ```
4. Select Session again

**Expected Behavior:**

* If logs don't exist: Panel shows helpful error message
* Example error: "⚠️ Could not read log file"
* Includes suggestion: "Try: `claude` in a terminal to start a session"
* After logs are restored: Panel works normally

**Success Criteria:**

* ✅ No crashes or uncaught exceptions
* ✅ User-friendly error messages
* ✅ Suggestions provided for recovery
* ✅ Can recover without restarting extension

**Troubleshooting:**

* If you see raw error stack trace:
  * This indicates unhandled error
  * Check Debug Console for details
  * May need to add error handling
* If error message is unclear:
  * This is acceptable for MVP
  * Better error messages come in Phase 4

---

## Performance Testing

### Test A: Panel Load Time

**Objective:** Measure time from hotkey to panel visible

**Steps:**
1. Open extension debug window
2. Clear Debug Console output
3. Note the time
4. Press `Ctrl+Shift+L`
5. Note when panel appears on screen

**Success Criteria:**

* ✅ Panel appears within 500ms
* ✅ No noticeable lag or stutter
* ✅ UI remains responsive during load

---

### Test B: File Watching Latency

**Objective:** Measure time from file write to panel update

**Steps:**
1. Create a script that:
   - Writes to log file with timestamp
   - Records write time
   - Observes when panel updates
2. Calculate latency = update_time - write_time

**Success Criteria:**

* ✅ Latency < 500ms (as designed)
* ✅ Consistent performance (not variable)
* ✅ No missed updates

---

### Test C: Memory Usage

**Objective:** Check extension doesn't consume excessive memory

**Steps:**
1. Open extension with multiple log files
2. Switch between sessions multiple times
3. In Debug Console, note memory usage
4. VS Code task manager: `Shift+Ctrl+M`

**Success Criteria:**

* ✅ Memory usage < 100MB
* ✅ No memory leaks (stable after operations)
* ✅ Garbage collection working properly

---

## Debug Console Output Reference

The Debug Console (in original VS Code window) will show useful information:

### Expected Messages

```
Claude Code extension activating...
Watching log file: /root/projects/buildClaudeUI/.claude/logs/2025-10/buildClaudeUI/2025-10-27-1522-session-logger-demo.md
Claude Code extension activated
```

### Warning Messages (Acceptable)

```
[Warning] Log file not found at: /path/to/log
[Info] No recent logs found, showing empty state
```

### Error Messages (Investigate)

If you see these, there's a problem:

```
TypeError: Cannot read property 'xxx' of undefined
ReferenceError: LogWatcher is not defined
Error: Failed to create WebView
```

---

## Common Issues and Solutions

### Issue 1: Panel Won't Open

**Symptoms:** Hotkey doesn't open panel, no error

**Solutions:**
1. Check Debug Console for errors
2. Verify log files exist: `ls .claude/logs/*/`
3. Rebuild extension: `cd extension && npm run build`
4. Restart debug session: Close window and press `F5` again

---

### Issue 2: Panel Shows Error Message

**Symptoms:** Panel displays "Could not read log file"

**Solutions:**
1. Create test logs: `npm run demo`
2. Verify path structure: `.claude/logs/YYYY-MM/project/*.md`
3. Check file permissions: `ls -la .claude/logs/`

---

### Issue 3: Panel Content is Blank

**Symptoms:** Panel opens but shows empty content

**Solutions:**
1. Click "Select Session" to manually load a log
2. Check log file isn't corrupted: `cat .claude/logs/.../file.md | head`
3. Verify log file has content from Phase 1 logger

---

### Issue 4: Hotkey Doesn't Work

**Symptoms:** `Ctrl+Shift+L` does nothing

**Solutions:**
1. Ensure you're in **extension window** (the debug window), not original
2. Check keyboard layout (may conflict with system shortcuts)
3. Verify keybinding registered: Check Debug Console for "Command registered"
4. Try alternative: Use Command Palette (`Ctrl+Shift+P`) → "Claude: Open Panel"

---

### Issue 5: Panel Updates Too Slowly

**Symptoms:** File changes but panel doesn't update for several seconds

**Solutions:**
1. This may be normal for large files (Phase 2 viewer targets <100ms on small logs)
2. Check file size: `wc -l .claude/logs/.../file.md`
3. Monitor Debug Console for chokidar events
4. Performance is acceptable for MVP (optimizations in Phase 4)

---

## Post-Testing Cleanup

After testing, you can close the debug session:

1. Close the **extension debug window** (second VS Code window)
2. Original VS Code window returns to normal
3. Debug session stops automatically

To run tests again:
- Press `F5` in original VS Code window
- Or run `npm run test-viewer` for non-interactive test

---

## Next Steps After Testing

If all tests pass:

1. ✅ Extension is working correctly
2. Document any issues found
3. Ready for Phase 4 development:
   - Terminal capture integration
   - Send message functionality
   - Enhanced features

If tests reveal issues:

1. Check Debug Console output
2. Review implementation in `extension/src/`
3. Refer to troubleshooting section above
4. Contact development team with specific error messages

---

## Reference: File Structure for Testing

Expected structure for tests to work:

```
/root/projects/buildClaudeUI/
├── extension/
│   ├── dist/                    # ✅ Must exist (compiled)
│   ├── src/                     # ✅ Must exist (source)
│   ├── node_modules/            # ✅ Must exist (dependencies)
│   ├── package.json
│   └── tsconfig.json
│
├── .claude/
│   └── logs/
│       └── 2025-10/
│           └── buildClaudeUI/   # ✅ Must exist (test logs)
│               ├── 2025-10-27-1522-*.md
│               └── 2025-10-27-1808-*.md
│
└── package.json
```

---

## Summary

You now have everything needed for comprehensive interactive testing:

- **Prerequisites:** All software requirements listed
- **Setup:** Step-by-step preparation before testing
- **Launch:** Multiple methods to start debugging
- **Tests:** 8 core tests covering all functionality
- **Performance:** Optional performance benchmarks
- **Troubleshooting:** Common issues and solutions
- **Reference:** File structure and debug output guide

**Ready to test?** Follow the "Pre-Test Setup" section, then launch with `F5` and work through the checklist!
