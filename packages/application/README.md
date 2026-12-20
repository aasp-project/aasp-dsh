# @aasp/dsh-application

Register an AASP application with the DSH manager · AASP Project · v0.1.1-preview.5

> [Preview files](https://github.com/aasp-project/aasp/releases/tag/preview-0.1.0) · When available, choose `AASP-Public-Preview-0.1.0.zip` under release assets. Verify its SHA-256 before extracting. GitHub’s automatic source ZIP omits the assembled kit.

## Try the local archive

From the verified main ZIP root, use a new shell with Node 24.22.3 and npm 11. This temporary project includes the SDK examples’ dependencies. It uses local archives without registry access.

```sh
set -eu
SDK="$PWD/dist/packages"
work=$(mktemp -d)
cd "$work"
npm init -y
npm pkg set type=module
npm install --offline --no-audit --no-fund --ignore-scripts \
  "$SDK/aasp-core-0.1.1-preview.5.tgz" \
  "$SDK/aasp-application-0.2.0-rc.6.tgz" \
  "$SDK/aasp-client-0.2.0-rc.6.tgz" \
  "$SDK/aasp-memory-host-0.2.0-rc.6.tgz" \
  "$SDK/aasp-hrs-0.1.1-preview.5.tgz" \
  "$SDK/aasp-dsh-application-0.1.1-preview.5.tgz"
node --input-type=module <<'JS'
import { applicationPlugin } from '@aasp/dsh-application'
import { defineApplication } from '@aasp/application'
const app = defineApplication({id:'switch', init:()=>false,
  apply:state=>!state, projections:{ enabled:state=>state }})
const plugin = applicationPlugin(app, {id:app.id, projections:['enabled']})
console.log(plugin.name)
JS
```

Expect `aasp-switch`. This constructs a plugin. In DSH the loader calls `apply` with a context providing `agentApp`. Registration and disposal belong to that context.

## From a package to a running app

Installation makes the code available. Registration tells the host which app it can launch. Creating an instance comes later. This distinction is useful when the application appears in the directory but the running count is zero.

**Verify registration.** With the host loaded, enable the plugin, inspect its directory entry and then disable it in a disposable profile. Check the registration after the owning fiber ends. Keep business data cleanup a separate decision.

Export name, inject and apply from applicationPlugin(app, manifest.dsh.app). The plugin waits for agentApp. Its registration ends with the owning fiber.

Tested with DeepSeek Harness 0.3.0-rc.2 and Node 24. Bring a compatible host. This package excludes the runtime. MIT covers code. CC BY 4.0 covers this README.
