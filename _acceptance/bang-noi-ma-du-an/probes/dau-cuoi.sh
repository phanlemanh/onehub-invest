#!/usr/bin/env bash
# E9 (AC-9): đầu–cuối trên bản chép — ngả so bộ đo S1 đóng băng, ô (oSo) tách hai hiệu ứng, đảo về cột đổi phạm vi.
# Chạy trên một bản chép MỚI của DB máy thu dựng riêng cho lượt (db/db-thu.sh <tên>, pg_dump), không dùng bản mẫu chung: bản mẫu
# chỉ dựng lại khi lược đồ đổi hay quá 24 giờ, nên có thể thiếu dữ liệu vừa áp (đo 28/11: bản mẫu dựng trước lượt áp DA55, S07 K3 48
# thay vì 62). AC-9 đòi số của dữ liệu thật hôm nay.
# Tạo phẩm ra .acceptance-runs/bang-noi-ma-du-an/, KHÔNG ghi cây hồ sơ khi chạy (lượt chấm vòng 5: chép đè evidence/ làm cây bẩn và
# đổi đầu vào E10 giữa lượt). Chỉ khi người viết hồ sơ đặt DA3_GHI_EVIDENCE=1 ở S3 mới chép dau-cuoi.md, the-S07.md vào evidence/
# để commit làm đầu vào E10 — lượt chấm không đặt biến này.
source "$(dirname "${BASH_SOURCE[0]}")/_chung.sh"
T="oneinvest_suite_da3_e9_$$"
RA="$ROOT/.acceptance-runs/bang-noi-ma-du-an"
EV="$ROOT/_acceptance/bang-noi-ma-du-an/evidence"
LOG="$(mktemp -t da3-e9)"
trap 'xoa_thu "$T"; rm -f "$LOG"' EXIT
mkdir -p "$RA"
dung_thu "$T"
ma=0
(cd "$ROOT/app" && DA3_RA="$RA" DATABASE_URL="$(URL_THU "$T")" \
  node --import tsx --test probes/da3-dau-cuoi.test.tsx) >"$LOG" 2>&1 || ma=$?
tail -60 "$LOG"
if [ "${DA3_GHI_EVIDENCE:-0}" = 1 ]; then
  for t in dau-cuoi.md the-S07.md; do
    [ -f "$RA/$t" ] || continue
    cmp -s "$RA/$t" "$EV/$t" || cp "$RA/$t" "$EV/$t"
  done
else
  for t in dau-cuoi.md the-S07.md; do
    [ -f "$RA/$t" ] && ! cmp -s "$RA/$t" "$EV/$t" && echo "dau-cuoi: $t của lượt khác bản trong evidence/ — bản lượt ở $RA/$t, không chép" >&2
  done
fi
exit "$ma"
