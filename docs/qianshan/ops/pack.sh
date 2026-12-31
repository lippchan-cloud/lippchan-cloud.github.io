#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../../.."
out=$(mktemp -d)
mkdir -p "$out/docs/qianshan"
cp -R qianshan "$out/"
cp -R docs/qianshan/{ops,server.mjs,verify.mjs} "$out/docs/qianshan/"
cd "$out"
find docs qianshan -name .DS_Store -delete
find docs qianshan -type f -exec shasum -a 256 {} + > manifest.sha256
COPYFILE_DISABLE=1 tar --no-xattrs -czf release.tgz docs qianshan manifest.sha256
echo "$out/release.tgz"
