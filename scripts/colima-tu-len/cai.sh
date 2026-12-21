#!/bin/bash
# cai.sh — HT73: cài, gỡ tác vụ gỡ (chay.sh) và diễn tập trên máy thu. Hồ sơ: _acceptance/db-tu-len-sau-khoi-dong/.
#
#   cai.sh cai      [--that]   chép plist, nạp tác vụ com.oneinvest.colima-tu-len. DB không ngừng.
#   cai.sh go       [--that]   gỡ tác vụ, xoá plist. DB không ngừng.
#   cai.sh dien-tap [--that] [--day <dãy giữ khoá s4>] [--khung HHMM-HHMM]
#                              dừng máy ảo êm, đặt lại dấu vết lần máy sập 17/12, nạp lại hai tác vụ như lúc đăng nhập, đo giây tới khi
#                              DB trả lời. DB NGỪNG MỘT LẦN. Lỗi hoặc quá 180 giây thì tự lùi.
#
# Thiếu --that: in kế hoạch (diễn tập: soát cả rào), không đổi gì. Bước --that trên Mac mini cần lời riêng của Mạnh.
# Không bao giờ: `docker stop` container DB (mất nghĩa unless-stopped), `colima stop --force` (giết nhầm chương trình lạ), dời tệp số
# khi máy ảo còn sống.
set -u
GOC_SCRIPT="$(cd "$(dirname "$0")" && pwd)"
CTL_CHI_NAP=1
. "$GOC_SCRIPT/chay.sh"

NHAN_GO="${CTL_NHAN_GO:-com.oneinvest.colima-tu-len}"
GOC="${CTL_GOC:-$HOME/dev/onehub-invest}"          # plist luôn trỏ checkout chính, không trỏ worktree
THU_MUC_PLIST="${CTL_THU_MUC_PLIST:-$HOME/Library/LaunchAgents}"
PLIST_GO="$THU_MUC_PLIST/$NHAN_GO.plist"
PLIST_COLIMA="${CTL_PLIST_COLIMA:-$HOME/Library/LaunchAgents/$CTL_NHAN_COLIMA.plist}"
LOG_GO="${CTL_LOG:-$GOC/pipeline/logs/colima-tu-len.log}"
TEP_VAI="${CTL_TEP_VAI:-$HOME/.config/onehub/hai-may.env}"
KHOA_S4="${CTL_KHOA_S4:-$HOME/dev/onehub-invest/.acceptance-runs/dieu-phoi-hien-tai/khoa/s4/chu.json}"
SAO_LUU="${CTL_SAO_LUU:-$HOME/.oneinvest/sao-luu-ssd/trang-thai.json}"
DB_NGUOI="${CTL_DB_NGUOI:-oneinvest}"; DB_TEN="${CTL_DB_TEN:-oneinvest}"
HO_SO="${CTL_HO_SO:-}"                             # tên hồ sơ colima; rỗng = mặc định
HAN_LEN="${CTL_HAN_LEN:-180}"; HAN_DUNG="${CTL_HAN_DUNG:-420}"
BAN_COLIMA="0.10.3"; BAN_LIMA="2.2.0"              # hai bản đã thử trên M5
TEP_SOCK="$CTL_LIMA_HOME/$CTL_MAY_AO/ha.sock"

LENH="${1:-}"; [ $# -gt 0 ] && shift
THAT=""; DAY=""; KHUNG="2300-2340"
while [ $# -gt 0 ]; do
  case "$1" in
    --that) THAT=1 ;;
    --day) DAY="${2:-}"; shift ;;
    --khung) KHUNG="${2:-}"; shift ;;
    *) echo "cờ lạ: $1" >&2; exit 2 ;;
  esac
  shift
done

colima_() { colima "$@" ${HO_SO:+--profile "$HO_SO"}; }
soat_may() { grep -qx 'VAI=may-thu' "$TEP_VAI" 2>/dev/null || { ghi "TỪ CHỐI: máy này không phải máy thu (thiếu VAI=may-thu trong $TEP_VAI)"; return 1; }; }

# ── launchd ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
go_nap() { # $1 = nhãn; chờ launchd bỏ hẳn nhãn rồi mới trả về
  local i
  da_nap "$1" || return 0
  launchctl bootout "$CTL_MIEN/$1" 2>/dev/null
  for i in $(seq 1 30); do da_nap "$1" || return 0; sleep 1; done
  return 1
}
nap() { da_nap "$1" || launchctl bootstrap "$CTL_MIEN" "$2"; }   # $1 = nhãn, $2 = plist

