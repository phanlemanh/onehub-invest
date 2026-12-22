#!/usr/bin/env bash
# bo-thu.sh <xanh|do|hoi-quy|noi> — ZC33: đo bộ thu S05 trên cụm PostGIS dùng một lần (db-thu.sh --chay-trong), nhà cung cấp giả.
#   xanh     ba ca của s05-ma-tam-dung.test.mjs
#   do       ba bản sao bộ thu bị phá, mỗi bản phải làm đỏ đúng ca của nó
#   noi      script lịch thật gọi bộ thu thật (probes/noi.test.mjs), có đối chứng nguồn mở thì nhà cung cấp giả nhận lời gọi
#   hoi-quy  hai tệp test đã ký của hồ sơ cong-tac-that, bộ thu gọi không có biến
set -uo pipefail
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"
cd "$GOC" || exit 2
RA="$(mktemp -d)"
trap 'rm -rf "$RA"' EXIT
db() { bash db/db-thu.sh "oneinvest_suite_zc33" --chay-trong node --test --test-concurrency=1 --test-reporter=spec "$@"; }
case "${1:-}" in
  xanh)
    db pipeline/scripts/s05-ma-tam-dung.test.mjs 2>&1 | tee "$RA/ra"; ma=${PIPESTATUS[0]}
    [ "$ma" -eq 0 ] || exit "$ma"
    /usr/bin/grep -q '^ℹ pass 3$' "$RA/ra" || { echo "bo-thu: không đủ 3 ca chạy" >&2; exit 1; } ;;
  hoi-quy)
    db pipeline/scripts/cong-tac-that.test.mjs pipeline/scripts/cong-tac-that-v2.test.mjs 2>&1 | tee "$RA/ra"; ma=${PIPESTATUS[0]}
    [ "$ma" -eq 0 ] || exit "$ma"
    /usr/bin/grep -Eq '^ℹ pass [1-9]' "$RA/ra" && /usr/bin/grep -q '^ℹ skipped 0$' "$RA/ra" || { echo "bo-thu: có ca bị bỏ qua" >&2; exit 1; } ;;
  noi)
    db _acceptance/s05-tam-dung-cong-tac/probes/noi.test.mjs 2>&1 | tee "$RA/ra"; ma=${PIPESTATUS[0]}
    [ "$ma" -eq 0 ] || exit "$ma"
    /usr/bin/grep -q '^ℹ pass 3$' "$RA/ra" || { echo "bo-thu: không đủ 3 ca chạy" >&2; exit 1; } ;;
  do)
    pha() { # <tên> <chữ gốc> <chữ thay> <tên ca phải đỏ>
      local d="$RA/$1/pipeline"
      mkdir -p "$d/scripts"
      ln -s "$GOC/pipeline/lib" "$d/lib"; ln -s "$GOC/pipeline/node_modules" "$d/node_modules"
      cp pipeline/package.json "$d/"; cp pipeline/scripts/s05-ma-tam-dung.test.mjs "$d/scripts/"
      TU="$2" THANH="$3" node -e '
        const fs = require("fs"); const s = fs.readFileSync("pipeline/apify-facebook-collector.mjs", "utf8");
        if (s.split(process.env.TU).length !== 2) { console.error("bản phá: không thấy đúng một chỗ «" + process.env.TU + "»"); process.exit(2); }
        fs.writeFileSync(process.argv[1], s.replace(process.env.TU, () => process.env.THANH));' "$d/apify-facebook-collector.mjs" || exit 2
      db "$d/scripts/s05-ma-tam-dung.test.mjs" > "$RA/$1.ra" 2>&1
      local ma=$?
      if [ "$ma" -eq 0 ] || ! /usr/bin/grep -q '^ℹ fail 1$' "$RA/$1.ra" || ! /usr/bin/grep -q "^✖ TV2b-42 ($4)" "$RA/$1.ra"; then
        echo "bản phá «$1» không làm đỏ đúng một ca ($4)" >&2; tail -30 "$RA/$1.ra" >&2; exit 1
      fi
      echo "bản phá «$1»: đỏ đúng ca ($4)"
    }
    pha luon-42 'process.env.S05_MA_TAM_DUNG === "1"' 'true' b
    pha khong-42 'process.env.S05_MA_TAM_DUNG === "1"' 'false' a
    pha loi-doc-la-tam-dung 'dừng (fail-closed): ${e.message}`);
    process.exit(1);' 'dừng (fail-closed): ${e.message}`);
    process.exit(process.env.S05_MA_TAM_DUNG === "1" ? 42 : 1);' c
    echo "ZC33-AC-4 · ZC33-AC-5 chiều đỏ đạt" ;;
  *) echo "cách dùng: bo-thu.sh <xanh|do|hoi-quy|noi>" >&2; exit 2 ;;
esac
