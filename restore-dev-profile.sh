#!/bin/bash
# Restore development environment profile to a user
# Can restore from directory or archive

set -e

PROFILE_SOURCE="${1}"
TARGET_USER="${2:-$(whoami)}"
DRY_RUN="${3:-false}"

if [ -z "$PROFILE_SOURCE" ]; then
    echo "Usage: $0 <profile-dir-or-archive> [target-user] [dry-run]"
    echo ""
    echo "Examples:"
    echo "  $0 .dev-profile claude-dev"
    echo "  $0 dev-profile-20251024_143000.tar.gz claude-dev"
    echo "  $0 .dev-profile claude-dev dry-run  # Preview only"
    exit 1
fi

# Check if running as root (needed to restore to another user)
if [ "$TARGET_USER" != "$(whoami)" ] && [ "$(id -u)" -ne 0 ]; then
    echo "Error: Must run as root to restore profile to another user"
    echo "Run: sudo $0 $@"
    exit 1
fi

TARGET_HOME=$(eval echo "~${TARGET_USER}")

if [ "$DRY_RUN" = "dry-run" ]; then
    echo "=========================================="
    echo "DRY RUN MODE - No changes will be made"
    echo "=========================================="
    COPY_CMD="echo [DRY-RUN] Would copy"
    MKDIR_CMD="echo [DRY-RUN] Would create"
else
    COPY_CMD="cp"
    MKDIR_CMD="mkdir -p"
fi

echo "=========================================="
echo "Restoring Development Profile"
echo "=========================================="
echo "Source: ${PROFILE_SOURCE}"
echo "Target User: ${TARGET_USER}"
echo "Target Home: ${TARGET_HOME}"
echo ""

# Handle archive or directory
PROFILE_DIR=""
if [ -f "$PROFILE_SOURCE" ]; then
    echo "Extracting archive..."
    TEMP_DIR=$(mktemp -d)
    tar -xzf "$PROFILE_SOURCE" -C "$TEMP_DIR"
    PROFILE_DIR="$TEMP_DIR/$(ls -1 $TEMP_DIR | head -1)"
    echo "✓ Extracted to ${PROFILE_DIR}"
    echo ""
elif [ -d "$PROFILE_SOURCE" ]; then
    PROFILE_DIR="$PROFILE_SOURCE"
else
    echo "Error: ${PROFILE_SOURCE} is neither a file nor directory"
    exit 1
fi

# Show manifest
if [ -f "${PROFILE_DIR}/MANIFEST.txt" ]; then
    echo "Profile Manifest:"
    echo "---"
    head -20 "${PROFILE_DIR}/MANIFEST.txt"
    echo "---"
    echo ""
fi

# Confirmation
if [ "$DRY_RUN" != "dry-run" ]; then
    read -p "Restore this profile to ${TARGET_USER}? (yes/no): " confirm
    if [ "$confirm" != "yes" ]; then
        echo "Aborted."
        exit 0
    fi
    echo ""
fi

