# @aasp/dsh-client

AASP DSH client binding and local transport · AASP Project · v0.1.1-preview.6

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
  "$SDK/aasp-dsh-client-0.1.1-preview.6.tgz"
node --input-type=module <<'JS'
import { connect } from '@aasp/dsh-client'
async function openAndClose(runtime, host) {
  const session = await connect(runtime, host)
  try { return typeof session.attach }
  finally { await session.close() }
}
console.log(typeof connect)
JS
```

Expect `function`. This smoke check imports the adapter only. Call `openAndClose` from a trusted DSH runtime with a configured host. It creates a session without grants and closes it. See the [runtime exercise](https://github.com/aasp-project/aasp-dsh/blob/main/scripts/demo.mjs).

## Connect the right view

A directory entry identifies an application. A handle identifies one running instance. If two views should share a task, connect them to the same authorized instance and read the same named projection.

**Debugging a mismatch.** Check the active DSH profile, instance and projection in that order. Do not paste an owner grant into a report. Reproduce with synthetic tasks and describe which view observed the update.

Call connect(runtime, manager) in a trusted process with DSH client services. The connection uses the native remote namespace over a local transport. Keep owner grants private.

Tested with DeepSeek Harness 0.3.0-rc.2 and Node 24. Bring a compatible host. This package excludes the runtime. MIT covers code. CC BY 4.0 covers this README.

The optional ./hrs export provides remoteBinding(runtime) for trusted in-process HRS gateways. It uses DSH RPC commands and ClientSessions, with a private client per instance. The server retains the launch grant. Test-only control delivery and response hooks must never be supplied by a caller on the wire.
