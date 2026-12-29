#!/usr/bin/env bash
# s06-thu-duoi-lich-va-chon-snapshot E9 (AC-9) + vế __ROOT__ của AC-8.
# 1) Bước cài thử và test cách ly của phép này không chạm lịch thật com.oneinvest.thu-duoi-s06: trạng thái nạp và băm plist trước, sau
#    phải bằng nhau. Không đọc được danh sách lịch là đỏ. (HT99, d-20261228T121914Z-10: trước đây đòi máy CHƯA cài lịch; lịch đã cài
#    ngày 29/11 theo lời Mạnh ở Cổng Phạm vi của chính hồ sơ này.)
# 2) Phạm vi lúc hàng này gộp (khoảng cố định c644f2a50, không so nhánh đang đứng với main): ngoài vật hồ sơ chỉ có sáu tệp của ZC18 (+ ba tệp ZC17 khi ZC17 chưa vào main). Tự kiểm bằng danh sách giả.
# 3) Cài thử trong HOME giả (launchctl giả): plist ghi ra không còn chữ __ROOT__, trỏ đúng gốc kho.
# 4) Hai tệp test chạy với HOME tạm rỗng, không DATABASE_URL, fetch và socket bị chặn và đếm; tự kiểm bộ đếm bắt 1 lời.
set -u
cd "$(dirname "$0")/../../.." || exit 2
ROOT="$PWD"; n=0
NHAN=com.oneinvest.thu-duoi-s06

# 1) lịch: chụp trước bước 3 và 4, so lại ở cuối
chup_lich() { local ds t p
  ds="$(launchctl list 2>/dev/null)" && [ -n "$ds" ] || { echo "KHONG DOC DUOC LICH"; return 1; }
  if printf '%s\n' "$ds" | grep -q "$NHAN"; then t="dang nap"; else t="khong nap"; fi
  p="$HOME/Library/LaunchAgents/$NHAN.plist"
  if [ -e "$p" ]; then echo "$t · plist $(shasum -a 256 "$p" | cut -c1-16)"; else echo "$t · khong co plist"; fi; }
if LICH_TRUOC="$(chup_lich)"; then echo "lich truoc: $LICH_TRUOC"; else echo "$LICH_TRUOC: launchctl list lỗi hay rỗng"; n=$((n+1)); fi

# 2) phạm vi
CHO_PHEP='^(scripts/thu-duoi-s06\.sh|scripts/thu-duoi-s06\.test\.mjs|scripts/install-cron\.sh|scripts/install-cron-chi\.test\.mjs|pipeline/lib/thu-duoi-moc\.mjs|pipeline/scripts/thu-duoi-chon-nap-e2e\.test\.mjs|pipeline/scripts/thu-duoi-moc-symlink\.test\.mjs|pipeline/cron/com\.oneinvest\.thu-duoi-s06\.plist|pipeline/collect-s06-duoi\.mjs|pipeline/scripts/collect-s06-duoi\.test\.mjs|pipeline/test-nua\.json|_acceptance/.*|docs/.*|PRODUCT-MAP\.md|LO-TRINH\.html)$'
xet() { local k=0; while IFS= read -r f; do [ -z "$f" ] && continue
  if [[ "$f" =~ $CHO_PHEP ]]; then echo "ok $f"; else echo "NGOAI PHAM VI $f"; k=$((k+1)); fi; done; return $k; }
if printf 'scripts/thu-duoi-s06.sh\napp/src/app/page.tsx\n' | xet | grep -q '^NGOAI PHAM VI app/src/app/page.tsx$'; then
  echo "tự kiểm: app/src/app/page.tsx → NGOAI PHAM VI"; else echo "TU KIEM HONG"; exit 1; fi
KHOANG="${PHAM_VI_KHOANG:-c644f2a50^1..c644f2a50}"   # biến chỉ dành cho ca gài lỗi của HT99
BASE=$(git rev-parse --verify --quiet "${KHOANG%%..*}^{commit}") || { echo "KHONG CO COMMIT «${KHOANG%%..*}» — bản chép kho thiếu lịch sử?"; exit 2; }
DAU=$(git rev-parse --verify --quiet "${KHOANG##*..}^{commit}") || { echo "KHONG CO COMMIT «${KHOANG##*..}» — bản chép kho thiếu lịch sử?"; exit 2; }
SO=$(git diff --name-only "$BASE" "$DAU" | grep -c .)
echo "đã soát $SO tệp trong khoảng ${BASE:0:9}..${DAU:0:9}"
[ "$SO" -gt 0 ] || { echo "KHOANG RONG: không có tệp nào để soát"; n=$((n+1)); }
git diff --name-only "$BASE" "$DAU" | xet || n=$((n+1))

