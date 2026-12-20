# @aasp/dsh-client

[English](../packages/client/README.md) · AASP Project · v0.1.1-preview.6

在可信进程中使用 DSH 客户端服务和 connect(runtime, manager) 连接本地传输上的原生远程命名空间。保护所有者授权。可选 ./hrs 导出 remoteBinding(runtime)，为嵌入式网关通过 DSH RPC 和 ClientSessions 为每个实例建立私有客户端。服务端保留启动授权。不得让线上调用方传入测试用交付与响应钩子。

使用 DeepSeek Harness 0.3.0-rc.2 和 Node 24 测试。另备兼容宿主，包中不含运行时。代码采用 MIT，说明采用 CC BY 4.0。
