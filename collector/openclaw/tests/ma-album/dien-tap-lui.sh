#!/bin/bash
# E9/AC-9 (ma-album-s03) — DIỄN TẬP LÙI ở CHỖ CÀI THỬ TÁCH BIỆT, KHÔNG BẬT GATEWAY nào (Mạnh «GT0 theo khuyên» 03/12):
# HOME riêng (env -i), không credentials kênh S03 → không phiên/khoá phiên; log ra đường riêng. Cài bản mới (dist extension build +
# handler + openclaw.plugin.json) → validate cấu hình thử đạt → monitor mới import động được → KHÔI PHỤC sao lưu → diff -r rỗng.
# PID gateway THẬT và log gateway THẬT không đổi; log chung của runtime không có dòng nào của lượt thử.
# Hai lời gọi mã OpenClaw (validate, import) chạy trong rào macOS: không mạng, không ghi ~/.openclaw thật, không đọc khoá phiên thật.
# KHÔNG chứng: gateway qua hết startup phases (Known limits). Thời gian lùi ghi vào .acceptance-runs.
set -uo pipefail
HERE="$(cd "$(dirname "$0")/../.." && pwd)"     # collector/openclaw
SRC="${OPENCLAW_SRC:-$HOME/dev/openclaw}"
RUNTIME="$HOME/.openclaw/runtime/current"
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
# Log của openclaw mặc định ra /tmp/openclaw, KHÔNG theo HOME (B v4 đỏ 03/12 20:25Z). Lượt thử đặt khoá cấu hình logging.file vào thư mục
# tạm. Gateway thật ghi log chung bất cứ lúc nào nên không đếm dòng log chung nữa, chỉ hỏi: dòng mới có phải của lượt thử không.
dem_rt() { local f; for f in "${1:-$RT_LOG_DIR}"/*; do [ -f "$f" ] && echo "$(basename "$f") $(wc -l < "$f" | tr -d ' ')"; done; return 0; }
# dau_la <thư mục log chung> <mốc trước: dòng «tệp số_dòng»> <log riêng> <nhãn> → in «<số dòng của lượt thử> <số dòng mới> <số tệp>».
# Dòng mới là của lượt thử khi: chứa nhãn (đường thư mục tạm), hoặc có cùng câu báo (message) với một dòng trong log riêng. Dòng log của
# openclaw không mang HOME hay pid nên riêng nhãn là chưa đủ. Chỉ đếm, không in nội dung log chung.
dau_la() {
  node -e '
const fs = require("fs"), path = require("path");
const [dir, moc, rieng, nhan] = process.argv.slice(1);
const dong = (f) => fs.readFileSync(f, "utf8").split("\n").filter((d) => d !== "");
const cau = (d) => { try { const m = JSON.parse(d).message; return typeof m === "string" && m ? m : d; } catch { return d; } };
const truoc = new Map(moc.split("\n").filter(Boolean).map((d) => { const i = d.lastIndexOf(" "); return [d.slice(0, i), Number(d.slice(i + 1))]; }));
const cuaThu = new Set(dong(rieng).map(cau));
let hit = 0, moi = 0, tep = 0;
for (const f of fs.readdirSync(dir)) {
  const p = path.join(dir, f);
  if (!fs.statSync(p).isFile()) continue;
  tep++;
  const ds = dong(p), n0 = truoc.get(f) ?? 0;
  for (const d of ds.slice(ds.length < n0 ? 0 : n0)) { moi++; if (d.includes(nhan) || cuaThu.has(cau(d))) hit++; }
}
console.log(hit, moi, tep);' "$1" "$2" "$3" "$4"
}
# đối chứng của phép dò, chạy ở mọi lượt trên thư mục thử: dòng mang câu báo của lượt thử → thấy; dòng mang nhãn → thấy; nhịp của gateway
# thật → không thấy; dòng của lượt thử nằm TRƯỚC mốc → không tính; thư mục rỗng → 0 tệp
DC="$T/dc"; mkdir -p "$DC/chung" "$DC/rong"
echo '{"message":"cau cua luot thu"}' > "$DC/rieng.log"
echo '{"message":"cau cua luot thu"}' > "$DC/chung/a.log"; DC_MOC=$(dem_rt "$DC/chung")
dc() { [ "$(dau_la "$DC/$1" "$DC_MOC" "$DC/rieng.log" "$T")" = "$2" ] || fail "phép đo mù: đối chứng «$3» ra sai"; }
dc chung "0 0 1" "không có dòng mới"
echo '{"message":"nhip cua gateway that"}' >> "$DC/chung/a.log"; dc chung "0 1 1" "nhịp của gateway thật"
echo '{"time":"khac gio","message":"cau cua luot thu"}' >> "$DC/chung/a.log"; dc chung "1 2 1" "câu báo của lượt thử trong log chung"
echo "{\"message\":\"mo $T/home\"}" > "$DC/chung/moi.log"; dc chung "2 3 2" "nhãn thư mục thử trong tệp log mới"
dc rong "0 0 0" "thư mục log rỗng"
echo "ok   E9 đối chứng: phép dò thấy dòng của lượt thử trong log chung, không nhầm nhịp của gateway thật"

# — RÀO của macOS cho hai lời gọi mã OpenClaw; tiến trình con cũng bị chặn. CAM = thư mục thật không được ghi —
RAO='(version 1)(allow default)(deny network*)(deny file-write* (subpath (param "CAM")))(deny file-read* (subpath (string-append (param "CAM") "/credentials")))'
CAM_THAT="$(cd "$HOME/.openclaw" 2>/dev/null && pwd -P)" || fail "không thấy thư mục cần cấm ghi"
trong_rao() { local cam="$1"; shift; /usr/bin/sandbox-exec -D CAM="$cam" -p "$RAO" "$@"; }
# đối chứng ở mọi lượt, chỉ dùng 127.0.0.1 và thư mục thử: ngoài rào làm được cả ba việc, trong rào bị chặn cả ba
mkdir -p "$DC/cam/credentials"; echo x > "$DC/cam/credentials/k"
DC_CAM="$(cd "$DC/cam" && pwd -P)"   # rào so theo đường thật
cat > "$DC/thu-rao.mjs" <<'EOF'
import { readFileSync, writeFileSync } from "node:fs"; import { connect } from "node:net";
const [cam, cong] = process.argv.slice(2); const kq = [];
try { writeFileSync(`${cam}/w`, "1"); kq.push("ghi"); } catch { /* bị chặn */ }
try { readFileSync(`${cam}/credentials/k`); kq.push("doc"); } catch { /* bị chặn */ }
const c = connect(Number(cong), "127.0.0.1"); const ra = (x) => { if (x) kq.push(x); console.log(kq.join(",") || "chan-het"); process.exit(0); };
c.on("connect", () => ra("mang")); c.on("error", () => ra(""));
EOF
cat > "$DC/nghe.mjs" <<'EOF'
import { createServer } from "node:net"; import { spawn } from "node:child_process";
const lenh = process.argv.slice(2);
const s = createServer((c) => c.end()).listen(0, "127.0.0.1", () => spawn(lenh[0], [...lenh.slice(1), String(s.address().port)], { stdio: "inherit" }).on("close", () => process.exit(0)));
EOF
NODE="$(command -v node)"
RAO_NGOAI="$("$NODE" "$DC/nghe.mjs" "$NODE" "$DC/thu-rao.mjs" "$DC_CAM")"
RAO_TRONG="$("$NODE" "$DC/nghe.mjs" /usr/bin/sandbox-exec -D CAM="$DC_CAM" -p "$RAO" "$NODE" "$DC/thu-rao.mjs" "$DC_CAM")"
[ "$RAO_NGOAI" = "ghi,doc,mang" ] && [ "$RAO_TRONG" = "chan-het" ] || fail "rào không chứng được (ngoài rào: $RAO_NGOAI; trong rào: $RAO_TRONG)"
echo "ok   E9 đối chứng: rào chặn mạng, ghi và đọc khoá phiên; ngoài rào cả ba đều được"

