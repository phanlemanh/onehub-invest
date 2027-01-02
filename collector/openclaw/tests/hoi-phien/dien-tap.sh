#!/bin/bash
# dien-tap.sh (VHZ3-AC-6) — cài bản mới rồi lùi về bản sao lưu, ở chỗ cài thử trong thư mục tạm. Gọi qua chay.sh dien-tap.
# Bản «đang cài» là bản dựng chỉ có mã album, đúng như máy thật hôm nay. Không bật gateway nào, không đụng ~/.openclaw thật.
. "$HP_DAY/trang-thai.sh"
dt_dau() { # $1 thư mục dist: bản mới còn đủ phần đã cài từ trước
  local mon=("$1"/.setup/monitor-*.mjs)
  grep -q albumMeta "${mon[0]}" && grep -rq "albumMeta" "$1"/.setup/zalo-js-*.mjs || { echo "VHZ3-AC-6 mất mã album"; return 1; }
  grep -q pluginHooks "${mon[0]}" && grep -q SuppressMessageReceivedHooks "${mon[0]}" || { echo "VHZ3-AC-6 mất cờ hook trong monitor"; return 1; }
}
dt_nhap_ngoai() { grep -rhoE "(from|import) ?\(?[\"']@openclaw/[^\"']+" "$1"; }
dt_tep_ap() { # $1 thư mục tạm · $2 bản chỉ có mã album · $3 bản đã vá (cả hai đã build) · $4 tệp vá: chạy ĐÚNG ba tệp lệnh của hồ sơ áp trên bản chép, openclaw và launchctl giả
  local T="$1/ap" kho p3; kho="$(cd "$HP_DAY/../../../.." && pwd)"
  local ho="${HP_HO_SO:-$kho/_acceptance/va-goc-bo-hen-khoi-dong-lai}" loi=0 bak p1 p2 c k bam
  mkdir -p "$T/bin" "$T/kho/collector" "$T/dung" "$T/lech" || return 1
  for c in openclaw launchctl; do printf '#!/bin/bash\necho "%s $*" >> "%s/goi"\n' "$c" "$T" > "$T/bin/$c" && chmod +x "$T/bin/$c" || return 1; done
  cp -R "$2/extensions/zalouser/dist" "$T/dung/dist" && cp -R "$2/extensions/zalouser/dist" "$T/lech/dist" && cp -R "$2/extensions/zalouser/dist" "$T/dau" || return 1
  echo "// dòng lạ" >> "$T/lech/dist/index.js"; cp -R "$T/lech/dist" "$T/lech-dau"
  # kho tạm đứng ở main với đúng tệp vá đang đo: cai.sh chỉ nhận bản đã gộp
  k=(git -C "$T/kho" -c user.name=thu -c user.email=thu@vhz3.invalid -c core.hooksPath=/dev/null)
  cp -R "$kho/collector/openclaw" "$T/kho/collector/openclaw" && cp "$4" "$T/kho/collector/openclaw/hoi-phien-s03-extension.patch" || return 1
  mkdir -p "$T/kho/_acceptance/va-goc-bo-hen-khoi-dong-lai" && cp "$ho"/*.sh "$T/kho/_acceptance/va-goc-bo-hen-khoi-dong-lai/" || return 1
  env -u GIT_DIR -u GIT_WORK_TREE git init -q -b main "$T/kho" && "${k[@]}" add -A && "${k[@]}" commit -q -m thu || { echo "không dựng được kho tạm"; return 1; }
  bam="$(shasum -a 256 "$4" | cut -d' ' -f1)"
  dt_chay() { KHO="$T/kho" CHO="$1" MAS3_TMP_GOC="$T" PATH="$T/bin:$PATH" bash "${@:2}"; }
  dt_dung0() { # $1 tên ca · $2 câu phải có · $3… đối số của cai.sh: phải dừng ở bước 0, chưa đụng dist
    dt_chay "$T/dung" "$ho/cai.sh" "${@:3}" > "$T/dung0.out" 2>&1 && { echo "VHZ3-AC-6 $1 mà cai.sh vẫn chạy"; loi=1; }
    grep -q "^DỪNG 0: .*$2" "$T/dung0.out" && [ "$(ls "$T/dung")" = dist ] || { echo "VHZ3-AC-6 $1: cai.sh dừng sai chỗ: $(tail -1 "$T/dung0.out")"; loi=1; }
  }
  dt_dung0 "thiếu băm của lời giao" "thiếu"
  dt_dung0 "băm khác lời giao" "khác tệp vá" 0000
  "${k[@]}" checkout -q -b viec-do; dt_dung0 "kho không đứng ở main" "không đứng ở main" "$bam"; "${k[@]}" checkout -q main
  echo x >> "$T/kho/collector/openclaw/hoi-phien-s03-extension.patch"; dt_dung0 "tệp vá sửa dở" "sửa dở" "$bam"; "${k[@]}" checkout -q -- .
  dt_kiem_truoc "$T" "$ho" || loi=1
  dt_chay "$T/dung" "$ho/cai.sh" "$bam" > "$T/cai.out" 2>&1 & p1=$!
  dt_chay "$T/lech" "$ho/cai.sh" "$bam" > "$T/lech.out" 2>&1 & p2=$!
  # lệnh openclaw hỏng SAU khi đã thay dist: script phải nói dist đã đổi và cách lùi
  mkdir -p "$T/bin-hong" "$T/nua" && cp -R "$2/extensions/zalouser/dist" "$T/nua/dist" && printf '#!/bin/bash\nexit 3\n' > "$T/bin-hong/openclaw" && chmod +x "$T/bin-hong/openclaw" || return 1
  KHO="$T/kho" CHO="$T/nua" MAS3_TMP_GOC="$T" PATH="$T/bin-hong:$PATH" bash "$ho/cai.sh" "$bam" > "$T/nua.out" 2>&1 & p3=$!
  wait $p2 && { echo "VHZ3-AC-6 bản đang chạy lệch nền mà cai.sh vẫn cài"; loi=1; }
  grep -q "^DỪNG 1.2" "$T/lech.out" && [ "$(ls "$T/lech")" = dist ] && diff -r "$T/lech/dist" "$T/lech-dau" > /dev/null || { echo "VHZ3-AC-6 lệch nền: cai.sh dừng sai chỗ hay đã đụng dist: $(tail -1 "$T/lech.out")"; loi=1; }
  grep -q "HỎNG SAU BƯỚC 1.5" "$T/lech.out" && { echo "VHZ3-AC-6 cai.sh dừng trước khi thay dist mà báo đã đổi"; loi=1; }
  wait $p3; [ $? = 3 ] || { echo "VHZ3-AC-6 openclaw hỏng mã 3 sau khi thay dist mà cai.sh không thoát 3"; loi=1; }
  bak="$(sed -n 's/^BAK=//p' "$T/nua.out")"
  [ -n "$bak" ] && tail -1 "$T/nua.out" | grep -qF "dist có thể ĐÃ ĐỔI. KHÔNG khởi động lại gateway. Lùi ngay: bash '$T/kho/_acceptance/va-goc-bo-hen-khoi-dong-lai/lui.sh' '$bak'" || { echo "VHZ3-AC-6 cai.sh hỏng sau khi thay dist mà không nói: $(tail -1 "$T/nua.out")"; loi=1; }
  # lùi hỏng giữa chừng (openclaw vẫn hỏng) thì phải nói; rồi chạy ĐÚNG dòng lệnh cai.sh đã in, đứng ở thư mục khác, thì phải về bản đầu
  CHO="$T/nua" PATH="$T/bin-hong:$PATH" bash "$ho/lui.sh" "$bak" > "$T/lui-hong.out" 2>&1; c=$?
  [ "$c" = 3 ] && tail -1 "$T/lui-hong.out" | grep -qF "HỎNG GIỮA LÚC LÙI (mã 3)" || { echo "VHZ3-AC-6 lui.sh hỏng giữa chừng mà không nói (mã $c): $(tail -1 "$T/lui-hong.out")"; loi=1; }
  rm -rf "$T/nua/dist"; c="$(sed -n 's/.*Lùi ngay: //p' "$T/nua.out")"
  ( cd / && CHO="$T/nua" PATH="$T/bin:$PATH" bash -c "$c" ) > "$T/lui-in.out" 2>&1 && diff -r "$T/nua/dist" "$T/dau" > /dev/null || { echo "VHZ3-AC-6 dòng lệnh lùi mà cai.sh in ra không lùi được: $(tail -1 "$T/lui-in.out")"; loi=1; }
  grep -q "HỎNG GIỮA LÚC LÙI" "$T/lui-in.out" && { echo "VHZ3-AC-6 lui.sh lùi được mà vẫn báo hỏng"; loi=1; }
  wait $p1 || { echo "VHZ3-AC-6 cai.sh hỏng: $(tail -2 "$T/cai.out")"; return 1; }
  grep -q "HỎNG SAU BƯỚC 1.5" "$T/cai.out" && { echo "VHZ3-AC-6 cai.sh cài được mà vẫn báo hỏng"; loi=1; }
  dt_dau "$T/dung/dist" || loi=1
  node "$HP_DAY/so-dist.mjs" "$T/dung/dist" "$3/extensions/zalouser/dist" > /dev/null || { echo "VHZ3-AC-6 cai.sh chạy xong mà dist chưa phải bản mới"; loi=1; }
  bak="$(sed -n 's/^BAK=//p' "$T/cai.out")"
  cp -R "$T/dung/dist" "$T/moi"
  dt_chay "$T/dung" "$ho/lui.sh" > "$T/lui-thieu.out" 2>&1 && { echo "VHZ3-AC-6 lui.sh không có bản sao lưu mà vẫn chạy"; loi=1; }
  diff -r "$T/dung/dist" "$T/moi" > /dev/null || { echo "VHZ3-AC-6 lui.sh từ chối mà đã đụng dist"; loi=1; }
  dt_chay "$T/dung" "$ho/lui.sh" "$bak" > "$T/lui.out" 2>&1 && diff -r "$T/dung/dist" "$T/dau" > /dev/null || { echo "VHZ3-AC-6 lui.sh lùi rồi mà khác bản đầu: $(tail -1 "$T/lui.out")"; loi=1; }
  grep -qE "^launchctl|gateway (restart|stop|start)" "$T/goi" && { echo "VHZ3-AC-6 tệp lệnh tự khởi động lại gateway"; loi=1; }
  [ "$(grep -c "^openclaw config validate" "$T/goi")" = 3 ] || { echo "VHZ3-AC-6 thiếu bước kiểm cấu hình sau cài hay sau lùi"; loi=1; }
  [ "$loi" = 0 ] && echo "ba tệp lệnh của hồ sơ áp: chỉ cài bản đã gộp đúng băm; cài được, lùi về đúng bản đầu; lệch nền, thiếu bản sao lưu hay còn lượt agent thì dừng, chưa đụng gì"
}
dt_kiem_truoc() { # $1 thư mục tạm · $2 thư mục hồ sơ áp: kiem-truoc.sh chỉ cho qua khi mọi điều kiện trừ điều 6 đều đạt. Ma trận dùng đầu ra giả, mỗi điều kiện một ca; rồi một ca chạy tien-kiem.mjs thật trên cây trống để chứng hai bên đọc cùng một khuôn.
  local T="$1" loi=0 ca muon i d
  for ca in 6:0 1:1 2:1 3:1 4:1 5:1 7:1 8:1 thieu:1; do
    muon="${ca#*:}"; ca="${ca%:*}"
    { for i in 1 2 3 4 5 6 7 8; do [ "$ca" = thieu ] && [ $i = 3 ] && continue; d="ok  "; { [ "$i" = "$ca" ] || [ $i = 6 ]; } && d="ĐỎ  "; echo "$d E7 $i. điều $i"; done; echo "MAS3_CFG_SHA=x"; } > "$T/tk-$ca.txt"
    echo "import { readFileSync } from 'node:fs'; process.stdout.write(readFileSync('$T/tk-$ca.txt', 'utf8')); process.exit(1);" > "$T/tk-$ca.mjs"
    KHO="$T/kho" TIEN_KIEM="$T/tk-$ca.mjs" bash "$2/kiem-truoc.sh" > "$T/tk-$ca.out" 2>&1; d=$?
    [ "$d" = "$muon" ] || { echo "VHZ3-AC-6 kiem-truoc.sh ca $ca thoát $d, cần $muon: $(tail -1 "$T/tk-$ca.out")"; loi=1; }
    # điều đỏ phải được gọi tên trong phần «Còn đỏ», không chỉ thoát khác 0
    case "$ca" in 6|thieu) ;; *) sed -n '/^DỪNG 0: KHÔNG cài/,$p' "$T/tk-$ca.out" | grep -q "^ĐỎ   E7 $ca\." || { echo "VHZ3-AC-6 kiem-truoc.sh không gọi tên điều $ca đang đỏ"; loi=1; };; esac
  done
  # tien-kiem.mjs THẬT: gateway.log trống nên điều 7 đạt, mọi điều khác thiếu nên đỏ. kiem-truoc.sh phải đọc đủ tám, miễn đúng điều 6.
  mkdir -p "$T/tk-trong" && : > "$T/tk-trong/gateway.log"
  KHO="$T/kho" MAS3_OC_DIR="$T/tk-trong/oc" MAS3_SRC="$T/tk-trong/src" MAS3_WD_SCRIPT="$T/tk-trong/w.sh" MAS3_WD_LOG="$T/tk-trong/w.log" MAS3_GW_LOG="$T/tk-trong/gateway.log" \
    MAS3_DIST_GOC="$T/tk-trong/dist" MAS3_CFG_SHA= MAS3_TR_MOC= MAS3_TR_MOC_LUC= bash "$2/kiem-truoc.sh" > "$T/tk-that.out" 2>&1; d=$?
  d="$d $(grep -c "^ok   E7 7\." "$T/tk-that.out") $(sed -n '/^DỪNG 0: KHÔNG cài/,$p' "$T/tk-that.out" | sed -n 's/^ĐỎ   E7 \([0-9]\)\..*/\1/p' | tr -d '\n')"
  [ "$d" = "1 1 123458" ] || { echo "VHZ3-AC-6 kiem-truoc.sh đọc sai đầu ra của tien-kiem.mjs thật: «$d», cần «1 1 123458»: $(tail -2 "$T/tk-that.out")"; loi=1; }
  return $loi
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
  # đối chứng dương cho mẫu tìm: cấy một lời nhập vào bản chép thì phải thấy
  echo 'import { x } from "@openclaw/thu";' > "$T/cay.mjs"; dt_nhap_ngoai "$T/cay.mjs" > /dev/null || { echo "phép đo mù: không thấy lời nhập @openclaw đã cấy"; loi=1; }
  dt_nhap_ngoai "$C/dist" && { echo "VHZ3-AC-6 bản cài nhập gói @openclaw ra ngoài"; loi=1; }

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

  dt_tep_ap "$T" "$cu" "$moi" "$va" || loi=1

  # đối chứng dương: chạy một lệnh gateway thật trong chỗ cài thử; nhật ký của CHÍNH nó phải bị cùng mẫu tìm bắt được
  tt_goi "$T/nha" channels status --timeout 1000 > "$T/log-thu.out" 2>&1
  n="$(cat "$T/log-thu.out" "$T"/nha/log/*.log 2>/dev/null | grep -cF -e "$1" -e gai-ho-so)"
  [ "$n" -gt 0 ] || { echo "phép đo mù: đầu ra của lượt thử không mang dấu nào để tìm: $(tail -2 "$T/log-thu.out")"; loi=1; }

  [ "$(/bin/launchctl list | awk '/ai.openclaw.gateway$/ {print $1}')" = "$pid" ] || { echo "PID gateway thật đổi trong lúc đo"; loi=1; }
  n="$({ tail -n +"$((dong + 1))" "$log"; cat /tmp/openclaw/*.log 2>/dev/null; } | grep -cF -e "$1" -e gai-ho-so)" # đường thư mục tạm, hoặc tên hồ sơ giả mà mọi chỗ cài thử đều mang
  [ "$n" = 0 ] || { echo "nhật ký thật có $n dòng của lượt thử"; loi=1; }
  [ "$loi" = 0 ] || return 1
  echo "chiều đỏ: tệp vá hỏng dừng ở bước dựng; bỏ mã album thì đỏ đúng câu"
  echo "gateway thật không đổi: cùng PID, nhật ký thật 0 dòng của lượt thử"
  echo "VHZ3-AC-6 đạt"
}
