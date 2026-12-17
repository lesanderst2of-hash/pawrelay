#!/bin/zsh
set -eu
cd -- "${0:A:h}"
umask 077
unset PAW_DATA PAW_USAGE PAW_PUBLIC_ORIGIN PAW_LAN_ORIGIN PAW_TEST_LAN_IP
for runtime in "$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node" "/Applications/ChatGPT.app/Contents/Resources/node" "${commands[node]:-}" /opt/homebrew/bin/node; do
  if [[ -x "$runtime" ]] && "$runtime" -e 'process.exit(+process.versions.node.split(".")[0] >= 24 ? 0 : 1)' 2>/dev/null; then
    exec "$runtime" ops/field/host.mjs
  fi
done
print "需要 Node.js 24 或更新版本。"
exit 1
