#!/bin/bash
# thu-so-s06-run.sh — wrapper cho lịch thu số S06 (nhãn com.oneinvest.thu-so-s06).
# claudedp-0312-19 (B) + claudedp-0312-21. KHÔNG chứa địa chỉ nguồn: tầng A nằm ở
# tệp env quyền 600 ngoài kho (mặc định ~/.config/onehub/s06-thu-so.env, đúng một
# dòng S06_WEB_BASE=…). Wrapper chỉ đọc giá trị rồi truyền cho bộ thu, không in ra.
#
# Đây là ĐƯỜNG DUY NHẤT tới lượt thu thật: pipeline/thu-so-s06.mjs từ chối lượt thu
# khi thiếu dấu S06_TU_WRAPPER=1, mà chỉ wrapper này đặt.
#
# Luật, theo thứ tự:
#   (1) tham số: --tran-tin N (1..460, mặc định 460) → bộ thu --limit N;
#       --nguong-captcha K (1..2, mặc định 2) → bộ thu S06_NGUONG_CAPTCHA=K.
#       Ngoài khoảng, không phải số nguyên, hay DÀI QUÁ số chữ số cho phép → TỪ CHỐI, thoát 64,
#       không chạy gì. Phải chặn theo độ dài TRƯỚC khi so: bash so số 64-bit, số dài hơn thì tràn,
#       cả hai phép so thành sai và giá trị lọt qua rào (03/12: 20 chữ số đi thẳng tới bộ thu).
#   (2) chống chạy chồng: khoá = mkdir nguyên tử + pid. Lượt trước còn sống → bỏ lượt,
#       thoát 0; còn sống quá TREO_PHUT phút → nghi treo, thoát 3. Khoá sót → nhận lại.
#   (3) dấu dừng ngày <thư mục dấu>/thu-so-s06-dung-ngay-<ngày>: có thì KHÔNG chạy — LUÔN
#       thắng tham số (không có cờ nào gỡ được), thoát 0. Ghi dấu khi bộ thu thoát 2, 130,
#       143, hoặc in dấu máy đọc được (dòng có S06_DUNG_CAPTCHA= hay S06_DUNG_NGAY= — bộ thu in
#       dấu TRƯỚC bước ghi, nên dấu vẫn có khi bước ghi ném lỗi và bộ thu thoát 1), hoặc wrapper
#       nhận INT/TERM. KHÔNG ghi được dấu thì thoát 5, log nói rõ là CHƯA ghi. Chỉ người gỡ
#       bằng tay: rm tệp dấu.
#   (4) rào cấu hình — sai thì thoát 1 TRƯỚC khi mở trình duyệt: đúng trình cft
#       (ONEHUB_TRINH_DUYET=cft và ONEHUB_BROWSER_CFT chạy được), S06_TIN_TRONG_NGAY=4,
#       tệp env quyền 600 đúng một dòng.
#   (5) wrapper nhận INT/TERM → chuyển cho bộ thu (bộ thu dừng lấy tin ngay, tự nạp rồi tắt
#       trình duyệt, thoát 130), chờ tối đa CHO_THU giây rồi KILL. Mặc định 75 — phải dài hơn
#       tổng hạn chờ của bộ thu (25 s + 20 s + 10 s); test soi hai con số này với nhau. Không có
#       chờ không đáy: treo là giữ khoá, là mọi lượt sau bị bỏ im lặng.
#
# BT12 nấc 2 (claudedp-2912-11): cổng quyền ở mục (3b) — thoát 0 thêm nghĩa «nguồn tạm dừng,
# bỏ lượt», thoát 1 thêm nghĩa «không đọc được quyền (fail-closed)».
# Mã thoát: của bộ thu truyền nguyên (2 = bị chặn nguồn hoặc đạt ngưỡng) · 0 bỏ lượt ·
# 1 rào/thiếu · 3 lượt trước nghi treo · 5 không ghi được dấu dừng ngày · 64 tham số sai.
# KHÔNG tự cài launchd: plist nằm ngoài kho, đổi là bước triển khai có GIAO riêng.
#
# Biến THU_SO_S06_* chỉ để test đè đường và hạn chờ (kịch bản chạy với thư mục tạm):
#   GOC · KHOA · MARK_DIR · LOG · ENV_TEP · SCRIPT · NGAY · TRUC_TIEN · CHO_THU · TREO_PHUT
set -uo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
export PATH="$HOME/.local/node-v24.21.0/bin:$PATH"
GOC="${THU_SO_S06_GOC:-$ROOT/state/thu-so-s06}"
KHOA="${THU_SO_S06_KHOA:-$GOC/khoa-luot}"
MARK_DIR="${THU_SO_S06_MARK_DIR:-$HOME/.config/onehub}"
TEP_ENV="${THU_SO_S06_ENV_TEP:-$MARK_DIR/s06-thu-so.env}"
LOG="${THU_SO_S06_LOG:-$ROOT/pipeline/logs/thu-so-s06.log}"
SCRIPT="${THU_SO_S06_SCRIPT:-$ROOT/pipeline/thu-so-s06.mjs}"
NGAY="${THU_SO_S06_NGAY:-$(date +%F)}"
TRUC_TIEN="${THU_SO_S06_TRUC_TIEN:-1}" # 1: chữ của bộ thu ra thẳng stdout (launchd ghi lại)
CHO_THU="${THU_SO_S06_CHO_THU:-75}"    # sau khi chuyển INT/TERM: chờ bộ thu bấy nhiêu giây rồi KILL (dài hơn 25+20+10 s của bộ thu)
TREO_PHUT="${THU_SO_S06_TREO_PHUT:-75}" # lượt trước còn sống quá bấy nhiêu phút → nghi treo

