# 第五阶段 · 离线提交预检与公开包合规审计（v0.4.0）

2026-12-17 · macOS arm64 · 基线 `c7fd1e0`。本阶段在不联网、不改动业务代码与提交原件的前提下，对英文 Writeup、已执行 Kaggle Notebook、168 秒演示视频及截图、全仓 137 个 Git 跟踪文件、第三方素材与开源许可证进行离线逐项核验，明确公开上线与正式提交前的最后闭环清单。

[英文初稿](../submission/writeup.md) · [已执行 Notebook](../ml/pawrelay.ipynb) · [素材登记](../ops/素材来源.md) · [规则核对](rules.md) · [第四阶段报告](phase4.md)

---

## 1. 提交要件离线预检总表

| 提交要件（对照 Kaggle 要求） | 离线核验结果 | 实测指标与证据 | 公开/提交前状态 |
|---|---|---|---|
| **英文 Writeup（≤ 1,500 词）** | **通过（初稿就绪）** | `submission/writeup.md` 共 **1,104 词**（去标题正文 1,057 词，7,016 字节），预留约 **396 词**余量补公开链接与试用摘要；文中 **18 项实验/账本/情景数字 100% 匹配**真源 | **待补公开链接**（在线演示 URL、GitHub URL、YouTube URL）及真人试用实测结论 |
| **端到端公开 Notebook** | **本地执行通过 · 含 1 项路径建议** | `ml/pawrelay.ipynb` 共 16 格（9 Markdown + 7 Code），执行序号 `1..7` 完整、`0` 报错输出、`0` 原始记录或 32 位 `RescuerID` 泄露 | **待 Kaggle 环境实跑**；建议放宽 `discover()` 对路径名含 `'adoption'` 的过滤（见第 3 节 P1-1） |
| **≤ 3 分钟实操视频与字幕** | **通过（本地母片就绪）** | `submission/PawRelay.mp4` 时长 **168.0 秒**（距 180 秒上限留 12 秒余量），`1280×920` H.264 (`avc1`) + AAC (`mp4a`)，11.50 MiB，`faststart=True`；`PawRelay.srt` 15 段轴连续（`00:00`–`02:48`） | **待获授权上传 YouTube**；公开前清理或区分旧静音预演 `storyboard.mp4`（见 P2-1） |
| **封面与四档视口截图** | **通过** | `cover.png`（`1600×900`）、`relay-card.png`（`800×800`）、`screens/` 四档截图（360/390/768/1440 px）尺寸合规，临时短码与单号已遮罩 | **就绪**（若上线后界面文案有改动再同步重截） |
| **隐私、密钥与受限数据零泄露** | **通过** | 扫描全部 **137** 个 Git 跟踪文件及 **3** 个历史提交：`0` 处本地用户路径（`/Users/...`）、`0` 处个人邮箱/密钥、`0` 个 `.csv`/`.sqlite`/`.data` 受限文件 | **通过**（后续提交须继续使用匿名 `@pawrelay.invalid` 作者配置或参赛者本人公开身份） |
| **代码与第三方资产许可** | **发现 1 项公开前必补项** | 运行与开发共 13 个直接依赖均为宽松许可（MIT / ISC / Apache-2.0 / OFL-1.1），前端 6 份许可证已存 `ops/licenses/`；但**仓库根目录尚缺 `LICENSE` 文件**且 `package.json` 仍标 `"private": true` | **公开前必补**（见第 3 节 P0-1，须明确区分原创代码开源许可与 Pexels/OFL 第三方资产边界） |
| **可测新输入的在线站点** | **未执行（未授权）** | 本机离线回归全过（Node `37/37`、Playwright `22/22`、DOM/SSR `5/5`、模型复核 `0` 失败 `3` 警告） | **待参赛者确认合规并授权后部署**，并在评审期保持在线 |

---

## 2. Writeup 与字幕逐项数据对账（18 / 18 一致）

将 `submission/writeup.md` 与 `submission/PawRelay.srt` 中的全部定量表述，同冻结报告 `ml/report/final.json`（模型版本 `pr-lightgbm-db08cdcae5`）、`contracts/money.ts`、`contracts/scenarios.ts` 及 `submission/demo-trace.json` 逐核：

