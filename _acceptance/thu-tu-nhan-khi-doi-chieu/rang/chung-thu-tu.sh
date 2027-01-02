#!/usr/bin/env bash
# NB16-AC-3 (E3): chạy trọn tệp ca ĐÃ KÝ của NB2 khi Postgres bị ép đổi cách đọc giữa hai lần so. Ba cách ép, mỗi cách ba lượt.
#   bản bỏ bốn ORDER BY: cách «tắt chỉ mục» phải đỏ ca NB2-AC-2 đủ ba trên ba lượt, chỉ khác thứ tự dòng. Cách này khoá cả hai đầu: lần so
#                        đầu chỉ đọc được qua chỉ mục duy nhất (xếp theo tên trường), lần sau chỉ quét được bảng (xếp theo chỗ nằm), nên
#                        không phụ thuộc Postgres chọn gì. Hai cách kia in số, không dùng làm chứng chiều đỏ: cập nhật thống kê đỏ hay không
#                        tuỳ kế hoạch đọc, tắt quét bảng chưa lần nào đỏ vì Postgres vốn đã đọc bằng chỉ mục.
#                        Ca «NB2-AC-3 chấp thuận qua route» so cùng dãy đồng thuận nên được đỏ theo, với điều kiện tự in ra là chỉ khác thứ tự;
#                        ca thứ ba đỏ thì lượt hỏng
#   bản đang có:         xanh cả chín lượt, từ 13 ca trở lên, không ca nào bị bỏ qua
# Mọi sửa đổi nằm ở một bản chép của cây trong .acceptance-runs/, cây thật không bị đụng. DB là cụm dùng một lần của db-thu.sh --chay-trong;
# canh-cum.sh trỏ ca về cụm ấy và từ chối cụm chung cổng 5433; tệp ca chèn lệnh ép tự dừng khi sai cụm hay sai DB. Chạy trên M5 (luật đợt), khoảng 15 phút.
set -uo pipefail
R="$(cd "$(dirname "$0")" && pwd)"; GOC="$(cd "$R/../../.." && pwd)"; cd "$GOC" || exit 2
CA=app/tests/xuat-xu-nhan.test.tsx
BAN="$GOC/.acceptance-runs/thu-tu-nhan-khi-doi-chieu/chung-$$"
trap 'rm -rf "$BAN"' EXIT
trap 'exit 130' INT; trap 'exit 143' TERM
do_() { echo "ĐỎ: $*"; exit 1; }

# Mã băm của tệp ca ở bản đã ký cuối: hồ sơ NB6 (commit 20926d5ac, chỉ đổi lời gọi nộp lô, không đổi dòng assert nào). Ghim cứng: so với nhánh chính thì sau khi gộp tệp so với chính nó.
GOCCA=19711fc4720ee06fcbf0f90ae006b322b89d0dab
NAY=$(git hash-object "$CA")
echo "tệp ca đã ký $CA · nay $NAY · bản đã ghim $GOCCA"
[ "$NAY" = "$GOCCA" ] || do_ "NB16-AC-3 tệp ca đã ký bị sửa"

mkdir -p "$BAN"
git ls-files -z -- app agent pipeline db scripts data-api collector tools lib CONTEXT.md package.json | tar --null -T - -cf - | tar -xf - -C "$BAN" || do_ "không chép được cây"
for m in app agent pipeline data-api; do [ -d "$m/node_modules" ] && ln -s "$(cd "$m/node_modules" && pwd -P)" "$BAN/$m/node_modules"; done

