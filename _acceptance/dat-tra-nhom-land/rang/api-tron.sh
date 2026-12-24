#!/usr/bin/env bash
# PB44 dat-tra-nhom-land — typecheck và TRỌN test data-api, chia bốn nhóm song song, mỗi nhóm một DB riêng của lượt (tuần tự một nhóm: 74 phút trên M5).
# Nhóm 1 gồm mọi tệp ghi vào cây mã, quét cây mã hay tự tạo DB: chúng chạy tuần tự với nhau nên không thấy tệp tạm của nhau. Tệp còn lại, kể cả
# tệp thêm về sau, chia đều ba nhóm kia. `--chia`: chỉ in cách chia, không chạy.
# `--tran <giây>` (chỉ để chạy thử): hết giờ thì dừng mọi nhóm, in số ca đã qua của từng nhóm, thoát 5.
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../../.."
T="node --import tsx --test --test-reporter=spec --test-concurrency=1"
MOT=$(cd data-api && /usr/bin/grep -lE "writeFileSync\(|readdirSync\(|CREATE DATABASE|CREATE ROLE" test/*.test.ts; echo test/ten-vnre.test.ts)
MOT=$(echo "$MOT" | sort -u)
CON=$(cd data-api && ls test/*.test.ts | /usr/bin/grep -vxF "$MOT")
nhom() { if [ "$1" = 1 ]; then echo "$MOT"; else echo "$CON" | awk -v n="$1" '(NR - 1) % 3 == n - 2'; fi | tr '\n' ' '; }
tong=$(cd data-api && ls test/*.test.ts | wc -l | tr -d ' '); chia=$(for i in 1 2 3 4; do nhom $i; done | wc -w | tr -d ' ')
# Năm ca lâu nhất của một nhóm, để biết phút nằm ở đâu.
cham() { sed -nE 's/^ *[✔✖] (.*) \(([0-9.]+)ms\)$/\2 \1/p' "$L/$1" | sort -rn | awk '!t[$0]++' | head -5 | awk '{ s = $1 / 1000; $1 = ""; printf "    %d s%s\n", s, substr($0, 1, 150) }'; }
[ "$tong" = "$chia" ] || { echo "PB44 chia nhóm sót tệp test: $chia/$tong"; exit 1; }
if [ "${1:-}" = "--chia" ]; then for i in 1 2 3 4; do echo "$i: $(nhom $i)"; done; exit 0; fi
(cd data-api && npm run typecheck) || exit 1
L=$(mktemp -d); trap 'rm -rf "$L"' EXIT
for i in 1 2 3 4; do
  ( t0=$SECONDS; bash db/db-thu.sh "oneinvest_suite_pb44_tron$i" --chay sh -c "cd data-api && exec $T $(nhom $i)" >"$L/$i" 2>&1 & p=$!; echo $p >"$L/$i.pid"
    wait $p; echo "$? $((SECONDS - t0))" >"$L/$i.ma" ) &
  CAC="${CAC:-} $!"
done
if [ "${1:-}" = "--tran" ]; then
  ( t0=$SECONDS; while [ $((SECONDS - t0)) -lt "$2" ]; do sleep 2; done; touch "$L/het"; for i in 1 2 3 4; do [ -f "$L/$i.ma" ] || kill -TERM "$(cat "$L/$i.pid")"; done ) >/dev/null 2>&1 &
  CANH=$!
fi
wait $CAC; [ -z "${CANH:-}" ] || kill "$CANH" 2>/dev/null
if [ -f "$L/het" ]; then
  echo "hết trần $2 s"; for i in 1 2 3 4; do echo "nhóm $i: $(cat "$L/$i.ma") (mã, giây), ca qua $(/usr/bin/grep -cE '^ *✔' "$L/$i"), ca đỏ $(/usr/bin/grep -cE '^ *✖' "$L/$i")"; /usr/bin/grep -E '^ *✖' "$L/$i" | sort -u | head -12; cham $i; done; exit 5
fi
r=0; dat=0
for i in 1 2 3 4; do
  read -r ma s <"$L/$i.ma"; p=$(sed -nE 's/^ℹ pass ([0-9]+)$/\1/p' "$L/$i" | tail -1); dat=$((dat + ${p:-0}))
  echo "nhóm $i: mã $ma, $s s, đạt ${p:-0}, $(/usr/bin/grep -E '^ℹ (fail|skipped) ' "$L/$i" | tr -d 'ℹ' | tr '\n' ' ')"
  cham $i
  if [ "$ma" != 0 ] || [ "${p:-0}" = 0 ]; then r=1; /usr/bin/grep -E "^ *✖" "$L/$i" | head -20; tail -60 "$L/$i"; fi
done
echo "test data-api: $tong tệp, $dat ca đạt"
exit $r
