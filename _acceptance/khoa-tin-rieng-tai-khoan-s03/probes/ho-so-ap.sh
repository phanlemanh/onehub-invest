#!/bin/bash
# VHZ6 E7: hồ sơ áp đủ năm mục, đúng băm; trên máy thu chạy hai phép kiểm CHỈ ĐỌC trên cấu hình và kho thật.
# Không gọi openclaw, không ghi gì ngoài thư mục tạm, không in tên hay mã tài khoản.
set -uo pipefail
DAY="$(cd "$(dirname "$0")" && pwd)"; GOC="$(cd "$DAY/../../.." && pwd)"
AP="$DAY/../ap.md"; CANH="$GOC/scripts/zalo-watchdog.sh"; KHOA="$GOC/scripts/lib/khoa-tin-rieng.sh"
CFG="$HOME/.openclaw/openclaw.json"; KHO="$HOME/.openclaw/state/openclaw.sqlite"
LOI=0; do_() { echo "ĐỎ  $*"; LOI=1; }
bam() { shasum -a 256 "$1" 2>/dev/null | cut -c1-64; }

if [ -f "$AP" ]; then
  for m in "1. Lệnh áp" "2. Số chạy thử" "3. Sao lưu trước" "4. Cách lùi" "5. Lệnh kiểm sau" "Khi đỏ"; do
    # mục có mặt và có chữ bên dưới
    awk -v m="## $m" '$0==m{t=1;next} /^## /{t=0} t&&NF{c=1} END{exit !c}' "$AP" || do_ "ap.md thiếu mục «$m» hay mục rỗng"
  done
  for f in "$CANH" "$KHOA"; do
    b="$(bam "$f")"
    { [ -n "$b" ] && grep -q "$b" "$AP"; } || do_ "ap.md không mang đúng băm của ${f#"$GOC"/}"
  done
else do_ "chưa có ap.md"; fi
[ -f "$KHOA" ] || do_ "chưa có scripts/lib/khoa-tin-rieng.sh"
[ "$LOI" = 0 ] || exit 1

if [ ! -f "$CFG" ] || [ ! -f "$KHO" ]; then echo "không đọc được ở đây: chấm trên máy thu"; exit 3; fi
T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
mkdir "$T/bin"; printf '#!/bin/sh\necho "$0 $*" >> "%s/goi"\nexit 1\n' "$T" > "$T/bin/openclaw"; chmod +x "$T/bin/openclaw"
for n in launchctl pkill osascript; do cp "$T/bin/openclaw" "$T/bin/$n"; done
dau() { bam "$CFG"; stat -f '%m' "$CFG"; }
TRUOC="$(dau)"
RA="$(PATH="$T/bin:/usr/bin:/bin:/usr/sbin:/sbin" /bin/bash -uc '. "$1"; ktr_khoa "$2"; echo "ma_khoa=$?"; ktr_ma_ghep "$3" "$4/moc"; echo "ma_ghep=$?"' _ "$KHOA" "$CFG" "$KHO" "$T" 2>&1)"
[ "$(dau)" = "$TRUOC" ] || do_ "cấu hình thật đổi trong lúc đo"
[ ! -e "$T/goi" ] || do_ "phép kiểm gọi lệnh ngoài: $(cut -c1-80 "$T/goi" | head -1)"
MONG=$'1/1\nma_khoa=0\nok\nma_ghep=0'
if [ "$RA" = "$MONG" ]; then
  echo "tin riêng khoá 1/1"
  N="$(sqlite3 -cmd '.timeout 5000' "file:$KHO?mode=ro" "SELECT COUNT(*) FROM channel_pairing_requests WHERE channel_key='zalouser'" 2>/dev/null)"
  [[ "$N" =~ ^[0-9]+$ ]] && echo "yêu cầu ghép đang có trong kho: $N" || do_ "không đếm được yêu cầu ghép"
else do_ "hai phép kiểm trên máy thật không ra «1/1» và «ok»: mã $(grep -o 'ma_[a-z]*=[0-9]*' <<< "$RA" | tr '\n' ' ')"; fi
[ "$LOI" = 0 ] && echo "VHZ6-AC-6 đạt"
exit "$LOI"
