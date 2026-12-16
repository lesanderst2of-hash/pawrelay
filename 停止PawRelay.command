#!/bin/zsh
set -eu
cd -- "${0:A:h}"
file="$PWD/.data/server.pid"
if [[ ! -r "$file" ]]; then print "此目录没有由启动脚本管理的实例。"; exit 0; fi
server_pid=$(<"$file")
if [[ "$server_pid" != <-> || "$server_pid" -lt 2 ]]; then print "无效的进程编号，已取消。"; exit 1; fi
commandline=$(/bin/ps -p "$server_pid" -o command= 2>/dev/null || true)
if [[ -z "$commandline" ]]; then
  print "服务已停止。"
elif [[ "$commandline" = *"/node $PWD/api/server.ts" ]]; then
  kill -TERM "$server_pid"
  for attempt in {1..35}; do
    if ! kill -0 "$server_pid" 2>/dev/null; then break; fi
    /bin/sleep 0.1
  done
  if kill -0 "$server_pid" 2>/dev/null; then print "服务正在关闭。请稍后再检查。"; exit 1; fi
  print "已停止 PawRelay。演示进度保留在本机。"
else
  print "进程与本目录不符，未停止任何服务。"
  exit 1
fi
rm -f "$file"
