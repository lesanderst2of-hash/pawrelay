# PawRelay · 等家接力
本项目以 PetFinder.my × Kaggle AI Fur Good 的实际评审表现为目标。按单人开发规划，实际报名与队伍状态由本人核对，工程主控为 Codex。每次通过 Antigravity MCP 明确指定模型 ID。按最新 AGENTS.md 调度。先查额度，复杂任务 claude-opus-5-5-high，常规 gemini-4-neon-high，快查 gemini-4-neon-low。Claude 紧张时优先 Gemini。可并行时优先 antigravity-worker，单线用 antigravity_dispatch。只读 plan，编辑 accept-edits 指定绝对 workdir 并复核真实 diff。续聊须传 conversation_id。额度用完先查各池实际余量。Opus 和 Sonnet 属于 Claude/GPT 共享池，查询没有逐模型额度。Astra 不可用时主控接手。仅使用当前接入的工具。每次开始先读本文件、TASK_BOARD、PROGRESS、HANDOFF、DECISIONS、ISSUES、EXPERIMENTS。单个文件同时只有一个作者，隔离任务写入独立工作目录，主控验收后合并并记录。不得外发凭证、原始数据、访问码或个人资料。不得擅自发布、付费或提交。
 
用户在英文网页选择一只猫或狗，为其一周口粮模拟支付并邀请好友补齐，原链接可看进展。RM 金额以整数 sen 入账，机构和档案均虚构，随处提醒 Demo only — no real money moves. 估计 100 天仍未被领养的历史概率只影响展示。禁止爬取正式站。比赛数据只在授权环境使用，公开材料不含原始记录。 
   
- [官方概览](https://www.kaggle.com/competitions/petfinder-ai-fur-good/overview) · [数据](https://www.kaggle.com/competitions/petfinder-ai-fur-good/data) · [规则](https://www.kaggle.com/competitions/petfinder-ai-fur-good/rules)
- 依据共用 v1 需求，预备英文 Writeup ≤ 1,500 词、公开 Notebook、可测新输入的在线系统、代码、封面截图和不超过 3 分钟的视频。发布前再次核查正式要求。只用免费资源，不发起真实支付。保留最初需求的产品与验收标准，角色分配以当前记录为准。
- 验收 A01 新建猫狗推理，A02 组隔离及跨端误差，A03 排序，A04 对账，A05 并发，A06 接力，A07 响应式，A08 连续 14 天，A09 真人试用，A10 公开提交。后面三项需要时间或学生授权。
当前有效说明为 requirements.md 接力版。规则核查范围见 review/rules.md。每轮开始先查询 Antigravity MCP 的模型列表与实时用量，按本文件顺序显式指定模型。不得依赖默认选择。执行工具返回成功后仍要检查交付物与测试证据。接力只以已验收的产物为准。
[第十七阶段规则与公开答复核对](review/rules.md) 优先于旧摘要。对外部助手只传公开资料、抽象任务和脱敏的七份文档摘要，未确认规则边界前不再传私有源码、数据或项目文件。
