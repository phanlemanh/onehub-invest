#!/usr/bin/env bash
# Chạy một lệnh với app/node_modules là thư mục thật. Turbopack không theo liên kết trỏ ra ngoài cây, mà worktree nào cũng dùng liên kết.
# Đang là liên kết thì đặt vào đó một bản nhân APFS (cp -c, không tải gì), chạy xong trả liên kết về nguyên chỗ. Đã là thư mục thật thì chỉ chạy lệnh.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
NM=app/node_modules
[ -L "$NM" ] || exec "$@"
TAM=.acceptance-runs/bieu-do-vong-phut/nm-$$; mkdir -p "$TAM"
tra() { local r=$?; trap - EXIT; if [ -L "$TAM/lien-ket" ]; then [ ! -e "$NM" ] || mv "$NM" "$TAM/ban"; mv "$TAM/lien-ket" "$NM"; fi; rm -rf "$TAM"; exit $r; }
trap tra EXIT; trap 'exit 130' INT; trap 'exit 143' TERM
cp -Rc "$(cd "$NM" && pwd -P)" "$TAM/ban"
mv "$NM" "$TAM/lien-ket"; mv "$TAM/ban" "$NM"
"$@"
