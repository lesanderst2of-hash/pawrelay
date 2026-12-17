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
2. **每日 SQLite 在线热备（保留在公开仓库与 Web 根目录之外）：**
   ```sh
   umask 077
   sqlite3 /var/lib/pawrelay/pawrelay.sqlite ".backup '/var/backups/pawrelay/pawrelay-$(date -u +%F).sqlite'"
   sqlite3 "/var/backups/pawrelay/pawrelay-$(date -u +%F).sqlite" "PRAGMA quick_check;"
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
- [fly.toml.example](fly.toml.example) 与 [render.yaml.example](render.yaml.example)：要求单实例。Render 声明 `numInstances: 1`，Fly 的最小实例数和单卷配置不能保证最多一台，须在获授权创建时明确限制为一台并验收实际副本数。两者均挂载 `1 GB` 持久化磁盘到 `/data`（`PAW_DATA=/data`、`PAW_USAGE=trial`）。因应用采用单机 SQLite WAL，**严禁水平扩展为多实例**，以免产生分叉账本。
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

上线仍需授权。部署前以运行账号检查 PAW_DATA 是独立、绝对、可写的真实挂载目录，权限 0700，设置 PAW_USAGE=trial、PORT 和已获批的标准 HTTPS Origin。运行 node ops/deploy/config.mjs 检查配置。示例域名、路径、尾斜杠、IP、非标准端口和局域网覆盖均会拒绝。这个检查不能证明域名归属、真实挂载、DNS 或证书有效性。

容器入口从同一 Origin 生成主机白名单。只有健康探针可用独立探测 Host，其余路径按域名限制。容器启动会先执行配置检查与 caddy validate。容器端口须与内部 4317 不同，卷须能被 node 用户写入。构建上下文只从干净归档准备，复制白名单 .dockerignore.example。模板仍需实际 Docker 构建、Caddy 解析、真实证书、重启与恢复验收。未验收前勿把本机演练作为已上线凭据。
