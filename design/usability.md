# PawRelay 双会话无提示试用方案（A09）

**状态：** 本方案只是计划，尚未执行，也没有任何真实结果。由学生组织并执行，每位受试者用时 20 分钟以内。

## 1. 目标与通过线

- 首批 5 人中至少 4 人在没有任何口头指导的情况下完成 T1–T4，才算 A09 首批达标。
- 不达标时，先修复最高频的失败点，再换一批新的 5 人重测。前一批不累计。
- 同一批次中途不得修改任务文字或应用版本。记录构建哈希。

## 2. 招募与伦理

- 招募 5–8 名成年人，至少 2 人不熟悉宠物公益。不招项目成员。
- 开始前口头告知：全程不涉及真实金钱，不录入银行卡，不收集姓名。只记录编号和匿名原话，不录脸。
- 需要上传照片时，只用研究者提供的样例宠物图，不用受试者本人的照片。

## 3. 环境准备（每位受试者开始前都做）

- **会话 A：** 浏览器甲正常窗口。研究者先在评委页重置自己的演示空间，确认首页正常。
- **会话 B：** 另一种浏览器，或一个新的无痕窗口。如果已有公开部署，也可以用研究者提供的第二台设备。打开到空白页，供受试者自己粘贴或打开链接。
- 同浏览器内的“朋友预览”标签页**不算**第二会话，出现时如实记录。
- 360 px 宽度那一轮用手机或开发者工具模拟。

## 4. 主持规则

- 只念英文任务卡，鼓励受试者边做边说。
- 可以说“Please do what you would naturally do”。
- 不得指出任何按钮、位置或页面名称。
- 受试者求助，或卡住超过 3 分钟，记为“协助”，该任务判不通过，然后研究者可以引导受试者继续后面的任务。

## 5. 受试者任务卡（英文，原样念出）

> This is a demo. No real money is used at any point.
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

## 6. 判定标准（研究者根据界面状态核对）

| 任务 | 通过条件 |
|---|---|
| T1 | 打开了某只宠物的详情页 |
| T2 | 会话 A 出现已付款收据，账本里新增一笔已付款订单 |
| T3 | 会话 B 打开的是 `/r/` 开头的接力链接 |
| T4 | 会话 B 的订单已付款，会话 A 的账本里该订单带 Relay 标记，项目余额为零或按这笔金额减少 |
| T5 | 只观察不判分，记录受试者能否读懂进展 |

## 7. 补充用例（第 6–8 人必做，首批时间允许时也做）

- **S1 失败：** “Start another donation, then back out as if your bank declined it. Make sure nothing was counted.” 通过条件：余额不变，预留被释放，可以重新开始。
- **S2 退款：** “You are now the shelter. One of the gifts was a mistake. Undo the friend's donation, then check the friend's link again.” 通过条件：余额恢复，好友链接重新可以付款。
- **S3 无图：** “Make a picture to send along with the link, without adding any photo of your own.” 再追加一句：“Now add the sample photo, then remove it.” 通过条件：没有照片时也能保存或分享；网络面板里没有照片上传请求。
- **S4 键盘：** “Using only the keyboard, no mouse or trackpad, make a donation and get the link for a friend.” 通过条件：全程焦点可见，可以打开和关闭弹窗，可以选择金额。另记录文件选择框能否用键盘到达。

## 8. 空记录表（每格填 通过 / 协助 / 失败）

| 编号 | 设备 / 浏览器 / 宽度 | 第二会话方式 | T1 | T2 | T3 | T4 | T5 理解 | 用时 | S1 | S2 | S3 | S4 | 关键失败点 | 原话 | 严重度 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| P01 | | | | | | | | | | | | | | | |
| P02 | | | | | | | | | | | | | | | |
| P03 | | | | | | | | | | | | | | | |
| P04 | | | | | | | | | | | | | | | |
| P05 | | | | | | | | | | | | | | | |
| P06 | | | | | | | | | | | | | | | |
| P07 | | | | | | | | | | | | | | | |
| P08 | | | | | | | | | | | | | | | |

**首批汇总：** 通过 ___ / 5　　是否达标 ___　　构建哈希 ___　　日期 ___　　执行人 ___

## 9. 归档

- 试用结束后，在 ISSUES 中写入失败点和修复项。在 PROGRESS 中只记录真实发生的结果。
- 试用数据与压测、模拟数据分开存放。
- 不要把意向当作实收，也不要把会话数当作人数。
