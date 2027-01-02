#!/bin/bash
# apify-facebook-daily.sh — Thu thập tin BĐS từ Facebook Groups qua Apify
# (KHÔNG dùng account Facebook cá nhân — Apify dùng proxy infrastructure riêng)
#
# Chạy 2 lượt/tuần (thứ Ba + thứ Sáu 06:00 — s05-slo-theo-lich, từ 7/11) qua
# launchd, rồi nạp snapshot mới + transform S05. Chi phí ~100 posts/lượt.
#
# Env: ~/.oneinvest/cloud.env cần có APIFY_TOKEN
set -uo pipefail
# S05_DAILY_ROOT/S05_DAILY_STATE/S05_COLLECTOR_MJS: override cho test (2112-15)
# — mặc định đúng máy thật, không đổi hành vi lượt lịch.
ROOT="${S05_DAILY_ROOT:-$(cd "$(dirname "$0")/.." && pwd)}"
export PATH="$HOME/.local/node-v24.21.0/bin:$PATH"
export DATABASE_URL="${DATABASE_URL:-postgres://oneinvest:oneinvest@localhost:5433/oneinvest}"
# Collector API cần key để accept requests
AGENT_KEY=$(cat $HOME/.openclaw/credentials/oneinvest-agent.key 2>/dev/null | tr -d '
')
export AGENT_API_KEYS="$AGENT_KEY"
# 2510-31(5): bước thu in dòng ghim chuẩn qua job-step.sh (nạp sớm — bước thu
# nằm TRƯỚC phần source ở dưới).
. "$ROOT/scripts/lib/job-step.sh"
# 2112-15 mở lại: bước thu chạy qua HÀM bọc — job_step thấy lệnh là hàm, hàm
# gặp mã 42 (báo nguồn tạm dừng theo vòng đời, không-lỗi) thì đặt cờ
# TAM_DUNG rồi TRẢ 0: job_step không in JOB FAIL cho một lượt tạm dừng bình
# thường (sổ lượt chạy BT6 và người dò log sẽ đếm nhầm là hỏng); mã khác
# trả nguyên cho job_step ghi đúng. Không sửa scripts/lib/job-step.sh.
# 2112-15 mở lại lần 3: bộ thu chỉ thoát 42 khi S05_MA_TAM_DUNG=1 (mọi nơi
# gọi khác — test đã ký, gọi tay — thoát 0 như cũ), nên hàm ĐẶT BIẾN đó
# đúng cho lời gọi của script lịch.
TAM_DUNG=0
thu_may() {
  S05_MA_TAM_DUNG=1 node "${S05_COLLECTOR_MJS:-$ROOT/pipeline/apify-facebook-collector.mjs}"
  local rc=$?
  if [ "$rc" = "42" ]; then TAM_DUNG=1; return 0; fi
  return "$rc"
}
THU_RC=0
job_step apify-facebook-daily apify-facebook-collector thu_may || THU_RC=$?
# 2112-15: cờ tạm dừng → thoát 0 NGAY, TRƯỚC phần khoá nạp chung với kênh tin
# S03: lượt tạm dừng không có gì để nạp, chờ khoá 5′ rồi thoát 1 là hỏng oan
# trong log launchd (3/4 lượt khi nguồn dừng). Mã khác ≠0 (thu hỏng thật)
# KHÔNG rơi vào đây — THU_RC giữ nguyên mã đó.
if [ "$TAM_DUNG" = "1" ]; then
  echo "S05 tạm dừng theo vòng đời (bộ thu thoát 42) — thoát 0, không khoá, không nạp"
  exit 0
fi
# 2510-4: KHÔNG nuốt mã thoát của bước thu — S05 active mà thu hỏng (vd 402)
# thì vẫn nạp snapshot sẵn có + transform, nhưng trả mã ≠0 ở CUỐI lượt.
if [ "$THU_RC" != 0 ]; then
  echo "⚠️ bước thu thoát mã $THU_RC — vẫn nạp snapshot sẵn có + transform; mã giữ lại trả cuối lượt"
fi

# Posts FB/Zalo flush vào snapshot zalo-agent khi buffer đủ 50 — nạp MỌI
# snapshot mới hơn lần chạy trước (state-file; idempotent nhờ ON CONFLICT
# post_id; buffer chưa flush sẽ được nạp ở chuỗi sau) rồi transform.
# AU3 phần nạp (claudedp-2310-8): BỎ `|| true` + state nhảy qua snapshot hỏng
# (bài học 22/10 — snapshot fail không bao giờ được nạp lại). Retry
# ECONNREFUSED 5×20s; còn lỗi thì dừng chuỗi TẠI ĐÓ, state giữ ở snapshot
# thành công cuối, exit ≠0 và KHÔNG transform trên dữ liệu thiếu.
STATE="${S05_DAILY_STATE:-$ROOT/pipeline/logs/apify-daily.state}"
import_one() {
  local snap="$1" try
  TMPLOG=$(mktemp)
  for try in 1 2 3 4 5; do
    if node "$ROOT/pipeline/import-airbnb.mjs" "$snap" >"$TMPLOG" 2>&1; then
      cat "$TMPLOG"; return 0
    fi
    if ! grep -q "ECONNREFUSED" "$TMPLOG"; then
      cat "$TMPLOG"; return 1 # lỗi khác DB — retry vô ích
    fi
    echo "ECONNREFUSED (lần $try/5) — DB chưa lên? chờ 20s rồi nạp lại $snap"
    sleep 20
  done
  cat "$TMPLOG"; return 1
}
# Sort theo MỐC THỜI GIAN ở basename (mở lại 2310-8 R1): sort đường dẫn xếp
# THEO CITY trước — hanoi T13 nạp xong, hcmc T07 lỗi ⇒ state=T13, lượt sau
# BỎ QUA hcmc T07 vĩnh viễn. Sort TS toàn cục để nạp đúng thứ tự thời gian.
# Khoá quanh đọc-nạp-ghi state (mở lại 2310-8 a): zalo-import-daily.sh chạy
# 00:00 trên CHUNG state này — hai job đụng state là mất/sót snapshot.
LOCK_DIR="$STATE.lock"
# 2510-9: khoá nằm trong pipeline/logs sống qua kill -9/mất điện — ghi PID +
# giờ lấy khoá; PID chết hoặc khoá >2h thì gỡ lấy lại, đỡ kẹt tới khi gỡ tay.
# 2510-31(2): 'luc' không phải số làm $(( )) lỗi cú pháp văng cả vòng until —
# kiểm số TRƯỚC khi tính tuổi; hỏng thì coi như khoá cũ kiểu PID (gỡ được).
# 2510-31(3): rm -rf không xoá được mà vẫn trả 0 → vòng chờ quay bận vô hạn —
# chỉ thành công khi thư mục THẬT hết; còn lại rơi vào trần 60 lượt + sleep.
go_khoa_cu() {
  local pid="" luc=""
  [ -f "$LOCK_DIR/pid" ] && read -r pid < "$LOCK_DIR/pid"
  [ -f "$LOCK_DIR/luc" ] && read -r luc < "$LOCK_DIR/luc"
  local goc_do_tuoi=0
  if [ -n "$pid" ] && ! kill -0 "$pid" 2>/dev/null; then
    echo "gỡ khoá cũ của PID $pid (tiến trình đã chết)"; goc_do_tuoi=1
  elif [ -n "$luc" ] && ! [[ "$luc" =~ ^[0-9]+$ ]]; then
    echo "gỡ khoá cũ — file luc không phải số (PID ${pid:-?}, giá trị lạ)"; goc_do_tuoi=1
  elif [ -n "$luc" ] && [ $(( $(date +%s) - luc )) -gt 7200 ]; then
    echo "gỡ khoá cũ hơn 2h (PID ${pid:-?}, lấy lúc $luc)"; goc_do_tuoi=1
  fi
  if [ "$goc_do_tuoi" = "1" ]; then
    rm -rf "$LOCK_DIR" 2>/dev/null
    [ ! -e "$LOCK_DIR" ] && return 0
    echo "⚠️ không gỡ được khoá $LOCK_DIR (quyền? NFS?) — giữ chờ" >&2
    return 1
  fi
  return 1
}
i=0; until mkdir "$LOCK_DIR" 2>/dev/null; do
  go_khoa_cu || { i=$((i+1)); [ "$i" -ge 60 ] && { echo "❌ khoá $LOCK_DIR bận >5′ — job khác đang nạp?"; exit 1; }; sleep 5; }
done
echo $$ > "$LOCK_DIR/pid"; date +%s > "$LOCK_DIR/luc"
trap 'rm -rf "$LOCK_DIR" 2>/dev/null; [ -n "${TMPLOG:-}" ] && rm -f "$TMPLOG"' EXIT
# đọc state SAU khi có khoá — hai job 00:00 không đọc-ghi chéo nhau
# <<<CON-TRO-NAP (ZC25) — khối này GIỐNG HỆT ở zalo-import-daily.sh và apify-facebook-daily.sh
# doc_con_tro <tệp>: in mốc đã nạp tới. Tệp vắng = lần đầu, mốc 0. Tệp có mặt mà rỗng, sai khuôn hay không đọc được
# thì trả 3, không in gì: trước ZC25 ca ấy lặng lẽ nạp lại từ đầu (khoảng 3 giờ máy). Khuôn bằng TS_RE ở dưới.
doc_con_tro() {
  local moc khuon='^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{6}([0-9]{3})?(-[0-9]+)?Z?$'
  if [ ! -e "$1" ] && [ ! -L "$1" ]; then echo "00000000T000000"; return 0; fi
  moc=$(cat "$1" 2>/dev/null | tr '\000' '?'; exit "${PIPESTATUS[0]}") || return 3
  [ "$moc" = "00000000T000000" ] || [[ "$moc" =~ $khuon ]] || return 3
  printf '%s\n' "$moc"
}
# ghi_con_tro <tệp> <mốc>: ghi ra tệp tạm cùng thư mục rồi đổi tên — bị giết giữa chừng thì tệp còn trọn mốc cũ.
# Tên tạm cố định: hai tệp bọc cùng giữ một khoá nên không ghi chồng, và lượt sau tự dọn tệp tạm sót lại.
ghi_con_tro() {
  printf '%s\n' "$2" > "$1.tam" && mv -f "$1.tam" "$1" || { echo "⚠️ không ghi được con trỏ $1 — lượt sau nạp lại từ mốc cũ" >&2; return 1; }
}
# cau_tim_moc <nguồn>: in câu SQL tìm mốc đúng. Lọc theo khuôn vì dòng thử đuôi TEST xếp sau mọi mốc thật.
cau_tim_moc() {
  echo "SELECT max(split_part(snapshot_id, '__', 3) COLLATE \"C\") FROM airbnb_snapshots WHERE source = '$1' AND split_part(snapshot_id, '__', 3) ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{6}([0-9]{3})?(-[0-9]+)?Z?\$'"
}
# bao_con_tro_hong <tệp>: con trỏ TIN hỏng — người phải đặt lại mốc, máy không đoán.
bao_con_tro_hong() {
  echo "❌ con trỏ nạp hỏng (rỗng, sai khuôn hoặc không đọc được): $1 — dừng, không nạp bản nào, không ghi đè tệp" >&2
  echo "   KHÔNG xoá tệp, KHÔNG đặt về 00000000T000000: cả hai đều nạp lại từ đầu, mất khoảng 3 giờ máy." >&2
  echo "   Mốc đúng là bản thu S03 mới nhất đã nạp: $(cau_tim_moc zalo-agent); ghi mốc ấy vào tệp rồi chạy lại." >&2
}
# CON-TRO-NAP>>>
LAST=$(doc_con_tro "$STATE") || { bao_con_tro_hong "$STATE"; exit 3; }
MAXTS="$LAST"
NAP_FAILED=0
# Chỉ nhận TS đúng dạng mốc thời gian (BÁO 2410-2, mở lại 2310-8 vòng 3):
# thư mục '…__zalo-agent__TEST' cho TS=TEST > mọi mốc 2026… → state nhảy,
# mọi snapshot thật sau đó bị bỏ. Không khớp → bỏ thư mục + log.
# Khuôn: giây (6 số, bản cũ) HOẶC mili-giây (9 số, storage.ts b0898fe trở đi)
# HOẶC kèm hậu tố '-n' khi trùng mili-giây. Sort chuỗi vẫn đúng thứ tự vì
# các khuôn chia sẻ tiền tố tới giây (state 6 số cũ giữ nguyên).
# GIỐNG HỆT zalo-import-daily.sh — hai bản phải không lệch nhau (BÁO 2510-5).
TS_RE='^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{6}([0-9]{3})?(-[0-9]+)?Z?$'
# 0311-8: ls -1d với glob vượt ARG_MAX (11.082 thư mục ≈ 1MB > 1.048.576) —
# ls thoát 126 'Argument list too long', 2>/dev/null nuốt lỗi → vòng lặp rỗng
# mà job vẫn thoát 0 (S03 ngừng nạp từ 02/11). find tự duyệt, KHÔNG truyền
# đối số qua exec; liệt kê lỗi → thoát khác 0 và KHÔNG ghi state.
DS_DIR=$(find "$ROOT/collector/snapshots" -maxdepth 2 -type d -name '*__zalo-agent__*') || {
  echo "❌ lỗi liệt kê snapshot (find)" >&2; exit 3
}
# 0311-8 MỞ LẠI: find thoát 0 mà danh sách rỗng KHI state đã có mốc thật
# (LAST ≠ 00000000T000000) = mất dấu snapshot — thoát 3, KHÔNG ghi state;
# lần đầu chưa có mốc thì rỗng là bình thường, thoát 0.
if [ -z "$DS_DIR" ] && [ "$LAST" != "00000000T000000" ]; then
  echo "❌ không liệt kê được snapshot nào dù state đã có mốc $LAST — kiểm thư mục snapshot" >&2
  exit 3
fi
# 0412-6 (claudedp-0412-6): khối lọc MỘT lệnh awk GIỐNG HỆT hai bản (BÁO 2510-5):
# không sinh tiến trình con theo thư mục (41.925 thư mục × ~4 tiến trình làm nhịp
# nạp 15′ TIMEOUT); bỏ dir '.<id>.partial', TS lệch khuôn bỏ kèm cảnh báo stderr,
# sort theo "ts đường", cắt ts giữ nguyên đường. Tầng A đọc từ tệp env 600 lúc chạy.
LOC=$(printf '%s\n' "$DS_DIR" | awk -v re="$TS_RE" '
  {
    d = $0
    b = d; sub(/.*\//, "", b)
    if (b ~ /^\./) next                       # 2510-8: dir .<id>.partial đang ghi — bỏ
    ts = b; sub(/.*__/, "", ts)
    if (ts !~ re) {
      print "bỏ qua thư mục TS không phải mốc thời gian: " d > "/dev/stderr"
      next
    }
    print ts " " d
  }
') || {
  echo "❌ lỗi liệt kê snapshot (awk)" >&2; exit 3
}
DANH_SACH=$(printf '%s\n' "$LOC" | sort | awk '{ sub(/^[^ ]+ /, ""); print }')
for SNAP in $DANH_SACH; do
  TS=${SNAP##*__}  # yyyymmddThhmmss — sort chuỗi = thời gian (0412-6: không sinh tiến trình con)
  if [[ "$TS" > "$LAST" ]]; then
    # 2510-8: thiếu manifest = snapshot CHƯA xong (bản mới ghi '.partial' rồi
    # rename; bản cũ crash giữa chừng) — KHÔNG được coi là đã nạp.
    if [ ! -f "$SNAP/manifest.json" ]; then
      if [ -n "$(find "$SNAP" -maxdepth 0 -mmin -30 2>/dev/null)" ]; then
        echo "⏸ snapshot chưa xong (thiếu manifest, <30′): $SNAP — giữ state, dừng chuỗi, lượt sau thử lại"
        NAP_FAILED=1
        break
      fi
      echo "⚠️ snapshot mồ côi (thiếu manifest, ≥30′) — bỏ qua, đi tiếp: $SNAP"
      [[ "$TS" > "$MAXTS" ]] && MAXTS="$TS"
      continue
    fi
    if ! import_one "$SNAP"; then
      echo "❌ nạp fail tại $SNAP — giữ state ở $MAXTS, dừng chuỗi (lần chạy sau nạp tiếp)"
      NAP_FAILED=1
      break
    fi
    [[ "$TS" > "$MAXTS" ]] && MAXTS="$TS"
  fi
done
MOC_RC=0
ghi_con_tro "$STATE" "$MAXTS" || MOC_RC=1
if [ "$NAP_FAILED" != "0" ]; then
  # thoát NGAY — không chạy transform/refresh trên dữ liệu thiếu
  exit 1
fi
# Mốc không ghi được: bản thu đã vào DB đủ nên vẫn dựng tin, chỉ mã cuối đỏ; lượt sau nạp lại một đoạn.
if [ "$MOC_RC" != 0 ]; then
  echo "JOB FAIL [apify-facebook-daily] bước ghi-con-tro mã $MOC_RC" >&2
  JOB_RC=$MOC_RC # lib/job-step.sh ở dưới giữ giá trị đặt sẵn
fi
# Từ đây trở xuống là làn Claude (AU3): chạy đủ các bước như cũ nhưng thoát bằng mã của bước
# hỏng ĐẦU TIÊN để launchd thấy lỗi.
. "$ROOT/scripts/lib/job-step.sh"
job_run apify-facebook-daily transform-fb node "$ROOT/pipeline/transform-fb.mjs"
job_run apify-facebook-daily refresh-bait-gap node "$ROOT/pipeline/refresh-bait-gap.mjs"
job_run apify-facebook-daily xep-hang-gia node "$ROOT/pipeline/xep-hang-gia.mjs"   # CG9: hạng giá sau định vị
# 2510-4: bước thu hỏng (đã log ở đầu) — nạp + transform vẫn chạy xong ở trên,
# giờ trả mã thu giữ lại để launchd thấy lượt có lỗi thu.
if [ "$THU_RC" != 0 ]; then exit "$THU_RC"; fi
exit "$JOB_RC"
