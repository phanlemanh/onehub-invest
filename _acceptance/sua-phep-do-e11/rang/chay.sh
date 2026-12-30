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
    # Bộ nhớ trống của máy (macOS; máy không có lệnh này thì rỗng: chạy bốn lượt cùng lúc, không canh). Trước khi chép dưới 35% thì
    # chạy hai lượt một; đang chạy mà dưới 15% thì dừng các lượt của chính lệnh này, thoát 3 «KHÔNG ĐO ĐƯỢC», không tính là đạt hay hỏng.
    trong() { { memory_pressure 2>/dev/null || true; } | sed -n 's/.*free percentage: \([0-9]*\)%.*/\1/p'; }
    luot() {
      local m t; t=$(date +%s); set +e
      sh -c 'echo $$ > "$0"; exec bash db/db-thu.sh "$@"' "$TAM/pid.$1" "oneinvest_suite_bt36_${1//-/_}" --chay node "$R/chuoi-mot.mjs" "$1" "$CU" "$TAM/ky/_acceptance/c2/rang/chuoi-15-phut.mjs" "$TAM/ra" 2>&1 | sed "s/^/[$1] /"
      m=${PIPESTATUS[0]}; echo "[$1] mã $m, $(( $(date +%s) - t )) giây"; return "$m"
    }
    canh() {
      local n f; while :; do
        n=$(trong); [ -n "$n" ] || return 0
        echo "$n" >> "$TAM/bo-nho"
        if [ "$n" -lt 15 ]; then : > "$TAM/het-bo-nho"; for f in "$TAM"/pid.*; do kill -TERM "$(cat "$f")" 2>/dev/null; done; return 0; fi
        sleep 5
      done
    }
    dau=$(trong); cung=4; [ -z "$dau" ] || [ "$dau" -ge 35 ] || cung=2
    echo "bộ nhớ trống lúc bắt đầu: ${dau:-không đo được}%, chạy $cung lượt cùng lúc"
    set +e; hong=0; canh & nguoi_canh=$!
    ds=(co-dong khong-dong dang-ky mat-nk2)
    for ((i = 0; i < 4; i += cung)); do
      [ ! -e "$TAM/het-bo-nho" ] || break
      pids=(); for k in "${ds[@]:i:cung}"; do luot "$k" & pids+=($!); done
      for p in "${pids[@]}"; do wait "$p" || hong=1; done
    done
    kill "$nguoi_canh" 2>/dev/null; wait "$nguoi_canh" 2>/dev/null
    [ ! -s "$TAM/bo-nho" ] || echo "bộ nhớ trống thấp nhất trong lượt: $(sort -n "$TAM/bo-nho" | head -1)%"
    [ ! -e "$TAM/het-bo-nho" ] || { echo "KHÔNG ĐO ĐƯỢC: bộ nhớ trống dưới 15%, đã dừng các lượt của lệnh này, chạy lại khi máy rỗi"; exit 3; }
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
