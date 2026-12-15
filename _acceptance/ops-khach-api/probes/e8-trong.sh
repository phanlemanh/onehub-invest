# Chạy trong cụm db-thu dùng một lần: tài khoản thử, next dev :3460, bộ chụp, tắt dev theo cổng.
set -u
W=$1; O=$2
case "${DATABASE_URL:-}" in ""|*:5433/*) echo "DATABASE_URL sai — dừng"; exit 9;; esac
echo "cum: $(echo "$DATABASE_URL" | sed -E 's#//[^@]*@#//***@#')"
cd "$W" || exit 8
node scripts/dev-ops-account.mjs || exit 5
lsof -ti tcp:3460 >/dev/null && { echo "cong 3460 dang ban"; exit 6; }
( cd app && DATABASE_URL="$DATABASE_URL" NEXT_TELEMETRY_DISABLED=1 nohup npx next dev -p 3460 > "$O/dev.log" 2>&1 & )
for i in $(seq 1 90); do [ "$(curl -s -o /dev/null -w '%{http_code}' http://localhost:3460/login)" = 200 ] && break; sleep 2; done
echo "dev: /login $(curl -s -o /dev/null -w '%{http_code}' http://localhost:3460/login)"
node "$O/e8-chup.mjs" "$W" "$O"; rc=$?
lsof -ti tcp:3460 | xargs kill 2>/dev/null; sleep 3; lsof -ti tcp:3460 | xargs kill -9 2>/dev/null
echo "tat dev: con $(lsof -ti tcp:3460 | wc -l | tr -d ' ') tien trinh tren 3460"
exit $rc
