#!/bin/bash
# chep-db-sang-m5-nhan.sh — bước nhận bản chép NGUYÊN DB máy thu trên M5 (HT32 `chep-nguyen-db-sang-m5`, ADR-0019).
# Chạy dưới dòng authorized_keys `restrict,command="<đường>" <khoá đẩy>` sẵn có của M5: sshd ép MỌI lệnh khách về tệp này, lệnh
# khách nằm ở SSH_ORIGINAL_COMMAND. Không có biến ấy (gọi tay, xin shell) thì từ chối. Cài vào đường command= là bước ÁP sau chữ ký
# Cổng Bằng chứng (`chep-db-sang-m5-kiem.mjs cai`, hồ sơ _acceptance/chep-nguyen-db-sang-m5/ap.md).
# Lệnh con — danh sách đóng, khớp TRỌN `^(nhan [0-9a-f]{64}|trang-thai|lui)$`; mọi lệnh khác (shell, đối số thừa, ký tự lạ) từ chối:
#   nhan <sha256>   stdin = tar của ĐÚNG hai tệp thường `oneinvest.dump`, `ke.json`. Chặng: vai → nhan → dau-vao → sha → nap
#                   (pg_restore vào <đích>_moi) → analyze → dem (= ke.json, cả tập bảng) → ghi-gio (COMMENT ON DATABASE) → doi-ten
#                   (bản cũ <đích>_cu cất thành <đích>_bo · <đích> → <đích>_cu · <đích>_moi → <đích>) → don (DROP <đích>_bo, in tên và
#                   cỡ; xoá thư mục đến của lượt). Luôn giữ đúng một bản cũ.
#   trang-thai      in đích và bản cũ: cỡ, giờ chép, sha256 (COMMENT ON DATABASE). Chỉ đọc.
#   lui             đổi bản cũ thành đích (đích thành bản cũ) — gọi lại là đổi về.
# Lỗi ở chặng nào cũng: đích đúng tên còn nguyên, <đích>_moi bị xoá, thư mục đến của lượt bị xoá, thông điệp «ĐỎ chặng <tên>».
# Đổi tên KHÔNG ngắt phiên đang nối vào đích: còn kết nối thì đỏ chặng doi-ten, đích giữ nguyên.
# Tên đích CỐ ĐỊNH `oneinvest_may_thu`. Bước nhận không bao giờ chạm DB `oneinvest` (DB của các phiên chấm trên M5).
#
# Vai máy đọc từ <thư mục nhà theo passwd>/.config/onehub/hai-may.env (VAI=). Kiểm vai đứng TRƯỚC mọi lệnh chạm DB.
#   may-phat-trien  đích cố định; mọi biến CDM_* bị bỏ qua, trừ CDM_DICH=oneinvest_may_thu_thu đúng nguyên văn (đích thử của lượt
#                   thật AC-7, gọi qua khoá quản trị ở đường tạm — khoá đẩy không truyền được biến môi trường).
#   may-thu         CHỈ DB `oneinvest_suite_*` (itest); nhận biến của lượt test: CDM_DICH, CDM_DEN, CDM_CONTAINER, CDM_LOI_CHANG
#                   (sha · nap · dem · doi-ten-giua · luong-cat), CDM_BO_ANALYZE=1. Cả hai vai: CDM_DEM_LENH=<tệp ghi mỗi lệnh docker>.
# Mã thoát: 0 xanh · 1 đỏ ở một chặng (đích giữ nguyên) · 2 lệnh con/đầu vào sai trước khi nhận · 3 từ chối theo vai · 4 đang có lượt khác.
# Không in nội dung dữ liệu: chỉ tên chặng, tên bảng, số đếm.
set -u -o pipefail
umask 077

ra() { printf '%s\n' "$*"; }
bao() { printf '%s\n' "$*" >&2; }
tu_choi() { local ma="$1"; shift; bao "chep-db-sang-m5-nhan: $*"; exit "$ma"; }

if [ -z "${SSH_ORIGINAL_COMMAND+x}" ]; then
  tu_choi 2 "đầu vào: chỉ chạy qua command= của khoá đẩy (thiếu SSH_ORIGINAL_COMMAND) — không có shell"
