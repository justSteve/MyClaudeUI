#!/bin/bash
# Collect complete development environment profile
# This creates a portable snapshot of your entire dev setup

set -e

PROFILE_DIR="${1:-./.dev-profile}"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
ARCHIVE_NAME="dev-profile-${TIMESTAMP}.tar.gz"

echo "=========================================="
echo "Collecting Development Profile"
echo "=========================================="
echo "Target: ${PROFILE_DIR}"
echo ""

# Create profile directory structure
mkdir -p "${PROFILE_DIR}"/{shell,git,claude,python,node,system,configs,keys,tools}

echo "1. Shell Configuration"
echo "   Collecting shell configs..."
for file in .bashrc .bash_profile .profile .zshrc .zshenv .bash_aliases .inputrc; do
    if [ -f "${HOME}/${file}" ]; then
        cp "${HOME}/${file}" "${PROFILE_DIR}/shell/"
        echo "   ✓ ${file}"
    fi
done

# Collect custom scripts
if [ -d "${HOME}/bin" ]; then
    cp -r "${HOME}/bin" "${PROFILE_DIR}/shell/"
    echo "   ✓ ~/bin/ directory"
fi

echo ""
echo "2. Git Configuration"
echo "   Collecting git configs..."
if [ -f "${HOME}/.gitconfig" ]; then
    cp "${HOME}/.gitconfig" "${PROFILE_DIR}/git/"
    echo "   ✓ .gitconfig"
fi
if [ -f "${HOME}/.gitignore_global" ]; then
    cp "${HOME}/.gitignore_global" "${PROFILE_DIR}/git/"
    echo "   ✓ .gitignore_global"
fi

echo ""
echo "3. SSH Keys"
echo "   Collecting SSH configuration..."
if [ -d "${HOME}/.ssh" ]; then
    mkdir -p "${PROFILE_DIR}/keys/ssh"
    # Copy config and known_hosts (not private keys by default for security)
    [ -f "${HOME}/.ssh/config" ] && cp "${HOME}/.ssh/config" "${PROFILE_DIR}/keys/ssh/"
    [ -f "${HOME}/.ssh/known_hosts" ] && cp "${HOME}/.ssh/known_hosts" "${PROFILE_DIR}/keys/ssh/"

    # List available keys (but don't copy by default)
    echo "   ⚠ SSH private keys found (not copied for security):"
    ls -1 "${HOME}/.ssh/"id_* 2>/dev/null | grep -v ".pub" | while read key; do
        echo "     - $(basename $key)"
    done

    # Copy public keys
    cp "${HOME}/.ssh/"*.pub "${PROFILE_DIR}/keys/ssh/" 2>/dev/null || true
    echo "   ✓ SSH public keys and config"
fi

echo ""
echo "4. GPG Keys"
echo "   Collecting GPG configuration..."
if command -v gpg &> /dev/null; then
    mkdir -p "${PROFILE_DIR}/keys/gpg"
    gpg --list-secret-keys > "${PROFILE_DIR}/keys/gpg/secret-keys-list.txt" 2>/dev/null || true
    gpg --list-keys > "${PROFILE_DIR}/keys/gpg/public-keys-list.txt" 2>/dev/null || true
    echo "   ✓ GPG key lists (keys themselves not exported)"
fi

echo ""
echo "5. Claude Code Configuration"
echo "   Collecting Claude Code setup..."
if [ -d "${HOME}/.claude" ]; then
    cp -r "${HOME}/.claude" "${PROFILE_DIR}/claude/"
    echo "   ✓ ~/.claude/ (credentials, skills, MCPs, plugins)"
fi
if [ -f "${HOME}/.claude.json" ]; then
    cp "${HOME}/.claude.json" "${PROFILE_DIR}/claude/"
    echo "   ✓ .claude.json"
fi
if [ -d "${HOME}/.cache/claude-cli-nodejs" ]; then
    # Don't copy the full cache, just list what's there
    ls -la "${HOME}/.cache/claude-cli-nodejs" > "${PROFILE_DIR}/claude/cache-inventory.txt"
    echo "   ✓ Claude cache inventory"
fi

echo ""
echo "6. Python Environment"
echo "   Collecting Python setup..."

# Python version managers
if [ -d "${HOME}/.pyenv" ]; then
    cp -r "${HOME}/.pyenv/version" "${PROFILE_DIR}/python/" 2>/dev/null || true
    pyenv versions --bare > "${PROFILE_DIR}/python/pyenv-versions.txt" 2>/dev/null || true
    echo "   ✓ pyenv configuration"
fi

# pip config
if [ -f "${HOME}/.pip/pip.conf" ]; then
    mkdir -p "${PROFILE_DIR}/python/pip"
    cp "${HOME}/.pip/pip.conf" "${PROFILE_DIR}/python/pip/"
    echo "   ✓ pip config"
fi

# Global pip packages
pip3 list --format=freeze > "${PROFILE_DIR}/python/global-pip-packages.txt" 2>/dev/null || true
echo "   ✓ Global pip packages list"

# Python path/env
echo "PYTHON_PATH=$(which python3 2>/dev/null)" > "${PROFILE_DIR}/python/python-info.txt"
echo "PYTHON_VERSION=$(python3 --version 2>/dev/null)" >> "${PROFILE_DIR}/python/python-info.txt"

echo ""
echo "7. Node.js Environment"
echo "   Collecting Node.js setup..."

