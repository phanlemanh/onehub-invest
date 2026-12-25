#!/usr/bin/env bash
# BT4 E3 · AC-3: test bên thu của mười hai bộ ghi, rồi đối chiếu danh sách bộ ghi với mọi chỗ tạo bản thu trong mã.
set -uo pipefail
cd "$(dirname "$0")/../../.."
NK=$(mktemp -t bt4-ben-thu)
trap 'rm -f "$NK"' EXIT
shopt -s nullglob
s06=(pipeline/tests/hop-dong-thu-ghi-s06*.test.mjs)
thu=(collector/src/test/hop-dong-*.test.ts)
if [ ${#s06[@]} -eq 0 ] || [ ${#thu[@]} -eq 0 ]; then echo "chưa có test bên thu: khối thu ${#thu[@]} tệp, S06 ${#s06[@]} tệp"; exit 2; fi
ma=0
(cd collector && npm run build --silent) || { echo "khối thu không biên dịch được"; exit 2; }
dist=(); for f in "${thu[@]}"; do dist+=("dist/test/$(basename "${f%.ts}").js"); done
(cd collector && node --test "${dist[@]}") | tee -a "$NK" || ma=1
(cd pipeline && node --test "${s06[@]#pipeline/}") | tee -a "$NK" || ma=1
node _acceptance/test-hop-dong-hai-phia/rang/bo-ghi.mjs --nhat-ky < "$NK" || ma=1
exit $ma
