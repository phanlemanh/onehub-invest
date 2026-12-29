#!/usr/bin/env bash
# man.sh <dung|chua-khai|may-chu|may-thu|xoa> — BT11 AC-7 (E8): bản chạy để nhìn /ops/sources và /ops/collections, cổng 3467. Không chạm
# DB máy thu. Khuôn theo _acceptance/luot-chay-tren-ops/probes/man.sh.
#   dung       cụm PostGIS dùng một lần (db/db-thu.sh --chay-trong) + danh mục 17 nguồn TÊN GIẢ + tài khoản quản trị thử + bản sản xuất của
#              worktree (next build, next start), chỉ nghe 127.0.0.1
#   chua-khai  thêm S99 vào danh mục (chưa khai trong sổ quyền)
#   may-chu    cất danh mục đi: cảnh máy chủ · may-thu: trả lại, bỏ S99
#   xoa        dừng đúng tiến trình do dung khởi (cụm tự xoá theo); gọi cả khi dung hỏng, trừ mã 4 (người khác đang giữ bản chạy)
# Mật khẩu tài khoản thử chỉ ở .claude/ops-test-account.json (gitignored), không in ra; tệp có sẵn của phiên được cất rồi trả lại ở xoa.
set -uo pipefail
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"; cd "$GOC" || exit 2
CONG=3467; RA=.acceptance-runs/quyen-dung-cua-nguon-mot-cho/man; PB=_acceptance/quyen-dung-cua-nguon-mot-cho/rang; mkdir -p "$RA"
KHOA="$RA/khoa"
# Một lúc chỉ một bản chạy: E11 và E14 có thể gọi song song. Chờ tối đa 15 phút; khoá của tiến trình đã chết thì gỡ.
giu_khoa() { for _ in $(seq 1 180); do
    mkdir "$KHOA" 2>/dev/null && { echo $$ > "$KHOA/pid"; return 0; }
    if [ -f "$KHOA/pid" ] && ! kill -0 "$(cat "$KHOA/pid" 2>/dev/null)" 2>/dev/null; then rm -rf "$KHOA"; continue; fi
    sleep 5
  done; echo "man: bản chạy đang có người dùng quá 15 phút" >&2; return 1; }
nghe() { lsof -nP -iTCP:$CONG -sTCP:LISTEN >/dev/null 2>&1; }
sql() { local ct; ct="$(cat "$RA/container" 2>/dev/null)"; [[ "$ct" == one-invest-db-thu-* ]] || { echo "man: chưa có bản chạy, gọi man.sh dung" >&2; exit 2; }
  docker exec -i -e PGPASSWORD=oneinvest "$ct" psql -h localhost -U oneinvest -d oneinvest_suite_bt11_man -q -v ON_ERROR_STOP=1; }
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
p=subprocess.Popen(["bash","db/db-thu.sh","oneinvest_suite_bt11_man","--chay-trong","bash",sys.argv[1]+"/man.sh","trong",sys.argv[3]],stdin=subprocess.DEVNULL,stdout=open(sys.argv[2]+"/dev.log","w"),stderr=subprocess.STDOUT,start_new_session=True)
open(sys.argv[2]+"/pid","w").write(str(p.pid)); open(sys.argv[2]+"/khoa/pid","w").write(str(p.pid))' "$PB" "$RA" san-xuat
    for _ in $(seq 1 540); do
      [ -f "$RA/container" ] && curl -fsS -o /dev/null "http://127.0.0.1:$CONG/login" 2>/dev/null \
        && { echo "man: http://127.0.0.1:$CONG/ops/sources · tài khoản thử ở .claude/ops-test-account.json · sha $(git rev-parse HEAD)"; exit 0; }
      kill -0 "$(cat "$RA/pid")" 2>/dev/null || break
      sleep 1
    done
    tail -15 "$RA/dev.log" >&2; exit 1 ;;
  trong) # chạy bên trong db-thu.sh, DATABASE_URL là cụm dùng một lần
    [[ "${DB_THU_CONTAINER:-}" == one-invest-db-thu-* && "${DATABASE_URL:-}" != *:5433/* ]] || { echo "man: chỉ gọi qua man.sh dung" >&2; exit 2; }
    node "$PB/man-nap.mjs" && node scripts/dev-ops-account.mjs >/dev/null || exit 1
    echo "$DB_THU_CONTAINER" > "$RA/container"
    cd app || exit 1
    env -u CI node_modules/.bin/next build && exec env -u CI node_modules/.bin/next start -H 127.0.0.1 -p $CONG ;;
  chua-khai) echo "INSERT INTO source_registry (code, real_name, label_vi) VALUES ('S99', 'nguon-gia-S99', 'Nguồn mới') ON CONFLICT DO NOTHING;" | sql && echo "man: danh mục có thêm S99" ;;
  may-chu) echo 'ALTER TABLE source_registry RENAME TO source_registry_cat;' | sql && echo "man: cảnh máy chủ, không có danh mục" ;;
  may-thu) echo "ALTER TABLE IF EXISTS source_registry_cat RENAME TO source_registry; DELETE FROM source_registry WHERE code = 'S99';" | sql && echo "man: cảnh máy thu, 17 nguồn" ;;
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
  *) echo "cách dùng: man.sh <dung|chua-khai|may-chu|may-thu|xoa>" >&2; exit 2 ;;
esac
