#!/bin/bash
# sao-luu-ssd.sh — sao lưu máy thu ra kho restic MÃ HOÁ trên ổ SSD rời /Volumes/OneHubSaoLuu (phiên SL, 24/11).
# Lõi là công cụ đã ký scripts/lib/sao-luu-ngoai-may.mjs (hồ sơ _acceptance/sao-luu-ma-hoa-b2), trỏ sang kho restic trên ổ bằng biến SAO_LUU_*.
# BT31 chép vào kho từ tệp bọc ở ~/onehub-backups/bin: lệnh, thứ tự, luật chờ, chữ nhật ký và mã thoát giữ nguyên; mới: ba lệnh của lịch in giờ
# từng bước (scripts/lib/job-step.sh). Lệnh dump, bộ kiểm khôi phục và danh sách tư liệu vẫn ở thư mục cũ.
#
#   sao-luu-ssd.sh chay [--ep]   lượt ngày: dump oneinvest → backup (QĐ3: raw snapshot + state đã lọc + dump) → bản phụ (mã) → giữ
#   sao-luu-ssd.sh kiem          tuần: restic check 5% + khôi phục 50 tệp snapshot + bản dump, so sha256
#   sao-luu-ssd.sh kiem-db       tháng: khôi phục dump vào CONTAINER TẠM (không đụng cụm thật), so số dòng mọi bảng
#   sao-luu-ssd.sh trang-thai    một dòng trạng thái, mã 1 khi đỏ
#   sao-luu-ssd.sh init          lần đầu: restic init (mật khẩu Mạnh đã tự gõ vào Keychain mục onehub-restic-ssd)
# Phạm vi (Mạnh 24/11 «Không, giữ đúng QĐ3»): KHÔNG phiên/khoá (~/.openclaw, profile thu, .env, token), KHÔNG research-local.
set -uo pipefail
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin"
V=/Volumes/OneHubSaoLuu
KHO="$HOME/dev/onehub-invest"
BIN="$HOME/onehub-backups/bin"
export SAO_LUU_CAU_HINH="$HOME/.oneinvest/sao-luu-ssd.env"
export SAO_LUU_THU_MUC="$HOME/.oneinvest/sao-luu-ssd"
export SAO_LUU_KEYCHAIN_MUC="onehub-restic-ssd"
export SAO_LUU_LENH_DUMP="bash $BIN/dump-oneinvest.sh"
export SAO_LUU_GOC_NGUON="$KHO"
export SAO_LUU_LOG="$HOME/Library/Logs/onehub"
LIB="$KHO/scripts/lib/sao-luu-ngoai-may.mjs"
TT="$SAO_LUU_THU_MUC/trang-thai.json"
# Đợt đang chạy: bộ điều phối giữ liên kết dieu-phoi-hien-tai (LL 21/12, thay tên đợt ghi cứng).
DOT_HIEN_TAI="$KHO/.acceptance-runs/dieu-phoi-hien-tai"
KHOA_S4="$DOT_HIEN_TAI/khoa/s4/chu.json"
LOG="$SAO_LUU_LOG/sao-luu-ssd.log"
# Bóp tải (GS 24/11): restic tối đa 4 luồng Go, đọc 2 tệp đồng thời; cùng nice 10 + I/O nền.
export GOMAXPROCS=4 RESTIC_READ_CONCURRENCY=2
# Raw/tư liệu gốc nằm ngoài collector/snapshots (S09 chờ gộp, drive S03, state thu số…) — danh sách tường minh, nhãn onehub-tu-lieu
PHAM_VI_TU_LIEU="$BIN/pham-vi-tu-lieu.txt"
# Ghi chú của giám sát (LL 21/12): thư mục vắng thì bỏ và ghi log, không làm hỏng bản phụ. Mã hai phiên nằm ở dòng GHI_CHU_GS của tệp cấu hình.
GOC_GHI_CHU="$HOME/Library/Application Support/Claude/side-session-notes"
GHI_CHU_GS=()
for g in $(sed -n 's/^GHI_CHU_GS=//p' "$SAO_LUU_CAU_HINH" 2>/dev/null); do
  [ -d "$GOC_GHI_CHU/$g" ] && GHI_CHU_GS+=("$GOC_GHI_CHU/$g"); done
