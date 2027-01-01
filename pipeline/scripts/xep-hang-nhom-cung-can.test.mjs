// xep-hang-nhom-cung-can.test.mjs — GT19 gia-tot-khong-lap-can: migration 189 và bước xếp hạng ghi mã nhóm (AC-5, AC-9, AC-10); GT21 gom-tin-thue-cung-can AC-5.
// DB thử trắng dựng từ migration của nhánh (gia-tot-du-an-fixture.itest.mjs). Chữ bài, mã hàng, số tiền đều bịa.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import { GOC } from "./db-thu-dbv.mjs";
import { M, can, dbCa, donHet, duAn, dungMau, tin, tinS06 } from "./gia-tot-du-an-fixture.itest.mjs";
import { xepHangGia } from "../xep-hang-gia.mjs";

before(dungMau);
after(donHet);

const SQL_189 = readFileSync(join(GOC, "db/migrations/189_ma_nhom_cung_can.sql"), "utf8");
const LUI_189 = readFileSync(join(GOC, "db/migrations/lui/lui-189.sql"), "utf8");
const im = { log: () => {} };
const nhom = async (c, kind = "sale") => Object.fromEntries((await c.query(`SELECT offer_id, same_home_group AS g FROM offer_price_rank WHERE kind = $1 ORDER BY 1`, [kind])).rows.map((r) => [r.offer_id, r.g]));
const coCot = async (c) => (await c.query(`SELECT count(*)::int n FROM information_schema.columns WHERE table_name = 'offer_price_rank' AND column_name = 'same_home_group'`)).rows[0].n === 1;
const hang = async (c) => (await c.query(`SELECT to_jsonb(h) - 'computed_at' - 'run_id' - 'same_home_group' AS r FROM offer_price_rank h ORDER BY offer_id`)).rows.map((x) => x.r);

const chuRieng = (id) => Array.from({ length: 12 }, (_, i) => `${id.replace(/\W/g, "")}tu${i}`).join(" ");
async function bai(c, id, text, nguoi) {
  await c.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ('gt19-snap', 'vn', 'gt19-thu', '{}'::jsonb) ON CONFLICT DO NOTHING`);
  await c.query(`INSERT INTO stg_zalo_posts (post_id, snapshot_id, text, group_name, sender_id, posted_at) VALUES ($1, 'gt19-snap', $2, 'nhóm thử', $3, now() - interval '1 day')`,
    [`${id}-b0`, text, nguoi]);
}
/** 40 tin nền giá 50–70 tr/m²; bốn tin rẻ cùng dự án: g1, g2, g3 chung mã hàng (hai người), le đứng một mình; một tin S06 và một tin thuê cùng chữ. */
async function dung(c) {
  await c.query("SET jit = off"); // DB thử chưa có thống kê nên Postgres biên dịch JIT 5–7 giây mỗi lượt chấm; đầu ra không đổi
  const d = await duAn(c, { ten: "Khu thử GT19" });
  for (let i = 0; i < 40; i++) await tin(c, { id: `nen-${String(i).padStart(2, "0")}`, duAn: d, m2: 60, pn: 2, perm2: (50 + i / 2) * M });
  for (const [id, text, nguoi, perm2] of [
    ["g3", `Mã Z12345 ${chuRieng("g3")}`, "nguoi-1", 40 * M], ["g1", `căn góc #Z12345 ${chuRieng("g1")}`, "nguoi-2", 40.5 * M],
    ["g2", `Z12345 ${chuRieng("g2")}`, "nguoi-1", 40 * M], ["le", chuRieng("le"), "nguoi-3", 40 * M]]) {
    await tin(c, { id, duAn: d, m2: 60, pn: 2, perm2 });
    await bai(c, id, text, nguoi);
  }
  await tinS06(c, { id: "s06", duAn: d, m2: 60, pn: 2, perm2: 40 * M });
  for (let i = 0; i < 14; i++) await tin(c, { id: `thue-${i}`, duAn: d, kind: "rent_lt", m2: 60, pn: 2, perm2: (200 + i * 10) * 1000 });
  for (const id of ["thue-0", "thue-1"]) await bai(c, id, `Z12345 ${chuRieng(id)}`, "nguoi-1");
  return d;
}
const nhomKhacNull = (g) => Object.fromEntries(Object.entries(g).filter(([, v]) => v !== null));

