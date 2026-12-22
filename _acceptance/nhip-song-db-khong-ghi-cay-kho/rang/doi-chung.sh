#!/usr/bin/env bash
# E2 / AC-2 (HT68) — bản đối chứng 2de2ce5e vẫn chạy và vẫn đỏ đúng chỗ: sáu ca của scripts/nhip-song-db.test.mjs xanh,
# 0 đỏ, 0 bỏ qua; bản phá (thư mục tạm thiếu liên kết scripts/lib) làm hook `before` đỏ với thông điệp ghim. Cần DB lượt.
set -uo pipefail
goc="$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"
cd "$goc"
[[ -n "${DATABASE_URL:-}" ]] || { echo "LỆCH AC-2: thiếu DATABASE_URL — chạy qua db/db-thu.sh <tên> --chay" >&2; exit 2; }

TMPD="$(mktemp -d)"
PHA_TEP="scripts/.ht68-pha-$$.test.mjs"
trap 'rm -rf "$TMPD"; rm -f "$goc/$PHA_TEP"' EXIT
loi=0

# Vế một — bản đang chấm: đếm từ TAP.
node --test --test-concurrency=1 --test-reporter=tap scripts/nhip-song-db.test.mjs > "$TMPD/tap.txt" 2>&1
rc=$?
ok="$(grep -cE '^ok [0-9]+ - VH2-AC-' "$TMPD/tap.txt" || true)"
skip="$(grep -cE '^ok [0-9]+ - VH2-AC-.*# SKIP' "$TMPD/tap.txt" || true)"
notok="$(grep -cE '^not ok [0-9]+ - ' "$TMPD/tap.txt" || true)"
xanh=$((ok - skip))
grep -E '^(not )?ok [0-9]+ - ' "$TMPD/tap.txt"
echo "bản đang chấm: thoát $rc · $xanh ca xanh · $skip bỏ qua · $notok đỏ"
if [[ "$rc" != 0 || "$xanh" -ne 6 || "$skip" -ne 0 || "$notok" -ne 0 ]]; then
  grep -vE '^\s+(duration_ms|type):' "$TMPD/tap.txt" | tail -60
  echo "LỆCH AC-2: cần đúng 6 ca xanh, 0 bỏ qua, 0 đỏ" >&2; loi=1
fi

# Vế hai — bản phá: gỡ dòng nối scripts/lib của thư mục đối chứng tạm; bản cũ không import được lib, stdout rỗng.
GHIM='symlinkSync(path.join(GOC, "scripts/lib"), path.join(g, "scripts/lib"));'
grep -vF "$GHIM" scripts/nhip-song-db.test.mjs > "$PHA_TEP"
if cmp -s scripts/nhip-song-db.test.mjs "$PHA_TEP"; then
  echo "LỆCH AC-2: không phá được — không thấy dòng ghim «${GHIM}» trong scripts/nhip-song-db.test.mjs" >&2; loi=1
else
  node --test --test-concurrency=1 "$PHA_TEP" > "$TMPD/pha.txt" 2>&1
  rcp=$?
  if [[ "$rcp" != 0 ]] && grep -qF 'bản đối chứng (trước VH2, 2de2ce5e8) không in gì ra stdout' "$TMPD/pha.txt"; then
    echo "bản phá: thoát $rcp, before đỏ với thông điệp ghim"
  else
    tail -30 "$TMPD/pha.txt"; echo "LỆCH AC-2: bản phá thoát $rcp mà không có thông điệp «bản đối chứng … không in gì ra stdout»" >&2; loi=1
  fi
fi

[[ "$loi" -eq 0 ]] && echo "ĐẠT AC-2"
exit "$loi"