mkdir -p "$SAO_LUU_LOG"
NEN=(nice -n 10 taskpolicy -b)
NEN0=()
log() { echo "$(date -u +%FT%TZ) $*" | tee -a "$LOG"; }
bao() { osascript -e "display notification \"$1\" with title \"Sao lưu SSD\"" >/dev/null 2>&1 || true; }
pw() { security find-generic-password -s "$SAO_LUU_KEYCHAIN_MUC" -w; }
# restic trên kho SSD; mật khẩu đọc từ Keychain qua lệnh, không qua đối số hay log
r() { RESTIC_REPOSITORY="$(sed -n 's/^RESTIC_REPOSITORY=//p' "$SAO_LUU_CAU_HINH")" \
      RESTIC_PASSWORD_COMMAND="security find-generic-password -s $SAO_LUU_KEYCHAIN_MUC -w" ${NEN0[@]+"${NEN0[@]}"} restic "$@"; }
# Ghi lỗi vào tệp trạng thái theo đúng khuôn công cụ (giữ các trường cũ) — để trang-thai và cảnh báo đọc được.
ghi_loi() {
  node -e '
    const fs=require("fs"),[f,b]=process.argv.slice(1);let t={};try{t=JSON.parse(fs.readFileSync(f,"utf8"))}catch{}
    Object.assign(t,{lan_chay:new Date().toISOString(),ket_qua:"loi",buoc_loi:b});
    fs.writeFileSync(f+".tmp",JSON.stringify(t,null,2)+"\n",{mode:0o600});fs.renameSync(f+".tmp",f);' "$TT" "$1"
}
o_san_sang() {
  [ -d "$V" ] && mount | grep -q " on $V " && [ -f "$V/restic-onehub/config" ]
}

# Thư viện in giờ vắng hay hỏng thì chạy đủ bước như thường, chỉ không có dòng giờ.
if bash -n "$KHO/scripts/lib/job-step.sh" 2>/dev/null; then . "$KHO/scripts/lib/job-step.sh"; else job_step() { shift 2; "$@"; }; fi

cho_khoa_s4() { # <chữ đầu dòng nhật ký>
  local i
  for i in 1 2 3; do [ -e "$KHOA_S4" ] || break; log "$1khoá chấm s4 đang giữ — chờ 30′ ($i/3)"; sleep 1800; done
  return 0 # chờ xong hay hết ba lần đều chạy tiếp, kể cả khi sleep bị ngắt
}