fi
LENH="$SSH_ORIGINAL_COMMAND"
re_lenh='^(nhan [0-9a-f]{64}|trang-thai|lui)$'
[[ $LENH =~ $re_lenh ]] || tu_choi 2 "đầu vào: lệnh không nhận — chỉ «nhan <sha256>», «trang-thai», «lui»"
LENH_CON="${LENH%% *}"
SHA_KY_VONG=""
[ "$LENH_CON" = "nhan" ] && SHA_KY_VONG="${LENH#nhan }"

# Thư mục nhà theo passwd: đổi $HOME không đổi được tệp vai máy.
NHA="$(perl -e 'print((getpwuid($<))[7])' 2>/dev/null)"
[ -n "$NHA" ] && [ -d "$NHA" ] || tu_choi 3 "từ chối: không đọc được thư mục nhà theo passwd"
export PATH="/opt/homebrew/bin:/usr/local/bin:$NHA/.local/bin:/usr/bin:/bin:/usr/sbin:/sbin"

CFG="$NHA/.config/onehub/hai-may.env"
[ -f "$CFG" ] || tu_choi 3 "từ chối: thiếu cấu hình riêng máy ~/.config/onehub/hai-may.env (không biết vai máy)"
VAI="$(sed -n 's/^VAI=\([a-z-]*\)[[:space:]]*$/\1/p' "$CFG" | tail -1)"

DICH="oneinvest_may_thu"
DEN="$NHA/.local/share/onehub/den"
CONTAINER="one-invest-db"
LOI_CHANG=""
BO_ANALYZE=""
DEM_LENH=""
re_suite='^oneinvest_suite_[a-z0-9_]+$'
case "$VAI" in
  may-phat-trien)
    [ "${CDM_DICH:-}" = "oneinvest_may_thu_thu" ] && DICH="oneinvest_may_thu_thu"
    ;;
  may-thu)
    DICH="${CDM_DICH:-$DICH}"
    [[ $DICH =~ $re_suite ]] || tu_choi 3 "từ chối: máy thu — bước nhận chỉ oneinvest_suite_* của lượt test, không chạm «$DICH»"
    DEN="${CDM_DEN:-$DEN}"
    CONTAINER="${CDM_CONTAINER:-$CONTAINER}"
    LOI_CHANG="${CDM_LOI_CHANG:-}"
    BO_ANALYZE="${CDM_BO_ANALYZE:-}"
    ;;
  *) tu_choi 3 "từ chối: vai máy lạ trong hai-may.env (cần may-phat-trien hay may-thu)" ;;
esac
# Sổ đếm lệnh docker của phép kiểm (E3, E6): chỉ ghi thêm dòng, không đổi hành vi; sshd dưới command= không truyền biến của khách.
DEM_LENH="${CDM_DEM_LENH:-}"
[ -z "$DEM_LENH" ] || [[ $DEM_LENH =~ ^/[A-Za-z0-9._/-]+$ ]] || tu_choi 2 "CDM_DEM_LENH lạ"
[[ $CONTAINER =~ ^[a-z0-9][a-z0-9_-]{0,62}$ ]] || tu_choi 2 "tên container lạ"
[ "$DICH" != "oneinvest" ] || tu_choi 3 "từ chối: không bao giờ chạm DB oneinvest"
MOI="${DICH}_moi"
CU="${DICH}_cu"
BO="${DICH}_bo"
LUI="${DICH}_lui"
TRAN="${CDM_TRAN_BYTE:-34359738368}"
[ "$VAI" = "may-thu" ] || TRAN=34359738368
[[ $TRAN =~ ^[0-9]{1,14}$ ]] || tu_choi 2 "CDM_TRAN_BYTE phải là số"
NODE="$(command -v node || echo "$NHA/.local/bin/node")"

