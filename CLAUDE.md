# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This repository contains design documents for improving the Claude Code developer experience, specifically focused on:
1. **Terminal Integration** - Eliminating copy-paste friction when sharing terminal output with Claude
2. **Console Output Refinements** - Improving navigation and logging of Claude's responses

## Repository Structure

- `/docs/plans/` - Design documents for planned features
  - `2025-10-24-claude-terminal-integration-design.md` - Hotkey-triggered terminal output capture
  - `2024-10-24-console-output-refinements-design.md` - IDE Protocol for output management
- `.claude/` - Claude Code configuration and settings

## Project Context

This is a design repository for Claude Code UI improvements. The two main design initiatives are:

### 1. Terminal Output Capture (Input Enhancement)
- **Goal:** Eliminate manual copy-paste of terminal output
- **Approach:** Native Claude Code integration with hotkey capture (Ctrl+Shift+C)
- **Key Feature:** Automatic context injection of command outputs

### 2. Console Output Management (Output Enhancement)
- **Goal:** Fix Page Up/Down navigation and add automatic session logging
- **Approach:** IDE Protocol server architecture with VS Code integration
- **Key Features:**
  - Dedicated Claude panel in VS Code
  - Automatic markdown session logs in `.claude/logs/YYYY-MM/project/`
  - Terminal fallback with pager mode

## Development Notes

Since this is currently a design repository:
- No build/test commands exist yet
- Focus is on architecture and UX design documentation
- Implementation plans will be created after design approval

## Claude Code Settings

The repository has configured permissions for:
- Brainstorming skill usage
- Directory creation (`mkdir`)
- Git operations (init, add, commit)

When working on implementation, consider both designs as complementary features that together create a seamless developer-Claude interaction loop.