set -u
# PB16 E8 (ui-check) trên M5 — bash e8-chay.sh <thư mục ra>; tệp e8-chup.mjs, e8-trong.sh chép vào <thư mục ra> trước.
# Chờ tải hạng 2, ≤1 cụm dùng một lần khác, cổng 3460 rảnh; dựng cụm dùng một lần, chụp, tắt dev theo cổng, huỷ cụm.
# chờ tải hạng 2 + ≤1 cụm chay-trong khác + cổng 3460 rảnh, rồi dựng cụm dùng một lần và chụp.
# Chỉ chạy trên máy phát triển (M5); lượt 04/12 chạy bản chép cùng logic, kiểm máy bằng tên máy.
grep -q "^VAI=may-phat-trien" "$HOME/.config/onehub/hai-may.env" 2>/dev/null || { echo "sai may"; exit 9; }
export PATH="$HOME/.local/bin:/opt/homebrew/bin:$PATH"; unset DATABASE_URL CI
W=$HOME/dev/onehub-invest/.claude/worktrees/cham-pb16; O=$1
cd "$W" || exit 8
[ -z "${SHA:-}" ] || [ "$(git rev-parse HEAD)" = "$SHA" ] || { echo "sai sha"; exit 7; }   # lượt 04/12: SHA=7a7075f63…
[ -f "$O/e8-chup.mjs" ] && [ -f "$O/e8-trong.sh" ] || { echo "thieu tep"; exit 6; }
mkdir -p "$O/anh"
# Turbopack không theo symlink ra ngoài gốc dự án → thay app/node_modules bằng bản clone APFS (cp -c, không tốn đĩa)
if [ -L app/node_modules ]; then rm app/node_modules && cp -cR "$HOME/dev/onehub-invest/app/node_modules" app/node_modules || exit 5; fi
echo "app/node_modules: $( [ -L app/node_modules ] && echo symlink || echo that )"
rm -rf app/.next
tai() { sysctl -n vm.loadavg | awk '{print $2"/"$3}'; }
cum() { docker ps --filter 'name=^one-invest-db-thu-' --format '{{.Names}}' | grep -c . ; }
trong_gb() { colima ssh -- df -BG --output=avail /mnt/lima-colima </dev/null | tail -1 | tr -dc 0-9; }
until sysctl -n vm.loadavg | awk '{exit !($2<9 && $3<12)}' && [ "$(cum)" -lt 2 ] && [ -z "$(lsof -ti tcp:3460)" ] && [ "$(trong_gb)" -ge 30 ]; do
  echo "[cho] tai $(tai) cum $(cum) cong3460 $(lsof -ti tcp:3460 | wc -l | tr -d ' ')" | tee -a "$O/ket"; sleep 60; done
b=$(date -u +%FT%TZ); t0=$(date +%s); echo "[bat-dau] e8 $b tai $(tai) cum $(cum)" | tee -a "$O/ket"
bash db/db-thu.sh oneinvest_suite_pb16e8 --chay-trong bash "$O/e8-trong.sh" "$W" "$O" < /dev/null > "$O/e8.log" 2>&1; e=$?
echo "[xong] e8 bat_dau=$b exit=$e giay=$(( $(date +%s) - t0 )) tai=$(tai)" | tee -a "$O/ket"
git checkout -q -- app/next-env.d.ts app/AGENTS.md 2>/dev/null
echo "cay: $(git status --porcelain | wc -l | tr -d ' ') tep doi"; git status --short | head
echo "cong3460: $(lsof -ti tcp:3460 | wc -l | tr -d ' ') · cum con: $(cum)"
echo "container cum: $(docker ps -a --filter 'name=^one-invest-db-thu-' --format '{{.Names}}' | tr '\n' ' ')"
tail -30 "$O/e8.log"; ls "$O/anh" | head -30
echo "XONG $(date -u +%FT%TZ)" | tee -a "$O/ket"
