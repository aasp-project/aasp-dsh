<picture>
  <source media="(prefers-color-scheme: dark)" srcset="brand/aasp-lockup-dark.svg">
  <img src="brand/aasp-lockup-light.svg" width="112" alt="AASP">
</picture>

# Host for DSH Web

DSH 0.3.0-rc.2 · AASP Project · [中文](README.zh-CN.md)

npm · [@aasp/dsh-host](https://www.npmjs.com/package/@aasp/dsh-host) · [@aasp/dsh-application](https://www.npmjs.com/package/@aasp/dsh-application) · [@aasp/dsh-client](https://www.npmjs.com/package/@aasp/dsh-client)

Both `@preview` and `@latest` currently select preview builds.

What survives a refresh? Install the host and the tiny Switch application to see how DSH Web separates a browser view from a running AASP instance.

![Switch is on. Refresh preserves the light, while stopping resets it.](brand/switch.png)

[See the workflow](https://github.com/aasp-project/aasp/blob/main/docs/tour.md)

> [Preview files](https://github.com/aasp-project/aasp/releases/tag/preview-0.1.0) · Choose `AASP-Public-Preview-0.1.0.zip` under release assets. Verify its SHA-256 before extracting. GitHub’s automatic source ZIP omits the assembled kit.

The **Project Atlas** interview room light is a simulated Switch. Start it, turn it on and refresh to check that the same instance is still running.

The three DSH runtime entry points are JavaScript. They do not ship root TypeScript declarations in this preview. The optional `@aasp/dsh-host/source` augmentation covers a separate type integration.

## A switch you can open twice

Start [Switch](switch/README.md), turn it on and open a second browser view in the same signed-in owner session. Both views read the same switch. Refresh one. The other still has a live application to talk to.

Now stop Switch and start it again. The new instance begins **off**. A saved Todo workspace can behave differently because the application has its own storage policy.

### How Switch reaches the host

DSH Web supplies the browser session. Follow a switch request through the DSH host adapter to the running Switch instance. Refreshing the browser replaces the view. Check which instance it attaches to before interpreting the value.

[Explore the AASP architecture](https://github.com/aasp-project/aasp/blob/main/brand/overview.svg)

## Which piece do you need?

- **Run an application.** Install the host in the intended Web profile, then add the application bundle. An empty directory immediately after host installation is expected.
- **Write a plugin.** Follow [the Pulse walkthrough](DEVELOPING.md). Check registration before debugging the browser view.
- **Connect a client.** Read [the client binding](packages/client/README.md). Keep owner access private and validate the target instance before sending an intent.

## Find the application directory

On first launch, read the DSH Web **Preview Notice** if it appears. Select **Continue** before opening **Applications** in the sidebar. The notice blocks clicks even when the sidebar is visible. If a provider setup prompt appears, choose **Configure later** for the offline demo.

Choose **Applications** in the DSH Web sidebar to see registered applications and running instance counts. Switch starts and stops on demand. Todo opens a saved workspace or creates one. The directory and both apps use the signed-in DSH Web owner session. No separate Todo browser server is needed.

| Archive | Version | Purpose |
|---|---|---|
| [@aasp/dsh-host](packages/host/README.md) | 0.1.0-preview.16 | Host services, sidebar entry and owner directory |
| [@aasp/dsh-example-switch](switch/README.md) | 0.1.1-preview.11 | Small native Web application and template |
| @aasp/dsh-todo-app (separate aasp-todo repository) | 0.1.0-rc.19 | Persistent Todo with an internal HRS gateway |
| @aasp/dsh-research-workspace (aasp-research-workspace repository) | 0.1.0-rc.16 | Research Workspace with managed accounts via the delivery kit |

## Repository boundaries

packages/host owns the Web directory and agentApp. The adapters in packages/application and packages/client target Core SDK 0.1.1-preview.5. Run the [local demo](docs/install.md) with the two minimal fixtures under examples. The Todo fixture uses the same application ID as the standalone app. Never load both together. Switch is the reusable application template. Only the optional [live exercise](docs/live.md) contacts a provider during testing.

## Run Switch from the assembled ZIP

Start at the extracted main root. Install only trusted plugins. They share the local process and Web origin. Use DSH CLI 0.3.0-rc.2, standalone Node 24.22.3, pnpm 11.28.5, OpenSSL and registry or cache access to Zod 4.6.6. Keep the private URL and temporary home private. Stop with Ctrl+C.

For a clone, follow the [source build](docs/install.md) for the minimal examples. The full Todo package comes from the main ZIP. Do not load both Todo implementations together. For managed Research accounts use the delivery kit.

```sh
PACKS="$PWD/dist/packages"
test -d "$PACKS" || exit 1
DSH_HOME=$(mktemp -d) || exit 1
export DSH_HOME
dsh --version
dsh --profile web --dump-default-config >/dev/null
dsh plugin --profile web add "file:$PACKS/aasp-dsh-host-0.1.0-preview.16.tgz"
dsh plugin --profile web add "file:$PACKS/aasp-dsh-example-switch-0.1.1-preview.11.tgz"
# Optional full Todo
# dsh plugin --profile web add "file:$PACKS/aasp-dsh-todo-app-0.1.0-rc.19.tgz"
dsh --profile web --dump-config
dsh --profile web --host 127.0.0.1 --no-open
```

Either app can be omitted. Open the private login link printed by DSH. Select **Applications** or visit /aasp on the same origin. Refresh the directory to see updated counts. The **DSH Web** link returns to the main interface.

- **Switch** starts with no instance. Choose Start, Turn on and Stop. A new instance starts off.
- **Todo** opens in English. Select **中文** to change language. Choose **Second view ↗** (协作窗口 ↗) to edit the same list as the signed-in owner. Change the task there and check the pending suggestion in the first view. A second view does not delegate account access. Todo app 0.1.0-rc.15 ships with DSH binding 0.1.0-rc.19.

## Boundaries

Use trusted plugins and trusted local processes. DSH Web checks the owner for the sidebar destination, Switch and Todo. App writes require same-origin browser requests. An internal HTTPS gateway uses a random loopback port and a private in-memory bearer. Model credentials stay in the server process. Workspace files and DSH session history may contain plaintext. Application scoping helps prevent accidental cross-app calls. Plugins still share a process and Web origin. No multi-user tenancy, desktop integration, public registry or marketplace support is claimed.

Code MIT · Documentation CC BY 4.0 · See each package's license and distribution files.

## HRS integration

The [client package](packages/client/README.md) provides an optional remoteBinding factory for embedded HRS gateways. Pair @aasp/dsh-client 0.1.1-preview.6 with Todo 0.1.0-rc.15. The Host package uses 0.1.0-preview.16. Ordinary Web use continues through the native application service.

[Build an app](DEVELOPING.md) · [Build and test](docs/install.md) · [Explore the portable SDK](https://github.com/aasp-project/aasp-sdk-typescript) · [Feedback](https://github.com/aasp-project/aasp/blob/main/docs/feedback.md)

## Sessions in the local demo

Use a fresh DSH Web profile. The delivery kit disables the optional projection cache only in the private profile it creates. This trades cached session summaries for lower retained memory. Stored logs and application snapshots remain separate. Manual plugin installation leaves DSH settings unchanged.

The binding uses the experimental plugin record API in DSH 0.3.0-rc.2. The DSH CLI must resolve its own matching session store. AASP projections can be rebuilt from these records with the app installed. Other readers can skip them. Use application snapshots for durable recovery. A DSH format migration may drop plugin records. This release does not rewrite old logs with unrecognized required events.

## Consumer check

Run `bash ci.sh` at the repository root. Optionally set HOST_TGZ to the absolute archive path. [Type setup](packages/host/README.md) · [Strict configuration](tests/consumer/tsconfig.json) · [Assertions](tests/consumer/index.ts)

---


Code · [MIT](https://github.com/aasp-project/aasp/blob/main/LICENSES/MIT.txt)　Documentation · [CC BY 4.0](https://github.com/aasp-project/aasp/blob/main/LICENSES/CC-BY-4.0.txt)
