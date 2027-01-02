#!/usr/bin/env bash
# test-truoc-vong.sh — ZC40-AC-4: ba tệp test cũ lấy nguyên từ sha trước vòng, chạy trên mã của vòng; số ca phải bằng số ca ở sha trước. Một
# tệp đọc DB nên cần cụm dùng một lần. Ba cây chạy cùng lúc: trước vòng, của vòng, bản phá bỏ dấu dừng ngày (phải đỏ).
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
[ "${1:-}" = "--trong" ] || exec bash db/db-thu.sh oneinvest_suite_zc40_cu --chay-trong bash "$0" --trong
TRUOC=9ea91f1cd
TEP=(pipeline/scripts/thu-so-s06.test.mjs pipeline/scripts/thu-so-s06-viec.test.mjs scripts/thu-so-s06-run.test.mjs)
TAM="$(cd "$(mktemp -d "${TMPDIR:-/tmp}/zc40-cu.XXXXXX")" && pwd -P)"; trap 'rm -rf "$TAM"' EXIT
dung() { # tên, sha
  mkdir -p "$TAM/$1" && git archive "$2" pipeline scripts collector db docs/ops package.json 2>/dev/null | tar -x -C "$TAM/$1" ||
    { git archive "$2" pipeline scripts collector db docs/ops | tar -x -C "$TAM/$1"; } || exit 2
  for m in pipeline collector; do ln -s "$PWD/$m/node_modules" "$TAM/$1/$m/node_modules"; done
  git archive "$TRUOC" "${TEP[@]}" | tar -x -C "$TAM/$1"
}
dung truoc "$TRUOC"; dung vong HEAD; dung pha HEAD
W="$TAM/pha/scripts/thu-so-s06-run.sh"; A="    DA_GHI=1"
[ "$(grep -cF "$A" "$W")" = 1 ] || { echo "bản phá: không thấy đúng một chỗ nhận là đã ghi dấu" >&2; exit 2; }
A="$A" node -e 'const fs=require("fs"),f=process.argv[1];fs.writeFileSync(f,fs.readFileSync(f,"utf8").replace(process.env.A,()=>`    rm -f "$MARK"; DA_GHI=1`))' "$W"
chay() { # tên cây, tệp… → <cây>.<k>
  local t="$1" k="$2"; shift 2; mkdir -p "$TAM/$t.$k.tmp"
  (cd "$TAM/$t" && env -u S06_WEB_BASE -u S06_GOC HOME="$TAM/$t.$k.tmp" TMPDIR="$TAM/$t.$k.tmp" node --test --test-reporter=tap "$@") > "$TAM/$t.$k" 2>&1; echo "MA $?" >> "$TAM/$t.$k"
}
for t in truoc vong; do for k in 0 1 2; do chay $t $k "${TEP[$k]}" & done; done
chay pha 2 "${TEP[2]}" &
wait
so() { awk -v k="# $2" '$1" "$2==k {s+=$3} END {print s+0}' "$TAM/$1".[0-2]; }
for t in truoc vong; do
  echo "$t: $(so $t tests) ca · đạt $(so $t pass) · đỏ $(so $t fail) · bỏ qua $(so $t skipped)"
  if [ "$(so $t fail)$(so $t skipped)$(so $t cancelled)$(so $t todo)" != 0000 ] || [ "$(grep -hc '^MA 0$' "$TAM/$t".[0-2] | sort -u)" != 1 ]; then
    grep -hE '^ *not ok|error:|MA [1-9]' "$TAM/$t".[0-2] | head -30; echo "ZC40-AC-4 bộ test cũ đỏ trên cây «$t»"; exit 1
  fi
done
[ "$(so vong tests)" -gt 100 ] && [ "$(so truoc tests)" = "$(so vong tests)" ] || { echo "ZC40-AC-4 số ca lệch: trước $(so truoc tests), của vòng $(so vong tests)"; exit 1; }
grep -qF ': phải ghi dấu' "$TAM/pha.2" || { echo "ZC40-AC-4 chiều đỏ lọt: bỏ dấu dừng ngày mà bộ test cũ không gọi tên dấu" >&2; exit 1; }
echo "chiều đỏ: bỏ dấu dừng ngày thì bộ test cũ đỏ $(grep -cE '^ *not ok' "$TAM/pha.2") dòng"
echo "ZC40-AC-4 bộ test cũ đạt: $(so vong tests) ca"
