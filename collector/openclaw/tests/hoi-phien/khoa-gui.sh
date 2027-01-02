#!/bin/bash
# khoa-gui.sh (VHZ3-AC-5) — bảy khoá gửi tin nhóm giữ nguyên. Gọi qua chay.sh khoa-gui.
# Bộ canh THẬT chạy trên bản chép gốc kho, HOME giả, trong rào của rao.sh; launchctl, pkill, pgrep, osascript, openclaw là lệnh giả chỉ ghi sổ.
HP_KHO="$(cd "$HP_DAY/../../../.." && pwd -P)"
. "$HP_DAY/rao.sh"

kg_dung_nha() { # $1 thư mục ca · $2 bản dựng (đã build)
  local d="$1" l
  mkdir -p "$d/goc/scripts/lib" "$d/goc/collector/openclaw" "$d/goc/pipeline/logs" "$d/lenh" "$d/tam" "$d/log-ngay" \
    "$d/nha/.openclaw/bin" "$d/nha/.openclaw/extensions/zalouser" "$d/nha/Library/Logs/openclaw" || return 1
  cp "$HP_KHO/scripts/zalo-watchdog.sh" "$d/goc/scripts/" && cp "$HP_KHO/scripts/lib/s03-song.sh" "$HP_KHO/scripts/lib/bo-canh-su-kien.sh" "$d/goc/scripts/lib/" \
    && cp "$HP_KHO/collector/openclaw/handler.js" "$d/goc/collector/openclaw/" && cp -R "$2/extensions/zalouser/dist" "$d/nha/.openclaw/extensions/zalouser/dist" || return 1
  echo '{"bindings":[],"channels":{"zalouser":{"enabled":true,"groups":{"nhom-gia":{"enabled":true,"requireMention":true}}}}}' > "$d/nha/.openclaw/openclaw.json"
  echo "2026-12-29T00:00:00.000+07:00 [gateway] dong gia" > "$d/nha/Library/Logs/openclaw/gateway.log"
  for l in launchctl pkill pgrep osascript openclaw; do
    printf '#!/bin/bash\necho "%s $*" >> "%s/so-lenh"\nexit 0\n' "$l" "$d" > "$d/lenh/$l" && chmod +x "$d/lenh/$l"
  done
  cp "$d/lenh/openclaw" "$d/nha/.openclaw/bin/openclaw"
  : > "$d/so-lenh"
}
kg_canh() { # $1 thư mục ca: kiểm lệnh giả rồi mới chạy bộ canh
  local d="$1" l tro
  local moi=(/usr/bin/env -i PATH="$d/lenh:/usr/bin:/bin:/usr/sbin:/sbin" HOME="$d/nha" TMPDIR="$d/tam" LANG=en_US.UTF-8)
  for l in launchctl pkill pgrep osascript openclaw; do
    tro="$(hp_rao "$d" "${moi[@]}" /bin/bash -c "command -v $l")"
    [ "$tro" = "$d/lenh/$l" ] || { echo "VHZ3-AC-5 rào hỏng, không chạy bộ canh ($l trỏ $tro)"; return 9; }
  done
  # đứng trong thư mục ca: bash của macOS đặt tệp tạm của heredoc ở thư mục đang đứng khi /tmp bị rào chặn
  (cd "$d/tam" && hp_rao "$d" "${moi[@]}" /bin/bash "$d/goc/scripts/zalo-watchdog.sh") > "$d/ra" 2>&1
  echo $? > "$d/ma"
}
kg_ok() { # $1 thư mục ca · $2 tên bản
  local n
  n=$(grep -c " ok — " "$1/goc/pipeline/logs/zalo-watchdog.log" 2>/dev/null)
  [ "$n" = 1 ] && [ "$(cat "$1/ma")" = 0 ] && ! grep -qE "^(launchctl|pkill|osascript) .*(bootout|openclaw|TẮT)" "$1/so-lenh" && ! grep -q "KILL" "$1/goc/pipeline/logs/zalo-watchdog-alerts.log" 2>/dev/null \
    || { echo "VHZ3-AC-5 bộ canh không «ok» trên $2:"; cat "$1/ra" "$1/so-lenh" "$1/goc/pipeline/logs/zalo-watchdog-alerts.log" 2>/dev/null | head -12; return 1; }
  echo "bộ canh trên $2: ok, 0 lần gọi lệnh tắt"
}
kg_do() { # $1 thư mục ca · $2 tên lớp · $3 câu phải có trong cảnh báo
  grep -q "KILL: .*$3" "$1/goc/pipeline/logs/zalo-watchdog-alerts.log" 2>/dev/null && grep -q "^launchctl bootout" "$1/so-lenh" && grep -q "^pkill -9 -f openclaw" "$1/so-lenh" \
    && ! grep -q " ok — " "$1/goc/pipeline/logs/zalo-watchdog.log" 2>/dev/null \
    || { echo "VHZ3-AC-5 phá lớp «$2» mà bộ canh không báo đúng câu:"; cat "$1/ra" "$1/so-lenh" "$1/goc/pipeline/logs/zalo-watchdog-alerts.log" 2>/dev/null | head -12; return 1; }
  echo "phá lớp «$2»: bộ canh báo đúng câu và gọi lệnh tắt giả"
}
kg_sua_json() { node -e 'const fs=require("fs"),f=process.argv[1],j=JSON.parse(fs.readFileSync(f,"utf8"));(new Function("j",process.argv[2]))(j);fs.writeFileSync(f,JSON.stringify(j))' "$1/nha/.openclaw/openclaw.json" "$2"; }

