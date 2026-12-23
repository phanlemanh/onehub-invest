#!/usr/bin/env bash
# db-thu.sh — DB thử riêng trên cùng server :5433 cho test/phép đo nạp migration CHƯA merge (luật giám sát đợt
# dot0-cam-mau, 27/10, sau sự cố khoá DB dùng chung khi đo PL15): không chạy chúng trên DB `oneinvest` dùng chung.
# Chép lược đồ + dữ liệu của oneinvest bằng pg_dump (createdb -T cần không ai nối vào oneinvest — launchd luôn nối),
# bỏ pg_cron (chỉ sống ở DB chính) và dữ liệu hai bảng staging lớn không phép đo nào dùng (stg_calendar, stg_abnb_nights).
# pg_dump chỉ lấy khoá đọc (AccessShare) trên oneinvest — không chặn đọc/ghi của job khác.
#   bash db/db-thu.sh <tên>          dựng lại từ đầu (xoá nếu có), chép từ nguồn DB_THU_NGUON (mặc định oneinvest) rồi VACUUM ANALYZE
#   bash db/db-thu.sh <tên> --xoa    xoá DB thử
#   bash db/db-thu.sh <tên> --neu-chua-co   có sẵn thì giữ nguyên (lượt chấm chạy song song nhiều lệnh trên một DB thử: dựng trước một lần)
#   bash db/db-thu.sh oneinvest_suite_<bộ> --chay <lệnh…>   chạy lệnh trên DB của riêng lượt, chép từ bản mẫu, xoá khi lệnh dừng (hồ sơ test-suite-db-thu)
#   bash db/db-thu.sh oneinvest_suite_<bộ> --chay-trong <lệnh…>   chạy lệnh trên cụm PostGIS dùng một lần, DB trống từ migration, CI=true (hồ sơ db-thu-tach-khoi-cum-that)
#   bash db/db-thu.sh --dau          in dấu lược đồ hiện tại của DB chung, kèm chi_doc=on|off của chính lời gọi (hồ sơ dau-luoc-do-ban-mau)
# Trỏ lệnh vào DB thử: DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/<tên>
set -euo pipefail
DX=(docker exec -i -e PGPASSWORD=oneinvest one-invest-db)
# Dấu lược đồ của DB chung, câu ở db/dau-luoc-do.sql (test đọc cùng tệp). Cờ chỉ đọc phải nằm trong đối số docker exec: biến môi trường
# của tiến trình gọi không vào container.
# Nguồn chép (DB_THU_NGUON): mặc định oneinvest. Máy phát triển (M5) mà oneinvest tụt migration thì chép từ bản DB máy thu
# (oneinvest_may_thu). Đọc theo thứ tự: biến môi trường → dòng DB_THU_NGUON= trong tệp vai máy (HAI_MAY_ENV, mặc định
# ~/.config/onehub/hai-may.env; dòng `DB_THU_NGUON=…` hoặc `export DB_THU_NGUON=…`, nháy và CR được bỏ, dòng chú thích không tính;
# tệp vắng thì bỏ qua; tác tử chấm không nhận biến môi trường của phiên) → oneinvest. Nguồn chỉ được đọc (dấu, pg_dump).
NGUON="${DB_THU_NGUON:-}"
if [ -z "$NGUON" ]; then
  TEP_VAI="${HAI_MAY_ENV:-$HOME/.config/onehub/hai-may.env}"
  [ -f "$TEP_VAI" ] && NGUON=$(sed -nE 's/^(export[[:space:]]+)?DB_THU_NGUON=//p' "$TEP_VAI" | tail -1 | tr -d "\"' \r")
fi
NGUON="${NGUON:-oneinvest}"
[[ "$NGUON" =~ ^oneinvest(_[a-z0-9_]+)?$ ]] && [[ ! "$NGUON" =~ ^oneinvest_suite_ ]] \
  || { echo "db-thu: nguồn chép phải là oneinvest hoặc oneinvest_<…> (không phải DB thử oneinvest_suite_*), có «${NGUON}»"; exit 2; }
DOC_CHUNG=(docker exec -i -e PGPASSWORD=oneinvest -e "PGOPTIONS=-c default_transaction_read_only=on" one-invest-db
  psql -U oneinvest -h localhost -q -At -v ON_ERROR_STOP=1 -d "$NGUON")
