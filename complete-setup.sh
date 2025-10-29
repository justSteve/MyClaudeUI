#!/bin/bash
# Complete setup script: user creation + all dependencies
# Handles Node.js, Python pip, and Claude Code installation

set -e

USERNAME="${1:-claude-dev}"
ROOT_PROJECTS_DIR="/root/projects"
USER_PROJECTS_DIR="/home/${USERNAME}/projects"

echo "=========================================="
echo "PART 1: System Dependencies"
echo "=========================================="

# Install system-wide pip for Python
if ! command -v pip3 &> /dev/null; then
    echo "Installing python3-pip system-wide..."
    apt-get update -qq
    apt-get install -y python3-pip python3-venv
    echo "pip3 installed"
else
    echo "pip3 already available"
fi

# Optional: Install other common development tools
echo "Checking for common development tools..."
apt-get install -y build-essential git curl wget jq tree -qq 2>&1 | grep -v "already the newest" || true

echo ""
echo "=========================================="
echo "PART 2: User Account Setup"
echo "=========================================="

# Create user with home directory
if id "${USERNAME}" &>/dev/null; then
    echo "User ${USERNAME} already exists"
else
    useradd -m -s /bin/bash "${USERNAME}"
    echo "User ${USERNAME} created"

    # Set password
    echo "Setting password for ${USERNAME}..."
    passwd "${USERNAME}"
fi

# Add user to sudo group
usermod -aG sudo "${USERNAME}"
echo "Added ${USERNAME} to sudo group"

# Add to docker group if it exists
if getent group docker > /dev/null 2>&1; then
    usermod -aG docker "${USERNAME}"
    echo "Added ${USERNAME} to docker group"
fi

echo ""
echo "=========================================="
echo "PART 3: Projects Directory Setup"
echo "=========================================="

# Create projects directory in user's home
mkdir -p "${USER_PROJECTS_DIR}"

# Copy ALL projects from /root/projects
if [ -d "${ROOT_PROJECTS_DIR}" ]; then
    echo "Copying all projects from ${ROOT_PROJECTS_DIR}..."
    for project in "${ROOT_PROJECTS_DIR}"/*; do
        if [ -d "$project" ]; then
            project_name=$(basename "$project")
            if [ -d "${USER_PROJECTS_DIR}/${project_name}" ]; then
                echo "  - ${project_name} already exists, skipping"
            else
                cp -r "$project" "${USER_PROJECTS_DIR}/"
                echo "  - Copied ${project_name}"
            fi
        fi
    done
fi

# Change ownership
chown -R "${USERNAME}:${USERNAME}" "${USER_PROJECTS_DIR}"
echo "Changed ownership of ${USER_PROJECTS_DIR} to ${USERNAME}"

echo ""
echo "=========================================="
echo "PART 4: Node.js and Claude Code Setup"
echo "=========================================="

# Install nvm, Node.js, and Claude Code for the user
sudo -i -u "${USERNAME}" bash << 'USEREOF'
# Install nvm
if [ ! -d "$HOME/.nvm" ]; then
    echo "Installing nvm..."
    curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
    export NVM_DIR="$HOME/.nvm"
    [ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"
else
    echo "nvm already installed"
    export NVM_DIR="$HOME/.nvm"
    [ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"
fi

# Install Node.js LTS
echo "Installing Node.js LTS..."
nvm install --lts
nvm use --lts
nvm alias default lts/*

# Install Claude Code
echo "Installing Claude Code CLI..."
npm install -g @anthropic-ai/claude-code

# Set up git config
git config --global user.email "${USER}@localhost" 2>/dev/null || true
git config --global user.name "${USER}" 2>/dev/null || true

echo ""
echo "Node.js version: $(node --version)"
echo "npm version: $(npm --version)"
echo "Claude Code: $(which claude)"
USEREOF

echo ""
echo "=========================================="
echo "PART 5: Python Package Manager Setup"
echo "=========================================="

sudo -i -u "${USERNAME}" bash << 'PYEOF'
# Verify pip3 works for the user
if command -v pip3 &> /dev/null; then
    echo "pip3 is available: $(which pip3)"
    pip3 --version

    # Optional: upgrade pip for the user
    pip3 install --user --upgrade pip
    echo "pip upgraded for user"
else
    echo "Warning: pip3 not found for user"
fi
PYEOF

echo ""
echo "=========================================="
echo "✓ Complete Setup Finished!"
echo "=========================================="
echo ""
echo "Summary:"
echo "  - User created: ${USERNAME}"
echo "  - All projects copied to: ${USER_PROJECTS_DIR}"
echo "  - Python3 + pip3: Available"
echo "  - Node.js + npm: Installed via nvm"
echo "  - Claude Code: Installed"
echo "  - Git config: Set up"
echo ""
echo "=========================================="
echo "Next Steps:"
echo "=========================================="
echo ""
echo "1. Switch to the user:"
echo "   su - ${USERNAME}"
echo ""
echo "2. Verify installations:"
echo "   python3 --version"
echo "   pip3 --version"
echo "   node --version"
echo "   npm --version"
echo "   claude --version"
echo ""
echo "3. Navigate to your project:"
echo "   cd ~/projects/buildClaudeUI"
echo ""
echo "4. Run Claude Code:"
echo "   claude --dangerously-skip-permissions"
echo ""
