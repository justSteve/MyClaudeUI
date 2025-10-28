/**
 * Test script for Log Viewer
 * Simulates live session logging and demonstrates the viewer
 */

import * as fs from 'fs'
import * as path from 'path'
import { createSessionLogger } from './session-logger'
import { startLogViewer } from './log-viewer'
import * as child_process from 'child_process'

async function runTest(): Promise<void> {
  const projectRoot = process.cwd()
  const projectName = 'buildClaudeUI'

  // Create session logger
  const logger = createSessionLogger(projectRoot, projectName, 'log-viewer-test')
  const logPath = logger.getLogPath()

  console.log(`\n📝 Creating test log file: ${logPath}`)
  console.log(`\n⏳ Writing test entries to log (this will take a few seconds)...`)
  console.log(`\n📺 After entries are written, the viewer will open.`)
  console.log(`   Commands: (q)uit | (r)eload | (↑↓)scroll | (a)uto-scroll\n`)

  // Wait a moment before starting
  await new Promise((resolve) => setTimeout(resolve, 1000))

  // Add initial entries
  logger.logUser('Can you help me implement a file viewer for real-time log monitoring?', new Date())
  await sleep(800)

  logger.logAssistant(
    `Sure! I can help you build a real-time log viewer. Here's what we should focus on:

## Key Features
- **File Watching**: Use chokidar to detect file changes
- **Markdown Rendering**: Use marked-terminal for terminal output
- **Keyboard Controls**: Handle user input for navigation
- **Auto-scroll**: Keep showing the latest content

Let's start by setting up the dependencies.`,
    { tokens: 250, model: 'claude-3-5-sonnet' },
    new Date(Date.now() + 500)
  )
  await sleep(800)

  logger.logSystem('npm install chokidar marked marked-terminal', { command: 'npm install', exitCode: 0 }, new Date(Date.now() + 1000))
  await sleep(800)

  logger.logUser('Great! Now let me start building the viewer component.', new Date(Date.now() + 1500))
  await sleep(800)

  logger.logAssistant(
    `## Implementation Strategy

Create a \`LogViewer\` class that:

1. **Watches** the file for changes
2. **Renders** markdown to terminal
3. **Handles** keyboard input
4. **Manages** scroll position and auto-scroll

### File Structure
\`\`\`
src/
├── session-logger.ts
├── log-viewer.ts      ← New
└── test-viewer.ts     ← This file
\`\`\`

Start with the basic structure and file watching.`,
    { tokens: 180, model: 'claude-3-5-sonnet' },
    new Date(Date.now() + 2000)
  )
  await sleep(800)

  logger.logSystem('npm run build', { command: 'npm run build', exitCode: 0 }, new Date(Date.now() + 2500))
  await sleep(800)

  logger.logUser('Perfect! The log viewer is working. Let me test it with live updates.', new Date(Date.now() + 3000))
  await sleep(800)

  logger.logAssistant(
    `Excellent! The viewer is ready. Here's what it supports:

### Keyboard Controls
- **q** - Quit the viewer
- **r** - Reload/refresh the current view
- **a** - Toggle auto-scroll mode
- **↑/↓** - Manual scroll up/down

### Terminal Features
- Real-time file watching with debouncing
- Markdown rendering with proper formatting
- Scroll position tracking
- Auto-scroll to latest content

The viewer should display this log file with all the formatting intact.`,
    { tokens: 220, model: 'claude-3-5-sonnet' },
    new Date(Date.now() + 3500)
  )
  await sleep(800)

  logger.logSystem('npm run watch-session .claude/logs/2025-10/buildClaudeUI/2025-10-27-HHMM-log-viewer-test.md', { command: 'npm run watch-session', exitCode: 0 }, new Date(Date.now() + 4000))

  // Close the session
  logger.close()

  console.log(`\n✅ Test log file created with ${6} entries\n`)
  console.log(`\nStarting log viewer in 2 seconds...\n`)

  // Wait before launching viewer
  await sleep(2000)

  // Start the viewer in a separate process
  const viewerProcess = child_process.spawn('npm', ['run', 'watch-session', logPath], {
    stdio: 'inherit',
    cwd: projectRoot
  })

  viewerProcess.on('close', (code) => {
    console.log(`\n\n✨ Log viewer closed with code ${code}`)
    process.exit(code || 0)
  })

  viewerProcess.on('error', (error) => {
    console.error('Error starting viewer:', error)
    process.exit(1)
  })
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

// Run the test
runTest().catch((error) => {
  console.error('Test failed:', error)
  process.exit(1)
})
