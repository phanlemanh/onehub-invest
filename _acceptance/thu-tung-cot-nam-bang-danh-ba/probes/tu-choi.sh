#!/usr/bin/env bash
# tu-choi.sh — HT109 AC-5: lệnh so từ chối khi thiếu --chay và khi mã có sửa chưa commit, không gọi mạng. Chạy trên bản chép kho ở thư mục tạm, HOME giả,
# khoá giả; fetch bị thay bằng bẫy thoát 9 nên không lời gọi nào ra khỏi máy. Đối chứng dương: mã sạch thì đi tới bẫy. Thoát 0 đạt · 1 sai, nêu ca.
# Chỉ chạy ở Mac mini, dưới khoá máy: phép thử commit bản chép một lần để có cây sạch, mà hook git-secrets của công ty trên M5 chặn commit ấy (chuỗi nối DB local
# mặc định đã có sẵn trong kho). Không né hook ở M5.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
unset SUPABASE_MGMT_TOKEN SYNC_SWAP_PASSWORD SYNC_SWAP_URL
[ "${1:-}" = trong ] || exec bash db/db-thu.sh oneinvest_suite_ht109tc --chay-trong bash "$PWD/_acceptance/thu-tung-cot-nam-bang-danh-ba/probes/tu-choi.sh" trong
GOC="$PWD"; RA="$(mktemp -d "${TMPDIR:-/tmp}/ht109-tc.XXXXXX")"; trap 'rm -rf "$RA"' EXIT; K="$RA/kho"
mkdir -p "$K" "$RA/nha/.oneinvest"; printf 'SUPABASE_MGMT_TOKEN=khoa-gia-ht109\n' > "$RA/nha/.oneinvest/cloud.env"
git ls-files -z -- . ':(exclude)_acceptance' | rsync -a --from0 --files-from=- "$GOC/" "$K/" || exit 1
for m in pipeline app; do ln -s "$(cd "$GOC/$m/node_modules" && pwd -P)" "$K/$m/node_modules"; done
printf 'node_modules\n' > "$K/.gitignore"; git -C "$K" init -q && git -C "$K" add -A && git -C "$K" -c user.name=thu -c user.email=thu@thu.test commit -qm thu || exit 1
printf 'globalThis.fetch = () => { console.error("BẪY MẠNG"); process.exit(9); };\n' > "$RA/bay.mjs"
chay() { HOME="$RA/nha" node --import "$RA/bay.mjs" "$K/pipeline/scripts/so-nam-bang-cloud.mjs" "$@" >"$RA/ra" 2>&1; MA=$?; ! /usr/bin/grep -q 'khoa-gia-ht109' "$RA/ra" || { echo "tu-choi.sh: SAI — in khoá"; exit 1; }; }
sai() { echo "tu-choi.sh: SAI — $1 (mã $MA)"; tail -15 "$RA/ra"; exit 1; }
chay; [ $MA -eq 2 ] && /usr/bin/grep -q 'dùng: node' "$RA/ra" || sai "thiếu --chay"
echo "thiếu --chay: từ chối, thoát 2"
chay --chay; [ $MA -eq 9 ] && /usr/bin/grep -q 'BẪY MẠNG' "$RA/ra" || sai "đối chứng: mã sạch phải đi tới lời gọi cloud đầu tiên"
echo "đối chứng, mã sạch: đi tới bẫy mạng"
for f in pipeline/scripts/so-nam-bang-cloud.mjs pipeline/sync-cloud.mjs pipeline/lib/so-bam-cloud.mjs; do
  printf '// sửa thử\n' >> "$K/$f"; chay --chay
  [ $MA -eq 2 ] && /usr/bin/grep -q 'có sửa chưa commit, từ chối chạy' "$RA/ra" && ! /usr/bin/grep -q 'BẪY MẠNG' "$RA/ra" || sai "sửa $f"
  git -C "$K" checkout -q -- "$f"; echo "sửa $f: từ chối, thoát 2, không gọi mạng"
done
