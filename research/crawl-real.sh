#!/bin/bash
cd "$(dirname "$0")/.."
for i in $(seq 1 40); do /usr/bin/lockf -k /tmp/factory-heavy.lock nice -n 5 node research/crawl-real.ts 50; sleep 3; done
