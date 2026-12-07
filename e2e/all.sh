#!/bin/sh
# Everything heavy, in one turn of the shared lock.
set -e
npx next build
node extension/build.ts
node extension/build.ts test
exec npx playwright test "$@"
