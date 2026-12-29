#!/bin/bash
# check-db-autostart.sh — kiểm DB local tự chạy lại sau khi Docker hoặc máy khởi động lại (audit L7).
# Hồ sơ: _acceptance/db-tu-khoi-dong/, _acceptance/script-kiem-dung-tren-mac-mini/ (live, live-selftest).
#
#   static         cấu hình gộp (`docker compose config`) của db/docker-compose.yml có
#                  services.db.restart ∈ {unless-stopped, always}. Không cần daemon.
#   diff           cấu hình gộp của cây bỏ khoá restart == của commit trước vòng (AU7_BASE, mặc định
#                  f3cff1f) — thêm restart không được kéo theo đổi cổng, ảnh, biến, healthcheck. Volume + tên
#                  project được bỏ qua từ hồ sơ db-vao-volume (dữ liệu vào volume onehub_pgdata).
#   mutation       bốn bản compose hỏng (bỏ restart, "no", on-failure, đổi cổng) phải đỏ với thông điệp
#                  ghim; bản lành cùng thư mục phải xanh.
#   restart        daemon Docker CÁCH LY (container docker:28-dind tạm): dựng service db từ compose của
#                  cây (override chỉ thay ảnh thành alpine, bỏ cổng/volume/healthcheck — thứ được đo là
#                  restart policy của file), khởi động lại dockerd bên trong, đòi container tự về running;
#                  cùng daemon, bản bỏ restart phải ra exited. Không chạm one-invest-db: StartedAt của nó
#                  phải không đổi. Tự dọn container dind (trap EXIT/INT/TERM).
#   cleanup        lượt `restart` thoát lỗi giữa chừng (exit trong hàm, và return rồi mới exit) và lượt bị
#                  SIGTERM vẫn không để sót au7-dind-*.
#   live           CHỈ ĐỌC máy này: one-invest-db đang chạy với policy unless-stopped|always; LaunchAgent của colima
#                  (sh.brew.colima hoặc homebrew.mxcl.colima, tuỳ bản Homebrew) có tệp plist, RunAtLoad=true, đang nạp,
#                  và launchd đang giữ colima: tác vụ có PID, tiến trình đã sống từ 60 giây. Mỗi mắt xích hỏng một dòng FAIL.
#                  Xanh chỉ nói về lúc chạy lệnh, KHÔNG bảo đảm lần khởi động sau DB sẽ tự lên.
#   live-selftest  bộ đọc của live chạy trên bản chép plist + JSON inspect thật đã làm hỏng phải đỏ. Phần launchctl chép từ
#                  một tác vụ khác đang chạy thật trên máy, nên không phụ thuộc colima đang sống hay không.
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SELF="$ROOT/scripts/$(basename "$0")"
MODE="${1:-}"
COMPOSE="$ROOT/db/docker-compose.yml"
BASE="${AU7_BASE:-f3cff1f}"
DB=one-invest-db
# Homebrew đổi tiền tố nhãn giữa các bản: máy thu hôm nay là sh.brew.colima, máy cũ là homebrew.mxcl.colima.
NHAN_COLIMA="sh.brew.colima homebrew.mxcl.colima"
LA_DIR="$HOME/Library/LaunchAgents"
SONG_TOI_THIEU=60 # giây; tác vụ thoát rồi được launchd chạy lại liên tục thì không lượt nào sống tới mức này
DIND_IMG=docker:28-dind
APP_IMG=alpine:3.20
FAIL=0
pass() { echo "PASS $*"; }
fail() { echo "FAIL $*"; FAIL=1; }

# Giá trị restart của service db trong cấu hình gộp; "(vắng)" khi không khai, "(lỗi)" khi compose hỏng.
restart_of() {
  local js
  js=$(docker compose -p au7cmp -f "$1" config --format json 2>/dev/null) || { echo "(lỗi)"; return; }
  jq -r '.services.db.restart // "(vắng)"' <<<"$js"
}

check_static() { # $1 = tệp compose
  local v; v=$(restart_of "$1")
  case "$v" in
    unless-stopped|always) pass "compose db.restart=$v" ;;
    *) fail "compose db.restart=$v (cần unless-stopped|always)" ;;
  esac
}

