#!/bin/bash
# thu-may-ao.sh — HT73: thử tác vụ gỡ trên một máy ảo colima RIÊNG ở M5. Chạy ngay trên M5, từ checkout có nhánh này.
#
#   thu-may-ao.sh dau-vet            E1: dấu vết 17/12, chiều đỏ và bốn ca xanh
#   thu-may-ao.sh khong-cham-nham    E2: máy ảo sống thì không đụng, dữ liệu còn nguyên
#   thu-may-ao.sh dien-tap           E8: chính lệnh cài và diễn tập của cai.sh, rồi một lượt cấy lỗi
#   thu-may-ao.sh don                gỡ mọi thứ bộ thử này tạo
#
# Máy ảo ht73-thu: 1 nhân, 2 GB; mọi thứ nằm dưới ~/ht73-thu. Không đụng colima thật, context Docker, ~/.ssh/config, ~/Library/LaunchAgents.
# Ảnh postgres chép từ Docker thật của M5 (chỉ đọc), không tải gì. Từ chối chạy trên máy thu.
set -u
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"
CHE_DO="${1:-}"
export PATH="/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin"
if grep -qx 'VAI=may-thu' "$HOME/.config/onehub/hai-may.env" 2>/dev/null; then echo "TỪ CHỐI: không thử trên máy thu"; exit 2; fi

THU="$HOME/ht73-thu"; TEN=ht73-thu; ANH=postgres:16-alpine
DOCKER_THAT="unix://$HOME/.colima/default/docker.sock"
export COLIMA_HOME="$THU/colima" DOCKER_CONFIG="$THU/docker"
export CTL_CHO_SOAT=40 CTL_HO_SO="$TEN" CTL_NHAN_COLIMA="$TEN.colima" CTL_NHAN_GO="$TEN.colima-tu-len"
export CTL_LIMA_HOME="$COLIMA_HOME/_lima" CTL_MAY_AO="colima-$TEN" CTL_CONTAINER=ht73-db CTL_LUU="$THU/luu"
export CTL_DOCKER_HOST="unix://$COLIMA_HOME/$TEN/docker.sock"
export CTL_GOC="$GOC" CTL_THU_MUC_PLIST="$THU/plist" CTL_PLIST_COLIMA="$THU/plist/$TEN.colima.plist" CTL_LOG="$THU/go.log"
export CTL_TEP_VAI="$THU/vai.env" CTL_KHOA_S4="$THU/s4.json" CTL_SAO_LUU="$THU/sao-luu.json"
CTL_PLIST_BIEN=""
for b in COLIMA_HOME DOCKER_CONFIG CTL_NHAN_COLIMA CTL_LIMA_HOME CTL_MAY_AO CTL_CONTAINER CTL_LUU CTL_DOCKER_HOST; do
  CTL_PLIST_BIEN="$CTL_PLIST_BIEN
    <key>$b</key><string>${!b}</string>"
done
export CTL_PLIST_BIEN

CTL_CHI_NAP=1; . "$GOC/scripts/colima-tu-len/chay.sh"; unset CTL_CHI_NAP
CAI="$GOC/scripts/colima-tu-len/cai.sh"
LOG_COLIMA="$THU/colima.log"
D() { docker -H "$CTL_DOCKER_HOST" "$@"; }
DO=0
dat() { echo "  ĐẠT  $*"; }
do_() { echo "  ĐỎ   $*"; DO=1; }
xet() { local m="$1"; shift; if "$@" >/dev/null 2>&1; then dat "$m"; else do_ "$m"; fi; }

# ── nền của M5 không được đổi ────────────────────────────────────────────────────────────────────────────────────────────
# Chỉ so container đã sống trên 1 giờ: lượt chấm của dãy khác tạo và xoá container liên tục.
nen_m5() {
  ps -axww -o pid=,command= | grep "limactl hostagent" | grep -F "$HOME/.colima/_lima/" | awk '{ print "máy ảo thật " $1 }'
  env -u DOCKER_CONFIG docker context ls --format '{{.Name}} {{.Current}} {{.DockerEndpoint}}'
  shasum "$HOME/.ssh/config" 2>/dev/null; ls "$HOME/Library/LaunchAgents" | shasum
}
container_lau() { docker -H "$DOCKER_THAT" ps -q | xargs docker -H "$DOCKER_THAT" inspect -f '{{.State.StartedAt}} {{.Name}}' | awk -v m="$(date -u -v-1H +%Y-%m-%dT%H:%M:%S)" '$1 < m' | sort; }

