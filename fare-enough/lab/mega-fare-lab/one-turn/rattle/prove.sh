#!/usr/bin/env bash
# Uses a bootstrapped upstream Rattle checkout. Does not change it.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
upstream=$(cd "${1:?Pass the bootstrapped anthropics/rattle checkout root}/rattle" && pwd)
test -x "$upstream/build/rattle" || { echo "Missing $upstream/build/rattle" >&2; exit 1; }
command -v bazel >/dev/null
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
cp -r "$here/src" "$here/proofs" "$here/BUILD.bazel" "$upstream/.bazelversion" "$work/"
cd "$work"
python3 - "$upstream" <<'PY'
import sys,json
from pathlib import Path
Path('MODULE.bazel').write_text('bazel_dep(name = "rattle")\nlocal_path_override(module_name = "rattle", path = ' + json.dumps(sys.argv[1]) + ')\n')
PY
bazel build :vend