# ZC37: in giờ bước thu bằng dòng ghim JOB STEP — thư viện vắng thì chạy như thường,
# không đổi thứ tự bước, điều kiện dừng, mã thoát
bash -n "$ROOT/scripts/lib/job-step.sh" 2>/dev/null && . "$ROOT/scripts/lib/job-step.sh" || true

say() { echo "$(date '+%Y-%m-%dT%H:%M:%S%z') [wrapper] $*" >> "$LOG"; }
la_so_nguyen() { case "$1" in ''|*[!0-9]*) return 1 ;; *) return 0 ;; esac; }
# số nguyên không dấu, tối đa N chữ số — bắt theo ĐỘ DÀI rồi mới so (xem mục 1 ở đầu tệp)
la_so_nho() { la_so_nguyen "$1" && [ "${#1}" -le "$2" ]; }
# quyền tệp, ba chữ số bát phân — GNU TRƯỚC, BSD sau, cùng lý do như mtime_giay bên dưới (BSD stat từ chối -c)
che_do_tep() {
  local kq
  kq="$(stat -c '%a' "$1" 2>/dev/null)" || kq="$(stat -f '%Lp' "$1" 2>/dev/null)"
  printf '%s' "${kq: -3}"
}
# mtime của tệp, giây kể từ epoch. Thứ tự đảo thì sai trên Linux: GNU `stat -f` là «trạng thái
# hệ tệp», thoát 0 với chữ không phải số (ZC27); còn BSD stat từ chối -c nên mới hỏi GNU trước
mtime_giay() {
  local kq
  kq="$(stat -c %Y "$1" 2>/dev/null)" || kq="$(stat -f %m "$1" 2>/dev/null)"
  la_so_nguyen "$kq" && printf '%s' "$kq" || printf '%s' "$(date +%s)"
}
# tiến trình còn chạy: loại zombie (con đã chết mà chưa gặt vẫn trả lời kill -0)
con_song() {
  local s
  s="$(ps -o stat= -p "$1" 2>/dev/null | tr -d '[:space:]')"
  case "$s" in ''|Z*) return 1 ;; esac
  return 0
}