ve_plist() {
  cat <<P
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$NHAN_GO</string>
  <key>ProgramArguments</key>
  <array><string>/bin/bash</string><string>$GOC/scripts/colima-tu-len/chay.sh</string></array>
  <key>EnvironmentVariables</key>
  <dict>
    <key>PATH</key><string>/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin</string>${CTL_PLIST_BIEN:-}
  </dict>
  <key>RunAtLoad</key><true/>
  <key>StandardOutPath</key><string>$LOG_GO</string>
  <key>StandardErrorPath</key><string>$LOG_GO</string>
</dict>
</plist>
P
}

# ── cài, gỡ ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
moc_db() { # ba số không được đổi khi cài hay gỡ
  echo "StartedAt=$(co_han 10 docker -H "$CTL_DOCKER_HOST" inspect -f '{{.State.StartedAt}}' "$CTL_CONTAINER" 2>/dev/null) ha.pid=$(cat "$TEP_HA" 2>/dev/null) runs=$(tac_vu "$CTL_NHAN_COLIMA" runs)"
}
soat_khong_doi() { # $1 = mốc trước
  local sau
  sau=$(moc_db); echo "  ngay sau:    $sau"
  [ "$sau" = "$1" ] || { ghi "LỆCH: DB hay colima bị động tới"; return 1; }
  sleep "${CTL_CHO_SOAT:-40}"
  sau=$(moc_db); echo "  sau thêm ${CTL_CHO_SOAT:-40} giây: $sau"
  [ "$sau" = "$1" ] || { ghi "LỆCH: DB hay colima bị động tới"; return 1; }
}

lam_cai() {
  if [ -z "$THAT" ]; then
    echo "KẾ HOẠCH (chưa làm gì): ghi $PLIST_GO, nạp $NHAN_GO. Tác vụ thấy DB đang chạy thì thoát ngay. Chạy thật: thêm --that"
    ve_plist; return 0
  fi
  soat_may || return 2
  [ -f "$GOC/scripts/colima-tu-len/chay.sh" ] || { ghi "TỪ CHỐI: $GOC chưa có scripts/colima-tu-len/chay.sh (kéo main trước)"; return 2; }
  local tuoi; tuoi=$(db_tuoi)
  { [ -n "$tuoi" ] && [ "$tuoi" -ge "$CTL_ON_DINH" ]; } || { ghi "TỪ CHỐI: DB chưa chạy liền $CTL_ON_DINH giây. Chỉ cài khi DB đang chạy, để tác vụ không phải làm gì"; return 2; }
  local truoc; truoc=$(moc_db); echo "  trước:       $truoc"
  mkdir -p "$THU_MUC_PLIST" "$(dirname "$LOG_GO")" || return 1
  go_nap "$NHAN_GO" || { ghi "LỖI: không gỡ được bản cũ của $NHAN_GO"; return 1; }
  ve_plist > "$PLIST_GO" || return 1
  nap "$NHAN_GO" "$PLIST_GO" || { ghi "LỖI: launchctl bootstrap $NHAN_GO"; return 1; }
  soat_khong_doi "$truoc" || return 1
  ghi "ĐÃ CÀI $NHAN_GO"; tail -1 "$LOG_GO" 2>/dev/null; return 0
}

lam_go() {
  if [ -z "$THAT" ]; then echo "KẾ HOẠCH (chưa làm gì): gỡ nạp $NHAN_GO, xoá $PLIST_GO. Chạy thật: thêm --that"; return 0; fi
  soat_may || return 2
  local truoc; truoc=$(moc_db); echo "  trước:       $truoc"
  go_nap "$NHAN_GO" || { ghi "LỖI: không gỡ được $NHAN_GO"; return 1; }
  rm -f "$PLIST_GO"
  soat_khong_doi "$truoc" || return 1
  ghi "ĐÃ GỠ $NHAN_GO"
}

