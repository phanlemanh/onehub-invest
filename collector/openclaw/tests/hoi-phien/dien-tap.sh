#!/bin/bash
# dien-tap.sh (VHZ3-AC-6) — cài bản mới rồi lùi về bản sao lưu, ở chỗ cài thử trong thư mục tạm. Gọi qua chay.sh dien-tap.
# Bản «đang cài» là bản dựng chỉ có mã album, đúng như máy thật hôm nay. Không bật gateway nào, không đụng ~/.openclaw thật.
. "$HP_DAY/trang-thai.sh"
dt_dau() { # $1 thư mục dist: bản mới còn đủ phần đã cài từ trước
  local mon=("$1"/.setup/monitor-*.mjs)
  grep -q albumMeta "${mon[0]}" && grep -rq "albumMeta" "$1"/.setup/zalo-js-*.mjs || { echo "VHZ3-AC-6 mất mã album"; return 1; }
  grep -q pluginHooks "${mon[0]}" && grep -q SuppressMessageReceivedHooks "${mon[0]}" || { echo "VHZ3-AC-6 mất cờ hook trong monitor"; return 1; }
}
dien_tap() { # $1 thư mục tạm · $2 bản chỉ có mã album · $3 bản đã vá (cả hai đã build) · $4 tệp vá thứ hai
  local T="$1/dt" cu="$2" moi="$3" va="$4" loi=0 C pid log dong ra n
  log="$HOME/Library/Logs/openclaw/gateway.log"
  pid="$(/bin/launchctl list | awk '/ai.openclaw.gateway$/ {print $1}')"; dong="$(wc -l < "$log" | tr -d ' ')"
  [ -n "$pid" ] || { echo "không đọc được PID gateway thật"; return 1; }
  mkdir -p "$T/rao" && hp_chung_rao "$T/rao" || return 1

  tt_nha "$T/nha" "$cu" || { echo "không dựng được chỗ cài thử"; return 1; }
  C="$T/nha/.openclaw/extensions/zalouser"
  cp -R "$C/dist" "$T/sao-luu" || return 1
  rm -rf "$C/dist" && cp -R "$moi/extensions/zalouser/dist" "$C/dist" || return 1
  diff -rq "$C/dist" "$T/sao-luu" > /dev/null && { echo "phép đo mù: bản mới giống hệt sao lưu"; loi=1; }
  cmp -s "$moi/extensions/zalouser/openclaw.plugin.json" "$C/openclaw.plugin.json" || { echo "VHZ3-AC-6 bản mới đổi openclaw.plugin.json, thay dist là không đủ"; loi=1; }
  # Tiền đề: máy thật đang chạy đúng một trong hai bản của phép diễn tập. Chỉ đọc.
  local that="$HOME/.openclaw/extensions/zalouser/dist"
  node "$HP_DAY/so-dist.mjs" "$cu/extensions/zalouser/dist" "$moi/extensions/zalouser/dist" > /dev/null && { echo "phép so dist mù: hai bản dựng khác nhau mà báo giống"; loi=1; }
  if node "$HP_DAY/so-dist.mjs" "$cu/extensions/zalouser/dist" "$that" > "$T/so-that"; then echo "bản đang cài trên máy: cùng mã chạy với bản chỉ có mã album"
  elif node "$HP_DAY/so-dist.mjs" "$moi/extensions/zalouser/dist" "$that" > /dev/null; then echo "bản đang cài trên máy: đã là bản có vá hỏi phiên"
  else echo "VHZ3-AC-6 bản đang cài trên máy không phải bản nào trong hai bản dựng: $(cat "$T/so-that")"; loi=1; fi
  dt_dau "$C/dist" || loi=1
  grep -rqF "phiên S03: " "$C/dist" || { echo "VHZ3-AC-6 bản cài không có hàm hỏi phiên mới"; loi=1; }
  grep -rhoE "(from|import) ?\(?[\"']@openclaw/[^\"']+" "$C/dist" && { echo "VHZ3-AC-6 bản cài nhập gói @openclaw ra ngoài"; loi=1; }

  # nạp mọi tệp bằng chính bộ chạy của gateway đang dùng, trong rào
  cat > "$T/nha/tam/nap.mjs" <<'JS'
import { readdirSync } from "node:fs";
const goc = process.argv[2];
const tep = readdirSync(goc, { recursive: true }).filter((f) => /\.m?js$/.test(f)).map((f) => `${goc}/${f}`);
let hong = 0;
for (const f of tep) await import(f).catch((e) => { hong += 1; console.log(`không nạp được ${f.slice(goc.length + 1)}: ${e.message}`); });
console.log(`nạp ${tep.length - hong}/${tep.length} tệp`);
process.exit(hong || tep.length < 10 ? 1 : 0);
JS
  ra="$(cd "$T/nha/tam" && hp_rao "$T/nha" /usr/bin/env -i PATH=/usr/bin:/bin HOME="$T/nha" OPENCLAW_STATE_DIR="$T/nha/.openclaw" OPENCLAW_CONFIG_PATH="$T/nha/.openclaw/openclaw.json" \
    "$HP_RUNTIME/bin/bun" --no-install "$T/nha/tam/nap.mjs" "$C/dist" 2>&1)" || { echo "VHZ3-AC-6 tệp plugin không nạp được trên gateway đang dùng"; loi=1; }
  tail -4 <<< "$ra"

  rm -rf "$C/dist" && cp -R "$T/sao-luu" "$C/dist"
  diff -r "$C/dist" "$T/sao-luu" > /dev/null && diff -r "$C/dist" "$cu/extensions/zalouser/dist" > /dev/null || { echo "VHZ3-AC-6 lùi rồi mà khác bản trước khi cài"; loi=1; }
  grep -rqF "phiên S03: " "$C/dist" && { echo "VHZ3-AC-6 lùi rồi mà còn hàm mới"; loi=1; }

  # hai chiều đỏ
  node -e 'const fs=require("fs");const s=fs.readFileSync(process.argv[1],"utf8");const m=s.replace(/^ .*\S.*$/m," dòng hỏng của phép đo");if(m===s)process.exit(1);fs.writeFileSync(process.argv[2],m)' "$va" "$T/va-hong.patch" || { echo "không dựng được tệp vá hỏng"; loi=1; }
  hp_dung "$T/hong" "$T/va-hong.patch" > "$T/hong.out" 2>&1 && { echo "VHZ3-AC-6 tệp vá hỏng mà vẫn dựng được"; loi=1; }
  grep -q "tệp vá hỏi phiên không áp được" "$T/hong.out" || { echo "tệp vá hỏng dừng sai chỗ: $(tail -1 "$T/hong.out")"; loi=1; }
  if hp_dung "$T/thieu-album" "$va" > "$T/thieu.out" 2>&1 && git -C "$T/thieu-album" checkout -q -- extensions/zalouser && git -C "$T/thieu-album" clean -fdq extensions/zalouser/src && git -C "$T/thieu-album" apply "$va" && build_tu_patch "$T/thieu-album" >> "$T/thieu.out" 2>&1; then
    ra="$(dt_dau "$T/thieu-album/extensions/zalouser/dist")" && { echo "phép đo mù: bỏ mã album mà không thấy"; loi=1; }
    grep -q "VHZ3-AC-6 mất mã album" <<< "$ra" || { echo "bỏ mã album mà đỏ sai câu: $ra"; loi=1; }
  else
    echo "VHZ3 khung: không dựng được bản thiếu mã album: $(tail -1 "$T/thieu.out")"; loi=1
  fi

  [ "$(/bin/launchctl list | awk '/ai.openclaw.gateway$/ {print $1}')" = "$pid" ] || { echo "PID gateway thật đổi trong lúc đo"; loi=1; }
  n="$({ tail -n +"$((dong + 1))" "$log"; cat /tmp/openclaw/*.log 2>/dev/null; } | grep -cF "$1")"
  [ "$n" = 0 ] || { echo "nhật ký thật có $n dòng của lượt thử"; loi=1; }
  [ "$loi" = 0 ] || return 1
  echo "chiều đỏ: tệp vá hỏng dừng ở bước dựng; bỏ mã album thì đỏ đúng câu"
  echo "gateway thật không đổi: cùng PID, nhật ký thật 0 dòng của lượt thử"
  echo "VHZ3-AC-6 đạt"
}
