#!/usr/bin/env bash
# ban-cu-do.sh — hồ sơ cong-anh-khong-giu-du-lieu (AC4) E4 · AC-3: test cổng ảnh của HEAD chạy trên cong-anh.ts của main trước vòng
# (chưa có cờ) phải đỏ đúng dòng «AC4 haiku thiếu cờ zeroDataRetention», và trên HEAD phải xanh. Dựng cây cũ bằng git worktree tạm
# dưới mktemp -d (ngoài kho), chỉ chép đè tệp test; Gateway giả 127.0.0.1 do chính test dựng; không DB, không model thật.
# Chiều đỏ của probe: AC4_SHA_CU=HEAD (bản «cũ» đã có cờ) → probe thoát 1 «AC4 bản cũ không đỏ đúng cờ».
set -euo pipefail

SHA_CU="${AC4_SHA_CU:-0c1199a34dae8185a0daac67786a98c14583e7c9}"
GOC="$(git rev-parse --show-toplevel)"
TEST=agent/tests/cong-anh.test.ts
DONG='AC4 haiku thiếu cờ zeroDataRetention'
CHO_PHEP='hoiCong|moHinh|MODEL_CONG|TEN_MODEL|GLM_MODEL|DEEPSEEK_MODEL|tuyChonGui|type ThanCong|MockLanguageModelV4|test|after|assert|createServer|AddressInfo'

that_bai() { echo "$1" >&2; exit 1; }

TRUOC="$(git -C "$GOC" status --porcelain)"
T="$(mktemp -d)"
don() {
  git -C "$GOC" worktree remove --force "$T/cay" >/dev/null 2>&1 || true
  git -C "$GOC" worktree prune >/dev/null 2>&1 || true
  rm -rf "$T"
}
trap don EXIT

# Test mới chỉ được import ký hiệu đã có ở bản cũ.
while IFS= read -r ky; do
  ky="$(echo "$ky" | sed -E 's/^ +| +$//g')"
  [ -z "$ky" ] && continue
  echo "$ky" | grep -Eqx "($CHO_PHEP)" || that_bai "AC4 test import ký hiệu bản cũ chưa có: $ky"
done < <(grep -E '^import ' "$GOC/$TEST" | grep -E '\{' | sed -E 's/^import (type )?\{([^}]*)\}.*/\2/' | tr ',' '\n')

git -C "$GOC" worktree add --detach -q "$T/cay" "$SHA_CU"
NM="$(cd "$GOC/agent/node_modules" && pwd -P)"
ln -s "$NM" "$T/cay/agent/node_modules"
cp "$GOC/$TEST" "$T/cay/$TEST"

chay() { (cd "$1/agent" && env -u AI_GATEWAY_API_KEY -u ANTHROPIC_API_KEY -u AI_GATEWAY_BASE_URL node --import tsx --test tests/cong-anh.test.ts); }

set +e
RA_CU="$(chay "$T/cay" 2>&1)"; MA_CU=$?
RA_MOI="$(chay "$GOC" 2>&1)"; MA_MOI=$?
set -e
echo "ban_cu=$MA_CU ban_moi=$MA_MOI"

rm -f "$T/cay/agent/node_modules"
don
trap - EXIT
SAU="$(git -C "$GOC" status --porcelain)"
[ "$TRUOC" = "$SAU" ] || that_bai "AC4 probe để lại dấu vết trong kho"

[ "$MA_CU" -ne 0 ] && printf '%s' "$RA_CU" | grep -qF "$DONG" || { printf '%s\n' "$RA_CU" | tail -20 >&2; that_bai "AC4 bản cũ không đỏ đúng cờ"; }
[ "$MA_MOI" -eq 0 ] || { printf '%s\n' "$RA_MOI" | tail -20 >&2; that_bai "AC4 bản HEAD không xanh"; }
echo "AC4 bản cũ đỏ đúng dòng «$DONG», bản HEAD xanh"
