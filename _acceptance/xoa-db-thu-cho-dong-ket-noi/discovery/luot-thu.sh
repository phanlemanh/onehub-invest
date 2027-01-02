#!/usr/bin/env bash
# luot-thu.sh — lượt thử ở M5: đo mốc số ca bằng mã main, ghi probes/moc-ca.txt, rồi chạy bốn phép đo E1–E4 với mã của cây này.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
S=_acceptance/xoa-db-thu-cho-dong-ket-noi; ra="$(mktemp)"; trap 'rm -f "$ra"' EXIT
echo "luot-thu: $(date -u +%FT%TZ) · tải $(sysctl -n vm.loadavg)"
bash $S/discovery/do-moc.sh > "$ra"; cat "$ra"
awk '/^mốc main: (ĐẠT|HỎNG) [a-z]/ && / mã 0 / {print $4, $5, $6}' "$ra" > $S/probes/moc-ca.txt; echo "mốc ghi: $(grep -c . $S/probes/moc-ca.txt)/4 tệp"
loi=0; for n in tre quen nhanh bon-tep; do echo "== $n · $(date -u +%T)Z"; bash $S/probes/chay.sh $n; m=$?; echo "== $n mã $m"; [ $m -eq 0 ] || loi=1; done
echo "luot-thu: $(date -u +%FT%TZ) · tải $(sysctl -n vm.loadavg) · lỗi $loi"; exit $loi