echo "1. Shell Configuration"
if [ -d "${PROFILE_DIR}/shell" ]; then
    for file in "${PROFILE_DIR}/shell"/{.bashrc,.bash_profile,.profile,.zshrc,.zshenv,.bash_aliases,.inputrc}; do
        if [ -f "$file" ]; then
            filename=$(basename "$file")
            $COPY_CMD "$file" "${TARGET_HOME}/${filename}"
            echo "   ✓ ${filename}"
        fi
    done

    if [ -d "${PROFILE_DIR}/shell/bin" ]; then
        $MKDIR_CMD "${TARGET_HOME}/bin"
        $COPY_CMD -r "${PROFILE_DIR}/shell/bin"/* "${TARGET_HOME}/bin/" 2>/dev/null || true
        echo "   ✓ ~/bin/ scripts"
    fi
fi

echo ""
echo "2. Git Configuration"
if [ -d "${PROFILE_DIR}/git" ]; then
    [ -f "${PROFILE_DIR}/git/.gitconfig" ] && $COPY_CMD "${PROFILE_DIR}/git/.gitconfig" "${TARGET_HOME}/"
    [ -f "${PROFILE_DIR}/git/.gitignore_global" ] && $COPY_CMD "${PROFILE_DIR}/git/.gitignore_global" "${TARGET_HOME}/"
    echo "   ✓ Git configs"
fi

echo ""
echo "3. SSH Configuration"
if [ -d "${PROFILE_DIR}/keys/ssh" ]; then
    $MKDIR_CMD "${TARGET_HOME}/.ssh"
    [ -f "${PROFILE_DIR}/keys/ssh/config" ] && $COPY_CMD "${PROFILE_DIR}/keys/ssh/config" "${TARGET_HOME}/.ssh/"
    [ -f "${PROFILE_DIR}/keys/ssh/known_hosts" ] && $COPY_CMD "${PROFILE_DIR}/keys/ssh/known_hosts" "${TARGET_HOME}/.ssh/"
    $COPY_CMD "${PROFILE_DIR}/keys/ssh"/*.pub "${TARGET_HOME}/.ssh/" 2>/dev/null || true

    if [ "$DRY_RUN" != "dry-run" ]; then
        chmod 700 "${TARGET_HOME}/.ssh"
        chmod 644 "${TARGET_HOME}/.ssh"/*.pub 2>/dev/null || true
        chmod 600 "${TARGET_HOME}/.ssh/config" 2>/dev/null || true
    fi
    echo "   ✓ SSH config and public keys"
    echo "   ⚠ Remember to copy private keys manually!"
fi

echo ""
echo "4. Claude Code Configuration"
if [ -d "${PROFILE_DIR}/claude" ]; then
    $MKDIR_CMD "${TARGET_HOME}/.claude"
    $COPY_CMD -r "${PROFILE_DIR}/claude/.claude"/* "${TARGET_HOME}/.claude/" 2>/dev/null || true
    [ -f "${PROFILE_DIR}/claude/.claude.json" ] && $COPY_CMD "${PROFILE_DIR}/claude/.claude.json" "${TARGET_HOME}/"
    echo "   ✓ Claude Code (credentials, skills, MCPs, plugins)"
fi

echo ""
echo "5. Python Environment"
if [ -d "${PROFILE_DIR}/python" ]; then
    # pip config
    if [ -f "${PROFILE_DIR}/python/pip/pip.conf" ]; then
        $MKDIR_CMD "${TARGET_HOME}/.pip"
        $COPY_CMD "${PROFILE_DIR}/python/pip/pip.conf" "${TARGET_HOME}/.pip/"
    fi

    # Show what needs to be installed
    if [ -f "${PROFILE_DIR}/python/global-pip-packages.txt" ]; then
        echo "   ℹ To restore pip packages, run as ${TARGET_USER}:"
        echo "     pip3 install -r ${PROFILE_DIR}/python/global-pip-packages.txt"
    fi

    if [ -f "${PROFILE_DIR}/python/pyenv-versions.txt" ]; then
        echo "   ℹ pyenv versions to install:"
        cat "${PROFILE_DIR}/python/pyenv-versions.txt"
    fi
    echo "   ✓ Python config (manual package install needed)"
fi

echo ""
echo "6. Node.js Environment"
if [ -d "${PROFILE_DIR}/node" ]; then
    if [ -f "${PROFILE_DIR}/node/nvm-versions.txt" ]; then
        echo "   ℹ Node versions to install with nvm:"
        cat "${PROFILE_DIR}/node/nvm-versions.txt"
    fi

    if [ -f "${PROFILE_DIR}/node/global-npm-packages.txt" ]; then
        echo "   ℹ To restore global npm packages, run as ${TARGET_USER}:"
        echo "     npm install -g \$(cat ${PROFILE_DIR}/node/global-npm-packages.txt | awk '{print \$1}' | grep -v '^/' | head -20)"
    fi
    echo "   ✓ Node config (manual package install needed)"
fi

echo ""
echo "7. Development Tools"
if [ -d "${PROFILE_DIR}/configs" ]; then
    [ -f "${PROFILE_DIR}/configs/.vimrc" ] && $COPY_CMD "${PROFILE_DIR}/configs/.vimrc" "${TARGET_HOME}/"
    [ -f "${PROFILE_DIR}/configs/.tmux.conf" ] && $COPY_CMD "${PROFILE_DIR}/configs/.tmux.conf" "${TARGET_HOME}/"

    if [ -d "${PROFILE_DIR}/configs/.vim" ]; then
        $COPY_CMD -r "${PROFILE_DIR}/configs/.vim" "${TARGET_HOME}/" 2>/dev/null || true
    fi

    if [ -d "${PROFILE_DIR}/configs/nvim" ]; then
        $MKDIR_CMD "${TARGET_HOME}/.config"
        $COPY_CMD -r "${PROFILE_DIR}/configs/nvim" "${TARGET_HOME}/.config/" 2>/dev/null || true
    fi

    if [ -d "${PROFILE_DIR}/configs/docker" ]; then
        $MKDIR_CMD "${TARGET_HOME}/.docker"
        $COPY_CMD "${PROFILE_DIR}/configs/docker/config.json" "${TARGET_HOME}/.docker/" 2>/dev/null || true
    fi

    if [ -f "${PROFILE_DIR}/configs/vscode/extensions.txt" ]; then
        echo "   ℹ To restore VS Code extensions, run:"
        echo "     cat ${PROFILE_DIR}/configs/vscode/extensions.txt | xargs -L 1 code --install-extension"
    fi

    echo "   ✓ Tool configurations"
fi

echo ""
echo "8. Setting Ownership"
if [ "$DRY_RUN" != "dry-run" ] && [ "$(id -u)" -eq 0 ]; then
    chown -R "${TARGET_USER}:${TARGET_USER}" "${TARGET_HOME}/.bashrc" 2>/dev/null || true
    chown -R "${TARGET_USER}:${TARGET_USER}" "${TARGET_HOME}/.bash_profile" 2>/dev/null || true
    chown -R "${TARGET_USER}:${TARGET_USER}" "${TARGET_HOME}/.profile" 2>/dev/null || true
    chown -R "${TARGET_USER}:${TARGET_USER}" "${TARGET_HOME}/.zshrc" 2>/dev/null || true
    chown -R "${TARGET_USER}:${TARGET_USER}" "${TARGET_HOME}/.gitconfig" 2>/dev/null || true
    chown -R "${TARGET_USER}:${TARGET_USER}" "${TARGET_HOME}/.ssh" 2>/dev/null || true
    chown -R "${TARGET_USER}:${TARGET_USER}" "${TARGET_HOME}/.claude" 2>/dev/null || true
    chown -R "${TARGET_USER}:${TARGET_USER}" "${TARGET_HOME}/.claude.json" 2>/dev/null || true
    chown -R "${TARGET_USER}:${TARGET_USER}" "${TARGET_HOME}/bin" 2>/dev/null || true
    echo "   ✓ Ownership set to ${TARGET_USER}"
fi

echo ""
echo "=========================================="
echo "✓ Profile Restore Complete!"
echo "=========================================="
echo ""
echo "Restored to: ${TARGET_HOME}"
echo ""
echo "Next Steps:"
echo ""
echo "1. Switch to user and verify:"
echo "   su - ${TARGET_USER}"
echo "   source ~/.bashrc"
echo ""
echo "2. Manually restore (if needed):"
if [ -f "${PROFILE_DIR}/python/global-pip-packages.txt" ]; then
    echo "   - Python packages:"
    echo "     pip3 install -r ${PROFILE_DIR}/python/global-pip-packages.txt"
fi
if [ -f "${PROFILE_DIR}/node/global-npm-packages.txt" ]; then
    echo "   - Node packages (after installing nvm + node):"
    echo "     npm install -g @anthropic-ai/claude-code"
fi
echo "   - SSH private keys (copy manually to ~/.ssh/)"
echo "   - GPG keys (import with gpg --import)"
echo ""
echo "3. Test Claude Code:"
echo "   cd ~/projects/buildClaudeUI"
echo "   claude --dangerously-skip-permissions"
echo ""

# Cleanup temp
if [ -f "$PROFILE_SOURCE" ] && [ -d "$TEMP_DIR" ]; then
    rm -rf "$TEMP_DIR"
fi