mkdir -p "$(dirname "$LOG")" 2>/dev/null

# ─── (1) tham số ───
TRAN_TIN=460
NGUONG=2
while [ $# -gt 0 ]; do
  case "$1" in
    --tran-tin|--nguong-captcha)
      [ $# -ge 2 ] || { say "từ chối: $1 thiếu giá trị — không chạy"; exit 64; }
      case "$1" in --tran-tin) TRAN_TIN="$2" ;; *) NGUONG="$2" ;; esac
      shift 2 ;;
    --tran-tin=*) TRAN_TIN="${1#*=}"; shift ;;
    --nguong-captcha=*) NGUONG="${1#*=}"; shift ;;
    *) say "từ chối tham số lạ — không chạy"; exit 64 ;;
  esac
done
if ! la_so_nho "$TRAN_TIN" 3 || [ "$TRAN_TIN" -lt 1 ] || [ "$TRAN_TIN" -gt 460 ]; then
  say "từ chối: --tran-tin phải là số nguyên 1..460 — không chạy"
  exit 64
fi
if ! la_so_nho "$NGUONG" 1 || [ "$NGUONG" -lt 1 ] || [ "$NGUONG" -gt 2 ]; then
  say "từ chối: --nguong-captcha phải là số nguyên 1..2 — không chạy"
  exit 64
fi
if ! la_so_nho "$CHO_THU" 3 || [ "$CHO_THU" -lt 1 ] || [ "$CHO_THU" -gt 600 ]; then
  say "từ chối: THU_SO_S06_CHO_THU phải là số nguyên 1..600 — không chạy"
  exit 64
fi
if ! la_so_nho "$TREO_PHUT" 6 || [ "$TREO_PHUT" -gt 100000 ]; then
  say "từ chối: THU_SO_S06_TREO_PHUT phải là số nguyên không âm — không chạy"
  exit 64
fi

# ─── (2) chống chạy chồng ───
mkdir -p "$(dirname "$KHOA")"
if ! mkdir "$KHOA" 2>/dev/null; then
  PID_CU="$(cat "$KHOA/pid" 2>/dev/null || true)"
  # lượt trước vừa lấy khoá chưa kịp ghi pid → chờ một nhịp rồi đọc lại, không giật khoá
  [ -n "$PID_CU" ] || { sleep 1; PID_CU="$(cat "$KHOA/pid" 2>/dev/null || true)"; }
  if [ -n "$PID_CU" ] && kill -0 "$PID_CU" 2>/dev/null; then
    TUOI_PHUT=$(( ( $(date +%s) - $(mtime_giay "$KHOA/pid") ) / 60 ))
    if [ "$TUOI_PHUT" -ge "$TREO_PHUT" ]; then
      say "lượt trước (pid $PID_CU) còn chạy $TUOI_PHUT phút — quá $TREO_PHUT phút, nghi treo: kiểm tiến trình ấy, không chạy chồng"
      exit 3
    fi
    say "bỏ lượt — lượt trước còn chạy (pid $PID_CU, $TUOI_PHUT phút)"
    exit 0
  fi
  say "khoá sót (pid ${PID_CU:-?} đã chết) — nhận lại khoá"
  rm -rf "$KHOA"
  if ! mkdir "$KHOA" 2>/dev/null; then say "bỏ lượt — không lấy được khoá"; exit 0; fi
fi
echo "$$" > "$KHOA/pid"
don_khoa() { [ "$(cat "$KHOA/pid" 2>/dev/null)" = "$$" ] && rm -rf "$KHOA"; return 0; }
trap don_khoa EXIT

# ─── (3) dấu dừng ngày — luôn thắng tham số ───
MARK="$MARK_DIR/thu-so-s06-dung-ngay-$NGAY"
if [ -f "$MARK" ]; then
  say "dừng theo ngày $NGAY — có dấu dừng ngày; dấu luôn thắng tham số, không mở trình duyệt"
  exit 0
