# 第四阶段 · 实体设备边界与双会话试用准备（v0.4.0）

2026-12-17 · macOS arm64 · 基线 `a640f38`。本阶段在不改动业务代码与冻结模型的前提下，落盘可执行的两会话无提示试用脚本、零个人身份信息（Zero-PII）完成率与失败点编码表，补齐试用高风险路径的双引擎回归测试，并将本机自动化模拟与实体设备/真人实测严格分列。

[双会话试用脚本与空记录表](../design/usability.md) · [浏览器回归用例](../ops/ui/browser.spec.mjs) · [第三阶段验收](phase3.md) · [规则核对](rules.md)

---

## 1. 实测与模拟分列总表

| 验收维度 | 本机自动化与隔离引擎模拟（模拟列 · 已实跑） | 实体设备与真人独立试用（实测列 · 待验 / 未开展） |
|---|---|---|
| **浏览器回归（A06 / A07）** | **22 / 22 通过** · Playwright 1.62.1 驱动隔离无头 Chromium `151.0.7922.34`（11/11）与 WebKit `26.5`（11/11），覆盖 360/390/768/1440 px 四档视口 | **待验** · 实体 iPhone Safari 与 Android Chrome 真机 `0` 台（未接入物理手机） |
| **双会话试用协议（A09）** | **已验证状态机** · 脚本模拟覆盖取消释放、RM5 首捐非预选补齐、`?preview=friend` 与自开过滤、并发旧报价刷新、`/evidence` 漏斗对账与重置失效 | **待执行（`0 / 5`）** · 尚无真人受试者，无实测无提示完成率与真人失败点分布 |
| **系统分享与本地照片（A06 / A07）** | **已验证本地画布** · 800×800 PNG 导出、客图区像素比对、照片增删期间非 GET 请求数为 `0` | **待验** · 移动系统原生分享面板（`navigator.share` 传图+链）、相册/相机权限拒绝与剪贴板授权弹窗 |
| **键盘与无障碍（A07）** | **已验证桌面键盘** · Chromium（`Tab`）与 WebKit（macOS `Option+Tab`）均可纯键盘结账、聚焦 `.file-picker` 文件输入并显示焦点环、`Esc` 归还触发按钮焦点 | **待验** · 手机软键盘弹起对 `dialog`（`90dvh`）遮挡情况、iOS VoiceOver 与 Android TalkBack 读屏实测 |
| **账本、构建与冻结模型（A01–A05）** | **已验证无回归** · TypeScript + Vite 构建通过，Node 单测 **37 / 37**，SSR + JSDOM/Canvas **5 / 5**，`verify_report.py` **0 失败 / 3 既有警告** | **待验** · Kaggle 干净公开 Notebook 环境端到端复跑 |
| **试用隔离用量（A08）** | **已做本机烟雾验证** · 独立目录 + `PAW_USAGE=trial` 写入 `daily_usage`（`mode="trial"`），缺失日期标 `missing`，不含访客 ID 或短码 | **未开展（`0 / 14` 天）** · 未获授权上线公网测试实例，无真实部署账单与真人流量曲线 |

> **口径红线：** 表左“模拟列”仅证明代码路径与账本约束在本机引擎下成立，**严禁折算或填入表右真人受试人数与真机完成率**；全部机构与 RM 金额均为模拟（`Demo only — no real money moves.`）。

---

## 2. 本段新增浏览器回归与问题消解

在不修改 `web/` 与 `api/` 源码的约束下，`ops/ui/browser.spec.mjs` 由 20 项扩展至 **22 项**（Chromium 与 WebKit 各 11 项，原有 20 项零改动失败，新增检查全部一次对齐真实 DOM）：

1. **消解 AG4 遗留的文件选择框键盘可达性待查项：**
   在 `keyboard only checkout, share link and return focus` 中补充弹窗内键盘巡检。实测 Chromium（`Tab`）与 macOS WebKit（`Alt+Tab`）焦点均可到达 `Add pet photo`（`<input type="file">`），父级 `.file-picker:focus-within` 渲染非 `none` 焦点轮廓，按 `Escape` 后焦点准确退回 `Pass the relay` 按钮。