check_diff() { # $1 = tệp compose
  local t a b; t=$(mktemp -d)
  if ! git -C "$ROOT" show "$BASE:db/docker-compose.yml" > "$t/base.yml" 2>/dev/null; then
    fail "không đọc được db/docker-compose.yml ở $BASE"; rm -rf "$t"; return
  fi
  # Volume và tên project đổi có chủ đích ở hồ sơ db-vao-volume (Hỏi-2, Mạnh duyệt 29/10): dữ liệu vào volume
  # onehub_pgdata, project onehub-db. HT8 (24/11) chỉ nghe 127.0.0.1 + bốn biến tham số + shm_size: bỏ khỏi phép so. Ảnh, tên
  # container, số cổng, biến cũ, healthcheck vẫn được canh như AU7.
  local bo='del(.services.db.restart, .services.db.volumes, .volumes, .name, .services.db.ports[]?.host_ip, .services.db.shm_size, .services.db.environment.SHARED_BUFFERS, .services.db.environment.WORK_MEM, .services.db.environment.MAINTENANCE_WORK_MEM, .services.db.environment.EXTRA_CONF)'
  a=$(docker compose -p au7cmp -f "$1" config --format json 2>/dev/null | jq -S "$bo")
  b=$(docker compose -p au7cmp -f "$t/base.yml" config --format json 2>/dev/null | jq -S "$bo")
  if [ -z "$a" ] || [ -z "$b" ]; then
    fail "không gộp được cấu hình để so (cây hoặc $BASE)"
  elif [ "$a" = "$b" ]; then
    pass "compose khớp commit trước vòng ($BASE) ngoài khoá restart"
  else
    fail "compose lệch commit trước vòng ($BASE) ngoài khoá restart"
    diff <(echo "$b") <(echo "$a") | head -20
  fi
  rm -rf "$t"
}

# Chép `launchctl list <nhãn>` của từng nhãn colima vào $1/<nhãn>; nhãn không nạp thì không có tệp.
chep_launchctl() { # $1 = thư mục đích
  local l
  for l in $NHAN_COLIMA; do launchctl list "$l" > "$1/$l" 2>/dev/null || rm -f "$1/$l"; done
}

pid_cua() { sed -n 's/^[[:space:]]*"PID" = \([0-9][0-9]*\);.*/\1/p' "$1" 2>/dev/null; } # $1 = bản chép launchctl list

# Nhãn colima đang dùng, chỉ xét nhãn có tệp plist: ưu tiên nhãn có PID, rồi nhãn đang nạp, rồi nhãn đầu. Rỗng khi không có plist nào.
chon_nhan() { # $1 = thư mục LaunchAgents, $2 = thư mục bản chép launchctl
  local l dau="" nap=""
  for l in $NHAN_COLIMA; do
    [ -f "$1/$l.plist" ] || continue
    [ -n "$(pid_cua "$2/$l")" ] && { echo "$l"; return; }
    [ -z "$nap" ] && [ -f "$2/$l" ] && nap=$l
    [ -z "$dau" ] && dau=$l
  done
  echo "${nap:-$dau}"
}

