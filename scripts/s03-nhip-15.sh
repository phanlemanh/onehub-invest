#!/bin/bash
# s03-nhip-15.sh — PL22 duong-theo-tung-tin: ba bước không quyết giờ tin S03 hiện (ảnh, giá mồi, hạng giá), nhịp 15 phút, tách khỏi lượt nạp nhanh
# nên lượt nạp không phải chờ. Chỉ chạy khi công tắc `s03:lan-nhanh` là nap hay day; đang tắt thì thoát 0, vì lượt nạp tự làm ba bước ấy;
# không đọc được công tắc thì JOB FAIL, thoát 1.
# Không lấy khoá nạp; chỉ nhìn: lượt 00:00 đang giữ khoá ấy thì bỏ lượt, vì nó tự làm ba bước này và đang ghi lại trọn tin S03. Hai lượt của chính nó
# không chồng nhau: khoá riêng, chủ còn sống thì bỏ lượt. Đụng khoá DB thì bỏ bước, lượt sau làm; bốn lượt liền (một giờ) thì JOB FAIL, thoát 75.
# Bước hỏng vì lỗi khác: các bước sau vẫn chạy, thoát mã của bước hỏng đầu tiên. Bước treo quá trần thì bị dừng và tính là hỏng (mã 142).
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
export PATH="$HOME/.local/node-v24.21.0/bin:$PATH"
export DATABASE_URL="${DATABASE_URL:-postgres://oneinvest:oneinvest@localhost:5433/oneinvest}"
. "$ROOT/scripts/lib/job-step.sh"

LOI_CT=$(mktemp); CHE_DO=$(node "$ROOT/pipeline/lan-nhanh-s03.mjs" che-do 2>"$LOI_CT"); MA_CT=$?
cat "$LOI_CT" >&2; [ -s "$LOI_CT" ] && [ "$CHE_DO" = tat ] && MA_CT=1; rm -f "$LOI_CT"
case "$CHE_DO:$MA_CT" in
  nap:0|day:0) ;;
  *:[1-9]*) echo "JOB FAIL [s03-nhip-15] không đọc được công tắc lượt nhanh (DB chưa lên?)" >&2; exit 1 ;;
  *) echo "s03-nhip-15: công tắc lượt nhanh đang tắt, lượt nạp tự làm ba bước này"; exit 0 ;;
esac

LOGS="$ROOT/pipeline/logs"; mkdir -p "$LOGS"
KHOA="$LOGS/s03-nhip-15.khoa"
CHU=$(cat "$KHOA" 2>/dev/null)
if [ -n "$CHU" ] && kill -0 "$CHU" 2>/dev/null && ps -o command= -p "$CHU" | grep -q 's03-nhip-15'; then
  echo "⏭ bỏ lượt (lượt trước còn chạy, PID $CHU)"; exit 0
fi
echo $$ > "$KHOA"
NAP=$(cat "$LOGS/apify-daily.state.lock/pid" 2>/dev/null)
if [ -n "$NAP" ] && kill -0 "$NAP" 2>/dev/null; then
  case "$(ps -o command= -p "$NAP")" in
    *--luot-nhanh*) ;;
    *zalo-import-daily*) echo "⏭ bỏ lượt (lượt 00:00 đang nạp, PID $NAP, tự làm ba bước này)"; exit 0 ;;
  esac
fi

TRAN_BUOC="${S03_NHIP_15_TRAN_BUOC:-600}"
export PGOPTIONS="${PGOPTIONS:+$PGOPTIONS }-c lock_timeout=45s"
BO_LUOT=0
buoc() {
  local nhan="$1" ra rc t0; shift
  ra=$(mktemp); t0=$(date +%s)
  perl -e 'alarm shift; exec @ARGV or exit 127' "$TRAN_BUOC" "$@" 2>&1 | tee "$ra"; rc=${PIPESTATUS[0]}
  job_step_ghi s03-nhip-15 "$nhan" "$rc" $(( $(date +%s) - t0 ))
  if [ "$rc" -ne 0 ] && grep -qE 'lock timeout|55P03|40P01|deadlock detected' "$ra"; then
    echo "BỎ LƯỢT [s03-nhip-15] bước $nhan: đụng khoá — lượt sau làm" >&2; BO_LUOT=1
  elif [ "$rc" -ne 0 ]; then
    echo "JOB FAIL [s03-nhip-15] bước $nhan mã $rc" >&2; [ "$JOB_RC" -eq 0 ] && JOB_RC=$rc
  fi
  rm -f "$ra"
}
buoc transform-media node "$ROOT/pipeline/transform-media.mjs" S03 S05
buoc refresh-bait-gap node "$ROOT/pipeline/refresh-bait-gap.mjs"
buoc xep-hang-gia node "$ROOT/pipeline/xep-hang-gia.mjs"

SO_BO="$LOGS/s03-nhip-15-bo-luot.state"; n=0
if [ "$BO_LUOT" = 1 ]; then n=$(cat "$SO_BO" 2>/dev/null); [[ "$n" =~ ^[0-9]+$ ]] || n=0; n=$((n + 1)); fi
echo "$n" > "$SO_BO"
if [ "$n" -ge 4 ] && [ "$JOB_RC" -eq 0 ]; then echo "JOB FAIL [s03-nhip-15] đụng khoá $n lượt liền" >&2; exit 75; fi
exit "$JOB_RC"
