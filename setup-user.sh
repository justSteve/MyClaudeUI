#!/bin/bash
# Script to create a non-root user for Claude Code development
# This allows using --dangerously-skip-permissions safely

set -e  # Exit on any error

# Configuration
USERNAME="${1:-claude-dev}"  # Default username, or use first argument
ROOT_PROJECTS_DIR="/root/projects"
USER_PROJECTS_DIR="/home/${USERNAME}/projects"

echo "=========================================="
echo "Creating user: ${USERNAME}"
echo "=========================================="

# Create user with home directory
if id "${USERNAME}" &>/dev/null; then
    echo "User ${USERNAME} already exists"
else
    useradd -m -s /bin/bash "${USERNAME}"
    echo "User ${USERNAME} created"
fi

# Set a password (you'll be prompted)
echo "Setting password for ${USERNAME}..."
passwd "${USERNAME}"

# Add user to sudo group (optional - allows sudo commands)
usermod -aG sudo "${USERNAME}"
echo "Added ${USERNAME} to sudo group"

# Add to docker group if it exists (common for development)
if getent group docker > /dev/null 2>&1; then
    usermod -aG docker "${USERNAME}"
    echo "Added ${USERNAME} to docker group"
fi

echo ""
echo "=========================================="
echo "Setting up projects directory access"
echo "=========================================="

# Create projects directory in user's home
mkdir -p "${USER_PROJECTS_DIR}"

# Copy ALL projects from /root/projects to user's home directory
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
else
    echo "Warning: ${ROOT_PROJECTS_DIR} does not exist"
fi

# Change ownership of entire projects directory to new user
chown -R "${USERNAME}:${USERNAME}" "${USER_PROJECTS_DIR}"
echo "Changed ownership of ${USER_PROJECTS_DIR} to ${USERNAME}"

# Set up git configuration for the new user
sudo -u "${USERNAME}" git config --global user.email "${USERNAME}@localhost" 2>/dev/null || true
sudo -u "${USERNAME}" git config --global user.name "${USERNAME}" 2>/dev/null || true

echo ""
echo "=========================================="
echo "Setup Complete!"
echo "=========================================="
echo ""
echo "Projects copied to: ${USER_PROJECTS_DIR}"
echo ""
echo "To switch to the new user and start working:"
echo "  su - ${USERNAME}"
echo ""
echo "Then navigate to your projects:"
echo "  cd ~/projects"
echo "  ls -la  # See all your projects"
echo ""
echo "Now you can use Claude Code with --dangerously-skip-permissions"
echo ""
echo "To switch back to root:"
echo "  exit"
echo ""