ghi_lenh() { [ -n "$DEM_LENH" ] && printf '%s\n' "$1" >> "$DEM_LENH"; return 0; }
DX() { ghi_lenh "docker $1"; docker exec -i -e PGPASSWORD=oneinvest "$CONTAINER" "$@"; }
PSQL() { DX psql -U oneinvest -h localhost -q -At -v ON_ERROR_STOP=1 "$@"; }
co_db() { [ "$(PSQL -d postgres -c "SELECT 1 FROM pg_database WHERE datname = '$1'")" = "1" ]; }
co_cua() { PSQL -d postgres -c "SELECT pg_size_pretty(pg_database_size(oid)) FROM pg_database WHERE datname = '$1'"; }
xoa_moi() { PSQL -d postgres -c "DROP DATABASE IF EXISTS \"$1\" WITH (FORCE)" >/dev/null; }
# Đổi tên không ngắt phiên nào: đích còn kết nối thì Postgres từ chối, lượt đỏ, đích giữ nguyên.
doi_ten_db() { PSQL -d postgres -c "ALTER DATABASE \"$1\" RENAME TO \"$2\"" >/dev/null 2>"$LUOT/.loi-doi-ten"; }

mkdir -p "$DEN" || tu_choi 1 "không dựng được thư mục đến"
KHOA_LUOT="$DEN/.dang-chay"
if ! mkdir "$KHOA_LUOT" 2>/dev/null; then
  chu="$(cat "$KHOA_LUOT/pid" 2>/dev/null || true)"
  if [ -n "$chu" ] && kill -0 "$chu" 2>/dev/null; then tu_choi 4 "đang có lượt khác (pid $chu)"; fi
  rm -rf "$KHOA_LUOT"; mkdir "$KHOA_LUOT" || tu_choi 4 "không giữ được khoá lượt"
fi
echo $$ > "$KHOA_LUOT/pid"
LUOT="$DEN/nhan-$(date -u +%Y%m%dT%H%M%SZ)-$$"
mkdir "$LUOT" || tu_choi 1 "không dựng được thư mục đến của lượt"
don() { [ "${CDM_BO_DON:-}" = "1" ] && [ "$VAI" = "may-thu" ] || rm -rf "$LUOT"; rm -rf "$KHOA_LUOT"; }
trap don EXIT

T_LUOT=$SECONDS
CHANG=""
T_CHANG=$SECONDS
bat_dau() { CHANG="$1"; T_CHANG=$SECONDS; }
xong() { ra "chặng $CHANG: $((SECONDS - T_CHANG))s"; }
DA_TAO_MOI=0
DA_CAT_CU=0
do_chang() {
  [ "$DA_TAO_MOI" = "1" ] && { xoa_moi "$MOI" 2>/dev/null || bao "chep-db-sang-m5-nhan: chưa xoá được $MOI"; }
  if [ "$DA_CAT_CU" = "1" ] && ! co_db "$CU" && co_db "$BO"; then
    doi_ten_db "$BO" "$CU" || bao "chep-db-sang-m5-nhan: bản cũ đang mang tên «$BO» — đổi tay về «$CU»"
  fi
  bao "ĐỎ chặng $CHANG: $* — đích «$DICH» giữ nguyên"
  exit 1
}
loi() { [ "$LOI_CHANG" = "$1" ]; }

# ───────── trang-thai ─────────
if [ "$LENH_CON" = "trang-thai" ]; then
  for d in "$DICH" "$CU"; do
    dong="$(PSQL -d postgres -c "SELECT pg_size_pretty(pg_database_size(oid)) || ' ' || coalesce(shobj_description(oid, 'pg_database'), '{}') FROM pg_database WHERE datname = '$d'" 2>/dev/null)" \
      || tu_choi 1 "không đọc được container $CONTAINER"
    ra "$d: ${dong:-không có}"
  done
  exit 0
fi

# ───────── lui ─────────
if [ "$LENH_CON" = "lui" ]; then
  bat_dau lui
  co_db "$CU" || do_chang "không có bản cũ «$CU»"
  if co_db "$DICH"; then
    doi_ten_db "$DICH" "$LUI" || do_chang "đổi tên «$DICH» bị từ chối (còn kết nối?) — không đổi gì"
    if ! doi_ten_db "$CU" "$DICH"; then
      doi_ten_db "$LUI" "$DICH" || bao "NGUY: «$DICH» đang mang tên «$LUI» — đổi lại tay"
      do_chang "đổi bản cũ thành đích bị từ chối"
    fi
    doi_ten_db "$LUI" "$CU" || bao "chep-db-sang-m5-nhan: bản vừa thay mang tên «$LUI» (chưa đổi thành «$CU»)"
  else
    doi_ten_db "$CU" "$DICH" || do_chang "đổi bản cũ thành đích bị từ chối"
  fi
  xong
  ra "xanh: lui — bản cũ thành «$DICH», bản vừa dùng thành «$CU»"
  exit 0
