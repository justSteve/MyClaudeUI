# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This repository contains design documents for improving the Claude Code developer experience, specifically focused on:

1. **Terminal Integration** - Eliminating copy-paste friction when sharing terminal output with Claude
2. **Console Output Refinements** - Improving navigation and logging of Claude's responses

## Repository Structure

* `/docs/plans/` - Design documents for planned features
  * `2025-10-24-claude-terminal-integration-design.md` - Hotkey-triggered terminal output capture
  * `2025-10-24-console-output-refinements-design.md` - IDE Protocol for output management
  * `2025-10-24-integration-architecture.md` - Unified integration specification
* `.claude/` - Claude Code configuration and settings

## Project Context

This is a design repository for Claude Code UI improvements. The two main design initiatives are:

### 1. Terminal Output Capture (Input Enhancement)

* **Goal:** Eliminate manual copy-paste of terminal output
* **Approach:** Native Claude Code integration with hotkey capture (Ctrl+Shift+C)
* **Key Feature:** Automatic context injection of command outputs

### 2. Console Output Management (Output Enhancement)

* **Goal:** Fix Page Up/Down navigation and add automatic session logging
* **Approach:** IDE Protocol server architecture with VS Code integration
* **Key Features:**
  * Dedicated Claude panel in VS Code
  * Automatic markdown session logs in `.claude/logs/YYYY-MM/project/`
  * Terminal fallback with pager mode

## Current Implementation Status

### ✅ Phase 1: Session Logger (COMPLETE)
We've implemented a basic markdown session logger that writes real-time logs of conversations:

**What's Built:**

* `src/session-logger.ts` - Core logging module
* `src/test-logger.ts` - Demo/test script
* Logs written to `.claude/logs/YYYY-MM/project/YYYY-MM-DD-HHMM-description.md`
* Clean markdown format with YAML frontmatter
* Timestamps, token tracking, and metadata

**Usage:**
```bash
npm run demo  # Run the demo
```

**Log Location:**
```
.claude/logs/2025-10/buildClaudeUI/2025-10-27-1522-session-logger-demo.md
```

### 🔨 Phase 2: File Watcher Viewer (NEXT)
**Goal:** Create a real-time viewer that displays the markdown logs as they're written

**Tasks:**

1. Add `chokidar` dependency for reliable file watching
2. Create `src/log-viewer.ts` that:
   * Watches the active log file for changes
   * Renders markdown to terminal using `marked-terminal` or similar
   * Auto-scrolls to latest content
   * Clears and re-renders on updates
3. Add keyboard controls:
   * `q` to quit
   * `r` to reload
   * Arrow keys for manual scrolling
4. Create CLI command: `npm run watch-session [logfile]`
5. Test with live session logging

**Reference Implementation:**

* Study https://github.com/esc5221/claude-viewer for patterns
* Uses Electron + file watching for desktop app
* We're building terminal-first version

**Success Criteria:**

* Can view logs in real-time as they update
* Markdown renders cleanly in terminal
* Low latency (<100ms from write to display)

### 🎯 Phase 3: Integration (FUTURE)

