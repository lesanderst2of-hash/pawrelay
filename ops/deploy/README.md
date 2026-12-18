# PawRelay 受控 HTTPS 部署模板与 14 天用量采集手册

> **授权红线：** 本目录仅存放本地离线配置模板（示例域名使用 RFC 2606 保留域名 `pawrelay.example.org`）。**未经参赛者核清赛事合规边界并明确授权前，严禁绑定公网域名、采购云主机或对外开放任何端口。** 线上与本地一样全程仅做模拟记账（`Demo only — no real money moves.`），绝不接入真实收付款。

## 1. 部署前离线门禁（必须在本地全部通过）

打包或上传前，在项目根目录依次运行：

```zsh
pnpm install --frozen-lockfile
pnpm build
pnpm test
pnpm check:ui
pnpm check:release
pnpm test:browser
python3 ml/tests/verify_report.py
```

其中 `pnpm check:release`（`node ops/release-check.mjs`）会自动校验：根目录 `LICENSE` 与第三方素材声明、Git 跟踪文件常见敏感路径及密钥模式、Writeup 词数和 11 个数字片段、重算演示账本、168 秒视频容器规格、已执行 Notebook 与 `train.py` 代码同步，并在内存中模拟验证 `PAW_PUBLIC_ORIGIN` 的 `Host` / `Origin` / `Secure Cookie` 反向代理防线。

## 2. 单实例受控架构（获授权后执行）

- **进程绑定：** `api/server.ts` 固定只监听本机回环 `127.0.0.1:4317`，不暴露 `0.0.0.0`。
- **同源 HTTPS 代理：** 由同机 Caddy（见 [Caddyfile.example](Caddyfile.example)）终结 TLS，限制请求体 `≤ 32 KB`，并将原始 `Host` 与 `Origin` 转发给 `127.0.0.1:4317`。
- **关键环境变量（见 [pawrelay.service.example](pawrelay.service.example)）：**
  - `PAW_PUBLIC_ORIGIN=https://<你的授权域名>`：必须为精确 HTTPS Origin（无末尾斜杠、无路径）。服务端据此拒绝伪造 `Host`（`403 HOST`）与跨源写请求（`403 ORIGIN`），并为匿名会话 Cookie 自动附加 `Secure; SameSite=Strict; HttpOnly`。
  - `PAW_USAGE=trial`：将真实受控试用的日聚合请求、CPU 微秒、数据库读写行数、图片传输字节和库体积记入 `daily_usage` 的 `trial` 分区，与本地演示（`demo`）和压力测试（`load`）按字段区分。不同模式还须分别指定 PAW_DATA 才能隔离业务数据。
  - `PAW_DATA=/var/lib/pawrelay`：权限 `0700` 的持久化目录，仅存放匿名演示账本 `pawrelay.sqlite`，不含照片或个人身份字段。

## 3. 连续 14 天用量采集与备份（A08）

1. **禁止混入压测：** 连续 14 天 `trial` 观测期间，严禁对该在线实例运行压测脚本。如需压测，必须在另一独立目录与端口启动 `PAW_USAGE=load` 的隔离实例。
2. **每日 SQLite 在线热备**（仅适用于已授权的 VPS）。先准备仅服务账号可访问、权限 0700 的独立备份目录，确保空间充足。不得放入应用目录、数据目录或仓库。按下列命令执行，每次生成新的目录，避免同日重试覆盖上一份。程序检查结构、外键和同一读取事务中的金额及归因汇总。失败时保留已有备份并报错。定期在隔离环境演练恢复，按获批期限保留，不能将含有账本的文件附到参赛材料。
   ```sh
   umask 077
   node ops/deploy/snapshot.mjs /var/lib/pawrelay/pawrelay.sqlite /var/backups/pawrelay
   ```
3. **导出 14 日聚合用量与成本复算（无请求 UTC 日自动标 `missing`）：**
   ```sh
   PAW_DATA=/var/lib/pawrelay node ops/usage.ts > trial-14d-usage.json
   node ops/cost.ts 1000 5 4.5
   ```
   汇报时必须将 **实测 14 日日志 / 真实云账单（或免费层控制台截图）** 与 **`ops/cost.ts` 的千人月活情景假设** 分列展示，不得把免费层额度或模拟金额写成实收账单。