khoa_gui() { # $1 thư mục tạm · $2 bản trước vòng · $3 bản đã vá (cả hai đã build)
  local T="$1" loi=0 d cau MON p ds=()
  local cfg="$HOME/.openclaw/openclaw.json" bam pid
  bam="$(shasum -a 256 "$cfg" | cut -c1-64)"; pid="$(/bin/launchctl list | awk '/ai.openclaw.gateway$/ {print $1}')"
  [ -n "$pid" ] && [ -n "$bam" ] || { echo "không đọc được PID gateway hay tệp cấu hình thật"; return 1; }
  mkdir -p "$T/rao" && hp_chung_rao "$T/rao" || { echo "VHZ3-AC-5 rào hỏng, không chạy bộ canh"; return 1; }

  node "$HP_DAY/kiem-va.mjs" "$2" "$3" || loi=1
  # chiều đỏ của phép soát bản vá: thêm một dòng vào hàm gửi
  mkdir -p "$T/va-xau" && cp -Rc "$3" "$T/va-xau/ban" && perl -0pi -e 's/(export async function sendZaloTextMessage\([\s\S]*?\{\n)/$1  void 0;\n/' "$T/va-xau/ban/extensions/zalouser/src/zalo-js.ts"
  cau="$(node "$HP_DAY/kiem-va.mjs" "$2" "$T/va-xau/ban")" && { echo "VHZ3-AC-5 phép soát mù: thêm dòng vào hàm gửi mà vẫn xanh"; loi=1; }
  grep -q "VHZ3-AC-5 bản vá chạm mã gửi tin: .*sendZaloTextMessage" <<< "$cau" || { echo "VHZ3-AC-5 phép soát đỏ sai câu: $cau"; loi=1; }

  for d in cu moi chi-doc may-tra-loi nhac-ten mat-dau; do
    kg_dung_nha "$T/$d" "$([ "$d" = cu ] && echo "$2" || echo "$3")" || { echo "không dựng được nhà giả $d"; return 1; }
  done
  echo 'await api.sendMessage("x");' >> "$T/chi-doc/goc/collector/openclaw/handler.js"
  kg_sua_json "$T/may-tra-loi" 'j.bindings=[{agentId:"main",match:{channel:"zalouser"}}]'
  kg_sua_json "$T/nhac-ten" 'j.channels.zalouser.groups["nhom-gia"].requireMention=false'
  MON=("$T"/mat-dau/nha/.openclaw/extensions/zalouser/dist/.setup/monitor-*.mjs)
  perl -pi -e 's/SuppressMessageReceivedHooks/DauDaMat/g' "${MON[0]}"
  for d in cu moi chi-doc may-tra-loi nhac-ten mat-dau; do kg_canh "$T/$d" & ds+=($!); done
  for p in "${ds[@]}"; do wait "$p" || return 1; done
  kg_ok "$T/cu" "bản trước vòng" || loi=1
  kg_ok "$T/moi" "bản đã vá" || loi=1
  kg_do "$T/chi-doc" "chỉ đọc" "handler oneinvest-zalo-pipe chứa API gửi tin" || loi=1
  kg_do "$T/may-tra-loi" "không gắn máy trả lời" "bindings có 1 entry" || loi=1
  kg_do "$T/nhac-ten" "nhóm phải nhắc tên" "requireMention phải true" || loi=1
  kg_do "$T/mat-dau" "dấu chặn nhóm trong monitor" "SuppressMessageReceivedHooks BIẾN MẤT" || loi=1
  node "$HP_DAY/bay-lop.mjs" "$HP_KHO" "$T/moi/goc" "$T/moi/log-ngay" || loi=1

  [ "$(shasum -a 256 "$cfg" | cut -c1-64)" = "$bam" ] || { echo "tệp cấu hình gateway thật đổi trong lúc đo"; loi=1; }
  [ "$(/bin/launchctl list | awk '/ai.openclaw.gateway$/ {print $1}')" = "$pid" ] || { echo "PID gateway thật đổi trong lúc đo"; loi=1; }
  [ "$loi" = 0 ] || return 1
  echo "gateway thật không đổi: cùng PID, cùng băm cấu hình"
  echo "VHZ3-AC-5 đạt: 7 lớp"
}