# Tệp ca có chèn lệnh ép. Mỗi mốc phải có đúng một chỗ, không thì dừng.
node - "$BAN/$CA" "$BAN/app/tests/nb16-chung-tam.test.tsx" <<'JS' || do_ "không chèn được lệnh ép"
const fs = require("node:fs"), [tu, den] = process.argv.slice(2);
let s = fs.readFileSync(tu, "utf8");
const thay = (moc, moi) => { if (s.split(moc).length !== 2) throw new Error(`mốc không có đúng một chỗ: ${moc.slice(0, 80)}`); s = s.replace(moc, () => moi); };
thay("  const { doc, cacLo, soTep } = await dungChoDoc()\n  assert.equal(soTep, 16)\n", `  const EP = process.env.NB16_EP ?? ""
  assert.equal(String((c as unknown as { port: number }).port), new URL(process.env.NB16_CUM ?? "postgres://thieu:1").port, "NB16-AC-3: nối nhầm cụm, không ép")
  assert.match(String((await c.query("SELECT current_database() AS d")).rows[0].d), /^oneinvest_(dbv|suite)_/, "NB16-AC-3: không phải DB lượt, không ép")
  for (const b of ["eval_labels", "eval_label_items"]) await c.query("ALTER TABLE " + b + " SET (autovacuum_enabled = false)")
  const keHoach = async (luc: string) => {
    const { rows: [m] } = await c.query("SELECT min(item_id)::int AS i, min(labeler_id) AS u FROM eval_labels")
    const { rows } = await c.query("EXPLAIN (COSTS OFF) SELECT field, value, not_stated, basis FROM eval_labels WHERE item_id = " + m.i + " AND labeler_id = '" + m.u + "'")
    console.log("KE-HOACH " + luc + " · " + rows.map((r) => r["QUERY PLAN"].trim().replace(/usr_\\w+/g, "u")).join(" / "))
  }
  const { doc, cacLo, soTep } = await dungChoDoc()
  assert.equal(soTep, 16)
  if (EP === "thong-ke") await c.query("ANALYZE eval_labels")
  if (EP === "tat-chi-muc") {
    // eval_labels_labeler_idx trả nhãn trùng thứ tự trên đĩa: còn nó thì tắt chỉ mục có khi không đổi thứ tự.
    await c.query("DROP INDEX eval_labels_labeler_idx")
    for (const k of ["seqscan", "bitmapscan"]) await c.query("SET enable_" + k + " = off")
  }
`);
thay('const truoc = await doc(), soNhan = await dem("eval_labels")\n', `const truoc = await doc(), soNhan = await dem("eval_labels")
  await keHoach("trước")
  if (EP === "thong-ke") await c.query("ANALYZE")
  if (EP === "tat-chi-muc") await c.query("RESET enable_seqscan")
  if (EP === "tat-chi-muc") for (const k of ["indexscan", "bitmapscan", "indexonlyscan"]) await c.query("SET enable_" + k + " = off")
  if (EP === "tat-quet-bang") await c.query("SET enable_seqscan = off")
  await keHoach("sau")
`);
const so = "  for (const [tep, x] of Object.entries(truoc)) assert.equal(sau[tep], x, `${tep}: đầu ra đổi khi lô còn chờ`)\n";
thay(so, `  for (const [tep, x] of Object.entries(truoc)) if (sau[tep] !== x) {
    const xep = (v: string) => v.replace(/,/g, "").split("\\n").map((l) => l.trim()).sort().join("\\n")
    console.log("LECH NB2-AC-2 " + tep + " · " + (xep(x) === xep(sau[tep]) ? "chỉ khác thứ tự dòng" : "KHÁC NỘI DUNG"))
  }
` + so);
const so3 = '  assert.deepEqual(await dongThuan(lat, (await db()).c), khop, "số khớp hai người không được đổi")\n';
thay(so3, `  {
    const nay = await dongThuan(lat, (await db()).c), xep = (d: { field: string }[]) => JSON.stringify([...d].sort((a, b) => (a.field < b.field ? -1 : 1)))
    if (JSON.stringify(nay) !== JSON.stringify(khop)) console.log("LECH NB2-AC-3 dongThuan · " + (xep(nay) === xep(khop) ? "chỉ khác thứ tự dòng" : "KHÁC NỘI DUNG"))
  }
` + so3);
fs.writeFileSync(den, s);
JS

bo_thu_tu() {
  node - "$BAN" <<'JS'
const fs = require("node:fs"), goc = process.argv[2];
for (const [tep, co, khong] of [
  ["app/src/lib/labels-luot-hai.ts", "basis FROM eval_labels WHERE item_id = $1 AND labeler_id = $2 ORDER BY id`", "basis FROM eval_labels WHERE item_id = $1 AND labeler_id = $2`"],
  ["app/src/lib/labels-queries.ts", "FROM eval_label_agreement WHERE lat = $1 ORDER BY field`", "FROM eval_label_agreement WHERE lat = $1`"],
  ["pipeline/do-hang-ngay.mjs", "AND i.stratum <= $3\n      ORDER BY i.item_id`", "AND i.stratum <= $3`"],
  ["pipeline/do-mot-can-nha.mjs", "GROUP BY i.item_id, i.stratum, i.draft\n      ORDER BY i.item_id`", "GROUP BY i.item_id, i.stratum, i.draft`"],
]) {
  const f = `${goc}/${tep}`, s = fs.readFileSync(f, "utf8");
  if (s.split(co).length !== 2) { console.error(`${tep}: câu đọc chưa có ORDER BY`); process.exit(1); }
  fs.writeFileSync(f, s.replace(co, () => khong));
}
JS
}

