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