giu_may_ao() { tien_trinh | grep -F "limactl hostagent " | grep -F -- " $TEP_HA " | awk '{ print $1 }'; }
giu_mang() { tien_trinh | grep -F "limactl usernet " | grep -F -- " $TEP_USERNET " | awk '{ print $1 }'; }
go_nhan() { local i; launchctl bootout "$CTL_MIEN/$1" 2>/dev/null; for i in $(seq 1 30); do da_nap "$1" || return 0; sleep 1; done; return 1; }

don() {
  [ -d "$THU" ] || return 0
  go_nhan "$CTL_NHAN_GO"; go_nhan "$CTL_NHAN_COLIMA"
  co_han 200 colima delete "$TEN" --data --force >/dev/null 2>&1
  local p; for p in $(giu_may_ao) $(giu_mang); do kill -9 "$p" 2>/dev/null; done   # chỉ tiến trình của máy ảo thử
  [ -f "$THU/la.pid" ] && kill "$(cat "$THU/la.pid")" 2>/dev/null
  rm -rf "$HOME/ht73-thu"
}

dung_nen() {
  [ -e "$THU" ] && { echo "còn sót $THU từ lượt trước: dọn"; don; }
  mkdir -p "$COLIMA_HOME" "$DOCKER_CONFIG" "$THU/plist" "$THU/luu" || exit 2
  echo "VAI=may-thu" > "$CTL_TEP_VAI"; echo '{ "phien": "THU" }' > "$CTL_KHOA_S4"; echo "{\"lan_ok_cuoi\":\"$(date -u +%FT%TZ)\"}" > "$CTL_SAO_LUU"
  # Cùng khuôn plist Homebrew của Mac mini: RunAtLoad, KeepAlive chỉ khi thoát êm, `colima start -f`.
  cat > "$CTL_PLIST_COLIMA" <<P
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>$CTL_NHAN_COLIMA</string>
  <key>ProgramArguments</key><array><string>/opt/homebrew/opt/colima/bin/colima</string><string>start</string><string>$TEN</string><string>-f</string></array>
  <key>EnvironmentVariables</key><dict><key>PATH</key><string>/opt/homebrew/bin:/opt/homebrew/sbin:/usr/bin:/bin:/usr/sbin:/sbin</string>
    <key>COLIMA_HOME</key><string>$COLIMA_HOME</string><key>DOCKER_CONFIG</key><string>$DOCKER_CONFIG</string></dict>
  <key>KeepAlive</key><dict><key>SuccessfulExit</key><true/></dict>
  <key>RunAtLoad</key><true/>
  <key>StandardOutPath</key><string>$LOG_COLIMA</string><key>StandardErrorPath</key><string>$LOG_COLIMA</string>
  <key>WorkingDirectory</key><string>$HOME</string>
</dict></plist>
P
  echo "$(colima version | head -1) · $(limactl --version) · macOS $(sw_vers -productVersion)"
  colima start "$TEN" --cpu 1 --memory 2 --disk 10 --root-disk 10 --vm-type vz --network-address=false --activate=false --ssh-config=false > "$THU/dung.log" 2>&1 \
    || { echo "không dựng được máy ảo thử"; tail -20 "$THU/dung.log"; return 1; }
  docker -H "$DOCKER_THAT" save "$ANH" | D load -q || return 1
  D run -d --name ht73-db --restart unless-stopped -e POSTGRES_USER=oneinvest -e POSTGRES_PASSWORD=oneinvest -e POSTGRES_DB=oneinvest "$ANH" >/dev/null || return 1
  cho_len 60 || return 1
  sql "create table thu as select i, md5(i::text) as v from generate_series(1, 100000) i"
  nohup /bin/sleep 14400 >/dev/null 2>&1 & echo $! > "$THU/la.pid"; LA=$!
}
sql() { D exec -e PGPASSWORD=oneinvest ht73-db psql -U oneinvest -h localhost -d oneinvest -Atqc "$1" 2>/dev/null; }
bam() { sql "select count(*) || ' ' || md5(string_agg(v, '' order by i)) from ${1:-thu}"; }
cho_len() { local d; d=$(bay_gio); while ! { db_len && [ "$(sql 'select 1')" = 1 ]; }; do [ $(($(bay_gio) - d)) -lt "$1" ] || return 1; sleep 1; done; echo $(($(bay_gio) - d)) > "$THU/giay"; }

