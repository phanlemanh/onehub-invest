#!/usr/bin/env bash
# launchd-m5.sh — VH15 E9 (AC-9): launchd thật trên M5 không giải symlink node lúc nạp.
#   VH15_CHO_LAUNCHD=1 bash _acceptance/canh-bao-day-node-on-dinh/probes/launchd-m5.sh [--doi-chung-da-giai]
# Chỉ chạy khi uname = Darwin VÀ VH15_CHO_LAUNCHD=1 (lời riêng của Mạnh, Hỏi-2 08/12); thiếu → thoát 2 «không chạy ở đây».
# Dựng cây node tạm như máy thu (node-v1.0.0, node-v2.0.0 là tệp sh bọc node thật; local/node → node-v1.0.0; local/bin/node →
# ../node/bin/node), sinh plist bằng `cai.mjs ve` với PATH tạm, rồi thay nhãn thành com.oneinvest.vh15-thu.<pid> và gốc kho thành
# gốc tạm (bọc giả chỉ ghi một dòng log, không token). StartInterval giữ 300. Nạp vào gui/<uid>, chờ lượt một, đổi symlink sang
# node-v2.0.0, xoá node-v1.0.0, chờ lượt kế ≤ 330 s. trap luôn bootout + xoá thư mục tạm, kể cả khi lỗi hay bị ngắt; trần cứng 15′.
# --doi-chung-da-giai: plist mang đường node đã giải symlink (như VH1b) → sau 330 s không có dòng mới; in «đối chứng đỏ» và thoát 0.
# Không chạm job thật com.oneinvest.canh-bao-day, không đọc token, không DB.
set -euo pipefail

if [ "$(uname)" != "Darwin" ] || [ "${VH15_CHO_LAUNCHD:-}" != "1" ]; then
  echo "launchd-m5: không chạy ở đây — cần macOS và VH15_CHO_LAUNCHD=1 (lời riêng của Mạnh, Hỏi-2)"
  exit 2
fi
DOI_CHUNG=0
[ "${1:-}" = "--doi-chung-da-giai" ] && DOI_CHUNG=1

ROOT="$(cd "$(dirname "$0")/../../.." && pwd -P)"
NODE_THAT="$(node -p process.execPath)"
T="$(cd "$(mktemp -d /tmp/vh15-launchd.XXXXXX)" && pwd -P)"
NHAN="com.oneinvest.vh15-thu.$$"
MIEN="gui/$(id -u)"
PLIST="$T/$NHAN.plist"
LOG="$T/goc/pipeline/logs/canh-bao-day.log"
BAT_DAU=$(date +%s)

( sleep 900; echo "launchd-m5: quá trần 15′ — dừng"; kill -TERM $$ ) 2>/dev/null &
CANH=$!

don() {
  launchctl bootout "$MIEN/$NHAN" >/dev/null 2>&1 || true
  kill "$CANH" >/dev/null 2>&1 || true
  rm -rf "$T"
}
# Ngắt (Ctrl-C) hay quá trần: thoát ngay; EXIT trap dọn (bootout + xoá thư mục tạm). Trước đây trap INT/TERM chỉ dọn rồi chạy
# tiếp tới hết vòng chờ (người chấm M5 vòng 1, mục ngoài hợp đồng).
trap don EXIT
trap 'echo "launchd-m5: bị ngắt — dọn rồi thoát"; exit 130' INT
trap 'exit 143' TERM

# Cây node tạm.
for v in 1.0.0 2.0.0; do
  mkdir -p "$T/node-v$v/bin"
  printf '#!/bin/sh\nexec "%s" "$@"\n' "$NODE_THAT" > "$T/node-v$v/bin/node"
  chmod 755 "$T/node-v$v/bin/node"
done
mkdir -p "$T/local/bin"
ln -s ../node-v1.0.0 "$T/local/node"
ln -s ../node/bin/node "$T/local/bin/node"

# Gốc kho tạm với bọc giả.
mkdir -p "$T/goc/scripts/canh-bao-day" "$T/goc/pipeline/logs" "$T/home"
cat > "$T/goc/scripts/canh-bao-day/cai-boc.mjs" <<'BOC'
import { appendFileSync } from "node:fs";
appendFileSync("pipeline/logs/canh-bao-day.log", `luot ${new Date().toISOString()} ${process.execPath}\n`);
BOC