# ---- các bước của `chay`; $hong gom tên phần hỏng: mọi phần vẫn chạy hết, cuối lượt thoát khác 0 (GS 21/12). Đường vắng không tính là hỏng.
buoc_cho_khoa() {
  [ "$1" != "--ep" ] || return 0
  [ -d "$DOT_HIEN_TAI" ] || log "không thấy đợt đang chạy — bỏ kiểm khoá s4, vẫn sao lưu"
  cho_khoa_s4 ""
}
buoc_kiem_o() {
  o_san_sang && return 0
  log "LỖI ổ vắng hay chưa có kho"; ghi_loi o-vang; bao "Ổ sao lưu vắng — lượt hôm nay KHÔNG chạy"; return 1
}
buoc_ban_phu() {
  local bo phu wt ten
  # Ghi sổ các DB KHÔNG dump (DB thử, dựng lại được — Mạnh 24/11 giữ đúng QĐ3; GS: bỏ không coi là lỗi)
  bo=$(docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d postgres -Atc \
    "select string_agg(datname, ' ' order by datname) from pg_database where not datistemplate and datname not in ('oneinvest','postgres')" 2>/dev/null)
  log "DB bỏ qua (không dump): ${bo:-?}"
  # Bản phụ chạy TRƯỚC lượt chính: công cụ kho đọc `latest` không lọc nhãn, lượt chính phải là bản mới nhất.
  # Bản phụ (không tầng A): mọi nhánh git + sửa chưa commit của từng worktree + sổ đợt + kho kênh.
  phu=$(mktemp -d "$SAO_LUU_THU_MUC/tam/phu-XXXX")
  git -C "$KHO" bundle create "$phu/onehub-invest.bundle" --all >/dev/null 2>&1 || { log "cảnh báo: git bundle lỗi"; hong="$hong ban-phu"; }
  mkdir -p "$phu/worktree-dang-sua"
  git -C "$KHO" worktree list --porcelain | sed -n 's/^worktree //p' | while read -r wt; do
    ten=$(echo "${wt#$HOME/}" | tr '/' '_'); git -C "$wt" diff HEAD --binary > "$phu/worktree-dang-sua/$ten.patch" 2>/dev/null
    [ -s "$phu/worktree-dang-sua/$ten.patch" ] || rm -f "$phu/worktree-dang-sua/$ten.patch"
  done
  [ "${#GHI_CHU_GS[@]}" -eq 2 ] || log "ghi chú giám sát: thấy ${#GHI_CHU_GS[@]}/2 thư mục"
  NEN0=("${NEN[@]}"); r backup --quiet --tag onehub-phu --exclude node_modules --exclude '.env*' --exclude '*.har' \
    "$phu" "$KHO/.acceptance-runs" "$HOME/dev/onehub-coord" ${GHI_CHU_GS[@]+"${GHI_CHU_GS[@]}"} >>"$LOG" 2>&1 || { log "cảnh báo: bản phụ lỗi"; hong="$hong ban-phu"; }
  r forget --prune --group-by host,tags --tag onehub-phu --keep-daily 7 --keep-weekly 4 --keep-monthly 6 >>"$LOG" 2>&1
  rm -rf "$phu"
  [ -z "$hong" ]
}
buoc_ban_tu_lieu() {
  local ds ex d hong_truoc="$hong"
  # Tư liệu gốc (QĐ3), trước lượt chính để lượt chính vẫn là `latest`. Loại mọi tên phiên/khoá như công cụ kho.
  ds="$SAO_LUU_THU_MUC/tam/tu-lieu.lst"; : > "$ds"
  sed -e 's/#.*//' -e '/^[[:space:]]*$/d' -e "s#^~#$HOME#" "$PHAM_VI_TU_LIEU" | while read -r d; do
    if [ -e "$d" ]; then echo "$d" >> "$ds"; else log "tư liệu: vắng ${d#$HOME/}"; fi; done
  # Mẫu loại phiên/khoá. Gốc nào tự mang chữ khớp mẫu trong đường dẫn (vd s02-apptoken) thì phủ định riêng gốc đó,
  # kẻo mọi tệp bên dưới bị loại âm thầm — phần bên dưới gốc ấy không lọc tên phiên (đã thử 24/11 trên kho nháp).
  ex="$SAO_LUU_THU_MUC/tam/tu-lieu.iex"
  printf '%s\n' '*session*' '*cookie*' '*profile*' '*qr*' '*token*' '*auth*' '*credential*' '*.key' '*.pem' > "$ex"
  grep -Ei '(session|cookie|profile|qr|token|auth|credential)' "$ds" | while read -r d; do
    printf '!%s\n!%s/**\n' "$d" "$d" >> "$ex"; log "tư liệu: gốc mang chữ phiên trong tên, giữ nguyên: ${d#$HOME/}"; done
  if [ -s "$ds" ]; then
    r backup --quiet --tag onehub-tu-lieu --files-from-verbatim "$ds" --exclude node_modules --exclude '*.har' --exclude '.env*' \
      --iexclude-file "$ex" >>"$LOG" 2>&1 || { log "cảnh báo: bản tư liệu lỗi"; hong="$hong ban-tu-lieu"; }
    r forget --prune --group-by host,tags --tag onehub-tu-lieu --keep-daily 7 --keep-weekly 4 --keep-monthly 6 >>"$LOG" 2>&1
  fi
  [ "$hong" = "$hong_truoc" ]
}
buoc_ban_chinh() {
  local ma
  "${NEN[@]}" node "$LIB" chay >>"$LOG" 2>&1; ma=$?
  [ "$ma" -eq 0 ] || { log "LỖI lượt chính mã $ma${hong:+; phần khác hỏng:$hong}"; bao "Lượt sao lưu lỗi (mã $ma) — xem $LOG"; }
  return "$ma"
}

# ---- các bước của `kiem` và `kiem-db`
buoc_kiem_o_tuan() { o_san_sang || { ghi_loi o-vang; bao "Ổ sao lưu vắng — lượt kiểm không chạy"; return 1; }; }
buoc_kiem() {
  local ma
  "${NEN[@]}" node "$LIB" kiem 2>&1 | tee -a "$LOG"; ma=${PIPESTATUS[0]}
  [ "$ma" -eq 0 ] || bao "Kiểm bản sao lưu LỖI — xem $LOG"; return "$ma"
}
buoc_kiem_o_thang() { [ "$1" -eq 0 ] || { bao "Ổ sao lưu vắng — kiểm DB không chạy"; return 1; }; }
buoc_kiem_db() {
  local ma
  "${NEN[@]}" node "$BIN/kiem-db-container.mjs" 2>&1 | tee -a "$LOG"; ma=${PIPESTATUS[0]}
  [ "$ma" -eq 0 ] || bao "Kiểm khôi phục DB LỖI — xem $LOG"; return "$ma"
}

