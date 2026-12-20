# @aasp/dsh-example-counter

**Archive only.** Use the local file under `dist/packages` in the main ZIP. This example is outside the npm release set.

Counter application plugin for DSH · AASP Project · v0.1.1-rc.6

## Compare the total with the last action

Read `count` before submitting an increment. Send 3 and then 2 to the same instance. The total should increase by 5, while `last` describes only the most recent operation.

Open another view on that instance and compare both readings. This small exercise separates a projection of accumulated state from a description of one action.

Load after @aasp/dsh-host. Launch counter and submit increment with a safe integer payload. Read count and last.

Tested with DeepSeek Harness 0.3.0-rc.2 and Node 24. Bring a compatible host. This package excludes the runtime. MIT covers code. CC BY 4.0 covers this README.
