#!/usr/bin/env bash
# man.sh <dung [dev]|hong-so|lanh-so|xoa> — BT6b AC-2 (E11): bản chạy để nhìn trang Thu thập, cổng 3465. Không chạm DB máy thu.
#   dung     cụm PostGIS dùng một lần (db/db-thu.sh --chay-trong) + sổ nạp từ nhật ký mẫu + tài khoản thử + bản sản xuất của worktree (next build, next start).
#            «dung dev» chạy next dev, chỉ cho phép đo kênh gỡ lỗi (E14). Cả hai chỉ nghe ở localhost.
#   hong-so  thay view job_runs bằng view thiếu cột, trang phải ra hộp lỗi
#   lanh-so  dựng lại view như migration 182
#   xoa      dừng đúng tiến trình do dung khởi (cụm tự xoá theo), trả lại tệp next dev tự ghi; gọi cả khi dung hỏng, trừ mã 4 (người khác đang giữ bản chạy)
# Mật khẩu tài khoản thử chỉ ở .claude/ops-test-account.json (gitignored), không in ra đây; tệp có sẵn của phiên được cất đi rồi trả lại ở xoa.
set -uo pipefail
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"; cd "$GOC" || exit 2
CONG=3465; RA=.acceptance-runs/luot-chay-tren-ops/man; PB=_acceptance/luot-chay-tren-ops/probes; mkdir -p "$RA"
KHOA="$RA/khoa"
# Một lúc chỉ một bản chạy: E11 và E14 có thể gọi song song. Chờ tối đa 15 phút; khoá của tiến trình đã chết thì gỡ.
giu_khoa() { for _ in $(seq 1 180); do
    mkdir "$KHOA" 2>/dev/null && { echo $$ > "$KHOA/pid"; return 0; }
    if [ -f "$KHOA/pid" ] && ! kill -0 "$(cat "$KHOA/pid" 2>/dev/null)" 2>/dev/null; then rm -rf "$KHOA"; continue; fi
    sleep 5
  done; echo "man: bản chạy đang có người dùng quá 15 phút" >&2; return 1; }
nghe() { lsof -nP -iTCP:$CONG -sTCP:LISTEN >/dev/null 2>&1; }
sql() { local ct; ct="$(cat "$RA/container" 2>/dev/null)"; [[ "$ct" == one-invest-db-thu-* ]] || { echo "man: chưa có bản chạy, gọi man.sh dung" >&2; exit 2; }
  docker exec -i -e PGPASSWORD=oneinvest "$ct" psql -h localhost -U oneinvest -d oneinvest_suite_lco_man -q -v ON_ERROR_STOP=1; }
tra_tep() { [ -f "$RA/next-env.giu" ] || return 0; cmp -s "$RA/next-env.giu" app/next-env.d.ts || cp "$RA/next-env.giu" app/next-env.d.ts
  [ -e "$RA/agents.co" ] || rm -f app/AGENTS.md; rm -f "$RA/next-env.giu" "$RA/agents.co"; }
case "${1:-}" in
  dung)
    giu_khoa || exit 4
    nghe && { echo "man: cổng $CONG đang có người nghe" >&2; exit 2; }
    [ -e "$RA/tk.giu" ] || { [ -f .claude/ops-test-account.json ] && mv .claude/ops-test-account.json "$RA/tk.giu"; }
    [ -L app/node_modules ] && { echo "man: app/node_modules là liên kết, Turbopack không nhận; cần thư mục thật" >&2; exit 2; }
    rm -f "$RA/container" "$RA/pid"
    cp app/next-env.d.ts "$RA/next-env.giu" 2>/dev/null; rm -f "$RA/agents.co"; [ -e app/AGENTS.md ] && : > "$RA/agents.co"
    python3 -c 'import subprocess,sys
p=subprocess.Popen(["bash","db/db-thu.sh","oneinvest_suite_lco_man","--chay-trong","bash",sys.argv[1]+"/man.sh","trong",sys.argv[3]],stdin=subprocess.DEVNULL,stdout=open(sys.argv[2]+"/dev.log","w"),stderr=subprocess.STDOUT,start_new_session=True)
open(sys.argv[2]+"/pid","w").write(str(p.pid)); open(sys.argv[2]+"/khoa/pid","w").write(str(p.pid))' "$PB" "$RA" "${2:-san-xuat}"
    for _ in $(seq 1 540); do
      [ -f "$RA/container" ] && curl -fsS -o /dev/null "http://localhost:$CONG/login" 2>/dev/null \
        && { echo "man: http://localhost:$CONG/ops/collections#luot-chay · tài khoản thử ở .claude/ops-test-account.json · sha $(git rev-parse HEAD)"; exit 0; }
      kill -0 "$(cat "$RA/pid")" 2>/dev/null || break
      sleep 1
    done
    tail -15 "$RA/dev.log" >&2; exit 1 ;;
  trong) # chạy bên trong db-thu.sh, DATABASE_URL là cụm dùng một lần
    [[ "${DB_THU_CONTAINER:-}" == one-invest-db-thu-* && "${DATABASE_URL:-}" != *:5433/* ]] || { echo "man: chỉ gọi qua man.sh dung" >&2; exit 2; }
    node "$PB/man-nap.mjs" && node scripts/dev-ops-account.mjs >/dev/null || exit 1
    echo "$DB_THU_CONTAINER" > "$RA/container"
    cd app || exit 1
    [ "${2:-}" = dev ] && exec env -u CI node_modules/.bin/next dev -H localhost -p $CONG
    env -u CI node_modules/.bin/next build && exec env -u CI node_modules/.bin/next start -H localhost -p $CONG ;;
  hong-so) echo 'DROP VIEW job_runs; CREATE VIEW job_runs AS SELECT 1 AS hong;' | sql && echo "man: sổ hỏng" ;;
  lanh-so) { echo 'DROP VIEW job_runs;'; sed -n '/^CREATE OR REPLACE VIEW job_runs/,/^COMMIT;/p' db/migrations/182_so_luot_chay_theo_lich.sql | sed '/^COMMIT;/d'; } | sql && echo "man: sổ lành" ;;
  xoa)
    [ -d "$KHOA" ] && echo $$ > "$KHOA/pid" # đứng tên khoá tới khi dọn xong, để lượt đang chờ không chen vào lúc bản chạy vừa chết
    P=$(cat "$RA/pid" 2>/dev/null); CT=$(cat "$RA/container" 2>/dev/null)
    if [ -n "$P" ] && [ "$(lsof -a -p "$P" -d cwd -Fn 2>/dev/null | sed -n 's/^n//p')" = "$GOC" ]; then
      kill -TERM -- "-$P"; for _ in $(seq 1 30); do kill -0 "$P" 2>/dev/null || break; sleep 1; done
    fi
    tra_tep; rm -f "$RA/pid" "$RA/container" .claude/ops-test-account.json
    [ -f "$RA/tk.giu" ] && mv "$RA/tk.giu" .claude/ops-test-account.json
    nghe && { echo "man: cổng $CONG vẫn có người nghe" >&2; exit 1; }
    [ -n "$CT" ] && docker ps -q --filter "name=^$CT\$" | /usr/bin/grep -q . && { echo "man: cụm $CT vẫn còn" >&2; exit 1; }
    rm -rf "$KHOA"; echo "man: đã dọn" ;;
  *) echo "cách dùng: man.sh <dung|hong-so|lanh-so|xoa>" >&2; exit 2 ;;
esac
