#!/usr/bin/env bash
# E1: `next build` đạt N lần liên tiếp DƯỚI biến agent, kèm đối chứng: bản 16.4.2 dưới cùng biến phải đỏ ở lần đầu.
# Đối chứng chạy trước: mất mạng hay Next thôi kiểm cảnh báo thì đối chứng xanh và phép đo tự báo không phân biệt được.
# Dùng: bash build-lien-tiep.sh [N=10]   (BUILD_APP_DIR đổi thư mục app, mặc định app/ của kho)
set -u
N="${1:-10}"
ROOT="$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"
APP="${BUILD_APP_DIR:-$ROOT/app}"
export CLAUDECODE=1 AI_AGENT=claude-code NEXT_TELEMETRY_DISABLED=1
unset CI
MAU='SecurityFatalError|affected by a known security vulnerability'
TAM="$(mktemp -d)"; trap 'rm -rf "$TAM"' EXIT

mkdir -p "$TAM/cu/app"; cd "$TAM/cu" || exit 9
cat > package.json <<'J'
{"name":"doi-chung","private":true,"dependencies":{"next":"16.4.2","react":"19.3.0","react-dom":"19.3.0"}}
J
echo 'export default function L({children}){return <html><body>{children}</body></html>}' > app/layout.js
echo 'export default function P(){return <p>x</p>}' > app/page.js
npm install --no-audit --no-fund --silent >"$TAM/cai.log" 2>&1 || { echo "FAIL đối chứng: không cài được next@16.4.2"; tail -5 "$TAM/cai.log"; exit 2; }
npx next build >"$TAM/cu.log" 2>&1; RC=$?
if [ "$RC" -eq 0 ] || ! grep -q 'SecurityFatalError' "$TAM/cu.log"; then
  echo "FAIL đối chứng: 16.4.2 dưới biến agent phải đỏ ở lần đầu (rc=$RC) — phép đo không phân biệt được"; exit 2
fi
echo "ok   đối chứng: 16.4.2 dưới biến agent đỏ ở lần đầu (rc=$RC)"

cd "$APP" || exit 9
BAN="$(node -p "require('./node_modules/next/package.json').version")"
rm -rf .next
HONG=0
for i in $(seq 1 "$N"); do
  npx next build >"$TAM/lan-$i.log" 2>&1; RC=$?
  CB=$(grep -Ec "$MAU" "$TAM/lan-$i.log")
  echo "lan=$i ban=$BAN rc=$RC canh_bao=$CB"
  if [ "$RC" -ne 0 ] || [ "$CB" -ne 0 ]; then HONG=$((HONG+1)); tail -15 "$TAM/lan-$i.log" | cut -c1-200; fi
done
# Lượt sạch không biến agent: đường build của người và của CI phải đạt.
rm -rf .next
env -u CLAUDECODE -u AI_AGENT npx next build >"$TAM/sach.log" 2>&1; RC=$?
CB=$(grep -Ec "$MAU" "$TAM/sach.log"); echo "lan=khong-bien-agent ban=$BAN rc=$RC canh_bao=$CB"
if [ "$RC" -ne 0 ] || [ "$CB" -ne 0 ]; then HONG=$((HONG+1)); tail -15 "$TAM/sach.log" | cut -c1-200; fi
git -C "$ROOT" checkout -- app/next-env.d.ts 2>/dev/null
[ "$HONG" -eq 0 ] && { echo "ok   $N/$N lần build đạt dưới biến agent và lượt không biến agent đạt, bản $BAN"; exit 0; }
echo "FAIL $HONG lần build hỏng trong $N lần dưới biến agent và lượt không biến agent, bản $BAN"; exit 1