## 4. 容器化与托管平台模板（Docker / Fly.io / Render）

若不采用裸机 VPS，而是在获授权后使用容器托管平台，可参考同目录下的四个模板：

- [Dockerfile.example](Dockerfile.example) 与 [.dockerignore.example](.dockerignore.example)：第一阶段使用 `node:24-bookworm-slim` 构建前端静态资源；运行阶段以非特权 `node` 用户在容器内启动 `api/server.ts`（仍固定监听 `127.0.0.1:4317`），并由内置轻量 `caddy` 在容器 `:8080` 端口限制请求体 `≤ 32 KB` 后反向代理至 `127.0.0.1:4317`。该设计**无需改动 `api/server.ts` 任何回环绑定与 `Host` / `Origin` 校验逻辑**即可对接云平台边缘 HTTPS 负载均衡。
- [fly.toml.example](fly.toml.example) 与 [render.yaml.example](render.yaml.example)：要求单实例。Render 声明 `numInstances: 1`，Fly 的最小实例数和单卷配置不能保证最多一台，须在获授权创建时明确限制为一台并验收实际副本数。两者均挂载 `1 GB` 持久化磁盘到 `/data`（`PAW_DATA=/data`、`PAW_USAGE=demo`）。因应用采用单机 SQLite WAL，**严禁水平扩展为多实例**，以免产生分叉账本。
- 构建镜像前请先将 `.dockerignore.example` 复制为根目录 `.dockerignore`，禁止把完整工作目录作为未过滤构建上下文，并将 `PAW_PUBLIC_ORIGIN` 替换为真实获批的 `https://` 域名（无末尾斜杠）。

## 5. 第十六阶段的离线演练

在解压的候选包根目录运行。依赖 Node 24、OpenSSL 命令和已有 dist。以下步骤不需要公网、域名或云账号。

```sh
node ops/deploy/rehearse.mjs
node ops/deploy/stage.mjs ./pawrelay-runtime
(cd pawrelay-runtime && shasum -a 256 -c SHA256SUMS)
```

第一条命令在系统临时目录建立受控运行副本、一次性本机证书和独立 demo 数据库，启动原 Node 服务及回环 HTTPS 代理。客户端显式信任本次证书，无需更改系统信任。验证健康检查、静态文件、伪造来源拒绝、Secure Cookie、两会话、预留时进程重启、重复确认、在线备份及独立恢复后退款。结束后清理临时目录。不会读取当前演示或现场账本，不能计入 14 天观测。代理入口外层模板为 32 KB，上游 JSON 接口仍限 16 KiB。

第二条只接受全新目录。运行副本供单机 VPS 使用，包含 dist、Node 入口、数据库结构、用量工具、环境检查及授权材料。服务账号须对 app 目录及其父级有读取和遍历权限。将完整候选包内的 systemd 与 Caddy 示例留在运行目录之外。运行副本不含训练数据、Notebook、视频、试用记录或开发依赖。保留上一个可运行版本和在线备份，禁止将空数据库覆盖现有持久化卷。

上线仍需授权。部署前以运行账号检查 PAW_DATA 是独立、绝对、可写的真实挂载目录，权限 0700，设置 PAW_USAGE=demo、PORT 和已获批的标准 HTTPS Origin。运行 node ops/deploy/config.mjs 检查配置。示例域名、路径、尾斜杠、IP、非标准端口和局域网覆盖均会拒绝。这个检查不能证明域名归属、真实挂载、DNS 或证书有效性。

容器入口从同一 Origin 生成主机白名单。只有健康探针可用独立探测 Host，其余路径按域名限制。容器启动会先执行配置检查与 caddy validate。容器端口须与内部 4317 不同，卷须能被 node 用户写入。构建上下文只从干净归档准备，复制白名单 .dockerignore.example。模板已在隔离虚拟机运行。正式环境仍需单独验证域名、证书、平台转发、卷权限、备份恢复、重启及持续可用性。

## 6. 可复现的代理与容器实测

