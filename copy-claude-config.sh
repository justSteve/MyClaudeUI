#!/bin/bash
# Copy complete Claude Code configuration to new user
# Includes: API key, skills, MCPs, plugins, settings, history

set -e

USERNAME="${1:-claude-dev}"
USER_HOME="/home/${USERNAME}"

echo "=========================================="
echo "Copying Claude Code configuration to: ${USERNAME}"
echo "=========================================="

# Check if user exists
if ! id "${USERNAME}" &>/dev/null; then
    echo "Error: User ${USERNAME} does not exist"
    echo "Run ./complete-setup.sh first"
    exit 1
fi

echo ""
echo "Copying configuration files..."

# Copy main .claude directory with all subdirectories
if [ -d "/root/.claude" ]; then
    echo "  - Copying ~/.claude/ (skills, plugins, MCPs, credentials, settings)"
    cp -r /root/.claude "${USER_HOME}/"
    echo "    ✓ Skills: claude-flow, xstate"
    echo "    ✓ Plugins: superpowers, example-skills"
    echo "    ✓ API credentials"
    echo "    ✓ Settings and history"
else
    echo "  Warning: /root/.claude not found"
fi

# Copy main config file
if [ -f "/root/.claude.json" ]; then
    echo "  - Copying ~/.claude.json (main config)"
    cp /root/.claude.json "${USER_HOME}/"
fi

# Copy backup config
if [ -f "/root/.claude.json.backup" ]; then
    echo "  - Copying ~/.claude.json.backup"
    cp /root/.claude.json.backup "${USER_HOME}/"
fi

# Copy cache directory (optional but useful for session continuity)
if [ -d "/root/.cache/claude-cli-nodejs" ]; then
    echo "  - Copying ~/.cache/claude-cli-nodejs/ (session cache)"
    mkdir -p "${USER_HOME}/.cache"
    cp -r /root/.cache/claude-cli-nodejs "${USER_HOME}/.cache/"
fi

echo ""
echo "Setting ownership..."
# Change ownership of all copied files to new user
chown -R "${USERNAME}:${USERNAME}" "${USER_HOME}/.claude" 2>/dev/null || true
chown "${USERNAME}:${USERNAME}" "${USER_HOME}/.claude.json" 2>/dev/null || true
chown "${USERNAME}:${USERNAME}" "${USER_HOME}/.claude.json.backup" 2>/dev/null || true
chown -R "${USERNAME}:${USERNAME}" "${USER_HOME}/.cache/claude-cli-nodejs" 2>/dev/null || true

echo ""
echo "=========================================="
echo "✓ Configuration Copy Complete!"
echo "=========================================="
echo ""
echo "Copied to ${USERNAME}:"
echo "  ~/.claude/"
echo "    ├── .credentials.json    (API key)"
echo "    ├── settings.json         (always-thinking enabled)"
echo "    ├── plugins/"
echo "    │   ├── superpowers"
echo "    │   └── example-skills"
echo "    ├── skills/"
echo "    │   ├── claude-flow"
echo "    │   └── xstate"
echo "    └── (history, sessions, etc.)"
echo ""
echo "  ~/.claude.json              (main config)"
echo "  ~/.cache/claude-cli-nodejs/ (session cache)"
echo ""
echo "=========================================="
echo "Next Steps:"
echo "=========================================="
echo ""
echo "1. Switch to the user:"
echo "   su - ${USERNAME}"
echo ""
echo "2. Navigate to your project:"
echo "   cd ~/projects/buildClaudeUI"
echo ""
echo "3. Run Claude Code (no API key prompt!):"
echo "   claude --dangerously-skip-permissions"
echo ""
echo "Your skills, MCPs, and settings are ready!"
echo ""
