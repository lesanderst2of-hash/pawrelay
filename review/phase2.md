# PawRelay v0.3.0 · 第二阶段验收

2026-12-17 · macOS arm64。使用项目内 Playwright Test 1.62.1 运行全新隔离的无头 Chromium 151.0.7922.34 和 WebKit 26.5。测试连接同一份编译产物及临时 HTTP 服务，数据写入内存 SQLite。原生 Chrome 和 Safari 窗口连接超时。以下数据来自真实浏览器引擎，在桌面系统上模拟触控和视口，未使用实体手机。

| 场景 | Chromium | WebKit |
|---|---|---|
| 360×800、390×844、768×1024、1440×1024 建档、编辑、排序、筛选、模型与验证页 | 4/4 | 4/4 |
| 相同四档的两个独立访客、重放、成卡、补齐、退款复开 | 4/4 | 4/4 |
| 键盘支付、分享、Esc 回焦 | 1/1，Tab | 1/1，macOS Option+Tab |
| 发起方使用本列引擎，接收方使用另一引擎，近况与退款同步 | 1/1 | 1/1 |

[浏览器结果](../ops/browser-results.txt) · [测试代码](../ops/ui/browser.spec.mjs) · [Node 35/35](../ops/test-results.txt) · [规则核查](rules.md)

## 发现和处理

- 在 360、390 和 768 px 下复现排行分项标题被截断。360 px 时可用宽度 94 px，最长标题需要约 110–111 px。改为允许换行，数字列保持对齐。通过文档宽度和关键组件滚动宽度检查。
- 两引擎均复现取消分享后焦点丢失。改为在 DOM 移除前关闭原生对话框，并在关闭后将焦点还给发起分享的按钮。通过鼠标与纯键盘回归。
- WebKit 中移除照片后重新编码的整张 PNG 字节不同。改测客图区域的像素平均值，添加后应明显变化，移除后与原值相差小于 1。另验实际下载 PNG 为 800×800，照片操作期间未观察到非 GET 请求。系统级分享菜单、相机权限和真人操作尚未测量。
- 两引擎均跑完 Fig 新建编辑，4→1，纯曝光保持第 1。证据页显示全部 20 例跨语言比对通过。Milo 的净额从 RM52.20 到 RM60.90、RM70，再经退款恢复为 RM60.90。全部是模拟支付。

## 本地实测截图

[手机发现页](../submission/screens/discover-390.png) · [好友补齐页](../submission/screens/relay-360.png) · [评委工作台](../submission/screens/studio-1440.png) · [平板证据页](../submission/screens/evidence-768.png)

## 复现

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm test
pnpm exec playwright install --only-shell chromium webkit
pnpm test:browser
python3 ml/tests/verify_report.py
```

真实试用、部署账单与正式参赛材料仍未完成。旧版验收记录保留用于追溯。