# 3) cài thử trong HOME giả
H="$(mktemp -d)"; mkdir -p "$H/bin"
printf '#!/bin/bash\necho "$@" >> "%s/launchctl.log"\nexit 0\n' "$H" > "$H/bin/launchctl"; chmod +x "$H/bin/launchctl"
if HOME="$H" PATH="$H/bin:$PATH" bash scripts/install-cron.sh --chi thu-duoi-s06 >/dev/null 2>&1; then
  P="$H/Library/LaunchAgents/$NHAN.plist"
  if grep -q '__ROOT__' "$P"; then echo "PLIST CON __ROOT__"; n=$((n+1))
  elif grep -q "$ROOT/scripts/thu-duoi-s06.sh" "$P"; then echo "plist cai thu: __ROOT__ da thay bang goc kho"
  else echo "PLIST SAI GOC"; n=$((n+1)); fi
else echo "CAI THU LOI"; n=$((n+1)); fi
rm -rf "$H"

# 4) test cách ly
node --input-type=module - "$ROOT" <<'JS' || n=$((n+1))
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
const ROOT = process.argv[2];
const CHAN = join(ROOT, "_acceptance/s06-thu-duoi-do/probes/chan-mang.mjs");
function chay(...tep) {
  const home = mkdtempSync(join(tmpdir(), "zc18-home-"));
  const ghi = join(mkdtempSync(join(tmpdir(), "zc18-mang-")), "dem.txt");
  const env = { ...process.env, HOME: home, CHAN_MANG_GHI: ghi }; delete env.DATABASE_URL;
  const r = spawnSync(process.execPath, ["--import", CHAN, "--test", ...tep], { cwd: ROOT, env, encoding: "utf8", timeout: 300_000 });
  const mang = existsSync(ghi) ? readFileSync(ghi, "utf8").split("\n").filter(Boolean) : [];
  const homeCon = readdirSync(home); rmSync(home, { recursive: true, force: true }); rmSync(dirname(ghi), { recursive: true, force: true });
  return { exit: r.status, mang, homeCon };
}
let loi = 0;
const a = chay("scripts/thu-duoi-s06.test.mjs", "scripts/install-cron-chi.test.mjs");
console.log(`test cach ly: exit ${a.exit} · loi goi mang that ${a.mang.length} · HOME tam ${a.homeCon.length ? "CO TEP" : "rong"}`);
if (a.exit !== 0) { loi++; console.log("TEST DO"); }
if (a.mang.length) { loi++; console.log("GOI MANG THAT"); }
if (a.homeCon.length) { loi++; console.log("GHI VAO HOME"); }
const tam = mkdtempSync(join(tmpdir(), "zc18-tu-kiem-"));
const t = join(tam, "goi-that.test.mjs");
writeFileSync(t, `import test from "node:test";\ntest("gọi thật", async () => { try { await fetch("https://example.com/"); } catch {} });\n`);
const b = chay(t); rmSync(tam, { recursive: true, force: true });
console.log(`tu kiem mang: bộ đếm bắt ${b.mang.length} lời ${b.mang.length === 1 ? "(TRUNG)" : "(HONG)"}`);
if (b.mang.length !== 1) { loi++; console.log("TU KIEM HONG"); }
process.exit(loi ? 1 : 0);
JS
# 5) lịch thật sau bước 3 và 4
LICH_SAU="$(chup_lich)" || { echo "$LICH_SAU: launchctl list lỗi hay rỗng"; n=$((n+1)); }
if [ "$LICH_SAU" = "$LICH_TRUOC" ]; then echo "lich that khong doi sau buoc cai thu va test cach ly"
else echo "LICH DOI: truoc «$LICH_TRUOC» · sau «$LICH_SAU»"; n=$((n+1)); fi
[ "$n" -eq 0 ] && echo "PHAM-VI OK" || { echo "PHAM-VI DO ($n)"; exit 1; }
