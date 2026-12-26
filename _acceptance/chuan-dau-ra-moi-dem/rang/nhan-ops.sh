#!/usr/bin/env bash
# E10 — nhãn trên bảng «Kiểm chất lượng». Chiều đỏ: cùng bộ ca với tệp nhãn ở commit 1f98ef2bb phải đỏ. Không chạm DB.
set -euo pipefail
R=_acceptance/chuan-dau-ra-moi-dem/rang
chay() { (cd app && env -u NODE_TEST_CONTEXT node --import tsx --test --test-reporter=tap "$1"); }
ra=$(chay tests/dq-chuan-dau-ra-label.test.tsx) || { echo "$ra"; exit 1; }
echo "$ra" | grep -E '^(not )?ok|^# (pass|fail|skipped)'
[ "$(echo "$ra" | grep -c '^ok .*C2-AC-9')" = 4 ] && echo "$ra" | grep -q '^# skipped 0' || { echo "không đủ bốn ca"; exit 1; }
grep -q '^\*\*Chuẩn đầu ra của nguồn\*\*' CONTEXT.md || { echo "CONTEXT.md thiếu thuật ngữ"; exit 1; }
cu=app/src/lib/_c2-nhan-cu.ts; ca=app/tests/_c2-nhan-cu.test.tsx
trap 'rm -f "$cu" "$ca"' EXIT
git show 1f98ef2bb:app/src/lib/dq-labels.ts > "$cu"
sed 's#\.\./src/lib/dq-labels"#../src/lib/_c2-nhan-cu"#' app/tests/dq-chuan-dau-ra-label.test.tsx > "$ca"
grep -q '_c2-nhan-cu"' "$ca"
if do_=$(chay tests/_c2-nhan-cu.test.tsx 2>&1); then echo "chiều đỏ: nhãn cũ vẫn xanh"; exit 1; fi
echo "$do_" | grep -q '^not ok .*C2-AC-9 tên kiểm' && echo "chiều đỏ: nhãn ở 1f98ef2bb đỏ như phải thế"
