#!/usr/bin/env bash
# Chạy một lệnh trong worktree tạm của riêng lượt, lấy từ HEAD, app/node_modules là bản nhân APFS (cp -c, không tải gì).
# Vì sao không chạy ngay ở cây gốc: bước nhìn màn (E9) chạy cùng lúc với các lệnh máy, mà Turbopack đòi node_modules là thư mục thật và `next dev` khoá
# .next/dev của thư mục app. Cây riêng thì không lượt nào đụng lượt nào, và chạy được cả khi cây gốc đang có `next dev` khác.
# Kết quả ghi về cây gốc qua BT37_RA. BT37_TAI_KHOAN=1: cho cây tạm thấy tệp tài khoản thử của cây gốc (chỉ bước sau-ap cần, chỉ đọc).
set -euo pipefail
GOC="$(git rev-parse --show-toplevel)"; cd "$GOC"
if [ -n "$(git status --porcelain --untracked-files=no -- app scripts pipeline db _acceptance/*/rang)" ]; then
  echo "voi-app-that: cây có sửa chưa commit, bản chạy lấy từ HEAD nên sẽ đo mã khác mã đang mở" >&2; exit 2
fi
CHA="$(cd "${TMPDIR:-/tmp}" && pwd -P)"; BAN="$CHA/bt37-app-$$"; CON=""; MA=""
go_ban() { git worktree remove --force "$1" >/dev/null 2>&1 || { sleep 2; rm -rf "$1" 2>/dev/null || true; git worktree prune || true; }; }
# Cây của lượt đã chết không ai dọn: đuôi là pid của chủ.
for cu in "$CHA"/bt37-app-*; do [ -d "$cu" ] || continue; kill -0 "${cu##*-}" 2>/dev/null || go_ban "$cu"; done
tra() { local r=$?; trap - EXIT; trap '' TERM INT; cd "$GOC"; go_ban "$BAN"; exit "${MA:-$r}"; }
dung() { MA=$1; [ -z "$CON" ] || kill -TERM "$CON" 2>/dev/null || true; }
trap tra EXIT; trap 'dung 143' TERM; trap 'dung 130' INT
git worktree add --quiet --detach "$BAN" HEAD
cp -Rc "$(cd app/node_modules && pwd -P)" "$BAN/app/node_modules"
for m in pipeline agent data-api; do [ ! -d "$m/node_modules" ] || ln -s "$(cd "$m/node_modules" && pwd -P)" "$BAN/$m/node_modules"; done
[ "${BT37_TAI_KHOAN:-}" != 1 ] || [ ! -f .claude/ops-test-account.json ] || ln -s "$GOC/.claude/ops-test-account.json" "$BAN/.claude/ops-test-account.json"
export BT37_RA="$GOC/.acceptance-runs/bieu-do-vong-phut"; mkdir -p "$BT37_RA"
[ -z "$MA" ] || exit "$MA"
cd "$BAN"
"$@" & CON=$!
r=0
while :; do r=0; wait "$CON" || r=$?; kill -0 "$CON" 2>/dev/null || break; done
exit "$r"
