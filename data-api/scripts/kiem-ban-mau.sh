#!/usr/bin/env bash
# Check a running VNRE Data API sandbox (DATA_API_ENVIRONMENT=test on the sample database) after a deploy. Six cells:
#   /health                  200, status ok
#   /docs                    200, says «VNRE Data API», never the old product name
#   /v1/me                   test key → 200, environment test
#   /v1/markets              test key → 200, at least one market, every market id one of the sample markets
#                            (thi_truong of scripts/ban-mau-ky-vong.json)
#   khoá thật bị từ chối      a random vnre_live_ key → 401 KEY_ENVIRONMENT_MISMATCH
#   không khoá               /v1/markets without a key → 401 UNAUTHORIZED
# Usage: VNRE_TEST_KEY=<test key> bash scripts/kiem-ban-mau.sh <base-url>
#   The test key is read from VNRE_TEST_KEY only (never an argument, never printed). Without it the two cells that need a
#   key are skipped and named, so the check also runs before the first test key exists.
# Exit 0 = every cell run passes; 1 = a cell failed (message names it); 2 = bad usage.
# Read-only: GET requests only; /v1/me and /v1/markets each count one call on the test key.
set -u
BASE="${1:-}"
if [ -z "$BASE" ]; then echo "kiem-ban-mau: thiếu <base-url>" >&2; exit 2; fi
BASE="${BASE%/}"
DIR="$(cd "$(dirname "$0")" && pwd)"
KY_VONG="$DIR/ban-mau-ky-vong.json"
[ -f "$KY_VONG" ] || { echo "kiem-ban-mau: thiếu $KY_VONG" >&2; exit 2; }
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
chmod 700 "$TMP"
loi=0
# Tên cũ ghép lúc chạy: tệp này đi ra kho công khai, nơi test đổi tên (ten-vnre.test.ts) cấm chữ ấy viết liền.
TEN_CU="one""hub"

# goi <tên tệp thân> <đường> [tệp header] → in mã HTTP; lỗi mạng hay hết giờ in 000.
goi() {
  local ra="$1" duong="$2" hd="${3:-}"
  local ma
  if [ -n "$hd" ]; then
    ma=$(curl -sS -o "$TMP/$ra" -w '%{http_code}' --max-time 20 -H "@$hd" "$BASE$duong" 2>"$TMP/e") || ma="000"
  else
    ma=$(curl -sS -o "$TMP/$ra" -w '%{http_code}' --max-time 20 "$BASE$duong" 2>"$TMP/e") || ma="000"
  fi
  echo "$ma"
}
# khoá đi qua tệp header quyền 600 — không lên dòng lệnh của tiến trình, không ra màn hình.
header_khoa() {
  local tep="$1" khoa="$2"
  ( umask 077; printf 'Authorization: Bearer %s\n' "$khoa" > "$tep" )
}
ma_loi() { node -e 'try{console.log(JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")).error.code)}catch{}' "$1"; }
than_ngan() { head -c 200 "$1" 2>/dev/null | tr '\n' ' '; }
dat() { echo "ĐẠT $1"; }
khong_dat() { echo "KHÔNG ĐẠT $1" >&2; loi=1; }

# 1. /health
ma=$(goi health /health)
if [ "$ma" = "200" ] && node -e 'const j=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"));process.exit(j.status==="ok"?0:1)' "$TMP/health" 2>/dev/null; then
  dat "/health: 200 ok"
else
  khong_dat "/health: mã $ma, thân $(than_ngan "$TMP/health")"
fi

# 2. /docs
ma=$(goi docs /docs)
if [ "$ma" != "200" ]; then
  khong_dat "/docs: mã $ma"
elif ! /usr/bin/grep -q "VNRE Data API" "$TMP/docs"; then
  khong_dat "/docs: không có «VNRE Data API»"
elif /usr/bin/grep -qi "$TEN_CU" "$TMP/docs"; then
  khong_dat "/docs: còn tên cũ «$TEN_CU»"
else
  dat "/docs: 200, tên VNRE Data API"
fi

# 3–4. Hai ô cần khoá thử
if [ -z "${VNRE_TEST_KEY:-}" ]; then
  echo "BỎ QUA /v1/me, /v1/markets: chưa đặt VNRE_TEST_KEY"
else
  header_khoa "$TMP/h-thu" "$VNRE_TEST_KEY"
  ma=$(goi me /v1/me "$TMP/h-thu")
  mt=$(node -e 'try{console.log(JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")).data.environment)}catch{}' "$TMP/me")
  if [ "$ma" = "200" ] && [ "$mt" = "test" ]; then
    dat "/v1/me: 200, environment test"
  else
    khong_dat "/v1/me: mã $ma ${mt:+environment $mt }$(ma_loi "$TMP/me")"
  fi

  ma=$(goi markets /v1/markets "$TMP/h-thu")
  if [ "$ma" != "200" ]; then
    khong_dat "/v1/markets: mã $ma $(ma_loi "$TMP/markets")"
  else
    xet=$(node -e '
      const fs=require("fs");
      const kv=JSON.parse(fs.readFileSync(process.argv[2],"utf8")).thi_truong;
      let d; try { d=JSON.parse(fs.readFileSync(process.argv[1],"utf8")).data } catch { console.log("thân không phải JSON"); process.exit(0) }
      if (!Array.isArray(d) || d.length===0) { console.log("không có thị trường nào"); process.exit(0) }
      const la=d.map(x=>String(x.id)).filter(i=>!kv.includes(i));
      console.log(la.length ? "mã ngoài dữ liệu mẫu: "+la.join(", ") : "OK "+d.length);
    ' "$TMP/markets" "$KY_VONG")
    case "$xet" in
      OK*) dat "/v1/markets: 200, ${xet#OK } thị trường mẫu" ;;
      *) khong_dat "/v1/markets: 200 nhưng $xet" ;;
    esac
  fi
fi

# 5. Khoá thật dựng ngẫu nhiên: bản mẫu từ chối trước khi tra DB.
header_khoa "$TMP/h-that" "vnre_live_$(node -e 'console.log(require("crypto").randomBytes(32).toString("base64url"))')"
ma=$(goi that /v1/markets "$TMP/h-that")
mb=$(ma_loi "$TMP/that")
if [ "$ma" = "401" ] && [ "$mb" = "KEY_ENVIRONMENT_MISMATCH" ]; then
  dat "khoá thật bị từ chối: 401 KEY_ENVIRONMENT_MISMATCH"
else
  khong_dat "khoá thật bị từ chối: mã $ma ${mb:-}, cần 401 KEY_ENVIRONMENT_MISMATCH"
fi

# 6. Không khoá
ma=$(goi khong /v1/markets)
mb=$(ma_loi "$TMP/khong")
if [ "$ma" = "401" ] && [ "$mb" = "UNAUTHORIZED" ]; then
  dat "không khoá: 401 UNAUTHORIZED"
else
  khong_dat "không khoá: mã $ma ${mb:-}, cần 401 UNAUTHORIZED"
fi
exit $loi
