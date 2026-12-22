<picture>
  <source media="(prefers-color-scheme: dark)" srcset="brand/aasp-lockup-dark.svg">
  <img src="brand/aasp-lockup-light.svg" width="112" alt="AASP">
</picture>

# DSH Web 宿主

[English](README.md) · AASP Project

npm · [@aasp/dsh-host](https://www.npmjs.com/package/@aasp/dsh-host) · [@aasp/dsh-application](https://www.npmjs.com/package/@aasp/dsh-application) · [@aasp/dsh-client](https://www.npmjs.com/package/@aasp/dsh-client)

目前 `@preview` 和 `@latest` 均指向预览版。

刷新页面后，开关还亮着吗？安装宿主和小型应用 Switch，就能看清 DSH Web 中的浏览器视图和运行实例各自何时结束。

![开关已点亮。刷新保留灯的状态，停止后重置。](brand/switch.png)

[查看演示](https://github.com/aasp-project/aasp/blob/main/docs/tour.zh-CN.md) · [生成 Pulse](DEVELOPING.zh-CN.md)

> [预览文件](https://github.com/aasp-project/aasp/releases/tag/preview-0.1.0) · 请从发行附件选择 `AASP-Public-Preview-0.1.0.zip`，核验 SHA-256 后解压。GitHub 自动生成的源码 ZIP 不含完整交付工具。

**Project Atlas** 的访谈室灯是模拟开关。启动、点亮并刷新，检查同一实例是否仍在运行。

三个 DSH 运行时主入口采用 JavaScript，本预览版未随主入口提供 TypeScript 声明。可选的 `@aasp/dsh-host/source` 类型扩展仅用于单独的类型集成。

## 在两个窗口里操作同一个开关

启动 [Switch](switch/README.zh-CN.md)，打开开关，在同一所有者会话内再开一个视图。两个窗口读取同一只开关。刷新其中一个窗口，另一个仍可与运行中的应用交互。

现在停止 Switch 再重新启动。新实例的开关默认为**关闭**。保存过的 Todo 工作区可能有不同表现，数据保留方式由应用决定。

### 开关请求如何到达宿主

DSH Web 提供浏览器会话。一次开关请求经 DSH 宿主适配器到达运行中的 Switch 实例。刷新会替换视图，判断开关值之前先核对视图重新附着到了哪个实例。

[查看 AASP 技术架构总览](https://github.com/aasp-project/aasp/blob/main/brand/overview.zh-CN.svg)

## 你需要哪一部分？

- **运行应用。** 在目标 Web 配置中先安装宿主，再安装应用包。刚装完宿主时目录为空是正常现象。
- **编写插件。** 按 [Pulse 实践](DEVELOPING.zh-CN.md)操作。先确认注册成功，再排查浏览器视图。
- **连接客户端。** 阅读[客户端绑定](docs/packages-client.zh-CN.md)。保管好所有者权限，提交意图前核对目标实例。

## 从主包运行 Switch

从主包解压根目录执行。插件共用本机进程和网页源，只安装可信插件。准备 DSH CLI 0.3.0-rc.2、独立 Node 24.22.3、pnpm 11.28.5、OpenSSL 和可从缓存或注册表取得的 Zod 4.6.6。保管好启动链接和临时目录。按 Ctrl+C 停机。

源码仓按[源码构建](docs/install.zh-CN.md)运行最小示例。完整 Todo 由主包提供，不能与同 ID 的示例一起加载。Research 账号请通过交付工具管理。

```sh
PACKS="$PWD/dist/packages"
test -d "$PACKS" || exit 1
DSH_HOME=$(mktemp -d) || exit 1
export DSH_HOME
dsh --version
dsh --profile web --dump-default-config >/dev/null
dsh plugin --profile web add "file:$PACKS/aasp-dsh-host-0.1.0-preview.16.tgz"
dsh plugin --profile web add "file:$PACKS/aasp-dsh-example-switch-0.1.1-preview.11.tgz"
# 可选的完整 Todo
# dsh plugin --profile web add "file:$PACKS/aasp-dsh-todo-app-0.1.0-rc.19.tgz"
dsh --profile web --dump-config
dsh --profile web --host 127.0.0.1 --no-open
```

打开终端提供的私有链接，选择 Applications 或同源 /aasp。刷新可更新计数。Switch 首次没有实例，依次尝试 Start、Turn on 和 Stop，再启动应为关闭状态。

首次打开 DSH Web 时，如果显示「预览版说明」，阅读后点击「继续」，再从侧栏进入 Applications。弹窗未关闭时，侧栏虽然可见，仍无法点击。如果出现官方模型配置提示，本地离线体验可选择「稍后配置」。

[构建与测试](docs/install.zh-CN.md)使用两个最小示例。examples/todo 与独立应用共用 ID，只用于测试，不能同时加载。参阅[应用开发说明](DEVELOPING.zh-CN.md)。插件共享进程和来源，仅用于可信本机环境。默认离线，启用真实模型前请核实数据权限与费用。

代码 MIT，文档 CC BY 4.0。详见 [DISTRIBUTION.md](DISTRIBUTION.md)。

嵌入式 HRS 网关可使用 @aasp/dsh-client 0.1.1-preview.6 的 remoteBinding，配合 Todo 0.1.0-rc.15。Host 包版本为 0.1.0-preview.16，Web 插件默认使用原生接口。

[了解通用 SDK](https://github.com/aasp-project/aasp-sdk-typescript) · [反馈](https://github.com/aasp-project/aasp/blob/main/docs/feedback.zh-CN.md)

## 本地演示会话

请使用全新的 DSH Web 配置。交付工具仅在新建的专用配置中关闭可选投影缓存，减少常驻内存，代价是失去缓存摘要。手动安装插件不会修改 DSH 设置。绑定依赖 DSH 0.3.0-rc.2 CLI 可解析的同版会话存储和实验性插件记录接口。应用可从新记录重算投影，格式迁移可能丢弃插件记录。持久恢复以业务快照为准。旧日志不自动改写。

## 消费端验证

在仓库根运行 `bash ci.sh`。可设置 HOST_TGZ 指向已构建归档的绝对路径。[类型接入](packages/host/README.zh-CN.md) · [严格配置](tests/consumer/tsconfig.json) · [断言](tests/consumer/index.ts)

Todo 默认英文，点「中文」切换。用「Second view ↗」（协作窗口 ↗）打开同一所有者的第二个视图。修改任务后回到第一个视图核对提议。此操作不会向其他账号授权。

## 接入与隔离边界

插件仅适用于可信本机进程。DSH Web 核对侧栏入口、Switch 和 Todo 的所有者，浏览器写入要求同源。内部 HTTPS 网关使用随机回环端口和内存令牌，模型密钥保留在服务进程。工作区和会话可能明文存储。插件共享进程和网页源，不能据此承诺多租户隔离。没有桌面集成、公共注册表或市场支持。

## 分包说明

- [@aasp/dsh-example-counter](docs/examples-counter.zh-CN.md)
- [@aasp/dsh-example-todo](docs/examples-todo.zh-CN.md)
- [@aasp/dsh-application](docs/packages-application.zh-CN.md)
- [@aasp/dsh-client](docs/packages-client.zh-CN.md)

---


代码 · [MIT](https://github.com/aasp-project/aasp/blob/main/LICENSES/MIT.txt)　文档 · [CC BY 4.0](https://github.com/aasp-project/aasp/blob/main/LICENSES/CC-BY-4.0.txt)
