# 接力记录
2026-12-17 · 基线 0.2 · 任务 AG1。先读全部七份共享文档。当前主控已完成训练和候选站，Antigravity 负责独立审核和高优先级改进，进入任务前读 requirements.md。完成一个独立交付即在隔离区记录实际变更文件、具体命令、证据、未验证项及下一步。主控核对后同步主项目。无需重新创建应用或重新解封测试集。
 
- 已改 ml/、web/src/、api/、tests/、ops/、package.json。真实结果见 EXPERIMENTS 和 ml/report/final.json。
- 运行 Node 24。开发包用 pnpm install --frozen-lockfile、pnpm build、node --test tests/*.test.ts、node api/server.ts。已构建可直接双击启动PawRelay.command。测试一律用内存库或显式指定 PAW_DATA 和不同端口。
- Antigravity 首个默认调用返回 SUCCESS，但核对后没有写入承诺的文件，判为未交付。跟进使用指定的 Neon XHigh 并要求分段证据。Astra 未见可用调度器。无自动发布授权。
- AG1 · 调度顺序已切换至 Opus 5.5 High 优先，所有新派发均经 Antigravity MCP 显式指定 ID。早期写入式调用无文件，命令权限诊断显示无交互模式无法批准 Bash。未扩大权限，改用内联脱敏源文件和七份记忆，由 Antigravity 返回代码，主控审查、落盘、实测。Opus 已交付 api/schema.sql、api/store.ts、tests/ledger.test.ts 的差异。旧库回填限定 schema<3。验证 node --test tests/ledger.test.ts 13/13。下一步审查 AG2 排序和 AG3 实验复核。
- AG2 · claude-opus-5-5-high 完成交付。web/src/RankAudit.tsx、RankAudit.css、audit.ts、ranking.ts、Studio.tsx、tests/audit.test.ts、ops/render-check.mjs 已合并。运行 node --test tests/audit.test.ts。显示以所有开放项目为准。待实体浏览器检查 360px 下展开面板及键盘操作。AG3 正在审查冻结模型，AG4 审查产品与试用。
- AG3 · claude-opus-5-5-high 交付独立静态审稿和可执行复核器。主控将 EXPERIMENTS 读取限定在工程根下，运行 python3 ml/tests/verify_report.py。覆盖报告、冻结协议和模型参数一致性，未重训和重测留出。下一步按警告更新显示与说明。
- AG4 · claude-opus-5-5-high 交付 review/antigravity.md、design/usability.md 和 web/src/reason.ts 算法。主控修改 Home、Detail、Card、main、Studio、样式及回归用例。5 个理由测试通过。进度见 PROGRESS。AG5 仅撰写基于匿名模拟轨迹的英文脚本。
- AG5 · 交付 submission/narration.json，主控按真实按钮与模拟账本调整，生成工具 ops/ui/boards.mjs。视频预演不能替代实际操作录屏。凭据与 MCP 会话号只在项目外工作区留存。

## 2026-12-17 本轮交接

- 当前工作为 v0.2.0 本机验收与打包。AG1–AG5 已结项。主控负责最终合并与本地运行，五项有效回传均由 Antigravity MCP 显式指定 claude-opus-5-5-high。模型以 plan 模式返回源码、审查或分镜，文件差异及命令由主控核验。早期默认派发发生在指定序列到达前，未用于本版成果。没有因配额耗尽切换模型。
- AG5 后 MCP 查询显示 Claude/GPT 共用额度五小时 22%、周 48%，Gemini 五小时 92%、周 93%。非逐模型独立余额。下次派单前重新查询。不要给 Astra 猜测 ID。不得回退到不带模型 ID 的默认派发。
- 本机已备份旧数据，切换成功。7 张原表内容校验一致。主目录增加 requirements.md、review、design、submission，修改到 api、contracts、web、tests、ml、ops 和锁文件。备份在项目外 work/v2/snapshots，原始调用回执在 work/v2/antigravity/mcp-receipts.txt，勿打入公开材料。
- 启动 ./启动PawRelay.command，访问 http://127.0.0.1:4317/demo。构建和复测命令见 ops/验收记录.md。35 项测试通过，五组交互流程通过。实验复核 0 失败和 3 警告。不要重复打开留出集。旧库及 Cookie 不随包发布。
- 下一任务为新浏览器配置下的 A06、A07。按 README 创建 Fig 并验证名次，另在两个浏览器打开普通链接，验证接力、撤销、键盘、四档屏宽与成卡，保留不带访问码的截图。随后核对官方条款与 AI 声明，准备真实演示录屏、独立试用与成本记录。公开、费用、邀请和提交需取得用户授权。
- 独立发行包已在临时目录解压验证，免安装启动成功，测试 35/35，SQLite 和受限原始数据均排除。发行文件在父目录 PawRelay-v0.2.0.zip，同目录含 .sha256 校验值。
- 第二阶段 AG6 已通过 Antigravity MCP 指定 claude-opus-5-5-high 请求静态 CSS 审查。中断后原任务句柄不可取，隔离目录没有输出，不记作已交付。查到 Claude/GPT 池 5h 5%、周 40%。主控已通过 Kaggle 官方 API 获取规则及评分原文，后续外部助手仅处理公开规则与脱敏任务摘要，不传项目代码或数据。
- 第二阶段收口 · AG7 经 MCP 显式指定 claude-opus-5-5-high，仅用公开规则摘录和脱敏上下文返回审核清单，主控复核全文与实现。AG6 中断未取回产物。最新 Claude/GPT 共享池五小时 1%、周 38%，Gemini 五小时 92%、周 93%，下一轮重查。暂停向外部助手传私有代码和数据。
- 修改 web/src/RankAudit.css、Detail.tsx、ui.tsx、api/server.ts、package.json、pnpm-lock.yaml、ops/ui/browser*.mjs 等。验收 20/20 与 35/35，截图见 submission/screens。打开 ./启动PawRelay.command 或 http://127.0.0.1:4317/demo。命令见 review/phase2.md。下次先复核新规则及外部工具边界，补实体手机、试用和实录。未授权发布或提交。

## 第三阶段 · 0.4.0
主控已完成 api/store.ts、schema.sql、server.ts、web/src 下 api、Studio、Detail、样式以及 tests/ledger.test.ts，录制见 ops/ui/record.mjs、ops/film 和 submission。验收及遗留见 review/phase3.md。原片在项目同级 PawRelay-v0.4-raw。运行 pnpm build、pnpm test、pnpm test:browser、pnpm check:ui、python3 ml/tests/verify_report.py。启动用 ./启动PawRelay.command。下一步先用实体手机和独立试用者复核，按 review/rules.md 排除资格、授权及助手使用风险，获授权后再部署。调度以 PROJECT_CONTEXT 与最新 AGENTS 指令为准，续聊 ID 见 review/dispatch.md。

### 双端接力检查点
本目录原无 Git，以 SHA-256 验证通过的 v0.3.0 包初始化基线 a021c27。本段为第三阶段本机候选收口。AG8/AG9 仅只读输出，未改项目文件。对照基线复核了主控落地的账本、API 类型、资金说明、录制和配套测试，通过本地验收。两次调度模型及续聊编号见 review/dispatch.md。

本段改动包括根目录七份记忆、README、requirements、package.json、.gitignore，api/{store.ts,server.ts,schema.sql}，web/src/{api.ts,Studio.tsx,Detail.tsx,style.css}，tests/ledger.test.ts，ops 下四份结果、素材来源、ui/record.mjs 与 film 脚本，review/{phase3,rules,dispatch}.md，submission 下 demo-trace、writeup、PawRelay.mp4 和 srt。构建产物随压缩包分发，不进入 Git。

下一段为实体设备与试用准备。先读七份记录，核对 git log 和 git diff。仅允许修改 design/usability.md、review/phase4.md、ops/ui/browser.spec.mjs 及进度、问题、任务和交接记录。完成标准为可执行的两会话试用脚本、可匿名记录的完成率和失败点、实测与模拟分列，浏览器回归无新增失败。其他代码修复由主控重新划定范围。禁止并行写同一文件、上传私有代码或数据、修改冻结模型、以脚本冒充真人、真实收付款、擅自联网发布或提交。实体设备不可用时标待验。交班时更新本文件并提交检查点。

## 第四阶段 · 实体设备与试用准备检查点（2026-12-17 · Antigravity）

- **当前阶段：** 第四阶段“实体设备与试用准备”已完成本机交付与回归核验；进入待实体真机接入、参赛者组织真人独立试用（A09）及合规授权核查阶段。
- **已完成：**
  1. 更新 `design/usability.md`：补全独立 `PAW_USAGE=trial`（端口 `4321`、`local-run/trial` 数据隔离）启动与导出命令、双浏览器无痕清场规范（换人关闭无痕窗口而非点 `Reset demo` 级联删除试用库记录）、`RM5`/`RM10` 首捐对应的 `RM11.00` 补齐预选分支核对表、14 项失败点标准化编码（`F-T1-*` 至 `F-S4-*`）与匿名完成率公式，并将真人实测空表（`0 / 5`）与自动化模拟/真机待验表严格分列。
  2. 扩展 `ops/ui/browser.spec.mjs`：用例由 20 项增至 22 项（隔离 Chromium `151.0.7922.34` 与 WebKit `26.5` 各 11/11 通过，无新增失败），实测消解 `.file-picker` 文件框双引擎键盘聚焦与焦点环待查项，并新增试用协议回归（放弃支付释放预留、`RM5` 首捐非预选补齐、同浏览器 `?preview=friend` 与自开过滤、并发旧报价刷新确认、`/evidence` 接力漏斗对账及重置后旧接力链接失效提示）。
  3. 新增 `review/phase4.md`：建立模拟列与真机/真人实测列分列验收报告，记录 `api/server.ts` 本机 `127.0.0.1` 与 `Host` 限制下的三种合规真机/双会话路径及四项实体设备待验清单。
  4. 离线全量复核通过：`tsc -p tsconfig.json && vite build` 通过，`node --test tests/*.test.ts` `37/37`，`node ops/render-check.mjs && node ops/ui/run.mjs` `5/5`，Playwright `22/22`，`python3 ml/tests/verify_report.py` `0` 失败 `3` 既有警告，`PAW_USAGE=trial` 烟雾验证通过。
- **待做（含范围外观察，未越界顺手改）：**
  1. **实体手机四项待验（UX1 / A07）：** 当前无已连接物理手机且未授权公网 HTTPS。接入真机后需核验：（a）iOS Safari / Android Chrome 动态视口与软键盘弹起下 `dialog`（`90dvh`）滚动与按钮可见性；（b）`navigator.share` / `navigator.canShare({ files })` 调起系统原生分享面板传 `pawrelay.png` + 接力链接及取消回退；（c）系统相册权限拒绝回退与剪贴板授权行为；（d）VoiceOver / TalkBack 读屏焦点顺序。注意范围外观察：`api/server.ts` 仅监听 `127.0.0.1` 且拒绝局域网 IP `Host`（返回 `403 Local access only.`），Android 真机可直接用 `adb reverse tcp:4321 tcp:4321` 走回环验收，iPhone 真机或双手机跨网测试须在获授权后配置 HTTPS 反向代理 `PAW_PUBLIC_ORIGIN`（或由主控决定是否单开开发态局域网开关范围）。
  2. **真人无提示双会话试用（VAL1 / A09）：** 当前实测 `0 / 5`。由参赛者按 `design/usability.md` 招募 5–8 名独立成年人执行并填表 A；若首批通过 `< 4/5`，按最高频 `S0` 失败点编码由主控重新划定 `web/src/` 修复范围并开启新批次重测。
  3. **合规确认、14 天成本记录与公开材料（LEG1 / A08 / DOC1 / PUB1）：** 待参赛者核实个人资格、早期外部 AI 助手审查私有代码的规则适用边界及素材许可并给出明确授权后，再部署在线环境、连续记录 14 天 `trial` 用量、在 Kaggle 干净环境复跑公开 Notebook 并核对提交材料。
- **只许改的文件范围（下一段接力建议）：**
  - 若下一段仅回填真机核验与首批真人匿名试用结果：仅允许修改 `design/usability.md`、`review/phase4.md`、`PROGRESS.md`、`ISSUES.md`、`TASK_BOARD.md`、`HANDOFF.md`。
  - 若真机或真人试用暴露前端/服务缺陷需改代码：须先由主控在 `HANDOFF.md` 显式划定允许修改的 `web/src/`、`api/` 或 `tests/` 文件范围后再执行。
- **完成标准（下一段接续）：**
  - 实体手机四项待验清单给出真机实测结论；首批 5 名独立真人受试者无提示完成率达到 `≥ 4/5`（或如实记录未达标编码并完成新批次复测）；真机/真人实测数据与模拟数据持续严格分列且零 PII；全部回归测试零失败。
- **禁止事项：**
  - 禁止并行写同一文件、向外部上传私有代码或受限比赛数据、修改冻结模型（`ml/export/*`）或反复打开留出集选模、以自动化脚本或自测冒充真人试用记录、发起真实收付款、未经参赛者明确授权擅自联网部署/发布或提交。
- **本段改动清单：**
  - `design/usability.md`
  - `ops/ui/browser.spec.mjs`
  - `review/phase4.md`
  - `PROGRESS.md`
  - `ISSUES.md`
  - `TASK_BOARD.md`
  - `HANDOFF.md`

## 第五阶段 · 离线提交预检与公开包合规审计检查点（2026-12-17 · Antigravity）

- **当前阶段：** 第五阶段“离线提交预检与公开包合规审计”已完成（基线 `c7fd1e0`）；全量离线材料、数据口径与隐私边界已复核闭环，进入公开前许可证/路径微调、真机与真人试用、以及获参赛者授权后的在线部署阶段。
- **已完成：**
  1. 新增 `review/phase5.md`：
     - **Writeup 与字幕对账：** 核实 `submission/writeup.md` 共 `1,104` 词（去标题正文 `1,057` 词，满足 `≤ 1,500` 词限制并留约 `396` 词空间补公开链接与实测摘要）；文中及 `submission/PawRelay.srt` 共 `18` 项实验、排序回放、账本与千人月活成本情景数字同 `ml/report/final.json`、`contracts/{money,scenarios}.ts`、`submission/demo-trace.json` 100% 一致。
     - **Notebook 与媒体资产核验：** `ml/pawrelay.ipynb` 含 16 个单元格（7 个代码格执行序号 `1..7` 连续、零报错、零原始记录及零 32 位 `RescuerID` 泄露）；`submission/PawRelay.mp4` 实测时长 `168.0s`（低于 180s 上限）、`1280×920` H.264 + AAC、`faststart=True`；封面（`1600×900`）、分享卡（`800×800`）与四档视口截图尺寸合规且临时标识已遮罩。
     - **隐私泄露扫描与许可证盘点：** 扫描全部 137 个 Git 跟踪文件及历史提交记录，确认零密钥、零本地用户路径（`/Users/...`）、零个人邮箱及零 `.csv`/`.sqlite`/`.data` 受限文件；核对 13 项直接运行/开发依赖均为宽松许可（MIT / ISC / Apache-2.0 / OFL-1.1）。
  2. 复跑离线测试均无回归：`node --test tests/*.test.ts` `37/37`、`node ops/render-check.mjs && node ops/ui/run.mjs` `5/5`、`python3 ml/tests/verify_report.py` `0` 失败 `3` 既有警告（结合第四阶段 Playwright `22/22`）。
- **待做（含审计发现的范围外待办项，未越界顺手改）：**
  1. **`P0-1` 补充开源 `LICENSE` 与第三方素材边界声明（公开仓库前必办）：** 由参赛者选定合规 OSI 开源许可证（如 MIT 或 Apache-2.0），新增根目录 `LICENSE` 并更新 `package.json` 许可字段，明确开源许可仅适用于项目原创代码，不对 `web/public/pets/*.jpg`（Pexels License）与内置字体（`OFL-1.1`）做二次授权。
  2. **`P1-1` Kaggle 输入路径自动发现兜底（公开 Notebook 复跑前建议）：** `ml/train.py` 与 `ml/pawrelay.ipynb` 的 `discover()` 当前要求 `/kaggle/input` 下路径名含 `'adoption'` 子串；若赛事挂载路径为 `/kaggle/input/petfinder-ai-fur-good/train.csv`，建议追加表头 `COLUMNS` 校验兜底（不改任何筛选逻辑与冻结模型参数）并在 Kaggle 干净内核复跑验收。
  3. **`P1-2` / `P2-1` 公开链接回填与目录整理：** 获授权上线后向 `submission/writeup.md` 补入在线站点、公开 GitHub、Kaggle Notebook 与 YouTube 链接；确认公开分支是否移除或归档早期静音预演 `submission/storyboard.mp4` 及是否补充英文根 `README` 评委指引。
  4. **延续第四阶段待验与待授权项：** 实体手机四项待验（UX1 / A07，真机直连注意 `api/server.ts` 仅绑定 `127.0.0.1` 与 `Host` 校验）、5–8 人无提示双会话真人试用（VAL1 / A09，当前 `0 / 5`）、参赛资格与早期外部 AI 助手规则边界确认（LEG1）、获授权后的受控 HTTPS 部署与 14 天 `trial` 用量采集（A08 / PUB1）。
- **只许改的文件范围（下一段接力建议）：**
  - 若推进公开包合规补齐（`P0-1` + `P1-1` + 英文评委入口）：由主控或参赛者授权修改 `LICENSE`、`package.json`、`README.md`、`ml/train.py`、`ml/make_notebook.py`（注意保留已执行 `ml/pawrelay.ipynb` 输出或重新干净执行）及四份共享记录。
  - 若推进局域网真机测试或回填真机/真人试用结果：按第四阶段约定仅改显式授权的 `api/server.ts`、`tests/ledger.test.ts` 或 `design/usability.md`、`review/phase4.md` 及四份共享记录。
- **完成标准（下一段接续）：**
  - 所选方向的授权文件修改通过全量测试（Node `37/37`、Playwright `22/22`、`verify_report.py` `0` 失败且冻结模型哈希 `pr-lightgbm-db08cdcae5` 不变），第三方资产不重授权边界清晰，实测与模拟继续严格分列且零 PII。
- **禁止事项：**
  - 禁止并行写同一文件、向外部上传私有代码或受限比赛数据、修改冻结模型参数（`ml/export/*`）或基于留出集调参、以自动化脚本冒充真人试用、发起真实收付款、未经参赛者明确授权擅自联网部署/发布或提交。
- **本段改动清单：**
  - `review/phase5.md`
  - `PROGRESS.md`
  - `ISSUES.md`
  - `TASK_BOARD.md`
  - `HANDOFF.md`

## 第六阶段 · 公开包合规补齐、受控部署模板与打包预检检查点（2026-12-17 · Antigravity）

- **当前阶段：** 第六阶段“公开包合规补齐、受控部署模板与打包预检”已完成（基线 `cca63b6`）；所有可在本机离线闭环的代码、文档、许可证、Kaggle 寻路兜底、反向代理配置模板与自动化发布门禁均已就绪并通过验证。下一阶段进入依赖实体真机、真人受试者招募及参赛者本人授权上线/提交的实测环节。
- **已完成：**
  1. **补齐 `P0-1` 开源许可与第三方素材边界：** 新增根目录 `LICENSE`（MIT License，明确仅适用于原创源码，排除 `web/public/pets/*.jpg` 的 Pexels License、内置 `OFL-1.1` 字体、Kokoro-82M 语音模型权重与受限竞赛数据二次授权）；`package.json` 增补 `"license": "MIT"` 与 `"check:release": "node ops/release-check.mjs"`。
  2. **补齐 `P1-1` Kaggle 输入自动发现兜底：** 更新 `ml/train.py` 的 `discover()`，在优先匹配含 `'adoption'` 路径后追加其余 `/kaggle/input/**/train.csv` 按 `COLUMNS` 表头匹配兜底，并原位同步至 `ml/pawrelay.ipynb` 第 1 代码格（仅 3 行增量，100% 保留 `1..7` 执行序号、图表输出及冻结模型参数 `pr-lightgbm-db08cdcae5`）。
  3. **补齐 `P2-1` 英文评委入口与视频区分：** 在 `README.md` 顶部增补 `English Quickstart for AI Fur Good Judges`，说明模拟边界、核心提交件、本地复现命令与 2 分钟评委核查路径，并明确区分 168 秒配音实录 `PawRelay.mp4` 与早期静音预演 `storyboard.mp4`。
  4. **新增受控 HTTPS 部署模板与发布门禁：** 新增 `ops/deploy/{Caddyfile.example,pawrelay.service.example,README.md}`（`127.0.0.1:4317` 回环绑定 + Caddy TLS 同源代理 + `PAW_USAGE=trial` 14 天用量与热备规范）和 `ops/release-check.mjs`（一键校验许可证、全仓零密钥/零 `/Users/` 路径/零受限数据、Writeup 词数与 18 项指标、168s 视频规格、Notebook 源码一致性及内存 `PAW_PUBLIC_ORIGIN` 反向代理防线）。
  5. **全量离线回归通过：** `tsc -p tsconfig.json && vite build` 通过，Node 单测 `37/37`，SSR + JSDOM/Canvas `5/5`，Playwright 双引擎 `22/22`（22.2s），`node ops/release-check.mjs` 通过，`python3 ml/tests/verify_report.py` `0` 失败 `3` 既有警告。
- **待做（需硬件、真人参与或参赛者外部授权，未虚报完成）：**
  1. **实体手机真机四项待验（UX1 / A07）：** 接入 Android（`adb reverse tcp:4321 tcp:4321`）或获授权上线 HTTPS 后在 iPhone Safari / Android Chrome 实测动态视口与软键盘、`navigator.share` 原生分享面板、相册权限拒绝回退及移动读屏；如需同 Wi-Fi 局域网直连测试，需显式授权修改 `api/server.ts` 与 `tests/ledger.test.ts`。
  2. **真人无提示双会话试用（VAL1 / A09）：** 当前实测 `0 / 5`，由参赛者按 `design/usability.md` 组织 5–8 名独立成年人执行并匿名填表 A；若首批通过 `< 4/5`，按高频 `S0` 失败编码划定前端修复范围。
  3. **参赛资格/规则核实与授权上线提交（LEG1 / A08 / DOC1 / PUB1）：** 参赛者确认个人报名资格与早期外部 AI 助手审查代码规则边界后，按 `ops/deploy/README.md` 部署受控 HTTPS 实例并采集 14 天 `trial` 用量，在 Kaggle 干净环境实跑 `ml/pawrelay.ipynb`，上传 YouTube 视频与公开 GitHub 仓库（公开前可按需决定是否从公开分支移除旧 `submission/storyboard.mp4` 及替换 `LICENSE` 署名），最后向 `submission/writeup.md` 回填公开 URL 并保存提交回执。
- **只许改的文件范围（下一段接力建议）：**
  - **场景 A（回填真机核验或真人试用匿名结果）：** `design/usability.md`、`review/phase4.md`、`PROGRESS.md`、`ISSUES.md`、`TASK_BOARD.md`、`HANDOFF.md`。
  - **场景 B（开启本机同 Wi-Fi 局域网真机调试开关）：** `api/server.ts`、`tests/ledger.test.ts`、`ops/部署说明.md`、`review/phase4.md` 及四份共享记录。
  - **场景 C（获参赛者上线授权后回填公开链接与实测摘要）：** `submission/writeup.md`、`README.md`、`LICENSE`（仅当参赛者替换正式署名时）、`review/phase6.md` 及四份共享记录。
- **完成标准（下一段接续）：**
  - 所选场景改动后 `pnpm build`、`pnpm test`（≥ 37 项）、`pnpm check:ui`、`pnpm check:release`、`pnpm test:browser`（≥ 22 项）及 `python3 ml/tests/verify_report.py` 全部零失败；真机/真人实测与模拟数据持续严格分列且零 PII。
- **禁止事项：**
  - 禁止并行写同一文件、向外部上传私有代码或受限比赛数据、修改冻结模型参数（`ml/export/*`）或重开留出集调参、以自动化脚本或自测冒充真人试用、发起真实收付款、未经参赛者明确授权擅自联网部署/发布或提交。
- **本段改动清单：**
  - `LICENSE`
  - `package.json`
  - `README.md`
  - `ml/train.py`
  - `ml/pawrelay.ipynb`
  - `ops/deploy/Caddyfile.example`
  - `ops/deploy/pawrelay.service.example`
  - `ops/deploy/README.md`
  - `ops/release-check.mjs`
  - `review/phase6.md`
  - `PROGRESS.md`
  - `ISSUES.md`
  - `TASK_BOARD.md`
  - `HANDOFF.md`

## 第七阶段 · 受试者任务单、干净公开包自检、规则问询草稿与容器部署模板检查点（2026-12-17 · Antigravity）

- **当前阶段：** 第七阶段已完成（基线 `0813e45`）；现场试用展示单、排除旧静音预演的干净公开归档包构建/沙盒自检、主办方合规问询草稿及 VPS/容器双套受控部署模板均已落盘并通过验证。后续推进等待真机接入、真人受试者测试或参赛者本人合规确认与上线授权。
- **已完成：**
  1. **纯英文受试者单页阅读卡：** 新增 `design/participant-card.en.md`（仅含知情提示、`T1`–`T5` 与折页后的 `S1`–`S4`，零评分标准与按钮提示），在 `design/usability.md` 关联引用，并在 `ops/release-check.mjs` 增加反剧透自动校验。
  2. **干净公开发行包与独立临时目录自检：** 新增 `ops/pack-public.mjs`（`pnpm pack:public`），导出 `local-run/release/PawRelay-v0.4.0-public.zip` 与 `.sha256`（自动剔除 `.data/`、`node_modules/`、`.git/` 与旧静音预演 `submission/storyboard.mp4`），并在系统临时目录零 `node_modules` 条件下自动验证受限文件零残留、6 套 Node 测试（`37/37`）、`verify_report.py`（`0` 失败 `3` 警告）以及独立端口 HTTP 服务 6 个路由（`/api/v1/health`、`/`、`/demo`、`/evidence`、`/calibration.png`、`/api/v1/usage`）全 `200`。
  3. **主办方规则确认草稿：** 新增 `review/organizer-inquiry.en.md`（公开 Discussion 简版 Option A、详细事实备查版 Option B 及参赛者自检清单，仅供参赛者本人审阅使用）。
  4. **容器化单实例受控部署模板：** 新增 `ops/deploy/{Dockerfile.example,.dockerignore.example,fly.toml.example,render.yaml.example}` 并更新 `ops/deploy/README.md`，在不改动 `api/server.ts` 回环与同源防线的前提下，通过容器内轻量 `caddy` 将平台 `:$PORT`（默认 `8080`）受控桥接至 `127.0.0.1:4317`，锁定单实例 `1 GB` SQLite 持久卷。
  5. **阶段报告与全套验证：** 新增 `review/phase7.md`；构建、Node `37/37`、SSR + JSDOM/Canvas `5/5`、`release-check.mjs`、`pack-public.mjs` 及 `verify_report.py` 全部零失败。
- **待做（需物理设备、真人参与或参赛者外部操作，未虚报完成）：**
  1. **实体手机真机四项待验（UX1 / A07）：** 动态视口与软键盘、`navigator.share` 原生分享面板、相册权限拒绝回退及移动读屏（如需同 Wi-Fi 局域网手机直连，另行授权本机局域网调试开关）。
  2. **真人无提示双会话试用（VAL1 / A09）：** 当前实测 `0 / 5`，使用 `design/participant-card.en.md` 与 `design/usability.md` 组织 5–8 名独立成年人执行并匿名记录。
  3. **参赛者合规核实与授权上线提交（LEG1 / A08 / DOC1 / PUB1）：** 参赛者确认资格及规则边界（可参考 `review/organizer-inquiry.en.md`）后，按 `ops/deploy/README.md` 部署受控 HTTPS 实例采集 14 天 `trial` 用量、在 Kaggle 干净内核实跑 `ml/pawrelay.ipynb`、上传视频与公开代码，最后向 `submission/writeup.md` 回填公开 URL 并保存提交回执。
- **只许改的文件范围（下一段接力建议）：**
  - **场景 A（回填真机核验或真人试用匿名结果）：** `design/usability.md`、`review/phase4.md`、`PROGRESS.md`、`ISSUES.md`、`TASK_BOARD.md`、`HANDOFF.md`。
  - **场景 B（开启同 Wi-Fi 局域网真机调试开关）：** `api/server.ts`、`tests/ledger.test.ts`、`ops/部署说明.md`、`review/phase4.md` 及四份共享记录。
  - **场景 C（获上线授权后回填公开链接、实测摘要或修复真人试用暴露的 UI 卡点）：** 由主控或参赛者按实际需求显式指定 `submission/writeup.md`、`README.md`、`LICENSE` 或 `web/src/*` 具体文件及四份共享记录。
- **完成标准（下一段接续）：**
  - 改动后 `pnpm build`、`pnpm test`（≥ 37 项）、`pnpm check:ui`、`pnpm check:release`、`pnpm pack:public`、`pnpm test:browser`（≥ 22 项）及 `python3 ml/tests/verify_report.py` 全部零失败；实测与模拟持续分列且零 PII。
- **禁止事项：**
  - 禁止并行写同一文件、向外部上传私有代码或受限比赛数据、修改冻结模型参数（`ml/export/*`）或重开留出集调参、以自动化脚本或自测冒充真人试用、发起真实收付款、未经参赛者明确授权擅自联网部署/发布或提交。
- **本段改动清单：**
  - `design/participant-card.en.md`
  - `design/usability.md`
  - `ops/pack-public.mjs`
  - `ops/release-check.mjs`
  - `ops/deploy/.dockerignore.example`
  - `ops/deploy/Dockerfile.example`
  - `ops/deploy/fly.toml.example`
  - `ops/deploy/render.yaml.example`
  - `ops/deploy/README.md`
  - `package.json`
  - `review/organizer-inquiry.en.md`
  - `review/phase7.md`
  - `PROGRESS.md`
  - `ISSUES.md`
  - `TASK_BOARD.md`
  - `HANDOFF.md`

## 第八阶段 · 受控局域网真机调试开关与试用库零 PII 汇总检查点（2026-12-17 · Antigravity）

- **当前阶段：** 第八阶段已完成（基线 `97ff810`）；至此本地演示、同 Wi-Fi 真机直连开关、非 HTTPS 局域网兼容性修复、双会话试用套件（主持人脚本 + 受试者单页英文卡 + 零 PII 数据库对账脚本）、开源许可证、Kaggle 路径兜底、VPS/容器部署模板与干净公开归档自检已全部闭环。剩余步骤全部为需要物理手机、真人受试者或参赛者本人线上账号执行的操作。
- **已完成：**
  1. **受控 RFC 1918 局域网真机开关（`api/server.ts`）：** 新增可选 `PAW_LAN_ORIGIN` 参数（未设置时仍固定绑定 `127.0.0.1` 并拒绝非回环 `Host`；设置时严格校验 `http://` + RFC 1918 私网 IPv4 且端口匹配 `PORT`，拒绝公网 IP、`0.0.0.0`、域名或与 `PAW_PUBLIC_ORIGIN` 混用，HTTP 局域网下省去 `Secure` Cookie 属性以便 iOS/Android 持久化会话）。
  2. **修复局域网非安全上下文首屏崩溃隐患（`web/src/api.ts`）：** 实测 Chromium 与 WebKit 在 `http://192.168.x.x`（`isSecureContext=false`）下 `crypto.randomUUID` 为 `undefined`；已补 `crypto.getRandomValues` 144-bit 十六进制兜底，重新编译 `dist/` 并通过实网段双引擎浏览器测试。
  3. **试用库零 PII 离线汇总（`ops/trial-summary.ts` / `pnpm trial:summary`）：** 只读汇总 `local-run/trial/pawrelay.sqlite` 各独立空间的匿名接力漏斗（编号 `R01`、`R02`…）与 `trial` 日用量，零输出访客令牌、`demoId`、`orderId` 或 `shareCode`。
  4. **新增单测、双引擎回归与运行文档：** `tests/ledger.test.ts` 扩至 `38/38`；`ops/ui/browser.spec.mjs` 扩至 `24/24`（Chromium 12/12、WebKit 12/12，实跑真实局域网 IP 非安全上下文双会话接力）；更新 `ops/部署说明.md`、`package.json` 并新增 `review/phase8.md`；`pack-public.mjs` 沙盒零依赖自检与 `verify_report.py`（`0` 失败 `3` 警告）全部通过。
- **待做（均需实体手机、真人受试者或参赛者本人线上执行）：**
  1. **实体手机真机四项实测（UX1 / A07 · `待验`）：** 按 `review/phase8.md` 第 3 节命令启动同 Wi-Fi `PAW_LAN_ORIGIN` 服务（测原生 `navigator.share` 时另走 Android `adb reverse` 或上线 HTTPS），在真机核验动态视口与软键盘、原生分享面板、相册权限拒绝回退及移动读屏，完成后回填 `review/phase4.md`。
  2. **真人无提示双会话试用（VAL1 / A09 · `0 / 5` 未开展）：** 使用 `design/participant-card.en.md` 组织 5–8 名独立成年人测试，用 `pnpm trial:summary` 对账并回填 `design/usability.md` 表 A；若首批 `< 4/5` 通过，针对最高频 `S0` 失败点迭代修复并开启新批次。
  3. **合规确认、受控部署、14 天用量与正式提交（LEG1 / A08 / DOC1 / PUB1 · `未授权`）：** 参赛者确认个人资格与外部 AI 助手规则边界（可参考 `review/organizer-inquiry.en.md`）后，部署在线 HTTPS 实例采集 14 天 `trial` 用量、在 Kaggle 干净内核实跑 `ml/pawrelay.ipynb`、上传视频与公开 GitHub 仓库，回填 `submission/writeup.md` 公开链接并保存提交回执。
- **只许改的文件范围（下一段接力建议）：**
  - **回填真机或真人试用实测记录：** `design/usability.md`、`review/phase4.md`、`review/phase8.md`、`PROGRESS.md`、`ISSUES.md`、`TASK_BOARD.md`、`HANDOFF.md`。
  - **修复真机/试用发现的界面摩擦或回填正式上线链接：** 由主控或参赛者根据实测结论显式指定 `web/src/*` 或 `submission/writeup.md`、`README.md`、`LICENSE` 及四份共享记录。
- **完成标准（下一段接续）：**
  - 改动后 `pnpm build`、`pnpm test`（≥ 38 项）、`pnpm check:ui`、`pnpm check:release`、`pnpm pack:public`、`pnpm test:browser`（≥ 24 项）及 `python3 ml/tests/verify_report.py` 全部零失败；实测与模拟数据持续严格分列且零 PII。
- **禁止事项：**
  - 禁止并行写同一文件、向外部上传私有代码或受限比赛数据、修改冻结模型参数（`ml/export/*`）或重开留出集调参、以自动化脚本或自测冒充真人试用、发起真实收付款、未经参赛者明确授权擅自联网部署/发布或提交。
- **本段改动清单：**
  - `api/server.ts`
  - `web/src/api.ts`
  - `tests/ledger.test.ts`
  - `ops/ui/browser.spec.mjs`
  - `ops/trial-summary.ts`
  - `ops/部署说明.md`
  - `package.json`
  - `review/phase8.md`
  - `PROGRESS.md`
  - `ISSUES.md`
  - `TASK_BOARD.md`
  - `HANDOFF.md`

## 第九阶段 · GPT 独立复核
已读全部共享文档并核对 a640f38..1cb20ad。主控划定本段修复范围为 api/server.ts、ops/ui/browser.spec.mjs、ops/trial-summary.ts、tests 下的对应回归、ops 下发布与打包脚本、部署模板和说明、design 试用文档、review/phase8.md、review/phase9.md 与四份接力记录。仅离线复核寻路和冻结产物，不访问原表或训练。不得开启局域网、部署、付费、提交、发信或记录虚构试用。
追加修复范围仅限 ml/train.py 和 ml/pawrelay.ipynb 的 discover 表头读取，以及 ml/tests 下的合成表头测试。已用空白候选文件复现 EmptyDataError 阻断后续正确文件。

### 第九阶段检查点 · 独立验收结论
五段 [agy] 原提交已按 Git 实际差异复核。本地修复后通过，不能据此宣布上线就绪。详见 review/phase9.md。基线 38 项 Node，修复后 40 项，双引擎两轮均 24 项通过，DOM 5 项，构建、合成表头、check:release、pack:public 和模型报告通过。真实 LAN 和真机未复跑。无参试者，未采集真人数据。独立复核未外发源码。

本段改动清单为 api/server.ts、ops/ui/browser.spec.mjs、tests/{ledger,trial}.test.ts、ops/trial-summary.ts、ops/{release-check,pack-public}.mjs、ops/部署说明.md、ops/deploy/{README.md,Dockerfile.example,fly.toml.example}、design/{participant-card.en,usability}.md、ml/{train.py,pawrelay.ipynb,tests/discovery.py}、review/{phase8,phase9}.md、PROGRESS、ISSUES、TASK_BOARD 和本交接。仅 discover 有寻路调整，模型和实验报告保持冻结。

下一段开工先读七份记录和 git status/log/diff。仅允许更新 review/phase4.md、design/usability.md 与四份接力记录的匿名批次汇总，逐人数据只放本机 local-run 私有副本。发现新问题由主控先指定修复文件。真机自测按 review/phase8.md 第 3 节使用 device-check 库，真人试用按 design/usability.md 使用独立 trial 库，先登记批次构建。完成标准为四项真机证据与首五名独立成年人 T1–T4 无提示通过人数，少于四人时按阻塞点修复、另批复测。缺少设备或参与者继续标待验。命令见 review/phase9.md。
禁止同时写同一文件、公开内部仓库或旧包、传递私有代码和受限数据、重训或重开留出集、脚本冒充真人、真实收付款。规则问询仅草稿，未经参赛者明确授权不得代发、对外开放、部署、上传、付费或提交。交班更新本文件并按当前端约定提交。

## 第十阶段 · 本机断网恢复与移动分享
主控在 f032b2e 发现，订单预留成功而两次响应都丢失时浏览器没有 order ID，原会话无法找回预留。分享也缺少对设备拒绝图片、用户取消和剪贴板不可用的区分。限定本轮范围为 api/store.ts、contracts/v1.ts、web/src/{Detail,Card,ui}.tsx、相关样式、tests/ledger.test.ts、ops/ui/{check,browser.spec}.mjs、review/phase4.md 及四份接力文档。只在回环用合成订单和模拟分享接口验收，禁止外发、真支付、开放端口到局域网、改模型和填写真人结果。

反重力通过两个 antigravity-worker 在空目录仅做独立抽象方案审查，无代码交付。Opus claude-opus-5-5-high 的续聊 ID 为 7e5fe510-c1cb-448c-89a5-db23e6e56544，Gemini gemini-4-neon-high 为 62a9afcc-7b4b-4682-8c27-0184d80a1bce。主控完成实际编辑并复核。跨标签按同一项目、会话与原链接恢复，原请求重试沿用幂等键，另一标签通过快照读取原订单，不传递凭据。

### 第十阶段检查点 · 本地验收通过
已完成丢失预留及支付响应后的恢复、过期与冲销后的重试核账、分享附件预检和取消/拒绝/手动复制回退。复测见 review/phase4.md 末节。实改 api/store.ts、contracts/v1.ts、web/src/{Detail,Card,ui}.tsx、tests/ledger.test.ts、ops/ui/browser.spec.mjs、review/phase4.md 及 HANDOFF、TASK_BOARD、ISSUES、PROGRESS。无表结构变更，未改冻结模型、原训练数据或参赛视频。版本字段仍为 0.4.0，以本段 Git 检查点识别构建。

复验使用 Node 24，pnpm build、pnpm test、pnpm check:ui、pnpm test:browser、pnpm check:release、pnpm pack:public，另跑 python3 ml/tests/verify_report.py 及带 pandas 的 Python 执行 ml/tests/discovery.py。日志位于 local-run/gpt-phase10。Node 42 项、双引擎 30 项、DOM 5 组通过。启动 ./启动PawRelay.command，日常演示用 127.0.0.1:4317，仅限本机。

下一段先读七份记录、核对 git log/status/diff。仅回填 review/phase4.md、design/usability.md 和四份接力文档的去标识汇总。发现真实问题再由主控划定新的修复文件。真机用独立 device-check 库，先核验软键盘、原生分享、权限和移动读屏。委托真人试用前确认安排，按设计手册使用独立 trial 库，首批 5 人核对 T1–T4 是否至少 4 人独立完成，未验项保持待验。禁止并写同一文件、外传源码或敏感数据、解封模型、真实收付、伪造体验或未经授权邀请、联网发布、付费和提交。

## 第十一阶段 · 本机现场测试台
基线 b96916b，已核对七份文档和 Git。主控划定新增范围为 开始现场测试.command、ops/field/（本机助手、测试与扫码）、ops/pack-public.mjs 的私有排除、design/usability.md、review/phase4.md 及四份接力记录。目标为真机与试用零手输命令、匿名批次和证据隔离。测试仅回环、临时库及合成数据。禁止自行打开局域网、代为邀请、发布和提交，不修改模型或伪造结论。
追加本机成本举证范围为 ops/bench.mjs、ops/benchmark.json、submission/writeup.md，均限定匿名合成负载，严禁接触真实站点或用户库。记录本机请求、实测存储和推理，不替代 A08 或 A09。
将 ops/release-check.mjs 纳入范围，仅补基准数据与冻结模型哈希、英文稿数字核对。

### 第十一阶段检查点 · 本地验收完成，等待现场证据

- 反重力通过 MCP 分三路。claude-opus-5-5-high 只读审查首批与撤回规则，conversation_id 为 502a87a8-75f4-4adf-ad89-042529296e1e。gemini-4-neon-high 只读审查现场四项，e3e5c54e-1575-4340-aff9-540377c20239。gemini-4-neon-high 在独立临时目录实现 qr.js，047f69d0-5fd0-418d-a462-d180323a3d5f。主控核对新增源文件与验证图，复读源码，cmp 引入文件相同并独立解码 PNG。其余本机集成、批次、合成测试、基准与验收由主控完成。
- 变更清单为 开始现场测试.command、ops/field 下的 host.mjs、study.mjs、panel.js、panel.css、index.html、qr.js 和 check.mjs，另有 ops/bench.mjs、ops/benchmark.json、ops/release-check.mjs、ops/pack-public.mjs、submission/writeup.md、design/usability.md、review/phase4.md、HANDOFF.md、PROGRESS.md、TASK_BOARD.md、ISSUES.md。未改 ml、api、web 或日常演示库。
- 现场操作按 design/usability.md 开头，双击启动，关闭时先保存再退出。启动器验证仅监听 127.0.0.1:4320，未启动局域网。4321 在手机确认后临时开放，在双窗口模式仅绑定回环。日常 4317 与试用相互独立。新测试台使用逐场内存库，不能再用旧 trial-summary.ts 汇总本批。local-run/field 留本机，device.json 每系统一条，first-five.json 按首批冻结。演练不占名额。现场目录实测为空。
- 实际验收为 Node 42/42、DOM 5 组、Chromium 与 WebKit 各 15/15、双引擎测试台合成正反例、真实 Chrome 有界面演练启动和关闭均通过。合成基准 1,000 会话、2,060 请求、0 错误，细节见 review/phase4.md。模型复核 0 失败，保留折间选择不稳、猫狗覆盖差异与校准分箱偏差三项警告。打包门禁、独立解压七组测试、HTTP、SHA-256 及私有排除均通过。没有真人或真机结论。
- 复跑用 Node 24，项目根目录按顺序执行 pnpm build、pnpm test、pnpm check:ui、pnpm test:browser、node ops/field/check.mjs、pnpm check:release、pnpm pack:public。浏览器目录 PLAYWRIGHT_BROWSERS_PATH 指向 ../../work/v3/browsers 的绝对路径。另跑 python3 ml/tests/verify_report.py 和带 pandas 的 Python 执行 ml/tests/discovery.py。基准用 node ops/bench.mjs，禁止覆盖既有观测。保留日志在 local-run/phase11。复跑时关闭测试台，首批进行中不要重新构建。
- 下一段先核对七份共享记录和 git log/status/diff。只许更新 review/phase4.md、design/usability.md 与四份接力记录中的匿名汇总。若实测发现问题由主控先划定修复范围并保留旧批次。手机四项分别记实，HTTP 原生分享最多为环境受限，实际接收端需另经授权在安全连接上验证。首批为 5 位独立成年人，至少 2 位平时不接触救助或众筹，至少 4 位无提示完成 T1–T4 且账本匹配，T5 仅诊断。有撤回、技术中断、冲突或背景不足则复核，不补位、不混合版本。
- 仍待本人安排真人、核实资格与外部助手条款。Kaggle 干净运行、授权 HTTPS 部署及 14 天观测、视频和仓库公开与正式提交未执行。禁止多个智能体同改文件、解冻模型、发送邀请、写入虚构实测、外传私有记录、真实收付款、付费或擅自发布提交。收尾必须更新本文件并提交 [gpt] 检查点。

## 第十二阶段 · 现场反馈与接力状态一致性
从 0a40257 接续，七份共享记录和上次 Git diff 已核对。本人反馈已验证，现场目录未见结果文件，不据此认定参与者人数、通过率或设备能力。发现手机到时直接清空表单、已满项目仍邀请补齐、他人预留易误解为已付款。主控划定修复范围为 ops/field/、web/src/Detail.tsx、web/src/Card.tsx、web/src/style.css、ops/ui/browser.spec.mjs、design/usability.md、review/phase4.md、四份接力记录。只用回环、隔离临时目录及合成场景。保留原构建，若出现进行中的真人批次，停止替换构建。禁止访问真实支付、联网发布、提交、修改冻结模型、发出真实分享或代填现场数据。

### 第十二阶段检查点 · 已安排真人试用，等待确认记录

- 本机版本以 0a40257 为基线，已核对七份记录、Git 历史与差异。参赛者反馈已安排真人，核对时 local-run/field 无已保存结果。不能由此推断是否已有人完成，更不可填报通过率。原 dist 保留于 local-run/phase12/dist-before，本轮应用指纹 bcad423176b8a952。若首批在其他版本已开始，保留该版本，禁止混用或补位。
- 通过反重力 MCP 分两路执行。claude-opus-5-5-high 只读审查超时、重启和重复请求，conversation_id 为 05c6ca53-0451-4038-8f07-8bdddc5fab44。gemini-4-neon-high 在隔离目录实现唯一文件 draft.mjs，conversation_id 为 1f5bc1a7-ccbc-4b32-9fbe-5f251dee9357。已核对临时目录、实际源码和引入差异，cmp 一致并独立测试。主控负责现场恢复、接力页面及回归。未向外援提供私有源码、试用数据或凭证。
- 变更清单为 web/src/Detail.tsx、Card.tsx、style.css，ops/ui/browser.spec.mjs，ops/field 下 draft.mjs、host.mjs、panel.js、study.mjs、check.mjs，另有 design/usability.md、review/phase4.md、HANDOFF.md、PROGRESS.md、ISSUES.md、TASK_BOARD.md。没有改动模型、应用 API、合同、受试者任务卡或试用结果。
- 筹满与预留在分享消息、卡片、入口和报价上区分。新增 4 项复现由红转绿。主持台可恢复同构建手机草稿，超时关网，重启不启动局域网。真人评分仅在原进程同标签页刷新时恢复。任何草稿均不自动确认。现场结果只看 device.json 和 first-five.json 已确认内容，禁止把 device-draft.json、截图、未决席位或演练计入。匿名汇总区分单步观察、首次受阻、T5 和完整核验。
- 本段验收为构建、Node 42/42、DOM 5 组、双引擎 34/34、现场沙盒、寻路验证、发布门禁和独立包复跑通过。模型 0 失败 3 项既有警告。复跑命令同第十一阶段，日志 local-run/phase12。测试台沙盒使用临时回环端口。双击 开始现场测试.command 后点「真人试用」，T5 后先锁定再评分，见「本场已保存」后再换人。日常演示 ./启动PawRelay.command。不要在试用期间重建 dist、改任务卡、换数据库或替换启动中的进程。
- 下段先核对七份记录、git status/log/diff 和批次状态。只许对 design/usability.md、review/phase4.md、四份接力记录填匿名汇总。出现本机问题先定修复范围并隔离构建。首批 5 人中至少 2 位平时不接触救助或众筹，T1–T4 至少 4 位无提示且账本一致，T5 单列。中断、撤回及冲突按规则复核。原生分享真实接收、资格和外部助手条款、Kaggle 干净内核、受控 HTTPS 及 14 天观测仍待条件。禁止擅自邀请、公开、付费、实收、提交、解冻模型、传递私有资料或伪造人为证据。结束更新交接并做 [gpt] 本地提交。

## 第十三阶段 · 参赛材料与独立评审工具
基线 b242cbe。本人确认已安排，现场目录为空，仍不计算真人指标。按本轮要求由主控划定范围为 submission/、ops/film/、ops/ui/record.mjs、ops/judging/、ops/release-check.mjs、ops/pack-public.mjs、README.md、review/phase4.md 和四份接力记录。保持首批构建 bcad423176b8a952、实验卡与模型不变，全部复跑走本地回环隔离环境。不得邀请、发布、上传、实收、付费或向外部服务传递私有文件。

### 第十三阶段检查点 · 参赛候选材料已复验

- 现场试用已安排。开工和收尾均未发现现场结果，禁止从空目录推断是否已开始、人数、成功率或设备结论。应用指纹 bcad423176b8a952 保持不变，未触碰 web、api、contracts、ml、ops/field、受试者卡及现有服务。单独输出到 local-run/phase13/dist-verify 与原构建逐文件一致。未打开局域网、邀请、付费、收付或发布。
- 已读七份共享记录和 Git 差异，实查模型与额度。反重力 MCP 三路均成功。claude-opus-5-5-high 只读审查评审要点，conversation_id 5a8e5f40-f4bb-4028-8c91-4a89663ab565。gemini-4-neon-high 在各自隔离目录实现 scenario.mjs 和 sensitivity.mjs，会话依次为 e4a04387-6716-4392-bf59-dc9154ddac35 和 ef055970-00a9-493c-bdd7-b6bc5c37c977。未给私有文件、个人信息或凭据。两份交付已核对目录、逐行复读和 cmp，主控在原四种方法上加入无预测对照并改正来源注释，独立测试通过。续派同一任务沿用对应会话。
- 本段清单为 README.md、submission 下的 judge.html、gallery.md、writeup.md、PawRelay.mp4 和 screens 下四张 PNG，ops/judging 下的 scenario.mjs、sensitivity.mjs、build.mjs、check.mjs，ops/film 下的 cut.py 和 README.md，ops/release-check.mjs、ops/pack-public.mjs、review/phase4.md 及 HANDOFF、PROGRESS、ISSUES、TASK_BOARD 四份根记录。候选包在 local-run/release，工作日志与原片在 local-run/phase13。内部日志和原片均不进包。
- 模型未重训。原报告复核 0 失败 3 既有警告。历史固定分配回放 124 对 94 与 124 对 86 分别隔离模型贡献和对比低曝光，不能冒充线上转化。费用与收入保留假设标签。独立评审页从应用测试轨迹和冻结报告取数。脚本复查 19,501 个金额、5 个策略、退款与非法输入。英文稿 1,398 词，影片 168 秒、4,200 帧完整解码，配音沿用既有 15 段。核对图库说明、章节时间、字幕、双会话操作与原片。应用 42/42、DOM 5 组、浏览器 34/34、现场沙盒、离线评审页双引擎与独立包均通过，详见 review/phase4.md。
- 本机直接打开 submission/judge.html，保留目录结构。日常演示用 ./启动PawRelay.command，现场用 ./开始现场测试.command。Node 24 复验命令为 node ops/judging/build.mjs、node ops/judging/check.mjs、pnpm test、pnpm check:ui、pnpm test:browser、node ops/field/check.mjs、pnpm check:release、pnpm pack:public，另跑 python3 ml/tests/verify_report.py 和带 pandas 的 Python 执行 ml/tests/discovery.py。Playwright 目录同第十一阶段。改评审数据后可用 node ops/judging/build.mjs --write 更新嵌入块。试用期间用 node_modules/.bin/tsc -p tsconfig.json 和 node_modules/.bin/vite build --outDir 指向全新临时绝对路径，禁止覆盖 dist。
- 下段先核对七份文档和 Git，再仅读 local-run/field 下已确认的匿名统计，排除演练、草稿与未决席位。只许向 design/usability.md、review/phase4.md 和四份根记录回填匿名汇总。未完成首批时保持构建冻结，新增独立材料由主控先界定范围。首批 5 人、至少 2 位平时不接触救助或众筹，至少 4 人无提示完成 T1–T4 且账本一致，T5 单列。不得补位或跨版本合并。仍待资格及外部助手条款核实、真实设备与安全分享、Kaggle 干净运行、14 天托管观测和明确发布授权。禁止多方并写、传递私有文件、修改冻结模型、伪造结果、擅自邀请、实收付、付费、联网发布或提交。结束更新交接并做 [gpt] 提交。

## 第十四阶段 · 独立接力规划器
基线 5563f1a。开工核对七份文档和 Git，现场目录未见已确认记录，仍以已安排、待回收处理。主控按本轮目标划定新增范围为 ops/planner/、启动接力规划.command、README.md、submission 的评审入口、英文稿、图库和新截图、ops/judging/check.mjs、ops/release-check.mjs、ops/pack-public.mjs、review/phase4.md 及四份根目录接力记录。只做与当前模拟账本互通的独立主持人功能。原应用和冻结模型、试用构建 bcad423176b8a952、任务卡、试用库与正在运行的服务不动。仅本机回环、内存账本和合成场景，禁止真实收付、代发消息、伪造受试者结果、发布、提交和付费。

### 第十四阶段收尾与验收

- 基线 5563f1a，旧压缩包另存 local-run/phase14/prior。开工与收尾两次均无已确认现场数据，用户已安排试用，不据空目录推断参与情况。4317 服务保持原样。原应用、现场脚本、卡片与冻结模型对基线无差异，隔离构建逐文件一致，指纹 bcad423176b8a952。未开放局域网、收付、付费、发布或提交比赛。
- 反重力 MCP 权限与落盘分开验收。claude-opus-5-5-high 只读风险复核 2a3f0412-9442-47af-9615-f52d6cd12cd0。gemini-4-neon-high 隔离交付 oracle.mjs，f972afe3-ca4e-41f9-a9b6-dd0b3f60d64f，已逐行查看并与实际文件 cmp 一致。主求解器 f1c9c630-96d3-402e-b4af-8e0891471962 的两次写入均无文件，未采信成功标志。主控实现 split.mjs，随后同会话 claude-opus-5-5-high 只读复核笔数下界。已独立核验实际差异。继续原子任务须复用对应 conversation_id。Astra 未接入，未向外援传凭证或试用记录。
- 完成组织者本机规划、模型排序、分笔预算、可选费用对照、预留与退款联动、复制前校验、失效与异常处理。独立内存库和 Cookie 命名空间，链接只适用于同机独立浏览器会话。净额缺口 RM17.80 的两方案模拟费差 RM1.03。假设不代表真实效果。通过 48,012 组独立枚举、24 个大额边界、7 个拒绝案例及 48 轮账本回放。双引擎规划器、离线页、原 42 项、DOM 5 组、浏览器 34 项和现场沙盒通过。ML 0 失败 3 既有警告。英文稿 1,470 词，视频沿用 168 秒。180 文件干净包通过独立解压、浏览器打开、CRC、私有排除与 SHA-256 复验。详见 review/phase4.md。
- 本段改动为 ops/planner/ 下 host.mjs、app.mjs、index.html、style.css、split.mjs、oracle.mjs、verify.mjs、check.mjs，启动接力规划.command，README.md，submission/ 下 judge.html、gallery.md、writeup.md、screens/planner-1180.png，ops/judging/check.mjs、ops/release-check.mjs、ops/pack-public.mjs、review/phase4.md，根目录 HANDOFF、PROGRESS、TASK_BOARD、ISSUES。候选包在 local-run/release，日志及截图在 local-run/phase14。
- 启动用 ./启动接力规划.command 或 Node 24 执行 node ops/planner/host.mjs，打开 http://127.0.0.1:4322/planner/，Control+C 清空。原应用与现场命令保持不变。验收依次执行 node ops/planner/verify.mjs、node ops/planner/check.mjs、node ops/judging/check.mjs、node ops/release-check.mjs、node ops/pack-public.mjs。原回归、隔离构建和 ML 命令同第十三阶段。浏览器使用已有 Playwright 目录。
- 下一阶段先复核七份记录和 Git。仅读 local-run/field 已确认匿名汇总，排除草稿、演练和未决席位。回填仅限 design/usability.md、review/phase4.md 及上述四份根记录。首批 5 人，至少 2 人平时不接触救助或众筹，至少 4 人无提示完成 T1–T4 且账本一致，T5 单列。禁止跨版本合并、替补和脚本冒充真人。无记录时可独立改善 ops/planner/ 与评审材料，仍需双引擎及归档验收。不得改试用应用、dist、冻结模型和受试者卡。不得多人并写或传私有材料。仍待资格及外援规则、手机实测、接收端分享、Kaggle 干净运行与托管观测。未经明确授权禁止邀请、付费、真实收付款、部署发布或比赛提交。收尾更新交接并做 [gpt] 检查点。

## 第十五阶段 · 离线评委新输入实验
基线 10fe34b。复核七份共享记录与上一段 Git 差异，现场目录无已确认结果。独立评审材料仅改 ops/judging/、submission 的 judge.html、图库、截图和英文稿、README.md、ops/release-check.mjs、ops/pack-public.mjs、review/phase4.md 与四份接力记录。只读冻结推理、排名与汇总统计，不重训、不再评估留出集，不接触原始记录。禁止改变试用构建、现场流程、账本、任务卡和服务。禁止上传、发布、付费、对外邀请和真实收付。

### 第十五阶段收尾与验收

- 开工、收尾 local-run/field 无已确认记录。用户已安排试用，人数和结果未知。应用指纹 bcad423176b8a952，原始 dist 与隔离产物逐文件一致。未修改试用应用、任务卡、模型、现场脚本、受试者数据或原服务。未向外援传私有源码、数据或凭证。旧归档在 local-run/phase15/prior。上一阶段解压副本比对无差异后移至 ../../work/phase14-archive.fdvX62/previous-extract，避免 ML 校验误报重复报告。
- 反重力 MCP 通过两个 antigravity-worker 实际调用。gemini-4-neon-high 会话 73d4c06f-bf31-4b07-bbca-f3790afab880 独立实现 audit.mjs，首次无文件，续聊后确认仅该文件，主控复读、cmp、检查暂存差异，自行测试 600 个位置变换和 9 组拒绝输入通过。gemini-4-neon-low 会话 7751b88d-c30e-4873-9bbb-ae7718f2a417 只读复核不确定性提示，采纳毛色不变、样本外警告和历史分组对照。续派同任务复用相应 ID。Astra 未接入。
- 双击 submission/judge.html，选 Try the model，切换 1 month、42 months、High score。只从正式代码和原报告构建内嵌演示。86,640 组合、20 个 Python 参考、50 个排序情景通过。浏览器按 7 种宽度验收，两个引擎阻断 HTTP 后未见外部请求。原应用 42 项、DOM 5 组、34 项浏览器、规划器和现场沙盒通过，ML 0 失败 3 既有警告。详见 review/phase4.md。英文稿 1,484 词，影片沿用 168 秒。local-run/release 下候选包 185 文件，无依赖解压验收通过。SHA-256 为 caf2e21568120733a512f8046e310b7e74fee080563da59b88884a92c8dc4852。
- 清单为 ops/judging 下 audit.mjs、fig-bundle.mjs、fig-ui.js、fig-verify.mjs、build.mjs、check.mjs，ops/pack-public.mjs、ops/release-check.mjs、submission 下 judge.html、writeup.md、gallery.md、screens/fig-1080.png，README.md、review/phase4.md 和 HANDOFF、PROGRESS、TASK_BOARD、ISSUES。Node 24 运行 node ops/judging/build.mjs、node ops/judging/fig-verify.mjs、node ops/judging/check.mjs、node ops/release-check.mjs、node ops/pack-public.mjs。更新生成块用 node ops/judging/build.mjs --write。解压到仓库外，node ops/judging/check.mjs 后加解压后的 judge.html 路径。运行与原回归命令同第十三、十四阶段。正式材料勿直接复制私有工作树。
- 下段先读七份记录与 Git，仅读 local-run/field 确认过的匿名汇总。仅可将汇总回填 design/usability.md、review/phase4.md 和四份接力记录。首批 5 人，至少 2 人平时不接触救助或众筹，至少 4 人无提示完成 T1–T4 且账本一致，T5 单列。无记录时可在 ops/judging、ops/planner 与评审材料继续独立验证，需双引擎、打包与解压验收。不得改试用构建、模型、任务卡和数据，不得补位、混批、代做真人试用或多人并写。仍待资格与 AI 外援边界确认、真机与原生分享、Kaggle 干净运行和托管观测。禁止擅自对外发信、邀请、消费、真实收付、发布和提交。收尾更新交接并做 [gpt] 提交。

## 第十六阶段 · 视频开场、Notebook 独立复现、上线前演练

基线 ab9c161。已核对七份记录、Git 差异及现场目录。无已确认现场记录。按本轮任务扩展范围至 ops/film、submission 的视频字幕与图库、ops/judging 的离线指南测试、ops/deploy、ops/reproduce、ml/README.md、README.md、发布与打包检查、review/phase4.md 及四份接力记录。原应用、dist、试用卡、现场库、训练代码、封存结果及已执行 Notebook 保持只读。采用隔离的开发集复现，不重新评估留出集。部署仅在回环与临时数据库演练，禁止对外发送代码或数据、邀请、真实收付、消费、发布、提交或假冒真人。

### 第十六阶段收尾与验收

- 基线 ab9c161。开工与收尾均检查 local-run/field，未见已确认现场记录，不能推断参与人数和任务完成状态。应用、dist、现场脚本、受试者卡、原 Notebook、冻结模型和报告未改，试用指纹 bcad423176b8a952。旧包与旧片在 local-run/phase16/prior。保持 4317 及其他现场服务不动。未对外提供私有代码、输入或凭证，未邀请、收付款、付费、上线或提交比赛。
- 先查模型与额度。反重力三路均显式指定 gemini-4-neon-high。新任务会话 c1743d44-b18e-4d82-86ec-5ba32ef8ccc2 只读给出开场建议，主控据实际录屏与音频改为 10+10+11 秒。62c4526d-dd68-4222-bc22-32e28f3b65a0 交付 notebook_guard.py，53d30a92-9435-4471-8068-1064803ab1f2 交付 readiness.mjs。两路首报成功均无文件，原会话重试后核对各自目录、源码、cmp、暂存差异和真实测试。续派同任务沿用对应会话。Astra 未接入。
- 片头替换三段英文旁白和字幕，加入费用分解及排名前后对比。168 秒、4,200 帧，31 秒后的 3,425 帧逐帧相同。15 段音频与字幕通过检查。两份 Notebook 在本机各运行 7 个单元，四份产物逐字节一致，只评估开发折。精简运行副本通过临时 HTTPS、预留时重启、热备恢复和退款复核。原应用 42 项、DOM 5 组、浏览器 34 项、现场沙盒、规划器和评委页通过。ML 静态复核 0 失败 3 项已知警告。详见 review/phase4.md。194 文件候选包 SHA-256 为 562d257cc46a191c8dd1e12ff6bade818797ce7e42e5157e4ca46f8a6494e3af，精简包 aaf9ba3d67fa120f4ed30a415f7556ea15236b7182fff3f2c96dbcfd8d9856e0。
- 清单为 README.md、ml/README.md，ops/film 下 README.md、cut.py、lines.json、overlay.cjs，submission 下 PawRelay.mp4、PawRelay.srt、gallery.md，ops/reproduce 下 check.py、notebook_guard.py、prepare.py、replay.py，ops/deploy 下 .dockerignore.example、Dockerfile.example、README.md、config.mjs、edge.Caddyfile、pawrelay.service.example、readiness.mjs、rehearse.mjs、stage.mjs，ops/pack-public.mjs、ops/release-check.mjs、review/phase4.md、HANDOFF、PROGRESS、TASK_BOARD、ISSUES。local-run/phase16 内含日志、PawRelay-first-30s.mp4、PawRelay-dev-check.ipynb、PawRelay-v0.4.0-runtime.zip 与校验文件，候选包仍在 local-run/release。
- 运行入口沿用 ./启动PawRelay.command、./开始现场测试.command、./启动接力规划.command。复验用 python3 -B ops/reproduce/check.py、node ops/deploy/rehearse.mjs、node ops/release-check.mjs、node ops/pack-public.mjs。Node 24 与 OpenSSL，授权 CSV 走 PAW_CSV，Python 使用 ../../work/v2/env/bin/python，配置 DYLD_FALLBACK_LIBRARY_PATH 指向该环境 lib/python3.12/site-packages/sklearn/.dylibs。python ops/reproduce/replay.py 和加 --rehearsal 两种方式。生成演练副本和 VPS 副本详见 ml/README.md、ops/deploy/README.md，需全新输出位置。隔离构建、回归与解压复测同第十三至十五阶段。
- 下段先复核七份文档和 Git，再仅读取现场已确认匿名汇总。只回填 design/usability.md、review/phase4.md 和四份根记录。首批 5 人，至少 2 人平时不接触救助或众筹，至少 4 人无提示完成 T1–T4 且账本一致，T5 单列。排除演练、草稿、未决席位，禁止补位、跨版本合并、伪造真人或修改冻结模型、试用应用和任务卡。无记录时可在 ops/reproduce、ops/deploy、ops/judging 和评审材料内继续独立验证，保留双引擎、授权输入与解压验收。实际 Docker/Caddy、真机与原生分享、个人资格与外援规则、Kaggle 干净运行、域名与成本观测待核实。不得并写、传私有材料或未经授权邀请、付费、收付款、发布、上传或参赛提交。收尾更新交接并做 [gpt] 检查点。

## 第十七阶段 · 规则、评审与真实代理验证

基线 d62f43f，已核对七份记录、Git 差异和空现场目录。按本轮要求将工作限定于 ops/deploy、发布检查、评审文档、英文说明和接力记录。只允许隔离的本机测试、公开规则查证与脱敏外派。不得影响已有服务或现场记录，禁止修改应用、模型、数据及受试者材料，禁止对外挂站、发布、提交、接受条款、付费或收付款。

### 第十七阶段收尾与验收

- 本地任务已完成，下一阶段先核对七份记录、git status、log 与本次 diff。开工与收尾检查 local-run/field 均为空，无法认定参与人数或试用结果。bcad423176b8a952 不变。4317、试用应用、原始数据、受试者卡、模型、Notebook 和留出集均未改。仅公开读取 Kaggle 赛事页、讨论及构建工具和镜像，未访问 PetFinder 生产系统，未发送询证、私有资料或凭据，未发布、付费、真实收付或提交。
- 反重力三路独立任务均显式指定模型。规则 claude-opus-5-5-high plan 会话 cf96de10-05f0-4a5f-b579-63a3754cd679 未能取得全文，不采信搜索摘要。主控重取官方 9 页与讨论逐项核对。评委 claude-opus-5-5-high plan 会话 a271eddc-aa94-4e6e-8c95-74b8c2ade26e 仅见脱敏概要，主控查实物复核 3/2/3/2/3，模拟 65 分，未采纳复用留出集建议。gemini-4-neon-high accept-edits 会话 945ef9b7-d2a5-47f5-bfbb-632cf8d7137f 仅在独立目录交付通用 binds.mjs。核对单文件 3,173 字节、源码、cmp、暂存差异、离线异常用例与真实端口映射后通过。续聊同一任务沿用对应会话。最近查到 Gemini 五小时/周剩余 95%/54%，Claude 与 GPT 共享池 71%/24%。下轮重查。Astra 未接入。
- 主控在临时隔离 Linux ARM64 虚拟机验证 Docker 29.5.2、Node 24.24.0、Caddy 2.11.9。修复 HEAD 健康探针与退出处理，默认 demo，镜像按摘要固定。两轮 1 CPU、256 MiB、4 并发、各 1,000 合成会话、30 次模拟付款，各 2,060 次成功，p95 为 111.99 与 49.00 ms。换容器及 8080→10000 后同一接力余额 RM60.90，独立 TLS、备份恢复和退款通过。初次传解压目录的 tar 命令禁用了递归，改回递归后从完整候选构建复跑通过。两轮结果均保留，最终包与复跑包的 Docker 输入及探针相同。无任何线上流量或真人计入。测试容器、命名卷、临时虚拟机及其临时目录已清理。
- 独立构建逐字节一致。应用 42/42，DOM 5 组，双引擎 34/34，匿名现场沙盒、规划器、评委指南及解压复验通过。冻结报告 0 失败 3 项已知提示。发行检查覆盖 204 跟踪文件。198 文件候选包 local-run/release/PawRelay-v0.4.0-public.zip 的 SHA-256 为 1224e1b3b022309fd60b082e410cc352aa2d9070a66807582266442d628012e9。local-run/phase17/PawRelay-v0.4.0-runtime.zip 为 2668ab1ab2f9781f416a86f3576c6b7225dd89c5a44ba9538c5ad20a08ac956e。旧包备份、公开页响应、两轮日志与测试工具位于 local-run/phase17。仅候选包可供后续授权审阅，禁止上传整个工作区或 Git 历史。
- 本段变动为 HANDOFF、PROGRESS、TASK_BOARD、ISSUES、PROJECT_CONTEXT、README、requirements，review 下 rules、organizer-inquiry.en、phase17，submission/writeup.md，ops 下 pack-public、release-check，ops/deploy 下 .dockerignore.example、Caddyfile.example、Dockerfile.example、README、binds、check-caddy、check-docker、config、docker-benchmark.json、edge.Caddyfile、fly.toml.example、pawrelay.service.example、probe、rehearse、render.yaml.example。同步修正旧需求中允许传脱敏源码的冲突及过时模型分派。比赛答复对辅助编程有利，未证明个人资格或个案获批。询证草稿未发送。
- 启动沿用 ./启动PawRelay.command 和 ./开始现场测试.command。隔离复验沿用十六阶段。新增 node ops/deploy/check-docker.mjs --offline、node ops/deploy/check-caddy.mjs、node ops/deploy/rehearse.mjs。完整容器复验仅在新建隔离 Linux VM 用 --local-vm，步骤见 ops/deploy/README.md。node ops/release-check.mjs 与 node ops/pack-public.mjs 不启动 Docker。实测脚本或核心输入修改后须重跑实测、保留原始输出并更新证据，不能手工填数绕过检查。
- 下段仅允许在 design/usability.md、review/phase4.md、review/phase17.md、review/rules.md 与四份根记录回填有来源的证据，独立验证限 ops/deploy、ops/judging、ops/reproduce 与对应评审材料。无确认记录则仍标待验。首批五人中至少两位不熟悉公益，至少四位无提示完成 T1–T4 且账本一致，T5 单列。不得替换样本、混入草稿或模拟、改冻结模型或试用流程、并写同文件、传私有源码数据或以未批准的方式发帖、邀请、使用云资源、发布或提交。资格与工具条款待本人确认。取得明确授权后再做 Kaggle 干净运行、公开入口匿名复核、域名证书、实测成本和保持在线。收尾更新交接并提交 [gpt] 检查点。

## 第十八阶段 · 接力转化、回访与交付成本

基线 5eb085b。已检查七份记录、上轮改动和空现场目录。按本轮任务将验证范围扩至独立的 ops/planner、ops/judging、ops/deploy、对应说明与发布检查。规划器使用隔离内存库，不接入现场试用。保护冻结应用、模型、原始资料与参与者流程，不联系第三方或发布。此前候选包已备份到 local-run/phase18。

### 第十八阶段收尾与验收

- 基线 5eb085b。开工、收尾的 local-run/field 均无确认条目。试用指纹 bcad423176b8a952，未改 web、api、contracts、dist、ops/field、受试者卡、冻结模型、Notebook 或留出集。未干扰 4317 或现场流程。只在回环和内存演练，未向外部助手提供项目文件、私有代码、记录或凭据，未发送邀请、上线、付费、收付款或提交。
- 先查 MCP 和用量。反重力 gemini-4-neon-high accept-edits 的通用独立任务 b1651d7f-f985-4fea-b2b1-1ece0f19ab2c 交付 funnel.mjs 2,199 字节，a143fa2a-273d-4a1a-bc9f-efd038ce2f1c 交付 budget.mjs 1,527 字节。核对隔离目录、源码、cmp 和暂存差异，并以实际账本和枚举独立验证。claude-opus-5-5-high plan 的 4e325037-514b-4ccf-b0f6-020e6ed5b107 提供零样本、重复冲正和冷暖访问反例，无代码交付。续派同任务用相应会话。最近查询 Gemini 五小时 93%、周 53%，Claude/GPT 五小时 67%、周 21%，下轮重新查。Astra 未接入。
- 规划器增加可选邀请预览、复制前重新验价、按项目去重漏斗、24 小时回访与达标后单条本地致谢。无实收、无对外联络。评委指南含 6 个真实内存账本的合成快照和固定总量保本计算。5,952 组、1 分钱误差、跨日去重、重试、重复退款、隔离与越权测试通过。详细结果及后续实验见 review/phase17.md 增补。VPS Caddy 仅缓存成功且带内容哈希的构建资源。20 次本机浏览器脚本得重开响应体中位数下降 72.0% 和 71.8%，不等于整体费用下降。容器模板及镜像输入未改，本轮未重跑 Docker。未测真实效果，未提高模拟分数。
- 验收见 PROGRESS.md。旧包与日志在 local-run/phase18。local-run/release/PawRelay-v0.4.0-public.zip 共 206 个文件，SHA-256 为 8277582f4fb7442f25af2efceabcff9ae8da727e6f20c730c80aa12bdb1566db。英文稿 1,482 词、视频 168 秒。首次默认解码发现 ZIP 中中文文件名损坏，改用 Python zipfile UTF-8 与稳定顺序、时间、权限，逐项解压验证与重复构建通过。双浏览器自动化使用本机开发依赖。公开候选不含这些依赖、现场资料、询证和内部报告。
- 本段文件为 HANDOFF、PROGRESS、TASK_BOARD、ISSUES、README、review/phase17.md，ops/deploy 下 Caddyfile.example、README、check-caddy、transfer、transfer-check、transfer.json，ops/judging 下 budget、build、check，ops/planner 下 activity、app、check、funnel、host、index.html、replay、style.css，ops/pack-public.mjs、ops/release-check.mjs，submission 下 gallery.md、judge.html、screens/follow-1040.png、writeup.md。
- 使用 Node 24。原启动 ./启动PawRelay.command 与 ./开始现场测试.command 不变。新功能单独 ./启动接力规划.command 或 node ops/planner/host.mjs，本机 4322。直接打开 submission/judge.html，选择 Community。复核 node ops/planner/replay.mjs、node ops/planner/check.mjs、node ops/judging/check.mjs、node ops/deploy/transfer-check.mjs、node ops/deploy/check-caddy.mjs、node ops/deploy/rehearse.mjs、node ops/release-check.mjs、node ops/pack-public.mjs。Caddy 见 local-run/phase17/tools/caddy/2.11.9/bin。实测复跑 node ops/deploy/transfer.mjs 输出到全新临时文件，按 ops/deploy/README.md 更新证据。不要覆盖原观测或用推算代替实测。
- 下轮先读七份共享记录、核对 Git、只取现场已确认匿名汇总。受试结果仅回填 design/usability.md、review/phase4.md 和四份根记录。首批五人中两人以上不熟悉公益，至少四人无提示完成 T1–T4 且账本一致，T5 单列。无确认记录时可在 ops/planner、ops/judging、ops/deploy、ops/reproduce 与对应评审材料内独立验证，须保留构建指纹、双引擎、数字校验与解压检查。禁止并写、补造数据、改冻结模型或试用任务、传私有文件、替用户接受条款，未经明确授权不得开展外部试验、付费、收付款、公开、上传或提交。资格、授权、Kaggle 在线运行、真机及现场结果、14 天成本观测待办。收尾更新交接并提交 [gpt] 检查点。

## 第十九阶段 · 合作评估与参赛准备

基线 40e7f8c。已核对七份记录、Git、现场目录与 Kaggle 当前九项页面，未见已确认试用记录，旧包已备份在 local-run/phase19。按本轮授权仅在 ops/judging、参赛材料、发布检查和相关说明内推进。外援只收抽象任务。不修改试用版本、模型及原始输入，不联系机构、不代签、不公开、付费、提交或收付款。

### 第十九阶段收尾与外援验收

- 20 分钟虚构案例演练和单页英文简报已接入评委指南。检查资金池、个案失效、同总额错分手续费、重复与缺失、全额退款及人力上限。独立于在用的受试流程。review/phase19.md 包含依据、分工、暂停条件和未发送的联系草稿，已排除在源码包外。
- Antigravity 两个 gemini-4-neon-high 任务均在独立目录。对账会话 8ec1bb71-565f-432e-b219-8e224cec946d 已逐文件核对、cmp 及异常回归后接收。链接会话 069ce7f8-d3d6-4626-825b-778cefcc0192 同会话重试后延迟落盘，差异见 local-run/phase19/links-review.diff。反例发现把 GitHub 仓库与 /r/xyz 视为演示网站，未整体接收。采用主控实现并补强 GitHub 用户名及本地域名约束。claude-opus-5-5-high 会话 05cabbb9-49e4-4a2a-b10c-f18be4a4a424 只读评估机构风险和工作量。承接同一任务沿用相应会话。示例工时和退款费用归属均非实测。
- 改动清单为 ops/judging/partner 下 build、check、reconcile、walk 和 reviewed.json，ops/judging/entry 下 check、links 和 prepare，ops/pack-public.mjs、ops/release-check.mjs、submission 下 partner.html、PawRelay-shelter-brief.pdf、judge.html 和 writeup.md，以及 README.md、review/phase19.md、HANDOFF.md、PROGRESS.md、ISSUES.md、TASK_BOARD.md。未改变 web、api、contracts、ml、ops/field、受试任务或 dist。
- 已核对 42 项应用、5 组 DOM、34 项浏览器、合成现场沙盒及独立构建。ML 静态核查 0 失败 3 既有警告。试用指纹 bcad423176b8a952。合作演练双引擎 1180/360/320 通过。归档内 7 组自测、HTTP、冻结指标、解压后双引擎评委指南、合作演练、规划器、回放、传输计算、Caddy 及本地 TLS 恢复通过。重复打包同字节，216 项，SHA-256 16966035e639dbd5278b742b07c9853f3d9604236c57f5921bcf5134d94d840d。归档在 local-run/release，原包备份在 local-run/phase19。
- 私人核对目录 local-run/Kaggle-review-9p6cTH，先读 00-先读我.md。22 份材料校验通过，禁止整体上传。1425 词英文稿、9 张图库图片、168 秒视频及英文字幕、正式 Notebook、源码与合作走查已分类。四个链接均待补。未经验证不得声称匿名可访问、Kaggle 托管执行成功、已获机构认可或已参赛。
- Node 24，沿用 ./启动PawRelay.command、./开始现场测试.command 和 ./启动接力规划.command。勿占用已有 4317，规划器独立 4322。直接打开 submission/partner.html 或 submission/judge.html。复验 node ops/judging/partner/build.mjs、node ops/judging/partner/check.mjs、node ops/judging/entry/check.mjs、node ops/release-check.mjs、node ops/pack-public.mjs。node ops/judging/entry/prepare.mjs 会重跑打包并新建私人目录，授权取得链接后按说明填写 local-run/entry-links.json 加 --require-links 再生成。缺项必须拒绝，格式通过后仍须单独验收公开访问。
- 下轮先读七份根记录、核对 Git、仅检查现场已确认匿名汇总。现场仍空，A09 待验。首批 5 人中至少 2 人不熟悉公益，至少 4 人独立完成 T1–T4 且账本一致，T5 单列。结果只许写 design/usability.md、review/phase4.md 及四份根进度记录。无记录可在 ops/judging、ops/planner、ops/deploy、ops/reproduce 及对应评审材料中继续独立验证，需保留指纹、双引擎回归、数字一致性和归档解压验收。禁止并写同一文件、替真人评分、改冻结模型或试用流程、传私有数据、代签、擅自付费、收付款、联系机构、部署到公网、上传或提交。待本人核实资格、AI 与素材授权，授权后再做 Kaggle 干净运行、匿名线上验收和 14 天成本观测。每段更新交接并提交 [gpt] 检查点。

## 第二十阶段 · 评委复审

基线 7c0a883。复查七份共享记录、Git 与现场目录，仍未见已确认记录。两次取回官方九项页面，与上轮逐字节相同。上版包已备份在 local-run/phase20。限评委指南、材料与校验工具。试用、模型和运行服务保持不变。

### 第二十阶段收尾与验收 · 2026-12-18

- [内部模拟评审](review/phase20.md) 逐项复查初筛、技术核验、五项评分与分类奖。假设资格及线上交付通过时按整级为 67.5/100。未将此分当成平台评分或名次预测。现场复核无已确认条目。四个公开链接缺失时严格模式按预期拒绝。未上线、提交、联系机构、收付款或操作用户账户。
- Opus 只读摘要盲评 claude-opus-5-5-high 会话 8fdb9449-a150-4414-a12b-4ff30fbdb28f。隔离派工 gemini-4-neon-high 的 counter.mjs 中断后实际存在，未能恢复返回清单或会话 ID。按未验收代码逐行核对，cmp 隔离原件，独立 16,896 组现金流与线性搜索通过。早期 audit 隔离区为空，未认作交付。主控实现 film 和反例检查。独立逐字稿渲染任务 gemini-4-neon-high 会话 f45f33f1-f64c-4b2e-92ae-b744e52c3b5e 返回成功，核对仅 transcript.mjs，逐行复核、cmp、时间和转义测试通过。独立算术复核 gemini-4-neon-low 会话 31911110-8a94-42e4-931c-87e106817999 确认盈亏平衡需新增 4 笔，退回 1 笔时需 5 笔含退款。同一任务续用已知会话。外援只收脱敏摘要与通用任务。
- 变更清单为 ops/judging 下 build、check、counter、counter-check、film、film-check、transcript、entry/prepare，ops/pack-public.mjs，submission 下 judge.html、economics.md、gallery.md、writeup.md，README.md、review/phase20.md 及 HANDOFF、TASK_BOARD、PROGRESS、ISSUES。已增加增量对照、五种覆盖差区间和时间索引。原应用、试用版本、冻结模型和 168 秒影片未修改。
- Node 24.24.0。隔离构建与 dist 相同，指纹 bcad423176b8a952。42 项应用、5 组 DOM、34 项浏览器、合成现场、双引擎评委页、规划器和机构练习、Notebook 一致性及反例通过。ML 报告 0 失败 3 已知警告。两次打包逐字节相同，222 项、17.82 MiB、SHA-256 bdf1415271ab11566416baa3732eedbfc8c0e769d2a1530b1a65c2ea695c1c1f。解压核对内容、启动权限、CRC、隐私排除、回环双引擎、Caddy、TLS 恢复及回放通过。本轮未重新启动 Docker 虚拟机，容器性能数据来自第十七阶段。
- 先读 local-run/Kaggle-review-Mu2Ikd/00-先读我.md。23 份私人材料 SHA-256 校验通过，严禁整目录上传。候选包在 local-run/release，上版和本轮测试日志在 local-run/phase20。直接打开 submission/judge.html，选择 Added value 或 Read the film。沿用 ./启动PawRelay.command、./开始现场测试.command、./启动接力规划.command，避开在用的 4317，规划器独立 4322。复验 pnpm test、pnpm check:ui、pnpm test:browser、node ops/judging/build.mjs、node ops/judging/check.mjs、node ops/judging/partner/check.mjs、node ops/planner/check.mjs、node ops/field/check.mjs、python3 ml/tests/verify_report.py、node ops/release-check.mjs、node ops/pack-public.mjs。浏览器缓存用 ../../work/v3/browsers。node ops/judging/entry/prepare.mjs 新建私人目录。获得真实公开链接后按目录说明使用 --require-links 并独立核实匿名访问。
- 下一阶段开工先读七份共享文档、核 Git、仅取现场已确认匿名汇总。首批 5 人中至少 2 人不熟悉公益，至少 4 人独立完成 T1–T4 且账本一致，T5 分列。回填仅限 design/usability.md、review/phase4.md 和四份进度记录。无记录时仅在 ops/judging、ops/planner、ops/deploy、ops/reproduce 和对应评审材料内独立验收。保留指纹、双引擎、数值核对、解压和隐私检查。禁止并写、虚构真人或成效、改冻结模型与在用试用、传私有代码数据、代签、擅自付费、对外联络、收付款、联网发布或提交。本人资格、历史 AI 边界、授权、Kaggle 线上运行、真机和 14 天成本待办。每段更新交接，提交 [gpt] 检查点。

## 第二十一阶段 · Notebook 复现与低成本验证

基线 9a650a3。复查七份根记录、Git、现场及官方页面。确认记录仍为空。上一版源码包已备份到 local-run/phase21。限 ops/reproduce、ops/deploy、评委材料及关联门禁。云端仅做离线准备，真实执行限本地开发集，禁止再次评估留出集。

### 第二十一阶段收尾与外援验收 · 2026-12-18

- [阶段核验与获奖方向](review/phase21.md)。现场复查无已确认记录。按本轮规则查额度、显式指定反重力模型并隔离。Claude 周池紧张，三路均用 gemini-4-neon-high。只派通用算术、JSON 比较与脱敏审查。无源码、训练输入、账号或密钥外发。Astra 工具未接入。
- 反重力只读审查 49aa490a-00aa-410b-9df2-19e0f5da1517 的遗漏 WAL 反例已独立验证。容量会话 f65920cc-7dc9-4af2-b1d8-856ad6ca7e05 多次报告成功但无文件，续同会话后仅 headroom.mjs 落盘，核对源码和 cmp，独立验证 465 组边界及非法输入。JSON 会话 cf5c0a80-4334-49f5-ba66-2786a3063657 同会话重试后仅 parity.py 落盘，外援未能运行 Python。主控对照临时实现，复核原文件后用标准 Decimal 简化数字处理。原件和整合版分别实际运行本机回归。差异留在 local-run/phase21/parity*.diff。同一任务续用对应 ID。
- 正式版以 PAW_FINAL=0 本地重放，演练版不依赖 PAW 路径变量，分别使用全新 IPC 内核完成 7 个代码单元，四项开发产物散列一致，均未计算留出。对应回执为 local-run/phase21/dev-final.json 和 rehearsal-final.json。下载验证仅读文件。两份软件版本不同只提示 review，数值变更须停止。正式模式借本机已封存的输出副本检验读取，不代表 Kaggle 执行。
- 私人演练目录 local-run/Kaggle-private-ji4msqaa，development 和 submission 为空。两个双击核验脚本在原目录运行，严禁整目录上传。参赛准备目录 local-run/Kaggle-review-o94vGK 含 23 份校验过的材料，04-Notebook 仅原件。正文按空白 1465 词，内存测试加链接 1473 词，视频 168 秒。缺四链接时 --require-links 拒绝。源码包在 local-run/release，上一版备份与日志在 local-run/phase21。
- 新 VPS 备份命令在独立私有目录创建唯一快照，校验结构、外键、同一事务的金额和归因摘要。最终 3,000 会话主库 138.91 MiB，正常备份保留全部 90 组接力，故意只拷主文件时为 89 组。全部来自合成账本。压力测试假设同盘保留 7 份等大全备再创建 1 份，预计 1254.96 MiB。未修改真实卷或运行中数据库。VPS 运行副本 38 文件哈希通过。Docker 本轮仅做离线模板检查。
- 修改清单为 ops/reproduce 下 README、prepare、replay、check、download_check、parity、private_kit、verify_download，ops/deploy 下 README、fly.toml.example、render.yaml.example、stage、headroom、snapshot、snapshot-check、storage、storage-source、storage-check 与 storage.json，ops/judging 下 build 和 check，ops/pack-public.mjs、ops/release-check.mjs、submission/judge.html、submission/writeup.md、review/phase21.md、README 及本轮四份根进度文档。
- 验收结论为隔离构建与 dist 一致，试用指纹 bcad423176b8a952。42 项应用、5 组 DOM、34 项浏览器、现场沙盒、两个 Caddy 入口、TLS 恢复、双引擎的评委页、合作演练与规划器通过。解压副本首轮 Chromium 对 Fig 浏览量输入框发生一次 4 秒超时，未改阈值，整套重试通过。两引擎五档屏宽共 30 次额外填写均通过，留意偶发抖动。未改冻结模型，ML 静态 0 失败和 3 项原警告。候选包 17.84 MiB，234 文件，重复产物一致，SHA-256 2e2693e2cd92bc278ef0d08ca689bd0aa9deed256f967bdb0e1fd9cd4daf0d3d。
- 启动沿用 ./启动PawRelay.command、./开始现场测试.command 和 ./启动接力规划.command。避开在用的 4317，规划器 4322。Node 24、pnpm test、pnpm check:ui、pnpm test:browser、node ops/field/check.mjs、node ops/judging/check.mjs、node ops/judging/partner/check.mjs、node ops/planner/check.mjs。浏览器缓存 ../../work/v3/browsers。复验 node ops/deploy/snapshot-check.mjs、node ops/deploy/storage-check.mjs、node ops/deploy/rehearse.mjs、node ops/release-check.mjs、node ops/pack-public.mjs。node ops/deploy/storage.mjs 的新观测写入全新临时文件。python3 -B ops/reproduce/check.py 只读测试。完整本地重放按 ops/reproduce/README.md，使用 ../../work/v2/env/bin/python 并配置该环境 sklearn/.dylibs 和授权 PAW_CSV。不要设置 PAW_FINAL=1。私人复现台可用 python3 -B ops/reproduce/private_kit.py 新建。
- 下轮先读七份根记录、核 Git、仅取已确认的匿名现场汇总。首批五人需至少两人不熟悉公益、至少四人无提示完成 T1–T4 且账本一致，T5 单列。受试回填仅限 design/usability.md、review/phase4.md 和四份进度记录。没有记录时仅在 ops/reproduce、ops/deploy、ops/judging、ops/planner 及对应评审资料内推进。验收需保留指纹、数值复核、双引擎、隐私和解压复验。禁止并写、重开留出或改冻结模型、动在用试用库、伪造用户或公益数据、外传私有材料、代签、擅自联网部署、发送材料、发布、提交、付费或收付款。资格和 AI 边界确认后仍需外部操作授权。每段更新交接并做 [gpt] 检查点。

## 第二十二阶段 · 复核影响评分与社区协作

基线 e9ecb26。核查七份记录、Git、现场目录与九项公开比赛页面，现场仍无已确认记录。已备份旧包。仅改独立规划器、评委材料与验证工具，不修改冻结模型、受试流程或正式站点。

- 本轮验收通过。Gemini 4 Neon High 反重力只读复评 441cb411-0767-426b-bf3a-43a3466bb60b，隔离实现 e299c068-5c45-4fa2-9363-80b5288a1088 首次未落盘，续聊后唯一交付 paired.mjs。主控核对实际文件、逐字节比对、审阅并独立测试，完成其余实现与集成。详见 review/phase22.md。当前 67.5 属于第二十阶段内部模拟，未用合成测试加分。
- 改动包括 ops/planner/{app,check,split,verify,team-check,paired,pilot,pilot-check}.mjs、index.html、style.css、pilot.md，ops/pack-public.mjs、submission/{judge.html,writeup.md,screens/team.png}、README.md、review/phase22.md、HANDOFF.md、TASK_BOARD.md、ISSUES.md、PROGRESS.md。增加两人独立上限和顺序比较，另备离线配对试验，未启动。旧演练对照副本已移出扫描范围，位置索引在 local-run/phase22/reference-backup。临时文件不得上传。
- 复验用 Node 24，设 PLAYWRIGHT_BROWSERS_PATH="$PWD/../../work/v3/browsers"。pnpm test、pnpm check:ui、pnpm test:browser，逐个运行 node ops/field/check.mjs、node ops/planner/check.mjs、node ops/planner/team-check.mjs、node ops/planner/pilot-check.mjs、node ops/judging/check.mjs、node ops/release-check.mjs、node ops/pack-public.mjs 和 node ops/judging/entry/prepare.mjs。42 单测、5 组界面、34 浏览器、现场合成、规划器和评委页双引擎、解压复验全部通过。两包 SHA-256 均为 346fa105fce54ea4f5fb80bbbc3d162914a285cde6e6660bf90be6a943ed29e1。主站构建一致，现场指纹 bcad423176b8a952。主站 ./启动PawRelay.command 和现场 ./开始现场测试.command 分开使用，规划器 ./启动接力规划.command 或 node ops/planner/host.mjs，选 Milo → Two budgets。
- 接手先核 Git 和七份根记录，查现场已确认匿名汇总。A09 首批五人至少两人不熟悉公益，至少四人无提示完成 T1–T4，核账一致，T5 另计。回填仅改 design/usability.md、review/phase4.md 与四份进度记录。无记录时只改 ops/planner、ops/judging、ops/deploy、ops/reproduce 和相关测试、评审材料及交接。下一步优先在隔离候选片验证前 30 秒对照叙事，保留原片，核查字幕、数值、移动端、指纹和双引擎解包复验。另行授权后才开展配对模拟，不混入 A09。
- 禁止并写、改冻结模型、重开留出、动在用试用库、收集个人信息、模拟冒充真人、外传私有材料、代签、擅自招募联系、收付款、付费、联网部署、发布或提交。资格、历史 AI 范围、素材与四个在线入口待核。每段更新记录并做 [gpt] 检查点。

## 第二十三阶段 · 同预算对照、长期等待覆盖与视频开场
基线 718b93a。已核 Git、七份根记录与空的现场目录。在 local-run/phase23/prior 保留原片、字幕、评审资料和前一版归档。分开验证支付选项、历史覆盖与假设支持，拒绝用脚本代表真人。视频候选仅在独立目录制作。

- 本段已验收。Gemini 4 Neon High 隔离实现 01a40051-aa78-4dcc-974f-7de8b011336d 与 bc925d73-a5cf-48e1-a729-402669dd4b22 首次回执无文件，同会话重试后各落盘一份。主控核实 frontier.mjs 和 bridge.mjs，前者补参数边界，后者逐字节一致。匿名摘要只读审查 1648779c-a69c-466e-a906-d989a91d585f 促成 20 组开发回放，未向外援传项目文件。读 review/phase23.md 了解反例、实际测量和评分限制。
- 文件范围为 ops/film/{README.md,cut.py,lines.json,overlay.cjs}、ops/judging/{benefit,bridge,build,check,film-check,frontier,funding}.mjs、ops/pack-public.mjs、ops/planner/{app.mjs,check.mjs,pilot.md,split.mjs}、ops/reproduce/reach.{py,json}、submission/{PawRelay.mp4,PawRelay.srt,gallery.md,judge.html,writeup.md}、README.md、review/phase23.md 和四份进度记录。冻结产物、主站、试用及指纹 bcad423176b8a952 未变。
- 42/42 单测、5 组界面、34/34 浏览器、现场沙盒、解压规划器与评委页 Chromium/WebKit 通过。并行时复制链接一次超时，单独及最终版通过，见 ISSUES.md。开发集两次复验一致，静态验证 0 失败 3 既有警告。英文 1470 词，含示例链接 1478。影片 168 秒 4200 帧，−16.5 LUFS，31 秒后的画面逐帧一致。local-run/phase23/Opening-30s.mp4 为预览。最终私有目录 local-run/Kaggle-review-OQeEgO，旧预备目录勿用。两次 246 项归档一致，CRC、权限、排除项、七套无依赖自测及解压复验通过。SHA-256 bd2d5c03eba7830666cfdcdf6893c6829fecc5d710289823fedd05f8d710371b。
- 启动与 Node 24 环境沿用上段。pnpm test、pnpm check:ui、pnpm test:browser，分别运行 node ops/field/check.mjs、node ops/planner/check.mjs、node ops/judging/check.mjs、node ops/judging/funding.mjs、node ops/judging/benefit.mjs、python3 ml/tests/verify_report.py、node ops/release-check.mjs、node ops/pack-public.mjs、node ops/judging/entry/prepare.mjs。带授权 CSV 与锁定 Python 环境时另运行 python -B ops/reproduce/reach.py --check。建议浏览器验收串行。
- 下轮先核七份根记录、Git 和现场确认汇总。A09 仍无记录，首五人中至少两人不熟悉公益，四人无提示完成 T1–T4 且账本一致，T5 单列。回填仅改 design/usability.md、review/phase4.md 和四份进度记录。其余仅限 ops/planner、ops/judging、ops/deploy、ops/reproduce 及对应测试、评审资料与记录。验证同上。可优先做独立模拟对照的分组执行与退款核对演练，避免改变 A09。禁止并写、改冻结模型、重开留出、触碰在用试用库、把测试当真人、外传个人及项目私有信息、擅自招募联系、收付款、付费、代签、发布、部署或提交。资格、历史 AI 边界及素材待本人核实，四项线上入口及另行试验均待授权。每段更新交接并做 [gpt] 检查点。