fi

# ─── (3b) cổng quyền (BT12 nấc 2, claudedp-2912-11) — hỏi tệp quyền của đường ống ───
# thoát 0 được thu · 1 không đọc được quyền (fail-closed) · 3 nguồn tạm dừng (bỏ lượt,
# không dấu dừng ngày); khoá lượt mục (2) tự nhả qua bẫy EXIT.
QT_RC=0
QT_KQ="$(node "$ROOT"/collector/contract/quyen-thu.mjs S06)" || QT_RC=$?
if [ "$QT_RC" -eq 3 ]; then echo "$QT_KQ — bỏ qua lượt thu S06"; exit 0; fi
if [ "$QT_RC" -ne 0 ]; then echo "❌ quyen-thu S06 lỗi — dừng (fail-closed): $QT_KQ"; exit 1; fi

# ─── (4) rào cấu hình — trước khi mở trình duyệt ───
if [ ! -f "$TEP_ENV" ] || [ -L "$TEP_ENV" ]; then
  say "thiếu tệp env (hoặc tệp là liên kết mềm) — thoát 1, không gọi nguồn"
  exit 1
fi
CHE="$(che_do_tep "$TEP_ENV")"
if [ "$CHE" != "600" ]; then
  say "tệp env phải quyền 600 (hiện $CHE) — thoát 1, không gọi nguồn"
  exit 1
fi
SO_DONG="$(grep -c '' "$TEP_ENV")"
GIA_TRI="$(sed -n 's/^S06_WEB_BASE=//p' "$TEP_ENV")"
if [ "$SO_DONG" != "1" ] || [ -z "$GIA_TRI" ] || ! printf '%s\n' "$GIA_TRI" | grep -Eq '^https://[^[:space:]]+$'; then
  say "tệp env phải đúng một dòng S06_WEB_BASE= địa chỉ https — thoát 1, không gọi nguồn"
  exit 1
fi
if [ "${ONEHUB_TRINH_DUYET:-}" != "cft" ]; then
  say "rào cft: ONEHUB_TRINH_DUYET phải là cft — thoát 1, không gọi nguồn"
  exit 1
fi
if [ -z "${ONEHUB_BROWSER_CFT:-}" ] || [ ! -x "${ONEHUB_BROWSER_CFT}" ]; then
  say "rào cft: ONEHUB_BROWSER_CFT thiếu hoặc không chạy được — thoát 1, không gọi nguồn"
  exit 1
fi
if [ "${S06_TIN_TRONG_NGAY:-}" != "4" ]; then
  say "rào 4 ngày: S06_TIN_TRONG_NGAY phải là 4 — thoát 1, không gọi nguồn"
  exit 1
fi

# ─── chạy bộ thu ───
say "chạy lượt · trần tin $TRAN_TIN · ngưỡng captcha $NGUONG"
TMP_DIR="$(mktemp -d "${TMPDIR:-/tmp}/thu-so-s06-run.XXXXXX")"
ONG="$TMP_DIR/ong"      # ống dẫn chữ của bộ thu ra màn/không, và vào bản ghi để dò dấu
XUAT="$TMP_DIR/xuat"
: > "$XUAT"
mkfifo "$ONG"
export S06_WEB_BASE="$GIA_TRI" S06_NGUONG_CAPTCHA="$NGUONG" S06_TU_WRAPPER=1
THU_T0="$(date +%s)"
node "$SCRIPT" --minutes 60 --threads 2 --limit "$TRAN_TIN" > "$ONG" 2>&1 &
CON_PID=$!
if [ "$TRUC_TIEN" = "1" ]; then tee "$XUAT" < "$ONG" & else cat > "$XUAT" < "$ONG" & fi
DOC_PID=$!

