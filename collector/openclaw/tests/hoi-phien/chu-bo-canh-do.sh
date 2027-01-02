#!/bin/bash
# chu-bo-canh-do.sh (VHZ3) — rút chữ mà bộ canh và nhịp 15 phút đang dò, từ CHÍNH các script ấy, ra mảng JSON.
# Bỏ mẫu chứa biến shell và mẫu chỉ để bóc giờ đầu dòng. Thiếu một chữ đã biết thì dừng: phép rút hỏng, không được coi là «không có chữ nào».
set -euo pipefail
GOC="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../../.." && pwd)"
node - "$GOC/scripts/zalo-watchdog.sh" "$GOC/scripts/lib/s03-song.sh" "$GOC/collector/scripts/zalo-heartbeat.sh" <<'JS'
const { readFileSync } = require("node:fs");
const chu = new Set();
for (const f of process.argv.slice(2)) {
  for (const d of readFileSync(f, "utf8").split("\n")) {
    if (/^\s*#/.test(d)) continue;
    for (const m of d.matchAll(/\bgrep(?:\s+-[a-zA-Z]+)*\s+(?:"([^"]+)"|'([^']+)'|([a-z]{4,}))/g)) {
      const c = m[1] ?? m[2] ?? m[3];
      if (!c.includes("$") && !c.startsWith("^[0-9]")) chu.add(c);
    }
  }
}
const ds = [...chu];
for (const c of ["not linked", "agent-turn-timing", "auto-restart attempt", "starting", "drop no mention", "connected"]) {
  if (!ds.some((x) => x.includes(c))) { console.error(`không rút được chữ «${c}» từ script bộ canh`); process.exit(1); }
}
console.log(JSON.stringify(ds));
JS
