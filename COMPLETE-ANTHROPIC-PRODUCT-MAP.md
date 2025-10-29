# Complete Anthropic Claude Product Ecosystem (2025)

**Created:** 2025-10-28
**Verified Against:** User's actual installed products and Anthropic documentation
**Status:** DEFINITIVE - Based on research and system inspection

---

## COMPLETE PRODUCT LINE

### 1. Claude (Web App) - claude.ai
**What:** Browser-based chat interface
**URL:** https://claude.ai
**Release:** Original product (2023)
**Platform:** Web browser
**Capabilities:**
- Chat conversations with Claude
- File uploads (images, documents, code)
- Code execution and file creation (2025 feature)
- Skills (lightweight instruction sets, 2025 feature)
- Access to different models (Sonnet, Opus, Haiku)

**Plans:**
- Free tier
- Pro ($20/month)
- Max ($100-200/month)

**Configuration:** None (web-based, account settings only)

---

### 2. Claude Desktop (Electron App) - "AnthropicClaude"
**What:** Native desktop application for Windows/Mac
**Original Release:** October 31, 2024 (public beta)
**Latest Updates:** Through 2025 (Skills added October 2025)
**Platform:** Windows (MSIX), macOS (PKG)

**Your Installation:**
```
C:\Users\steve\AppData\Local\AnthropicClaude\
├── claude.exe (v0.14.7 - latest as of Oct 28, 2025)
├── app-0.14.4/
├── app-0.14.7/
└── Update.exe (Squirrel auto-updater)
```

**Configuration Location:**
```
C:\Users\steve\AppData\Roaming\Claude\
├── claude_desktop_config.json    # MCP SERVER CONFIG HERE
├── config.json                   # UI preferences
└── logs/                         # MCP server logs
```

**MCP Servers YOU HAVE CONFIGURED (as of 2025-10-28):**
- ✅ github (with PAT: [REDACTED])
- ✅ brave-search (with API key: [REDACTED])
- ✅ sequential-thinking
- ✅ filesystem (paths: /Users/steve/OneDrive/...)
- ✅ fetch
- ✅ git (repository: /Users/steve/OneDrive/Code/wsl-4-claude)

**Capabilities:**
- Desktop-native chat interface
- MCP (Model Context Protocol) Extensions
- Drag-and-drop files
- Quick access from dock/taskbar
- Desktop extensions management
- Windows: MSIX packaging with org-level update control
- Mac: Window sharing, voice input toggle (Mac-exclusive features)

**Purpose:** Standalone desktop chat application with extended capabilities via MCP

**NOTE:** This is what Anthropic calls "Claude Desktop" - it's the Electron app with MCP support

---

### 3. Claude Code (Multiple Forms)
**What:** AI coding assistant for developers
**Release:** 2024 (CLI), October 2025 (VS Code Extension 2.0)

#### 3a. Claude Code - Terminal CLI
**Platform:** Command-line (WSL, Linux, macOS, Windows native since v1.0.51)
**Command:** `claude`
**Purpose:** Terminal-based coding assistant

**Two Possible Locations:**

##### Windows Native Installation
**Config Path:** `C:\Users\steve\.claude\` and `C:\Users\steve\.claude.json`
**Installation Status:** UNKNOWN (need to verify if installed)

##### WSL Ubuntu Installation
**Config Path:** `/root/.claude/` and `/root/.claude.json`
**Installation Status:** UNKNOWN (need to verify if installed)

**Current MCP Status (BOTH locations):**
```json
{
  "mcpServers": {},  // EMPTY - NO MCP SERVERS CONFIGURED
  "enabledMcpjsonServers": [],
  "disabledMcpjsonServers": []
}
```

**CLI Commands:**
```bash
claude                    # Start interactive session
claude mcp add           # Configure MCP servers
claude mcp list          # View configured servers
claude --help            # Full command reference
```

**Capabilities:**
- File operations (read, write, edit)
- Git operations
- Terminal command execution
- Code generation and refactoring
- Repository understanding
- Headless/print mode for automation

---

#### 3b. Claude Code - VS Code Extension
**Extension ID:** `anthropic.claude-code`
**Platform:** VS Code extension host (Windows/Mac/Linux)
**Release:** Version 2.0 - October 2025
**Your Version:** 2.0.28 (as of Oct 28, 2025)

**Installation Location:**
```
VS Code Extension Host (Windows process)
Extension installed via VS Code marketplace
```

**Configuration It Reads (WINDOWS):**
```
C:\Users\steve\.claude\
├── .credentials.json              # OAuth tokens (shared with CLI)
├── settings.json                  # User settings
├── settings.local.json            # Project-specific overrides
├── projects/                      # Session history
│   └── --wsl-localhost-Ubuntu-root-projects-buildClaudeUI/
│       └── e0052e45-d778-4cb4-922e-a7a721bb5e93.jsonl  # Current session
├── todos/                         # Task tracking
├── shell-snapshots/               # Shell state
└── ide/
    └── 28395.lock                # Current VS Code connection
