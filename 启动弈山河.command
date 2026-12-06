#!/bin/zsh -l
set -eu
cd "${0:A:h}"
export PATH="/opt/homebrew/opt/rustup/bin:/opt/homebrew/opt/node@24/bin:/opt/homebrew/bin:$HOME/.cargo/bin:$PATH"
port="${JADE_PORT:-3210}"
url="http://127.0.0.1:$port"
if curl -fsS --max-time 2 "$url" 2>/dev/null | grep -q '弈山河'; then
  open "$url"
  exit 0
fi
if [[ ! -e web/dist/index.html || ! -x target/release/jade-xiangqi ]]; then
  npm ci --prefix web
  npm run build --prefix web
  cargo build --locked --release
fi
echo '关闭这个终端窗口会结束本次对局。'
(
  for i in {1..50}; do
    if curl -fsS --max-time 1 "$url" 2>/dev/null | grep -q '弈山河'; then
      open "$url"
      exit
    fi
    sleep .2
  done
) &
exec ./target/release/jade-xiangqi
