#!/bin/bash
# trang-thai.sh (VHZ3-AC-3, nửa sau) — bản gateway ĐANG DÙNG nạp plugin mới trong HOME giả, trong rào: lệnh trạng thái dạng JSON vẫn đọc được,
# dạng chữ cho bộ canh và nhịp 15 phút cùng kết luận như bản trước vòng. Gọi qua chay.sh nhat-ky.
# Không có gateway giả nào chạy, nên lệnh trả lời theo cấu hình. Khi ấy chỉ «channels status» dạng chữ hỏi phiên ngay trong tiến trình lệnh.
. "$HP_DAY/rao.sh"
HP_KHO="$(cd "$HP_DAY/../../../.." && pwd -P)"
HP_RUNTIME="$HOME/.openclaw/runtime/current"
tt_nha() { # $1 nhà giả · $2 bản dựng (đã build)
  local c="$1/.openclaw/extensions/zalouser" p src
  src="$(cd "${OPENCLAW_SRC:-$HOME/dev/openclaw}" && pwd -P)"
  mkdir -p "$c/node_modules" "$1/log" "$1/tam" && cp -R "$2/extensions/zalouser/dist" "$c/dist" && cp "$2/extensions/zalouser/openclaw.plugin.json" "$2/extensions/zalouser/package.json" "$c/" || return 1
  ln -s "$HP_RUNTIME/lib/node_modules/openclaw" "$c/node_modules/openclaw"
  for p in zod typebox zca-js; do ln -s "$src/extensions/zalouser/node_modules/$p" "$c/node_modules/$p" || return 1; done
  cat > "$1/.openclaw/openclaw.json" <<J
{ "bindings": [], "gateway": { "mode": "local", "port": 1, "auth": { "mode": "token", "token": "gia" } },
  "plugins": { "allow": ["zalouser"], "entries": { "zalouser": { "enabled": true } } },
  "channels": { "zalouser": { "enabled": true, "profile": "gai-ho-so", "groupPolicy": "allowlist", "groups": {} } }, "logging": { "file": "$1/log/openclaw.log" } }
J
}
tt_goi() { # $1 nhà giả · $2… lệnh openclaw
  local h="$1"; shift
  (cd "$h/tam" && hp_rao "$h" /usr/bin/env -i PATH=/usr/bin:/bin:/usr/sbin:/sbin HOME="$h" TMPDIR="$h/tam" OPENCLAW_STATE_DIR="$h/.openclaw" \
    OPENCLAW_CONFIG_PATH="$h/.openclaw/openclaw.json" "$HOME/.openclaw/bin/openclaw" "$@")
}
tt_ket_luan() { # $1 tiền tố tệp ra: kết luận của bộ canh và của nhịp 15 phút, bằng đúng hàm và đúng phép đếm của chúng
  local c tong len
  . "$HP_KHO/scripts/lib/s03-song.sh"
  song_c_notlinked "$(cat "$1-status.out")" "$1-co" "$1-canh-bao" > /dev/null 2>&1 && c="mất nối" || c="không báo"
  tong=$(cat "$1-channels.out" "$1-channels.err" | grep -c "Zalo Personal"); len=$(cat "$1-channels.out" "$1-channels.err" | grep "Zalo Personal" | grep -cw connected)
  echo "bộ canh: $c; nhịp 15 phút: $len/$tong tài khoản nối"
}
trang_thai() { # $1 thư mục tạm · $2 bản trước vòng · $3 bản đã vá (cả hai đã build)
  local T="$1/tt" cu="$2" moi="$3" b ban ten p ds=() loi=0 a z n
  mkdir -p "$T/rao" && hp_chung_rao "$T/rao" || return 1
  for b in truoc sau; do
    [ "$b" = truoc ] && ban="$cu" || ban="$moi"
    for ten in status channels json-status json-channels json-capabilities; do
      tt_nha "$T/nha-$b-$ten" "$ban" || { echo "không dựng được nhà giả $b $ten"; return 1; }
      case "$ten" in
        status) set -- status;; channels) set -- channels status;; json-status) set -- status --json;;
        json-channels) set -- channels status --json;; json-capabilities) set -- channels capabilities --json;;
      esac
      # --timeout chỉ rút ngắn lúc chờ một gateway không có
      tt_goi "$T/nha-$b-$ten" "$@" --timeout 1000 > "$T/$b-$ten.out" 2> "$T/$b-$ten.err" & ds+=($!)
    done
  done
  for p in "${ds[@]}"; do wait "$p"; done
  for b in truoc sau; do # lệnh dạng chữ phải in ra thật: tệp rỗng cũng cho «không báo»
    grep -q "OpenClaw status" "$T/$b-status.out" && grep -q "Zalo Personal" "$T/$b-status.out" || { echo "VHZ3 khung: lệnh trạng thái dạng chữ không in kênh: $b"; tail -2 "$T/$b-status.err"; loi=1; }
  done
  for b in truoc sau; do for ten in json-status json-channels json-capabilities; do
    node -e 'JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"))' "$T/$b-$ten.out" 2>/dev/null || { echo "VHZ3-AC-3 lệnh trạng thái dạng JSON không đọc được: $b $ten"; loi=1; }
  done; done
  grep -q '"Zalo Personal"' "$T/sau-json-capabilities.out" || { echo "VHZ3 khung: lệnh JSON không thấy plugin"; loi=1; }
  # đối chứng dương: dòng mới có ra thật trong tiến trình lệnh, ở luồng lỗi, không ở luồng ra
  n="$(grep -c "phiên S03: " "$T/sau-channels.err")"
  [ "$n" = 1 ] || { echo "VHZ3 khung: lệnh trạng thái dạng chữ có $n dòng phiên ở luồng lỗi, cần 1"; tail -3 "$T/sau-channels.err"; loi=1; }
  grep -l "phiên S03" "$T"/*.out "$T"/truoc-*.err && { echo "VHZ3-AC-3 dòng phiên lẫn vào luồng ra"; loi=1; }
  # ba lệnh JSON trả lời theo cấu hình, không hỏi phiên: nói ra, để không ai đọc «JSON đọc được» thành «đã thử dòng phiên trong lệnh JSON»
  echo "lệnh JSON: $(cat "$T"/sau-json-*.err | grep -c "phiên S03: ") dòng phiên sinh ra trong ba lệnh"
  # đối chứng dương cho phép đọc của bộ canh: thêm câu «not linked» vào đúng đầu ra ấy thì phải thành «mất nối»
  { cat "$T/sau-status.out"; echo "zalouser default: not linked"; } > "$T/chung-status.out"; cp "$T/sau-channels.out" "$T/chung-channels.out"; : > "$T/chung-channels.err"
  grep -q "bộ canh: mất nối" <<< "$(tt_ket_luan "$T/chung")" || { echo "VHZ3 khung: phép đọc của bộ canh không nhận ra «not linked»"; loi=1; }
  # đối chứng dương cho phép đếm của nhịp 15 phút: đổi đúng dòng kênh ấy thành đang nối thì phải ra 1/1, thành mất nối («disconnected» chứa «connected») thì 0/1
  local dong; dong="$(cat "$T/sau-channels.out" "$T/sau-channels.err" | grep -m1 "Zalo Personal")"
  for n in connected:1/1 disconnected:0/1; do
    echo "$dong, ${n%:*}" > "$T/dem-channels.out"; : > "$T/dem-channels.err"; cp "$T/sau-status.out" "$T/dem-status.out"
    grep -q "nhịp 15 phút: ${n#*:} " <<< "$(tt_ket_luan "$T/dem")" || { echo "VHZ3 khung: phép đếm nhịp 15 phút đọc sai «${n%:*}»: $(tt_ket_luan "$T/dem")"; loi=1; }
  done
  # phép đếm chép tay ở tt_ket_luan phải đúng câu lệnh trong script nhịp thật
  [ "$(grep -cF -e 'grep -c "Zalo Personal"' -e 'grep "Zalo Personal" | grep -cw connected' "$HP_KHO"/collector/scripts/*-heartbeat.sh)" = 2 ] || { echo "VHZ3 khung: script nhịp 15 phút đã đổi phép đếm, sửa tt_ket_luan theo"; loi=1; }
  a="$(tt_ket_luan "$T/truoc")"; z="$(tt_ket_luan "$T/sau")"
  echo "bản trước vòng — $a"; echo "bản đã vá — $z"
  [ "$a" = "$z" ] && grep -q "0/1" <<< "$a" || { echo "VHZ3-AC-3 bộ canh hay nhịp 15 phút kết luận khác bản trước vòng"; loi=1; }
  return $loi
}
