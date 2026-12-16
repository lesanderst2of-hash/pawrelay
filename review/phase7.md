# 第七阶段 · 受试者任务单、干净公开包自检、规则问询草稿与容器部署模板（v0.4.0）

2026-12-17 · macOS arm64 · 基线 `0813e45`。本阶段在不改动业务代码与冻结模型、不执行任何联网发布的前提下，完成四项实操支撑工具落盘与验证：纯英文受试者单页任务卡、一键公开归档与零依赖沙盒解压自检脚本、Kaggle 主办方合规问询草稿、以及兼容 Docker / Fly.io / Render 的单实例容器化受控部署模板。

[受试者阅读卡](../design/participant-card.en.md) · [公开打包自检](../ops/pack-public.mjs) · [规则问询草稿](organizer-inquiry.en.md) · [容器部署模板](../ops/deploy/README.md) · [第六阶段报告](phase6.md)

---

## 1. 本阶段新增交付与门禁保障

| 交付物 | 解决的实际问题 | 自动化门禁与自检结果 |
|---|---|---|
| **纯英文受试者单页卡**<br>[design/participant-card.en.md](../design/participant-card.en.md) | 现场执行 A09 试用时可直接展示或打印给受试者，避免主持人文档 `design/usability.md` 中的评分答案、按钮名称与失败编码剧透 | `ops/release-check.mjs` 新增反剧透校验：断言包含 `T1.`–`T5.` 与 `S1.`–`S4.`，且零出现 `Continue with`、`Simulate payment`、`Pass the relay`、`Cover the rest`、`F-T1-` 等内部术语 |
| **干净公开包构建与沙盒自检**<br>[ops/pack-public.mjs](../ops/pack-public.mjs)（`pnpm pack:public`） | 基于 `git ls-files` + 预编译 `dist/` 导出 `local-run/release/PawRelay-v0.4.0-public.zip` 与 `.sha256`，自动剔除 `.data/`、`node_modules/`、`.git/` 及早期静音预演 `submission/storyboard.mp4` | 在系统临时目录无 `node_modules` 干净解包后自动跑通：受限后缀零残留检查、6 套 Node 测试（`37/37`）、`verify_report.py`（`0` 失败 `3` 警告），并以独立端口与临时数据目录拉起 `api/server.ts` 实测 `/api/v1/health`、`/`、`/demo`、`/evidence`、`/calibration.png`、`/api/v1/usage` 全部返回 `200` |
| **主办方合规问询英文草稿**<br>[review/organizer-inquiry.en.md](organizer-inquiry.en.md) | 针对 `review/rules.md` 中“单人参赛使用商业 AI 编程/审稿助手的合规与披露边界”提供公开 Discussion 简版（Option A）与详细事实备查版（Option B）及参赛者自检清单 | 仅落盘本地供参赛者本人审阅决定，AI 不代为发帖或承诺资格解释 |
| **容器化单实例部署模板**<br>`ops/deploy/{Dockerfile,.dockerignore,fly.toml,render.yaml}.example` | 在不修改 `api/server.ts`（保持 `127.0.0.1:4317` 回环绑定及 `Host`/`Origin` 同源校验）的前提下，通过容器内轻量 `caddy` 将平台注入的 `:$PORT`（默认 `8080`，Render 如 `10000`）受控转发至 `127.0.0.1:4317`，并锁定单实例 `1 GB` SQLite 持久卷 | 通过全仓零密钥/零本地路径扫描；所有域名均用 RFC 2606 保留域名 `pawrelay.example.org`，未执行任何联网部署 |

---

## 2. 本机验证输出（实测 vs 模拟继续严格分列）

- **TypeScript + Vite 构建：** `tsc -p tsconfig.json && vite build` 通过（1,724 模块，0 错误）。
- **单元、账本、模型与 UI 检查：** `node --test tests/*.test.ts` **37 / 37 通过**；`node ops/render-check.mjs && node ops/ui/run.mjs` **5 / 5 通过**；`python3 ml/tests/verify_report.py` **PASSED: 0 failure(s), 3 warning(s)**（冻结模型 `pr-lightgbm-db08cdcae5` 未变）；双引擎浏览器回归保持 **22 / 22 通过**。
- **发布门禁与干净公开包沙盒自检：** `node ops/pack-public.mjs` 通过（归档产物保存在未纳入 Git 的 `local-run/release/PawRelay-v0.4.0-public.zip` 及同名 `.sha256` 文件）。
- **实测列状态（不夸大完成度）：** 实体手机真机核验仍为 **待验（`0` 台）**，真人无提示双会话试用仍为 **`0 / 5`（未开展）**，在线部署与 14 天 `trial` 观测仍为 **未授权 / 未执行**。
