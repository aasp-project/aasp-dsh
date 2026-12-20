# @aasp/dsh-example-todo

**Archive only.** Use the local file under `dist/packages` in the main ZIP. This example is outside the npm release set.

Shared task list plugin for DSH · AASP Project · v0.1.1-rc.6

## Reproduce a stale edit

Create a task and let two clients read it. Rename it in the first client. Ask the second to complete the old version. Inspect the rejection and read the latest title before deciding whether the task is actually done.

This compact plugin concentrates on `add`, `rename` and `complete`. For proposal review and the full application UI, see the separate AASP Todo repository.

Load after @aasp/dsh-host. Launch todo and read items. Supported intents are add, rename and complete. Include the task version for updates.

Tested with DeepSeek Harness 0.3.0-rc.2 and Node 24. Bring a compatible host. This package excludes the runtime. MIT covers code. CC BY 4.0 covers this README.
