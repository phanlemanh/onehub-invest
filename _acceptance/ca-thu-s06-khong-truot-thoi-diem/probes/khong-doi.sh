#!/usr/bin/env bash
# khong-doi.sh — HT75 E7: script thu, bộ thu và hồ sơ s06-dung-som không đổi so với gốc nhánh; tệp ca thử có đúng
# một kill("SIGTERM"), nằm trong guiTERM sau bước chờ. Chiều đỏ tự kiểm trên bản chép thêm một chỗ gửi TERM.
set -u
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"
cd "$GOC" || exit 2
BASE="$(git merge-base HEAD origin/main)" || { echo "không tính được gốc nhánh"; exit 2; }
LOI=0
for duong in scripts/thu-so-s06-run.sh pipeline/thu-so-s06.mjs _acceptance/s06-dung-som; do
  if ! git diff --quiet "$BASE" -- "$duong" || [ -n "$(git status --porcelain -- "$duong")" ]; then
    echo "ĐỔI: $duong"; LOI=1
  else
    echo "giữ nguyên: $duong (so với $BASE)"
  fi
done
kiem_term() {
  node -e '
    const s = require("fs").readFileSync(process.argv[1], "utf8");
    const n = s.split(`kill("SIGTERM")`).length - 1;
    const g = s.indexOf("async guiTERM(");
    const cho = s.indexOf("existsSync(f)", g);
    const k = s.indexOf(`kill("SIGTERM")`);
    const het = s.indexOf("async donSau(", g);
    const dung = n === 1 && g >= 0 && cho > g && k > cho && k < het;
    console.log(`kill("SIGTERM"): ${n} chỗ · trong guiTERM sau bước chờ: ${dung ? "có" : "không"}`);
    process.exit(dung ? 0 : 1);
  ' "$1"
}
kiem_term scripts/thu-so-s06-run.test.mjs || LOI=1
T="$(mktemp -d)"
trap 'rm -rf "$T"' EXIT
cp scripts/thu-so-s06-run.test.mjs "$T/ban.mjs"
printf '\n// đột biến của probe\nconst _x = (p) => p.kill("SIGTERM");\n' >> "$T/ban.mjs"
if kiem_term "$T/ban.mjs" > "$T/ra" 2>&1; then
  echo "chiều đỏ HỎNG: bản chép có hai chỗ gửi TERM mà phép kiểm vẫn qua"; LOI=1
else
  echo "chiều đỏ đúng: $(cat "$T/ra")"
fi
[ "$LOI" = 0 ] && echo "KHONG DOI" && exit 0
exit 1
