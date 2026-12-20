#!/usr/bin/env bash
# E3 / AC-3 (HT68) — chạy chồng scripts/nhip-song-db.test.mjs với BT1-AC-1 (probe ca.sh 1 3 của bang-sau-so-cua-nen), khởi
# cùng lúc, <n> lượt liền (mặc định 10); đòi n / n lượt cả hai lệnh thoát 0, hai khoảng chạy giao nhau và cùng một gốc kho.
# Trước n lượt: ca.sh 1 3 chạy riêng một lần làm đối chứng nền — đỏ thì thoát 3 (hạ tầng, không gán cho HT68). Cần DB lượt.
set -uo pipefail
goc="$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"
cd "$goc"
[[ -n "${DATABASE_URL:-}" ]] || { echo "LỆCH AC-3: thiếu DATABASE_URL — chạy qua db/db-thu.sh <tên> --chay" >&2; exit 2; }
n="${1:-10}"
CA="_acceptance/bang-sau-so-cua-nen/probes/ca.sh"
TMPD="$(mktemp -d)"
trap 'rm -rf "$TMPD"' EXIT
ms() { node -e 'process.stdout.write(String(Date.now()))'; }

# Gốc kho mà ca.sh chụp git status (nó tự suy từ thư mục của chính nó) phải là gốc kho nhip-song-db chạy.
goc_ca="$(git -C "$(dirname "$CA")" rev-parse --show-toplevel)"
if [[ "$goc_ca" != "$goc" ]]; then echo "LỆCH AC-3: gốc của ca.sh ($goc_ca) khác gốc chạy ($goc)" >&2; exit 1; fi
echo "gốc kho: $goc"

if ! bash "$CA" 1 3 > "$TMPD/nen.txt" 2>&1; then
  tail -30 "$TMPD/nen.txt"; echo "HẠ TẦNG AC-3: ca.sh 1 3 chạy riêng đã đỏ — không đo chạy chồng được" >&2; exit 3
fi
echo "đối chứng nền: ca.sh 1 3 chạy riêng xanh"

xanh=0
for i in $(seq 1 "$n"); do
  ( a=$(ms); node --test --test-concurrency=1 scripts/nhip-song-db.test.mjs > "$TMPD/nhip-$i.txt" 2>&1; r=$?; echo "$a $(ms) $r" > "$TMPD/nhip-$i.moc" ) &
  p1=$!
  ( a=$(ms); bash "$CA" 1 3 > "$TMPD/bt1-$i.txt" 2>&1; r=$?; echo "$a $(ms) $r" > "$TMPD/bt1-$i.moc" ) &
  p2=$!
  wait "$p1" "$p2"
  read -r a1 b1 r1 < "$TMPD/nhip-$i.moc"
  read -r a2 b2 r2 < "$TMPD/bt1-$i.moc"
  giao=0; (( a1 < b2 && a2 < b1 )) && giao=1
  echo "lượt $i: nhip $r1 [${a1}–${b1}] · bt1 $r2 [${a2}–${b2}] · giao nhau $giao"
  if [[ "$r1" -eq 0 && "$r2" -eq 0 && "$giao" -eq 1 ]]; then
    xanh=$((xanh + 1))
  else
    [[ "$giao" -ne 1 ]] && echo "--- lượt $i: hai lệnh không chạy chồng"
    [[ "$r1" -ne 0 ]] && { echo "--- nhip-song-db lượt $i"; tail -40 "$TMPD/nhip-$i.txt"; }
    [[ "$r2" -ne 0 ]] && { echo "--- ca.sh 1 3 lượt $i"; tail -40 "$TMPD/bt1-$i.txt"; }
  fi
done

echo "$xanh / $n xanh"
if [[ "$xanh" -eq "$n" ]]; then exit 0; fi
echo "LỆCH AC-3: $xanh / $n xanh" >&2
exit 1
