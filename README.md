# PawRelay 等家接力 · 本机演示版

[168 秒英文实录](submission/PawRelay.mp4) · [字幕](submission/PawRelay.srt) · [英文稿](submission/writeup.md) · [开源与素材许可](LICENSE) · [第五阶段预检](review/phase5.md)

本机候选 v0.4.0 · 2026-12-17 · 需求 v1.1 · 共用契约 v1

## English Quickstart for AI Fur Good Judges

**[Open the interactive judge guide](submission/judge.html)** in a browser after extracting the archive. Select **Try the model**. Switch from **1 month** to **42 months**. Fig moves from fourth to first, while a views-only queue keeps him first. Try **High score** to see a band where the model overestimated delays, or change the coat color to check that the score stays the same. No server, account or installation is needed. The guide also replays two simulated gifts and compares five policies and monthly costs. [Video chapters and gallery captions](submission/gallery.md)

- **Simulation boundary:** All shelters, pet profiles, receipts, and MYR amounts are fictional (`Demo only — no real money moves.`). No bank card inputs, paid inference APIs, or raw competition records are included in this repository.
- **Primary submission artifacts:** [Writeup (`writeup.md`)](submission/writeup.md) · [168s Narrated Browser Capture (`PawRelay.mp4`)](submission/PawRelay.mp4) · [Captions (`PawRelay.srt`)](submission/PawRelay.srt) · [Locally executed notebook (`pawrelay.ipynb`)](ml/pawrelay.ipynb) · [MIT License & Third-Party Asset Notice](LICENSE) *(Note: `submission/storyboard.mp4` is an earlier silent v0.2 storyboard preview retained for history; `submission/PawRelay.mp4` is the refreshed v0.4 dual-session recording).*
- **Run & verify locally (Node.js ≥ 24, built-in `node:sqlite`, zero API keys):**
  ```sh
  pnpm install --frozen-lockfile
  pnpm build && pnpm test
  node ops/judging/build.mjs  # checks the offline guide and writeup against source figures
  node ops/judging/fig-verify.mjs  # compares the embedded code with the app and Python reference
  # Regenerate after source changes with node ops/judging/build.mjs --write
  # From a Git checkout only, run pnpm check:release for the full preflight
  python3 ml/tests/verify_report.py
  pnpm start   # Opens http://127.0.0.1:4317/ (keep the same 127.0.0.1 origin)
  ```
- **Two-minute judge inspection path:**
  1. **Fresh input & ranking (`/demo`):** Click **New pet**, create `Fig` (`cat`, `1` month, `male`, `medium`, `golden`, net goal `RM70`), then **Edit pet** to `42` months. Local LightGBM (`pr-lightgbm-db08cdcae5`) updates the 100-day wait estimate from `7.66%` to `45.30%`, moving blended rank `#4 → #1` while views-only stays `#1`.
  2. **Two-session relay, replay & refund (`/p/milo`):** Simulate `RM10.00` (`RM1.30` fee, `RM8.70` net → `RM60.90`), verify **Test payment tools → Replay confirmation** is idempotent, click **Pass the relay**, open the `/r/…` link in a second browser or incognito profile to cover the remaining `RM9.10` (`RM10.41` gross → `Fully funded`), inspect filtered referral attribution on `/evidence`, and test **Refund** under **Test ledger & refunds**.

## Verify reproduction and operating limits

