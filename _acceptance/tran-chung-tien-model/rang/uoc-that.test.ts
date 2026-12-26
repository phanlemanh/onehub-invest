// uoc-that.test.ts — E4(b) (AC-4): trên lời đọc gộp thật, token vào ước lúc giữ chỗ không bao giờ thấp hơn token vào nhà cung cấp tính.
// Lấy 1.000 lời mới nhất có ảnh và 1.000 lời mới nhất không ảnh từ silver_labels, dựng lại đúng thân yêu cầu từ chữ bài và số ảnh đã ghi
// (ảnh thay bằng tệp một byte: phép ước chỉ đếm số ảnh). Chỉ in số, không in chữ bài. Chạy trên bản chép DB máy thu (rang/chay.sh khong-biet-tien).
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import pg from "../../../agent/node_modules/pg/lib/index.js";
import { noiDungAnthropic } from "../../../agent/src/enrich/doc-gop-s03/doc.js";
import { HUONG_DAN, PROMPT_VERSION } from "../../../agent/src/enrich/doc-gop-s03/prompt.js";
import { docTheTheoPost } from "../../../agent/src/enrich/doc-gop-s03/the.js";
import { demChuAnh, uocTokenVao } from "../../../agent/src/runtime/goi-model.js";

type Lan = { post_id: string; text_hash: string; anh: number; that: number };
type Nhom = "co" | "khong";
type Do = Lan & { uoc: number; uocBoAnh: number };
const tam = mkdtempSync(join(tmpdir(), "ht87-uoc-"));
const tep = join(tam, "a.jpg");
writeFileSync(tep, "x");
let db: pg.Client;
const ket: Record<Nhom, Do[]> = { co: [], khong: [] };
const MOI_NHOM = 1000;

before(async () => {
  db = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();
  for (const nhom of ["co", "khong"] as const) {
    // Lấy dư: bài đã đổi chữ sau khi đọc thì không so được.
    const { rows } = await db.query<Lan>(
      `SELECT post_id, text_hash, (probabilities->>'so_anh')::int AS anh, (probabilities->>'token_vao')::int AS that FROM silver_labels
       WHERE source_code = 'S03' AND prompt_version = $1 AND (probabilities->>'token_vao')::int > 0 AND ((probabilities->>'so_anh')::int > 0) = $2
       ORDER BY labeled_at DESC LIMIT $3`, [PROMPT_VERSION, nhom === "co", MOI_NHOM * 2]);
    const the = new Map((await docTheTheoPost(db as never, [...new Set(rows.map((r) => r.post_id))])).map((t) => [t.post_id, t]));
    for (const r of rows) {
      const t = the.get(r.post_id);
      if (!t || t.text_hash !== r.text_hash || ket[nhom].length >= MOI_NHOM) continue;
      const anh = Array.from({ length: r.anh }, () => ({ tep, mime: "image/jpeg", sha256: "" }));
      const d = demChuAnh([HUONG_DAN, [{ role: "user", content: noiDungAnthropic({ ...t, anh }) }], undefined]);
      assert.equal(d.soAnh, r.anh);
      ket[nhom].push({ ...r, uoc: uocTokenVao(d), uocBoAnh: uocTokenVao({ ...d, soAnh: 0 }) });
    }
  }
});
after(async () => { await db.end(); rmSync(tam, { recursive: true, force: true }); });

const thap = (ds: Do[], cot: "uoc" | "uocBoAnh") => ds.filter((d) => d[cot] < d.that).length;
test("E4(b) 2.000 lời thật, hai nhóm ảnh: 0 lời ước thấp hơn token thật", () => {
  for (const [ten, ds] of Object.entries(ket)) {
    const ti = ds.map((d) => d.uoc / d.that).sort((a, b) => a - b);
    console.log(`# ${ten} ảnh: ${ds.length} lời, ước/thật nhỏ nhất ${ti[0]?.toFixed(2)}, giữa ${ti[ti.length >> 1]?.toFixed(2)}, lớn nhất ${ti.at(-1)?.toFixed(2)}; ảnh nhiều nhất ${Math.max(0, ...ds.map((d) => d.anh))}`);
    assert.ok(ds.length >= 500, `nhóm ${ten} ảnh chỉ có ${ds.length} lời`);
  }
  const tat = [...ket.co, ...ket.khong];
  assert.ok(tat.length >= 2000, `chỉ so được ${tat.length} lời, cần 2.000`);
  assert.equal(thap(tat, "uoc"), 0, `${thap(tat, "uoc")} lời ước thấp hơn thật`);
});
// Lời đọc gộp chỉ có tối đa một ảnh nên phần dư của chữ che được ảnh ước thiếu. Ca này tách riêng phần ảnh: khớp đường thẳng token theo byte ở
// nhóm không ảnh, trừ phần chữ ấy khỏi token thật. Dung sai là phần lệch lớn nhất của chính đường thẳng ở nhóm không ảnh.
test("E4(b) token của riêng một ảnh không vượt mức tính cho mỗi ảnh", () => {
  const tb = (ds: number[]) => ds.reduce((a, b) => a + b, 0) / ds.length;
  const x = ket.khong.map((d) => d.uocBoAnh), y = ket.khong.map((d) => d.that), mx = tb(x), my = tb(y);
  const doc = x.reduce((s, v, i) => s + (v - mx) * (y[i] - my), 0) / x.reduce((s, v) => s + (v - mx) ** 2, 0);
  const chu = (d: Do) => my + doc * (d.uocBoAnh - mx);
  const saiSo = Math.max(...ket.khong.map((d) => d.that - chu(d)));
  const anh = Math.max(...ket.co.map((d) => (d.that - chu(d)) / d.anh));
  const muc = uocTokenVao({ chu: "", soAnh: 1 }) - uocTokenVao({ chu: "", soAnh: 0 });
  console.log(`# ảnh tốn nhiều nhất khoảng ${Math.round(anh)} token, sai số ${Math.round(saiSo)}, mức tính ${muc}`);
  assert.ok(anh <= muc + saiSo, `${Math.round(anh)} > ${muc} + ${Math.round(saiSo)}`);
  assert.ok(anh > 2000, "ảnh lớn nhất của mẫu phải đủ lớn để phép đo có nghĩa");
});
test("E4(b) chiều đỏ: bỏ ảnh khỏi phép ước thì có lời ước thấp hơn thật", () => {
  const n = thap(ket.co, "uocBoAnh");
  console.log(`# bỏ ảnh: ${n} lời ước thấp hơn thật`);
  assert.ok(n > 0);
});