# ── diễn tập ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
psql_() { co_han "$1" docker -H "$CTL_DOCKER_HOST" exec -e PGPASSWORD="$DB_NGUOI" "$CTL_CONTAINER" psql -U "$DB_NGUOI" -h localhost -d "$DB_TEN" -Atqc "$2" 2>/dev/null; }
db_tra_loi() { db_len && [ "$(psql_ 10 'select 1')" = 1 ]; }
dem_dong() { # mọi bảng public: "bảng số"
  psql_ 600 "select table_name || ' ' || (xpath('/row/c/text()', query_to_xml(format('select count(*) as c from public.%I', table_name), false, true, '')))[1]::text from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE' order by 1"
}
bang_tam() { sed -n '/^BANG_LOAI_TRU=(/,/^)/p' "$GOC_SCRIPT/../db-chuyen-volume.sh" | sed -n 's/^ *"public\.\([a-z0-9_]*\)|.*/\1/p'; }
so_dong() { # $1 = trước, $2 = sau; in bảng ít dòng đi, mã 1 khi có. Tệp rỗng thì không so được: mã 1
  [ -s "$1" ] && [ -s "$2" ] || { echo "  thiếu số đếm để so"; return 1; }
  awk -v tam=" $(bang_tam | tr '\n' ' ')" 'NR == FNR { s[$1] = $2; next } { a[$1] = $2 }
    END { for (b in a) if (!index(tam, " " b " ") && (!(b in s) || s[b] + 0 < a[b] + 0)) { print "  ÍT DÒNG ĐI: " b " " a[b] " → " ((b in s) ? s[b] : "mất bảng"); x = 1 } exit x }' "$2" "$1"
}