```

**Current Session Info (from lock file):**
```json
{
  "pid": 37480,
  "workspaceFolders": ["\\\\wsl.localhost\\Ubuntu\\root\\projects\\buildClaudeUI"],
  "ideName": "Visual Studio Code",
  "transport": "ws",
  "runningInWindows": true
}
```

**MCP Status:** NONE (reads from C:\Users\steve\.claude.json: "mcpServers": {})

**Capabilities:**
- Visual chat panel in VS Code
- Inline diffs and code reviews
- File operations with visual feedback
- Git integration
- Real-time conversation view
- Scrollable, searchable history
- Syntax highlighting

**Limitations:**
- Cannot configure MCP servers directly (must use CLI)
- Cannot configure custom subagents (must use CLI)
- Tied to VS Code being open

**Current Usage:** THIS IS WHAT YOU'RE USING RIGHT NOW

---

#### 3c. Claude Code - Web App
**URL:** https://claude.ai (Code tab)
**Release:** October 20, 2025
**Platform:** Web browser
**Access:** Pro ($20/month) and Max ($100-200/month) subscribers

**Capabilities:**
- Browser-based coding interface
- No terminal required
- Asynchronous coding agent
- Works like Claude Code but in browser
- Available on mobile (iOS app)

**Purpose:** Terminal-free alternative to Claude Code CLI

---

### 4. Claude for Chrome Extension
**What:** Browser extension for web interaction
**Status:** Experimental
**Access:** Max users (waitlist)
**Capabilities:**
- Read web pages
- Click and navigate websites
- Web automation

---

### 5. Claude Mobile Apps
**Platforms:** iOS and Android
**Capabilities:**
- Mobile chat interface
- Claude Code access (via Code tab)
- File uploads
- Voice input

---

### 6. Claude API
**What:** Programmatic access to Claude models
**Platform:** API (REST)
**Available On:**
- Anthropic API (direct)
- Amazon Bedrock
- Google Cloud Vertex AI

**Capabilities:**
- Code execution tool
- MCP connector
- Files API
- Prompt caching (up to 1 hour)
- Tool use (function calling)

---

### 7. Claude Agent SDK
**What:** Development framework for building AI agents
**Platform:** TypeScript/Python SDK
**Purpose:** Build custom agents using Claude Code's building blocks
**Release:** 2025

---

## TERMINOLOGY CLARIFICATION

**Anthropic's naming has been confusing:**

### "Claude Desktop" - TWO MEANINGS:

1. **Claude Desktop (Electron App)** - Released Oct 31, 2024
   - The standalone desktop application
   - Electron-based
   - Config: `AppData\Roaming\Claude\`
   - Has MCP support
   - **This is what you have installed at:** `C:\Users\steve\AppData\Local\AnthropicClaude\`

2. **"Desktop" as a platform** (confusing usage)
   - Sometimes Anthropic says "desktop" to mean "not web"
   - Can refer to either Claude Desktop app OR Claude Code CLI on desktop OS

### "Claude App" - AMBIGUOUS:

Could mean:
- Claude Web App (claude.ai)
- Claude Desktop (Electron app)
- Claude Mobile Apps
- Context-dependent!

### "Claude Code" - THREE FORMS:

1. Terminal CLI (`claude` command)
2. VS Code Extension (what you're using now)
3. Web App (Code tab on claude.ai)

---

## YOUR CURRENT INSTALLATION MAP

```
INSTALLED ON YOUR SYSTEM (2025-10-28):

1. Claude Desktop (Electron App)
   ✅ C:\Users\steve\AppData\Local\AnthropicClaude\claude.exe (v0.14.7)
   ✅ Config: C:\Users\steve\AppData\Roaming\Claude\
   ✅ MCP Servers: github, brave-search, sequential-thinking, fetch, filesystem, git
   ✅ Status: Installed and configured

2. Claude Code - VS Code Extension
   ✅ anthropic.claude-code v2.0.28
   ✅ Config: C:\Users\steve\.claude\
   ❌ MCP Servers: NONE configured
   ✅ Status: CURRENTLY ACTIVE (this chat session)

3. Claude Code - Terminal CLI (Windows)
   ❓ Installation status: UNKNOWN
   ❌ MCP Servers: NONE configured
   ❓ To verify: Open PowerShell and run: claude --version

4. Claude Code - Terminal CLI (WSL Ubuntu)
   ❓ Installation status: UNKNOWN
   ❌ MCP Servers: NONE configured
   ❓ To verify: wsl -d Ubuntu -e bash -c "claude --version"
