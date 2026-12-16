#!/usr/bin/env bash
# Builds the web app and embeds it in the server. Needs Go; fetches Bun itself.
set -euo pipefail
cd "$(dirname "$0")/.."

bun=1.4.5
case "$(uname -m)" in
x86_64)
  bun_arch=x64
  bun_sum=2165fd0442e8187014b4ca2791e49a35a6705f3464fa80f0e8c93e1c115777728760804d06c20646ea4c64f7203680db2692eeea00098c8a0854f66db75689d6
  if ! grep -qw avx2 /proc/cpuinfo; then
    bun_arch=x64-baseline
    bun_sum=b3cc8cc187059e7ac0d7bf208e2d2065b904d965437a3fd38b5c7bef4a0f7e2871c91c5230d846862010357579dda0deada67192c76f295fd101d40109dd2a3c
  fi
  ;;
aarch64)
  bun_arch=aarch64
  bun_sum=e015e6b122a78ceae5196a99578c7fa166bb015a11f81ea509775d3333805c1226dede747ac960f706faea09ad5b501a984435975083be69abbb2b0486a39632
  ;;
*)
  echo "Unsupported processor: $(uname -m)" >&2
  exit 1
  ;;
esac

# Keep Bun between deploys when the build account has a cache directory.
tools="${XDG_CACHE_HOME:-${HOME:-/nonexistent}/.cache}/duoplay-tools"
mkdir -p "$tools" 2>/dev/null && [ -w "$tools" ] || tools="$(mktemp -d)"

dir="$tools/bun-$bun-$bun_arch"
if [ ! -e "$dir/.ready" ]; then
  echo "Downloading Bun $bun"
  rm -rf "${dir:?}"
  mkdir -p "$dir"
  curl -fsSL --retry 3 "https://registry.npmjs.org/@oven/bun-linux-$bun_arch/-/bun-linux-$bun_arch-$bun.tgz" -o "$dir/bun.tgz"
  echo "$bun_sum  $dir/bun.tgz" | sha512sum -c - >/dev/null
  tar -xzf "$dir/bun.tgz" -C "$dir" --strip-components=1
  rm "$dir/bun.tgz"
  touch "$dir/.ready"
fi
export PATH="$dir/bin:$PATH"

(cd web && bun install --frozen-lockfile && bun --bun run build)
go build -trimpath -buildvcs=false -o bin/play-hisalman-in .