# Docker trong máy ảo bật lại một lần, một tới ba giây sau khi máy ảo sẵn sàng. Máy ảo vừa bị giết có thể mất hơn 60 giây mới sẵn sàng, nên
# phải thấy colima báo dựng xong trước, rồi mới chờ container chạy liền 60 giây và lấy mốc.
cho_dung_xong() { local i; for i in $(seq 1 150); do grep -q 'msg=done' "$LOG_COLIMA" && return 0; sleep 2; done; return 1; }
cho_yen() { local i t; for i in $(seq 1 100); do t=$(db_tuoi); [ -n "$t" ] && [ "$t" -ge "$CTL_ON_DINH" ] && return 0; sleep 2; done; return 1; }
# Mac mini hôm nay: tác vụ colima đã nạp mà không có tiến trình, máy ảo do người gọi `colima start` dựng lên.
canh_mac_mini() {
  sap; danh_dau "$LA" "$TEP_HA" "$TEP_VZ"; nap_colima; sleep 20
  xet "dựng cảnh Mac mini hôm nay: tác vụ colima đã nạp, không có tiến trình" test -z "$(tac_vu "$CTL_NHAN_COLIMA" pid)"
  rm -f "$TEP_HA" "$TEP_VZ"; colima start "$TEN" >> "$THU/dung.log" 2>&1; cho_len 60; cho_yen
}

# ── dấu vết 17/12 ────────────────────────────────────────────────────────────────────────────────────────────────────────
sap() { # như mất điện: mọi tiến trình của máy ảo chết ngay, tệp ở lại
  local p; for p in $(giu_may_ao) $(giu_mang); do kill -9 "$p"; done
  go_nhan "$CTL_NHAN_GO"; go_nhan "$CTL_NHAN_COLIMA"; sleep 1
}
danh_dau() { # $1 = số ghi vào tệp, còn lại = tệp được ghi; tệp không nêu thì vắng
  local so="$1" t; shift
  mkdir -p "$(dirname "$TEP_USERNET")"; rm -f "$TEP_VZ" "$TEP_USERNET" "$TEP_HA"
  for t in "$@"; do echo "$so" > "$t"; done
  perl -e '$t = shift; utime $t, $t, @ARGV' $(($(gio_khoi_dong) - 3600)) "$@"
}
noi_sock() { perl -MIO::Socket::UNIX -e 'print IO::Socket::UNIX->new(Peer => shift) ? "nối được" : "$!"' "$(dirname "$TEP_HA")/ha.sock"; }
in_dau_vet() {
  local n; n=$(noi_sock)
  echo "    nối ha.sock → $n · số $1 là «$(ps -p "$1" -o comm= 2>/dev/null || echo 'đã chết')» · tệp ghi $(gio_ghi "$2"), máy khởi động $(gio_khoi_dong)"
  [ "$n" = "Connection refused" ] || do_ "dấu vết thiếu: ha.sock phải «Connection refused»"
}
nap_colima() { : > "$LOG_COLIMA"; launchctl bootstrap "$CTL_MIEN" "$CTL_PLIST_COLIMA"; }
plist_go() { CTL_CHI_NAP='' bash "$CAI" cai | sed -n '/<?xml/,$p' > "$CTL_THU_MUC_PLIST/$CTL_NHAN_GO.plist"; }
nap_go() { : > "$CTL_LOG"; launchctl bootstrap "$CTL_MIEN" "$CTL_THU_MUC_PLIST/$CTL_NHAN_GO.plist"; }