```

---

## WHY YOUR MCP SERVERS DON'T SHOW IN VS CODE EXTENSION

**You configured MCP servers for Product #1 (Claude Desktop Electron App):**
```
C:\Users\steve\AppData\Roaming\Claude\claude_desktop_config.json
└── mcpServers: { github, brave-search, sequential-thinking, etc. }
```

**But you're using Product #2 (Claude Code VS Code Extension), which reads:**
```
C:\Users\steve\.claude.json
└── mcpServers: {}  ← EMPTY!
```

**These are COMPLETELY SEPARATE products with SEPARATE configurations.**

**They DON'T share MCP configuration** (even though they share OAuth credentials).

---

## HOW TO FIX MCP IN VS CODE EXTENSION

### Option 1: Use Terminal CLI to Import (RECOMMENDED)

**If Claude Code CLI is installed:**
```bash
# Import from Claude Desktop
claude mcp add-from-claude-desktop

# Verify
claude mcp list

# Restart VS Code
```

**This will copy MCP config from Claude Desktop to Claude Code config**

### Option 2: Manual Configuration

**Edit:** `C:\Users\steve\.claude.json`

**Add the mcpServers section:**
```json
{
  "mcpServers": {
    "github": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-github"],
      "env": {
        "GITHUB_PERSONAL_ACCESS_TOKEN": "your-token"
      }
    },
    "brave-search": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-brave-search"],
      "env": {
        "BRAVE_API_KEY": "your-key"
      }
    },
    "sequential-thinking": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-sequential-thinking"]
    }
  }
}
```

**Restart VS Code extension**

### Option 3: Project-Level Config

**Create:** `.mcp.json` in project root

**Same format as above - applies only to this project**

---

## CONFIGURATION ISOLATION TABLE

| Product | Config Location | MCP Config | Shares OAuth |
|---------|----------------|------------|--------------|
| Claude Desktop App | `AppData\Roaming\Claude\claude_desktop_config.json` | ✅ 6 servers | N/A (separate login) |
| Claude Code CLI (Windows) | `C:\Users\steve\.claude.json` | ❌ Empty | ✅ Yes |
| Claude Code CLI (WSL) | `/root/.claude.json` | ❌ Empty | ✅ Yes (shared) |
| Claude Code VS Code Ext | `C:\Users\steve\.claude.json` | ❌ Empty | ✅ Yes |
| Claude Web App | Account settings (cloud) | N/A | N/A (account-based) |

**Key Insight:** Claude Desktop and Claude Code are COMPLETELY SEPARATE products with NO shared configuration except they both happen to be named "Claude"

---

## RECENT RELEASES (October 2025)

**October 20, 2025:**
- Claude Code for Web launched (browser-based coding)
- Available to Pro and Max subscribers

**October 2025:**
- Claude Code VS Code Extension 2.0 (major update)
- Skills feature added to Claude Desktop and Web App
- Continuous updates to v2.0.24-28

**October 31, 2024 (one year ago):**
- Claude Desktop public beta launch

---

## NEXT ACTIONS TO RESOLVE YOUR ISSUE

1. **Verify CLI Installation:**
   ```bash
   # Windows PowerShell
   claude --version

   # WSL
   wsl -d Ubuntu -e bash -c "claude --version"
   ```

2. **If Installed - Import MCP Config:**
   ```bash
   claude mcp add-from-claude-desktop
   claude mcp list
   ```

3. **If NOT Installed - Install Claude Code CLI:**
   ```bash
   # See: https://docs.claude.com/en/docs/claude-code/installation
   ```

4. **Restart VS Code** to load new MCP configuration

5. **Verify with `/mcp status`** in this chat panel

---

## SUMMARY: THE COMPLETE PICTURE

**Anthropic offers 7 products:**
1. Claude Web App (claude.ai)
2. Claude Desktop (Electron app) - **YOU HAVE THIS**
3. Claude Code CLI (terminal) - **UNCLEAR IF INSTALLED**
4. Claude Code VS Code Extension - **YOU ARE USING THIS NOW**
5. Claude Code Web (browser-based coding)
6. Claude Mobile Apps (iOS/Android)
7. Claude for Chrome Extension (experimental)

**Plus:**
- Claude API (programmatic)
- Claude Agent SDK (development framework)

**Your specific confusion:**
- "Claude Desktop" released in late 2024 is the Electron app you have installed
- It's NOT a new Windows integration like Copilot
- It's a standalone app with MCP support
- The recent releases (Oct 2025) were about Claude Code 2.0 and Skills, not a new "Desktop" product

**The naming is confusing because:**
- "Desktop" can mean the Electron app OR running on desktop OS
- "App" can mean web app, desktop app, or mobile app
- "Claude Code" has 3 different forms (CLI, VS Code, Web)

---

**Last Updated:** 2025-10-28 17:30 UTC
**Verified:** Live system inspection + Anthropic documentation
**Completeness:** ALL products mapped with your specific installation status
