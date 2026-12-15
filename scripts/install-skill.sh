#!/usr/bin/env bash
# Links the uitopia skill into Claude Code's personal skills folder, so every
# project on this machine can use it. A symlink, so `git pull` here updates it.
#
#   bun run skill:install
#   CLAUDE_SKILLS_DIR=/path bun run skill:install   # a different skills folder
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
source_dir="$root/skills/uitopia"
skills_dir="${CLAUDE_SKILLS_DIR:-$HOME/.claude/skills}"
target="$skills_dir/uitopia"

if [ ! -f "$source_dir/SKILL.md" ]; then
  echo "error: $source_dir/SKILL.md not found" >&2
  exit 1
fi

mkdir -p "$skills_dir"

if [ -L "$target" ]; then
  ln -sfn "$source_dir" "$target"
elif [ -e "$target" ]; then
  echo "error: $target exists and is not a symlink; move it aside first" >&2
  exit 1
else
  ln -s "$source_dir" "$target"
fi

echo "linked $target -> $source_dir"