# — bản mới dựng từ TỆP .patch của kho, không từ checkout ~/dev/openclaw —
dung_tu_patch "$T/repo" || fail "không dựng được từ .patch"
build_tu_patch "$T/repo" || fail "build từ .patch"
MOI="$T/repo/extensions/zalouser"

# — chụp log runtime thật ngay trước khi gọi mã OpenClaw (sau bước dựng, để cửa sổ đo ngắn) —
RT_TRUOC=$(dem_rt)

# — dựng HOME thử: cấu hình tối giản (không kênh S03 → không nối), không khoá phiên —
mkdir -p "$T/home/.openclaw" "$T/home/Library/Logs/openclaw" "$T/home/log-rieng"
LOG_RIENG="$T/home/log-rieng/openclaw.log"
cat > "$T/home/.openclaw/openclaw.json" <<EOF
{ "bindings": [], "channels": {}, "logging": { "file": "$LOG_RIENG" } }
EOF
# mỗi lần gọi openclaw phải để thêm dòng ở log riêng; không thêm = log đã đi nơi khác, lượt này không chứng được gì về log chung
SO_RIENG=0
log_rieng_tang() { # $1 = bước
  local n=0
  [ -f "$LOG_RIENG" ] && n=$(wc -l < "$LOG_RIENG" | tr -d ' ')
  [ "$n" -gt "$SO_RIENG" ] || fail "log riêng của lượt không có dòng mới sau $1 ($SO_RIENG → $n dòng) — openclaw không ghi vào đường riêng"
  SO_RIENG=$n
}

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

