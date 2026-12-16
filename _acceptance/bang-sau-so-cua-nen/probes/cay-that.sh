#!/usr/bin/env bash
# cay-that.sh — AC-3 trên cây thật: worktree tạm ở HEAD; cấy một dòng import trái luật (pipeline → app) vào một tệp đường ống có thật
# → số 4 tăng đúng 1 và chi tiết mới đúng một mục trỏ tệp ấy. Đối chứng: cùng đường dẫn ở dạng chuỗi → số 4 giữ.
set -euo pipefail
goc="$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"
cd "$goc"
lenh="$goc/scripts/ranh-gioi/sau-so.mjs"
tep=pipeline/transform-media.mjs
tam="$(mktemp -d "${TMPDIR:-/tmp}/bt1-cay-XXXXXX")"
wt="$tam/wt"
don() { git worktree remove --force "$wt" >/dev/null 2>&1 || true; rm -rf "$tam"; }
trap don EXIT
git worktree add --detach "$wt" HEAD >/dev/null 2>&1
[[ -f "$wt/$tep" ]] || { echo "LỆCH tệp đường ống $tep không có ở HEAD" >&2; exit 1; }
cp "$wt/$tep" "$tam/goc.mjs"
node "$lenh" --goc "$wt" --json > "$tam/truoc.json"
printf '\nimport "../app/src/lib/db.ts";\n' >> "$wt/$tep"
node "$lenh" --goc "$wt" --json > "$tam/cay.json"
cp "$tam/goc.mjs" "$wt/$tep"
printf '\nconst _bt1 = "import \\"../app/src/lib/db.ts\\"";\n' >> "$wt/$tep"
node "$lenh" --goc "$wt" --json > "$tam/chuoi.json"
node - "$tam" "$tep" <<'JS'
const fs = require("fs"), [tam, tep] = process.argv.slice(2);
const d = (f) => JSON.parse(fs.readFileSync(`${tam}/${f}.json`, "utf8"));
const t = d("truoc"), c = d("cay"), s = d("chuoi");
const n = t.so[3].gia_tri, k = (x) => `${x.tep}:${x.dong} → ${x.dich}`;
const moi = c.chi_tiet.so_4.filter((x) => !t.chi_tiet.so_4.some((y) => k(y) === k(x)));
let hong = 0;
if (c.so[3].gia_tri === n + 1 && moi.length === 1 && moi[0].tep === tep && moi[0].dich === "app/src/lib/db.ts") {
  console.log(`ĐẠT số 4: ${n} → ${n + 1} (mục mới: ${k(moi[0])} [${moi[0].canh}])`);
} else { console.log(`LỆCH cấy import: số 4 ${n} → ${c.so[3].gia_tri}, mục mới ${JSON.stringify(moi)}`); hong = 1; }
if (s.so[3].gia_tri === n) console.log(`ĐẠT số 4 giữ ${n} khi cùng đường dẫn nằm trong chuỗi`);
else { console.log(`LỆCH đối chứng chuỗi: số 4 ${n} → ${s.so[3].gia_tri}`); hong = 1; }
process.exit(hong);
JS