* Hook logger into actual Claude Code sessions
* Create VS Code extension (per design doc)
* Bidirectional navigation (like claude-viewer's `ccviewer` command)

## Development Notes

**Build Commands:**
```bash
npm install          # Install dependencies
npm run demo         # Run session logger demo
npm run build        # Compile TypeScript
npm run watch        # Watch mode for development
```

## Development Environment Management

### Complete Dev Profile Collection System

This repository includes infrastructure for capturing and restoring complete development environment profiles. This is essential for:
- Creating new users with identical dev environments
- Backing up development configurations
- Moving between machines or WSL instances
- Onboarding team members with standardized setups

### Available Scripts

#### 1. `collect-dev-profile.sh`
**Purpose:** Creates a comprehensive snapshot of your development environment

**Collects:**

* Shell configuration (.bashrc, .zshrc, aliases, custom scripts)
* Git config and global ignore files
* SSH public keys and configuration
* GPG key listings (keys themselves require manual export)
* Claude Code complete setup (credentials, skills, MCPs, plugins)
* Python environment (pyenv versions, pip packages)
* Node.js environment (nvm versions, global npm packages)
* System package lists (apt/dpkg)
* Tool configurations (vim, tmux, docker, VS Code)
* Environment variables

**Usage:**
```bash
# Collect profile to default location (.dev-profile/)
./collect-dev-profile.sh

# Or specify custom directory
./collect-dev-profile.sh /path/to/backup

# Creates both directory and .tar.gz archive
```

**Output:**

* Directory with organized profile structure
* MANIFEST.txt with inventory and system info
* Compressed archive: `dev-profile-YYYYMMDD_HHMMSS.tar.gz`

**Security Notes:**

* SSH private keys are NOT collected (add manually if needed)
* GPG private keys are NOT exported (export separately)
* Claude Code API credentials ARE included in the backup
* Archive should be stored securely

#### 2. `restore-dev-profile.sh`
**Purpose:** Applies a collected profile to a new user or machine

**Features:**

* Accepts directory or .tar.gz archive
* Dry-run mode for preview
* Automatic ownership assignment
* Shows manual steps for package installation

**Usage:**
```bash
# Preview what would be restored (dry-run)
sudo ./restore-dev-profile.sh .dev-profile claude-dev dry-run

# Restore from directory
sudo ./restore-dev-profile.sh .dev-profile claude-dev

# Restore from archive
sudo ./restore-dev-profile.sh dev-profile-20251024_143000.tar.gz claude-dev

# Restore to current user
./restore-dev-profile.sh .dev-profile
```

**Post-Restore Steps:**

The script will show commands to:

1. Install Python packages: `pip3 install -r python/global-pip-packages.txt`
2. Install Node packages: `npm install -g @anthropic-ai/claude-code`
3. Manually copy SSH private keys
4. Import GPG keys

### User Creation Workflow

For creating a new development user with complete environment:

```bash
# 1. Collect profile from existing user (as root or source user)
cd /root/projects/buildClaudeUI
./collect-dev-profile.sh

# 2. Create user with basic setup
./complete-setup.sh claude-dev

# 3. Restore complete profile
./restore-dev-profile.sh .dev-profile claude-dev

# 4. Switch to new user and verify
su - claude-dev
claude --version
python3 --version
node --version
```

### WSL + VS Code Integration

**Issue:** Running as root in WSL prevents `--dangerously-skip-permissions` flag

**Solution:** Use VS Code Remote-WSL with non-root user

**Setup:**
1. Create non-root user with complete dev profile (use scripts above)
2. Set as WSL default user:
   ```powershell
   wsl --set-default-user claude-dev
   ```
3. Connect VS Code Remote-WSL (extension: "Remote - WSL")
4. VS Code server runs as `claude-dev`, not root
5. Claude Code works with `--dangerously-skip-permissions` in integrated terminal

**Alternative:** Launch directly from Windows:
```powershell
wsl -u claude-dev -e bash -lic "cd ~/projects/buildClaudeUI && code ."
```

### Profile Structure

```
.dev-profile/
├── MANIFEST.txt              # Complete inventory and system info
├── shell/                    # Shell configs and scripts
│   ├── .bashrc
│   ├── .bash_profile
│   └── bin/                  # Custom scripts
├── git/                      # Git configuration
│   ├── .gitconfig
│   └── .gitignore_global
├── keys/                     # SSH/GPG configs
│   ├── ssh/
│   │   ├── config
│   │   ├── known_hosts
│   │   └── *.pub             # Public keys only
│   └── gpg/
│       └── *-keys-list.txt
├── claude/                   # Complete Claude Code setup
│   ├── .claude/
│   │   ├── .credentials.json
│   │   ├── settings.json
│   │   ├── plugins/
│   │   └── skills/
│   └── .claude.json
├── python/                   # Python environment
│   ├── pyenv-versions.txt
│   ├── global-pip-packages.txt
│   └── python-info.txt
├── node/                     # Node.js environment
│   ├── nvm-versions.txt
│   ├── global-npm-packages.txt
│   └── node-info.txt
├── system/                   # System packages
│   ├── apt-packages.txt
│   ├── environment.txt
│   └── usr-local-bin.txt
└── configs/                  # Tool configurations
    ├── .vimrc
    ├── .tmux.conf
    ├── nvim/
    ├── docker/
    └── vscode/
        └── extensions.txt
```

### Best Practices

1. **Regular Backups:**
   * Run `collect-dev-profile.sh` weekly or after major environment changes
   * Store archives securely (they contain API keys)
   * Version control MANIFEST.txt to track environment evolution

2. **Team Onboarding:**
   * Share sanitized profiles (remove credentials first)
   * Document custom modifications in MANIFEST.txt
   * Use restore dry-run to preview before applying

3. **Multi-Machine Sync:**
   * Keep profiles in sync across development machines
   * Use git to version control non-sensitive configs
   * Automate with cron or CI/CD

4. **Security:**
   * Never commit profiles with credentials to public repos
   * Store SSH/GPG keys separately from profile archives
   * Review MANIFEST.txt before sharing profiles

## Claude Code Settings

The repository has configured permissions for:

* Brainstorming skill usage
* Directory creation (`mkdir`)
* Git operations (init, add, commit)

When working on implementation, consider both designs as complementary features that together create a seamless developer-Claude interaction loop.