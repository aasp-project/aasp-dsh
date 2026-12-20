# AASP Host for DSH Web

AASP Project · 0.1.0-preview.16 · [中文](README.zh-CN.md)

> [Preview files](https://github.com/aasp-project/aasp/releases/tag/preview-0.1.0) · When available, choose `AASP-Public-Preview-0.1.0.zip` under release assets. Verify its SHA-256 before extracting. GitHub’s automatic source ZIP omits the assembled kit.

## Start with a clean directory

Use DSH 0.3.0-rc.2, Node 24.22.3, pnpm 11.28.5 and Zod 4.6.6. From the verified main ZIP root, use a fresh profile for trusted local plugins.

```sh
PACKS="$PWD/dist/packages"
DSH_HOME=$(mktemp -d) || exit 1
export DSH_HOME
dsh --profile web --dump-default-config >/dev/null
dsh plugin --profile web add "file:$PACKS/aasp-dsh-host-0.1.0-preview.16.tgz"
dsh --profile web --host 127.0.0.1 --no-open
```

Open the private link. An empty Applications directory is expected. Stop with Ctrl+C. Add Switch separately in the same profile and restart to see the application. [Switch walkthrough](https://github.com/aasp-project/aasp-dsh).

## Why is my new directory empty?

The host supplies the Applications entry and the manager that receives registrations. Install Switch in the same Web profile to add a small app. Start it and compare the running count before and after stopping it.

If the directory itself is missing, check the signed-in owner session and the host installation. If the directory opens but an app is missing, inspect the application plugin and profile first.

Install this package once per local Web profile. It provides agentApp, an owner-only directory at /aasp and the read-only listing at /aasp/apps.json. A clean installation shows no applications. Install individual application bundles separately. Open the CLI login link and choose Applications in the DSH sidebar. The direct route is /aasp. Refresh for current instance counts.

Requires DSH 0.3.0-rc.2 and Zod 4.6.6. The native Loader activates the Host after agents, agentLoop and sessionProjections. The directory additionally consumes webServer. Uninstall other providers of agentApp before adding this package. Never run two writers on the same home.

Applications run as trusted in-process code. Keep the profile local. Applications are responsible for their own storage, UI, credentials and operation policy. The directory only accepts `/aasp/<slug>` paths in this preview. The Web profile must supply the sidebar and slots modules. All same-origin plugins remain trusted code.

Code MIT · Documentation CC BY 4.0 · See DISTRIBUTION.md.

TypeScript consumers can import the source augmentation with `import type {} from "@aasp/dsh-host/source"`. The optional third argument to agentApp.register is an array of ProjectionSpec objects. Every public key needs a wire view. Extra specifications without wire remain internal.

## Sessions in the local demo

Use a fresh DSH Web profile. The delivery kit disables the optional projection cache only in the private profile it creates. This trades cached session summaries for lower retained memory. Stored logs and application snapshots remain separate. Manual plugin installation leaves DSH settings unchanged.

The binding uses the experimental plugin record API in DSH 0.3.0-rc.2. The DSH CLI must resolve its own matching session store. AASP projections can be rebuilt from these records with the app installed. Other readers can skip them. Use application snapshots for durable recovery. A DSH format migration may drop plugin records. This release does not rewrite old logs with unrecognized required events.

## Optional TypeScript message source

Install these development dependencies only in ESM projects that extend DSH message sources. The host runtime depends directly on Zod alone. The generic SDK works without DSH.

```sh
npm install --save-dev --save-exact typescript@6.0.3 @deepseek-ai/dsh-llm@0.3.0-rc.2 @deepseek-ai/dsh-attachment@0.3.0-rc.2 @deepseek-ai/dsh-package-manifest@0.3.0-rc.2
```

```ts
import type {} from '@aasp/dsh-host/source'
import type { MessageSourceMap } from '@deepseek-ai/dsh-llm'
type AppIntent = MessageSourceMap['agent-app-intent']
```

Use strict NodeNext with noEmit and skipLibCheck set to false. Include ES2023, ESNext.Disposable and DOM for Disposable, AbortSignal and URL. For TS2307, check that the consuming project includes all three DSH packages above. Import @aasp/dsh-host at runtime. The /source entry is type-only.