所有模板默认 demo。公开评审流量和自动探针不得算作独立试用。获准组织受控试用时才单独设置 trial，切换到新的专用数据目录或卷。不要在有参与者数据的实例上做以下测试。云平台提供的空卷可能由 root 所有，需要在授权后由管理员单独初始化挂载权限，不能让应用提权或递归改动已有卷。

从候选包根目录执行。第一行只覆盖绑定解析。第二行要求 Node 24、Caddy v2、OpenSSL 和 dist，先校验两份原始配置，再在临时副本替换监听地址、上游端口和本机测试证书。它只访问回环，不申请公网证书或修改系统信任。第三行独立覆盖预留期间重启、热备还原与退款。

```sh
node ops/deploy/check-docker.mjs --offline
node ops/deploy/check-caddy.mjs
node ops/deploy/rehearse.mjs
```

容器测试仅用于一次性 Linux 虚拟机，使用本机 Docker Engine 28+、cgroup v2（需支持 memory.peak）、Node 24 与 2 GiB 或更大虚拟机内存。不要挂载主机目录、转发凭据或使用远端构建器。只将以下列出的公开候选文件传入虚拟机的干净工作目录。构建会获取基础镜像和锁定依赖。测试用本地新镜像名，在空虚拟机执行，避免覆盖已有标签。基础镜像摘要更新时需复测。

```sh
set -eu
ctx=$(mktemp -d)
tar cf - package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.json vite.config.ts \
  api contracts ml/export ml/report/final.json web ops/deploy/Dockerfile.example \
  ops/deploy/config.mjs ops/deploy/edge.Caddyfile | tar -xf - -C "$ctx"
cp ops/deploy/.dockerignore.example "$ctx/.dockerignore"
(cd "$ctx" && docker --host=unix:///var/run/docker.sock build -f ops/deploy/Dockerfile.example -t pawrelay-rehearsal:local .)
node ops/deploy/check-docker.mjs --local-vm
```

先确认示例域名、端口冲突及 load 模式被拒。随后检查容器只向 127.0.0.1 发布单一随机端口，非 root 且移除全部 capabilities。8080 与 10000 两次启动共用全新命名卷，验证 GET/HEAD 健康、伪造 Host、跨源请求、大小限制、Cookie、原始邀请和替换容器后的余额。临时容器及卷在测试结束后移除，镜像、构建缓存与工作目录随一次性虚拟机处置。容器 HTTP 入口依赖外层平台强制 HTTPS，不能直接给公网使用。

[两轮受限测试记录](docker-benchmark.json) 使用 1 CPU、256 MiB、禁用额外交换空间。8080 通过本机 HTTP 代理每批并发 4 个合成会话，共 1,000 个，每个建立演示并查看 Milo，前 30 个另下单和模拟确认。独立接力检查另有一笔，汇总断言共 31 笔未撤销的非种子模拟订单。延迟只计批测的 2,060 个响应，计时至收到完整正文，按最近秩取分位数。内存峰值含初始化与文件缓存。运行结果随负载变化，复测不要用旧分位数作为通关阈值。修改受检代码后重新运行，核对终端输出并同步记录、摘要和英文稿。离线门禁核对文件和数字，不会自动启动 Docker。

这些是容量样本。它们无法证明线上月费、真实转化、TLS 开销或长期稳定性。授权后以实际账单和流量复算，另设卷空间告警、留存期限、边缘限流与备份恢复检查。

相同脚本从干净包复跑一次，两次各 2,060 个响应全部成功。首轮 p95 为 111.99 ms，复跑 49.00 ms。首轮同时有本机回归任务，未隔离宿主机负载。两次观测不能分离缓存、调度、磁盘与其他进程的影响，不据此承诺响应时间。

## 7. VPS 端浏览器回访流量

仅 VPS 的 Caddyfile.example 启用长期缓存。规则要求路径匹配带 8 字符内容哈希的 JS、CSS 或 WOFF2 文件，并要求上游 HTTP 200 且原缓存头为 no-cache。入口 HTML、API、健康探针与缺失文件的 HTML 回退保持 no-store，未版本化照片保持 no-cache。不要把带哈希的旧地址重新用于其他内容。容器代理、试用应用和模型未改。

