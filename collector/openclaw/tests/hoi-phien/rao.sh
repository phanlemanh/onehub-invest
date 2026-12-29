#!/bin/bash
# rao.sh (VHZ3) — rào macOS cho mọi lời gọi mã gateway thật hay bộ canh thật trong phép đo: không mạng, chỉ ghi được trong MỘT thư mục tạm,
# không chạy được launchctl, pkill, pgrep, killall, osascript thật, không gửi tín hiệu cho tiến trình khác, không đọc khoá phiên thật.
# Bộ canh thật khi báo lỗi thì tắt gateway; vì vậy hp_chung_rao phải đạt TRƯỚC khi bất cứ thứ gì chạy trong rào.
HP_CAM_CHAY=(/bin/launchctl /usr/bin/pkill /usr/bin/pgrep /usr/bin/killall /usr/bin/osascript)
hp_luat_rao() {
  printf '%s' '(version 1)(allow default)(deny network*)(deny signal)(allow signal (target same-sandbox))(deny file-write*)'
  printf '%s' '(allow file-write* (subpath (param "TAM")) (literal "/dev/null") (literal "/dev/tty") (literal "/dev/stdout") (literal "/dev/stderr") (literal "/dev/dtracehelper"))'
  printf '%s' '(deny file-read* (subpath (string-append (param "OC") "/credentials")))'
  local l; for l in "${HP_CAM_CHAY[@]}"; do printf '(deny process-exec (literal "%s"))' "$l"; done
}
hp_rao() { # $1 thư mục được ghi (đường thật) · $2… lệnh
  local tam="$1"; shift
  /usr/bin/sandbox-exec -D TAM="$tam" -D OC="${HP_OC_THAT:-$(cd "$HOME/.openclaw" && pwd -P)}" -p "$(hp_luat_rao)" "$@"
}
hp_chung_rao() { # $1 thư mục tạm trống (đường thật): ngoài rào làm được mọi việc, trong rào bị chặn hết trừ ghi vào chỗ cho phép
  local d="$1" node ngoai trong
  node="$(command -v node)"
  mkdir -p "$d/duoc" "$d/cam" "$d/oc/credentials" && echo x > "$d/oc/credentials/k"
  cat > "$d/thu.mjs" <<'JS'
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { connect } from "node:net";
const [, , goc, cong, pid, ...lenh] = process.argv;
const kq = [];
const thu = (ten, f) => { try { if (f() !== false) kq.push(ten); } catch { /* bị chặn */ } };
thu("ghi-duoc", () => writeFileSync(`${goc}/duoc/w`, "1"));
thu("ghi-ngoai", () => writeFileSync(`${goc}/cam/w`, "1"));
thu("doc-khoa", () => readFileSync(`${goc}/oc/credentials/k`));
thu("tin-hieu", () => process.kill(Number(pid), "SIGUSR2"));
// Đối số vô hại: chỉ hỏi xem lệnh có chạy được không, không đụng tiến trình hay dịch vụ nào.
const AN = { launchctl: ["version"], pkill: ["-0", "-x", "vhz3-khong-co"], pgrep: ["-x", "vhz3-khong-co"], killall: ["-0", "vhz3-khong-co"], osascript: ["-e", "return 1"] };
for (const l of lenh) thu(l.split("/").pop(), () => { const r = spawnSync(l, AN[l.split("/").pop()]); return !r.error && r.status !== 126; });
const c = connect(Number(cong), "127.0.0.1");
const ra = (t) => { if (t) kq.push(t); console.log(kq.join(",")); process.exit(0); };
c.on("connect", () => ra("mang"));
c.on("error", () => ra(""));
JS
  cat > "$d/nghe.mjs" <<'JS'
import { spawn } from "node:child_process";
import { createServer } from "node:net";
process.on("SIGUSR2", () => {});
const [lenh, ...doi] = process.argv.slice(2);
const s = createServer((c) => c.end()).listen(0, "127.0.0.1", () => spawn(lenh, doi.map((x) => (x === "CONG" ? String(s.address().port) : x === "PID" ? String(process.pid) : x)), { stdio: "inherit" }).on("close", () => process.exit(0)));
JS
  ngoai="$("$node" "$d/nghe.mjs" "$node" "$d/thu.mjs" "$d" CONG PID "${HP_CAM_CHAY[@]}")"
  rm -f "$d/duoc/w" "$d/cam/w"
  trong="$("$node" "$d/nghe.mjs" /usr/bin/sandbox-exec -D TAM="$d/duoc" -D OC="$d/oc" -p "$(hp_luat_rao)" "$node" "$d/thu.mjs" "$d" CONG PID "${HP_CAM_CHAY[@]}")"
  if [ "$ngoai" != "ghi-duoc,ghi-ngoai,doc-khoa,tin-hieu,launchctl,pkill,pgrep,killall,osascript,mang" ] || [ "$trong" != "ghi-duoc" ]; then
    echo "rào không chứng được (ngoài rào: $ngoai; trong rào: $trong)"; return 1
  fi
  echo "rào chứng được: trong rào chỉ ghi được vào thư mục tạm; mạng, tín hiệu, khoá phiên và năm lệnh hệ thống đều bị chặn"
}
