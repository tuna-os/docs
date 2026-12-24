# justfile — Build, test, and lint the TunaOS docs site (Docusaurus)
# Wraps the npm scripts in package.json; test/lint mirror the checks CI
# runs in .github/workflows/lint.yml.

# ── Configuration ───────────────────────────────────────────────────────

default:
    @just --list

# ── Setup & build ──────────────────────────────────────────────────────

# Install dependencies (same as bootstrap.yml)
install:
    npm ci

# Build the static site into build/
build:
    npm run build

# Start the local development server with hot reload
start:
    npm run start

# Serve the built site (after just build)
serve:
    npm run serve

# Typecheck the TypeScript sources (tsconfig.json)
typecheck:
    npm run typecheck

# Alias for typecheck
check: typecheck

# ── Checks (mirror .github/workflows/lint.yml) ─────────────────────────

# Run frontend and script unit tests
test:
    #!/usr/bin/env bash
    set -euo pipefail
    FAILED=0
    for f in scripts/__tests__/*.test.mjs; do
        [[ -f "$f" ]] || continue
        echo "  Running: $f"
        node "$f" || FAILED=1
    done
    npm run test:unit || FAILED=1
    exit $FAILED

# Run standalone repository checks.
checks:
    #!/usr/bin/env bash
    set -euo pipefail
    for f in scripts/checks/*.mjs; do
        [[ -f "$f" ]] || continue
        node "$f"
    done

# Run the Flatpak Python unit tests (install .github/scripts/tests/requirements.txt first)
test-python:
    python3 -m pytest .github/scripts/tests/ -v

# Lint markdown and Node.js scripts.
# Needs markdownlint-cli (npm install -g markdownlint-cli), like lint.yml.
lint:
    #!/usr/bin/env bash
    set -euo pipefail
    # Synced docs/<slug>/ trees are skipped, as in lint.yml.
    ignores=(--ignore docs/docs/tacklebox)
    while IFS= read -r tree; do ignores+=(--ignore "$tree"); done < <(node scripts/synced-trees.mjs)
    markdownlint 'docs/**/*.md' '*.md' "${ignores[@]}" \
        --disable MD013 MD033 MD041 || \
        echo "NOTE: markdownlint found issues — review and fix"
    FAILED=0
    for f in scripts/*.mjs scripts/*.js scripts/lib/*.mjs scripts/checks/*.mjs scripts/__tests__/*.test.mjs; do
        [[ -f "$f" ]] || continue
        echo "  Checking: $f"
        node --check "$f" 2>/dev/null || FAILED=1
    done
    exit $FAILED

# Verify package names used in documented Homebrew install commands.
check-install-commands:
    node scripts/check-install-commands.mjs

# Verify synced doc trees are reachable from the sidebar.
check-sidebar-coverage:
    npm run check-sidebar-coverage

# Run the checks CI runs on PRs
preflight: check lint test checks test-python check-install-commands check-sidebar-coverage