DAU_TEP="$(dirname "$0")/dau-luoc-do.sql"
dau_chung() { local q; q=$(cat "$DAU_TEP") || return 1; "${DOC_CHUNG[@]}" "$@" -c "$q"; }
# Dấu ghi vào bản mẫu: nguồn khác oneinvest mang tiền tố tên nguồn, để đổi nguồn là dựng lại mẫu (dữ liệu khác dù lược đồ trùng).
dau_mau() { local d; d=$(dau_chung) || return $?; if [ "$NGUON" = oneinvest ]; then echo "$d"; else echo "$NGUON:$d"; fi; }
if [ "${1:-}" = "--dau" ]; then
  dau_chung -c "SELECT 'chi_doc=' || current_setting('default_transaction_read_only')"
  exit
fi
TEN="${1:?thiếu tên DB thử}"
[[ "$TEN" =~ ^oneinvest_[a-z0-9_]+$ ]] || { echo "db-thu: tên phải dạng oneinvest_<dãy>_<việc> (không được là oneinvest)"; exit 2; }
# Đích trùng nguồn thì dropdb/createdb xoá chính bản chép nguồn (M5: bản máy thu nhiều GB, chỉ có lại ở lượt đẩy kế).
[ "$TEN" != "$NGUON" ] || { echo "db-thu: đích trùng nguồn chép «${NGUON}» — không xoá nguồn"; exit 2; }
# Bản chép DB máy thu (oneinvest_may_thu*) chỉ đường đẩy bản chép tạo: db-thu không dựng, không xoá nó, kể cả khi tệp vai máy chưa khai
# DB_THU_NGUON (nguồn rơi về oneinvest, chặn trùng nguồn ở trên không bắt được).
[[ ! "$TEN" =~ ^oneinvest_may_thu ]] || { echo "db-thu: «${TEN}» là bản chép DB máy thu — db-thu không dựng, không xoá"; exit 2; }

