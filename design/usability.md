# PawRelay 双会话无提示试用脚本与匿名记录规范（A09）

**当前状态（2026-12-17 · v0.4.0）：本人已安排真人试用，测试台已保存 `0 / 5` 场，实体移动设备 `待验`。**

| 证据类别 | 当前状态 | 样本与结果 | 边界与禁令 |
|---|---|---|---|
| **真人无提示试用（实测列）** | **已安排，等待记录** | `0 / 5`（已保存场次，不能推算完成率） | 由参赛者组织独立成年人执行；**严禁以自动化脚本、录屏轨迹或自测冒充真人** |
| **实体手机与系统能力（真机列）** | **待验** | 尚未读到设备实测记录 | 原生系统分享面板（`navigator.share`）、相册/相机权限、软键盘遮挡与移动读屏均标 **待验** |
| **桌面双引擎隔离回归（模拟列）** | **已验证** | Chromium + WebKit 四档视口自动化通过 | 仅证明本机代码与账本状态机无回归，**模拟视口 ≠ 实体手机，自动化通过 ≠ 真人可用性** |

---

## 第十二阶段 · 在这台 Mac 上直接开始

在 Finder 双击 [开始现场测试.command](../开始现场测试.command)。保留终端，测试台会自动打开。所有金额均为模拟。主持人只给受试者看两扇新开的 Chrome 窗口。

1. **手机自测，约 5 分钟。** 手机和 Mac 连同一个可信私人 Wi-Fi。点「准备手机测试」，确认后点「开启并显示二维码」。用手机相机扫码，按 Mac 上四行提示操作。仅使用虚构资料，选图时取消或拒绝权限，复制链接后不要发送。没做的选「未测」。普通 HTTP 下原生分享选「环境受限」。选好手机系统，勾选确认，点「保存并停止」。同一系统只保留最近一次记录。需要另一系统时重新开启。
2. **自己熟悉流程。** 点「先演练，不计分」。窗口 A 是网站，B 是英文任务卡和好友窗口。可在 B 按 ⌘T 保留任务卡，在新标签打开接力链接。演练可以随时结束，不占名额。
3. **真人试用，每人约 10 分钟。** 先约好 5 位未参与开发、首次参加的成年人，至少 2 位平时不接触救助或众筹。逐人点「真人试用」，先读知情说明，征得同意后再启动。让对方自己看卡做 T1–T5，主持人不提示。一步卡住满 3 分钟或得到提示，计为需要协助。T5 后立即回测试台点「T5 结束，核对本场」，在任何退款之前锁定账本。按实际观察填写，点「保存并关闭两窗口」。换人时重新开始。若退出或中断，按实选择对应原因，不补位。
4. **核对本场。** 看到「本场已保存」和新的进度再换人。「查看匿名汇总」列出逐步观察、首次受阻原因和 T5 理解情况。登记人数包括技术中断和撤回，不等于成功人数。评分期间在同一个标签页误刷新可找回选项，必须重新勾选亲自观察。若关闭测试台进程，内存账本无法恢复，请如实标记中断，不能补录为通过。
5. **收尾。** 点「退出测试台」。告诉项目主控“现场测试做完了”即可，无需传链接、截图或逐人记录。

手机端仅在确认后开放 4321，局域网其他设备也可能访问。20 分钟后会自动停服。已暂存的手机选项可在同一构建上恢复。恢复只打开本机核对页，手机连接保持关闭。确认内容后点「保存并停止」，看到「手机结果已保存」才计入实测。只关网页不会立即停服，紧急时在启动终端按 Control+C。若扫码打不开，检查两端是否同一非访客 Wi-Fi，允许 Mac 的本地网络访问，不要关闭防火墙。原生分享及实际接收端须另在获授权的安全连接上验证。

本机私有目录为 `local-run/field/`。手机选择暂存到 `device-draft.json`，不参与统计。设备确认结果在 `device.json`，逐场固定选项、耗时和匿名汇总在 `first-five.json`。每场使用独立内存库，结束即关闭。测试台保留首批构建指纹及 Git 版本，换构建时封存旧批次。有撤回、技术中断、账本冲突或背景条件不足时需复核。撤回仅留席位及类别。首批不混用下文第 3 节的手动持久库，使用测试台无需执行那些命令。不要把记录提交到 Git。

## 1. 目标、通过线与批次冻结规则

