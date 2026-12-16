#!/usr/bin/env bash
# Noust build command: bash scripts/build.sh
# Noust runs commands without a shell, so the steps live here.
set -euo pipefail
cd "$(dirname "$0")/.."

for tool in node bun go; do
  command -v "$tool" >/dev/null || { echo "Missing build tool: $tool" >&2; exit 1; }
done

(cd web && bun install --frozen-lockfile && bun run build)
go build -trimpath -buildvcs=false -o bin/play-hisalman-in .