fi

# ───────── nhan <sha256> ─────────
bat_dau nhan
if loi luong-cat; then
  head -c 4096 > "$LUOT/vao.tar"; cat > /dev/null
else
  head -c "$((TRAN + 1))" > "$LUOT/vao.tar" || do_chang "luồng đứt"
fi
CO="$(wc -c < "$LUOT/vao.tar" | tr -d ' ')"
[ "$CO" -le "$TRAN" ] || do_chang "đầu vào vượt trần cỡ $TRAN byte"
xong

bat_dau dau-vao
# Đúng hai mục, tệp thường, tên cố định, không đường con.
DS="$(tar -tf "$LUOT/vao.tar" 2>/dev/null)" || do_chang "đầu vào: luồng không phải tar trọn (luồng bị cắt?)"
[ "$(printf '%s\n' "$DS" | LC_ALL=C sort | tr '\n' ' ')" = "ke.json oneinvest.dump " ] \
  || do_chang "đầu vào: tar phải có đúng hai tệp oneinvest.dump, ke.json"
LOAI="$(tar -tvf "$LUOT/vao.tar" 2>/dev/null | cut -c1 | tr -d '\n')"
[ "$LOAI" = "--" ] || do_chang "đầu vào: mục trong tar không phải tệp thường"
tar -xf "$LUOT/vao.tar" -C "$LUOT" --no-same-owner oneinvest.dump ke.json 2>/dev/null || do_chang "đầu vào: không giải được tar"
rm -f "$LUOT/vao.tar"
KE_DONG="$("$NODE" -e '
const k = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"));
const khoa = ["chep_luc", "dem", "giay", "kich_thuoc", "nguon", "sha256"];
if (!k || typeof k !== "object" || Array.isArray(k) || JSON.stringify(Object.keys(k).sort()) !== JSON.stringify(khoa)) process.exit(3);
if (!/^[0-9a-f]{64}$/.test(k.sha256) || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/.test(k.chep_luc) || !/^[a-z0-9_]+$/.test(k.nguon)) process.exit(3);
if (!k.dem || typeof k.dem !== "object" || Array.isArray(k.dem) || !Object.keys(k.dem).length) process.exit(3);
console.log(`sha ${k.sha256}`); console.log(`luc ${k.chep_luc}`); console.log(`nguon ${k.nguon}`);
for (const [t, n] of Object.entries(k.dem)) { if (!/^[a-z0-9_]+$/.test(t) || !Number.isInteger(n) || n < 0) process.exit(3); console.log(`bang ${t} ${n}`); }
' "$LUOT/ke.json" 2>/dev/null)" || do_chang "đầu vào: ke.json sai khuôn"
KE_SHA="$(printf '%s\n' "$KE_DONG" | sed -n 's/^sha //p')"
KE_LUC="$(printf '%s\n' "$KE_DONG" | sed -n 's/^luc //p')"
KE_NGUON="$(printf '%s\n' "$KE_DONG" | sed -n 's/^nguon //p')"
xong

bat_dau sha
THUC="$(shasum -a 256 "$LUOT/oneinvest.dump" | cut -d' ' -f1)"
loi sha && THUC="0000000000000000000000000000000000000000000000000000000000000000"
[ "$KE_SHA" = "$SHA_KY_VONG" ] || do_chang "đầu vào: sha256 trong ke.json khác sha256 lệnh đẩy gửi"
[ "$THUC" = "$SHA_KY_VONG" ] || do_chang "đầu vào: sha256 tệp nhận ($THUC) khác sha256 lệnh đẩy gửi"
ra "sha256 tệp nhận: $THUC"
xong

bat_dau nap
xoa_moi "$MOI" || do_chang "không xoá được «$MOI» sót từ lượt trước"
DX createdb -U oneinvest -h localhost -T template0 -E UTF8 "$MOI" >/dev/null || do_chang "không dựng được «$MOI»"
DA_TAO_MOI=1
NGUON_NAP="$LUOT/oneinvest.dump"
loi nap && NGUON_NAP=/dev/null
DX pg_restore -U oneinvest -h localhost --no-owner --no-acl --exit-on-error -d "$MOI" < "$NGUON_NAP" > /dev/null 2>"$LUOT/.loi-nap" \
  || { bao "$(head -c 400 "$LUOT/.loi-nap")"; do_chang "pg_restore vào «$MOI» lỗi"; }