- **A09 首批达标线：** 首批 5 名独立受试者（`P01`–`P05`）中，至少 **4 人（≥ 80%）** 在**零口头界面提示**下连续独立完成 `T1`–`T4`（四项全记 `PASS`），方为首批达标。该结果也是 1 月 31 日评估是否启动 P2 的必要前置条件。
- **未达标重测：** 若首批通过 `< 4` 人，先按第 6 节失败点编码定位最高频阻塞项并修复，提交新构建哈希后另招全新 5 人开启第二批次（`B2`）。不同批次人数**不得累加**。
- **批次冻结：** 同一批次（5–8 人）执行期间，严禁中途修改英文任务卡措辞、前端代码或数据库结构；开测前记录 `git rev-parse --short HEAD` 构建哈希。

## 2. 招募条件与匿名伦理边界

- **招募对象：** 5–8 名成年人，其中至少 2 人日常不接触宠物救助或公益众筹；排除项目开发者及知晓内部流程的协作者。单人全程控制在 20 分钟以内。
- **知情告知（开场必读）：** 全程为模拟支付演示（`Demo only — no real money moves.`），不输入任何银行卡或真实支付口令。
- **零个人身份信息（Zero-PII）：** 不收集姓名、昵称、联系方式、录音录像人脸、设备序列号或私人宠物照片；记录表与数据库摘录中**禁止抄录**浏览器 Cookie、`demoId`、`orderId` 或 `shareCode` 原文。
- **本地照片规范：** 测试双宠卡上传时，仅允许选用项目内置公共许可样例图 `web/public/pets/pepper.jpg`，不使用受试者个人相册照片。

## 3. 可执行的两会话运行脚本（主持人 Runbook）

### 3.1 启动隔离试用服务（与 `.data` 演示库及 `load` 压测库物理分离）

试用开始前，在项目根目录打开终端启动专用 `trial` 实例（固定独立端口 `4321` 与未纳入 Git 的 `local-run/trial` 目录，不影响 `4317` 日常演示库）：

```zsh
cd ~/Documents/Codex/2026-12-16/0-10-ml-9-5-2/outputs/PawRelay
export PATH="/Applications/ChatGPT.app/Contents/Resources:$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH"
git rev-parse --short HEAD
mkdir -p local-run/trial
PAW_DATA="$PWD/local-run/trial" PAW_USAGE=trial PORT=4321 node api/server.ts
```

另开一终端核验服务版本与健康状态（返回 `"release":"0.4.0"` 方可开测）：

```zsh
curl --noproxy '*' -fs http://127.0.0.1:4321/api/v1/health
```

> **同源铁律：** 全程统一使用 `http://127.0.0.1:4321/`，不得混用 `localhost:4321`（两者 Cookie 隔离且跨源写请求会触发 `403 ORIGIN`）。

### 3.2 双会话设备拓扑与换人清场步骤

每位受试者上场前，按以下三种方式之一准备两个完全隔离的会话，并在记录表如实勾选实际方式：

1. **方式 L · 同机双浏览器全新无痕会话（当前立即可执行）：**
   - **会话 A（捐助发起方）：** 浏览器甲（如 Chrome 全新无痕或访客窗口）打开 `http://127.0.0.1:4321/`，确认首页 8 个预置项目正常加载。
   - **会话 B（受邀好友方）：** 浏览器乙（如 Safari 全新无痕窗口）停留在空白页 `about:blank`，摆在受试者面前供其自行粘贴链接。
   - **窄屏覆盖要求：** 在无实体手机前，每批次至少安排 2 名受试者将会话 B 设为 `360×800` 或 `390×844` 移动视口；记录表须如实标注 **`桌面模拟窄屏`**，严禁填为实体手机。
2. **方式 U · Mac + Android 实体手机 USB 回环（当前 `待验`）：**
   - 接入开启 USB 调试的 Android 真机，执行 `adb reverse tcp:4321 tcp:4321`。Mac 浏览器运行会话 A，手机 Chrome 直接访问回环地址 `http://127.0.0.1:4321` 作为会话 B（符合 `api/server.ts` 的 `127.0.0.1` Host 白名单，无需开放局域网或公网）。
3. **方式 P · 双实体手机 / 跨设备访问授权 HTTPS 部署（当前 `未授权 · 待验`）：**
   - `api/server.ts` 默认仅绑定 `127.0.0.1` 且拒绝局域网 IP `Host`（同一 Wi-Fi 直连 `http://192.168.x.x:4321` 会拒绝连接或返回 `403 Local access only.`）。iPhone Safari 等无 `adb reverse` 的真机跨设备试用，可在可信 Wi-Fi 使用 [指定私网地址](../ops/部署说明.md)。需安全上下文时可在授权后部署 HTTPS 反向代理（配置 `PAW_PUBLIC_ORIGIN=https://...`）后执行；**未获授权前严禁擅自联网部署或内网穿透**。