# Số giây tiến trình $1 đã sống. etime của ps có ba dạng: mm:ss, hh:mm:ss, dd-hh:mm:ss; `10#` để 08, 09 không bị đọc theo hệ tám.
tuoi_giay() {
  local e re='^(([0-9]+)-)?(([0-9]+):)?([0-9]+):([0-9]+)$'
  e=$(ps -o etime= -p "$1" 2>/dev/null | tr -d '[:space:]')
  [[ "$e" =~ $re ]] || return 1
  echo $(( 10#${BASH_REMATCH[2]:-0} * 86400 + 10#${BASH_REMATCH[4]:-0} * 3600 + 10#${BASH_REMATCH[5]} * 60 + 10#${BASH_REMATCH[6]} ))
}

# LastExitStatus là trạng thái kiểu wait(2): 7 bit thấp khác 0 là số tín hiệu, còn lại mã thoát nằm ở byte trên.
lan_cuoi() { # $1 = bản chép launchctl list
  local s; s=$(sed -n 's/^[[:space:]]*"LastExitStatus" = \([0-9][0-9]*\);.*/\1/p' "$1")
  if [ -z "$s" ]; then echo "không rõ (launchctl không in LastExitStatus)"
  elif [ $((s & 127)) != 0 ]; then echo "chết vì tín hiệu $((s & 127))"
  elif [ "$s" = 0 ]; then echo "thoát 0 hoặc chưa chạy lần nào"
  else echo "thoát $((s / 256))"
  fi
}

check_container() { # $1 = JSON docker inspect
  local pol st
  if [ "$(jq -r 'length' "$1" 2>/dev/null)" != 1 ]; then
    fail "$DB: docker inspect không trả về container nào (container không có, hoặc Docker không trả lời)"; return
  fi
  pol=$(jq -r '.[0].HostConfig.RestartPolicy.Name // "(vắng)"' "$1" 2>/dev/null || echo "(lỗi)")
  st=$(jq -r '.[0].State.Status // "(vắng)"' "$1" 2>/dev/null || echo "(lỗi)")
  case "$pol" in
    unless-stopped|always) pass "$DB policy=$pol" ;;
    *) fail "$DB policy=$pol (cần unless-stopped|always)" ;;
  esac
  [ "$st" = running ] && pass "$DB status=running" || fail "$DB status=$st"
}

# Mắt xích thiếu làm các mắt xích sau nó vô nghĩa (không plist, không nạp) thì dừng ở đó: mỗi chỗ hỏng một dòng FAIL.
check_colima() { # $1 = thư mục LaunchAgents, $2 = thư mục bản chép launchctl
  local nhan ral pid tuoi
  nhan=$(chon_nhan "$1" "$2")
  if [ -z "$nhan" ]; then
    fail "colima không có tệp plist nào trong LaunchAgents (đã tìm: ${NHAN_COLIMA// /, })"; return
  fi
  ral=$(plutil -extract RunAtLoad raw -o - "$1/$nhan.plist" 2>/dev/null) || ral="(vắng)"
  [ "$ral" = true ] && pass "colima RunAtLoad=true" || fail "colima RunAtLoad=${ral:-(vắng)}"
  if [ ! -f "$2/$nhan" ]; then fail "$nhan không nạp trong launchctl"; return; fi
  pass "$nhan đang nạp trong launchctl"
  pid=$(pid_cua "$2/$nhan")
  if [ -z "$pid" ]; then
    fail "tác vụ $nhan không có PID: launchd không giữ colima, lần cuối $(lan_cuoi "$2/$nhan")"
  elif ! tuoi=$(tuoi_giay "$pid"); then
    fail "tác vụ $nhan có PID $pid nhưng tiến trình không còn: chờ một phút rồi chạy lại"
  elif [ "$tuoi" -lt "$SONG_TOI_THIEU" ]; then
    fail "tác vụ $nhan mới chạy $tuoi giây: chờ một phút rồi chạy lại"
  else
    pass "launchd đang giữ colima: tác vụ $nhan có PID $pid, đã sống $tuoi giây"
  fi
}

check_live() { # $1 = JSON docker inspect, $2 = thư mục LaunchAgents, $3 = thư mục bản chép launchctl
  check_container "$1"
  check_colima "$2" "$3"
}

# Chép `launchctl list` của một tác vụ KHÁC colima đang chạy thật từ 60 giây trở lên, làm mẫu «launchd đang giữ». Không in nhãn ấy ra.
chep_tac_vu_song() { # $1 = tệp đích
  local pid nhan tuoi
  while read -r pid nhan; do
    case " $NHAN_COLIMA " in *" $nhan "*) continue ;; esac
    tuoi=$(tuoi_giay "$pid") && [ "$tuoi" -ge "$SONG_TOI_THIEU" ] || continue
    launchctl list "$nhan" > "$1" 2>/dev/null && [ "$(pid_cua "$1")" = "$pid" ] && return 0
  done < <(launchctl list | awk '$1 ~ /^[0-9]+$/ { print $1, $3 }')
  return 1
}