在隔离环境使用 Node 24、已安装的项目开发依赖、两个 Playwright 浏览器和 Caddy 2.11.9。从项目根目录执行，先保留历史观测，复测输出写入新位置。

```sh
node ops/deploy/check-caddy.mjs
node ops/deploy/transfer-check.mjs
sample=$(mktemp)
node ops/deploy/transfer.mjs > "$sample" && cat "$sample"
```

第一条在临时证书下检查原模板适配的 HTTPS 站点及缓存例外。第二条核对记录结构、工作负载和构建指纹。第三条只在回环上启动内存账本、Caddy 与统计响应体的 HTTP 代理，保留正常浏览器缓存。对照组仅去掉版本化资产规则，两组保留压缩。每次用两个全新上下文，发起者为 Milo 模拟支付 RM10 并取链接，另一方模拟补齐 RM10.41，再在同一上下文离开后重新打开。确认已达标。该立即重开用于测缓存，不能算入 24 小时回访。按浏览器、配置各运行五次，合计 20 次。每步统计压缩后的实际响应体字节，整段先逐次求和再取中位数，不直接对各步中位数求和。

| 浏览器 | 重开基线 → 缓存后（字节） | 整段基线 → 缓存后（字节） |
| --- | ---: | ---: |
| Chromium 151.0.7922.34 | 271,175 → 75,948 | 816,532 → 621,307 |
| WebKit 26.5 | 269,676 → 75,951 | 812,087 → 618,363 |

[合成运行记录](transfer.json) 不含访问码或载荷。场景没有限制网速，不测请求头、上传、TLS、CDN、真实设备、留存或账单。一次旅程有两个浏览器上下文，不能当作一个月活。首次访问仍需加载资源。评委页数据与英文稿从记录核对。若 workload 或应用指纹变化，先独立保存和审查新的观测，再更新记录、材料和测试。

## 8. 备份恢复与空间验证

[本机存储记录](storage.json) 来自直接调用 SQLite 账本的合成测试。与上文经 HTTP 的千会话压测分开。每批 970 个新演示空间，其中 30 个再由独立模拟会话接力。每组接力都包含 RM10 和 RM10.41 两笔模拟确认。此处的会话是生成的独立标识，不代表月活、真人或转化。账本含演示种子。写入停顿期间保持数据库连接，执行在线备份，之后在独立副本中恢复并测试。

| 累计会话 | 检查点后主库与单份备份各占 | 仅复制主文件的接力数 | 在线备份恢复的接力数 |
| --- | ---: | ---: | ---: |
| 1,000 | 46.21 MiB | 29 | 30 |
| 2,000 | 92.47 MiB | 59 | 60 |
| 3,000 | 138.91 MiB | 89 | 90 |

故意将每批最后一笔接力留在 WAL 中。仅复制主文件的三个副本均通过完整性检查，却各少了一笔。正式流程使用 SQLite 在线备份，随后在独立位置复核账本和归因。禁止对正在运行的库只复制主文件。恢复副本中重放确认没有重复入账，重复退款只撤销一次 RM9.10，原始库不受影响。每次都重新检查所有历史接力，不能把 30、60、90 相加当作不同案例。

容量压力情景假定 7 份历史全备和正在创建的第 8 份都与最后一个数据库一样大，再加主库、按演示空间采样的 WAL 最大值和共享内存，合计 1254.96 MiB。即使不留系统余量，1 GiB 卷仍差 230.96 MiB。此为压力估算，实际测试没有同时保存 8 份，也未测得 WAL 的瞬时上界。异地加密备份、恢复空间和长期日志应单独预留。先检查卷配额、备份目的地及留存策略，避免同盘保留全部副本。测试不采集真实账单。

从项目根目录执行以下命令。使用新建文件保存观测。只有审查测量结果后才能替换原记录。

```sh
node ops/deploy/storage-check.mjs
sample=$(mktemp)
node ops/deploy/storage.mjs > "$sample" && cat "$sample"
```

第二条实测使用系统临时目录，建议留出至少 1 GiB 空间。结束自动删除合成数据库，输出仅含计数、大小、版本和源摘要。数据文件大小受键值与分页影响，不要求复测与旧值逐字节相同。