**每位受试者收尾与换人清场（必做）：**
1. 受试者完成 `T5` 后、任何选做任务之前，主持人在**会话 A** 在原站点打开 `/evidence`（保持相同主机名与端口），从 `Relay activity` 面板抄录该独立空间的 5 项匿名计数（`Unique visits`、`Started checkout`、`Active donors`、`Simulated relay net`、`Filtered link opens`）。选做 S2 后再记一次，禁止用退款后数据覆盖主任务记录。表 A 的逐人记录只存本机 local-run 私有副本，仓库只回填去标识的批次统计。
2. **彻底关闭**浏览器甲与浏览器乙的所有无痕/访客窗口（清空 `pr_visitor` / `pr_friend` Cookie、`localStorage` 与 `sessionStorage`）。
3. 为下一位受试者重新打开两个全新无痕窗口。**不要**在共用试用库中通过点击 `Demo studio → Reset demo` 复用上一人的窗口（`ON DELETE CASCADE` 会清除上一位受试者的空间流水）。

### 3.3 主持纪律与判分红线

- 只原样朗读第 4 节英文任务卡，鼓励受试者边操作边说出想法（Think aloud）。
- 受试者询问怎么点时，只允许中性回应：`"Please do what you would naturally do."`
- **严禁**提及任何界面按钮词（如 `Continue with`、`Simulate payment`、`Pass the relay`、`Cover the rest`、`Try as a friend`）、折叠菜单名称或提示切去哪个浏览器。
- **超时与协助判定：** 单项任务受试者主动放弃求助，或连续卡住满 **180 秒（3 分钟）**，该项立即记为 **`ASSIST`（计入未独立通过）** 并登记失败编码；随后主持人可给予最小操作引导，以便继续测试后续步骤。
- **`Try as a friend` 观察规则：** 若受试者在会话 A 点击了同浏览器的 `Try as a friend`（链接带 `?preview=friend`，页首带 `Friend preview · Separate session` 徽标），主持人**中途不制止**，观察其是否自行回到会话 B 打开真实 `/r/` 链接；若直至 `T3` 结束仍未在独立会话 B 打开 `/r/` 链接，`T3` 判 `FAIL`（编码 `F-T3-PREVIEW`）。

---

## 4. 受试者英文任务卡（原样念出，批次内冻结）

> **受试者展示单：** 现场测试时只给受试者打开或打印不含判分标准与后台术语的纯英文单页 [participant-card.en.md](participant-card.en.md)，切勿将本主持人文档直接展示给受试者。

> **Opening notice:** This is a demo. No real money is used at any point, and no personal details are collected. Please think out loud as you go.
>
> **T1.** Find a cat or dog on this site that reminds you of a pet you know or like. Tell us which one you chose.
>
> **T2.** Make a small pretend donation toward this pet's food. Tell us when you think it has gone through.
>
> **T3.** Get this pet's page to a friend so they can chip in too. Use whatever the site offers. The friend is the second browser in front of you.
>
> **T4.** Now pretend you are that friend, using the second browser. Open what you received and finish paying for the rest of this pet's food for the week.
>
> **T5.** Go back to the first browser. Tell us what has happened to the pet's food budget.

### 补充压力用例（`P06`–`P08` 必做；`P01`–`P05` 若剩余时间充裕在 `T5` 后追加，不计入 `T1`–`T4` 首批及格线）

- **S1 支付中断释放：** `"Start another donation on an open pet, then back out as if your bank declined it. Make sure nothing was counted."`
- **S2 机构冲销复开：** `"You are now the shelter testing its records. Undo the friend's donation, then check the friend's link again."`
- **S3 无图与本地样例图：** `"Make a picture card to send along with the link, without adding any photo of your own. Next, add the sample pet photo from the desktop folder, then remove it."`
- **S4 纯键盘无障碍：** `"Using only the keyboard, no mouse or trackpad, make a donation, open the sharing dialog, reach the photo picker and close the dialog."`

---

## 5. 研究者状态核对与分支金额对照表（v0.4.0）