test("GT19-AC-10 189 áp hai lần, lui-189 áp hai lần, áp lại: cột có, mất, có; dữ liệu khác không đổi", async () => {
  const c = await dbCa();
  await dung(c);
  assert.equal(await coCot(c), true, "DB dựng từ migration phải có cột");
  await xepHangGia(c, im);
  const truoc = await hang(c);
  for (const [sql, co] of [[SQL_189, true], [LUI_189, false], [LUI_189, false], [SQL_189, true], [SQL_189, true]]) {
    await c.query(sql);
    assert.equal(await coCot(c), co);
    assert.deepEqual(await hang(c), truoc);
  }
});

test("GT19-AC-5 tin cùng căn mang mã nhỏ nhất của nhóm; tin lẻ, tin S06 để trống; chạy hai lượt 0 mã đổi", async () => {
  const c = await dbCa();
  await dung(c);
  const r = await xepHangGia(c, im);
  const nhan = (await c.query(`SELECT offer_id FROM offer_price_rank WHERE nhan IS NOT NULL`)).rows.map((x) => x.offer_id);
  for (const id of ["g1", "g2", "g3", "le", "s06", "thue-0", "thue-1"]) assert.ok(nhan.includes(id), `thước mù: ${id} phải mang nhãn`);
  const g = await nhom(c);
  assert.deepEqual(nhomKhacNull(g), { g1: "g1", g2: "g1", g3: "g1" });
  assert.deepEqual({ tin: r.nhomCungCan.tin >= 4, nhom: r.nhomCungCan.nhom }, { tin: true, nhom: 1 });
  await xepHangGia(c, im);
  assert.deepEqual(await nhom(c), g, "lượt hai không được đổi mã nào");
});

test("GT19-AC-5 tin nhỏ nhất rời tập: nhóm còn lại nhận mã mới, không dòng nào trỏ vào tin đã rời", async () => {
  const c = await dbCa();
  await dung(c);
  await xepHangGia(c, im);
  await c.query(`UPDATE sale_offer_records SET price_perm2 = 90000000, price_vnd = 5400000000 WHERE offer_id = 'g1'`);
  await xepHangGia(c, im);
  assert.deepEqual(nhomKhacNull(await nhom(c)), { g2: "g2", g3: "g2" });
});

test("GT19-AC-9 DB chưa áp 189: ghi hạng như cũ, in đúng một dòng", async () => {
  const c = await dbCa();
  await dung(c);
  await xepHangGia(c, im);
  const truoc = await hang(c);
  await c.query(LUI_189);
  const dong = [];
  const r = await xepHangGia(c, { log: (s) => dong.push(s) });
  assert.equal(r.nhomCungCan, null);
  assert.deepEqual(await hang(c), truoc);
  assert.deepEqual(dong.filter((s) => /cùng căn/.test(s)), ["xep-hang-gia: chưa áp 189 — bỏ nhóm cùng căn"]);
});

const NEM = [
  ["hàm ném lỗi", async () => { throw new Error("hỏng cố ý"); }],
  ["câu SQL lỗi làm hỏng giao dịch", async (c) => { await c.query("SELECT 1 / 0"); }],
];
for (const [ten, gomNhom] of NEM) test(`GT19-AC-5 phần gom hỏng (${ten}): hạng vẫn ghi đủ, mã nhóm trống, một dòng cảnh báo`, async () => {
  const c = await dbCa();
  await dung(c);
  await xepHangGia(c, im);
  const truoc = await hang(c);
  const dong = [];
  const r = await xepHangGia(c, { log: (s) => dong.push(s), gomNhom });
  assert.equal(r.nhomCungCan, null);
  assert.deepEqual(await hang(c), truoc);
  assert.deepEqual(nhomKhacNull(await nhom(c)), {});
  assert.equal(dong.filter((s) => /CẢNH BÁO.*nhóm cùng căn/.test(s)).length, 1, dong.join("\n"));
});