# --chay-trong <lệnh…>: cụm PostGIS DÙNG MỘT LẦN cho lượt (hồ sơ db-thu-tach-khoi-cum-that). Container riêng, tên theo pid,
# cổng ngẫu nhiên chỉ nghe 127.0.0.1, DB trống dựng từ migration như CI (scripts/ci-db-init.mjs), lệnh chạy với CI=true nên
# bỏ đúng ca của scripts/ci-bo-qua.json. Không lệnh nào nhắm cụm thật one-invest-db. Container xoá ở trap EXIT, kể cả khi
# lượt bị TERM/INT. Trần 2 cụm sống cùng lúc: lượt thứ ba chờ chỗ (DB_THU_TRONG_CHO_GIAY, mặc định 900), quá thì thoát 4.
# Lệnh thấy DB_THU_CONTAINER (tên container) để test soi bên trong. DB_THU_DOCKER, DB_THU_TRONG_INIT chỉ để test thay.
if [ "${2:-}" = "--chay-trong" ]; then
  [[ "$TEN" =~ ^oneinvest_suite_[a-z0-9_]+$ ]] || { echo "db-thu: --chay-trong chỉ nhận tên oneinvest_suite_<bộ>"; exit 2; }
  shift 2
  [ "$#" -gt 0 ] || { echo "db-thu: --chay-trong thiếu lệnh"; exit 2; }
  GOC="$(cd "$(dirname "$0")/.." && pwd)"
  DK="${DB_THU_DOCKER:-docker}"
  ANH="kartoza/postgis:17-3.5"  # ảnh của job pipeline trong .github/workflows/ci-test.yml
  TIEN_TO="${DB_THU_TRONG_TIEN_TO:-one-invest-db-thu-}"  # test đặt tiền tố riêng để đếm trần không lẫn lượt thật
  [[ "$TIEN_TO" =~ ^one-invest-db-thu-[a-z0-9-]*$ ]] || { echo "db-thu: tiền tố container phải bắt đầu one-invest-db-thu-"; exit 2; }
  TRAN=2
  CHO_TOI_DA="${DB_THU_TRONG_CHO_GIAY:-900}"
  KHOA_TRONG="${DB_THU_TRONG_KHOA:-/tmp/onehub-db-thu-trong.lock}"
  CT="${TIEN_TO}$$"
  t0=$(date +%s)
  # Container của lượt đã chết (SIGKILL, máy tắt) không ai dọn: đuôi là pid của chủ, pid hết sống thì xoá.
  don_ct_mo_coi() {
    local c
    for c in $("$DK" ps -a --filter "name=^${TIEN_TO}" --format '{{.Names}}'); do
      [[ "$c" =~ ^${TIEN_TO}[0-9]+$ ]] || continue
      kill -0 "${c##*-}" 2>/dev/null || "$DK" rm -f -v "$c" >/dev/null 2>&1 || true
    done
  }
  so_ct_song() { "$DK" ps --filter "name=^${TIEN_TO}" --format '{{.Names}}' | /usr/bin/grep -c . || true; }
  xoa_ct() { "$DK" rm -f -v "$CT" >/dev/null 2>&1 || echo "db-thu: chưa xoá được container $CT"; }
  trap 'exit 143' TERM
  trap 'exit 130' INT
  # Đếm chỗ và dựng container dưới một khoá: hai lượt cùng thấy một chỗ trống thì không cùng dựng.
  cho=0
  while :; do
    if mkdir "$KHOA_TRONG" 2>/dev/null; then
      echo $$ > "$KHOA_TRONG/pid"
      don_ct_mo_coi
      if [ "$(so_ct_song)" -lt "$TRAN" ]; then
        trap xoa_ct EXIT
        if ! "$DK" run -d --name "$CT" -p 127.0.0.1::5432 \
            -e POSTGRES_USER=oneinvest -e POSTGRES_PASS=oneinvest -e POSTGRES_DB="$TEN" "$ANH" >/dev/null; then
          rm -rf "$KHOA_TRONG"; echo "db-thu: dựng container $CT lỗi"; exit 1
        fi
        rm -rf "$KHOA_TRONG"
        break
      fi
      rm -rf "$KHOA_TRONG"
    else
      chu=$(cat "$KHOA_TRONG/pid" 2>/dev/null || true)
      if [ -n "$chu" ] && ! kill -0 "$chu" 2>/dev/null; then rm -rf "$KHOA_TRONG"; continue; fi
    fi
    [ "$cho" -lt "$CHO_TOI_DA" ] || { echo "db-thu: đã đủ $TRAN cụm dùng một lần, chờ quá ${CHO_TOI_DA}s — lệnh không chạy"; exit 4; }
    [ "$cho" -gt 0 ] || echo "db-thu: đã có $TRAN cụm dùng một lần đang chạy — chờ chỗ (tối đa ${CHO_TOI_DA}s)"
    sleep 3; cho=$((cho + 3))
  done
  CONG=$("$DK" port "$CT" 5432/tcp | head -1); CONG="${CONG##*:}"
  [ -n "$CONG" ] || { echo "db-thu: không đọc được cổng của $CT"; exit 1; }
  # kartoza khởi động postgres hai lần (lần dựng cụm rồi lần thật): đợi sẵn sàng ba lần liền.
  lien=0
  for _ in $(seq 1 150); do
    if "$DK" exec "$CT" pg_isready -h localhost -U oneinvest -d "$TEN" >/dev/null 2>&1; then
      lien=$((lien + 1)); [ "$lien" -ge 3 ] && break
    else lien=0; fi
    sleep 1
  done
  [ "$lien" -ge 3 ] || { echo "db-thu: $CT không sẵn sàng sau 150s"; exit 1; }
  NGUOI=oneinvest  # tài khoản thử của ảnh PostGIS dùng một lần (như service của ci-test.yml)
  # DB mang tên suite (oneinvest_suite_*), không phải «oneinvest»: rào DB thử của test (assert-rut-thay, do-lam-giau…) nhận
  # đúng tên này; DB tên oneinvest bị coi là DB chung và từ chối.
  export DATABASE_URL="postgres://$NGUOI:$NGUOI@127.0.0.1:$CONG/$TEN"
  export TEST_DATABASE_URL_ADMIN="$DATABASE_URL"
  export CI=true
  export DB_THU_CONTAINER="$CT"
  if [ -n "${DB_THU_TRONG_INIT+x}" ]; then init=(bash -c "$DB_THU_TRONG_INIT"); else init=(node "$GOC/scripts/ci-db-init.mjs"); fi
  "${init[@]}" >/dev/null || { r=$?; echo "db-thu: dựng DB trống từ migration lỗi (mã $r)"; exit "$r"; }
  echo "db-thu: cụm dùng một lần $CT cổng 127.0.0.1:$CONG — dựng cụm + migration $(( $(date +%s) - t0 )) s"
  "$@" &
  con=$!
  trap 'kill -TERM "$con" 2>/dev/null; exit 143' TERM
  trap 'kill -TERM "$con" 2>/dev/null; exit 130' INT
  r=0
  wait "$con" || r=$?
  exit "$r"
