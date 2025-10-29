# Complete Claude Product Ecosystem Map

**Created:** 2025-10-28
**Purpose:** Definitive reference for all Claude products, their configurations, and how they interact
**Status:** Verified against actual system investigation

---

## Three Distinct Products

### 1. Claude Desktop (Electron App)
**What:** Standalone desktop application for claude.ai
**Platform:** Windows/Mac/Linux native app
**Purpose:** Chat interface with extended capabilities via MCP servers

**Configuration Locations (Windows):**
```
C:\Users\steve\AppData\Roaming\Claude\
├── claude_desktop_config.json    # MCP server configuration
├── config.json                   # App settings
├── logs/                         # MCP server logs
│   ├── mcp-server-github.log
│   ├── mcp-server-brave-search.log
│   └── mcp-server-sequential-thinking.log
└── [other app data]
```

**MCP Servers Configured (as of 2025-10-28):**
- ✅ github (with PAT)
- ✅ brave-search (with API key)
- ✅ sequential-thinking
- ✅ filesystem
- ✅ fetch
- ✅ git

**Verified Status:** MCP servers ARE configured here, logs show they run

---

### 2. Claude Code - Terminal CLI
**What:** Command-line tool for coding assistance
**Platform:** Terminal/shell (WSL Ubuntu or Windows native)
**Purpose:** AI pair programming in terminal with file operations

**Two Possible Installation Locations:**

#### A. WSL Ubuntu Installation
**Config Path:** `/root/.claude/` and `/root/.claude.json`
```
/root/
├── .claude/
│   ├── .credentials.json         # OAuth tokens
│   ├── projects/                 # Session history
│   ├── todos/                    # Task tracking
│   ├── shell-snapshots/          # Shell state
│   └── ide/                      # IDE connection locks
└── .claude.json                  # Global settings
```

**Current Status (2025-10-28):**
```json
{
  "mcpServers": {},  // EMPTY - no MCP servers configured
  "enabledMcpjsonServers": [],
  "disabledMcpjsonServers": []
}
```

#### B. Windows Native Installation
**Config Path:** `C:\Users\steve\.claude\` and `C:\Users\steve\.claude.json`
```
C:\Users\steve\
├── .claude\
│   ├── .credentials.json         # OAuth tokens (SAME as WSL shares this)
│   ├── projects/                 # Session history
│   ├── todos/                    # Task tracking
│   ├── shell-snapshots/          # Shell state
│   └── ide/                      # IDE connection locks
│       └── 28395.lock           # VS Code connection
└── .claude.json                  # Global settings (30KB file)
```

**Current Status (2025-10-28):**
```json
{
  "mcpServers": {},  // EMPTY - no MCP servers configured
  "enabledMcpjsonServers": [],
  "disabledMcpjsonServers": []
}
```

**Installation Status:**
- ❓ Unknown if terminal CLI is installed in WSL
- ❓ Unknown if terminal CLI is installed in Windows
- 📝 VS Code extension uses Windows config paths

---

### 3. Claude Code - VS Code Extension
**What:** Native VS Code extension (`anthropic.claude-code`)
**Platform:** VS Code extension host (Windows process)
**Purpose:** IDE-integrated coding assistance with visual feedback

**Where It Runs:** Windows process (extension host)
**Config It Reads:** Windows Claude Code config (`C:\Users\steve\.claude\`)

**Extension Storage:**
```
C:\Users\steve\AppData\Roaming\Code\User\globalStorage\anthropic.claude-code\
[Extension-specific data, if any]
```

**Current Configuration Source:**
```
C:\Users\steve\.claude.json: "mcpServers": {}  // EMPTY
```

**Result:** `/mcp status` shows "none running" because it reads Windows Claude Code config, which has no MCP servers

---

## Critical Architectural Facts

### Configuration Isolation

**These configs are COMPLETELY SEPARATE:**
1. Claude Desktop: `AppData\Roaming\Claude\claude_desktop_config.json`
2. Claude Code (Windows): `C:\Users\steve\.claude.json`
3. Claude Code (WSL): `/root/.claude.json`

**Sharing occurs ONLY for:**
- OAuth credentials (`.credentials.json`) - Windows and WSL Claude Code share these
- Session history format (both write to `projects/` subdirectory)

### Current System State (2025-10-28)

| Product | Location | MCP Servers | Currently Used |
|---------|----------|-------------|----------------|
| Claude Desktop | Windows | ✅ 6 configured | Unknown |
| Claude Code Terminal | WSL | ❌ None | No (maybe not installed) |
| Claude Code Terminal | Windows | ❌ None | No (maybe not installed) |
| Claude Code VS Code Ext | Windows | ❌ None | ✅ YES (current session) |

### The User's Current Setup

**Active Right Now:**
```
VS Code (Windows)
  ├─ Extension: anthropic.claude-code v2.0.28
  ├─ Config Source: C:\Users\steve\.claude\
  ├─ Working Directory: \\wsl.localhost\Ubuntu\root\projects\buildClaudeUI
  ├─ Terminal: Git Bash (MINGW64)
  └─ MCP Servers: None visible
```

**Why MCP Servers Don't Show:**
1. VS Code extension reads Windows Claude Code config
2. Windows Claude Code config has `mcpServers: {}`
3. Claude Desktop's MCP servers are in different config file entirely
4. The two products don't share MCP configuration

---

## How to Configure MCP Servers for Claude Code

### Method 1: Use Terminal CLI (Requires Installation)

**If Claude Code CLI is installed:**
```bash
# Option A: Import from Claude Desktop
claude mcp add-from-claude-desktop

# Option B: Add manually
claude mcp add

