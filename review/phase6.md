# 第六阶段 · 公开包合规补齐、受控部署模板与打包预检（v0.4.0）

2026-12-17 · macOS arm64 · 基线 `cca63b6`。本阶段按参赛者确认的授权范围，逐项消解第五阶段离线审计定位的代码侧公开阻塞项（`P0-1` 开源许可与第三方素材边界、`P1-1` Kaggle 输入路径兜底、`P2-1` 英文评委入口与视频区分），并落盘本地受控 HTTPS 反向代理部署模板与一键公开包预检门禁脚本 `ops/release-check.mjs`。全程离线执行，未发起任何公网部署或提交，冻结模型 `pr-lightgbm-db08cdcae5` 参数与留出评估逐字节未变。

[开源与第三方素材声明](../LICENSE) · [受控部署手册](../ops/deploy/README.md) · [发布预检门禁](../ops/release-check.mjs) · [第五阶段审计](phase5.md)

---

## 1. 第五阶段审计项消解对照

| 审计编号 | 待办事项 | 本阶段落盘改动 | 验证证据 |
|---|---|---|---|
| **P0-1** | 根目录开源 `LICENSE` 与第三方素材不重授权声明 | 新增根 [LICENSE](../LICENSE)（MIT License），附 `Third-Party Assets, Fonts, Voiceover Audio, and Competition Data Notice`，明确排除 `web/public/pets/*.jpg`（Pexels License）、内置字体（`OFL-1.1`）、Kokoro 语音合成权重及受限比赛数据；[package.json](../package.json) 增补 `"license": "MIT"` 与 `"check:release"` 脚本 | `node ops/release-check.mjs` 自动校验条款存在性与 `ops/licenses/` 6 份许可归档 |
| **P1-1** | Kaggle 输入路径自动发现兼容 `/kaggle/input/petfinder-ai-fur-good/...` | 更新 [ml/train.py](../ml/train.py) 的 `discover()`：在优先匹配含 `'adoption'` 子串路径之后，追加其余 `/kaggle/input/**/train.csv` 并按 `COLUMNS` 表头校验兜底；原位同步至 [ml/pawrelay.ipynb](../ml/pawrelay.ipynb) 第 1 代码格（仅 3 行增量，完整保留 `1..7` 执行序号与全部图表输出） | AST 沙盒实测两种挂载目录均准确命中；`release-check.mjs` 校验 Notebook 与 `train.py` 五段源码逐字一致；`verify_report.py` 0 失败 3 既有警告 |
| **P2-1** | 英文评委入口及实录/预演视频区分 | 在 [README.md](../README.md) 顶部增补 `English Quickstart for AI Fur Good Judges`，给出模拟边界、核心提交件索引、4 条本地复现命令与 2 分钟评委核查路径，并明示 `PawRelay.mp4`（168s 配音双会话实录）与 `storyboard.mp4`（早期静音 v0.2 预演）的区别 | 保留下方完整中文说明与双击启动指南，无链接断裂 |
| **部署与门禁** | 本地受控 HTTPS 部署模板与打包自检脚本 | 新增 [Caddyfile.example](../ops/deploy/Caddyfile.example)、[pawrelay.service.example](../ops/deploy/pawrelay.service.example)、[ops/deploy/README.md](../ops/deploy/README.md) 及 [ops/release-check.mjs](../ops/release-check.mjs) | 内存模拟 `PAW_PUBLIC_ORIGIN=https://pawrelay.example.org` + `PAW_USAGE=trial`：伪造 `Host` 返 `403 HOST`、跨源 `Origin` 返 `403 ORIGIN`、同源代理返 `200` 并签发 `Secure; SameSite=Strict; HttpOnly` Cookie 与 HTTPS 接力短链 |

---

## 2. 全量验证结果（实测 vs 模拟严格分列）

| 检查类别 | 执行命令 | 本机离线验证结果（模拟/代码列） | 真机、真人与公网状态（实测列） |
|---|---|---|---|
| **生产构建** | `tsc -p tsconfig.json && vite build` | **通过**（1,724 模块，1.38s，0 错误） | 未部署公网（未授权） |
| **Node 单元与账本测试** | `node --test tests/*.test.ts` | **37 / 37 通过**，0 失败 | 全部交易为模拟（`Demo only`） |
| **静态与 DOM/Canvas 校验** | `node ops/render-check.mjs && node ops/ui/run.mjs` | **5 / 5 流程通过**，跨端 20 例最大误差 `5.5511e-17` | 无真实照片上传 |
| **公开包与代理门禁** | `node ops/release-check.mjs` | **通过**（全仓跟踪文件零密钥/零 `/Users/` 路径/零受限数据，Writeup `1104/1500` 词，视频 `168.0s`，Notebook 同步，HTTPS 代理防线通过） | 公开仓库与 YouTube 未上传 |
| **双引擎浏览器回归** | `PLAYWRIGHT_BROWSERS_PATH=../../work/v3/browsers playwright test -c ops/ui/browser.config.mjs` | **22 / 22 通过**（Chromium `151.0.7922.34` 11/11、WebKit `26.5` 11/11，22.2s） | **实体手机四项待验**；**真人试用 `0 / 5` 未开展** |
| **冻结模型复核** | `python3 ml/tests/verify_report.py` | **PASSED: 0 failure(s), 3 warning(s)** | **待 Kaggle 线上干净内核实跑** |

---

## 3. 剩余非代码/需授权事项（如实保留，不虚报完成）

代码仓离线公开准备度已闭环，剩余未完成项均依赖物理硬件、真人招募或参赛者本人外部动作：

1. **实体手机真机核验（UX1 / A07 · `待验`）：** 动态视口与软键盘、系统原生分享面板 `navigator.share`、相册权限拒绝回退及 VoiceOver / TalkBack 读屏（可通过 Android `adb reverse` 回环，或获授权上线 HTTPS 后在 iPhone / Android 真机实测；如需同 Wi-Fi 局域网直连，另由主控授权本机开发态局域网开关）。
2. **真人无提示双会话试用（VAL1 / A09 · `0 / 5` 未开展）：** 按 [design/usability.md](../design/usability.md) 组织 5–8 名独立成年人并填表 A。
3. **参赛者合规确认与正式上线提交（LEG1 / A08 / DOC1 / PUB1 · `未授权`）：** 参赛者本人核实年龄/账号报名资格与早期外部 AI 助手审查代码的规则边界后，按 [ops/deploy/README.md](../ops/deploy/README.md) 部署受控 HTTPS 实例、采集 14 天 `trial` 用量、在 Kaggle 干净环境实跑 `pawrelay.ipynb`、上传 168 秒视频与公开 GitHub 仓库，最后向 `submission/writeup.md` 回填公开链接并保存正式提交回执。
