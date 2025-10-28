# Claude Code VS Code Extension

Lightweight VS Code integration for Claude Code session logs.

## Features

- 📋 View Claude session logs in a dedicated VS Code panel
- 🔄 Real-time updates as conversations continue
- 📂 Browse and select different session logs
- 🎨 Clean markdown rendering with code block support

## Installation

### From Source
1. Clone the repository
2. Run `npm install` in the `extension/` directory
3. Press `F5` in VS Code to launch the extension in debug mode

### Via Marketplace (Future)
Will be available in the VS Code Marketplace in Phase 4.

## Usage

1. **Open Panel**: Press `Ctrl+Shift+L` (or `Cmd+Shift+L` on Mac)
2. **Select Log**: Click "Select Session" button to browse available logs
3. **View Content**: Session log displays in the panel and updates in real-time

## Architecture

- **extension.ts**: Entry point, command registration
- **panel/provider.ts**: WebView panel lifecycle and content management
- **logger/watcher.ts**: File watching and log discovery
- **types.ts**: Shared TypeScript interfaces

## Limitations (MVP)

- Display-only (no sending messages to Claude from panel yet)
- Monitors VS Code workspace only
- No terminal capture integration (Phase 4+)
- Single client (no sync with other editors)

## Next Steps (Phase 4)

- Terminal output capture (Ctrl+Alt+C)
- Send message to Claude from panel
- Session management UI
- Export and sharing

## Development

```bash
# Install dependencies
npm install

# Build
npm run build

# Watch mode
npm run watch

# Debug
Press F5 in VS Code
```

## Testing

1. Run `npm run demo` in root directory to create test logs
2. Open extension with `F5`
3. Press `Ctrl+Shift+L` to open panel
4. Click "Select Session" to see demo logs

## License

MIT