[Hosted Notebook checklist](ops/reproduce/README.md) · [Storage and recovery](submission/judge.html#capacity) · [Backup observations](ops/deploy/storage.json)

Run `python3 -B ops/reproduce/check.py` to test the offline download verifier and `node ops/deploy/snapshot-check.mjs` for a disposable pending-to-paid recovery. In the judge guide, compare one and seven retained copies. Follow a referral through a reversal under **Community**. The local photo card remains free. These tests do not establish adoption, conversion or willingness to pay.

## Does the relay add support?

Open [Added value](submission/judge.html#additional). With ten existing gifts split, four new gifts leave RM9.85 above the original channel after incremental costs. Try **One reversed** to see the difference drop to −RM10.15. Adjust staff time, hosting and new gifts. [Assumptions, price source and alternative channel](submission/economics.md). The exercise uses scenarios only.

For the video screen, [read the timestamped transcript](submission/judge.html#transcript). For the historical test, [compare five rankings](submission/judge.html#ranking) and check the interval around the cat–dog coverage difference.

## Shelter feasibility exercise

[One-page brief](submission/PawRelay-shelter-brief.pdf) · [Run the offline exercise](submission/partner.html)

Open the HTML file directly. Select pooled funding and check why a single-pet appeal must pause. Choose **Same total, wrong fees** to find two errors a total-only check misses. Select **Refund B** and adjust staff capacity. All choices are fictional. The exercise neither connects to a payment processor nor records an institution’s responses.

## Inspect the community replay

Open [Community](submission/judge.html#impact) after extracting the complete archive. Select **Reach goal**, **Return after 24h**, **Reverse last gift**, then **Give again**. Three distinct sessions still count as three. One returns under a simulated clock. After the reversal, the original contributor covers the gap. The final two retained gifts belong to one contributor. The replay uses a separate synthetic ledger from the video.

Under [Monthly costs](submission/judge.html#cost), change the number of refunds. Compare the minimum retained gifts at a fixed volume with the extra gifts needed if existing refunds stand. Open the data comparison for 20 browser runs. No live payments or measured human conversion are represented.

## Shelter planner

[Compare 20 traffic scenarios](submission/judge.html#stress). To reproduce the aggregate counts, use the pinned Python environment and authorized PAW_CSV from [ML setup](ml/README.md). Run `python -B ops/reproduce/reach.py --check`. This repeats grouped development folds only, changes no weights, and compares each of 20 fixed seeds (42–61) against [the aggregate file](ops/reproduce/reach.json). Seed 42 must also match the original development allocation. Logged exposures, donations and independent sites were unavailable. No new held-out evaluation is performed.

[Try the same spending limits](submission/judge.html#bounds). Open **Custom wins** for a case where the buttons cannot match a flexible checkout. In [the allocation test](submission/judge.html#yields), compare **Remove model** and **Risk alone** at 100% yield, then lower the slider to 80%. Check the total as well as support for long-wait pets. The controls change assumptions only. Run `node ops/judging/funding.mjs` and `node ops/judging/benefit.mjs` with Node 24 to verify the aggregates.

Select **Two budgets**. Friend B can give RM10 first so A can finish with RM10.41. Lower A’s limit to RM10 and the two-turn plan disappears. The link never contains either limit. [Mobile view](submission/screens/team.png) · [Comparison and pilot protocol](ops/planner/pilot.md)

From the extracted archive with Node.js 24, run `node ops/planner/host.mjs` and open [Plan a food relay](http://127.0.0.1:4322/planner/). No install, sign-in or network service is needed. [See the planner](submission/screens/planner-1180.png).

To try a relay, open Milo’s project in another tab of the same profile and simulate RM10. Refresh the planner balance. Prepare a link and choose **Copy link** or **Include a short invitation**. Use another browser profile on the same computer to simulate the remaining RM10.41. Refresh the organizer tab and scroll to [Follow the relay](submission/screens/follow-1040.png). Leave a single demo thank-you and reopen the original link. Refund the final gift from the organizer’s project page and refresh both views. The original link reopens for RM9.10 net. The note makes no claim of a transfer. The planner uses its own in-memory ledger and clears when stopped. Its features are separate from the frozen field app and VPS runtime.

1. Start with Milo. Compare the RM10 and RM10.41 limits. The latter removes one transaction and RM1.03 in assumed fees. A limit is a planning suggestion. Checkout always shows the live quote.
2. Select **Open project and checkout**. Simulate RM10. Return to the planner, refresh and prepare a link. Open it in a separate browser profile on the same computer to finish with RM10.41. Refresh again, then try a refund from the original project tab.
3. Open **Demo studio** from the planner to add another fictional pet. The list follows the default Discover ranking. The model never sets an amount. Pending funds are excluded. Stop the server with Control+C to clear this separate in-memory ledger.

The planner supports a net gap through RM10,000 and limits of RM5–200. It minimizes the number of gifts, then fees, then favors the larger minimum gift. The available choices are RM5, RM10 and an exact final quote. It suggests a higher limit only if a rise of at most 25% could reduce the count. Run `node ops/planner/verify.mjs` to check the arithmetic and ledger. With development dependencies and Chromium and WebKit installed, run `node ops/planner/check.mjs` for browser tests.

---

打开[离线评审指南](submission/judge.html)，点击 **Try the model**。修改年龄、物种、性别、体型、毛色和浏览次数，查看展示位次及历史误差。评审页使用原模型、固定的虚构队列和历史汇总，不读写试用记录。离线版用于评审预览，线上系统仍待单独部署。

双击 **启动接力规划.command** 打开独立的[组织者规划器](http://127.0.0.1:4322/planner/)。选 Milo，点 **Compare at RM10.41** 比较三笔与两笔。只在这个窗口打开项目和演示工作台，使用独立内存账本。按 Control+C 清空，不计入现场试用。

在这台 Mac 上从 Finder 双击 **启动PawRelay.command**。服务就绪后会打开 [首页](http://127.0.0.1:4317/)。保留首次启动的终端窗口。重复双击会打开已有实例。双击 **停止PawRelay.command** 或在该窗口按 Control+C 可停止。停止服务会保留进度。

- 目录里已带构建产物。运行时只用 Node.js 24 自带的 HTTP、TypeScript 和 SQLite 功能。已在此 Mac 找到并验证 Node.js 24.24.0。启动脚本会先查找 ChatGPT 和 Codex 附带的运行环境，再查找本机安装。无需安装数据库，无需 API 密钥。
- 只监听 127.0.0.1。请使用同一个主机名，避免切换 localhost 导致浏览器使用另一份会话。没有外网访问地址。全部金额、订单、机构、故事和活动数据仅供模拟。不要输入个人信息。
- [评委工作台](http://127.0.0.1:4317/demo) 中点击 **New pet**。在全新的八宠空间里创建 Fig，选择 cat、1 月龄、male、medium、golden，保持净目标 RM70，点 **Create project**。展开 **Inspect model output** 和 **Why this position?** 查看原始估计、三种排序与理由。用 **Edit pet** 只把月龄改为 42。实测原始估计从 7.66% 变成 45.30%，模型排名从第 4 升为第 1，纯曝光保持第一。若其他档案或曝光已变，名次也可能变化。用新浏览器配置可保留自己的旧空间。
- 推荐从 [Milo](http://127.0.0.1:4317/p/milo) 开始。页面使用比赛要求的英文，下面的按钮名与界面一致。

## 用两分钟验收一次完整接力

| 操作 | 应看到的结果 |
| --- | --- |
| 首页点 **Find a pet like yours**，选 **Milo** | 一周猫粮，虚构受益方 Harbor Paws (Demo)。六笔底账已净筹 RM52.20，目标 RM70.00，还差 RM17.80 |
| 选 RM10，点 **Continue with RM10.00** | 预留净额 RM8.70，显示预计手续费 RM1.30。还可以点 **Cancel & simulate failure** 检查释放 |
| 点 **Simulate payment · RM10.00** | 收据保留单号，累计净额 RM60.90。刷新同一标签页再点 **Test payment tools → Replay confirmation**，金额不变 |
| 点 **Pass the relay → Try as a friend** | 新标签页使用独立预览会话。也可以复制普通链接，在同一台 Mac 的另一个浏览器或无痕窗口打开。普通同浏览器标签会复用本人身份 |
| 好友核对 **Cover the rest**，继续并确认模拟付款 | 支付 RM10.41，手续费 RM1.31，正好补净额 RM9.10。状态变为 Fully funded |
| 回原标签页点余额旁刷新图标，在 **Project activity → Test ledger & refunds** 找到 RM10.41 的 Relay 订单，点 **Refund → Confirm test refund** | 仅冲销这一笔，累计退回 RM60.90。好友页面刷新可看到已退款，点 **Try again** 后能再次接力 |
| 在 [Demo studio](http://127.0.0.1:4317/demo) 选 Milo，写一条虚构近况并点 **Post update** | 好友用原链接可看到新动态。详情页在重新聚焦或前台每 12 秒刷新，也可手动刷新 |

如需从头开始，进入 **Demo studio → Reset demo → Reset my demo**。此操作会删除当前演示空间的自建项目、订单和旧分享码，并恢复最初八个示例，不影响其他空间。重置前先留存要用的演示记录。

## 其他功能与限制

- **Discover** 可选猫、狗和毛色。匹配同色后保留该物种其他毛色，点爱心可收藏。新档案在 **Demo studio → New pet** 创建，用 **Edit pet** 改五项宠物属性，用 **Open project** 进入详情。无需上传照片。
- 目前使用本机训练并冻结的 LightGBM。预测值代表同类历史单宠档案刊登 100 天仍未获领养的估计，不能解读为个体命运、医疗紧迫程度或捐款几率。打开 **Why this position?** 可比较保底、无保底和低曝光三种排名。**Fixture only** 是独立的合成算例。
- 免费双宠卡在 **Pass the relay** 中，可加一张本地 JPG、PNG 或 WebP 照片（上限 8 MB），生成 800×800 PNG。无照片也能分享。图片没有实时金额，另传链接可以查账。普通链接在当前本机版仅能在本机访问，分享前注意地址和照片隐私。
- [Evidence & costs](http://127.0.0.1:4317/evidence) 显示当前空间模拟归因和成本情景。预览好友、自点、重复访问不增加有效到访数。要看非预览归因，请在另一浏览器使用普通链接。模拟统计不能证明真实增收。
- 本地 Chromium 和 WebKit 已通过自动化测试，物理手机、真人试用、连续 14 天部署用量、公开上线和正式提交尚未完成。没有真实捐助或公益成效记录，所有金额都是演示或假设。
- 状态保存在 `.data/pawrelay.sqlite`，匿名身份依赖该浏览器的 HttpOnly Cookie。收藏使用 localStorage，当前标签页最近一笔收据的 ID 存在 sessionStorage。清除浏览器数据会失去原空间入口。旧链接在创建者重置后失效。不要分发 `.data/`、Cookie、日志或有效分享码。

## 开发与复现

项目根目录带预构建的 `dist/`。如果终端找不到 node，直接用 `./启动PawRelay.command`，或先执行以下命令使用本机已验证的环境。

```zsh
export PATH="/Applications/ChatGPT.app/Contents/Resources:$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH"
node --version
node --test tests/*.test.ts
node ops/cost.ts 1000 5 4.5
node api/server.ts
```

最后一条命令占用当前终端，按 Control+C 停止。若双击脚本已启动服务，无需重复执行。4317 已被其他应用占用时，可用 `PORT=4321 node api/server.ts`，再访问 http://127.0.0.1:4321/ 。服务启动时自动应用 `api/schema.sql`。要单独进行实验可另设 `PAW_DATA` 指向新的测试目录。

修改源码后，在项目根目录使用 Node 24 和 pnpm 11 运行。开发依赖在本机已安装。从压缩包重新打开时才需安装依赖。

```zsh
pnpm install --frozen-lockfile
pnpm build
pnpm test
pnpm check:ui
pnpm cost
pnpm trace
python3 ml/tests/verify_report.py
```

构建执行 TypeScript 严格检查和 Vite 打包。Rollup 采用 WASM 版本以兼容这台 Mac 的签名限制。前端更改构建后刷新页面即可，服务端更改需要重启。开发时可先启动 4317，再在另一终端运行 `pnpm dev`。测试始终使用独立临时数据库和端口。

## 浏览器回归

详见 [第二阶段报告](review/phase2.md)。用 pnpm exec playwright install --only-shell chromium webkit 安装隔离测试引擎，再运行 pnpm test:browser。测试用内存库和系统分配的本地端口，正常演示不需这些依赖。输出保存在 local-run/e2e，含中间画面，不要公开。

## 文件导航

- [本轮验收记录](ops/验收记录.md) · [测试原始输出](ops/test-results.txt) · [素材来源](ops/素材来源.md)
- [项目需求](requirements.md) · [部署及容器验收](ops/deploy/README.md) · [共用类型](contracts/v1.ts) · [本机升级与独立试用](ops/部署说明.md)
- [实验记录](EXPERIMENTS.md) · [复现说明](ml/README.md) · [已执行 Notebook](ml/pawrelay.ipynb) · [模型审查](review/ml-audit.md)
- [比赛规则](https://www.kaggle.com/competitions/petfinder-ai-fur-good/rules) · [评审和改进](review/antigravity.md) · [Docker 模拟实测](ops/deploy/docker-benchmark.json)
- [英文稿](submission/writeup.md) · [封面](submission/cover.png) · [录制脚本](submission/storyboard.md) · [168 秒英文实录](submission/PawRelay.mp4) · [分享卡样张](submission/relay-card.png)
- 用 pnpm boards 重建插图分镜至 local-run/frames，需先有模型报告、demo-trace.json、relay-card.png 和 narration.json。可用 PAW_CARD_OUT=local-run/test.png pnpm check:ui 将测试卡保存到现有目录。用 FFmpeg 将每帧图板展示 11 秒即可重制预演。正式候选片使用双会话网页录屏。
- `web/src/` 包含页面、组件、模型适配和推荐逻辑。`api/` 包含本地 HTTP 服务、建表、种子和事务账本。`tests/` 使用 node:test。`ops/cost.ts` 的可选参数依次为月活、每月托管美元数和假设汇率。

## Reproducibility and deployment rehearsal

The film opens with two simulated gifts and compares Fig’s positions side by side. Both views come from the recorded browser sessions. [Chapter list](submission/gallery.md)

- [Notebook checks](ml/README.md#clean-development-rehearsal) include a separate development-only copy and fresh-kernel comparison of four frozen artifacts. Hosted Kaggle execution remains unverified.
- [Local HTTPS rehearsal](ops/deploy/README.md) uses Node.js 24 and OpenSSL. Run `node ops/deploy/rehearse.mjs` to exercise the runtime through an isolated TLS proxy and restore a temporary SQLite backup. The clean archive self-test now needs Python 3 and OpenSSL as well as Node. Opening the prebuilt demo only needs Node.

## Local checks for the shelter exercise and competition materials

From a Git checkout, run `node ops/judging/partner/build.mjs` and `node ops/judging/entry/check.mjs` for the offline checks. With the project browser dependencies installed, run `node ops/judging/partner/check.mjs` to exercise the worksheet. After editing it, regenerate the embedded inputs with `node ops/judging/partner/build.mjs --write`, then print the one-page PDF with `node ops/judging/partner/check.mjs --print`. Inspect the entire PDF and both browser layouts before recording the reviewed pair with `node ops/judging/partner/build.mjs --record-reviewed`.

Use `node ops/judging/entry/prepare.mjs` for a local review folder under local-run. It runs the archive checks, separates the public Notebook candidate from the gallery and YouTube material, and generates checksums. It never publishes or submits anything. Public URLs are optional for draft preparation. To exercise the stricter mode, put only the four canonical public page URLs in local-run/entry-links.json using the generated template and run `node ops/judging/entry/prepare.mjs --require-links`. It checks format and length locally. Always verify actual access separately. Never include secrets, relay codes or private datasets.
