#!/usr/bin/env bash
# ghim-chu.sh — HT75 E4: chứng phép ghim chữ của hai ca đối chứng W8 có răng. Trên bản chép ở thư mục tạm:
# chưa tráo → 2/2 xanh; tráo hai mẫu chữ cho nhau → 2/2 đỏ, lời đỏ có cả mẫu mong đợi lẫn chữ thật.
set -u
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"
CA="$(dirname "$0")/ca.sh"
T="$(mktemp -d)"
trap 'rm -rf "$T"' EXIT
mkdir -p "$T/scripts"
cp "$GOC/scripts/thu-so-s06-run.test.mjs" "$GOC/scripts/thu-so-s06-run.sh" "$T/scripts/"
ln -s "$GOC/pipeline" "$T/pipeline"
echo "== bản chép chưa tráo"
if ! TEP_CA_THU="$T/scripts/thu-so-s06-run.test.mjs" bash "$CA" '^W8-đỏ' 2; then
  echo "GHIM CHU LOI: bản chép chưa tráo mà đỏ"; exit 1
fi
F="$T/scripts/thu-so-s06-run.test.mjs"
sed -i.bak -e 's/{ chu: CHU_W8_KHONG_CHUYEN }/{ chu: TAM_TRAO }/' -e 's/{ chu: CHU_W8_KHONG_KILL }/{ chu: CHU_W8_KHONG_CHUYEN }/' -e 's/{ chu: TAM_TRAO }/{ chu: CHU_W8_KHONG_KILL }/' "$F"
if [ "$(diff "$F.bak" "$F" | grep -c '^>')" != 2 ]; then echo "GHIM CHU LOI: không tráo được đúng hai dòng"; exit 1; fi
echo "== bản chép đã tráo hai mẫu chữ"
H="$(mktemp -d)"
HOME="$H" node --test --test-reporter=tap --test-name-pattern='^W8-đỏ' "$F" > "$T/tra.tap" 2>&1
rm -rf "$H"
FAIL="$(sed -n 's/^# fail \([0-9][0-9]*\)$/\1/p' "$T/tra.tap" | tail -1)"
PASS="$(sed -n 's/^# pass \([0-9][0-9]*\)$/\1/p' "$T/tra.tap" | tail -1)"
echo "đã tráo: pass ${PASS:-?} · fail ${FAIL:-?}"
grep -F 'chữ lỗi lệch mẫu' "$T/tra.tap" | cut -c1-200
MOT="$(grep -F 'chữ lỗi lệch mẫu /quá hạn chờ wrapper thoát · đã nhận tín hiệu/' "$T/tra.tap" | grep -cF '137 !== 130')"
HAI="$(grep -F 'chữ lỗi lệch mẫu /137 !== 130/' "$T/tra.tap" | grep -cF 'quá hạn chờ wrapper thoát · đã nhận tín hiệu')"
if [ "${FAIL:-}" = 2 ] && [ "${PASS:-}" = 0 ] && [ "$MOT" -ge 1 ] && [ "$HAI" -ge 1 ]; then
  echo "GHIM CHU OK"; exit 0
fi
echo "GHIM CHU LOI: tráo mẫu mà không đỏ đủ 2/2 với lời có mẫu và chữ thật"
exit 1
