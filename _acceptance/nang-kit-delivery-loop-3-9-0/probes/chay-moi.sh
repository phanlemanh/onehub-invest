#!/usr/bin/env bash
# E4 · AC-4: lệnh kiểm chạy được trên bố cục Delivery Loop — design gate qua bộ giải mới, check-lo-trinh bước 6 so gói 3.10.0.
set -uo pipefail
ROOT="$(git rev-parse --show-toplevel)"; cd "$ROOT" || exit 2
RP="$HOME/.claude/plugins/marketplaces/delivery-loop/plugins/feature-loop/scripts/resolve-plugin.mjs"
[ -f "$RP" ] || { echo "chưa cài chợ delivery-loop trên máy này — bước 5 (thiếu $RP)"; exit 3; }
fail=0
ok()  { echo "ok   HT65-AC-4 $*"; }
bad() { echo "FAIL HT65-AC-4 $*"; fail=1; }
TEP="app/src/components/states/app-crash.tsx"
CMD="$(node -e 'const fs=require("fs");const {resolveConfigKey}=require("./lib/evidence-core.cjs");process.stdout.write(String(resolveConfigKey(fs.readFileSync("_acceptance/config.yaml","utf8"),"executors.design.gate")||""))')"
[ -n "$CMD" ] || { echo "thiếu tiền đề: config không có executors.design.gate"; exit 2; }

# chay_gate <HOME>: chạy lệnh design gate của config, CLAUDE_PLUGIN_ROOT bị unset, trên tệp sạch.
chay_gate() { env -u CLAUDE_PLUGIN_ROOT HOME="$1" bash -c "$CMD \"\$0\"" "$TEP" 2>&1; }
goi="$(node "$RP" --plugin acceptance-gate --require scripts/design-gate.mjs 2>/dev/null)"
out="$(chay_gate "$HOME")"; rc=$?
if [ $rc -eq 0 ] && [[ "$goi" == *delivery-loop* ]]; then ok "design gate qua bộ giải bố cục mới: $goi"
else bad "design gate rc=$rc, gói '$goi': $(echo "$out" | tail -3 | tr '\n' ' ')"; fi

# check-lo-trinh static với AG không đặt: bước 6 phải so gói 3.10.0, không bản chép lệch.
mac="$(sed -n 's/^KIT_VER="\(.*\)"$/\1/p' scripts/check-lo-trinh.sh)"
lt="$(env -u AG bash scripts/check-lo-trinh.sh static 2>&1)"
lech="$(echo "$lt" | grep '^FAIL bản chép khác kit' || true)"
if [ "$mac" = "3.10.0" ] && grep -q 'cache/delivery-loop/acceptance-gate/\$KIT_VER' scripts/check-lo-trinh.sh && [ -z "$lech" ]; then
  ok "check-lo-trinh bước 6 so gói 3.10.0, 0 bản chép lệch"
else bad "check-lo-trinh: KIT_VER=$mac, bản chép lệch: ${lech:-—}"; fi
echo "$lt" | grep '^FAIL' | grep -v '^FAIL bản chép khác kit' | while read -r l; do echo "     ngoài AC-4: ${l:0:160}"; done

# Chiều đỏ: cùng lệnh, HOME trỏ thư mục rỗng → bộ giải không thấy gói.
tam="$(mktemp -d)"; trap 'rm -rf "$tam"' EXIT
chay_gate "$tam" >/dev/null; rcp=$?
if [ $rcp -ne 0 ]; then ok "bản phá home-rong đỏ (thoát $rcp)"; else bad "bản phá home-rong không đỏ"; fi
exit $fail
