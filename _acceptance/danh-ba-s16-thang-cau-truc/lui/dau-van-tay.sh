#!/usr/bin/env bash
# Dấu vân tay DB cho đường lùi DA37 (khuôn DA33): băm lược đồ public + số dòng và băm nội dung các bảng mà lượt áp chạm.
# Chỉ đọc. In số và băm, không in dòng dữ liệu. Dùng: bash dau-van-tay.sh [tên DB, mặc định oneinvest] > <tệp>
set -euo pipefail
DB=${1:-oneinvest}
D(){ docker exec -e PGPASSWORD=oneinvest one-invest-db "$@"; }
Q(){ D psql -U oneinvest -h localhost -d "$DB" -Atc "$1"; }
# Câu nào lỗi, rỗng hay sai dạng thì dừng (HT81): stderr nêu phần hỏng, stdout chỉ có một dòng HONG mang mã riêng của lượt, nên hai lượt
# hỏng không bao giờ so ra trùng, kể cả khi so bằng ống không pipefail. Kết quả gom đủ rồi mới in một lần.
RA=
hong(){ echo "dau-van-tay: HỎNG ở $1, không có dấu vân tay" >&2; echo "HONG $1 $(date +%s).$$.$RANDOM"; exit 1; }
them(){ RA+="$1"$'\n'; }
co(){ local r; r=$(Q "SELECT to_regclass('public.$1') IS NOT NULL") || hong "$1"; case $r in t) return 0;; f) return 1;; *) hong "$1";; esac; }
# băm từng dòng rồi mới gộp: chữ của cả bảng có thể vượt 1 GiB, mức tối đa của một chuỗi Postgres
bam(){ local r; r=$(Q "SELECT count(*) || ' ' || coalesce(md5(string_agg(md5(($2)::text), '|' ORDER BY md5(($2)::text))), '-') FROM $1 x") || hong "$1"
  [[ $r =~ ^([1-9][0-9]*\ [0-9a-f]{32}|0\ -)$ ]] || hong "$1"; them "$1 $r"; }
r=$(D pg_dump -U oneinvest -h localhost -d "$DB" --schema-only --schema=public | grep -v '^--' | grep -v '^$' | grep -vE '^\\(un)?restrict ' | md5) || hong luoc_do
them "luoc_do $r"
for b in buildings stacks units registry_aliases review_queue; do
  if co "$b"; then bam "$b" x; else them "$b vang"; fi
done
# field_assertions: trừ hai cột rút (đường lùi rút, không xoá — AC-9)
if co field_assertions; then bam field_assertions "to_jsonb(x) - 'retracted_at' - 'retract_reason'"; else them "field_assertions vang"; fi
if co v_toa_nut_vung; then bam v_toa_nut_vung x; else them "v_toa_nut_vung vang"; fi
# phần dư được phép (đếm, không so): nút phân khu do luật đúc mang meta.nghi, dòng luật có dao_at
dem(){ local r; r=$(Q "$2") || hong "$1"; [[ $r =~ ^[0-9]+$ ]] || hong "$1"; them "# du $1 $r"; }
dem nut_nghi "SELECT count(*) FROM asset_nodes WHERE (meta ->> 'nghi')::boolean"
dem luat_dao "SELECT count(*) FROM project_link_rules WHERE source = 'S16' AND dao_at IS NOT NULL"
printf '%s' "$RA"
