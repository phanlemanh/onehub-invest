#!/bin/bash
# chay.sh (VHZ3) — phép đo của hồ sơ va-goc-bo-hen-khoi-dong-lai. Dùng: chay.sh <tu-noi-lai>
# Không chạm gateway thật, không gọi mạng, không chạm DB. HP_BAN_VA=<tệp> thay tệp vá thứ hai; HP_BAN_VA=khong đo riêng bản trước vòng (phải đỏ).
# HP_GIU=1 giữ thư mục tạm để soi.
set -u
. "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/dung.sh"
CHE_DO="${1:-}"
case "$CHE_DO" in
  tu-noi-lai) ;;
  *) echo "chế độ chưa có: «$CHE_DO»"; exit 2;;
esac
TAM="$(tam_that vhz3)" || exit 1
don() { [ "${HP_GIU:-}" = 1 ] && echo "giữ $TAM" || rm -rf "$TAM"; }
trap don EXIT
VA="${HP_BAN_VA:-$HP_TEP_VA}"

mot_ban() { # $1 tên bản · $2 tệp vá · $3 1 nếu là bản trước vòng
  hp_dung "$TAM/$1" "$2" && mkdir -p "$TAM/$1/.nha-gia" && hp_vitest "$TAM/$1" "$CHE_DO" "$TAM/$1.json" "$TAM/$1.jsonl" "$3"
}
mot_ban truoc khong 1 > "$TAM/truoc.out" 2>&1 & P1=$!
if [ "$VA" != khong ]; then mot_ban sau "$VA" 0 > "$TAM/sau.out" 2>&1 & P2=$!; fi
wait $P1 || { echo "VHZ3 khung hỏng ở bản trước vòng:"; cat "$TAM/truoc.out"; exit 1; }
if [ "$VA" != khong ]; then wait $P2 || { echo "VHZ3 khung hỏng ở bản đã vá:"; cat "$TAM/sau.out"; exit 1; }; fi
node "$HP_DAY/dem.mjs" "$CHE_DO" "$TAM" "$VA"
