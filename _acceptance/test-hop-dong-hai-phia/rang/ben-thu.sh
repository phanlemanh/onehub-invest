#!/usr/bin/env bash
# BT4 E3 · AC-3: test bên thu của mười hai bộ ghi, rồi đối chiếu danh sách bộ ghi với mọi chỗ tạo bản thu trong mã.
set -uo pipefail
cd "$(dirname "$0")/../../.."
NK=$(mktemp -t bt4-ben-thu)
NHA=$(mktemp -d -t bt4-nha)
trap 'rm -rf "$NK" "$NHA"' EXIT
# Test bên thu không cần DB hay phiên: cổng đóng và thư mục nhà trống, để một ca lỡ gọi thì đỏ chứ không chạm DB máy thu.
thuan() { env DATABASE_URL=postgres://khong:khong@127.0.0.1:1/khong_noi HOME="$NHA" node --test "$@"; }
shopt -s nullglob
s06=(pipeline/tests/hop-dong-thu-ghi-s06*.test.mjs)
thu=(collector/src/test/hop-dong-*.test.ts)
if [ ${#thu[@]} -gt 0 ]; then thu+=(collector/src/test/s01-hop-dong-thu.test.ts); fi # ca S01 nối mẫu với bộ lập lịch thật
if [ ${#s06[@]} -eq 0 ] || [ ${#thu[@]} -eq 0 ]; then echo "chưa có test bên thu: khối thu ${#thu[@]} tệp, S06 ${#s06[@]} tệp"; exit 2; fi
ma=0
(cd collector && npm run build --silent) || { echo "khối thu không biên dịch được"; exit 2; }
dist=(); for f in "${thu[@]}"; do dist+=("dist/test/$(basename "${f%.ts}").js"); done
(cd collector && thuan "${dist[@]}") | tee -a "$NK" || ma=1
(cd pipeline && thuan "${s06[@]#pipeline/}") | tee -a "$NK" || ma=1
node _acceptance/test-hop-dong-hai-phia/rang/bo-ghi.mjs --nhat-ky < "$NK" || ma=1
exit $ma