DO=0 SAI=0 DO_TCM=0
luot() { # <bản> <cách ép> <lượt>
  local ra="$BAN/ra-$1-$2-$3.txt" do_ca xanh so bo
  ( cd "$BAN/app" && NB16_EP="$2" bash ../db/db-thu.sh oneinvest_suite_nb16x --chay-trong bash "$R/canh-cum.sh" env ONEHUB_SUITE_CHUNG=1 node --import tsx --test --test-reporter=tap tests/nb16-chung-tam.test.tsx ) >"$ra" 2>&1
  do_ca=$(/usr/bin/grep -E '^not ok' "$ra" | sed -E 's/^not ok [0-9]+ - //'); so=$(/usr/bin/grep -E '^# tests ' "$ra" | tail -1 | tr -dc 0-9); bo=$(/usr/bin/grep -E '^# skipped ' "$ra" | tail -1 | tr -dc 0-9)
  xanh=$([ -z "$do_ca" ] && [ -n "$so" ] && echo xanh || echo đỏ)
  echo "--- $1 · $2 · lượt $3 · $xanh · ${so:-0} ca · bỏ qua ${bo:-?}"
  /usr/bin/grep -oE '(KE-HOACH|LECH) .*' "$ra" | cut -c1-200
  if [ "${so:-0}" -lt 13 ] || [ "${bo:-1}" != 0 ] || ! /usr/bin/grep -qE '^(not )?ok [0-9]+ - NB2-AC-2 lô chờ' "$ra"; then echo "lượt hỏng, 40 dòng cuối:"; tail -40 "$ra" | cut -c1-300; SAI=$((SAI + 1)); return; fi
  [ "$xanh" = xanh ] && return
  echo "ca đỏ: $do_ca"; DO=$((DO + 1)); [ "$2" = tat-chi-muc ] && DO_TCM=$((DO_TCM + 1))
  # Đỏ hợp lệ: có NB2-AC-2, không ca nào ngoài hai ca so dãy, mỗi ca đỏ có dòng LECH của chính nó, mọi dòng LECH chỉ khác thứ tự.
  local hop=1 k
  echo "$do_ca" | /usr/bin/grep -q '^NB2-AC-2 lô chờ' || hop=0
  echo "$do_ca" | /usr/bin/grep -qvE '^NB2-AC-2 lô chờ|^NB2-AC-3 chấp thuận qua route' && hop=0
  for k in $(echo "$do_ca" | cut -d' ' -f1); do /usr/bin/grep -q "LECH $k " "$ra" || hop=0; done
  /usr/bin/grep -q 'LECH .*KHÁC NỘI DUNG' "$ra" && hop=0
  [ "$hop" = 1 ] || { echo "đỏ vì lý do khác thứ tự dòng, 40 dòng cuối:"; tail -40 "$ra" | cut -c1-300; SAI=$((SAI + 1)); }
}
chin_luot() { DO=0 DO_TCM=0; for e in thong-ke tat-chi-muc tat-quet-bang; do for n in 1 2 3; do luot "$1" "$e" "$n"; done; done; }

chin_luot dang-co; DO_CO=$DO
bo_thu_tu || do_ "không dựng được bản bỏ thứ tự"
chin_luot bo-thu-tu; DO_BO=$DO
echo "TỔNG KẾT: bản đang có đỏ $DO_CO trên 9 · bản bỏ thứ tự đỏ $DO_BO trên 9, riêng cách tắt chỉ mục $DO_TCM trên 3 · lượt hỏng $SAI"
echo "Ba lượt tắt quét cả bảng chỉ nói bản đang có vẫn xanh: Postgres vốn đọc bằng chỉ mục nên cách này không chứng được chiều đỏ."
[ "$SAI" = 0 ] || do_ "NB16-AC-3 có $SAI lượt hỏng hoặc đỏ vì lý do khác"
[ "$DO_CO" = 0 ] || do_ "NB16-AC-3 bản đang có vẫn đỏ khi đổi cách đọc"
[ "$DO_TCM" = 3 ] || do_ "NB16-AC-3 lệnh ép không còn đổi cách đọc"
echo "ĐẠT NB16-AC-3"