# Verify
claude mcp list
```

**This will update:**
- Windows: `C:\Users\steve\.claude.json`
- WSL: `/root/.claude.json` (if running in WSL)

**Then:** VS Code extension will see them on next restart

### Method 2: Manual Configuration (Not Recommended)

**Edit the config file directly:**
```json
// C:\Users\steve\.claude.json
{
  "mcpServers": {
    "github": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-github"],
      "env": {
        "GITHUB_PERSONAL_ACCESS_TOKEN": "your-token-here"
      }
    }
  }
}
```

**Restart VS Code extension to load**

### Method 3: Project-Level Configuration

**Create `.mcp.json` in project root:**
```json
{
  "mcpServers": {
    "github": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-github"]
    }
  }
}
```

**Scope:** Only applies to this project

---

## Path Resolution Rules

### When Running VS Code Extension

**Configuration Priority:**
1. Project `.mcp.json` (if exists)
2. `C:\Users\steve\.claude\settings.local.json` (project-specific overrides)
3. `C:\Users\steve\.claude\settings.json` (user settings)
4. `C:\Users\steve\.claude.json` (global settings)

**File Operations:**
- Reads/writes use WSL paths when workspace is WSL: `\\wsl.localhost\Ubuntu\...`
- But config still read from Windows: `C:\Users\steve\.claude\`

### When Running Terminal CLI in WSL

**Configuration Priority:**
1. Project `.mcp.json` (if exists)
2. `/root/.claude/settings.local.json` (project-specific overrides)
3. `/root/.claude/settings.json` (user settings)
4. `/root/.claude.json` (global settings)

**File Operations:**
- Uses native WSL paths: `/root/projects/...`

### When Running Terminal CLI in Windows

**Configuration Priority:**
1. Project `.mcp.json` (if exists)
2. `C:\Users\steve\.claude\settings.local.json`
3. `C:\Users\steve\.claude\settings.json`
4. `C:\Users\steve\.claude.json`

**File Operations:**
- Uses Windows paths: `C:\Users\steve\...`
- Can access WSL via: `\\wsl.localhost\Ubuntu\...`

---

## Questions to Resolve

### Immediate Unknowns

1. **Is Claude Code Terminal CLI installed?**
   - Windows: Check if `claude` command exists in PATH
   - WSL: Check if `claude` command exists in WSL PATH

2. **Which config should be primary?**
   - Currently using: VS Code Extension → Windows config
   - User may also use: Terminal CLI → WSL or Windows config

3. **Should MCP servers be configured once or multiple times?**
   - Each product/location needs its own config
   - Or: Use project-level `.mcp.json` for consistency

### Strategic Decisions Needed

1. **Primary Development Environment**
   - Keep using VS Code Extension (Windows-based)?
   - Migrate to Terminal CLI in WSL?
   - Use both (hybrid approach)?

2. **MCP Server Strategy**
   - Configure globally for Claude Code (Windows config)?
   - Configure per-project (`.mcp.json` files)?
   - Keep Claude Desktop separate with its own servers?

3. **File Location Strategy**
   - Keep projects in WSL: `\\wsl.localhost\Ubuntu\root\projects\`?
   - Move to Windows: `C:\Users\steve\projects\`?
   - Current hybrid causes path confusion

---

## Recommendations

### Short Term (Immediate)

1. **Verify Terminal CLI Installation:**
   ```bash
   # In Git Bash
   which claude

   # In WSL
   wsl -d Ubuntu -e bash -c "which claude"
   ```

2. **If installed, configure MCP servers:**
   ```bash
   claude mcp add-from-claude-desktop
   ```

3. **Restart VS Code** to pick up new MCP configuration

### Medium Term (This Week)

1. **Document which Claude product is used when:**
   - Daily coding → VS Code Extension
   - Quick scripts → Terminal CLI
   - Chat/research → Claude Desktop

2. **Standardize on configuration location:**
   - Recommendation: Windows (`C:\Users\steve\.claude\`)
   - Reason: VS Code extension requires Windows config
   - Trade-off: WSL terminal CLI would need Windows config too

3. **Create project-level `.mcp.json` files:**
   - For projects needing specific MCP servers
   - Portable across machines
   - Git-committable (without secrets)

### Long Term (Future)

1. **Consider migrating projects to Windows filesystem:**
   - Eliminates path translation complexity
   - Better performance for Windows tools
   - Trade-off: Lose native Linux tooling

2. **Establish "Claude usage patterns" documentation:**
   - When to use which product
   - How configs interact
   - Troubleshooting guide

3. **Backup strategy for all Claude configs:**
   - Claude Desktop: `AppData\Roaming\Claude\`
   - Claude Code: `C:\Users\steve\.claude\`
   - Claude Code WSL: `/root/.claude\` (if using)

---

## The Bottom Line

**Why your MCP servers don't show in VS Code extension:**

```
Claude Desktop config:     C:\Users\...\AppData\Roaming\Claude\claude_desktop_config.json
                           ↓
                           HAS MCP SERVERS: github, brave-search, etc.
                           ↓
                           (Used by Claude Desktop app only)

VS Code Extension reads:   C:\Users\steve\.claude.json
                           ↓
                           "mcpServers": {}  ← EMPTY
                           ↓
                           /mcp status → "none running"
```

**These are separate products with separate configs.**

**To fix:** Configure MCP servers in Claude Code's config, not Claude Desktop's config.

---

**Last Updated:** 2025-10-28 14:45 UTC
**Verified Against:** Live system inspection
**Next Action:** Verify if `claude` CLI is installed, then configure MCP servers for Claude Code
