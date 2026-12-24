// so-tu-vung.mjs — PB44-AC-5 (dat-tra-nhom-land): migration 184 đổi đúng một dòng của ref_lookup, áp lại được, lùi được.
// Chạy trên DB dùng một lần dựng từ mọi migration của cây (rang/chay.sh so-tu-vung). DB ấy đã có 184, nên bước đầu lùi về trước 184.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { checkDb, readMappings } from "../../../pipeline/lib/vocab-core.mjs";

const GOC = new URL("../../../", import.meta.url);
const pg = createRequire(new URL("pipeline/package.json", GOC))("pg");
const url = process.env.DATABASE_URL ?? "";
if (!/^oneinvest_suite_/.test(url.split("?")[0].split("/").pop() ?? "")) {
  console.error("PB44 từ chối chạy: DATABASE_URL phải trỏ DB thử oneinvest_suite_*");
  process.exit(2);
}
const doc = (tep) => readFileSync(new URL(`db/migrations/${tep}`, GOC), "utf8");
const AP = doc("184_loai_hinh_dat_nhom_land.sql"), LUI = doc("lui/lui-184.sql");
const reg = readMappings(new URL(".", GOC).pathname);
// Câu nạp ref_* phải ở cấp ngoài cùng, đầu dòng: bộ rút CAU_REF của pipeline/scripts/vocab-db.itest.mjs chỉ đọc dạng ấy. Mẫu lấy thẳng từ tệp đó.
const mau = /const CAU_REF = \/(.+)\/gm;/.exec(readFileSync(new URL("pipeline/scripts/vocab-db.itest.mjs", GOC), "utf8"))?.[1];
assert.ok(mau, "PB44 không đọc được mẫu CAU_REF của vocab-db.itest.mjs");
const rut = (sql) => (sql.match(new RegExp(mau, "gm")) ?? []).length;
assert.equal(rut(AP), 1, "PB44 bộ rút của vocab-db.itest không đọc được câu của 184");
assert.equal(rut(AP.replace(/^INSERT/m, "  INSERT")), 0, "PB44 chiều đỏ: câu thụt lề vẫn được rút");
const c = new pg.Client({ connectionString: url });
await c.connect();

const chup = async () => new Map((await c.query("SELECT * FROM ref_lookup ORDER BY lookup_name, lookup_value")).rows.map((r) => [`${r.lookup_name} · ${r.lookup_value}`, r]));
const khac = (a, b) => [...new Set([...a.keys(), ...b.keys()])].filter((k) => JSON.stringify(a.get(k)) !== JSON.stringify(b.get(k)));
const lechSo = async () => (await checkDb(c, reg)).map((x) => x.msg);
/** Áp một câu rồi soát: chỉ dòng đất được đổi, và chỉ cột giá trị chuẩn. */
async function apVaSoat(sql) {
  const truoc = await chup();
  await c.query(sql);
  const sau = await chup();
  const doi = khac(truoc, sau);
  if (doi.length > 1 || (doi.length === 1 && doi[0] !== "property_type · land")) throw new Error(`PB44 migration đổi quá một dòng: ${doi.join(", ")}`);
  return { truoc, sau, doi };
}

try {
  await c.query(LUI);
  const goc = await chup();
  const dat = goc.get("property_type · land");
  assert.equal(dat?.standard_lookup_value, "UnimprovedLand", "PB44 trạng thái trước 184 không đúng giá trị 043 đã nạp");
  // Chiều đỏ 1: chưa áp mà sổ đã đổi.
  const chuaAp = await lechSo();
  assert.equal(chuaAp.length, 1, `PB44 trước 184 phải lệch đúng một chỗ: ${chuaAp.join(" | ")}`);
  assert.match(chuaAp[0], /^ref_lookup lệch sổ ở property_type · land/);

  const lan1 = await apVaSoat(AP);
  assert.deepEqual(lan1.doi, ["property_type · land"]);
  assert.deepEqual(lan1.sau.get("property_type · land"), { ...dat, standard_lookup_value: "Land (PropertyType)" }, "PB44 migration đổi cột khác ngoài giá trị chuẩn");
  assert.equal(dat.label_vi, "Đất");
  assert.deepEqual(await lechSo(), [], "PB44 sau 184 sổ và DB còn lệch");
  const lan2 = await c.query(AP);
  assert.equal(lan2.rowCount, 0, "PB44 áp lần hai còn đổi dòng");
  assert.deepEqual(khac(lan1.sau, await chup()), []);

  await c.query(LUI);
  assert.deepEqual(khac(goc, await chup()), [], "PB44 lùi không về đúng bản trước khi áp");

  // Chiều đỏ 2: bản chép của migration sửa thêm dòng căn hộ.
  await c.query("BEGIN");
  const themDong = AP.replace("('property_type', 'land', 'Land (PropertyType)', 'Đất', false, 3)", "$&,\n  ('property_type', 'apartment', 'Apartment', 'Căn hộ', false, 1)");
  assert.notEqual(themDong, AP);
  await assert.rejects(apVaSoat(themDong), /PB44 migration đổi quá một dòng: property_type · apartment, property_type · land/);
  await c.query("ROLLBACK");

  await c.query(AP); // trả về trạng thái đủ mọi migration cho phép kiểm chạy sau
  console.log("PB44-AC-5 áp 184: 1 dòng đổi (property_type · land), áp lại 0 dòng, 0 lệch sổ, lùi về đúng bản trước");
} finally {
  await c.end();
}
