#!/usr/bin/env bash
# pham-vi.sh — px1-ac10-nhan-tin-trai-tinh AC-4: nhánh chỉ đổi tệp test của PX1-AC-10, hồ sơ này và tệp máy sinh; assert lệch
# của ca chính giữ nguyên (không nới). Chạy từ gốc kho: bash _acceptance/px1-ac10-nhan-tin-trai-tinh/probes/pham-vi.sh [--base <ref>]
set -uo pipefail
ROOT=$(cd "$(dirname "$0")/../../.." && pwd); cd "$ROOT"
BASE=origin/main; [ "${1:-}" = "--base" ] && BASE=$2
echo "root $ROOT sha $(git rev-parse HEAD)"
MB=$(git merge-base "$BASE" HEAD)
T=pipeline/scripts/nap-dvhc-cu.test.mjs
loi=0
while read -r f; do
  [ -z "$f" ] && continue
  case "$f" in
    "$T"|_acceptance/px1-ac10-nhan-tin-trai-tinh/*|docs/superpowers/specs/2026-12-01-px1-ac10-nhan-tin-trai-tinh-design.md|docs/superpowers/plans/2026-12-01-px1-ac10-nhan-tin-trai-tinh.md|PRODUCT-MAP.md|LO-TRINH.html) echo "ok $f";;
    *) echo "NGOAI PHAM VI $f"; loi=1;;
  esac
done < <(git diff --name-only "$MB" HEAD; git diff --name-only HEAD)
A='assert.deepEqual(lech.slice(0, 10), [], `PX1-AC-10 lệch ${lech.length}`);'
grep -qF "$A" "$T" && echo "ok assert lech giu nguyen" || { echo "ASSERT LECH DA DOI"; loi=1; }
grep -qF "$A" <(git show "$MB:$T") && echo "ok assert lech co tu truoc" || { echo "ASSERT LECH KHONG CO O GOC"; loi=1; }
grep -qF 'SAN_TIN_S03 = 1500' "$T" && grep -qF 'SAN_TIN_SO_VOI_G = 1300' "$T" && echo "ok san giu nguyen" || { echo "SAN DA DOI"; loi=1; }
[ $loi = 0 ] && echo "PHAM-VI OK"
exit $loi