xong

bat_dau analyze
# pg_dump không mang thống kê: thiếu ANALYZE thì planner trên M5 chọn kế hoạch khác máy thu.
[ "$BO_ANALYZE" = "1" ] || PSQL -d "$MOI" -c "ANALYZE" >/dev/null || do_chang "ANALYZE «$MOI» lỗi"
xong

bat_dau dem
DEM="$(PSQL -d "$MOI" -c "SELECT c.relname || ' ' || (xpath('/row/n/text()', query_to_xml(format('SELECT count(*) AS n FROM public.%I', c.relname), false, true, '')))[1]::text FROM pg_class c JOIN pg_namespace s ON s.oid = c.relnamespace WHERE s.nspname = 'public' AND c.relkind = 'r' ORDER BY 1")" \
  || do_chang "không đếm được bảng trong «$MOI»"
KE_BANG="$(printf '%s\n' "$KE_DONG" | sed -n 's/^bang //p' | LC_ALL=C sort)"
if loi dem; then KE_BANG="$(printf '%s\n' "$KE_BANG" | awk 'NR==1{$2=$2+1} {print}')"; fi
LECH="$(LC_ALL=C diff <(printf '%s\n' "$KE_BANG") <(printf '%s\n' "$DEM" | LC_ALL=C sort) | sed -n 's/^[<>] //p' | cut -d' ' -f1 | LC_ALL=C sort -u | tr '\n' ' ')"
[ -z "$LECH" ] || do_chang "số dòng hay tập bảng lệch ke.json: $LECH"
ra "đếm khớp: $(printf '%s\n' "$KE_BANG" | grep -c .) bảng"
xong

bat_dau ghi-gio
PSQL -d postgres -c "COMMENT ON DATABASE \"$MOI\" IS '{\"chep_luc\":\"$KE_LUC\",\"sha256\":\"$KE_SHA\",\"nguon\":\"$KE_NGUON\"}'" >/dev/null \
  || do_chang "không ghi được giờ chép"
xong

bat_dau doi-ten
xoa_moi "$BO" || do_chang "xoá «$BO» sót từ lượt trước lỗi"
if co_db "$CU"; then doi_ten_db "$CU" "$BO" || do_chang "cất bản cũ «$CU» → «$BO» bị từ chối (còn kết nối?)"; DA_CAT_CU=1; fi
CO_DICH=0
co_db "$DICH" && CO_DICH=1
if [ "$CO_DICH" = "1" ]; then
  doi_ten_db "$DICH" "$CU" || do_chang "đổi tên «$DICH» → «$CU» bị từ chối, còn kết nối ($(tr '\n' ' ' < "$LUOT/.loi-doi-ten" | head -c 200))"
fi
GIUA_OK=1
if loi doi-ten-giua; then GIUA_OK=0; else doi_ten_db "$MOI" "$DICH" || GIUA_OK=0; fi
if [ "$GIUA_OK" = "0" ]; then
  if [ "$CO_DICH" = "1" ] && ! doi_ten_db "$CU" "$DICH"; then bao "NGUY: đích đang mang tên «$CU» — chạy «lui» hoặc đổi tên tay"; fi
  do_chang "đổi tên «$MOI» → «$DICH» lỗi giữa hai lần đổi tên"
fi
DA_TAO_MOI=0
DA_CAT_CU=0
xong

bat_dau don
if co_db "$BO"; then
  ra "xoá bản chép cũ nhất: $BO ($(co_cua "$BO"))"
  xoa_moi "$BO" || bao "chep-db-sang-m5-nhan: chưa xoá được «$BO» — lượt sau xoá"
fi
xong
ra "xanh: «$DICH» = bản chép $KE_NGUON lúc $KE_LUC (sha256 $KE_SHA, $CO byte), bản cũ «$CU»$([ "$CO_DICH" = "1" ] || echo " (trước lượt chưa có đích)"), tổng $((SECONDS - T_LUOT))s"
exit 0
