#!/usr/bin/env bash
# E2: khai báo, lock và bản cài cùng là bản đích; npm audit của app không còn cảnh báo của next.
set -u
DICH=16.4.6
ROOT="$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"; cd "$ROOT/app" || exit 9
HONG=0
kt() { if [ "$2" = "$DICH" ]; then echo "ok   $1=$2"; else echo "FAIL $1=$2, cần $DICH"; HONG=1; fi; }
kt package.next "$(jq -r '.dependencies.next' package.json)"
kt package.eslint-config-next "$(jq -r '.devDependencies["eslint-config-next"] // .dependencies["eslint-config-next"]' package.json)"
kt lock.next "$(jq -r '.packages["node_modules/next"].version' package-lock.json)"
kt lock.eslint-config-next "$(jq -r '.packages["node_modules/eslint-config-next"].version' package-lock.json)"
kt cai.next "$(jq -r .version node_modules/next/package.json)"
kt cai.eslint-config-next "$(jq -r .version node_modules/eslint-config-next/package.json)"
# Đối chứng: lock của main trước khi nâng phải bị audit báo next, không thì «không còn mục next» không phân biệt được.
GOC=fa182946c70ad1381994155bba1d0e31c361d785; TAM="$(mktemp -d)"; trap 'rm -rf "$TAM"' EXIT
git -C "$ROOT" show "$GOC:app/package.json" >"$TAM/package.json"; git -C "$ROOT" show "$GOC:app/package-lock.json" >"$TAM/package-lock.json"
DC="$(cd "$TAM" && npm audit --json --package-lock-only 2>/dev/null)"
echo "$DC" | jq -e '(has("error")|not) and (.vulnerabilities.next != null)' >/dev/null || { echo "FAIL đối chứng: lock 16.4.2 phải bị npm audit báo next, phép đo không phân biệt được"; exit 2; }
echo "ok   đối chứng: lock 16.4.2 bị npm audit báo next"
A="$(npm audit --json 2>/dev/null)"
[ -n "$A" ] && echo "$A" | jq -e '(has("error")|not) and .metadata.vulnerabilities != null' >/dev/null || { echo "FAIL npm audit không trả kết quả đọc được"; exit 2; }
if echo "$A" | jq -e '.vulnerabilities.next' >/dev/null; then echo "FAIL npm audit còn cảnh báo next: $(echo "$A" | jq -c '[.vulnerabilities.next.via[]|.url? // .]')"; HONG=1; else echo "ok   npm audit không còn cảnh báo next"; fi
# Bản production (--omit=dev): đúng thứ chạy trên Vercel; đối chứng trên lock 16.4.2 cùng cờ phải còn mục next.
DCP="$(cd "$TAM" && npm audit --omit=dev --json --package-lock-only 2>/dev/null)"
echo "$DCP" | jq -e '(has("error")|not) and (.vulnerabilities.next != null)' >/dev/null || { echo "FAIL đối chứng: lock 16.4.2 với --omit=dev phải còn mục next"; exit 2; }
echo "ok   đối chứng: lock 16.4.2 --omit=dev bị báo next"
AP="$(npm audit --omit=dev --json 2>/dev/null)"
[ -n "$AP" ] && echo "$AP" | jq -e '(has("error")|not) and .metadata.vulnerabilities != null' >/dev/null || { echo "FAIL npm audit --omit=dev không trả kết quả đọc được"; exit 2; }
if echo "$AP" | jq -e '.vulnerabilities.next' >/dev/null; then echo "FAIL npm audit --omit=dev còn dòng next"; HONG=1; else echo "ok   npm audit --omit=dev không còn dòng next"; fi
exit $HONG
