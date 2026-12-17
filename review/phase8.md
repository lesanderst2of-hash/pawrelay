# 第八阶段 · 受控同 Wi-Fi 局域网真机测试支持与试用库零 PII 汇总（v0.4.0）

2026-12-17 · macOS arm64 · 基线 `97ff810`。本阶段在不破坏默认 `127.0.0.1` 回环安全策略与冻结模型的前提下，打通同一可信 Wi-Fi 下 iPhone Safari / Android Chrome 真机直连测试能力，提前排查并修复非 HTTPS 局域网下浏览器 `crypto.randomUUID` 缺失导致的首屏崩溃隐患，同时新增试用库零个人身份信息（Zero-PII）离线对账脚本 `ops/trial-summary.ts`。

[服务端局域网守卫](../api/server.ts) · [前端幂等键兜底](../web/src/api.ts) · [试用库零 PII 汇总](../ops/trial-summary.ts) · [本机运行与试用说明](../ops/部署说明.md) · [第七阶段报告](phase7.md)

---

## 1. 关键发现与工程闭环

1. **受控 RFC 1918 私有局域网开关（`PAW_LAN_ORIGIN`）：**
   - 默认未设置 `PAW_LAN_ORIGIN` 时，`api/server.ts` 行为 100% 不变：仅绑定 `127.0.0.1`，一切非 `127.0.0.1`/`localhost` 的 `Host` 均返回 `403 HOST`。
   - 显式传入 `PAW_LAN_ORIGIN="http://<RFC1918-IP>:<PORT>"` 时，服务端严格校验协议为 `http:`、主机名为合法 RFC 1918 私网 IPv4（`10.0.0.0/8`、`172.16.0.0/12`、`192.168.0.0/16`，拒绝公网 IP、`0.0.0.0`、任意域名及与 `PAW_PUBLIC_ORIGIN` 混用）且端口与 `PORT` 一致。第九阶段起只绑定指定网卡地址，局域网模式仅接受匹配的 Host，API 如带 Origin 也需匹配。默认回环模式独立运行；会话 Cookie 保持 `HttpOnly; SameSite=Strict` 并省去 HTTP 下会被手机浏览器丢弃的 `Secure` 标记，生成的 `/r/` 链接自动携带该局域网 Origin。
2. **修复非 HTTPS 局域网 `crypto.randomUUID` 缺失隐患：**
   - 实测在 `http://192.168.x.x` 非安全上下文（`window.isSecureContext === false`）下，Chromium 151 与 WebKit 26.5（iOS Safari 同源引擎）中 `typeof crypto.randomUUID` 均为 `'undefined'`，原先 `web/src/api.ts` 首屏 `POST /api/v1/demos` 会直接抛 `TypeError` 中断加载。
   - 现改为优先调用 `crypto.randomUUID()`，不可用时无缝回退至所有上下文均支持的 `crypto.getRandomValues(new Uint8Array(18))`（生成 36 位十六进制随机串，熵强度 144 bit）。
3. **试用库零 PII 离线汇总（`ops/trial-summary.ts` / `pnpm trial:summary`）：**
   - 以只读模式打开 `local-run/trial/pawrelay.sqlite`（未开测不存在数据库时安全返回空统计），按创建顺序将各独立试用空间脱敏编号为 `R01`、`R02`…，输出各空间与全局的发起方已付/待付/失败单数、有效接力到访、过滤开链、发起结账、有效捐助会话与模拟接力净额，**全程零输出 36 位访客 Cookie、`demoId`、`orderId` 或 `shareCode`**，供主持人与 `design/usability.md` 表 A 交叉核对。

---

## 2. 本机全套验证结果（实测 vs 模拟分列）

| 验证维度 | 执行命令 | 离线/本机引擎验证结果（模拟与代码列） | 真机、真人与公网状态（实测列） |
|---|---|---|---|
| **TypeScript 与前端构建** | `tsc -p tsconfig.json && vite build` | **通过**（1,724 模块，1.54s，0 错误） | 未部署公网（未授权） |
| **Node 单元与局域网守卫单测** | `node --test tests/*.test.ts` | **38 / 38 通过**（新增公网 IP/`0.0.0.0`/错 Host/错 Origin 拦截及无 `Secure` Cookie 校验） | 全部资金为模拟（`Demo only`） |
| **SSR 与 JSDOM/Canvas 校验** | `node ops/render-check.mjs && node ops/ui/run.mjs` | **5 / 5 流程通过**，20 组跨端输入最大误差 `5.5511e-17` | 无真实照片上传 |
| **双引擎局域网非安全上下文回归** | `PLAYWRIGHT_BROWSERS_PATH=../../work/v3/browsers playwright test -c ops/ui/browser.config.mjs` | **24 / 24 通过**（Chromium 12/12、WebKit 12/12，36.8s；实测局域网 IP 下 `isSecureContext=false`、`randomUUID=undefined` 双会话接力至 `Fully funded`） | **实体手机四项仍标待验**；**真人试用 `0 / 5` 未开展** |
| **零 PII 汇总、发布门禁与公开包** | `ops/trial-summary.ts` 烟雾测试 + `node ops/pack-public.mjs` | **通过**（汇总输出 0 处 36 位令牌；`PawRelay-v0.4.0-public.zip` 独立目录零 `node_modules` 解包跑通 38 项测试与 6 路由 HTTP 探针） | 公开仓库与 YouTube 未上传 |
| **冻结模型复核** | `python3 ml/tests/verify_report.py` | **PASSED: 0 failure(s), 3 warning(s)** | **待 Kaggle 线上干净环境复跑** |

---

## 3. 现场同 Wi-Fi 真机测试启动命令（供参赛者随时启用）

当你的手机与这台 Mac 连在同一可信私人 Wi-Fi 时，在项目根目录运行：

```zsh
export PATH="/Applications/ChatGPT.app/Contents/Resources:$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH"
LAN_IP="$(ipconfig getifaddr en0)"
mkdir -p local-run/device-check
PAW_DATA="$PWD/local-run/device-check" PAW_USAGE=demo PORT=4321 PAW_LAN_ORIGIN="http://$LAN_IP:4321" node api/server.ts
```

随后在 Mac 浏览器（会话 A）与手机浏览器（会话 B）统一打开终端打印的 `http://<LAN_IP>:4321/` 即可实测；注意系统级 `navigator.share` 原生分享面板按浏览器规范仅在安全上下文（Android `adb reverse` 的 `http://127.0.0.1:4321` 或上线后的 `https://`）下显示。测完执行 `PAW_DATA="$PWD/local-run/device-check" node ops/trial-summary.ts` 即可导出零 PII 漏斗汇总。
