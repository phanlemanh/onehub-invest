#!/usr/bin/env bash
# BT36 sua-phep-do-e11 — một cửa lệnh. Chạy từ gốc kho: bash _acceptance/sua-phep-do-e11/rang/chay.sh <chuoi|da-biet|pham-vi>
# chuoi (E1, E2): bốn DB chép của riêng lượt. da-biet (E3): cụm DB dùng một lần. pham-vi (E4): không DB.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
R=_acceptance/sua-phep-do-e11/rang
KY=80a754b1da6acf34782096c66526a0c9f5603882 # bản đang ký: commit cuối trước việc này
TAM=$(mktemp -d "${TMPDIR:-/tmp}/bt36.XXXXXX"); trap 'rm -rf "$TAM"' EXIT
case "${1:-}" in
  chuoi)
    CU="$TAM/cu"; mkdir -p "$CU" "$TAM/ky/_acceptance/c2/rang" "$TAM/ra"
    git archive 1f98ef2bb pipeline scripts db collector app/src app/package.json agent | tar -x -C "$CU"
    for m in app pipeline collector agent; do [ -d "$m/node_modules" ] && ln -s "$(cd "$m/node_modules" && pwd -P)" "$CU/$m/node_modules"; done
    # tệp bản đang ký đặt trong cây riêng, cùng độ sâu, để các import tương đối vẫn đúng
    git show "$KY:_acceptance/chuan-dau-ra-moi-dem/rang/chuoi-15-phut.mjs" > "$TAM/ky/_acceptance/c2/rang/chuoi-15-phut.mjs"
    ln -s "$PWD/pipeline" "$TAM/ky/pipeline"
    luot() { local m t; t=$(date +%s); set +e; bash db/db-thu.sh "oneinvest_suite_bt36_${1//-/_}" --chay node "$R/chuoi-mot.mjs" "$1" "$CU" "$TAM/ky/_acceptance/c2/rang/chuoi-15-phut.mjs" "$TAM/ra" 2>&1 | sed "s/^/[$1] /"; m=${PIPESTATUS[0]}; echo "[$1] mã $m, $(( $(date +%s) - t )) giây"; return "$m"; }
    set +e; pids=()
    for k in co-dong khong-dong dang-ky mat-nk2; do luot "$k" & pids+=($!); done
    hong=0; for p in "${pids[@]}"; do wait "$p" || hong=1; done
    node -e 'const f = (k) => { try { return JSON.parse(require("fs").readFileSync(`${process.argv[1]}/${k}.json`, "utf8")).muc; } catch { return null; } };
      const [a, b] = [f("co-dong"), f("khong-dong")], dat = !!a && a.length > 15 && JSON.stringify(a) === JSON.stringify(b);
      console.log(`${dat ? "ĐẠT  " : "HỎNG "} hai lượt in cùng danh sách tên mục: ${a?.length} và ${b?.length} mục`); process.exit(dat ? 0 : 1)' "$TAM/ra" || hong=1
    [ "$hong" = 0 ] || { echo "CHƯA ĐẠT"; exit 1; } ;;
  da-biet)
    git show "$KY:scripts/chuan-dau-ra-moi-dem.test.mjs" > "$TAM/ky.test.mjs"
    git show "$KY:scripts/bao-cao-ngay/muc-tieu.json" > "$TAM/ky.muc-tieu.json"
    bash db/db-thu.sh oneinvest_suite_bt36_da_biet --chay-trong node "$R/da-biet.mjs" "$TAM/ky.test.mjs" "$TAM/ky.muc-tieu.json" ;;
  pham-vi) node "$R/pham-vi.mjs" ;;
  *) echo "dùng: chay.sh <chuoi|da-biet|pham-vi>" >&2; exit 2 ;;
esac
echo "$1 đạt"
