#!/usr/bin/env bash
set -eu
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
if [ -n "${HOST_TGZ:-}" ]; then
  archive=$HOST_TGZ
else
  npm pack ./packages/host --pack-destination "$work" --ignore-scripts --silent
  archive=$(echo "$work"/aasp-dsh-host-*.tgz)
fi
test -f "$archive"
mkdir "$work/types" "$work/runtime"
cp tests/consumer/* "$work/types/"
cd "$work/types"
npm ci --ignore-scripts --no-audit --no-fund
tsc="$PWD/node_modules/.bin/tsc"
cd "$work/runtime"
printf '%s\n' '{"private":true,"type":"module"}' > package.json
npm install --no-save --ignore-scripts --no-audit --no-fund "$archive" "${ZOD_TGZ:-zod@4.6.6}"
node --input-type=module -e "import {name} from '@aasp/dsh-host'; if(name!=='aasp-host') throw Error(name)"
test ! -d node_modules/@deepseek-ai/dsh-llm
cp "$work/types/tsconfig.json" .
printf '%s\n' "import type {} from '@aasp/dsh-host/source'" > index.ts
if "$tsc" -p . > missing.log 2>&1; then exit 1; fi
grep 'source.d.ts.*TS2307.*@deepseek-ai/dsh-llm' missing.log
echo 'PASS runtime without augmentation dependencies and expected TS2307'
cd "$work/types"
npm install --ignore-scripts --no-audit --no-fund --save-exact "$archive"
npm ls --depth=0
"$tsc" -p .
"$tsc" -p . --lib ESNext,DOM
echo 'PASS strict NodeNext, ES2023 + ESNext.Disposable + DOM, ESNext + DOM'
