#!/usr/bin/env bash
# Noust build command: bash scripts/build.sh
# Noust supplies Go but not Bun. This fetches the Bun and Node versions that CI
# uses, then builds the web app into the server.
set -euo pipefail
cd "$(dirname "$0")/.."

node=24.22.3
bun=1.4.5
case "$(uname -m)" in
x86_64)
  node_arch=x64
  node_sum=061ec3e3062115705b56b51fa9cc330ab50d34b6969387d4e4b1a50c6809acc2
  bun_arch=x64
  bun_sum=2165fd0442e8187014b4ca2791e49a35a6705f3464fa80f0e8c93e1c115777728760804d06c20646ea4c64f7203680db2692eeea00098c8a0854f66db75689d6
  if ! grep -qw avx2 /proc/cpuinfo; then
    bun_arch=x64-baseline
    bun_sum=b3cc8cc187059e7ac0d7bf208e2d2065b904d965437a3fd38b5c7bef4a0f7e2871c91c5230d846862010357579dda0deada67192c76f295fd101d40109dd2a3c
  fi
  ;;
aarch64)
  node_arch=arm64
  node_sum=261af2af250dfd7e9f25cf151d1b2713a0adf8f10a9ad116c4947f68627affe8
  bun_arch=aarch64
  bun_sum=e015e6b122a78ceae5196a99578c7fa166bb015a11f81ea509775d3333805c1226dede747ac960f706faea09ad5b501a984435975083be69abbb2b0486a39632
  ;;
*)
  echo "Unsupported processor: $(uname -m)" >&2
  exit 1
  ;;
esac

# Keep the tools between deploys when the build account has a cache directory.
tools="${XDG_CACHE_HOME:-${HOME:-/nonexistent}/.cache}/duoplay-tools"
mkdir -p "$tools" 2>/dev/null && [ -w "$tools" ] || tools="$(mktemp -d)"

# fetch <name> <url> <checksum command> <checksum>
fetch() {
  [ -e "$tools/$1/.ready" ] && return
  echo "Downloading $1"
  rm -rf "${tools:?}/$1"
  mkdir -p "$tools/$1"
  curl -fsSL --retry 3 "$2" -o "$tools/$1.tgz"
  echo "$4  $tools/$1.tgz" | "$3" -c - >/dev/null
  tar -xzf "$tools/$1.tgz" -C "$tools/$1" --strip-components=1
  rm "$tools/$1.tgz"
  touch "$tools/$1/.ready"
}
fetch "node-$node" "https://nodejs.org/dist/v$node/node-v$node-linux-$node_arch.tar.gz" sha256sum "$node_sum"
fetch "bun-$bun-$bun_arch" "https://registry.npmjs.org/@oven/bun-linux-$bun_arch/-/bun-linux-$bun_arch-$bun.tgz" sha512sum "$bun_sum"
export PATH="$tools/node-$node/bin:$tools/bun-$bun-$bun_arch/bin:$PATH"

(cd web && bun install --frozen-lockfile && bun run build)
go build -trimpath -buildvcs=false -o bin/play-hisalman-in .