tuoi_sao_luu() { # giờ từ lần sao lưu tốt gần nhất; rỗng khi không đọc được
  local luc
  luc=$(gio_utc "$(sed -n 's/.*"lan_ok_cuoi": *"\([^"]*\)".*/\1/p' "$SAO_LUU" 2>/dev/null | head -1)")
  [ -n "$luc" ] && echo $((($(bay_gio) - luc) / 3600))
}
soat_rao() { # chỉ hỏi launchd, Docker và tệp; không gửi câu nào vào DB
  local hong=0 nay la tuoi ban
  rao() { ghi "RÀO: $1"; hong=1; }
  soat_may || hong=1
  nay=$((10#$(date +%H%M)))
  case "$KHUNG" in
    [0-2][0-9][0-5][0-9]-[0-2][0-9][0-5][0-9]) [ "$nay" -ge $((10#${KHUNG%-*})) ] && [ "$nay" -le $((10#${KHUNG#*-})) ] || rao "ngoài khung giờ $KHUNG" ;;
    *) rao "khung giờ «$KHUNG» sai khuôn HHMM-HHMM" ;;
  esac
  { [ -n "$DAY" ] && grep -q "\"phien\": *\"$DAY\"" "$KHOA_S4" 2>/dev/null; } || rao "khoá s4 không đứng tên dãy «$DAY» (truyền --day)"
  la=$(co_han 10 docker -H "$CTL_DOCKER_HOST" ps --format '{{.Names}}' 2>/dev/null | grep -vx "$CTL_CONTAINER" | tr '\n' ' ')
  [ -z "$la" ] || rao "còn container khác đang chạy: $la"
  tuoi=$(tuoi_sao_luu); { [ -n "$tuoi" ] && [ "$tuoi" -lt 24 ]; } || rao "bản sao lưu DB tốt gần nhất: ${tuoi:-không đọc được} giờ trước, cần dưới 24"
  # Cột 1 là PID. collector-api chạy thường trực và chỉ ghi bản thô ra đĩa.
  la=$(launchctl list | awk '$1 ~ /^[0-9]+$/ && $3 ~ /^com\.oneinvest\./ && $3 != "com.oneinvest.collector-api" { print $3 }' | grep -vx "$NHAN_GO" | tr '\n' ' ')
  [ -z "$la" ] || rao "lượt nạp hay sao lưu đang chạy: $la(chờ một phút rồi chạy lại)"
  da_nap "$NHAN_GO" || rao "tác vụ $NHAN_GO chưa cài (chạy phần cài trước)"
  [ -f "$PLIST_COLIMA" ] || rao "không thấy $PLIST_COLIMA"
  ban="$(colima version 2>/dev/null | awk 'NR == 1 { print $3 }') $(limactl --version 2>/dev/null | awk '{ print $3 }')"
  [ "$ban" = "$BAN_COLIMA $BAN_LIMA" ] || rao "colima, lima là «$ban», đã thử với «$BAN_COLIMA $BAN_LIMA»"
  { db_len && may_ao_song; } || rao "DB hoặc máy ảo chưa chạy: diễn tập chỉ bắt đầu từ lúc DB lành"
  return $hong
}

# Dừng êm, chờ hết tiến trình giữ máy ảo. Gỡ nạp tác vụ colima TRƯỚC, kẻo launchd gọi lại nó giữa chừng.
dung_em() {
  local dau; dau=$(bay_gio)
  go_nap "$NHAN_GO"; go_nap "$CTL_NHAN_COLIMA" || return 1
  co_han "$HAN_DUNG" "$(command -v colima)" stop ${HO_SO:+--profile "$HO_SO"} || ghi "colima stop thoát lỗi"
  while may_ao_song; do
    [ $(($(bay_gio) - dau)) -lt "$HAN_DUNG" ] || return 1
    sleep 2
  done
}

noi_sock() { perl -MIO::Socket::UNIX -e 'print IO::Socket::UNIX->new(Peer => shift) ? "nối được" : "$!"' "$TEP_SOCK"; }
dat_dau_vet() { # ba tệp số trỏ tiến trình lạ $1, ghi trước giờ khởi động máy; ha.sock có đó mà không ai nghe
  local tep noi
  mkdir -p "$(dirname "$TEP_USERNET")" || return 1
  for tep in "$TEP_VZ" "$TEP_USERNET" "$TEP_HA"; do echo "$1" > "$tep" || return 1; done
  perl -e '$t = shift; utime $t, $t, @ARGV' $(($(gio_khoi_dong) - 3600)) "$TEP_VZ" "$TEP_USERNET" "$TEP_HA"
  rm -f "$TEP_SOCK"
  perl -MIO::Socket::UNIX -e 'IO::Socket::UNIX->new(Local => shift, Listen => 1) or die "$!\n"' "$TEP_SOCK" || return 1
  noi=$(noi_sock)
  echo "  dấu vết 1: nối ha.sock → $noi"
  echo "  dấu vết 2: số $1 là $(tien_trinh | awk -v p="$1" '$1 == p { $1 = ""; print }')"
  echo "  dấu vết 3: tệp ghi lúc $(gio_ghi "$TEP_HA"), máy khởi động lúc $(gio_khoi_dong)"
  [ "$noi" = "Connection refused" ] && kill -0 "$1" 2>/dev/null && ! la_limactl "$1" && [ "$(gio_ghi "$TEP_HA")" -lt "$(gio_khoi_dong)" ]
}
cho_db() { local dau; dau=$(bay_gio); while ! db_tra_loi; do [ $(($(bay_gio) - dau)) -lt "$HAN_LEN" ] || return 1; sleep 2; done; }
# colima khởi động lại Docker một lần lúc dựng xong, nên chờ container chạy liền CTL_ON_DINH giây rồi mới đếm.
cho_on_dinh() {
  local dau tuoi; dau=$(bay_gio)
  while :; do
    tuoi=$(db_tuoi); [ -n "$tuoi" ] && [ "$tuoi" -ge "$CTL_ON_DINH" ] && db_tra_loi && return 0
    [ $(($(bay_gio) - dau)) -lt "$HAN_LEN" ] || return 1
    sleep 2
  done
}

# Mọi lỗi sau lúc bắt đầu dừng đều đi qua đây.
lui() {
  ghi "LÙI: $1"
  # Gỡ nạp trước rồi mới xét: colima đang khởi động dở có thể bật máy ảo ngay sau lúc soát.
  go_nap "$NHAN_GO"; go_nap "$CTL_NHAN_COLIMA"; sleep 3
  if may_ao_song && ! dung_em; then
    ghi "CẦN NGƯỜI: máy ảo không chịu dừng. Không dời tệp, không nạp lại gì. Báo GS và Mạnh ngay"
    return 1
  fi
  doi_tep_so het
  nap "$CTL_NHAN_COLIMA" "$PLIST_COLIMA" || ghi "launchctl bootstrap $CTL_NHAN_COLIMA lỗi"
  if cho_db && cho_on_dinh; then ghi "ĐÃ LÙI: DB trả lời lại và chạy ổn định, $(($(bay_gio) - BAT_DAU_DUNG)) giây kể từ lúc dừng"
  else ghi "CẦN NGƯỜI: đã nạp lại colima mà DB chưa trả lời. Báo GS và Mạnh ngay"; fi
  nap "$NHAN_GO" "$PLIST_GO" || ghi "chưa nạp lại được $NHAN_GO: chạy lại phần cài"
  return 1
}

lam_dien_tap() {
  local tam ma
  if [ -z "$THAT" ]; then
    echo "KẾ HOẠCH (chưa làm gì): đếm dòng → gỡ nạp hai tác vụ → colima stop êm → đặt dấu vết 17/12 → nạp lại hai tác vụ → chờ DB tối đa $HAN_LEN giây → so số dòng. Chạy thật: thêm --that"
    soat_rao && ghi "đủ rào"
    return 0
  fi
  soat_rao || return 2
  tam=$(mktemp -d) || return 1
  dem_dong > "$tam/truoc" && [ -s "$tam/truoc" ] || { ghi "TỪ CHỐI: không đếm được số dòng"; return 2; }
  ghi "đã đếm $(wc -l < "$tam/truoc" | tr -d ' ') bảng"
  soat_rao || return 2   # đếm có thể mất vài phút: soát lại ngay trước khi dừng
  nohup /bin/sleep 7200 >/dev/null 2>&1 & LA=$!
  BAT_DAU_DUNG=$(bay_gio)
  dien_tap_that "$tam"; ma=$?
  kill -0 "$LA" 2>/dev/null && kill "$LA" 2>/dev/null   # tiến trình lạ do chính lệnh này tạo
  return $ma
}

dien_tap_that() {
  local luc_nap giay
  ghi "bắt đầu dừng máy ảo"
  if ! dung_em; then lui "không dừng được máy ảo"; return 1; fi
  ghi "máy ảo đã tắt sau $(($(bay_gio) - BAT_DAU_DUNG)) giây"
  dat_dau_vet "$LA" || { lui "không đặt được dấu vết"; return 1; }
  luc_nap=$(bay_gio)
  nap "$CTL_NHAN_COLIMA" "$PLIST_COLIMA" || { lui "không nạp được $CTL_NHAN_COLIMA"; return 1; }
  nap "$NHAN_GO" "$PLIST_GO" || { lui "không nạp được $NHAN_GO"; return 1; }
  cho_db || { lui "quá $HAN_LEN giây mà DB chưa trả lời"; return 1; }
  giay=$(($(bay_gio) - luc_nap))
  ghi "DB trả lời sau $giay giây kể từ lúc nạp; ngừng tổng $(($(bay_gio) - BAT_DAU_DUNG)) giây"
  cho_on_dinh || { lui "DB trả lời rồi lại chết, không ổn định sau $HAN_LEN giây"; return 1; }
  ghi "DB chạy liền $CTL_ON_DINH giây"
  local hong=0
  if kill -0 "$LA" 2>/dev/null; then echo "  tiến trình lạ $LA còn sống"; else ghi "HỎNG: tiến trình lạ đã chết"; hong=1; fi
  if [ -n "$(tac_vu "$CTL_NHAN_COLIMA" pid)" ]; then echo "  launchd giữ colima, PID $(tac_vu "$CTL_NHAN_COLIMA" pid), $(tac_vu "$CTL_NHAN_COLIMA" runs) lượt chạy"
  else ghi "HỎNG: launchd không giữ colima"; hong=1; fi
  if ! { dem_dong > "$1/sau" && [ -s "$1/sau" ]; }; then
    ghi "HỎNG: không đếm được số dòng sau diễn tập. Đếm lại bằng tay trước khi kết luận, không tự khôi phục"; hong=1
  elif so_dong "$1/truoc" "$1/sau"; then echo "  không bảng nào ít dòng đi"
  else ghi "HỎNG: có bảng ít dòng đi. Dừng, báo người, không tự khôi phục"; hong=1; fi
  [ "$hong" = 0 ] && ghi "ĐẠT"
  return $hong
}

trap '' HUP   # đóng cửa sổ hay mất phiên thì vẫn đi tới cùng
case "$LENH" in
  cai) lam_cai ;;
  go) lam_go ;;
  dien-tap) lam_dien_tap ;;
  *) sed -n '2,13p' "$0" | sed 's/^# \{0,1\}//'; exit 2 ;;
esac