# Plist do cai.mjs ve sinh (node lấy từ PATH tạm), rồi thay nhãn và gốc kho.
PATH="$T/local/bin:/usr/bin:/bin" HOME="$T/home" "$T/local/bin/node" "$ROOT/scripts/canh-bao-day/cai.mjs" ve > "$T/ve.plist"
# Gốc kho trong plist là gốc cai.mjs tự suy (đường đã giải) — đọc từ WorkingDirectory, không đoán từ $0.
ROOT_KHO="$(plutil -extract WorkingDirectory raw -o - "$T/ve.plist")"
NHAN="$NHAN" ROOT_KHO="$ROOT_KHO" T="$T" DOI_CHUNG="$DOI_CHUNG" node -e '
const fs = require("fs");
let s = fs.readFileSync(process.env.T + "/ve.plist", "utf8");
const { NHAN, ROOT_KHO, T, DOI_CHUNG } = process.env;
if (!s.includes(`<string>${T}/local/bin/node</string>`)) { console.error("launchd-m5: plist của ve không mang node <tạm>/local/bin/node"); process.exit(1); }
s = s.split("<string>com.oneinvest.canh-bao-day</string>").join(`<string>${NHAN}</string>`);
s = s.split(ROOT_KHO).join(`${T}/goc`);
if (DOI_CHUNG === "1") s = s.split(`${T}/local/bin`).join(`${T}/node-v1.0.0/bin`);
fs.writeFileSync(process.argv[1], s);
' "$PLIST"
grep -qF "$ROOT_KHO" "$PLIST" && { echo "launchd-m5: plist còn trỏ gốc kho thật — dừng"; exit 1; }
plutil -lint "$PLIST" >/dev/null
echo "launchd-m5: plist $NHAN, node $(plutil -extract ProgramArguments.0 raw -o - "$PLIST")"

dem() { # chỉ dòng của bọc giả — lỗi launchd ghi vào StandardErrorPath không được tính là một lượt
  local n
  n=$(grep -c '^luot ' "$LOG" 2>/dev/null) || true
  echo "${n:-0}"
}
cho() { # cho <số dòng> <giây> → 0 khi đủ dòng
  local i=0
  while [ "$i" -lt "$2" ]; do
    [ "$(dem)" -ge "$1" ] && return 0
    sleep 1; i=$((i + 1))
  done
  return 1
}

launchctl bootstrap "$MIEN" "$PLIST"
if ! cho 1 60; then echo "launchd-m5: lượt một không ghi log trong 60 s"; exit 1; fi
echo "launchd-m5: lượt một ghi log"

rm "$T/local/node"
ln -s ../node-v2.0.0 "$T/local/node"
rm -rf "$T/node-v1.0.0"
echo "launchd-m5: đổi symlink, xoá bản cũ"
MOC=$(date +%s)

if [ "$DOI_CHUNG" = "1" ]; then
  if cho 2 330; then echo "launchd-m5: đối chứng SỐNG — plist mang đường đã giải mà vẫn có dòng mới"; exit 1; fi
  echo "launchd-m5: đối chứng đỏ: không dòng mới sau 330s"
else
  if ! cho 2 330; then echo "launchd-m5: lượt kế không ghi log trong 330 s"; exit 1; fi
  echo "launchd-m5: lượt kế ghi log trong $(( $(date +%s) - MOC ))s (≤ 330)"
fi

launchctl bootout "$MIEN/$NHAN"
if launchctl print "$MIEN/$NHAN" >/dev/null 2>&1; then echo "launchd-m5: launchctl print vẫn thấy $NHAN sau bootout"; exit 1; fi
echo "launchd-m5: đã bootout, launchctl print không còn nhãn"
kill "$CANH" >/dev/null 2>&1 || true
rm -rf "$T"
trap - EXIT INT TERM
[ -e "$T" ] && { echo "launchd-m5: thư mục tạm còn"; exit 1; }
echo "launchd-m5: thư mục tạm đã xoá ($(( $(date +%s) - BAT_DAU ))s)"
