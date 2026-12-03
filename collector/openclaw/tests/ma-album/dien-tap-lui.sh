#!/bin/bash
# E9/AC-9 (ma-album-s03) — DIỄN TẬP LÙI trên GATEWAY THỬ TÁCH BIỆT:
# HOME riêng (env -i), không credentials kênh S03 → không phiên/khoá phiên,
# không nối kênh; log ra đường riêng. Cài bản mới (dist extension build +
# handler + openclaw.plugin.json) → khởi động qua startup phases → validate
# đạt → monitor mới import động được → KHÔI PHỤC sao lưu → khởi động lại →
# diff -r rỗng. PID gateway THẬT, log gateway THẬT, độ dài log runtime THẬT
# không đổi. Thời gian lùi ghi vào .acceptance-runs (executor yêu cầu).
set -uo pipefail
HERE="$(cd "$(dirname "$0")/../.." && pwd)"     # collector/openclaw
SRC="${OPENCLAW_SRC:-$HOME/dev/openclaw}"
RUNTIME="$HOME/.openclaw/runtime/current"
BUN="$RUNTIME/bin/bun"
GW_LOG_THAT="$HOME/Library/Logs/openclaw/gateway.log"
RT_LOG_DIR="/tmp/openclaw"
. "$(dirname "$0")/dung-tu-patch.sh"
T="$(tam_that mas3-dien-tap)" || { echo "E9 FAIL: không tạo được thư mục tạm"; exit 1; }
TRANG_THAI="${MAS3_DIEN_TAP_DIR:-$HERE/../../.acceptance-runs/ma-album-s03-dien-tap}"
mkdir -p "$TRANG_THAI"
fail() { echo "E9 FAIL: $1"; exit 1; }
trap 'rm -rf "$T"' EXIT

