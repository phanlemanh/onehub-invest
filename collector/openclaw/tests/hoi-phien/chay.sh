#!/bin/bash
# chay.sh (VHZ3) — phép đo của hồ sơ va-goc-bo-hen-khoi-dong-lai. Dùng: chay.sh <tu-noi-lai|mat-phien|nhat-ky|cho-khac|khoa-gui|dien-tap>
# Không chạm gateway thật, không gọi mạng, không chạm DB. HP_BAN_VA=<tệp> thay tệp vá thứ hai; HP_BAN_VA=khong đo riêng bản trước vòng (phải đỏ).
# Không cài, không khởi động lại gì: khoa-gui, dien-tap và nửa sau của nhat-ky chạy mã gateway thật trong HOME giả sau rào của rao.sh.
# HP_GIU=1 giữ thư mục tạm để soi. HP_HO_SO=<thư mục> thay chỗ lấy cai.sh, lui.sh của dien-tap, để chứng phép đo bắt được bản hỏng.
set -u
. "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/dung.sh"
CHE_DO="${1:-}"
PHA_MA="" # bản phá sửa chính mã plugin (pha-ham-cu.mjs), mỗi bản một thư mục dựng riêng
PHA="" # bản phá chạy trên bản đã vá: mỗi bản hỏng đúng một chỗ, phép đo phải đỏ đúng câu
case "$CHE_DO" in
  tu-noi-lai) PHA="nuot-kho";;
  mat-phien) PHA="moi-loi-chua-ro khong-dang-nhap-lai luon-mat";;
  nhat-ky) PHA_MA="im-lang lo-cau-loi"; HP_CHU="$(bash "$HP_DAY/chu-bo-canh-do.sh")" || exit 1; export HP_CHU;;
  cho-khac) PHA_MA="chua-ro-la-con ham-cu-goi-ham-moi";;
  khoa-gui|dien-tap) ;;
  *) echo "chế độ chưa có: «$CHE_DO»"; exit 2;;
esac
unset HP_PHA
TAM="$(tam_that vhz3)" || exit 1
don() { [ "${HP_GIU:-}" = 1 ] && echo "giữ $TAM" || rm -rf "$TAM"; }
trap don EXIT
VA="${HP_BAN_VA:-$HP_TEP_VA}"

hai_ban_build() { # dựng và build cả hai bản vào $TAM/build-truoc, $TAM/build-sau
  local p1 p2
  (hp_dung "$TAM/build-truoc" khong && build_tu_patch "$TAM/build-truoc") > "$TAM/build-truoc.out" 2>&1 & p1=$!
  (hp_dung "$TAM/build-sau" "$VA" && build_tu_patch "$TAM/build-sau") > "$TAM/build-sau.out" 2>&1 & p2=$!
  wait $p1 || { echo "không build được bản trước vòng:"; tail -5 "$TAM/build-truoc.out"; return 1; }
  wait $p2 || { echo "không build được bản đã vá:"; tail -5 "$TAM/build-sau.out"; return 1; }
}
if [ "$CHE_DO" = khoa-gui ] || [ "$CHE_DO" = dien-tap ]; then
  [ "$VA" != khong ] || { echo "chế độ $CHE_DO cần tệp vá"; exit 2; }
  . "$HP_DAY/khoa-gui.sh"; . "$HP_DAY/dien-tap.sh"
  hai_ban_build || exit 1
  if [ "$CHE_DO" = khoa-gui ]; then khoa_gui "$TAM" "$TAM/build-truoc" "$TAM/build-sau"; else dien_tap "$TAM" "$TAM/build-truoc" "$TAM/build-sau" "$VA"; fi
  exit $?
fi

do_truoc() {
  hp_dung "$TAM/truoc" khong && mkdir -p "$TAM/truoc/.nha-gia" && hp_vitest "$TAM/truoc" "$CHE_DO" "$TAM/truoc.json" "$TAM/truoc.jsonl" 1 || return 1
  [ "$CHE_DO" != cho-khac ] || hp_test_plugin "$TAM/truoc" "$TAM/plugin-truoc.json"
}
do_pha_ma() { # $1 tên bản phá
  hp_dung "$TAM/pha-$1" "$VA" && mkdir -p "$TAM/pha-$1/.nha-gia" && node "$HP_DAY/pha-ham-cu.mjs" "$TAM/pha-$1" "$1" || return 1
  hp_vitest "$TAM/pha-$1" "$CHE_DO" "$TAM/pha-$1.json" "$TAM/pha-$1.jsonl" 0
}
do_sau() { # bản đã vá, rồi các bản phá trên cùng bản dựng
  hp_dung "$TAM/sau" "$VA" && mkdir -p "$TAM/sau/.nha-gia" || return 1
  local p ds=() rc=0
  hp_vitest "$TAM/sau" "$CHE_DO" "$TAM/sau.json" "$TAM/sau.jsonl" 0 & ds+=($!)
  for p in $PHA; do HP_PHA="$p" hp_vitest "$TAM/sau" "$CHE_DO" "$TAM/pha-$p.json" "$TAM/pha-$p.jsonl" 0 & ds+=($!); done
  for p in $PHA_MA; do do_pha_ma "$p" & ds+=($!); done
  [ "$CHE_DO" != cho-khac ] || { hp_test_plugin "$TAM/sau" "$TAM/plugin-sau.json" & ds+=($!); }
  for p in "${ds[@]}"; do wait "$p" || rc=1; done
  return $rc
}
do_truoc > "$TAM/truoc.out" 2>&1 & P1=$!
if [ "$VA" != khong ]; then do_sau > "$TAM/sau.out" 2>&1 & P2=$!; fi
wait $P1 || { echo "VHZ3 khung hỏng ở bản trước vòng:"; cat "$TAM/truoc.out"; exit 1; }
if [ "$VA" != khong ]; then wait $P2 || { echo "VHZ3 khung hỏng ở bản đã vá:"; cat "$TAM/sau.out"; exit 1; }; fi
node "$HP_DAY/dem.mjs" "$CHE_DO" "$TAM" "$VA" || exit 1
if [ "$CHE_DO" = nhat-ky ]; then
  . "$HP_DAY/trang-thai.sh"
  hai_ban_build && trang_thai "$TAM" "$TAM/build-truoc" "$TAM/build-sau" || exit 1
  echo "VHZ3-AC-3 đạt"
fi
