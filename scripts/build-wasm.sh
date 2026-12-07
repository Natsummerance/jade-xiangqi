#!/bin/sh
# One-time prerequisite: rustup target add wasm32-unknown-unknown
set -eu
cd "$(dirname "$0")/.."
# Keep symbols and local paths out of the public binary, including panic strings.
export RUSTFLAGS="${RUSTFLAGS:-} --remap-path-prefix=$HOME=/build"
cargo build --locked --target wasm32-unknown-unknown --profile browser --lib
cp "${CARGO_TARGET_DIR:-target}/wasm32-unknown-unknown/browser/jade_xiangqi.wasm" web/src/standalone-engine.wasm
chmod 644 web/src/standalone-engine.wasm