| 任务 | 独立通过条件（研究者核对界面与账本，不凭受试者口头自评） | 常见分支与金额核对（以预置 Milo 净目标 RM70.00、底账净额 RM52.20、待补 RM17.80 为例） |
|---|---|---|
| **T1** | 会话 A 进入任意单宠详情页 `/p/:id` 并口头说出所选宠物名 | 可经首页物种/毛色筛选或直接点卡片进入 |
| **T2** | 会话 A 完成预留与确认两步，收据标题变为 `Payment simulated`（含 `Test receipt #... · No real settlement`），`net raised` 增加 | **选 RM10.00：** 手续费 `RM1.30`，净增 `RM8.70` → 累计净额 `RM60.90`，余 `RM9.10`（下一笔补齐报价 `RM10.41`）。<br>**选 RM5.00：** 手续费 `RM1.15`，净增 `RM3.85` → 累计净额 `RM56.05`，余 `RM13.95`（下一笔补齐报价 `RM15.41`）。若停在 `Confirm your test payment`（`pending`）未点确认则判 `FAIL` |
| **T3** | 独立**会话 B** 成功打开 `/r/<shareCode>`（URL **不含** `?preview=friend`），页首显示 `Shared food budget` 与 `Continue this relay` | 若仅在会话 A 点了 `Try as a friend` 或把 `/p/milo` 普通地址贴给会话 B（进入另一独立空间的 RM17.80 副本），均判 `FAIL` |
| **T4** | 会话 B 选定 `Cover the rest` 并点 `Simulate payment` 完成补齐，页面显示 `Fully funded`（净额达目标）；会话 A 的 `/evidence` 中 `3 · Active donors >= 1` 且 `Simulated relay net` 等于好友净贡献 | **注意阈值分支：** 当补齐总额 `≤ RM11.00`（如 Milo 在 A 捐 RM10 后余 `RM10.41`）时，会话 B 默认预选 `Cover the rest`；当补齐总额 `> RM11.00`（如 A 捐 RM5 后余 `RM15.41`，或其他高缺口宠物）时，会话 B 默认停在 `RM10`，受试者须主动点选 `Cover the rest` 方算完成“补齐剩余口粮” |
| **T5** | **仅诊断记录，不扣 `T1`–`T4` 达标分：** 记录受试者能否在会话 A 准确读出“已筹满（`Fully funded` / `RM70.00 net raised`）且属模拟资金” | 会话 A 重新聚焦或每 12 秒自动轮询更新，也可点刷新按钮；观察受试者是否理解 `1 relay payment · RM... net` |
| **S1** | 点 `Continue with RM...` 进入预留后，点 `Cancel & simulate failure`，出现 `Payment failed` 与 `No funds added. Your reservation has been released.`，项目净额与可用缺口完全恢复 | 验证预留释放，点 `Try again` 可重新报价 |
| **S2** | 会话 A 展开 `Test ledger & refunds`，对带 `· Relay` 订单点 `Refund → Confirm test refund`；净额回退，会话 B 刷新原 `/r/` 链接显示 `Payment refunded` 且可点 `Try again` 重新补齐 | `/evidence` 中 `Net reversed` 增加、`Simulated relay net` 归零、`Active donors` 相应回落 |
| **S3** | 在 `Pass the relay → Make a free relay card` 无照片状态点 `Save PNG` 导出 `800×800` 图片；选入 `pepper.jpg` 后右侧圆框更新且出现 `Remove photo`，移除后恢复爪印；浏览器 Network 面板全程无图片上传（无携带照片数据的 POST/PUT） | 证明无照片可走完全程，且本地照片零上传 |
| **S4** | 纯键盘（Chromium 用 `Tab`，macOS Safari/WebKit 若未开全键盘导航用 `Option+Tab`）完成付款、打开 `Pass the relay`、焦点可到达 `Add pet photo`（`.file-picker` 出现焦点框）与 `Save PNG`，按 `Escape` 关闭弹窗后焦点回到 `Pass the relay` 按钮 | 记录文件选择框键盘可达性与焦点轮廓清晰度 |

---

## 6. 失败点标准化编码与完成率统计口径

### 6.1 失败点分类编码表（登记每名受试者首次受阻位置及全部摩擦项）