fi

if [ "${2:-}" = "--chay" ]; then
  [[ "$TEN" =~ ^oneinvest_suite_[a-z0-9_]+$ ]] || { echo "db-thu: --chay chỉ nhận tên oneinvest_suite_<bộ>"; exit 2; }
  shift 2
  [ "$#" -gt 0 ] || { echo "db-thu: --chay thiếu lệnh"; exit 2; }
  # Lệnh đã trỏ DB khác DB chung (hồ sơ tự dựng DB thử, máy khác) thì giữ nguyên.
  if [ -n "${DATABASE_URL:-}" ]; then
    u="${DATABASE_URL%%\?*}"
    noi="${u%/*}"; noi="${noi##*@}"; noi="${noi##*/}"
    # URL trỏ thẳng DB nguồn chép hay bản chép máy thu trên cụm :5433 thì từ chối: lệnh test sẽ ghi lên chính bản nguồn.
    if { [ "$noi" = "localhost:5433" ] || [ "$noi" = "127.0.0.1:5433" ]; } && { [ "${u##*/}" = "$NGUON" ] || [[ "${u##*/}" =~ ^oneinvest_may_thu ]]; } \
       && [ "${u##*/}" != "oneinvest" ]; then
      echo "db-thu: DATABASE_URL trỏ DB nguồn «${u##*/}» — --chay không chạy lệnh trên nguồn"; exit 2
    fi
    if [ "${u##*/}" != "oneinvest" ] || { [ "$noi" != "localhost:5433" ] && [ "$noi" != "127.0.0.1:5433" ]; }; then
      # Cùng tên DB ở máy chủ khác (Postgres của CI cục bộ) không phải DB chung. Kết nối quản trị của test đi theo URL này.
      export TEST_DATABASE_URL_ADMIN="${TEST_DATABASE_URL_ADMIN:-$DATABASE_URL}"
      exec "$@"
    fi
  fi
  if [ "$(docker inspect -f '{{.State.Running}}' one-invest-db 2>/dev/null || true)" != "true" ]; then
    # CI có Postgres riêng dựng từ migration. Trên máy mà thiếu container thì dừng, không được rơi về DB chung.
    [ "${CI:-}" = "true" ] && exec "$@"
    echo "db-thu: container one-invest-db không chạy — không có chỗ chép DB thử, lệnh không chạy"; exit 3
  fi
  PSQL=("${DX[@]}" psql -U oneinvest -h localhost -q -At -v ON_ERROR_STOP=1)
  MAU=oneinvest_suite_mau
  KHOA=${DB_THU_KHOA:-/tmp/onehub-db-thu-mau.lock}
  TUOI_TOI_DA=86400  # dữ liệu không cần mới từng giờ; lược đồ đổi thì dựng lại ngay
  # Mẫu còn dùng được khi cùng dấu lược đồ với DB chung và chưa quá tuổi. Dấu và giờ dựng nằm ở COMMENT, đọc không cần nối vào mẫu.
  mau_con_tot() {
    local ghi dau luc
    ghi=$("${PSQL[@]}" -d postgres -c "SELECT shobj_description(oid, 'pg_database') FROM pg_database WHERE datname = '$MAU'")
    dau=${ghi%% *}; luc=${ghi##* }
    [ -n "$ghi" ] && [ "$dau" = "$(dau_mau)" ] && [ $(( $(date +%s) - luc )) -lt "$TUOI_TOI_DA" ]
  }
  dung_mau() {
    local moi="oneinvest_suite_mau_moi_$$" dau
    dau=$(dau_mau) || return $?
    # Đường chép một DB (bên dưới) đã VACUUM ANALYZE bản mới trước khi trả về: mẫu mang thống kê sang mọi bản nhân -T.
    bash "$0" "$moi" || return $?
    "${PSQL[@]}" -d postgres -c "COMMENT ON DATABASE $moi IS '$dau $(date +%s)'" -c "ALTER DATABASE $moi ALLOW_CONNECTIONS false" \
      -c "DROP DATABASE IF EXISTS $MAU WITH (FORCE)" -c "ALTER DATABASE $moi RENAME TO $MAU"
  }
  # Nhiều bộ test cùng thấy mẫu cũ thì một bên dựng, bên kia chờ rồi xem lại. Bên dựng chết thì bên chờ dọn khoá.
  giu_mau_moi() {
    local cho=0 chu
    until mau_con_tot; do
      if mkdir "$KHOA" 2>/dev/null; then
        echo $$ > "$KHOA/pid"
        local r=0
        # Bên vừa dựng xong có thể nhả khoá ngay trước mkdir: xem lại rồi mới dựng.
        mau_con_tot || dung_mau || r=$?
        rm -rf "$KHOA"
        [ "$r" -eq 0 ] || { echo "db-thu: dựng bản mẫu lỗi"; return "$r"; }
        return 0
      fi
      chu=$(cat "$KHOA/pid" 2>/dev/null || true)
      if [ -n "$chu" ] && ! kill -0 "$chu" 2>/dev/null; then rm -rf "$KHOA"; continue; fi
      [ "$cho" -lt 900 ] || { echo "db-thu: chờ dựng bản mẫu quá 15 phút (khoá $KHOA, chủ $chu)"; return 1; }
      sleep 5; cho=$((cho + 5))
    done
  }
  # DB của lượt đã chết (bị SIGKILL, máy tắt) không ai dọn: đuôi là pid của chủ, pid hết sống thì xoá.
  don_mo_coi() {
    local d
    for d in $("${PSQL[@]}" -d postgres -c "SELECT datname FROM pg_database WHERE datname ~ '^oneinvest_suite_[a-z0-9_]+_[0-9]+\$'"); do
      kill -0 "${d##*_}" 2>/dev/null || "${DX[@]}" dropdb -U oneinvest -h localhost --force --if-exists "$d"
    done
  }
  don_mo_coi
  # Bản chép khoảng 1,4 GB mỗi lượt, đầy đĩa VM thì cả job thu cùng chết.
  con_gb=$("${DX[@]}" df -BG --output=avail /var/lib/postgresql | tail -1 | tr -dc '0-9')
  if [ -n "$con_gb" ] && [ "$con_gb" -lt 10 ]; then echo "db-thu: đĩa VM còn $con_gb GB, dưới 10 GB — không chép DB thử, lệnh không chạy"; exit 4; fi
  giu_mau_moi
  DB="${TEN}_$$"
  # Bị dừng giữa lúc chép: phiên CREATE DATABASE trên máy chủ vẫn chạy tới xong dù client đã chết, còn dropdb chưa thấy DB đó. Cắt
  # phiên ấy (Postgres tự bỏ bản chép dở) rồi mới xoá; chờ chép xong thì quá ân hạn của bên dừng lượt và DB nằm lại (M5, 22/12).
  CON=        # lệnh nền đang chờ: lượt chép, rồi lệnh của lượt
  DUNG=       # mã thoát khi đã nhận tín hiệu dừng
  CHEP_XONG=
  # Chỉ đặt cờ và báo cho lệnh nền, KHÔNG exit ở đây: tín hiệu dừng thứ hai tới đúng lúc xoa_db vừa bắt đầu mà gặp `exit` thì bước dọn
  # bị bỏ ngang (đo 4/400 lần khi hai SIGTERM cách nhau dưới 3 ms; lượt chấm 22/12 sót DB như vậy).
  nhan_dung() { DUNG=$1; [ -z "$CON" ] || kill -TERM "$CON" 2>/dev/null || true; }
  cat_phien_chep() {
    "${PSQL[@]}" -d postgres -c "SELECT /* db-thu-cat-chep */ count(pg_terminate_backend(pid)) FROM pg_stat_activity WHERE pid <> pg_backend_pid() AND starts_with(query, 'CREATE DATABASE $DB ')" 2>/dev/null || true
  }
  xoa_db() {
    local yen=0
    trap '' TERM INT  # bên gọi có thể gửi tín hiệu dừng lần nữa: bước dọn phải chạy trọn
    if [ -z "$CHEP_XONG" ]; then
      # Năm lần liền không thấy phiên nào: client vừa khởi có thể chưa kịp nối vào máy chủ. Hỏi không được (rỗng) thì không tính là yên.
      for _ in $(seq 1 60); do
        case "$(cat_phien_chep)" in 0) yen=$((yen + 1)) ;; *) yen=0 ;; esac
        [ "$yen" -lt 5 ] || break
        sleep 0.3
      done
    fi
    "${DX[@]}" dropdb -U oneinvest -h localhost --force --if-exists "$DB" >/dev/null 2>&1 || echo "db-thu: chưa xoá được $DB"
  }
  trap xoa_db EXIT
  trap 'nhan_dung 143' TERM
  trap 'nhan_dung 130' INT
  # Mẫu vừa được bên khác thay thì chép lại một lần. Chép ở nền rồi wait để tín hiệu dừng được xử lý ngay, không đợi chép xong.
  for lan in 1 2 3; do
    [ -z "$DUNG" ] || exit "$DUNG"
    "${DX[@]}" createdb -U oneinvest -h localhost -T "$MAU" "$DB" &
    CON=$!
    r=0
    [ -n "$DUNG" ] || wait "$CON" || r=$?
    [ -z "$DUNG" ] || exit "$DUNG"
    CON=
    [ "$r" -ne 0 ] || { CHEP_XONG=1; break; }
    [ "$lan" -lt 3 ] || { echo "db-thu: chép $MAU sang $DB lỗi ba lần"; exit 1; }
    sleep 3
  done
  export DATABASE_URL="postgres://oneinvest:oneinvest@localhost:5433/$DB"
  export TEST_DATABASE_URL_ADMIN="$DATABASE_URL"  # các test tự CREATE DATABASE nối vào đây, không nối vào DB chung
  export DB_THU_DB="$DB"  # pipeline-that-chia-phan: bộ chạy nhận ra DB lượt do chính db-thu dựng thì mới mở thêm thợ
  [ -z "$DUNG" ] || exit "$DUNG"
  "$@" &
  CON=$!
  r=0
  if [ -z "$DUNG" ]; then wait "$CON" || r=$?
  else kill -TERM "$CON" 2>/dev/null || true; sleep 0.5; kill -TERM "$CON" 2>/dev/null || true  # lần đầu có thể rơi vào lúc bash con chưa thay bằng lệnh
  fi
  exit "${DUNG:-$r}"
