#!/bin/bash

# ============================================================================
# EPC Group Frontend — Developer Setup Script
# ============================================================================
# This script automates the setup process for new developers
# Run with: ./setup.sh
# ============================================================================

set -e  # Exit on error

echo "=========================================="
echo "  EPC Group Frontend — Setup Script"
echo "=========================================="
echo ""

# Color codes for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Function to print colored output
print_step() {
  echo -e "${BLUE}→ $1${NC}"
}

print_success() {
  echo -e "${GREEN}✓ $1${NC}"
}

print_error() {
  echo -e "${RED}✗ $1${NC}"
}

print_info() {
  echo -e "${YELLOW}ℹ $1${NC}"
}

# ============================================================================
# 1. Check Prerequisites
# ============================================================================

print_step "Checking prerequisites..."
echo ""

# Check Node.js
if ! command -v node &> /dev/null; then
  print_error "Node.js is not installed"
  print_info "Download from: https://nodejs.org/"
  exit 1
fi
NODE_VERSION=$(node -v)
print_success "Node.js installed: $NODE_VERSION"

# Check npm
if ! command -v npm &> /dev/null; then
  print_error "npm is not installed"
  exit 1
fi
NPM_VERSION=$(npm -v)
print_success "npm installed: $NPM_VERSION"

# Check git (optional but recommended)
if ! command -v git &> /dev/null; then
  print_error "Git is not installed (optional but recommended)"
  print_info "Download from: https://git-scm.com/"
else
  GIT_VERSION=$(git --version)
  print_success "$GIT_VERSION"
fi

echo ""

# ============================================================================
# 2. Install Dependencies
# ============================================================================

print_step "Installing dependencies..."
echo ""

if [ -d "node_modules" ]; then
  print_info "node_modules already exists"
  read -p "Reinstall dependencies? (y/n) " -n 1 -r
  echo
  if [[ $REPLY =~ ^[Yy]$ ]]; then
    rm -rf node_modules package-lock.json
    npm install
  fi
else
  npm install
fi

print_success "Dependencies installed"
echo ""

# ============================================================================
# 3. Setup Git Configuration (if git is available)
# ============================================================================

if command -v git &> /dev/null; then
  print_step "Git Configuration"
  echo ""

  # Check if git config is already set
  GIT_USER=$(git config --global user.name 2>/dev/null || echo "")
  GIT_EMAIL=$(git config --global user.email 2>/dev/null || echo "")

  if [ -z "$GIT_USER" ] || [ -z "$GIT_EMAIL" ]; then
    print_info "Setting up Git user configuration..."

    read -p "Enter your Git name: " git_name
    read -p "Enter your Git email: " git_email

    git config --global user.name "$git_name"
    git config --global user.email "$git_email"

    print_success "Git configured"
  else
    print_success "Git configured for: $GIT_USER <$GIT_EMAIL>"
  fi

  echo ""
fi

# ============================================================================
# 4. Create Developer Branch
# ============================================================================

if command -v git &> /dev/null; then
  print_step "Creating development branch..."
  echo ""

  read -p "Are you Developer 1 (black) or Developer 2 (white)? (1/2): " dev_choice

  if [ "$dev_choice" = "1" ]; then
    BRANCH_NAME="dev1-black-part"
  elif [ "$dev_choice" = "2" ]; then
    BRANCH_NAME="dev2-white-part"
  else
    print_error "Invalid choice"
    exit 1
  fi

  if git rev-parse --verify "$BRANCH_NAME" 2>/dev/null; then
    print_info "Branch already exists: $BRANCH_NAME"
    git checkout "$BRANCH_NAME"
  else
    git checkout -b "$BRANCH_NAME"
    print_success "Created branch: $BRANCH_NAME"
  fi

  echo ""
fi

# ============================================================================
# 5. Create Component Directories
# ============================================================================

print_step "Creating component directories..."
echo ""

if [ "$dev_choice" = "1" ]; then
  mkdir -p src/components/black
  print_success "Created: src/components/black/"
elif [ "$dev_choice" = "2" ]; then
  mkdir -p src/components/white
  print_success "Created: src/components/white/"
fi

echo ""

# ============================================================================
# 6. Summary & Next Steps
# ============================================================================

echo "=========================================="
echo -e "${GREEN}✓ Setup Complete!${NC}"
echo "=========================================="
echo ""

print_info "Next steps:"
echo ""
echo "  1. Start the development server:"
echo -e "     ${BLUE}npm run dev${NC}"
echo ""
echo "  2. Open in browser:"
echo -e "     ${BLUE}http://localhost:5174${NC}"
echo ""
echo "  3. Start editing your component:"
if [ "$dev_choice" = "1" ]; then
  echo -e "     ${BLUE}src/components/BlackPart.tsx${NC}"
  echo ""
  echo "  4. Create your first component:"
  echo -e "     ${BLUE}src/components/black/YourComponent.tsx${NC}"
else
  echo -e "     ${BLUE}src/components/WhitePart.tsx${NC}"
  echo ""
  echo "  4. Create your first component:"
  echo -e "     ${BLUE}src/components/white/YourComponent.tsx${NC}"
fi
echo ""
echo "  5. See documentation:"
echo -e "     ${BLUE}cat DEVELOPER.md${NC}"
echo ""
echo "=========================================="
echo ""
print_success "Happy coding! 🚀"
