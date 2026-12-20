# Install and reproduce

Use Node 24, npm 11, Git, tar, curl and an esbuild 0.28.1 executable for your platform. The tested host was macOS on Apple Silicon. Provide the local tarballs for Core SDK 0.1.1-preview.5 and Application 0.2.0-rc.6. Set SDK to the folder containing them. Set ESBUILD to the absolute executable path.

## Source checkout

From the aasp-dsh source directory, install workspace dependencies in one operation. The local SDK names do not require public registry registration. Zod is downloaded from npm unless you provide the corresponding local archive.

```sh
npm install --ignore-scripts --no-save --package-lock=false --no-audit --no-fund \
  "$SDK/aasp-core-0.1.1-preview.5.tgz" "$SDK/aasp-application-0.2.0-rc.6.tgz" zod@4.6.6
git clone https://github.com/deepseek-ai/deepseek-harness.git ../dsh
git -C ../dsh checkout --detach 3c8592f5417a5cb74e52832ac656260f3a3b58ee
node scripts/build-runtime.mjs ../dsh "$ESBUILD"
node scripts/demo.mjs
npm test
```

The build expects a clean upstream working tree. It bundles selected native services for this test process into .runtime/dsh.mjs. It uses the application boot compatibility preflight and directly imports the client session service at the pinned revision. It downloads five build inputs and verifies their SHA-512 values against the upstream lockfile. It rejects unexpected input locations. Keep the checkout outside this project. Never distribute the generated runtime with these source packages.

For an offline build, replace zod@4.6.6 with its local tarball, pass --offline to npm, supply an existing DSH checkout and pass a third argument to build-runtime.mjs pointing at the archive cache. Provide resolve.exports-2.0.3.tgz, yaml-2.9.0.tgz, zustand-4.5.7.tgz, immer-10.2.0.tgz and semver-7.8.5.tgz.


## Session records

Use an empty workspace for each build. Install dependencies before running the builder. The source runner creates a private link under node_modules to the same session-store implementation as the bundle. A conflicting installation stops the build. Rebuild after moving the workspace or reinstalling packages. The Web CLI uses its own session store. Keep .runtime and node_modules out of archives. No global NODE_PATH is required.

## 本地源码测试

使用 Node 24.22.3、npm 11、Git、tar、esbuild 0.28.1 和上述固定提交，在全新目录先安装依赖，再构建及执行演示与测试。离线时在同一次 npm install 中指定 Core SDK、Application SDK 和 Zod 三个归档，并将五个构建归档所在目录作为第三个参数。源码入口会建立仅供本地测试的会话记录链接，移动目录或重装后请重新构建。已安装的 DSH CLI 使用自身的会话存储。

## Import the runtime packages offline

In an empty ESM project, set PACKS to the absolute directory containing the preview archives and ZOD_TGZ to a local Zod 4.6.6 archive. Both application and client bindings depend on Core. Include it in the same installation.

```sh
npm install --offline --ignore-scripts --no-audit --no-fund \
  "$PACKS"/aasp-core-*.tgz "$PACKS"/aasp-dsh-application-*.tgz \
  "$PACKS"/aasp-dsh-client-*.tgz "$PACKS"/aasp-dsh-host-*.tgz "$ZOD_TGZ"
```

Only consumers of the optional [message source declaration](../packages/host/README.md) need the additional development packages.

在空 ESM 项目中，将 PACKS 指向仅包含本版归档的绝对目录，ZOD_TGZ 指向 Zod 4.6.6 归档。应用与客户端绑定均依赖 Core，离线安装时请一起指定。仅使用[消息来源类型扩展](../packages/host/README.zh-CN.md)时才需补装开发依赖。

[完整中文说明](install.zh-CN.md)