ca_do() { # $1 = tên, $2 = số, còn lại = tệp. Chỉ nạp colima, không có tác vụ gỡ.
  local ten="$1" so="$2"; shift 2
  echo "── chiều đỏ: $ten (không có tác vụ gỡ)"
  sap; danh_dau "$so" "$@"; in_dau_vet "$so" "$1"
  nap_colima; local i
  for i in $(seq 1 90); do sleep 1; [ -z "$(tac_vu "$CTL_NHAN_COLIMA" pid)" ] && break; db_len && break; done
  sleep 15
  echo "    sau $i giây: colima thoát $(tac_vu "$CTL_NHAN_COLIMA" 'last exit code'), $(tac_vu "$CTL_NHAN_COLIMA" runs) lượt chạy, DB $(db_len && echo lên || echo 'không lên')"
  grep -E "level=(fatal|error|warning)|fatal" "$LOG_COLIMA" | cut -c1-230 | sed 's/^/    log: /' | tail -4
}
ca_xanh() { # như lúc đăng nhập: nạp hai tác vụ liền nhau
  local ten="$1" so="$2" goi; shift 2
  echo "── chiều xanh: $ten"
  sap; danh_dau "$so" "$@"; in_dau_vet "$so" "$1"
  nap_colima; nap_go
  if cho_len 180; then dat "container Up, DB trả lời sau $(cat "$THU/giay") giây; $(tac_vu "$CTL_NHAN_COLIMA" runs) lượt chạy"; else do_ "quá 180 giây mà DB chưa lên"; tail -5 "$LOG_COLIMA"; fi
  local i; for i in $(seq 1 240); do [ -z "$(tac_vu "$CTL_NHAN_GO" pid)" ] && break; sleep 1; done
  sed 's/^/    log gỡ: /' "$CTL_LOG"
  xet "tác vụ gỡ thoát 0" test "$(tac_vu "$CTL_NHAN_GO" 'last exit code')" = 0
  xet "launchd giữ colima" test -n "$(tac_vu "$CTL_NHAN_COLIMA" pid)"
  xet "tiến trình lạ còn sống" kill -0 "$LA"
}

chay_dau_vet() {
  plist_go
  ca_do "ha.pid và vz.pid" "$LA" "$TEP_HA" "$TEP_VZ"
  xet "colima thoát 1, DB không lên" test "$(tac_vu "$CTL_NHAN_COLIMA" 'last exit code')" = 1 -a "$(db_len; echo $?)" = 1
  xet "đúng dòng lỗi 17/12" grep -qE "failed to get Info.*connection refused" "$LOG_COLIMA"
  ca_xanh "ha.pid và vz.pid" "$LA" "$TEP_HA" "$TEP_VZ"
  ca_do "riêng usernet_user-v2.pid" "$LA" "$TEP_USERNET"
  ca_xanh "riêng usernet_user-v2.pid" "$LA" "$TEP_USERNET"
  ca_xanh "cả ba tệp" "$LA" "$TEP_HA" "$TEP_VZ" "$TEP_USERNET"
  sh -c 'exit 0' & local chet=$!; wait "$chet"
  ca_xanh "cả ba tệp trỏ tiến trình đã chết" "$chet" "$TEP_HA" "$TEP_VZ" "$TEP_USERNET"
}

moc() { echo "hostagent=$(giu_may_ao | tr '\n' ' ')StartedAt=$(D inspect -f '{{.State.StartedAt}}' ht73-db 2>/dev/null) runs=$(tac_vu "$CTL_NHAN_COLIMA" runs)"; }
ca_song() { # $1 = tên; máy ảo đang sống, DB lên
  local a b c ma; echo "── $1"; a=$(moc); echo "    trước: $a"
  nap_go; sleep 3; b=$(moc); ma=$(tac_vu "$CTL_NHAN_GO" 'last exit code'); sleep 40; c=$(moc)
  sed 's/^/    log gỡ: /' "$CTL_LOG"; echo "    sau 40 giây: $c"
  xet "không gì đổi, đo ngay và sau 40 giây" test "$a" = "$b" -a "$a" = "$c"
  xet "tác vụ gỡ thoát 0" test "$ma" = 0
  go_nhan "$CTL_NHAN_GO"
}
chay_khong_cham_nham() {
  local truoc sau; plist_go; truoc=$(bam); echo "  bảng thử: $truoc"
  canh_mac_mini
  ca_song "máy ảo sống, launchd KHÔNG giữ colima (như Mac mini hôm nay)"
  sap; rm -f "$TEP_HA" "$TEP_VZ" "$TEP_USERNET"; nap_colima; cho_len 180
  xet "colima báo dựng xong" cho_dung_xong; cho_yen
  xet "dựng cảnh launchd giữ colima" test -n "$(tac_vu "$CTL_NHAN_COLIMA" pid)"
  ca_song "máy ảo sống, launchd giữ colima"
  echo "── máy ảo sống, docker trong máy ảo bị tắt (chạy thẳng tác vụ, hạn 60 giây thay cho 600)"
  colima ssh -p "$TEN" -- sudo systemctl stop docker.socket docker.service; rm -rf "$CTL_LUU"; mkdir -p "$CTL_LUU"
  local h; h=$(giu_may_ao); CTL_CHI_NAP='' CTL_HAN=60 bash "$GOC/scripts/colima-tu-len/chay.sh" | sed 's/^/    log gỡ: /'; local ma=${PIPESTATUS[0]}
  xet "thoát 1" test "$ma" = 1
  xet "không tệp nào bị dời" test -z "$(ls -A "$CTL_LUU")"
  xet "đúng một tiến trình giữ máy ảo, vẫn số cũ" test "$(giu_may_ao)" = "$h" -a "$(echo "$h" | wc -w | tr -d ' ')" = 1
  colima ssh -p "$TEN" -- sudo systemctl start docker.socket docker.service; cho_len 90
  sau=$(bam); echo "  bảng thử sau mọi ca: $sau"
  xet "đủ dòng, cùng băm" test "$truoc" = "$sau"
  sql "create table thu2 as select * from thu; delete from thu2 where i = 7" >/dev/null
  if [ "$(bam thu2)" != "$truoc" ]; then dat "chiều đỏ của bộ so: xoá một dòng thì báo LỆCH ($(bam thu2 | cut -c1-20)…)"; else do_ "bộ so không thấy dòng bị xoá"; fi
  xet "tiến trình lạ còn sống" kill -0 "$LA"
}

