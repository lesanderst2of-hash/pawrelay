# 第十九阶段 · 合作走查和正式参赛准备

内部工作页，禁止整页上传。还没有机构接洽、协议或试点结果。以下仅为建议流程，不能写成实施证据。

## 合作对象的选择

先找能明确说明款项用途、对账职责和更新频率的小型救助机构。只安排一次虚构案例走查，不索取真实宠物档案、捐款记录、证件或联系方式清单。

| 可核查的公开做法 | 对 PawRelay 的实际影响 |
| --- | --- |
| [PAWS Malaysia 的赞助计划](https://www.paws.org.my/sponsor/)提到支持款会统筹用于日常照护，并可向赞助者提供近况。 | 不能默认单宠物定向记账。若只能入池，立即停止现有定向文案。先改成明确的公共预算目标，展示预算期、分配规则和更新责任，再另行评估。 |
| [SPCA Selangor 的 CSR 资料，第 10 页](https://www.spca.org.my/wp-content/uploads/2024/03/CSR-%40-SPCA-Selangor.pdf#page=10)将定期小额支持与照护计划关联。 | 确认机构是否需要周期预算、每周核对会不会增加负担、可否按月汇总更新。不能据此推定周粮费用、真实意愿或筹款回报。 |

以上仅是公开做法参照。未获任何机构授权或背书。不得使用机构标识、暗示合作或以评审相关方作为宣传渠道。RM70 来自原有虚构演示。未采用机构的动物资料、报价或标识。

## 获准后如何组织一次 20 分钟走查

先给协调员和财务审核人看 [一页简报](../submission/PawRelay-shelter-brief.pdf)，再打开 [独立演练](../submission/partner.html)。页面不上传或存储答案。不运行正式试用，不访问真实账户，不在当前五人试用中加入本演练。可以随时退出。

1. 前 5 分钟，请协调员用自己的话说清谁收款、谁能支配预算、是否能定向。切换至资金池或宠物离开照护，应该暂停并重新谈用途。若人员误以为已经收款，先改材料。
2. 接着 10 分钟，请财务复核两笔虚构账目。不要预告哪个案例出错。观察能否发现抵消的两项手续费偏差、缺项、重复项和一分钱差额。全额退款时应能解释 RM10.41 退给支持者、RM9.10 撤销净记账、RM1.31 由运营方承担的假设。检查原链接重新显示差额。模拟处理方对账单由测试数据构造，没有调用交易平台。
3. 最后 5 分钟，请两人估算每例所需工时、异常处理、月容量和能提供的用途说明。只记录各角色的分钟数、未解差异数、模拟边界是否被正确理解和继续、修改或停止。会议耗时与每例运营工时分列。例示的月 4 例、每角色 10 分钟、合计 80 人分钟和 120 分钟容量都能调整，均未实测。

可留作内部记录的空白行（当前没有记录）

| 是否理解模拟 | 用途可匹配 | 差异未解数 | 退款解释正确 | 协调分钟/例 | 财务分钟/例 | 每月可用人分钟 | 决定 |
| --- | --- | --- | --- | --- | --- | --- | --- |

### 未来真实运营前的责任边界

- 机构确认资格、用途、预算区间、结项与变更规则。付款伙伴完成独立核验并直接向合格机构结算。平台不保管善款。以上均为待确认方案。
- 财务按参考号逐笔匹配支付、退款及手续费，另核实际结算凭证。出现差异则暂停结项，由指定人员复核，保留更正记录。当前只模拟一次全额退款，部分退款、拒付、跨期退款和汇率差异均超出演练范围。
- 协调员仅提供经允许的日期、预算期、总额和去标识的用途摘要。计划变更时暂停分享，不静默更换受益人，不在公开链接显示原始票据。致谢不能证明实际交付。
- 任何一项理解错误、责任不清、费用分摊未定、工时超限或资料授权不明都应暂停。通过只表示可以讨论第二次模拟。真实款项、隐私、权利和当地合规需另行评估。

## 可复制的首次联系草稿

未发送。仅在参赛者授权且确认收件人后使用。不要附项目源码、参赛数据、演示访问码或真实账目。

**Subject — Would a 20-minute fictional food-budget exercise fit your shelter?**

Hello,

I’m developing PawRelay, a student prototype for helping friends understand the fees and remaining gap in a shelter food budget. Would a coordinator and someone who reviews receipts be willing to spend 20 minutes testing a fictional case?

I would bring the example. I’d like to learn whether your team works with pooled or restricted budgets, what happens after a refund, and how much staff time a useful update would take. No money, account access, donor lists, animal records, publicity or endorsement are requested.

You can stop at any point. With permission I would keep only anonymous timing and issue counts. I would ask separately before quoting or identifying anyone.

Thank you for considering it.

## 提交边界

2026-12-17 重新读取 Kaggle 赛事九项页面，散列与第十七阶段一致。按[比赛提交要求](https://www.kaggle.com/competitions/petfinder-ai-fur-good/overview)核对一份英文稿、封面、截图、YouTube、公开 Kaggle Notebook、评审期可用的新输入入口和独立 GitHub 仓库。详见 [规则核查](rules.md)。本地生成的核对目录不能整体上传。Kaggle 正式运行记录、匿名链接验收、公开授权和提交回执均待取得。

## 本地交付验收

本轮私人目录为 `local-run/Kaggle-review-9p6cTH`。打开其中的 `00-先读我.md`，按用途核对材料。目录内运行 `shasum -a 256 -c SHA256SUMS` 可复核 22 份文件。当前状态为 LOCAL_REVIEW_ONLY。正文按空白分词 1425 词，四个外链均为空。目录内的 ZIP 仅供日后在授权范围内整理成独立源码仓库。

准备新版本时在项目根运行 `node ops/judging/entry/prepare.mjs`，不会覆盖既有的私人核对目录。获准且取得四个公开链接后，按目录说明配置 `local-run/entry-links.json`，再用 `node ops/judging/entry/prepare.mjs --require-links`。检查只验证格式、类型与字数。必须在未登录窗口核验实际内容、访问权限及运行结果，不能据格式通过就认定演示和公开链接有效。
