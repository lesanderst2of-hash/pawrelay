# 第二阶段 · 规则核对与提交前检查

2026-12-17 上海时间。来源为 Kaggle 官方 CompetitionApiService 的 ListCompetitionPages，使用公开赛事名 petfinder-ai-fur-good 读取 9 个页面条目。逐项检查了 rules、Timeline、Evaluation、Submission Requirements、Description 与 data-description。两个占位条目不作依据。原始响应校验值 SHA-256 为 8f07ebd693571586a0e9abef583020ef9ef79c2695ded538242d1e0c7908b23e。原文留在交付包外。不访问或抓取 PetFinder.my 生产服务。

## 评审和时间

- [Kaggle 赛程与评分](https://www.kaggle.com/competitions/petfinder-ai-fur-good/overview) 以 2027-02-28 23:59 UTC 为提交截止，对应北京时间 3 月 1 日 07:59。预计 4 月 30 日公布结果，可能调整。站点与材料须持续在线至评审结束。当前 Timeline 未单列报名或合队日，旧稿的 2 月 21 日不作为 Kaggle 已确认节点。内部就绪日仍为 2 月 20 日。
- 先依据演示视频筛选前 100，再进行技术核查和五项打分。各项 0–4 级按权重换算。数据科学和建模占 30%，影响与可行性占 30%，功能体验占 20%，运营成本和利润空间占 10%，说明和视频占 10%。视频应优先展示陌生输入、推荐变化、真实界面和受控模拟交易。
- [官方规则](https://www.kaggle.com/competitions/petfinder-ai-fur-good/rules) 列出 Budget Deployment、Community Engagement、Premium Feature 三个分类奖。项目主攻低成本和可核实接力，未证明宠主付费意愿。五人试用及 14 天观测属于内部证据目标。

## 必交及隐私

1. [Kaggle 提交要求](https://www.kaggle.com/competitions/petfinder-ai-fur-good/overview) 规定每队一份不超过 1,500 词的 Writeup，草稿不参与评审。封面、产品截图、三分钟以内 YouTube 实操视频放在 Media Gallery。第三阶段已有本地英文初稿、截屏与 168 秒英文实录，尚未上传。
2. Project Files 附公开端到端 Notebook，另给可让评委输入新数据的在线系统和 Notebook 外代码的公开 GitHub 仓库。当前本地版本未达到在线要求。说明谁支付、钱怎么到受益方、模拟环节、模型验证，以及每千活跃用户月度托管和推理成本与预计筹款的关系。
3. 附在 Writeup 的私有 Notebook 或数据集截止后会自动公开，禁止附带密钥或受限数据。若需评委凭据，只能另设不附加的私有 Notebook 按官方指定对象分享并在文中给链接。本项目不需真实支付或付费推理。
4. [数据说明](https://www.kaggle.com/competitions/petfinder-ai-fur-good/data) 允许历史数据和有记录的合成交易、虚构成员、模拟支付。不得查询线上 PetFinder.my、复制在架资料或开展实物配送。历史训练表仅限规则允许的非商业用途，禁止外发或随公开包分发。

## 合规风险

- [规则 B、C](https://www.kaggle.com/competitions/petfinder-ai-fur-good/rules) 每队最多五人，每人一个账号、一个队伍。参赛者须满足 18 岁与所在地成年年龄中较高者，除非主办方另行同意并取得相应监护许可。个人资格及报名状态未经核验。
- 团队外不得私下分享竞赛代码或数据。外部模型及工具需符合可获得性、费用合理性及许可要求。允许合规的自动化建模工具，不能由此推导出向外部 AI 服务发送私有代码的一般许可。本轮取得全文前曾将相关源码发给用户指定的 Antigravity MCP 做审查，未给原始训练记录或凭据。该调用是否属于禁止的私下分享需由主办方澄清。后续仅外派公开规则等不含私有实现的任务。保留使用记录，不替参赛者承诺合规。
- 获奖代码须满足适用的开放许可要求，文字材料另有授权要求。规则还涉及原创性和第三方权利。公开前逐项核对 AI 产物、照片、模型、依赖和授权范围，不给第三方资产擅自再许可。未替参赛者接受条款、发布或提交。
