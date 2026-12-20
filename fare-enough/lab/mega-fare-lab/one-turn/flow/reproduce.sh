#!/bin/sh
set -eu
cd "$(dirname "$0")"
node search.mjs
node check.mjs
node width.mjs
node bulk.mjs
node open.mjs
node transfer.mjs
python3 outlet.py
python3 mount.py --out mount.json
node verify.mjs
