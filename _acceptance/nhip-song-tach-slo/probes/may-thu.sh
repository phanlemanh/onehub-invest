#!/bin/bash
# may-thu.sh — VH2 E9 (AC-8): trên MÁY THU, chỉ đọc. Chạy khi giữ s4 (check-freshness đọc DB :5433 của máy thu).
#   1. check-freshness thật trỏ thư mục bản thu thật in đúng một dòng nhịp sống.
#   2. Đọc thư mục ≤ 5 giây (ba lần, lấy trung vị); giờ mới nhất bằng lệnh tìm của zalo-watchdog đọc cùng lúc, lệch ≤ 120 giây (một bản thu).
#   3. push-ops-facts --kho: khối liveness đo được, 0 chỗ chặn, không gửi.
#   4. Số thư mục bản thu sau không ít hơn trước.
#   5. Vế không ghi, đo trên cây fixture: băm danh sách + mtime trước và sau bằng nhau; đối chứng cấy một lệnh ghi thì băm đổi.
# Không in tên thư mục hay đường dẫn bản thu. Thoát 2 khi không phải máy thu.
set -uo pipefail
VAI="$(sed -n 's/^VAI=//p' "$HOME/.config/onehub/hai-may.env" 2>/dev/null)"
[ "$VAI" = may-thu ] || { echo "may-thu.sh: chỉ chạy trên máy thu (VAI=${VAI:-không rõ})" >&2; exit 2; }
cd "$(dirname "$0")/../../.." || exit 2
GOC="$(pwd)"
CHINH="$(cd "$(git rev-parse --path-format=absolute --git-common-dir)/.." && pwd)"
THU="$CHINH/collector/snapshots"
LOI=0
hong() { echo "HỎNG $*"; LOI=1; }
dem() { find "$THU" -type d -name '*__zalo-agent__*' 2>/dev/null | wc -l | tr -d ' '; }

TRUOC="$(dem)"

# 1. check-freshness thật
RA="$(mktemp -d)"; trap 'rm -rf "$RA"' EXIT
NHIP_SONG_THU_MUC="$THU" WEBHOOK_URL="" node scripts/check-freshness.mjs >"$RA/out" 2>"$RA/err"; MA=$?
N="$(cat "$RA/out" "$RA/err" | /usr/bin/grep -c 'Nhịp sống S03:')"
DONG="$(cat "$RA/out" "$RA/err" | /usr/bin/grep 'Nhịp sống S03:')"
[ "$N" = 1 ] && echo "ĐẠT check-freshness in đúng một dòng nhịp (mã $MA): $DONG" || hong "check-freshness in $N dòng nhịp"

# 2. thời gian đọc + so với lệnh tìm của watchdog
SO="$(node --input-type=module -e '
import { docBanThuMoiNhat } from "./scripts/lib/nhip-song.mjs";
const t = [];
let m;
for (let i = 0; i < 3; i++) { const t0 = performance.now(); m = docBanThuMoiNhat(process.argv[1]); t.push((performance.now() - t0) / 1000); }
t.sort((a, b) => a - b);
console.log(`${t[1].toFixed(2)} ${m.getTime() / 1000}`);' "$THU")" || hong "đọc thư mục bản thu lỗi"
GIAY="${SO%% *}"; MOI="${SO##* }"
DONG_TIM="$(/usr/bin/grep '^SONG_MTIME=' scripts/zalo-watchdog.sh)"
TIM="$(ROOT="$CHINH" bash -c "$DONG_TIM"$'\necho "$SONG_MTIME"')"
awk -v g="$GIAY" 'BEGIN { exit !(g <= 5) }' && echo "ĐẠT đọc thư mục, trung vị ba lần: ${GIAY} giây" || hong "đọc thư mục ${GIAY} giây (> 5)"
LECH=$(( ${MOI%.*} - ${TIM:-0} )); LECH=${LECH#-}
[ -n "$TIM" ] && [ "$LECH" -le 120 ] && echo "ĐẠT giờ mới nhất lệch lệnh tìm của watchdog ${LECH} giây" || hong "giờ mới nhất lệch ${LECH} giây so với lệnh tìm của watchdog"

# 3. push-ops-facts chế độ khô
ONEINVEST_ROOT="$CHINH" node pipeline/push-ops-facts.mjs --kho --ra "$RA/facts.json" >"$RA/kho" 2>&1; MK=$?
/usr/bin/grep -q 'liveness đo được' "$RA/kho" && echo "ĐẠT khối liveness đo được" || hong "khối liveness không đo được"
/usr/bin/grep -q 'ops-facts khô: sạch, 0 chỗ chặn' "$RA/kho" && [ "$MK" = 0 ] && echo "ĐẠT 0 chỗ chặn, chế độ khô không gửi" || hong "bộ soát tầng A chặn (mã $MK)"

# 4. không bớt thư mục bản thu
SAU="$(dem)"
[ "$SAU" -ge "$TRUOC" ] && echo "ĐẠT thư mục bản thu: trước $TRUOC, sau $SAU" || hong "thư mục bản thu giảm: $TRUOC → $SAU"

# 5. vế không ghi trên cây fixture
FX="$RA/fx"; mkdir -p "$FX/hanoi/a__zalo-agent__1" "$FX/x/y/b__zalo-agent__2" "$FX/c__chotot__3"; touch -t 202611201200 "$FX/hanoi/a__zalo-agent__1"
bam() { find "$FX" -print0 | sort -z | xargs -0 stat -f '%N %m %z' | shasum | cut -c1-16; }
B0="$(bam)"
NHIP_SONG_THU_MUC="$FX" WEBHOOK_URL="" node scripts/check-freshness.mjs >/dev/null 2>&1
node --input-type=module -e 'import { doNhipS03 } from "./scripts/lib/nhip-song.mjs"; doNhipS03({ thuMuc: process.argv[1] });' "$FX"
B1="$(bam)"
[ "$B0" = "$B1" ] && echo "ĐẠT cây fixture không đổi sau khi đọc" || hong "đọc làm đổi cây fixture"
touch "$FX/hanoi/a__zalo-agent__1/ghi-thu"
[ "$(bam)" != "$B1" ] && echo "ĐẠT đối chứng: một lệnh ghi làm băm đổi" || hong "đối chứng: phép băm không thấy lệnh ghi"
exit $LOI
