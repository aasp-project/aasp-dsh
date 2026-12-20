# 安装与复现

[English](install.md)

实测 Apple 芯片 macOS、Node 24.22.3、npm 11。另需 Git、tar、curl 与当前平台 esbuild 0.28.1。SDK 指向本地 Core SDK 0.1.1-preview.5 与 Application 0.2.0-rc.6 归档所在目录，ESBUILD 为可执行文件绝对路径。

## 源码检出

从 aasp-dsh 根目录一次安装所有工作区依赖。本地 SDK 无需公开注册。默认从 npm 获取 Zod。

```sh
npm install --ignore-scripts --no-save --package-lock=false --no-audit --no-fund \
  "$SDK/aasp-core-0.1.1-preview.5.tgz" "$SDK/aasp-application-0.2.0-rc.6.tgz" zod@4.6.6
git clone https://github.com/deepseek-ai/deepseek-harness.git ../dsh
git -C ../dsh checkout --detach 3c8592f5417a5cb74e52832ac656260f3a3b58ee
node scripts/build-runtime.mjs ../dsh "$ESBUILD"
node scripts/demo.mjs
npm test
```

在本项目外保留干净的固定上游源码。构建器使用应用启动兼容性检查，直接引入锁定版本的客户端会话服务，将选定原生服务打包为 .runtime/dsh.mjs，仅供测试进程使用。下载五个输入并按上游锁文件验证 SHA-512，拒绝异常来源。生成运行时不得随源码分发。

离线时用本地归档替换 zod@4.6.6，npm 加 --offline，复用原有检出，向 build-runtime.mjs 传入第三个参数指定缓存目录。准备 resolve.exports-2.0.3.tgz、yaml-2.9.0.tgz、zustand-4.5.7.tgz、immer-10.2.0.tgz 和 semver-7.8.5.tgz。

## 会话记录

每次使用空工作区，先装依赖。源码运行器在 node_modules 内建立指向同一会话存储实现的私有链接。遇到冲突安装即停，移动目录或重装后请重新构建。Web CLI 使用自身会话存储。归档排除 .runtime 与 node_modules。无需全局 NODE_PATH。

## 离线导入运行包

空 ESM 项目中将 PACKS 指向本版归档的绝对目录，ZOD_TGZ 指向本地 Zod 4.6.6。应用和客户端绑定均依赖 Core，请一起安装。

```sh
npm install --offline --ignore-scripts --no-audit --no-fund \
  "$PACKS"/aasp-core-*.tgz "$PACKS"/aasp-dsh-application-*.tgz \
  "$PACKS"/aasp-dsh-client-*.tgz "$PACKS"/aasp-dsh-host-*.tgz "$ZOD_TGZ"
```

仅[消息来源声明](../packages/host/README.zh-CN.md)需额外开发包。
