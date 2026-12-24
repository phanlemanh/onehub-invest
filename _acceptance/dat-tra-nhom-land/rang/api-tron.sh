#!/usr/bin/env bash
# PB44 dat-tra-nhom-land — typecheck và TRỌN test data-api, chia bốn nhóm song song, mỗi nhóm một DB riêng của lượt (tuần tự một nhóm: 74 phút trên M5).
# Nhóm 1 gồm mọi tệp ghi vào cây mã, quét cây mã hay tự tạo DB: chúng chạy tuần tự với nhau nên không thấy tệp tạm của nhau. Tệp còn lại, kể cả
# tệp thêm về sau, chia đều ba nhóm kia. `--chia`: chỉ in cách chia, không chạy.
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../../.."
T="node --import tsx --test --test-reporter=spec --test-concurrency=1"
MOT=$(cd data-api && /usr/bin/grep -lE "writeFileSync\(|readdirSync\(|CREATE DATABASE|CREATE ROLE" test/*.test.ts; echo test/ten-vnre.test.ts)
MOT=$(echo "$MOT" | sort -u)
CON=$(cd data-api && ls test/*.test.ts | /usr/bin/grep -vxF "$MOT")
nhom() { if [ "$1" = 1 ]; then echo "$MOT"; else echo "$CON" | awk -v n="$1" '(NR - 1) % 3 == n - 2'; fi | tr '\n' ' '; }
tong=$(cd data-api && ls test/*.test.ts | wc -l | tr -d ' '); chia=$(for i in 1 2 3 4; do nhom $i; done | wc -w | tr -d ' ')
[ "$tong" = "$chia" ] || { echo "PB44 chia nhóm sót tệp test: $chia/$tong"; exit 1; }
if [ "${1:-}" = "--chia" ]; then for i in 1 2 3 4; do echo "$i: $(nhom $i)"; done; exit 0; fi
(cd data-api && npm run typecheck) || exit 1
L=$(mktemp -d); trap 'rm -rf "$L"' EXIT
for i in 1 2 3 4; do
  ( t0=$SECONDS; bash db/db-thu.sh "oneinvest_suite_pb44_tron$i" --chay sh -c "cd data-api && $T $(nhom $i)" >"$L/$i" 2>&1; echo "$? $((SECONDS - t0))" >"$L/$i.ma" ) &
done; wait
r=0; dat=0
for i in 1 2 3 4; do
  read -r ma s <"$L/$i.ma"; p=$(sed -nE 's/^ℹ pass ([0-9]+)$/\1/p' "$L/$i" | tail -1); dat=$((dat + ${p:-0}))
  echo "nhóm $i: mã $ma, $s s, đạt ${p:-0}, $(/usr/bin/grep -E '^ℹ (fail|skipped) ' "$L/$i" | tr -d 'ℹ' | tr '\n' ' ')"
  if [ "$ma" != 0 ] || [ "${p:-0}" = 0 ]; then r=1; /usr/bin/grep -E "^ *✖" "$L/$i" | head -20; tail -60 "$L/$i"; fi
done
echo "test data-api: $tong tệp, $dat ca đạt"
exit $r
