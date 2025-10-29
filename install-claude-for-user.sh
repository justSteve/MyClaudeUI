#!/bin/bash
# Install Node.js (via nvm) and Claude Code for the new user

set -e

USERNAME="${1:-claude-dev}"

echo "=========================================="
echo "Installing Node.js and Claude Code for: ${USERNAME}"
echo "=========================================="

# Switch to the user and run installation commands
sudo -i -u "${USERNAME}" bash << 'EOF'
# Install nvm (Node Version Manager)
if [ ! -d "$HOME/.nvm" ]; then
    echo "Installing nvm..."
    curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash

    # Load nvm
    export NVM_DIR="$HOME/.nvm"
    [ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"
else
    echo "nvm already installed"
    export NVM_DIR="$HOME/.nvm"
    [ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"
fi

# Install Node.js (LTS version)
echo "Installing Node.js..."
nvm install --lts
nvm use --lts

# Install Claude Code
echo "Installing Claude Code CLI..."
npm install -g @anthropic-ai/claude-code

echo ""
echo "=========================================="
echo "Installation complete!"
echo "=========================================="
echo ""
echo "Node version: $(node --version)"
echo "npm version: $(npm --version)"
echo "Claude Code installed at: $(which claude)"
echo ""
EOF

echo ""
echo "=========================================="
echo "Next steps:"
echo "=========================================="
echo ""
echo "1. Switch to the user:"
echo "   su - ${USERNAME}"
echo ""
echo "2. Navigate to your project:"
echo "   cd ~/projects/buildClaudeUI"
echo ""
echo "3. Run Claude Code:"
echo "   claude --dangerously-skip-permissions"
echo ""