chay_dien_tap() {
  local truoc ma toi_da luc
  echo "── cài"; canh_mac_mini
  bash "$CAI" cai --that; xet "cài thoát 0" test $? = 0
  truoc=$(bam)
  luc=$(date -u +%FT%TZ)
  echo "── diễn tập"; bash "$CAI" dien-tap --that --day THU --khung 0000-2359; ma=$?
  xet "diễn tập thoát 0" test "$ma" = 0
  D logs --since "$luc" ht73-db 2>&1 | grep -E "shut down|interrupted|not properly" | sed 's/^/    Postgres: /'
  xet "Postgres được tắt êm, không phải hồi phục" test "$(D logs --since "$luc" ht73-db 2>&1 | grep -cE 'interrupted|not properly')" = 0
  xet "bảng thử còn đủ dòng, cùng băm" test "$truoc" = "$(bam)"
  echo "── diễn tập, cấy lỗi: docker trong máy ảo không lên được"
  colima ssh -p "$TEN" -- sudo sh -c 'mkdir -p /etc/systemd/system/docker.service.d && printf "[Service]\nExecStartPre=/bin/false\n" > /etc/systemd/system/docker.service.d/ht73.conf && systemctl daemon-reload'
  ( n=0; while [ ! -f "$THU/thoi-dem" ]; do c=$(giu_may_ao | wc -l | tr -d ' '); [ "$c" -gt "$n" ] && n=$c && echo "$n" > "$THU/toi-da"; sleep 1; done ) & local dem=$!
  bash "$CAI" dien-tap --that --day THU --khung 0000-2359 > "$THU/cay.log" 2>&1; ma=$?; touch "$THU/thoi-dem"; wait "$dem"; toi_da=$(cat "$THU/toi-da")
  sed 's/^/    /' "$THU/cay.log"
  xet "thoát 1, in ĐÃ LÙI hoặc CẦN NGƯỜI" test "$ma" = 1 -a "$(grep -cE 'ĐÃ LÙI|CẦN NGƯỜI' "$THU/cay.log")" -ge 1
  xet "không lúc nào có hai tiến trình giữ máy ảo (nhiều nhất $toi_da)" test "$toi_da" = 1
}

[ "$CHE_DO" = don ] && { don; exit; }
case "$CHE_DO" in dau-vet|khong-cham-nham|dien-tap) ;; *) sed -n '2,13p' "$0"; exit 2 ;; esac
NEN_TRUOC=$(nen_m5); LAU_TRUOC=$(container_lau)
trap 'don' EXIT; trap 'exit 130' INT TERM
dung_nen || exit 1
"chay_${CHE_DO//-/_}"
trap - EXIT; don
echo "── M5 sau lượt thử"
xet "máy ảo thật, context Docker, ~/.ssh/config, LaunchAgents không đổi" test "$NEN_TRUOC" = "$(nen_m5)"
LAU_SAU=$(docker -H "$DOCKER_THAT" ps -aq | xargs docker -H "$DOCKER_THAT" inspect -f '{{.State.StartedAt}} {{.Name}}' | sort)
xet "$(echo "$LAU_TRUOC" | grep -c .) container sống lâu của M5 không bị khởi động lại" test -z "$(comm -23 <(echo "$LAU_TRUOC") <(echo "$LAU_SAU"))"
xet "không sót gì của máy ảo thử" test ! -e "$HOME/ht73-thu"
[ "$DO" = 0 ] && echo "KẾT: ĐẠT" || echo "KẾT: ĐỎ"
exit $DO
