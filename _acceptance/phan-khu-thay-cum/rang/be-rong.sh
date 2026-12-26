#!/bin/bash
# DA83 E10: trang cuộn ở gốc nên scripts/ui-capture.sh in «bề rộng: không đo được». Đo scrollWidth, clientWidth của gốc, kèm đối chứng: chèn
# một khối 2000 px thì phép đo phải thấy tràn. Gọi: be-rong.sh <url> <rộng> <cao>. Thoát 0 không cuộn ngang · 1 tràn hay đối chứng không thấy tràn.
set -euo pipefail
P="playwright-cli -s=da83-be-rong-$$"; trap '$P close >/dev/null 2>&1 || true' EXIT
do_rong() { $P eval "() => { $1 const g = document.documentElement; return 'do=' + g.scrollWidth + '/' + g.clientWidth; }" | /usr/bin/grep -oE 'do=[0-9]+/[0-9]+' | head -1 | cut -d= -f2; }
$P open >/dev/null; $P resize "$2" "$3" >/dev/null; $P goto "$1" >/dev/null
THAT=$(do_rong ""); DOI=$(do_rong "const d = document.createElement('div'); d.style.cssText = 'width:2000px;height:1px'; document.body.appendChild(d);")
echo "be-rong.sh: scrollWidth/clientWidth = $THAT · đối chứng khối 2000 px = $DOI"
[ -n "$THAT" ] && [ "${THAT%/*}" -le "${THAT#*/}" ] && [ "${DOI%/*}" -gt "${DOI#*/}" ]
