# AG1 · 接力归因复核

Antigravity MCP · claude-opus-5-5-high 实现方案和测试，主控复现、集成并加固。

**审查结论（开发者静态分析）**：P0 错计在 `/metrics`。`paid` 查询只用 `EXISTS` 检查同一访客是否有过 accepted 的 `relay_open`，没有比较时间先后。所以访客可以先带 `shareCode` 下单并支付，**支付后**再补发一次 `relay_open`，这笔钱就被算成了引流。**重现**：B 拿到分享码后直接 `POST /orders`（带 `shareCode`）→ simulate paid → `/metrics` 显示 `netSen=0`；接着 B 再 `POST /events relay_open` → `/metrics` 变成 `netSen=870`。另外，测试里时钟是冻结的，开链和下单都在同一毫秒，用 `createdAt` 比较分不出先后。

**修复思路**：新增一张旁表 `attributions`，不重建 `orders`。下单时在同一个 `BEGIN IMMEDIATE`/`SAVEPOINT request` 里，检查此刻是否已有 accepted 的开链记录，有就写一行，判定是在下单那一刻定下来的。各请求在 SQLite 里串行执行，同一毫秒里后到的开链不会补记前面的订单。下单失败回滚时，这行一起回滚。幂等重放直接返回缓存，不会重复写入。重置时 `demos→projects→orders→attributions` 级联删除；退款只改 `status`，指标本来就只统计 `paid`。旧库启动时回填一次，只认开链时间**严格早于**下单的订单，同一毫秒、先下单后开链、种子订单都不记功。API 和返回结构不变。



主控实测。加入新用例后，旧版本两项迟到打开产生误计，第三项找不到归因表。采用事务内锁定方案，并加上一轮数据库版本守卫。13 项账本测试均通过。同毫秒无法确定顺序的旧订单不补记历史功劳，已有有效金额不变。