1. **样本与分组隔离：** 原始有标签记录 `14,993` 条 → 合规单宠猫狗 `11,565` 条、`4,305` 位救助者；冻结独立留出 `646` 位救助者 / `1,734` 条；开发集 `3,659` 位救助者 / `9,831` 条；救助者组间交集 `overlap = 0`。
2. **开发集五折分组选模：** LightGBM 在 `4/5` 个外层分组折 AP 占优（折 2 与折 5 差距 `< 0.001`，分别为 `-0.00008` 与 `+0.00038`）；合并 OOF AP 由逻辑回归 `0.407`（`0.40669`）升至 `0.419`（`0.41931`），Brier 由 `0.183`（`0.18261`）降至 `0.181`（`0.18080`）。
3. **独立留出表现与误差披露：** 留出集 ROC-AUC `0.688`（`0.68824`），AP `0.372` 对比常数基线 `0.242`（`0.37176` vs `0.24164`），Brier `0.170` 对比 `0.184`（`0.17027` vs `0.18409`）。分物种猫 AUC `0.729`（`0.72856`）、狗 AUC `0.660`（`0.66032`）；狗平均预测率高于观测率 `3.8` 个百分点（`27.86% - 24.10% = 3.76 pp`）。最高校准分箱 `n = 66`，均值预测 `51.9%` vs 实测 `37.9%`；最高十分位 `183` 条中有 `106` 条未满 100 天已被领养。
4. **留出与开发排序回放：** `1,734` 条留出池分配 `346` 个展示位，`1,000` 次按救助者配对重采样：PawRelay 联合策略慢档占位 `35.8%`（`35.84%`）对比低曝光策略 `24.9%`（`24.86%`），配对增量 `+11.0` 个百分点（`+10.98 pp`，95% 区间 `5.9` 至 `15.3`）。仅按风险为 `41.6%`（猫覆盖 `28.3%`、狗覆盖 `39.5%`）；联合策略猫覆盖 `28.8%`、狗覆盖 `30.3%`；去掉第五位保底为 `38.7%`。开发集回放中联合策略猫比狗覆盖低 `6.2` 个百分点（`-6.18 pp`）。
5. **账本样例与千人月活成本情景：** Milo 净目标 `RM70.00`、6 笔底账净额 `RM52.20`；首笔 `RM10.00`（扣 `RM1.30` 费，净增 `RM8.70` 至 `RM60.90`）；好友补齐 `RM10.41`（扣 `RM1.31` 费，净增 `RM9.10` 至 `RM70.00`）。每 1,000 月活三档假设净额分别为 `1% × RM15 → RM135.50`、`3% × RM20 → RM552.00`（扣除 `US$5 × 4.50 = RM22.50` 托管假设后为 `RM529.50`）、`5% × RM25 → RM1,162.50`。文中已如实声明无真实转化率、无实测云账单、无真实资金转移。

---

## 3. 审计发现的公开前待办项（按优先级分级，未越界顺手改）

以下事项在只读审计中定位，涉及范围外文件或参赛者授权决策，已同步记入 `ISSUES.md` 与 `HANDOFF.md` 待做：

### P0 · 公开 GitHub 仓库前必补

- **`P0-1` 补充根目录开源 `LICENSE` 与第三方素材不重授权声明（涉及新增 `LICENSE`、`package.json`）：**
  当前仓库无根级 `LICENSE` 文件，且 `package.json` 含 `"private": true`、无 `"license"` 字段。按赛事规则（获奖与公开代码须具备合规开源许可，且不得擅自对第三方资产再许可），公开仓库前须由参赛者选定 OSI 开源许可证（如 MIT 或 Apache-2.0），在根 `LICENSE`（或附 `NOTICE`）中写明：**开源代码许可仅适用于项目原创源码**，`web/public/pets/*.jpg` 适用 [Pexels License](https://www.pexels.com/license/)，内置字体适用 `OFL-1.1`（见 `ops/licenses/`），Kokoro 语音合成权重未随库分发。

### P1 · Kaggle Notebook 复跑与公开链接回填前建议处理

- **`P1-1` `ml/train.py` 与 `ml/pawrelay.ipynb` 的 Kaggle 输入路径自动发现兜底（涉及 `ml/train.py`、`ml/pawrelay.ipynb`，不动冻结模型参数）：**
  `discover()` 第 33 行当前仅收集路径含 `'adoption'` 子串的 `/kaggle/input/**/train.csv`。若 Kaggle 挂载本届赛事数据集的路径为 `/kaggle/input/petfinder-ai-fur-good/train.csv`（不含 `'adoption'` 字样），未显式设 `PAW_CSV` 时会抛 `FileNotFoundError`。因第 36 行已校验 `COLUMNS` 表头包含关系，建议在 `'adoption'` 优先匹配之后，将其余 `/kaggle/input/**/train.csv` 追加为候选兜底（不改变任何数据筛选、随机种子或冻结模型输出），并在 Kaggle 干净内核实跑确认。
- **`P1-2` `submission/writeup.md` 最终链接与实测状态回填（涉及 `submission/writeup.md`）：**
  待在线系统、公开 GitHub 仓库、公开 Kaggle Notebook 与 YouTube 视频获授权上线后，利用剩余约 396 词空间在文首或文末补齐可点击访问地址；若届时已完成首批真人试用（A09）或 14 天 `trial` 观测（A08），按“实测 vs 模拟分列”原则据实补入，未测项继续明示未测。

### P2 · 公开仓库目录整洁度建议

- **`P2-1` 区分正式实录视频与早期静音预演及内部交接文档：**
  `submission/` 下同时跟踪了第三阶段正式配音实录 `PawRelay.mp4`（168s，含音轨）与早期静音图板预演 `storyboard.mp4`（165s，无音轨），且仓库含 26 份中文内部接力/调度记录（如 `HANDOFF.md`、`review/dispatch.md`）。建立面向评委的公开 GitHub 仓库前，建议由主控与参赛者确认：公开分支是否移除或归档 `storyboard.mp4` 以免评委误点，以及根 `README.md` 是否提供英文评委快速入口（保留本地复现命令与模拟免责声明）。

---

## 4. 本阶段离线核验命令记录

```zsh
export PATH="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:/Applications/ChatGPT.app/Contents/Resources:$PWD/node_modules/.bin:$PATH"
node --test tests/*.test.ts                  # 37/37 passed
node ops/render-check.mjs && node ops/ui/run.mjs  # SSR + 5/5 JSDOM/Canvas checks passed
python3 ml/tests/verify_report.py            # PASSED: 0 failure(s), 3 warning(s)
```

连同第四阶段已验通过的 `22 / 22` 双引擎浏览器回归（见 [phase4.md](phase4.md)），当前代码与离线提交材料无任何新增失败。下一步按参赛者决定推进：（1）连接真机或授权开启局域网调试完成真机/真人试用；（2）确认开源许可证并由主控划定范围补齐 `P0-1`、`P1-1`；（3）确认赛事合规边界后授权在线部署与正式提交。
