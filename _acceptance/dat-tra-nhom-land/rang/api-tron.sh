#!/usr/bin/env bash
# PB44 dat-tra-nhom-land — typecheck và TRỌN test data-api, hai phần chạy cùng lúc:
#   trong : mọi tệp test, tuần tự như job data-api của CI, trên một cụm dùng một lần dựng từ migration (bỏ đúng các ca của scripts/ci-bo-qua.json);
#   chep  : chính các ca bị bỏ ấy, trên DB của lượt chép từ bản mẫu, vì chúng cần tin thật.
# Trọn bộ trên bản chép mất 74 phút ở M5 vì mỗi ca quét dữ liệu thật; CI chạy cùng bộ trên DB trống dưới 5 phút.
# `--chi-trong`: chỉ phần trong, không nối vào cụm one-invest-db (để chạy thử khi bản chép DB máy thu đang bận) — không đủ cho lượt chấm.
# `--chi-chep`: chỉ phần chep, để đo riêng các ca cần tin thật — cũng không đủ cho lượt chấm.
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../../.."
T="node --import tsx --test --test-reporter=spec --test-concurrency=1"
DS=$(node -e 'const d=require("./scripts/ci-bo-qua.json")["data-api"]; const x=s=>s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"); console.log(d.length+"\t"+[...new Set(d.map(m=>m.tep.replace("data-api/","")))].join(" ")+"\t^("+d.map(m=>x(m.ca)).join("|")+")$")') || exit 1
IFS=$'\t' read -r SO TEP MAU <<<"$DS"
(cd data-api && npm run typecheck) || exit 1
L=$(mktemp -d); trap 'rm -rf "$L"' EXIT
case "${1:-}" in --chi-trong) PHAN="trong" ;; --chi-chep) PHAN="chep" ;; *) PHAN="trong chep" ;; esac
trong() { exec bash db/db-thu.sh oneinvest_suite_pb44_tron --chay-trong sh -c "cd data-api && o=\$(node ../scripts/lib/ci-can-du-lieu.mjs data-api) && NODE_OPTIONS=\"\$o\" exec $T test/*.test.ts"; }
chep() { PB44_MAU="$MAU" exec bash db/db-thu.sh oneinvest_suite_pb44_chep --chay sh -c "cd data-api && exec $T --test-name-pattern=\"\$PB44_MAU\" $TEP"; }
for p in $PHAN; do ( t0=$SECONDS; ( $p ) >"$L/$p" 2>&1; echo "$? $((SECONDS - t0))" >"$L/$p.ma" ) & done; wait
r=0
for p in $PHAN; do
  read -r ma s <"$L/$p.ma"; d=$(sed -nE 's/^ℹ pass ([0-9]+)$/\1/p' "$L/$p" | tail -1)
  echo "$p: mã $ma, $s s, đạt ${d:-0}, $(/usr/bin/grep -E '^ℹ (fail|skipped) ' "$L/$p" | tr -d 'ℹ' | tr '\n' ' ')"
  sed -nE 's/^ *[✔✖] (.*) \(([0-9.]+)ms\)$/\2 \1/p' "$L/$p" | sort -rn | awk '!t[$0]++' | head -5 | awk '{ s = $1 / 1000; $1 = ""; printf "    %d s%s\n", s, substr($0, 1, 150) }'
  if [ "$ma" != 0 ] || [ "${d:-0}" = 0 ] || { [ "$p" = chep ] && [ "$d" -lt "$SO" ]; }; then r=1; echo "$p ĐỎ"; /usr/bin/grep -E "^ *✖" "$L/$p" | sort -u | head -30; tail -80 "$L/$p"; fi
done
[ "$PHAN" = chep ] && { echo "phần chep: $SO ca cần dữ liệu thật; phần trong CHƯA chạy"; exit $r; }
echo "test data-api: $(ls data-api/test/*.test.ts | wc -l | tr -d ' ') tệp; $SO ca cần dữ liệu thật $([ "$PHAN" = trong ] && echo "CHƯA chạy" || echo "chạy ở phần chep")"
exit $r
