#!/usr/bin/env bash
# BT12 — kiểm tệp quyền của máy thu TRƯỚC khi kéo main về checkout chính. Chạy ở gốc một cây đã có BT12.
# Thoát 0: tệp có, chỉ chủ máy đọc được, phát trong 10 phút, và quyết định của từng nguồn trùng sổ (vong-doi.mjs). Thoát 1: không được kéo main.
# Chỉ đọc. Không in khoá đơn vị.
set -uo pipefail
T="${QUYEN_THU_TEP:-$HOME/.oneinvest/quyen-thu.json}"
hong=0
sai() { echo "SAI: $*"; hong=1; }
if [ ! -f "$T" ]; then echo "SAI: chưa có tệp quyền"; echo "DỪNG: không kéo main"; exit 1; fi
quyen="$(stat -c '%a' "$T" 2>/dev/null)" || quyen="$(stat -f '%Lp' "$T")"
[ "$quyen" = 600 ] || sai "tệp quyền mở cho người khác đọc ($quyen, phải là 600)"
tuoi="$(node -e 'const t=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"));console.log(Math.floor((Date.now()-Date.parse(t.phat_luc))/1000))' "$T" 2>/dev/null)"
case "$tuoi" in ''|*[!0-9]*) sai "không đọc được giờ phát" ;; *) [ "$tuoi" -le 600 ] || sai "bản quyền phát $tuoi giây trước, quá 10 phút" ;; esac
# Nguồn của mười lối vào luôn được kiểm, kể cả khi tệp thiếu chúng.
ds="$({ printf '%s\n' S01 S02 S05 S06 S08 S09 S10; node -e 'console.log(Object.keys(JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")).nguon).join("\n"))' "$T" 2>/dev/null; } | sort -u)"
so=0
for s in $ds; do
  so=$((so + 1))
  QUYEN_THU_TEP="$T" node collector/contract/quyen-thu.mjs "$s" >/dev/null 2>&1; a=$?
  node pipeline/lib/vong-doi.mjs "$s" >/dev/null 2>&1; b=$?
  if [ "$a" = "$b" ] && { [ "$a" = 0 ] || [ "$a" = 3 ]; }; then echo "$s khớp ($a)"; else sai "$s: tệp $a, sổ $b"; fi
done
if [ "$hong" = 0 ]; then echo "ĐẠT: $so nguồn khớp sổ, kéo main được"; else echo "DỪNG: không kéo main"; exit 1; fi