test("GT19-AC-5 chiều đỏ: bản sao không bọc phần gom bằng điểm lưu thì gom hỏng làm mất bảng hạng mới", async () => {
  const tep = new URL("../xep-hang-gia.mjs", import.meta.url);
  let s = readFileSync(tep, "utf8");
  for (const cau of ['await c.query("SAVEPOINT nhom_cung_can");', 'await c.query("ROLLBACK TO SAVEPOINT nhom_cung_can");', 'await c.query("RELEASE SAVEPOINT nhom_cung_can");']) {
    assert.ok(s.includes(cau), `đột biến rỗng: không thấy «${cau}»`);
    s = s.replaceAll(cau, "");
  }
  s = s.replace(/from "(\.[^"]+)"/g, (_, x) => `from "${new URL(x, tep).href}"`).replace(/import\("(\.[^"]+)"\)/g, (_, x) => `import("${new URL(x, tep).href}")`)
    .replaceAll("import.meta.url", JSON.stringify(tep.href)).replace('from "pg"', `from "${import.meta.resolve("pg")}"`);
  const d = mkdtempSync(join(tmpdir(), "gt19-xh-"));
  try {
    const p = join(d, "ban-sao.mjs");
    writeFileSync(p, s);
    const pha = await import(pathToFileURL(p).href);
    const c = await dbCa();
    await dung(c);
    const chay = pha.xepHangGia(c, { ...im, gomNhom: NEM[1][1] });
    await assert.rejects(chay, /current transaction is aborted/, "không có điểm lưu thì cả lượt phải hỏng");
    assert.equal((await c.query(`SELECT count(*)::int n FROM offer_price_rank`)).rows[0].n, 0);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

// ---- GT21 gom-tin-thue-cung-can, AC-5: gom thuê ở điểm lưu riêng, dấu ảnh ----
const gomThat = async (c, loaiTin, anh) => {
  const { docTinCungCan } = await import("../lib/doc-tin-cung-can.mjs"), { gomCungCan } = await import("../lib/nhom-cung-can.mjs");
  const ds = await docTinCungCan(c, { loaiTin, anh });
  return { tin: ds.length, nhom: gomCungCan(ds, { moiTin: anh?.values() }) };
};
const thueNem = async (c, loaiTin, anh) => { if (loaiTin === "rent_lt") await c.query("SELECT 1 / 0"); return gomThat(c, loaiTin, anh); };
const NHOM_BAN = { g1: "g1", g2: "g1", g3: "g1" };
/** Thêm hai tin thuê thiếu m², khác người, chữ khác hẳn, chung đúng một tệp ảnh; `anh-a` còn một ảnh riêng, và một bài có cột ảnh không phải mảng. */
async function themAnh(c, d) {
  for (const [id, nguoi, gia] of [["anh-a", "nguoi-7", 11.8 * M], ["anh-b", "nguoi-8", 12 * M], ["anh-c", "nguoi-9", 12 * M]]) {
    await tin(c, { id, duAn: d, kind: "rent_lt", pn: 2, gia });
    await bai(c, id, chuRieng(id), nguoi);
    await c.query(`UPDATE sale_offer_records SET seller_ref = $2 WHERE offer_id = $1`, [id, nguoi]);
  }
  const anh = (...x) => JSON.stringify(x.map((sha256) => ({ url: "u", sha256 })));
  for (const [id, x] of [["anh-a", anh("chung", "rieng")], ["anh-b", anh("chung", null)], ["anh-c", "{}"]]) await c.query(`UPDATE stg_zalo_posts SET media_files = $2 WHERE post_id = $1 || '-b0'`, [id, x]);
}

test("GT21-AC-5 tin bán và tin thuê cùng mã hàng thành hai nhóm riêng; tin thuê thiếu m² chung ảnh thành một nhóm; chạy hai lượt 0 mã đổi", async () => {
  const c = await dbCa();
  await themAnh(c, await dung(c));
  const dong = [], r = await xepHangGia(c, { log: (s) => dong.push(s) });
  const nhan = (await c.query(`SELECT offer_id FROM offer_price_rank WHERE nhan IS NOT NULL`)).rows.map((x) => x.offer_id);
  for (const id of ["anh-a", "anh-b", "anh-c", "thue-0", "thue-1"]) assert.ok(nhan.includes(id), `thước mù: ${id} phải mang nhãn`);
  assert.deepEqual(nhomKhacNull(await nhom(c)), NHOM_BAN);
  const thue = await nhom(c, "rent_lt");
  assert.deepEqual(nhomKhacNull(thue), { "anh-a": "anh-a", "anh-b": "anh-a", "thue-0": "thue-0", "thue-1": "thue-0" });
  assert.deepEqual([r.nhomCungCan.nhom, r.nhomCungCanThue.nhom], [1, 2]);
  assert.equal(dong.filter((s) => /tin bán S03 vào 1 nhóm/.test(s)).length, 1, dong.join("\n"));
  assert.equal(dong.filter((s) => /tin thuê S03 vào 2 nhóm/.test(s)).length, 1, dong.join("\n"));
  await xepHangGia(c, im);
  assert.deepEqual(await nhom(c, "rent_lt"), thue);
});

test("GT21-AC-5 gom thuê hỏng: nhóm bán và hạng vẫn ghi đủ, một dòng cảnh báo", async () => {
  const c = await dbCa();
  await dung(c);
  await xepHangGia(c, im);
  const truoc = await hang(c), dong = [];
  const r = await xepHangGia(c, { log: (s) => dong.push(s), gomNhom: thueNem });
  assert.deepEqual([r.nhomCungCan.nhom, r.nhomCungCanThue], [1, null]);
  assert.deepEqual(await hang(c), truoc);
  assert.deepEqual([nhomKhacNull(await nhom(c)), nhomKhacNull(await nhom(c, "rent_lt"))], [NHOM_BAN, {}]);
  assert.equal(dong.filter((s) => /CẢNH BÁO.*nhóm tin thuê hỏng/.test(s)).length, 1, dong.join("\n"));
  assert.equal(dong.filter((s) => /CẢNH BÁO/.test(s)).length, 1, dong.join("\n"));
});

test("GT21-AC-5 DB chưa có cột ảnh: nhóm theo mã vẫn ghi, chỉ mất dấu ảnh, một dòng cảnh báo", async () => {
  const c = await dbCa();
  await themAnh(c, await dung(c));
  await c.query("ALTER TABLE stg_zalo_posts RENAME COLUMN media_files TO media_files_cu");
  const dong = [];
  await xepHangGia(c, { log: (s) => dong.push(s) });
  assert.deepEqual([nhomKhacNull(await nhom(c)), nhomKhacNull(await nhom(c, "rent_lt"))], [NHOM_BAN, { "thue-0": "thue-0", "thue-1": "thue-0" }]);
  assert.deepEqual(dong.filter((s) => /CẢNH BÁO/.test(s)).map((s) => s.slice(0, 82)), ["xep-hang-gia: CẢNH BÁO không đọc được ảnh tin S03, gom không có dấu ảnh: bảng bài S"]);
});

test("GT21-AC-5 chiều đỏ: bản sao gom bán và thuê chung một điểm lưu thì gom thuê hỏng làm nhóm bán trống", async () => {
  const c = await dbCa();
  await dung(c);
  const tep = new URL("../xep-hang-gia.mjs", import.meta.url);
  let s = readFileSync(tep, "utf8");
  const cu = 'log("xep-hang-gia: chưa áp 189 — bỏ nhóm cùng căn"); return { ban: null, thue: null, anh: null }; }';
  assert.equal(s.split(cu).length, 2, "đột biến phải khớp đúng một chỗ");
  s = s.replace('await c.query("SAVEPOINT nhom_cung_can");', "").replace('await c.query("RELEASE SAVEPOINT nhom_cung_can");', "").replace(cu, `${cu}\n  await c.query("SAVEPOINT nhom_cung_can");`)
    .replace(/from "(\.[^"]+)"/g, (_, x) => `from "${new URL(x, tep).href}"`).replace(/import\("(\.[^"]+)"\)/g, (_, x) => `import("${new URL(x, tep).href}")`)
    .replaceAll("import.meta.url", JSON.stringify(tep.href)).replace('from "pg"', `from "${import.meta.resolve("pg")}"`);
  const d = mkdtempSync(join(tmpdir(), "gt21-xh-"));
  try {
    const p = join(d, "ban-sao.mjs");
    writeFileSync(p, s);
    await (await import(pathToFileURL(p).href)).xepHangGia(c, { ...im, gomNhom: thueNem });
    assert.deepEqual(nhomKhacNull(await nhom(c)), {}, "chung một điểm lưu mà nhóm bán vẫn còn: ca gom thuê hỏng không canh được gì");
  } finally { rmSync(d, { recursive: true, force: true }); }
});