| 编码 | 阶段 | 可观察的失败或卡顿现象 | 默认严重度 |
|---|---|---|---|
| `F-T1-FILTER` | T1 选宠 | 物种/毛色筛选切换困惑，或未能从列表进入 `/p/:id` 详情页 | `S1` / `S0` |
| `F-T2-QUOTE` | T2 报价 | 混淆支付总额（Gross）、`3% + RM1` 模拟手续费与口粮净额（`Net for food`） | `S2` / `S1` |
| `F-T2-CONFIRM` | T2 确认 | 只点 `Continue with RM...` 停在 10 分钟预留页，未点 `Simulate payment` 就误以为已到账 | `S0` |
| `F-T3-ENTRY` | T3 分享 | 付款后找不到 `Pass the relay` 或详情页 `Share this project` 入口 | `S0` |
| `F-T3-PREVIEW` | T3 串窗 | 点了会话 A 内的 `Try as a friend`（`?preview=friend`），或把非 `/r/` 地址复制到会话 B | `S0` |
| `F-T3-CARD` | T3 海报 | 误以为必须先上传宠物照片才能复制或发送接力链接 | `S1` |
| `F-T4-AMOUNT` | T4 补齐 | 当补齐总额 `> RM11.00` 未自动预选时，在会话 B 误付固定 `RM10` 而未选 `Cover the rest` | `S0` |
| `F-T4-CONFIRM` | T4 确认 | 会话 B 预留尾款后漏点 `Simulate payment`，导致尾款被锁但未入账 | `S0` |
| `F-T4-STALE` | T4 并发 | 报价变化触发 `Use updated quote` 或 `Refresh the amount` 时不知如何继续 | `S1` |
| `F-T5-READ` | T5 回看 | 回到会话 A 后误把模拟净额当真钱，或读不懂进度条与接力笔数更新 | `S2` |
| `F-S1-RELEASE` | S1 取消 | 找不到 `Cancel & simulate failure` 或无法确认余额未扣减 | `S1` |
| `F-S2-REFUND` | S2 退款 | 找不到折叠的 `Test ledger & refunds`（注：折叠属预期设计，测机构视角可发现性） | `S2` |
| `F-S3-CARD` | S3 成卡 | 本地样例图加载、移除或 `Save PNG` 导出异常 | `S1` |
| `F-S4-FOCUS` | S4 键盘 | 键盘焦点丢失、弹窗焦点陷阱异常或 `.file-picker` 无法聚焦 | `S1` |

- **严重度定义：** `S0` = 导致 `T1`–`T4` 任一步骤失败或超时需协助；`S1` = 选错金额/窗口但自行纠正，或单步耗时 > 60 秒；`S2` = 文案或视觉迟疑，未发生错误操作。

### 6.2 匿名完成率与漏斗核对公式

1. **首批核心无提示完成率（A09 主指标）：**
   $$\text{首批无提示完成率} = \frac{\text{P01–P05 中 T1–T4 四项全为 PASS 的人数}}{5} \quad (\text{达标条件：} \ge \frac{4}{5} = 80\%)$$
2. **分步骤独立通过率与流失点分布：**
   对每个步骤 $k \in \{\text{T1, T2, T3, T4}\}$，分别计算 $\text{PASS}_k / N$，并按“首次非 `PASS` 所在步骤 + 失败编码”汇总频次表，最高频 `S0` 项即为下一轮迭代的首要修复目标。
3. **观察记录与服务端匿名归因交叉核验：**
   每名受试者在独立无痕空间测完后（执行 `S2` 退款测试**之前**先抄数，若做 `S2` 则分记退款前/后），核对会话 A `/evidence` 的 `Relay activity`：合格 `T3+T4` 必须对应 `Unique visits = 1`、`Active donors = 1`、`Simulated relay net > 0`。若 `Filtered link opens > 0`，说明受试者曾发生自点、同日重开或误点 `Try as a friend`，须在记录表如实对照。

---

## 7. 实测与模拟分列记录表

### 7.1 表 A · 真人无提示试用匿名记录表（实测列 · 当前 `0` 人，空表待填）

> **填写说明：** `T1`–`T4`、`S1`–`S4` 每格仅填 `PASS` / `ASSIST` / `FAIL`（未做填 `—`）；`会话 B 方式` 必须注明 `桌面第二浏览器`、`桌面模拟窄屏(360/390)` 或 `实体手机(型号大类/OS)`，严禁混淆。

