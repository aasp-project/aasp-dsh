# Build a local DSH application

From the extracted preview root, use Node 24.22.3, npm 11, DSH 0.3.0-rc.2 and pnpm 11.28.5 with Zod 4.6.6 available. Use a trusted directory. This example creates a separate profile, keeps the source archive clean and starts with the Host alone.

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

Sign in, choose Applications and open Pulse. Verify Start, Turn on and Stop. The example works with the Host alone. The generator refuses existing directories. Choose an unused lowercase slug and avoid collisions with other package names, route paths, application IDs and patch entries. Change the package author, description, version and domain logic before distribution. Keep the license notices and credit the upstream template.

## Registration and authority

1. The dsh.bundle.patch field installs a Cordis entry. The dsh.app field declares the application ID and projection names. The Loader must resolve all declared services before activation.
2. Define a deterministic reducer with defineApplication. Keep state serializable, pass IDs and dates as inputs, and define projections that reveal only the values each view needs.
3. Apply applicationPlugin on the owning fiber. Obtain the registration-bound interface with ctx.agentApp.forApp(app.id). The handle becomes invalid after removal, including when another app registers the same ID.
4. Call launch() to create an instance. Keep the owner grant in the server process. Use read(id, key), observe(id, key, onValue, onEnd) and submit(id, intent) on that application's handles. Dispose with dispose(id, owner). A stale or foreign instance must fail.
5. Register a Web route and check for the authenticated owner. Validate the origin on state-changing requests. Publish a unique native view with publish(title, '/aasp/my-app') and register the returned disposer through ctx.effect. The directory shows counts on each load. Applications without a view can still register.
6. Keep model tools in the scoped Agent context. The Todo example masks inherited tools and verifies its seven definitions before live inference. Review cancellation, persistence and authorization behavior before adding side effects.

The template embeds its own local application adapter. The local lib modules use relative imports. The new Host helpers, catalog counts, UI module and DSH-specific hooks are preview interfaces. The sidebar entry uses the DSH Web client module loader and sidebar.footer.action slot. Revalidate this integration before changing the pinned DSH version.

## Review gates

Test without login and with a non-owner where available. Check same-origin writes, stale grants, two simultaneously running applications, removal followed by reinstallation, restart with existing storage and interrupted model turns. Trusted plugins retain process-level access, so application guards cannot contain malicious code. Do not send owner grants, session credentials or unrelated application data to model providers.
