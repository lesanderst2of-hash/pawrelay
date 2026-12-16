#!/bin/zsh
set -eu
cd -- "${0:A:h}"
umask 077
export PORT=4317 PAW_DATA="$PWD/.data"
base="http://127.0.0.1:$PORT"
function pawrelay_healthy() {
  /usr/bin/curl --noproxy '*' -fs --max-time 1 "$base/api/v1/health" | /usr/bin/grep -q '"app":"PawRelay"'
}
function pawrelay_show() {
  print "PawRelay 已就绪   $base/   仅限本机 · 模拟支付"
  if [[ "${PAW_NO_OPEN:-0}" != 1 ]]; then /usr/bin/open "$base/" || print "请在浏览器打开 $base/"; fi
}
if pawrelay_healthy; then
  pawrelay_show
  exit 0
fi
runtime=""
for candidate in "/Applications/ChatGPT.app/Contents/Resources/node" "$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node" "${commands[node]:-}" /opt/homebrew/bin/node /usr/local/bin/node; do
  if [[ -x "$candidate" ]] && "$candidate" -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 24 ? 0 : 1)' 2>/dev/null; then
    runtime="$candidate"
    break
  fi
done
if [[ -z "$runtime" ]]; then
  print "未找到 Node.js 24 或更新版本。请安装 Node.js 24 后再试。"
  exit 1
fi
if [[ ! -f dist/index.html ]]; then
  print "缺少 dist 目录，请保留完整文件夹，或按 README 重新构建。"
  exit 1
fi
mkdir -p "$PAW_DATA"
# Store only the process ID for the local instance just started here.
print "正在启动本机演示…"
"$runtime" "$PWD/api/server.ts" </dev/null >"$PAW_DATA/server.log" 2>&1 &
server_pid=$!
function pawrelay_end() {
  if kill -0 "$server_pid" 2>/dev/null; then kill -TERM "$server_pid" 2>/dev/null || true; fi
}
trap pawrelay_end INT TERM HUP
for attempt in {1..60}; do
  if ! kill -0 "$server_pid" 2>/dev/null; then break; fi
  if pawrelay_healthy; then
    print -r -- "$server_pid" >"$PAW_DATA/server.pid"
    pawrelay_show
    print "请保留本窗口。按 Control+C 或双击 停止PawRelay.command 可结束演示。"
    wait "$server_pid" || true
    if [[ -f "$PAW_DATA/server.pid" ]] && [[ "$(<"$PAW_DATA/server.pid")" == "$server_pid" ]]; then
      rm -f "$PAW_DATA/server.pid"
    fi
    exit 0
  fi
  /bin/sleep 0.1
done
pawrelay_end
print "服务启动失败。请检查 4317 端口是否被占用。日志位于 $PAW_DATA/server.log。"
tail -n 12 "$PAW_DATA/server.log"
exit 1