2. **新增 `trial protocol: decline release, preview filter, stale quote and reset link` 双引擎回归：**
   直接对应 `design/usability.md` 中主持人最易遇到的五类试用分支与异常：
   - **S1 放弃支付释放预留：** 预留 `RM10.00`（锁住净额 `RM8.70`）后点 `Cancel & simulate failure`，验证余额保持 `RM17.80 still needed` 且预留立即释放。
   - **T2 小额 `RM5.00` 分支与 `RM11.00` 预选阈值（决策 #6）：** 发起方选 `RM5.00`（模拟手续费 `RM1.15`，净入账 `RM3.85`，Milo 余 `RM13.95`，补齐报价 `RM15.41 > RM11.00`）。独立 `360×800` 触控会话 B 打开 `/r/` 链接时，默认选中项为 `RM10`（`aria-pressed="true"`），须手动点选 `Cover the rest` 才会切换为 `RM15.41`——该分支已同步写入主持人核对表，防止漏判 `F-T4-AMOUNT`。
   - **T3 预览与自开防污染：** 同浏览器打开 `?preview=friend`（显示 `Friend preview · Separate session`）以及创建者同会话自开 `/r/` 链接（顶部仅显示 `Shared food budget`，无 `All pets` 串空间导航），两者均只记入 `/evidence` 的 `Filtered link opens`（计 `2`），不混入有效到访。
   - **T4 并发变价保护：** 会话 B 停在旧报价 `RM15.41` 期间，会话 A 再捐 `RM5.00`（余款降至 `RM10.10`，新补齐总额 `RM11.44`）。会话 B 提交旧报价时不会静默改价或超募，而是提示 `The remaining amount changed. Review the new total before continuing.`，经用户明示点击 `Use updated quote · RM11.44` 后完成补齐并达 `Fully funded`。
   - **T5 匿名漏斗对账与重置失效：** 会话 A `/evidence` 的 `Relay activity` 精确核对为 `Unique visits = 1`、`Started checkout = 1`、`Active donors = 1`、`Visitor conversion = 100.0%`、`Active relay orders = 1`、`Simulated relay net = RM10.10`、`Filtered link opens = 2`；随后重置演示空间，会话 B 刷新原接力链接即显示 `Unable to open this project` 与 `Ask the sender for a new link`。

---

## 3. 实体设备接入边界与待验项（范围外不越界修改）

核查 `api/server.ts` 确认：本地服务固定 `server.listen(port, '127.0.0.1')`，且当未配置 `https://` 开头的 `PAW_PUBLIC_ORIGIN` 时，服务端对非 `127.0.0.1` / `localhost` 的 `Host` 请求头一律返回 `403 HOST: Local access only.`。据此明确真机接入边界：

- **同一 Wi-Fi 局域网 IP 直连（如 `http://192.168.x.x:4321`）在现行安全策略下不可用**，属于有意设计的本机边界，本阶段不越范围改动 `api/server.ts`。
- **当前合规可执行路径：**
  1. **同机双浏览器全新无痕窗口（方式 L）：** 立即可用于组织桌面端及桌面模拟窄屏试用（记录表须标明 `桌面模拟窄屏`）。换人时须彻底关闭两侧无痕窗口，避免在共用 `trial` 库内点 `Reset demo` 级联删除上一位受试者的空间账本。
  2. **Android 实体机 USB 回环（方式 U，`待验`）：** 连接 Android 真机执行 `adb reverse tcp:4321 tcp:4321`，手机 Chrome 访问 `http://127.0.0.1:4321` 即可在不暴露网络的前提下完成真机触控与系统分享验收。
  3. **iPhone / 双移动真机跨网验收（方式 P，`未授权 · 待验`）：** 须待参赛者核清赛事合规边界并明确授权后，通过受控 HTTPS 反向代理设置 `PAW_PUBLIC_ORIGIN` 方可执行。

### 实体设备待验清单（接入真机后逐项消去）

1. **待验 · 移动端动态视口与软键盘：** iOS Safari 与 Android Chrome 地址栏折叠、软键盘弹起填写 `Demo studio` 表单或近况时，`dialog`（`max-height: 90dvh`）内部滚动与底部提交按钮是否无遮挡。
2. **待验 · 系统级 Web Share API：** 移动浏览器点击 `Card.tsx` 的 `Share` 按钮时，`navigator.canShare({ files })` 调起系统分享面板发送 `pawrelay.png` + 接力 URL 的兼容性，以及用户取消分享（`AbortError`）时的静默恢复。
3. **待验 · 相册权限与剪贴板交互：** 真机拒绝照片访问权限后退回默认爪印卡、`Copy link` 在非 HTTPS `127.0.0.1` 与 HTTPS 下的系统剪贴板行为及手动复制兜底提示。
4. **待验 · 移动端辅助功能：** VoiceOver / TalkBack 对进度条（`role="progressbar"`）、收据焦点跳转（`paybox`）和原生 `<dialog>` 模态隔离的播报顺序。

---

## 4. 本机离线复现命令

```zsh
export PATH="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:/Applications/ChatGPT.app/Contents/Resources:$PWD/node_modules/.bin:$PATH"
tsc -p tsconfig.json && vite build
node --test tests/*.test.ts
node ops/render-check.mjs && node ops/ui/run.mjs
PLAYWRIGHT_BROWSERS_PATH="$(cd ../../work/v3/browsers && pwd)" playwright test -c ops/ui/browser.config.mjs --output=local-run/phase4-e2e
python3 ml/tests/verify_report.py
```

独立真人试用服务启动与 `trial` 模式 14 日用量导出命令见 [design/usability.md 第 3.1 与第 8 节](../design/usability.md)。

## 第十阶段补测 · 弱网与移动分享