# wrapper nhận INT/TERM → chuyển cho bộ thu (bộ thu tự flush, nạp rồi thoát 130), rồi chờ nó xong
TIN_HIEU=""
chuyen_tin_hieu() {
  TIN_HIEU="$1"
  kill -s "$1" "$CON_PID" 2>/dev/null
  say "wrapper nhận $1 — chuyển cho bộ thu, chờ tối đa ${CHO_THU}s"
}
trap 'chuyen_tin_hieu TERM' TERM
trap 'chuyen_tin_hieu INT' INT
wait "$CON_PID"
CODE=$?
# đã chuyển tín hiệu mà bộ thu chưa gặt → canh theo nhịp, hết hạn thì KILL
if [ -n "$TIN_HIEU" ] && con_song "$CON_PID"; then
  HAN=$(( $(date +%s) + CHO_THU ))
  while con_song "$CON_PID"; do
    if [ "$(date +%s)" -ge "$HAN" ]; then
      say "bộ thu không dừng trong ${CHO_THU}s sau $TIN_HIEU — KILL để nhả khoá"
      kill -KILL "$CON_PID" 2>/dev/null
      break
    fi
    sleep 0.2
  done
  wait "$CON_PID" 2>/dev/null
  CODE=$?
fi
# chờ thợ ghi xong tối đa 10 giây: một tiến trình con còn giữ ống không được làm wrapper treo
VONG=0
while con_song "$DOC_PID" && [ "$VONG" -lt 50 ]; do sleep 0.2; VONG=$((VONG + 1)); done
kill "$DOC_PID" 2>/dev/null
wait "$DOC_PID" 2>/dev/null

# ─── quyết định ghi dấu dừng ngày ───
LY_DO=""
case "$CODE" in
  2) LY_DO="bộ thu thoát 2 (bị chặn nguồn hoặc đạt ngưỡng captcha)" ;;
  130) LY_DO="bộ thu thoát 130 (bị ngắt)" ;;
  143) LY_DO="bộ thu thoát 143 (bị dừng)" ;;
esac
if grep -Eq 'S06_DUNG_(CAPTCHA|NGAY)=' "$XUAT"; then LY_DO="${LY_DO:+$LY_DO; }bộ thu đã in dấu dừng máy đọc được (captcha đạt ngưỡng hoặc 403/429)"; fi
if [ -n "$TIN_HIEU" ]; then LY_DO="${LY_DO:+$LY_DO; }wrapper nhận $TIN_HIEU"; fi
rm -rf "$TMP_DIR"
if [ -n "$LY_DO" ]; then
  DA_GHI=0
  if mkdir -p "$MARK_DIR" 2>/dev/null && (umask 077; printf '%s\n' "$NGAY" > "$MARK") 2>/dev/null && [ -f "$MARK" ]; then
    DA_GHI=1
  fi
  if [ "$DA_GHI" = 1 ]; then
    say "ghi dấu dừng ngày $NGAY — $LY_DO. Gỡ: rm tệp dấu, chỉ người làm."
  else
    # 03/12: không ghi được thì phải nói là CHƯA ghi — nếu không, lượt sau vẫn chạy mà người vận hành tưởng đã dừng
    CODE=5
    say "KHÔNG ghi được dấu dừng ngày $NGAY ($LY_DO) — lượt sau VẪN SẼ CHẠY; thoát 5. Kiểm thư mục dấu rồi ghi tay tệp dấu của ngày $NGAY."
  fi
fi
# ZC37: MỘT dòng ghim giờ bước thu (bộ thu chạy nền — tự đo giây rồi gọi job_step_ghi,
# khuôn thu-duoi-s06.sh); thư viện vắng thì không in, mọi mã thoát giữ nguyên
if [ "$(type -t job_step_ghi)" = "function" ]; then
  THU_GIAY=$(( $(date +%s) - THU_T0 ))
  [ "$THU_GIAY" -lt 0 ] && THU_GIAY=0
  job_step_ghi "thu-so-s06" "thu" "$CODE" "$THU_GIAY"
fi
say "kết thúc lượt · mã $CODE"
exit "$CODE"
