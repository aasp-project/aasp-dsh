# DSH Web 的 AASP 宿主插件

AASP Project · 0.1.0-preview.16 · [English](README.md)

> [预览文件](https://github.com/aasp-project/aasp/releases/tag/preview-0.1.0) · 发布后请从发行附件选择 `AASP-Public-Preview-0.1.0.zip`，核验 SHA-256 后解压。GitHub 自动生成的源码 ZIP 不含完整交付工具。

## 从空目录开始

在可信本机准备 DSH 0.3.0-rc.2、Node 24.22.3、pnpm 11.28.5 和 Zod 4.6.6，从已核验的主包根目录运行。

```sh
PACKS="$PWD/dist/packages"
DSH_HOME=$(mktemp -d) || exit 1
export DSH_HOME
dsh --profile web --dump-default-config >/dev/null
dsh plugin --profile web add "file:$PACKS/aasp-dsh-host-0.1.0-preview.16.tgz"
dsh --profile web --host 127.0.0.1 --no-open
```

打开私有链接，Applications 应为空。按 Ctrl+C 停机，在同一配置安装 Switch 后重启即可看到应用。

## 为什么刚安装后的目录是空的？

宿主提供 Applications 入口和接受应用注册的管理器。在同一个 Web 配置中安装 Switch，然后启动应用，对照停止前后的运行实例数量。

找不到目录入口时，先核对所有者会话和宿主安装情况。如果能打开目录却找不到应用，优先检查应用插件和所在配置。

每份本地 DSH Web 配置只装一次。插件提供 agentApp、仅所有者可访问的 /aasp 目录和只读 /aasp/apps.json。新目录为空，应用包单独安装。使用 CLI 登录链接，从侧栏 Applications 或 /aasp 进入，刷新查看实例数量。

依赖 DSH 0.3.0-rc.2 和 Zod 4.6.6。原生 Loader 在 agents、agentLoop 和 sessionProjections 就绪后激活宿主，目录还需要 webServer。先卸载其他 agentApp 提供方。同一数据目录禁止多个写入者。

配置保留在本机。应用和同源插件都是受信任的进程内代码。应用自行管理存储、界面、凭据和操作策略。仅接受 /aasp/&lt;slug&gt; 路径，Web 配置需提供侧栏与 slots 模块。

代码 MIT，文档 CC BY 4.0，见 [DISTRIBUTION.md](DISTRIBUTION.md)。使用 `import type {} from "@aasp/dsh-host/source"` 导入类型扩展。agentApp.register 第三个参数可传入 ProjectionSpec 数组。每个公开投影须有 wire 视图，其余无 wire 的定义只在内部可见。

## 本地演示会话

请使用全新的 DSH Web 配置。交付工具仅在新建的专用配置中关闭可选投影缓存，减少常驻内存，代价是失去缓存摘要。手动安装插件不会修改 DSH 设置。绑定依赖 DSH 0.3.0-rc.2 CLI 可解析的同版会话存储和实验性插件记录接口。应用可从新记录重算投影，格式迁移可能丢弃插件记录。持久恢复以业务快照为准。旧日志不自动改写。

## 可选的 TypeScript 消息来源扩展

只在需要扩展 DSH 消息来源的 ESM 项目中安装以下开发依赖。宿主运行时只直接依赖 Zod，通用 SDK 不需要 DSH。

```sh
npm install --save-dev --save-exact typescript@6.0.3 @deepseek-ai/dsh-llm@0.3.0-rc.2 @deepseek-ai/dsh-attachment@0.3.0-rc.2 @deepseek-ai/dsh-package-manifest@0.3.0-rc.2
```

```ts
import type {} from '@aasp/dsh-host/source'
import type { MessageSourceMap } from '@deepseek-ai/dsh-llm'
type AppIntent = MessageSourceMap['agent-app-intent']
```

使用 strict、NodeNext、noEmit，保持 skipLibCheck 为 false。ES2023 配合 ESNext.Disposable 和 DOM 提供 Disposable、AbortSignal 与 URL 类型。遇到 TS2307 时，先确认已在消费端安装上述三项 DSH 开发依赖。运行时导入使用 @aasp/dsh-host，/source 仅用于类型。
