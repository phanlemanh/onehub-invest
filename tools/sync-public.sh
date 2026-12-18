#!/bin/bash
# sync-public.sh — đẩy 2 mảnh public từ monorepo private (ADR monorepo 22/10):
#   1. data-api: một commit ảnh chụp cây data-api/ đặt lên đầu main của phanlemanh/vnre-data-api (PB36, Hỏi-3) —
#      kho công khai không mang lịch sử monorepo; lời commit chỉ có tên sản phẩm, phiên bản, ngày
#   2. app: app/ + overlay stubs (tools/public-overlay/) → đẩy
#      phanlemanh/onehub-invest-app — KHÔNG đẩy thô (app private chứa
#      zalo-admin, queries thật; overlay thay bằng stub như sanitise 065ee2f)
# Nguồn (PB39): MỌI thứ — cây data-api, API_VERSION, app, overlay — đọc từ main vừa fetch từ origin, không từ HEAD hay
#   cây làm việc. Đứng nhánh nào cũng chỉ đẩy main; HEAD khác main thì in cảnh báo kèm sha main. Fetch lỗi thì dừng.
# Chạy tay sau milestone: bash tools/sync-public.sh
#   --chay-kho  fetch origin main rồi chỉ dựng commit ảnh chụp của data-api lên ref cục bộ (mặc định
#               refs/sync-public/chay-kho; đổi bằng SYNC_PUBLIC_REF); không fetch kho công khai, không đẩy, không đụng
#               phần app; in sha rồi thoát
#   --lan-dau   commit mồ côi (không cha). Đẩy thật thì là đẩy ép, ghi đè lịch sử cũ của kho công khai — chỉ chạy sau khi
#               đã sao lưu kho cũ và có lời riêng của Mạnh cho lượt ấy; đòi thêm DONG_Y_DAY_EP=1
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

CHAY_KHO=0
LAN_DAU=0
for a in "$@"; do
  case "$a" in
    --chay-kho) CHAY_KHO=1 ;;
    --lan-dau) LAN_DAU=1 ;;
    *) echo "sync-public: đối số lạ: $a" >&2; exit 2 ;;
  esac
done

DATA_API_PUB="${SYNC_PUBLIC_DATA_API_URL:-https://github.com/phanlemanh/vnre-data-api.git}"
DATA_API_REF="${SYNC_PUBLIC_REF:-refs/sync-public/chay-kho}"
git fetch --quiet origin main || { echo "sync-public: không fetch được origin main — dừng, không dựng, không đẩy gì" >&2; exit 1; }
MAIN="$(git rev-parse 'FETCH_HEAD^{commit}')"
echo "nguồn: origin/main @ $MAIN"
if [ "$(git rev-parse HEAD)" != "$MAIN" ]; then
  NHANH="$(git symbolic-ref -q --short HEAD || echo "HEAD tách")"
  echo "cảnh báo: đang đứng $NHANH @ $(git rev-parse HEAD) — khác origin/main; vẫn đẩy cây của origin/main @ $MAIN"
fi
CAY="$(git rev-parse "$MAIN:data-api")"
PHIEN_BAN="$(git show "$MAIN:data-api/src/contract/openapi.ts" | sed -n 's/^export const API_VERSION = "\(.*\)";$/\1/p')"
[ -n "$PHIEN_BAN" ] || { echo "sync-public: không đọc được API_VERSION ở $MAIN:data-api/src/contract/openapi.ts" >&2; exit 2; }
LOI_COMMIT="VNRE Data API ${PHIEN_BAN} — $(date -u +%Y-%m-%d)"

echo "── 1. data-api → vnre-data-api (commit ảnh chụp)…"
CHA=""
if [ "$LAN_DAU" = 0 ]; then
  if [ "$CHAY_KHO" = 1 ]; then
    CHA="$(git rev-parse -q --verify "$DATA_API_REF" || true)"
  else
    git fetch --quiet "$DATA_API_PUB" main
    CHA="$(git rev-parse FETCH_HEAD)"
  fi
fi
ANH="$(git commit-tree "$CAY" ${CHA:+-p "$CHA"} -m "$LOI_COMMIT")"

if [ "$CHAY_KHO" = 1 ]; then
  git update-ref "$DATA_API_REF" "$ANH"
  echo "chạy khô: $DATA_API_REF = $ANH (cha: ${CHA:-không có})"
  exit 0
fi
if [ "$LAN_DAU" = 1 ]; then
  [ "${DONG_Y_DAY_EP:-}" = 1 ] || { echo "sync-public: --lan-dau đẩy ép kho công khai — cần DONG_Y_DAY_EP=1 (lời riêng của Mạnh)" >&2; exit 2; }
  git push --force "$DATA_API_PUB" "$ANH:refs/heads/main"
else
  git push "$DATA_API_PUB" "$ANH:refs/heads/main"
fi

echo "── 2. app → onehub-invest-app (overlay sanitise)…"
TMP=$(mktemp -d)
OVL=$(mktemp -d)
git archive "$MAIN" app | tar -x -C "$TMP"
if git cat-file -e "$MAIN:tools/public-overlay/app" 2>/dev/null; then
  git archive "$MAIN" tools/public-overlay/app | tar -x -C "$OVL"
  rsync -a "$OVL/tools/public-overlay/app/" "$TMP/app/"
fi
find "$TMP/app" -name '*.env*' -delete
cd "$TMP/app"
[ -d .git ] || git clone https://github.com/phanlemanh/onehub-invest-app.git .gittmp \
  && mv .gittmp/.git . && rm -rf .gittmp
git add -A
git commit -m "sync từ monorepo onehub-invest @ ${MAIN:0:9}" \
  --allow-empty
git push origin main
echo "✓ xong — public repos cập nhật"
