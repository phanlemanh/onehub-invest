#!/usr/bin/env bash
# Dấu vân tay DB cho đường lùi (HT81): băm lược đồ public, rồi mỗi bảng một dòng «tên số_dòng băm_nội_dung». Chụp trước khi áp, chụp lại
# sau khi lùi, so hai bản bằng diff: không in gì là DB đã về đúng chỗ cũ. Chỉ đọc; in số và băm, không in dòng dữ liệu.
#   bash scripts/dau-van-tay-db.sh <tên DB> <bảng>[:bo=<cột>,<cột>] … [--co-the-vang=<bảng>,<bảng>] > <tệp>
#     <bảng>:bo=a,b         băm mọi cột trừ a, b (đường lùi được phép để lại khác biệt ở hai cột ấy)
#     --co-the-vang=x,y     bảng x, y vắng thì in «x vang»; bảng khác mà vắng là hỏng (thường do gõ sai tên)
# Câu nào lỗi, rỗng, sai dạng hay khai sai thì thoát 1: stderr nêu phần hỏng, stdout chỉ có một dòng HONG mang mã riêng của lượt, nên hai
# lượt hỏng không bao giờ so ra trùng, kể cả khi ống không bật pipefail. Kết quả gom đủ rồi mới in một lần.
# Không chép script này vào hồ sơ: gọi thẳng. Bốn bản cũ trong _acceptance/ báo trùng oan khi một bảng dài quá 1 GiB chữ.
set -euo pipefail
export LC_ALL=C # ở UTF-8, bash của macOS gộp byte của chữ có dấu vào tên biến đứng liền trước («$x» thành biến lạ)
PHAN=giua_chung RA= XONG=
ket(){ [ -n "$XONG" ] || { echo "HONG $PHAN $(date +%s).$$.$RANDOM"; exit 1; }; }
trap ket EXIT
hong(){ PHAN=$1; echo "dau-van-tay-db: HỎNG ở $1${2:+ ($2)}, không có dấu vân tay" >&2; exit 1; }
TEN='^[a-z_][a-z0-9_]*$'

DB=${1:-}
[[ $DB =~ ^oneinvest[a-z0-9_]*$ ]] || hong khai "tham số đầu phải là tên DB, có «$DB»"
shift
BANG=() VANG=,
for a in "$@"; do
  case $a in --co-the-vang=*) VANG+="${a#*=},";; -*) hong khai "không hiểu «$a»";; *) BANG+=("$a");; esac
done
[ ${#BANG[@]} -gt 0 ] || hong khai "không có bảng nào"
for a in "${BANG[@]}"; do
  [[ ${a%%:*} =~ $TEN ]] || hong khai "tên bảng «$a»"
  [[ $a != *:* || ${a#*:} =~ ^bo=[a-z_][a-z0-9_]*(,[a-z_][a-z0-9_]*)*$ ]] || hong khai "phần bỏ cột «$a»"
done
IFS=, read -ra v <<< "${VANG#,}"
for x in ${v[@]+"${v[@]}"}; do [[ " ${BANG[*]%%:*} " == *" $x "* ]] || hong khai "--co-the-vang nêu «$x» mà danh sách bảng không có"; done

D(){ docker exec -e PGPASSWORD=oneinvest -e "PGOPTIONS=-c default_transaction_read_only=on" one-invest-db "$@"; }
Q(){ D psql -X -U oneinvest -h localhost -d "$DB" -Atc "$1"; }
r=$(D pg_dump -U oneinvest -h localhost -d "$DB" --schema-only --schema=public | grep -v '^--' | grep -v '^$' | grep -vE '^\\(un)?restrict ' | md5) || hong luoc_do
[[ $r =~ ^[0-9a-f]{32}$ ]] || hong luoc_do
RA="luoc_do $r"$'\n'
for a in "${BANG[@]}"; do
  b=${a%%:*} cot= tru= dong="x::text" n=0
  if [[ $a == *:bo=* ]]; then
    IFS=, read -ra v <<< "${a#*:bo=}"
    for c in "${v[@]}"; do [[ ,$cot, != *",$c,"* ]] || hong khai "cột «$c» khai hai lần"; cot+="${cot:+,}$c" tru+=" - '$c'" n=$((n + 1)); done
    dong="(to_jsonb(x)$tru)::text"
  fi
  r=$(Q "SELECT CASE WHEN to_regclass('public.$b') IS NULL THEN 'vang' WHEN (SELECT count(*) FROM pg_attribute WHERE attrelid = to_regclass('public.$b') AND attnum > 0 AND NOT attisdropped AND attname = ANY ('{$cot}')) = $n THEN 'co' ELSE 'thieu_cot' END") || hong "$b"
  case $r in
    co) ;;
    vang) [[ $VANG == *",$b,"* ]] || hong "$b" "DB không có bảng này"; RA+="$b vang"$'\n'; continue;;
    thieu_cot) hong "$b" "bảng không có đủ cột «$cot»";;
    *) hong "$b";;
  esac
  # Băm từng dòng rồi mới gộp: chữ của cả bảng có thể vượt 1 GiB, mức tối đa của một chuỗi Postgres. Gộp băm chạm mức ấy ở khoảng 32 triệu dòng.
  r=$(Q "SELECT count(*) || ' ' || coalesce(md5(string_agg(h, '|' ORDER BY h COLLATE \"C\")), '-') FROM (SELECT md5($dong) AS h FROM public.$b x) t") || hong "$b"
  [[ $r =~ ^([1-9][0-9]*\ [0-9a-f]{32}|0\ -)$ ]] || hong "$b"
  RA+="$b $r"$'\n'
done
XONG=1
printf '%s' "$RA"
