#!/bin/zsh
cd "$(dirname "$0")/CODEX" || exit 1
runtime_node="/Users/mac/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node"
if [[ ! -x "$runtime_node" ]]; then
  runtime_node="$(command -v node)"
fi
if [[ -z "$runtime_node" ]]; then
  print 'Node.js를 설치한 후 다시 실행해주세요.'
  read
  exit 1
fi
print '홈페이지: http://127.0.0.1:5180/'
print '이 터미널 창을 열어두면 홈페이지가 계속 실행됩니다.'
exec "$runtime_node" node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 5180