# — chụp máy THẬT trước —
PID_TRUOC=$(launchctl list 2>/dev/null | awk '/ai.openclaw.gateway/ {print $1}')
LEN_GW_TRUOC=$( [ -f "$GW_LOG_THAT" ] && wc -l < "$GW_LOG_THAT" || echo 0)
# số dòng của TỪNG tệp log runtime thật (chỉ đếm, không đọc nội dung) — đếm số tệp thì không thấy dòng ghi thêm vào log trong ngày
dem_rt() { local f; for f in "${1:-$RT_LOG_DIR}"/*; do [ -f "$f" ] && echo "$(basename "$f") $(wc -l < "$f" | tr -d ' ')"; done; return 0; }

# đối chứng của chính phép đếm (trên thư mục thử): thêm một dòng vào tệp có sẵn thì phép đếm phải đổi, dù số tệp không đổi
mkdir -p "$T/dc" && echo a > "$T/dc/trong-ngay.log" && DC1=$(dem_rt "$T/dc") && echo b >> "$T/dc/trong-ngay.log" && DC2=$(dem_rt "$T/dc")
[ -n "${DC1:-}" ] && [ "$DC1" != "${DC2:-}" ] || fail "phép đo mù: thêm dòng vào log trong ngày mà phép đếm không đổi"
echo "ok   E9 đối chứng: phép đếm dòng log thấy một dòng thêm vào tệp trong ngày"

# — bản mới dựng từ TỆP .patch của kho, không từ checkout ~/dev/openclaw —
dung_tu_patch "$T/repo" || fail "không dựng được từ .patch"
build_tu_patch "$T/repo" || fail "build từ .patch"
MOI="$T/repo/extensions/zalouser"

# — chụp log runtime thật ngay trước khi gateway thử chạy (sau bước dựng, để cửa sổ đo ngắn) —
RT_TRUOC=$(dem_rt)

# — dựng HOME thử: cấu hình tối giản (không kênh S03 → không nối), không khoá phiên —
mkdir -p "$T/home/.openclaw" "$T/home/Library/Logs/openclaw"
cat > "$T/home/.openclaw/openclaw.json" <<'EOF'
{ "bindings": [], "channels": {} }
EOF

# — chỗ cài thử: node_modules dựng bằng link tuyệt đối tới runtime phát hành (openclaw) + gói nguồn; cài thật giữ node_modules
#   ngoài, chỉ thay dist (runbook) —
CHO="$T/home/.openclaw/extensions/zalouser"
HOOK="$T/home/.openclaw/hooks/oneinvest-zalo-pipe"
mkdir -p "$CHO/node_modules" "$HOOK"
ln -sfn "$RUNTIME/lib/node_modules/openclaw" "$CHO/node_modules/openclaw"
for pkg in zod typebox zca-js; do
  [ -e "$SRC/extensions/zalouser/node_modules/$pkg" ] && ln -sfn "$SRC/extensions/zalouser/node_modules/$pkg" "$CHO/node_modules/$pkg"
done

# — BẢN CŨ (đang cài trước lượt): handler trước vá thật (điểm rẽ nhánh với main) + dist, plugin.json mang dấu «bản cũ» —
#   (S4 vòng 1: sao lưu phải chụp TRƯỚC khi cài bản mới; bản trước chụp sau khi cài nên diff so bản mới với chính nó.)
#   Không đọc dist đang chạy trên máy thật: dist cũ giả lập bằng bản mới + một tệp dấu và monitor có dòng dấu.
REPO="$(cd "$HERE/../.." && pwd)"
BASE=$(git -C "$REPO" merge-base HEAD origin/main) || fail "không tìm được điểm rẽ nhánh với main"
cp -R "$MOI/dist" "$CHO/dist"
echo "ban-cu $BASE" > "$CHO/dist/.ban-cu"
for f in "$CHO"/dist/.setup/monitor-*.mjs; do echo "// ban-cu" >> "$f"; done
node -e "const f=process.argv[1];const j=JSON.parse(require('fs').readFileSync(f,'utf8'));j.banCu=true;require('fs').writeFileSync(f,JSON.stringify(j,null,2))" \
  "$(cp "$MOI/openclaw.plugin.json" "$CHO/openclaw.plugin.json" && echo "$CHO/openclaw.plugin.json")" || fail "không dựng được plugin.json bản cũ"
git -C "$REPO" show "$BASE:collector/openclaw/handler.js" > "$HOOK/handler.js" || fail "không lấy được handler trước vá"

# — SAO LƯU bản cũ TRƯỚC khi cài (đúng thứ tự runbook: sao lưu dist, openclaw.plugin.json, handler) —
SL="$T/sao-luu"
mkdir -p "$SL"
cp -R "$CHO/dist" "$SL/dist"
cp "$CHO/openclaw.plugin.json" "$SL/openclaw.plugin.json"
cp "$HOOK/handler.js" "$SL/handler.js"

# — CÀI BẢN MỚI: thay cả dist, plugin.json, handler —
rm -rf "$CHO/dist"
cp -R "$MOI/dist" "$CHO/dist"
cp "$MOI/openclaw.plugin.json" "$CHO/openclaw.plugin.json"
cp "$HERE/handler.js" "$HOOK/handler.js"
# đối chứng dương: bản mới PHẢI khác sao lưu ở cả ba phần — không thì phép diff sau khôi phục không phân biệt được gì
diff -rq "$CHO/dist" "$SL/dist" >/dev/null && fail "phép đo mù: dist mới giống hệt sao lưu"
cmp -s "$HOOK/handler.js" "$SL/handler.js" && fail "phép đo mù: handler mới giống hệt sao lưu"
cmp -s "$CHO/openclaw.plugin.json" "$SL/openclaw.plugin.json" && fail "phép đo mù: plugin.json mới giống hệt sao lưu"
echo "ok   E9 đối chứng: bản mới khác sao lưu ở dist, handler, openclaw.plugin.json"

chay() { # $1 = nhãn
  env -i PATH=/usr/bin:/bin:/usr/sbin:/sbin HOME="$T/home" OPENCLAW_STATE_DIR="$T/home/.openclaw" \
    "$BUN" "$RUNTIME/lib/node_modules/openclaw/dist/index.js" gateway --port 0 \
    > "$T/home/gateway-thu-$1.log" 2>&1 &
  local pid=$!
  local i
  for i in $(seq 1 60); do
    grep -q "ready\|listening\|started" "$T/home/gateway-thu-$1.log" 2>/dev/null && break
    sleep 1
  done
  kill "$pid" 2>/dev/null
  wait "$pid" 2>/dev/null
  grep -q "startup phase" "$T/home/gateway-thu-$1.log" || return 1
  return 0
}

BAT=$(date +%s)
chay lan-1 || fail "gateway thử lần 1 không qua startup phases"
echo "ok   E9 lần 1 (cài bản mới): qua startup phases"

# validate trên cấu hình THỬ
# env sạch: HOME, state và tệp cấu hình đều trỏ thư mục thử (GS 03/12 — bản trước chạy với HOME thật)
env -i PATH=/usr/bin:/bin:/usr/sbin:/sbin HOME="$T/home" OPENCLAW_STATE_DIR="$T/home/.openclaw" \
  OPENCLAW_CONFIG_PATH="$T/home/.openclaw/openclaw.json" "$HOME/.openclaw/bin/openclaw" config validate >/dev/null 2>&1 || fail "validate trên cấu hình thử đỏ"
echo "ok   E9 validate đạt (env sạch, HOME thử, cấu hình thử)"

# monitor mới import động được từ chỗ cài thử — đúng tệp có albumMeta
MON=$(ls "$CHO/dist/.setup/" | grep '^monitor-.*\.mjs$' | head -1)
grep -q albumMeta "$CHO/dist/.setup/$MON" || fail "monitor ở chỗ thử không phải bản mới (thiếu albumMeta)"
env -i PATH=/usr/bin:/bin:/usr/sbin:/sbin HOME="$T/home" OPENCLAW_STATE_DIR="$T/home/.openclaw" \
  "$(command -v node)" -e "import('file://$CHO/dist/.setup/$MON').then(()=>console.log('import ok $MON')).catch(e=>{console.error('LOI',e.message);process.exit(1)})" \
  || fail "monitor mới không import động được"
echo "ok   E9 monitor mới import động"
BAT_LUI=$(date +%s)

# — KHÔI PHỤC: đặt lại bản sao lưu (dist, plugin.json, handler) —
rm -rf "$CHO/dist"
cp -R "$SL/dist" "$CHO/dist"
cp "$SL/openclaw.plugin.json" "$CHO/openclaw.plugin.json"
cp "$SL/handler.js" "$HOOK/handler.js"
chay lan-2 || fail "gateway thử lần 2 (sau khôi phục) không qua startup phases"
LUI=$(( $(date +%s) - BAT_LUI ))   # thời gian lùi = từ lúc bắt đầu khôi phục tới khi gateway thử qua startup phases lần 2
echo "ok   E9 lần 2 (sau khôi phục): qua startup phases"

diff -r "$CHO/dist" "$SL/dist" >/dev/null || fail "diff -r dist sau khôi phục không rỗng"
diff "$HOOK/handler.js" "$SL/handler.js" >/dev/null || fail "diff handler sau khôi phục không rỗng"
diff "$CHO/openclaw.plugin.json" "$SL/openclaw.plugin.json" >/dev/null || fail "diff openclaw.plugin.json sau khôi phục không rỗng"
grep -q "ban-cu" "$CHO/dist/.ban-cu" 2>/dev/null || fail "sau khôi phục không về bản cũ"
echo "ok   E9 diff -r rỗng sau khôi phục (dist, handler, openclaw.plugin.json) — đã về bản cũ"

# — máy THẬT không đổi —
PID_SAU=$(launchctl list 2>/dev/null | awk '/ai.openclaw.gateway/ {print $1}')
LEN_GW_SAU=$( [ -f "$GW_LOG_THAT" ] && wc -l < "$GW_LOG_THAT" || echo 0)
[ "$PID_TRUOC" = "$PID_SAU" ] || fail "PID gateway thật đổi ($PID_TRUOC → $PID_SAU)"
tail -n +"$((LEN_GW_TRUOC + 1))" "$GW_LOG_THAT" 2>/dev/null | grep -q "listener" && fail "log gateway thật có dòng listener mới"
RT_SAU=$(dem_rt)
# chặt: mọi dòng thêm trong lúc gateway thử chạy đều đỏ — chỉ đếm nên không phân biệt được dòng của gateway thật với gateway thử
[ "$RT_TRUOC" = "$RT_SAU" ] || fail "log runtime thật có dòng mới: $(diff <(echo "$RT_TRUOC") <(echo "$RT_SAU") | grep '^[<>]' | tr '\n' ' ')"
echo "ok   E9 máy thật không đổi (PID $PID_SAU · log gateway +$((LEN_GW_SAU - LEN_GW_TRUOC)) dòng thường lệ · runtime log 0 dòng mới, $(echo "$RT_SAU" | grep -c .) tệp)"

# — thư mục thử KHÔNG có khoá phiên —
find "$T/home" -iname "*credential*" -o -iname "*.key" 2>/dev/null | grep -q . && fail "thư mục thử có khoá phiên"
echo "ok   E9 thư mục thử không có khoá phiên"

echo "{\"thoi_gian_lui_giay\": $LUI, \"khi\": \"$(date -Iseconds)\"}" > "$TRANG_THAI/dien-tap-lui.json"
echo "E9 PASS — thời gian lùi ${LUI}s ghi $TRANG_THAI/dien-tap-lui.json"