# validate trên cấu hình THỬ
# env sạch: HOME, state và tệp cấu hình đều trỏ thư mục thử (GS 03/12 — bản trước chạy với HOME thật)
trong_rao "$CAM_THAT" /usr/bin/env -i PATH=/usr/bin:/bin:/usr/sbin:/sbin HOME="$T/home" OPENCLAW_STATE_DIR="$T/home/.openclaw" \
  OPENCLAW_CONFIG_PATH="$T/home/.openclaw/openclaw.json" "$HOME/.openclaw/bin/openclaw" config validate >/dev/null 2>&1 || fail "validate trên cấu hình thử đỏ"
log_rieng_tang "validate"
echo "ok   E9 validate đạt (env sạch, HOME thử, cấu hình thử)"

# monitor mới import động được từ chỗ cài thử — đúng tệp có albumMeta
MON=$(ls "$CHO/dist/.setup/" | grep '^monitor-.*\.mjs$' | head -1)
grep -q albumMeta "$CHO/dist/.setup/$MON" || fail "monitor ở chỗ thử không phải bản mới (thiếu albumMeta)"
trong_rao "$CAM_THAT" /usr/bin/env -i PATH=/usr/bin:/bin:/usr/sbin:/sbin HOME="$T/home" OPENCLAW_STATE_DIR="$T/home/.openclaw" \
  "$NODE" -e "import('file://$CHO/dist/.setup/$MON').then(()=>console.log('import ok $MON')).catch(e=>{console.error('LOI',e.message);process.exit(1)})" \
  || fail "monitor mới không import động được"
echo "ok   E9 monitor mới import động"
BAT_LUI=$(date +%s)

# — KHÔI PHỤC: đặt lại bản sao lưu (dist, plugin.json, handler) —
rm -rf "$CHO/dist"
cp -R "$SL/dist" "$CHO/dist"
cp "$SL/openclaw.plugin.json" "$CHO/openclaw.plugin.json"
cp "$SL/handler.js" "$HOOK/handler.js"
diff -r "$CHO/dist" "$SL/dist" >/dev/null || fail "diff -r dist sau khôi phục không rỗng"
diff "$HOOK/handler.js" "$SL/handler.js" >/dev/null || fail "diff handler sau khôi phục không rỗng"
diff "$CHO/openclaw.plugin.json" "$SL/openclaw.plugin.json" >/dev/null || fail "diff openclaw.plugin.json sau khôi phục không rỗng"
grep -q "ban-cu" "$CHO/dist/.ban-cu" 2>/dev/null || fail "sau khôi phục không về bản cũ"
LUI=$(( $(date +%s) - BAT_LUI ))   # thời gian lùi = từ lúc bắt đầu khôi phục tới khi đối chiếu xong; KHÔNG gồm khởi động gateway
echo "ok   E9 diff -r rỗng sau khôi phục (dist, handler, openclaw.plugin.json) — đã về bản cũ"

# — máy THẬT không đổi —
PID_SAU=$(launchctl list 2>/dev/null | awk '/ai.openclaw.gateway/ {print $1}')
LEN_GW_SAU=$( [ -f "$GW_LOG_THAT" ] && wc -l < "$GW_LOG_THAT" || echo 0)
[ "$PID_TRUOC" = "$PID_SAU" ] || fail "PID gateway thật đổi ($PID_TRUOC → $PID_SAU)"
tail -n +"$((LEN_GW_TRUOC + 1))" "$GW_LOG_THAT" 2>/dev/null | grep -q "listener" && fail "log gateway thật có dòng listener mới"
KQ=$(dau_la "$RT_LOG_DIR" "$RT_TRUOC" "$LOG_RIENG" "$T") || fail "không dò được log runtime thật"
read -r RT_LA RT_MOI RT_TEP <<< "$KQ"
[ "${RT_TEP:-0}" -gt 0 ] && [ -n "$RT_TRUOC" ] || fail "không thấy tệp log runtime thật nào — phép dò không có gì để soi"
[ "$RT_LA" = 0 ] || fail "log runtime thật có dòng của lượt thử ($RT_LA dòng)"
echo "ok   E9 máy thật không đổi (PID $PID_SAU · log gateway +$((LEN_GW_SAU - LEN_GW_TRUOC)) dòng thường lệ · log runtime: 0 dòng của lượt thử trong $RT_MOI dòng mới, $RT_TEP tệp · log riêng $SO_RIENG dòng)"

# — thư mục thử KHÔNG có khoá phiên —
find "$T/home" -iname "*credential*" -o -iname "*.key" 2>/dev/null | grep -q . && fail "thư mục thử có khoá phiên"
echo "ok   E9 thư mục thử không có khoá phiên"

echo "{\"thoi_gian_lui_giay\": $LUI, \"khi\": \"$(date -Iseconds)\"}" > "$TRANG_THAI/dien-tap-lui.json"
echo "gioi han: khong bat gateway thu nao; chua chung gateway thu qua het startup phases"
echo "E9 PASS — thời gian lùi ${LUI}s ghi $TRANG_THAI/dien-tap-lui.json"