# Chạy một bộ kiểm trên một fixture, đòi đúng chiều + thông điệp ghim. $1 nhãn, $2 0|đỏ, $3 thông điệp ghim
# (rỗng khi chờ xanh), còn lại: lệnh kiểm.
expect() {
  local label="$1" want="$2" msg="$3" out rc; shift 3
  out=$( FAIL=0; "$@"; exit $FAIL ); rc=$?
  if [ "$want" = 0 ]; then
    [ $rc = 0 ] && pass "$label xanh" || { fail "$label lẽ ra xanh"; echo "$out"; }
  elif [ $rc != 0 ] && grep -qF "$msg" <<<"$out"; then
    pass "$label đỏ — $msg"
  else
    fail "$label lẽ ra đỏ với «${msg}» (rc=$rc)"; echo "$out"
  fi
}

started_at() { docker inspect -f '{{.State.StartedAt}}' "$1" 2>/dev/null; }
valid_ts() { [[ "$1" =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2} ]]; }
# Đếm container dind theo tiền tố tên — mỗi lượt có nhãn riêng (AU7_TAG) để hai lượt chạy song song không đếm lẫn nhau.
leftovers() { docker ps -aq --filter "name=au7-dind-$1" | wc -l | tr -d ' '; }

ensure_img() { docker image inspect "$1" >/dev/null 2>&1 || docker pull -q "$1" >/dev/null; }

# Chờ dockerd trong dind tối đa 120 giây (máy tải cao từng cần > 60 giây); quá hạn thì in đuôi log dind.
wait_dockerd() { # $1 = container dind
  local i; for i in $(seq 1 120); do docker exec "$1" docker info >/dev/null 2>&1 && return 0; sleep 1; done
  echo "--- đuôi log $1:"; docker logs --tail 15 "$1" 2>&1
  return 1
}

# DIND_NAME/DIND_TMP là biến toàn cục, không `local`: trap EXIT chạy SAU khi run_restart đã return, lúc
# biến cục bộ đã mất — với `local` mọi đường lỗi dùng `return` sẽ để sót container dind privileged.
DIND_NAME=""; DIND_TMP=""
dind_cleanup() {
  [ -n "$DIND_NAME" ] && docker rm -fv "$DIND_NAME" >/dev/null 2>&1
  [ -n "$DIND_TMP" ] && rm -rf "$DIND_TMP"
  DIND_NAME=""; DIND_TMP=""
}

