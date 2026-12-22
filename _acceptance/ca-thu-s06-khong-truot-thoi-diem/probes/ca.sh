#!/usr/bin/env bash
# ca.sh <mẫu tên ca> <số ca> — HT75: chạy tệp ca thử script thu số S06 như E5 của hồ sơ s06-dung-som
# (HOME tạm, node --test trên đúng tệp ấy), rồi đếm theo tổng kết của node. Mẫu rỗng = trọn tệp.
# Đạt khi: node thoát 0, số ca chạy = số ca khai, 0 đỏ, 0 bỏ qua, 0 todo. Không chạm DB, mạng.
set -u
MAU="${1-}"
N="${2:?thiếu số ca}"
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"
TEP="${TEP_CA_THU:-$GOC/scripts/thu-so-s06-run.test.mjs}"
H="$(mktemp -d)"
trap 'rm -rf "$H"' EXIT
echo "node $(node --version) · $(uname -s) · mẫu «${MAU:-<trọn tệp>}» · mong $N ca"
if [ -n "$MAU" ]; then
  HOME="$H" node --test --test-reporter=tap --test-name-pattern="$MAU" "$TEP" > "$H/ra.tap" 2>&1
else
  HOME="$H" node --test --test-reporter=tap "$TEP" > "$H/ra.tap" 2>&1
fi
RC=$?
so() { sed -n "s/^# $1 \([0-9][0-9]*\)$/\1/p" "$H/ra.tap" | tail -1; }
TESTS="$(so tests)"; PASS="$(so pass)"; FAIL="$(so fail)"; SKIP="$(so skipped)"; TODO="$(so todo)"
echo "node thoát $RC · tests ${TESTS:-?} · pass ${PASS:-?} · fail ${FAIL:-?} · skipped ${SKIP:-?} · todo ${TODO:-?}"
grep -E '^ok |^not ok ' "$H/ra.tap" | cut -c1-160
if [ "$RC" = 0 ] && [ "${TESTS:-}" = "$N" ] && [ "${PASS:-}" = "$N" ] && [ "${FAIL:-}" = 0 ] && [ "${SKIP:-}" = 0 ] && [ "${TODO:-}" = 0 ]; then
  echo "CA OK $N/$N"
  exit 0
fi
echo "--- nhật ký node (đỏ, bỏ qua hay lệch số ca) ---"
grep -vE '^ok ' "$H/ra.tap" | head -80
echo "CA LECH: mong $N ca xanh"
exit 1