fi

if [ "${2:-}" = "--neu-chua-co" ] && "${DX[@]}" psql -U oneinvest -h localhost -d "$TEN" -Atc "SELECT 1 FROM sale_offer_records LIMIT 1" 2>/dev/null | /usr/bin/grep -q 1; then
  echo "db-thu: giữ $TEN có sẵn"; exit 0
fi
"${DX[@]}" dropdb -U oneinvest -h localhost --if-exists "$TEN"
if [ "${2:-}" = "--xoa" ]; then echo "db-thu: đã xoá $TEN"; exit 0; fi
# pipefail: pg_dump lỗi giữa ống (02/11, DDL song song trên oneinvest) mà sh vẫn thoát 0 thì để lại DB rỗng. Lỗi đó nhất thời nên thử lại.
for lan in 1 2 3; do
  "${DX[@]}" createdb -U oneinvest -h localhost "$TEN"
  "${DX[@]}" bash -c "set -o pipefail; pg_dump -U oneinvest -h localhost --no-owner --exclude-extension=pg_cron --exclude-schema=cron \
    --exclude-table-data=stg_calendar --exclude-table-data=stg_abnb_nights $NGUON \
    | psql -U oneinvest -h localhost -q -v ON_ERROR_STOP=1 $TEN" >/dev/null && break
  "${DX[@]}" dropdb -U oneinvest -h localhost --if-exists "$TEN"
  [ "$lan" -lt 3 ] || { echo "db-thu: chép $NGUON sang $TEN lỗi ba lần"; exit 1; }
  sleep 20
done
# pg_dump không mang thống kê và visibility map; bản nhân CREATE DATABASE -T không có bộ đếm thay đổi nên autovacuum không tự
# phân tích: thiếu bước này bản chép chọn kế hoạch tệ tới mức treo (GT5 E10 lát 0 treo 31 phút, 04/12). Lỗi thì xoá, không để lại
# bản thiếu thống kê.
"${DX[@]}" psql -U oneinvest -h localhost -q -At -v ON_ERROR_STOP=1 -d "$TEN" -c "VACUUM ANALYZE" \
  || { "${DX[@]}" dropdb -U oneinvest -h localhost --if-exists "$TEN"; echo "db-thu: VACUUM ANALYZE $TEN lỗi — đã xoá bản chép"; exit 1; }
echo "db-thu: $TEN dựng xong — DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/$TEN"