run_restart() {
  local name="au7-dind-${AU7_TAG:-r$$}-$$" t keep ctrl h0 h1 d0 d1 i
  t=$(mktemp -d); DIND_TMP="$t"
  trap dind_cleanup EXIT
  trap 'exit 143' TERM
  trap 'exit 130' INT
  h0=$(started_at "$DB")
  if valid_ts "$h0"; then pass "$DB StartedAt đọc được trước lượt: $h0"; else fail "$DB StartedAt không đọc được (\"$h0\")"; fi
  ensure_img "$DIND_IMG" || { fail "không có ảnh $DIND_IMG"; return; }
  ensure_img "$APP_IMG" || { fail "không có ảnh $APP_IMG"; return; }
  DIND_NAME="$name"
  docker run -d --privileged --name "$name" -e DOCKER_TLS_CERTDIR= "$DIND_IMG" >/dev/null || { fail "không dựng được $name"; return; }
  wait_dockerd "$name" || { fail "dockerd trong $name không lên"; return; }
  # Móc phá-thử cho chế độ cleanup — lượt thật không đặt hai biến này.
  [ "${AU7_FAIL_AFTER:-}" = dind ] && { echo "ép thoát lỗi sau khi dựng $name"; exit 3; }
  [ "${AU7_SLEEP_AFTER:-}" = dind ] && { echo "chờ tín hiệu sau khi dựng $name"; sleep 300 & wait $!; }
  docker save "$APP_IMG" | docker exec -i "$name" docker load -q >/dev/null
  # Bản đối chứng: chính compose của cây, bỏ dòng restart.
  grep -v '^    restart:' "$COMPOSE" > "$t/ctrl.yml"
  cp "$COMPOSE" "$t/keep.yml"
  for p in keep ctrl; do
    cat > "$t/ov-$p.yml" <<EOF
services:
  db:
    container_name: au7-$p
    image: $APP_IMG
    command: ["sleep", "infinity"]
    healthcheck: !reset {}
    ports: !reset []
    volumes: !reset []
EOF
  done
  docker exec "$name" mkdir -p /w
  # Móc phá-thử: đường lỗi dùng `return` (như compose up hỏng) — phải dọn bằng trap EXIT sau khi hàm đã thoát.
  [ "${AU7_FAIL_AFTER:-}" = compose ] && { fail "ép lỗi compose up sau khi dựng $name"; return; }
  for f in keep.yml ctrl.yml ov-keep.yml ov-ctrl.yml; do docker cp "$t/$f" "$name:/w/$f" >/dev/null; done
  for p in keep ctrl; do
    docker exec "$name" docker compose -p "$p" -f "/w/$p.yml" -f "/w/ov-$p.yml" up -d >/dev/null 2>&1 \
      || { fail "compose up ($p) trong daemon cách ly lỗi"; return; }
  done
  keep=$(docker exec "$name" docker inspect -f '{{.HostConfig.RestartPolicy.Name}} {{.State.Status}}' au7-keep)
  ctrl=$(docker exec "$name" docker inspect -f '{{.HostConfig.RestartPolicy.Name}} {{.State.Status}}' au7-ctrl)
  [ "$keep" = "unless-stopped running" ] || [ "$keep" = "always running" ] \
    && pass "trước khởi động lại (compose của cây): policy=${keep% *}, ${keep#* }" \
    || fail "trước khởi động lại (compose của cây): $keep"
  [ "$ctrl" = "no running" ] && pass "trước khởi động lại (đối chứng bỏ restart): policy=no, running" \
    || fail "trước khởi động lại (đối chứng): $ctrl"
  d0=$(started_at "$name")
  docker restart "$name" >/dev/null || { fail "không khởi động lại được $name"; return; }
  wait_dockerd "$name" || { fail "dockerd trong $name không lên lại"; return; }
  d1=$(started_at "$name")
  if valid_ts "$d0" && valid_ts "$d1" && [ "$d0" != "$d1" ]; then
    pass "đối chứng dương: StartedAt của daemon cách ly đổi ($d0 → $d1) — thước StartedAt phân biệt được"
  else
    fail "đối chứng dương: StartedAt daemon cách ly không đổi hoặc không đọc được ($d0 → $d1)"
  fi
  for i in $(seq 1 20); do
    keep=$(docker exec "$name" docker inspect -f '{{.State.Status}}' au7-keep 2>/dev/null)
    [ "$keep" = running ] && break; sleep 1
  done
  ctrl=$(docker exec "$name" docker inspect -f '{{.State.Status}}' au7-ctrl 2>/dev/null)
  [ "$keep" = running ] && pass "sau khi dockerd cách ly khởi động lại: compose của cây → running, không lệnh tay" \
    || fail "sau khi dockerd cách ly khởi động lại: compose của cây → $keep"
  [ "$ctrl" = exited ] && pass "đối chứng: bỏ restart → exited sau khởi động lại" \
    || fail "đối chứng: bỏ restart → $ctrl — thước không phân biệt được"
  dind_cleanup; trap - EXIT
  [ "$(leftovers "${name#au7-dind-}")" = 0 ] && pass "không còn container $name sau khi dọn" || fail "còn container $name sau khi dọn"
  h1=$(started_at "$DB")
  if valid_ts "$h0" && [ "$h0" = "$h1" ]; then pass "$DB StartedAt không đổi ($h1)"; else fail "$DB StartedAt đổi hoặc không đọc được ($h0 → $h1)"; fi
}

run_cleanup() {
  local h0 h1 out rc pid i n tag="c$$"
  h0=$(started_at "$DB")
  valid_ts "$h0" && pass "$DB StartedAt đọc được trước lượt: $h0" || fail "$DB StartedAt không đọc được (\"$h0\")"
  [ "$(leftovers "$tag-")" = 0 ] || { fail "đã có container au7-dind-$tag-* từ trước — dọn tay rồi chạy lại"; return; }
  out=$(AU7_TAG=$tag AU7_FAIL_AFTER=dind bash "$SELF" restart 2>&1); rc=$?
  if [ $rc != 0 ] && grep -qF "ép thoát lỗi sau khi dựng" <<<"$out"; then
    [ "$(leftovers "$tag-")" = 0 ] && pass "lượt ép thoát lỗi (rc=$rc) — không còn container au7-dind-*" \
      || { fail "lượt ép thoát lỗi để sót container au7-dind-*"; docker ps -aq --filter "name=au7-dind-$tag-" | xargs -r docker rm -fv >/dev/null; }
  else
    fail "lượt ép thoát lỗi không tới điểm ép (rc=$rc)"; echo "$out" | tail -5
  fi
  out=$(AU7_TAG=$tag AU7_FAIL_AFTER=compose bash "$SELF" restart 2>&1); rc=$?
  if [ $rc != 0 ] && grep -qF "ép lỗi compose up sau khi dựng" <<<"$out"; then
    [ "$(leftovers "$tag-")" = 0 ] && pass "lượt lỗi thoát bằng return (rc=$rc) — không còn container au7-dind-*" \
      || { fail "lượt lỗi thoát bằng return để sót container au7-dind-*"; docker ps -aq --filter "name=au7-dind-$tag-" | xargs -r docker rm -fv >/dev/null; }
  else
    fail "lượt lỗi return không tới điểm ép (rc=$rc)"; echo "$out" | tail -5
  fi
  AU7_TAG=$tag AU7_SLEEP_AFTER=dind bash "$SELF" restart >/dev/null 2>&1 & pid=$!
  n=0; for i in $(seq 1 90); do n=$(leftovers "$tag-"); [ "$n" -ge 1 ] && break; sleep 1; done
  if [ "$n" -ge 1 ]; then
    pass "đối chứng dương: thấy $n container au7-dind-* khi lượt đang chạy"
    sleep 2; kill -TERM "$pid"; wait "$pid"; rc=$?
    [ "$(leftovers "$tag-")" = 0 ] && pass "lượt bị SIGTERM (rc=$rc) — không còn container au7-dind-*" \
      || { fail "lượt bị SIGTERM để sót container au7-dind-*"; docker ps -aq --filter "name=au7-dind-$tag-" | xargs -r docker rm -fv >/dev/null; }
  else
    fail "lượt SIGTERM không dựng được daemon cách ly"; kill -TERM "$pid" 2>/dev/null; wait "$pid"
  fi
  h1=$(started_at "$DB")
  if valid_ts "$h0" && [ "$h0" = "$h1" ]; then pass "$DB StartedAt không đổi qua ba lượt ($h1)"; else fail "$DB StartedAt đổi ($h0 → $h1)"; fi
}

case "$MODE" in
  static) check_static "$COMPOSE" ;;
  diff) check_diff "$COMPOSE" ;;
  mutation)
    T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
    cp "$COMPOSE" "$T/ok.yml"
    grep -v '^    restart:' "$COMPOSE" > "$T/bo-dong.yml"
    sed 's/^    restart: .*/    restart: "no"/' "$COMPOSE" > "$T/no.yml"
    sed 's/^    restart: .*/    restart: on-failure/' "$COMPOSE" > "$T/on-failure.yml"
    sed 's/5433:5432/5434:5432/' "$COMPOSE" > "$T/cong-5434.yml"
    for m in bo-dong no on-failure cong-5434; do
      cmp -s "$T/ok.yml" "$T/$m.yml" && fail "đột biến $m không đổi tệp — sed không khớp compose"
    done
    expect "bản lành (static)" 0 "" check_static "$T/ok.yml"
    expect "bản lành (diff)" 0 "" check_diff "$T/ok.yml"
    expect "đột biến bo-dong" do "FAIL compose db.restart=(vắng)" check_static "$T/bo-dong.yml"
    expect "đột biến no" do "FAIL compose db.restart=no" check_static "$T/no.yml"
    expect "đột biến on-failure" do "FAIL compose db.restart=on-failure" check_static "$T/on-failure.yml"
    expect "đột biến cong-5434" do "FAIL compose lệch commit trước vòng" check_diff "$T/cong-5434.yml"
    ;;
  restart) run_restart ;;
  cleanup) run_cleanup ;;
  live)
    T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
    docker inspect "$DB" > "$T/inspect.json" 2>/dev/null || echo '[]' > "$T/inspect.json"
    mkdir "$T/lc"; chep_launchctl "$T/lc"
    check_live "$T/inspect.json" "$LA_DIR" "$T/lc"
    ;;
  live-selftest)
    # Mỗi mẫu là một thư mục LaunchAgents (la-*) và một thư mục bản chép launchctl (lc-*) chỉ có nhãn colima của máy này.
    T=$(mktemp -d); NGU=""; trap '[ -n "$NGU" ] && kill "$NGU" 2>/dev/null; rm -rf "$T"' EXIT
    mkdir "$T/lc-may" "$T/la" "$T/la-off" "$T/la-rong" "$T/lc" "$T/lc-khong-pid" "$T/lc-pid-moi"
    docker inspect "$DB" > "$T/inspect.json" 2>/dev/null || { fail "không đọc được docker inspect $DB để dựng fixture"; exit 1; }
    chep_launchctl "$T/lc-may"
    NHAN=$(chon_nhan "$LA_DIR" "$T/lc-may")
    [ -n "$NHAN" ] || { fail "không có tệp plist nào của colima để dựng fixture (đã tìm: ${NHAN_COLIMA// /, })"; exit 1; }
    cp "$LA_DIR/$NHAN.plist" "$T/la/" || { fail "không chép được $LA_DIR/$NHAN.plist để dựng fixture"; exit 1; }
    chep_tac_vu_song "$T/lc/$NHAN" || { fail "không tìm được tác vụ launchd nào đang chạy từ $SONG_TOI_THIEU giây để dựng fixture"; exit 1; }
    jq '.[0].HostConfig.RestartPolicy.Name="no"' "$T/inspect.json" > "$T/inspect-no.json"
    cp "$T/la/$NHAN.plist" "$T/la-off/" && plutil -replace RunAtLoad -bool false "$T/la-off/$NHAN.plist"
    sed -e '/"PID" = /d' -e 's/"LastExitStatus" = [0-9]*;/"LastExitStatus" = 256;/' "$T/lc/$NHAN" > "$T/lc-khong-pid/$NHAN"
    sleep 300 >/dev/null 2>&1 & NGU=$!
    sed "s/\"PID\" = [0-9]*;/\"PID\" = $NGU;/" "$T/lc/$NHAN" > "$T/lc-pid-moi/$NHAN"
    expect "bản chép nguyên vẹn" 0 "" check_live "$T/inspect.json" "$T/la" "$T/lc"
    expect "plist RunAtLoad=false" do "FAIL colima RunAtLoad=false" check_live "$T/inspect.json" "$T/la-off" "$T/lc"
    expect "inspect RestartPolicy=no" do "FAIL $DB policy=no" check_live "$T/inspect-no.json" "$T/la" "$T/lc"
    expect "tác vụ không PID, thoát 1" do "FAIL tác vụ $NHAN không có PID: launchd không giữ colima, lần cuối thoát 1" \
      check_live "$T/inspect.json" "$T/la" "$T/lc-khong-pid"
    expect "tác vụ PID mới sinh" do "FAIL tác vụ $NHAN mới chạy" check_live "$T/inspect.json" "$T/la" "$T/lc-pid-moi"
    expect "không plist nào" do "FAIL colima không có tệp plist nào" check_live "$T/inspect.json" "$T/la-rong" "$T/lc"
    kill "$NGU" 2>/dev/null; wait "$NGU" 2>/dev/null; NGU=""
    ;;
  *) echo "dùng: $0 static|diff|mutation|restart|cleanup|live|live-selftest" >&2; exit 2 ;;
esac
[ $FAIL = 0 ] && echo "check-db-autostart $MODE: ĐẠT" || echo "check-db-autostart $MODE: KHÔNG ĐẠT"
exit $FAIL