基线 f032b2e。以下均为本机自动化。主流程使用测试服务和隔离浏览器，网络故障由 Playwright 在服务器实际完成模拟记账后丢弃响应，原生分享接口由页内替身接管。没有对外发送内容。

| 场景 | 复现与验收 |
|---|---|
| 同一次预留两次无响应 | 旧版无法恢复确认页。新版按会话、空间、项目和原链接返回未过期订单，第二标签可恢复。无二次预留，需明确点击才确认。Milo 余额 RM52.20 → RM60.90，含初始记录共七单。 |
| 好友支付两次响应均丢失 | 旧版显示成功收据同时提示连接失败。新版核对同一订单，显示已恢复的当前收据。原发起人只看到一笔 RM9.10 净额。 |
| 同一请求在过期、退款后再次到达 | 不再回放旧的 pending 或 paid。读取当前状态，不续期、不重记。独立访客和其他接力链接拿不到这笔待确认订单。 |
| 分享卡取消或被拒 | 预先准备 PNG。取消后不自动重试或复制。拒绝附件后可主动选择只发链接，不附带照片。剪贴板拒绝后选中 URL，供手动复制。 |

本机最终回归 Chromium 15/15、WebKit 15/15，Node 42/42，DOM 5/5。没有使用实体设备或真人受试者。手机现场仍需验证系统渠道是否同时接收图片和链接、取消后焦点、剪贴板与相册权限、动态视口和读屏。测试用内置样例照片。切勿把实测链接、订单或用户标识放进截图或仓库。

## 第十一阶段 · 现场准备和本机成本证据

基线 b96916b。实体设备 0 台，独立受试者 0/5，未计算完成率。未开放 Wi-Fi、未发送消息。入口与实测口径见 design/usability.md 开头。

| 检查 | 实际结果 |
|---|---|
| Mac 启动和退出 | 不自动打开网页的启动器模式仅监听 127.0.0.1:4320，未携带控制凭据返回 403。已安装的 Google Chrome 在临时目录启动两扇隔离演练窗口，任务卡含 3 条告知和 5 个任务，结束后目录为空。 |
| 手机准备 | 以虚构私网地址生成二维码，Core Image 解码得到原地址。未扫码、未测系统权限。真机仍需检查键盘、原生分享、相册授权与移动读屏。 |
| 计分验证 | Chromium、WebKit 主持页配合隔离的 Chromium 模拟窗口。好友补齐净额 RM9.10 后账本匹配。人工勾选全通过但无交易时进入复核。退款后失去有效归因。演练、合成批次和现场批次隔离，撤回或中断仅留类别。 |
| 本机负载 | Node 24，4 个并行会话，1,000 个模拟空间，指定 30 笔 RM10 模拟交易。2,060 个请求无错误，中位 10.10 ms，p95 为 48.60 ms。检查点后含演示种子的 SQLite 占 47.45 MiB。模型紧凑 JSON 32,430 字节，预热后 1,000 批、每批 8 个输入，推理批耗时 p95 为 0.0452 ms。 |
| 发布预检 | 1,230 词英文稿，168 秒视频，冻结模型哈希与基准一致。独立包无测试台、试用记录及私有交接。 |

本地数据仅用于估算原型资源规模，未涵盖真实网络、浏览器渲染、云账单及持续运营。按预定脚本触发的交易比例不代表转化率。复现时构建后运行 `node ops/bench.mjs`，每次耗时会变化。原始观测留在 ops/benchmark.json。

## 第十二阶段 · 预留、筹满及现场记录恢复

主控已收到参赛者安排真人试用的反馈。核对时 local-run/field 为空，无法从安排推断实际人数或独立完成率。以下为自动化验证，全部交易均为合成，未调用系统分享渠道。

| 场景 | 原构建 0a40257 | 修复后 |
|---|---|---|
| Milo 已筹满 | 仍提示朋友补齐 | 弹窗、卡片、模拟原生消息与好友页只展示更新，不再邀请出资 |
| 尾款并发 | 另一笔 RM8.70 净额尚在预留时仍称补齐全部 | 好友模拟支付 RM10.41 后净入 RM9.10，明确显示 RM8.70 待确认。原单取消后重新开放，RM10 含费报价可补齐 RM8.70 净额 |
| 手机选项 | 选 iOS 与键盘通过，刷新后回到空白和未测 | 暂存固定选项。模拟到期后原地址不可用，重启只恢复本机核对页。验证拒绝旧窗口、错平台、重复请求及缺少人工确认 |
| 主持人评分 | 刷新需要重填 | 本标签页按场次恢复步骤、原因和 T5，人工确认始终重新勾选。保存回执可见，摘要分开显示观察和账本核实结果 |

浏览器定向新增 4 项先失败后通过。Chromium、WebKit 各 17/17，单元测试 42/42，DOM 5 组。已检查 360 px 报价页和主持人匿名汇总截图。测试台使用临时目录、回环随机端口，未占用真人入口。动态内容和分享文本依据最近同步的账本，接收端仍须打开链接核对新余额。