# Dòng giờ in ra stderr, còn sổ lượt chạy chỉ đọc tệp đầu ra của lịch (tệp lịch tách hai luồng), nên ba lệnh của lịch nhập hai luồng.
lenh="${1:-}"; shift || true
case "$lenh" in chay|kiem|kiem-db) exec 2>&1 ;; esac
case "$lenh" in
  init)
    o_san_sang && { echo "kho đã có"; exit 1; }
    [ -d "$V" ] || { echo "ổ chưa gắn"; exit 1; }
    pw >/dev/null 2>&1 || { echo "Keychain chưa có mục $SAO_LUU_KEYCHAIN_MUC — Mạnh tự gõ: security add-generic-password -s $SAO_LUU_KEYCHAIN_MUC -a onehub -w"; exit 6; }
    r init ;;
  chay)
    if [ "${1:-}" != "--ep" ]; then
      gio=$(TZ=Asia/Ho_Chi_Minh date +%H%M)
      if [ "$gio" -lt 0630 ] || { [ "$gio" -ge 1400 ] && [ "$gio" -lt 1445 ]; }; then log "bỏ: khung thu ưu tiên ($gio VN)"; exit 0; fi
    fi
    job_step sao-luu-ssd cho-khoa buoc_cho_khoa "${1:-}"
    job_step sao-luu-ssd kiem-o buoc_kiem_o || exit 1
    t0=$(date +%s); hong=""
    job_step sao-luu-ssd ban-phu buoc_ban_phu
    job_step sao-luu-ssd ban-tu-lieu buoc_ban_tu_lieu
    job_step sao-luu-ssd ban-chinh buoc_ban_chinh || exit $?
    log "xong lượt $(( $(date +%s) - t0 ))s; ổ dùng $(df -h "$V" | awk 'NR==2{print $3"/"$2}')"
    if [ -n "$hong" ]; then log "LỖI bản chính đạt nhưng phần khác hỏng:$hong — thoát mã 20"; bao "Sao lưu: bản chính đạt, phần khác hỏng:$hong — xem $LOG"; exit 20; fi ;;
  kiem)
    job_step sao-luu-ssd-kiem kiem-o buoc_kiem_o_tuan || exit 1
    job_step sao-luu-ssd-kiem kiem buoc_kiem; exit $? ;;
  kiem-db)
    # launchd chạy mỗi Chủ nhật 15:30 với --dau-thang; chỉ Chủ nhật đầu tháng mới chạy thật (nạp 7 GB vào container tạm).
    if [ "${1:-}" = "--dau-thang" ]; then
      [ "$(date +%d | sed 's/^0//')" -le 7 ] || exit 0
      cho_khoa_s4 "kiem-db: "
    fi
    # Lượt tự bỏ không in dòng giờ nào, nên hỏi ổ trước, xét giờ và tải, rồi mới ghi bước. Thời gian chờ khoá vì vậy chỉ có trong nhật ký.
    o_san_sang; o=$?
    if [ "$o" -eq 0 ]; then
      # GS 24/11: chỉ khi load1 < 12 và ngoài 05:30–06:30, 14:00–14:45 VN
      gio=$(TZ=Asia/Ho_Chi_Minh date +%H%M); l1=$(sysctl -n vm.loadavg | awk '{print int($2)}')
      if { [ "$gio" -ge 0530 ] && [ "$gio" -lt 0630 ]; } || { [ "$gio" -ge 1400 ] && [ "$gio" -lt 1445 ]; } || [ "$l1" -ge 12 ]; then
        log "kiem-db bỏ: giờ $gio VN, load1 $l1"; exit 0; fi
    fi
    job_step sao-luu-ssd-kiem-db kiem-o buoc_kiem_o_thang "$o" || exit 1
    job_step sao-luu-ssd-kiem-db kiem-db buoc_kiem_db; exit $? ;;
  trang-thai)
    o_san_sang || { echo "Sao lưu SSD: ổ vắng"; exit 1; }
    node "$LIB" trang-thai 2>&1 | sed 's/sao-luu-ngoai-may: Sao lưu ngoài máy/Sao lưu SSD/' ; exit "${PIPESTATUS[0]}" ;;
  *) echo "lệnh: init | chay [--ep] | kiem | kiem-db | trang-thai"; exit 2 ;;
esac
