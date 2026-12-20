# 创建本地 DSH 应用

[English](DEVELOPING.md)

从解压后的预览包根目录执行。准备 Node 24.22.3、npm 11、DSH 0.3.0-rc.2、pnpm 11.28.5 和可用的 Zod 4.6.6。下例在可信的临时目录创建独立配置，先安装宿主，再安装 Pulse，不改动原始源码目录。

```sh
root="$PWD"
work=$(mktemp -d)
export DSH_HOME="$work/profile"
mkdir -p "$DSH_HOME"
cd "$work"
dsh --profile web --dump-default-config >/dev/null
dsh plugin --profile web add "file:$root/dist/packages/aasp-dsh-host-0.1.0-preview.16.tgz"
node "$root/sources/aasp-dsh/new-app.mjs" pulse
cd pulse
npm pack --ignore-scripts
dsh plugin --profile web add "file:$PWD/aasp-local-pulse-0.1.0-dev.0.tgz"
dsh --profile web --host 127.0.0.1 --no-open
```

登录后在 Applications 打开 Pulse，依次测试 Start、Turn on 和 Stop。无需 Todo 或 Switch。生成器拒绝写入已有目录。选择未占用的小写短名，避免包名、路由、应用 ID 和补丁条目冲突。分发前更换作者、说明、版本和业务逻辑，保留许可及上游模板署名。

## 注册与权限

1. `dsh.bundle.patch` 安装 Cordis 条目，`dsh.app` 声明应用 ID 和投影名。激活前 Loader 需要解析所有声明的服务。
2. 通过 `defineApplication` 定义确定性状态转换。状态须可序列化，ID 和日期作为输入。每个投影仅返回相应视图需要的字段。
3. 在所属 fiber 上应用 `applicationPlugin`，用 `ctx.agentApp.forApp(app.id)` 获取本次注册的接口。移除后旧句柄失效，即使同名应用重新注册也不能复用。
4. 调用 `launch()` 创建实例。所有者凭据留在服务端。使用 `read(id, key)`、`observe(id, key, onValue, onEnd)` 和 `submit(id, intent)` 操作所属实例。调用 `dispose(id, owner)` 释放。拒绝过期或其他应用的实例。
5. Web 路由检查登录身份，写请求验证来源。用 `publish(title, '/aasp/my-app')` 发布唯一路径，通过 `ctx.effect` 登记清理函数。目录每次载入时显示计数。无视图应用也能注册。
6. 工具仅在所属 Agent 上下文内可用。Todo 在真实推理前屏蔽继承工具、核对七个工具定义。增加副作用前检查取消、持久化和授权。

模板内含本地应用适配器，lib 模块使用相对导入。宿主辅助接口、目录计数、UI 模块和 DSH 钩子均处于预览阶段。侧栏依赖 DSH Web 模块加载器及 `sidebar.footer.action`，更换 DSH 版本前应重新验证。

## 验收

测试未登录及非所有者访问、同源写入、失效授权、双应用并行、移除重装、存储恢复及推理中断。插件拥有进程权限，应用级检查无法隔离恶意插件。不得将所有者凭据、会话信息或无关应用数据发给模型服务商。