# nvm
if [ -d "${HOME}/.nvm" ]; then
    [ -f "${HOME}/.nvm/alias/default" ] && cp "${HOME}/.nvm/alias/default" "${PROFILE_DIR}/node/" 2>/dev/null
    export NVM_DIR="$HOME/.nvm"
    [ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"
    nvm list > "${PROFILE_DIR}/node/nvm-versions.txt" 2>/dev/null || true
    echo "   ✓ nvm configuration"
fi

# Global npm packages
if command -v npm &> /dev/null; then
    npm list -g --depth=0 > "${PROFILE_DIR}/node/global-npm-packages.txt" 2>/dev/null || true
    echo "   ✓ Global npm packages list"
fi

# Node version
echo "NODE_PATH=$(which node 2>/dev/null)" > "${PROFILE_DIR}/node/node-info.txt"
echo "NODE_VERSION=$(node --version 2>/dev/null)" >> "${PROFILE_DIR}/node/node-info.txt"
echo "NPM_VERSION=$(npm --version 2>/dev/null)" >> "${PROFILE_DIR}/node/node-info.txt"

echo ""
echo "8. System Packages"
echo "   Collecting system package lists..."

# APT packages (Debian/Ubuntu)
if command -v dpkg &> /dev/null; then
    dpkg --get-selections > "${PROFILE_DIR}/system/apt-packages.txt"
    echo "   ✓ APT packages"
fi

# Manually installed packages (often in /usr/local)
ls -la /usr/local/bin > "${PROFILE_DIR}/system/usr-local-bin.txt" 2>/dev/null || true

echo ""
echo "9. Development Tools Configuration"
echo "   Collecting tool configs..."

# Vim/Neovim
[ -f "${HOME}/.vimrc" ] && cp "${HOME}/.vimrc" "${PROFILE_DIR}/configs/"
[ -d "${HOME}/.vim" ] && cp -r "${HOME}/.vim" "${PROFILE_DIR}/configs/" 2>/dev/null || true
[ -d "${HOME}/.config/nvim" ] && cp -r "${HOME}/.config/nvim" "${PROFILE_DIR}/configs/" 2>/dev/null || true

# Tmux
[ -f "${HOME}/.tmux.conf" ] && cp "${HOME}/.tmux.conf" "${PROFILE_DIR}/configs/"

# Docker
[ -f "${HOME}/.docker/config.json" ] && mkdir -p "${PROFILE_DIR}/configs/docker" && cp "${HOME}/.docker/config.json" "${PROFILE_DIR}/configs/docker/"

# VS Code (if settings sync isn't used)
if [ -d "${HOME}/.vscode-server" ]; then
    mkdir -p "${PROFILE_DIR}/configs/vscode"
    find "${HOME}/.vscode-server" -name "settings.json" -o -name "keybindings.json" | while read f; do
        cp "$f" "${PROFILE_DIR}/configs/vscode/$(basename $(dirname $f))-$(basename $f)" 2>/dev/null
    done
    code --list-extensions > "${PROFILE_DIR}/configs/vscode/extensions.txt" 2>/dev/null || true
fi

echo "   ✓ Tool configurations"

echo ""
echo "10. Environment Variables"
echo "    Collecting environment..."

# Capture current environment (sanitized)
env | sort | grep -v -E "^(PWD|OLDPWD|_|SHLVL)" > "${PROFILE_DIR}/system/environment.txt"
echo "   ✓ Environment variables"

echo ""
echo "11. Creating Manifest"
echo "    Generating inventory..."

cat > "${PROFILE_DIR}/MANIFEST.txt" << EOF
Development Profile Snapshot
========================================
Created: $(date)
User: $(whoami)
Hostname: $(hostname)
OS: $(uname -a)
========================================

Contents:
$(tree -L 2 "${PROFILE_DIR}" 2>/dev/null || find "${PROFILE_DIR}" -type f -o -type d)

========================================
Installed Tools:
$(command -v python3 && python3 --version || echo "Python3: not found")
$(command -v node && node --version || echo "Node: not found")
$(command -v npm && npm --version || echo "npm: not found")
$(command -v git && git --version || echo "git: not found")
$(command -v docker && docker --version || echo "docker: not found")
$(command -v claude && claude --version || echo "claude: not found")
========================================
EOF

echo "   ✓ Manifest created"

echo ""
echo "12. Creating Archive"
echo "    Compressing profile..."

tar -czf "${ARCHIVE_NAME}" -C "$(dirname ${PROFILE_DIR})" "$(basename ${PROFILE_DIR})"
echo "   ✓ Archive: ${ARCHIVE_NAME}"

echo ""
echo "=========================================="
echo "✓ Profile Collection Complete!"
echo "=========================================="
echo ""
echo "Profile saved to:"
echo "  Directory: ${PROFILE_DIR}"
echo "  Archive:   ${ARCHIVE_NAME}"
echo ""
echo "Contents:"
echo "  - Shell configs (.bashrc, etc.)"
echo "  - Git config and ignore files"
echo "  - SSH public keys and config"
echo "  - GPG key lists"
echo "  - Claude Code (credentials, skills, MCPs, plugins)"
echo "  - Python environment (pyenv, pip packages)"
echo "  - Node.js environment (nvm, npm packages)"
echo "  - System package lists"
echo "  - Tool configurations (vim, tmux, docker, vscode)"
echo "  - Environment variables"
echo ""
echo "⚠ Security Notes:"
echo "  - SSH private keys NOT included (add manually if needed)"
echo "  - GPG keys NOT exported (export separately if needed)"
echo "  - Credentials in Claude config ARE included"
echo ""
echo "Next steps:"
echo "  1. Review ${PROFILE_DIR}/MANIFEST.txt"
echo "  2. Use restore-dev-profile.sh to apply to new user/machine"
echo "  3. Store ${ARCHIVE_NAME} securely (contains API keys!)"
echo ""