| 编号 | 批次 | 背景类别 | 会话 A 环境（浏览器/屏宽） | 会话 B 方式（真机/模拟窄屏/第二浏览器） | T1 | T2（含所选金额） | T3 | T4 | T5 理解 | T1–T4 总用时 | S1 / S2 / S3 / S4 | 首次失败编码 | 严重度 | `/evidence` 核对（退款前后 visits / started / donors / filtered / net） | 匿名原话与摩擦摘录（禁填姓名与短码） |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| P01 | B1 | 待测 | 待测 | 待测 | — | — | — | — | — | — | — | — | — | — | — |
| P02 | B1 | 待测 | 待测 | 待测 | — | — | — | — | — | — | — | — | — | — | — |
| P03 | B1 | 待测 | 待测 | 待测 | — | — | — | — | — | — | — | — | — | — | — |
| P04 | B1 | 待测 | 待测 | 待测 | — | — | — | — | — | — | — | — | — | — | — |
| P05 | B1 | 待测 | 待测 | 待测 | — | — | — | — | — | — | — | — | — | — | — |
| P06 | B1 | 待测 | 待测 | 待测 | — | — | — | — | — | — | — | — | — | — | — |
| P07 | B1 | 待测 | 待测 | 待测 | — | — | — | — | — | — | — | — | — | — | — |
| P08 | B1 | 待测 | 待测 | 待测 | — | — | — | — | — | — | — | — | — | — | — |

- **首批（P01–P05）实测汇总：** 无提示全通过 **`0 / 0`（未开展）** · 是否达标：**`待验`** · 冻结构建哈希：`________` · 执行日期：`________` · 组织人：`________`

### 7.2 表 B · 自动化引擎模拟与实体设备核验对照表（严禁计入表 A 真人完成率）

| 核验维度 | 桌面自动化引擎模拟（已实跑 · 模拟列） | 实体移动设备与真人环境（待验 · 实测列） |
|---|---|---|
| 双会话独立 Cookie 接力与尾款补齐（T1–T4 路径） | **已通过** · Chromium 151 与 WebKit 26.5 同引擎四档视口（360/390/768/1440 px）及跨引擎双向接力 | **待验** · 真人无提示寻路（`0 / 5`）及物理双设备跨端传递链接 |
| RM5 小额首捐（余款 > RM11 不自动预选补齐）与报价变更冲突 | **已通过** · `browser.spec.mjs` 覆盖 RM5 首捐、`STALE_QUOTE` 刷新重报与手动选 `Cover the rest` 补齐 | **待验** · 真人受试者在默认停于 `RM10` 时能否主动切换到 `Cover the rest` |
| `Try as a friend` 预览、发起人自开与有效接力漏斗分离 | **已通过** · 预览与自开记入 `Filtered link opens`，独立会话 B 记入 `Unique visits` 与 `Active donors` | **待验** · 真人受试者误点 `Try as a friend` 的真实发生率 |
| 取消支付释放预留（S1）、创建者退款复开链接（S2）与重置失效 | **已通过** · 预留立即释放、退款后原 `/r/` 恢复可付、重置后旧 `/r/` 提示向发起人索取新链接 | **待验** · 受试者对退款与失效提示文案的自然理解度 |
| 无照片导出 800×800 PNG、本地样例图合成与零上传（S3） | **已通过** · 画布像素核验、PNG 尺寸校验、非 GET 请求数为 `0` | **待验** · iOS / Android 系统原生分享面板（`navigator.share`）与系统相册权限拒绝回退 |
| 纯键盘结账、分享弹窗、文件框聚焦与 `Esc` 回焦（S4） | **已通过** · `Tab` / `Alt+Tab` 可达结账、`.file-picker` 文件框及 `Esc` 归还触发按钮焦点 | **待验** · 实体手机软键盘弹起遮挡、VoiceOver / TalkBack 读屏顺序 |

---

## 8. 试用后用量导出与归档规范

1. 每批次试用结束后，在终端导出 `local-run/trial` 的 14 日窗口 `trial` 模式汇总（自动把无请求日期标为 `missing`，不含访客 ID 或短码），与 `demo`、`load` 数据分列保存：
   ```zsh
   PAW_DATA="$PWD/local-run/trial" node ops/usage.ts > local-run/trial-usage.json
   ```
2. 将表 A 的真实通过人数、分步骤通过率与高频失败点编码如实写入 `PROGRESS.md` 与 `ISSUES.md`；任何未经真人完成的条目保持 `未完成 / 待验`。
3. 严禁将 `local-run/trial/pawrelay.sqlite`、浏览器截图中的有效 `/r/` 链接或任何会话凭据提交到 Git 或随公开材料发布；严禁把模拟捐款金额或试用完成率表述为真实筹款增收。
