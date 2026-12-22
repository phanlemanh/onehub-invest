// tin-anh-len-cloud.itest.mjs — HT69 chan-tin-anh-len-cloud E3, E5, E6, E7, E9: dòng con và ảnh công khai của tin S03 đọc từ bài chỉ có
// ảnh ở lại máy thu. CHỈ chạy trong cụm PostGIS dùng một lần (DB trống dựng từ mọi migration):
//   bash db/db-thu.sh oneinvest_suite_ht69 --chay-trong node --test --test-concurrency=1 pipeline/tests/tin-anh-len-cloud.itest.mjs
// Mỗi ca một DB máy thu riêng (chép từ DB lượt). Tin ghi qua bảng thật, view 119 và 158 thật tự nhận ra tin ảnh. «Cloud giả» là DB
// Postgres thứ hai trong cùng cụm. Model, thùng là bản giả. Không lời gọi nào ra ngoài.
import { strict as assert } from "node:assert";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { pathToFileURL } from "node:url";

import pg from "pg";
import sharp from "sharp";

import * as DUNG from "../anh-cong-khai.mjs";
import * as MAU from "../lib/anh-cong-khai-mau.mjs";
import { taoDich } from "../lib/day-anh.mjs";
import * as DO from "../scripts/do-anh-cong-khai.mjs";
import * as THUOC from "../scripts/do-tin-anh-len-cloud.mjs";
import * as DON from "../scripts/don-anh-tin-anh.mjs";
import * as SC from "../sync-cloud.mjs";
import { banSaoMoDun } from "./fixtures/ban-sao-mo-dun.mjs";
import { moCloudGia, urlDb } from "./fixtures/cloud-gia-pg.mjs";
import { gieoAnh, gieoCongKhai, gieoTinAnh, gieoTinThuong, themBaiChu } from "./fixtures/tin-anh-thu.mjs";

if (!process.env.DB_THU_CONTAINER || !/\/oneinvest_suite_[a-z0-9_]+$/.test(process.env.DATABASE_URL ?? ""))
  throw new Error("tin-anh-len-cloud.itest: chỉ chạy trong cụm dùng một lần — bash db/db-thu.sh oneinvest_suite_ht69 --chay-trong …");
const GOC = join(import.meta.dirname, "..", "..");
const DB_LUOT = new URL(process.env.DATABASE_URL).pathname.slice(1);
const DB_MAU_THU = "ht69_mau";
const TU_DIEN = [{ code: "S09", realName: "Nguonthu Gia", wholeOnly: false }];
const SNAP = "actx__s03__thu";
const url = (tep) => pathToFileURL(join(GOC, "pipeline", tep));
const DIEU_KIEN = '        AND NOT (${laTinAnh("o.offer_id")})\n';

let sys, tam, kho;
const moDb = [];
before(async () => {
  sys = new pg.Client({ connectionString: urlDb("postgres") });
  await sys.connect();
  // Phiên nền của cụm (tiện ích chạy lịch) giữ DB lượt nên không chép thẳng được: ngắt phiên, chép MỘT bản mẫu rồi khoá kết nối vào mẫu.
  await sys.query("SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = $1 AND pid <> pg_backend_pid()", [DB_LUOT]);
  await sys.query(`CREATE DATABASE ${DB_MAU_THU} TEMPLATE "${DB_LUOT}"`);
  await sys.query(`ALTER DATABASE ${DB_MAU_THU} WITH ALLOW_CONNECTIONS false`);
  tam = mkdtempSync(join(tmpdir(), "ht69-"));
  kho = join(tam, "kho");
  mkdirSync(join(kho, "actx", SNAP, "media"), { recursive: true });
});
after(async () => {
  for (const c of moDb) await c.end().catch(() => {});
  await sys?.end();
  if (tam) rmSync(tam, { recursive: true, force: true });
});

let nDb = 0;
/** DB máy thu mới cho một ca, chép từ DB lượt; từ điển tên nguồn luôn có một tên BỊA. */
async function mayThu() {
  const ten = `ht69_may_${++nDb}`;
  await sys.query(`CREATE DATABASE ${ten} TEMPLATE ${DB_MAU_THU}`);
  const c = new pg.Client({ connectionString: urlDb(ten), types: SC.localTypes });
  await c.connect();
  moDb.push(c);
  await c.query(`INSERT INTO source_registry (code, real_name, label_vi) VALUES ('S97', 'Nguonthu Gia', 'Thử') ON CONFLICT (code) DO NOTHING`);
  return c;
}
let nAnh = 0;
async function tepAnh() {
  const f = `a${++nAnh}.jpg`;
  writeFileSync(join(kho, "actx", SNAP, "media", f),
    await sharp({ create: { width: 800, height: 600, channels: 3, background: { r: 200, g: (nAnh * 37) % 250, b: 90 } } }).jpeg().toBuffer());
  return `${SNAP}/media/${f}`;
}
const thuMucMoi = (ten) => mkdtempSync(join(tam, `${ten}-`));
const so = async (c, sql, v) => (await c.query(sql, v)).rows[0].n;
const demBang = (c, bang) => so(c, `SELECT count(*)::int AS n FROM ${bang}`);
/** Một lượt dựng ảnh trong giao dịch; trả số đếm, số lời gọi model, tệp đẩy ra. */
async function dung(c, mod = DUNG, them = {}) {
  const d = thuMucMoi("dich");
  const goi = [];
  await c.query("BEGIN");
  try {
    const dem = await mod.dungAnhCongKhai(c, { goc: kho, nguon: ["S03"], dich: taoDich({ loai: "thu-muc", thuMuc: d }), model: "haiku", runId: "ht69",
      goiModel: async (t) => { goi.push(t); return { giay_to: false, lo_nguon: false, quote: "phòng" }; }, ...them });
    await c.query("COMMIT");
    return { dem, goi: goi.length, tep: readdirSync(d) };
  } catch (loi) {
    await c.query("ROLLBACK");
    return { loi, goi: goi.length, tep: readdirSync(d) };
  }
}

// ───── E3 · AC-3: trọn một lượt đồng bộ vào cloud giả
const FILL_THU = ["areas", "sale_offers", "media_public", "offer_area_band"];
const HAI_BANG = { media_public: "resource_record_key", offer_area_band: "offer_id" };
/** Bản sao mô-đun đồng bộ như trước vòng: hai bảng không có bộ lọc tin ảnh. */
const syncTruocVong = () => banSaoMoDun(url("sync-cloud.mjs"),
  `  media_public: \`\${q("resource_record_key")} NOT IN (\${TIN_ANH})\`,\n  offer_area_band: \`\${q("offer_id")} NOT IN (\${TIN_ANH})\`,\n`, "");
let nCloud = 0;
async function capDongBo() {
  const c = await mayThu();
  await c.query(`INSERT INTO areas (id, region_type, name, country_code) VALUES ('vn-a', 'ward', 'A', 'VN') ON CONFLICT (id) DO NOTHING`);
  await gieoTinAnh(c, "ht69-anh", { dai: [50, 55] }); await gieoCongKhai(c, "ht69-anh");
  await gieoTinThuong(c, "ht69-thuong"); await gieoCongKhai(c, "ht69-thuong");
  const cloud = await moCloudGia({ sys, local: c, ten: `ht69_cloud_${++nCloud}`, fill: FILL_THU });
  moDb.push(cloud.client);
  const chay = (kieu, mod = SC) => mod.syncOnce({ local: c, exec: cloud.exec, log: () => {}, sourceEntries: TU_DIEN, fill: FILL_THU, kieu, env: {} });
  return { c, cloud, chay };
}
const dongCua = async (cl, t) => (await cl.query(`SELECT row_to_json(x)::text AS j FROM ${t} x ORDER BY ${HAI_BANG[t]}`)).rows.map((r) => r.j);
const maTin = async (cl, t) => (await cl.query(`SELECT ${HAI_BANG[t]} AS k FROM ${t} ORDER BY 1`)).rows.map((r) => r.k);
/** Bảng nào trên cloud giả còn dòng của tin ảnh. */
async function bangConTinAnh(cl) {
  const ra = [];
  for (const t of Object.keys(HAI_BANG)) if ((await maTin(cl, t)).includes("ht69-anh")) ra.push(t);
  return ra;
}

for (const kieu of ["tron", "tang-dan"]) {
  test(`HT69-AC-3 cloud giả mất dòng tin ảnh, kiểu ${kieu}: bốn dòng còn đúng hai dòng tin thường, giá trị bằng từng cột`, { timeout: 180_000 }, async () => {
    const { c, cloud, chay } = await capDongBo();
    // Trạng thái trước vòng dựng bằng chính lượt đồng bộ cũ: bốn dòng trên cloud giả, sổ băm khớp bốn dòng ấy.
    await (await syncTruocVong().then((m) => chay("tron", m)));
    for (const t of Object.keys(HAI_BANG)) assert.deepEqual(await maTin(cloud.client, t), ["ht69-anh", "ht69-thuong"], `HT69-AC-3: trước lượt, cloud giả thiếu dòng ở ${t}`);
    assert.equal(await so(c, "SELECT count(*)::int AS n FROM cloud_sync_ledger WHERE tbl IN ('media_public', 'offer_area_band')"), 4, "HT69-AC-3: sổ băm chưa khớp bốn dòng");
    const r = await chay(kieu);
    assert.equal(r.kieu, kieu);
    for (const [t, cot] of Object.entries(HAI_BANG)) {
      assert.deepEqual(await maTin(cloud.client, t), ["ht69-thuong"], `HT69-AC-3 ${kieu}: ${t} trên cloud giả`);
      const may = (await c.query(`SELECT row_to_json(x)::text AS j FROM ${t} x WHERE ${cot} = 'ht69-thuong'`)).rows.map((x) => JSON.parse(x.j));
      assert.deepEqual((await dongCua(cloud.client, t)).map((x) => JSON.parse(x)), may, `HT69-AC-3 ${kieu}: dòng tin thường ở ${t} đổi giá trị`);
    }
    assert.deepEqual((await cloud.client.query("SELECT offer_id FROM sale_offers")).rows.map((x) => x.offer_id), ["ht69-thuong"]);
  });
}

test("HT69-AC-3 thêm bài chữ thì lên lại: tin ảnh nhận bài chữ, lượt tăng dần sau đưa dòng trở lại hai bảng", { timeout: 180_000 }, async () => {
  const { c, cloud, chay } = await capDongBo();
  await chay("tron");
  assert.deepEqual(await bangConTinAnh(cloud.client), []);
  await themBaiChu(c, "ht69-anh");
  await chay("tang-dan");
  assert.deepEqual(await bangConTinAnh(cloud.client), ["media_public", "offer_area_band"], "HT69-AC-3: tin hết là tin ảnh mà dòng chưa lên lại");
});

test("HT69-AC-3 chiều đỏ: bỏ hai mục thì dòng tin ảnh ở lại cloud giả, nêu media_public và offer_area_band", { timeout: 180_000 }, async () => {
  const { cloud, chay } = await capDongBo();
  await chay("tron", await syncTruocVong());
  assert.deepEqual(await bangConTinAnh(cloud.client), ["media_public", "offer_area_band"], "HT69-AC-3 chiều đỏ: bản sao bỏ hai mục phải để lọt ở đúng hai bảng");
  await chay("tron");
  assert.deepEqual(await bangConTinAnh(cloud.client), [], "HT69-AC-3 chiều đỏ: bản thật trên cùng dữ liệu phải sạch");
});

// ───── E5 · AC-5: bộ dựng ảnh
async function haiTinCoAnh(c) {
  await gieoTinAnh(c, "ht69-anh"); await gieoTinThuong(c, "ht69-thuong");
  return { anh: await gieoAnh(c, "ht69-anh", await tepAnh()), thuong: await gieoAnh(c, "ht69-thuong", await tepAnh()) };
}
/** Mã tin ảnh có mặt ở media_public hay media_anh_kiem. */
const lotTinAnh = async (c) => (await c.query(`SELECT 'media_public ' || resource_record_key AS x FROM media_public WHERE resource_record_key = 'ht69-anh'
  UNION ALL SELECT 'media_anh_kiem ' || m.resource_record_key FROM media_anh_kiem k JOIN media m USING (media_key) WHERE m.resource_record_key = 'ht69-anh' ORDER BY 1`)).rows.map((r) => r.x);

test("HT69-AC-5 bộ dựng bỏ qua tin ảnh: không dòng, không tệp, không lời gọi model; tin thường đủ một dòng một tệp", { timeout: 120_000 }, async () => {
  const c = await mayThu();
  await haiTinCoAnh(c);
  const r = await dung(c);
  assert.ifError(r.loi);
  assert.deepEqual(await lotTinAnh(c), [], "HT69-AC-5: tin ảnh có dòng");
  assert.deepEqual([r.dem.tin_anh, r.dem.tin, r.dem.cong_khai, r.goi, r.tep.length], [1, 1, 1, 1, 1], "HT69-AC-5: tin_anh · tin xét · công khai · gọi model · tệp");
  assert.deepEqual((await c.query("SELECT resource_record_key AS k FROM media_public")).rows.map((x) => x.k), ["ht69-thuong"]);
  assert.equal(await demBang(c, "media_anh_kiem"), 1);
  // Phạm vi của lượt: chỉ đếm tin ảnh trong offerIds.
  assert.equal((await dung(c, DUNG, { offerIds: ["ht69-thuong"] })).dem.tin_anh, 0, "HT69-AC-5: tin_anh phải theo offerIds của lượt");
});

test("HT69-AC-5 chiều đỏ: bản sao bỏ điều kiện thì tin ảnh ra công khai, nêu mã tin thử", { timeout: 120_000 }, async () => {
  const hong = await banSaoMoDun(url("anh-cong-khai.mjs"), DIEU_KIEN, "");
  const c = await mayThu();
  await haiTinCoAnh(c);
  const r = await dung(c, hong);
  assert.ifError(r.loi);
  assert.deepEqual(await lotTinAnh(c), ["media_anh_kiem ht69-anh", "media_public ht69-anh"], "HT69-AC-5 chiều đỏ: bản sao phải để lọt ht69-anh");
  assert.equal(r.goi, 2);
});

// ───── E6 · AC-6: một luật, thiếu view thì dừng
const thieuView = async () => { const c = await mayThu(); await haiTinCoAnh(c); await c.query("DROP VIEW s03_image_offer_ids"); return c; };
/** Chỗ sai của ca «thiếu view thì dừng»; rỗng = đạt. */
async function saiThieuView(mod) {
  const c = await thieuView();
  const r = await dung(c, mod);
  const sai = [];
  if (!r.loi) sai.push("lượt không dừng"); else if (!/s03_image_offer_ids/.test(r.loi.message)) sai.push(`thông điệp không nêu view: ${r.loi.message}`);
  if (r.goi) sai.push(`${r.goi} lời gọi model`);
  if (r.tep.length) sai.push(`${r.tep.length} tệp`);
  const dong = (await demBang(c, "media_public")) + (await demBang(c, "media_anh_kiem"));
  if (dong) sai.push(`${dong} dòng`);
  return sai;
}

test("HT69-AC-6 thiếu view thì dừng: ném nêu s03_image_offer_ids, 0 lời gọi model, 0 tệp, 0 dòng", { timeout: 120_000 }, async () => {
  assert.deepEqual(await saiThieuView(DUNG), []);
  // Thước và lô mẫu cùng đi một đường: cũng dừng, không in số sai.
  const c = await thieuView();
  await assert.rejects(DO.doAnh(c, {}), /s03_image_offer_ids/);
  await assert.rejects(MAU.chonMau(c, { hat: "1", n: 5 }), /s03_image_offer_ids/);
});

test("HT69-AC-6 chưa áp 119 chạy như cũ: không sổ, không view thì mọi tin được dựng ảnh", { timeout: 120_000 }, async () => {
  const c = await mayThu();
  await haiTinCoAnh(c);
  await c.query("DROP VIEW s03_image_offer_ids; DROP TABLE s03_image_post_reads, s03_image_read_switch");
  const r = await dung(c);
  assert.ifError(r.loi);
  assert.deepEqual([r.dem.tin_anh, r.dem.cong_khai], [0, 2]);
});

test("HT69-AC-6 một luật: mã bộ dựng không nhắc tên view; đổi mệnh đề ở mô-đun đồng bộ thì bộ dựng đổi theo", { timeout: 120_000 }, async () => {
  for (const t of ["anh-cong-khai.mjs", "scripts/do-anh-cong-khai.mjs", "lib/anh-cong-khai-mau.mjs", "scripts/don-anh-tin-anh.mjs"])
    assert.ok(!/s03_image_/.test(readFileSync(url(t), "utf8")), `HT69-AC-6: ${t} chép luật tin ảnh lần hai`);
  // Bản sao hai tầng: mô-đun đồng bộ coi MỌI tin là tin ảnh, rồi bộ dựng trỏ import vào bản sao ấy.
  const ten = `sync-cloud.ht69-${process.pid}.mjs`;
  const goc = readFileSync(url("sync-cloud.mjs"), "utf8");
  const cu = '  sale_offers: `${q("offer_id")} NOT IN (${TIN_ANH})`,\n';
  assert.equal(goc.split(cu).length, 2, "HT69-AC-6: không thấy mệnh đề cần đổi");
  writeFileSync(url(ten), goc.replace(cu, () => "  sale_offers: `false`,\n"));
  try {
    const sao = await banSaoMoDun(url("anh-cong-khai.mjs"), 'from "./sync-cloud.mjs"', `from "./${ten}"`);
    const c = await mayThu();
    await haiTinCoAnh(c);
    const r = await dung(c, sao);
    assert.ifError(r.loi);
    assert.deepEqual([r.dem.tin_anh, r.dem.cong_khai, r.goi], [2, 0, 0], "HT69-AC-6: đổi mệnh đề ở mô-đun đồng bộ mà bộ dựng không đổi theo");
  } finally { rmSync(url(ten)); }
});

test("HT69-AC-6 chiều đỏ: bản sao bỏ lời gọi dò view thì lượt chạy tiếp và ảnh tin ảnh ra ngoài", { timeout: 120_000 }, async () => {
  const hong = await banSaoMoDun(url("anh-cong-khai.mjs"), "  const { laTinAnh } = await dieuKienTinAnh(client);\n", '  const laTinAnh = () => "false";\n');
  assert.deepEqual(await saiThieuView(hong), ["lượt không dừng", "2 lời gọi model", "2 tệp", "4 dòng"]);
});

// ───── E7 · AC-7: thước và lô mẫu
async function baTin(c, { coTinAnh = true } = {}) {
  if (coTinAnh) { await gieoTinAnh(c, "ht69-anh"); await gieoCongKhai(c, "ht69-anh", { mediaKey: await gieoAnh(c, "ht69-anh", await tepAnh()) }); }
  await gieoTinThuong(c, "ht69-t1"); await gieoCongKhai(c, "ht69-t1", { mediaKey: await gieoAnh(c, "ht69-t1", await tepAnh()) });
  await gieoTinThuong(c, "ht69-t2"); await gieoAnh(c, "ht69-t2", await tepAnh());
}
const oDo = async (c, mod = DO) => (await mod.doAnh(c, { goc: kho })).bang.map((r) => ({ ...r, mau_so: r.tin - (r.tin_anh ?? 0) }));

test("HT69-AC-7 mẫu số: một tin ảnh hai tin thường → mẫu số 2, in riêng 1; lô mẫu không chọn tin ảnh; tập không tin ảnh số như cũ", { timeout: 120_000 }, async () => {
  const c = await mayThu();
  await baTin(c);
  const [r, ...du] = await oDo(c);
  assert.equal(du.length, 0);
  assert.deepEqual([r.source, r.kind, r.tin, r.tin_anh, r.mau_so, r.co_tep, r.da_xet, r.cong_khai, r.ti_le, r.ly_do], ["S03", "sale", 3, 1, 2, 2, 1, 1, 0.5, { cong_khai: 1 }]);
  assert.equal(DO.dongTinAnh([r]), "tin đọc từ ảnh (ở lại máy thu, không vào tỉ lệ): S03 sale 1");
  const mau = await MAU.chonMau(c, { hat: "20261202", n: 10 });
  assert.deepEqual([[...mau.ids].sort(), mau.tinAnh], [["ht69-t1", "ht69-t2"], 1], "HT69-AC-7: lô mẫu");
  // Chỉ còn tin ảnh: vẫn một dòng, không chia cho 0.
  await c.query("DELETE FROM media_anh_kiem; DELETE FROM media_public; UPDATE sale_offer_records SET retired_at = now() WHERE offer_id <> 'ht69-anh'");
  assert.deepEqual((await oDo(c)).map((x) => [x.tin, x.tin_anh, x.mau_so, x.ti_le]), [[1, 1, 0, 0]]);
  // Tập không tin ảnh: bằng số của câu đo trước vòng (viết trước) và bằng bản sao không có điều kiện.
  const k = await mayThu();
  await baTin(k, { coTinAnh: false });
  const [m] = await oDo(k);
  assert.deepEqual([m.tin, m.tin_anh, m.co_tep, m.da_xet, m.cong_khai, m.ti_le, m.ly_do], [2, 0, 2, 1, 1, 0.5, { cong_khai: 1 }]);
  const cu = await banSaoMoDun(url("scripts/do-anh-cong-khai.mjs"), 'const boTinAnh = `AND NOT (${laTinAnh("o.offer_id")})`;', 'const boTinAnh = "";');
  assert.deepEqual(await oDo(k, cu), [m]);
  assert.equal((await MAU.chonMau(k, { hat: "20261202", n: 10 })).tinAnh, 0);
});

test("HT69-AC-7 chiều đỏ: bản sao bỏ điều kiện thì mẫu số 3, lô mẫu chọn cả tin ảnh", { timeout: 120_000 }, async () => {
  const hong = await banSaoMoDun(url("scripts/do-anh-cong-khai.mjs"), 'const boTinAnh = `AND NOT (${laTinAnh("o.offer_id")})`;', 'const boTinAnh = "";');
  const mauHong = await banSaoMoDun(url("lib/anh-cong-khai-mau.mjs"), 'WHERE ${coTep} AND NOT (${laTinAnh("o.offer_id")})', "WHERE ${coTep}");
  const c = await mayThu();
  await baTin(c);
  const [r] = await oDo(c, hong);
  assert.equal(r.mau_so, 3, "HT69-AC-7 chiều đỏ: bản sao phải cho mẫu số 3");
  assert.ok((await mauHong.chonMau(c, { hat: "20261202", n: 10 })).ids.includes("ht69-anh"), "HT69-AC-7 chiều đỏ: lô mẫu bản sao phải có ht69-anh");
});

// ───── AC-8: phép tính của thước (số thật đo ở E8 trên bản chép máy thu)
test("HT69-AC-8 thước trên tin thử: hai bảng 2 → 1, đếm độc lập 1; bỏ mục media_public thì thoát 1; không tin ảnh thì thoát 3", { timeout: 120_000 }, async () => {
  const c = await mayThu();
  await gieoTinThuong(c, "ht69-thuong"); await gieoCongKhai(c, "ht69-thuong");
  assert.equal((await THUOC.doTinAnh(c)).ma, 3, "HT69-AC-8: không có dòng tin ảnh nào thì phải nói không đo được");
  await gieoTinAnh(c, "ht69-anh"); await gieoCongKhai(c, "ht69-anh");
  const r = await THUOC.doTinAnh(c);
  assert.deepEqual([r.ma, r.tinAnhSong, r.bang], [0, 1, ["media_public", "offer_area_band"].map((bang) => ({ bang, truoc: 2, sau: 1, tinAnh: 1, sot: 0, mat: 0 }))]);
  const hong = await banSaoMoDun(url("sync-cloud.mjs"), '  media_public: `${q("resource_record_key")} NOT IN (${TIN_ANH})`,\n', "");
  const h = await THUOC.doTinAnh(c, { sync: hong });
  assert.deepEqual([h.ma, h.lech], [1, ["media_public"]], "HT69-AC-8 chiều đỏ: phải lệch đúng media_public");
});

// ───── E9 · AC-9: lệnh dọn thùng
const LOI = "xoá ảnh thử (lời bịa của test)";
/** Thùng giả: `tep` còn trên thùng, `log` thứ tự lời xoá kèm «đã có sao lưu chưa»; `loiO`: khoá xoá lỗi. */
function thungGia(tep, { thuMuc, loiO = new Set() } = {}) {
  const t = { tep: new Set(tep), log: [], loiO };
  t.xoa = async (k) => {
    t.log.push({ k, saoLuu: !!thuMuc && existsSync(thuMuc) && readdirSync(thuMuc).length > 0 });
    if (t.loiO.has(k)) throw new Error("503");
    return t.tep.delete(k) ? "xoa" : "khong_co";
  };
  return t;
}
/** Ba nhóm: tệp chỉ của tin ảnh, tệp dùng chung, tệp của tin thường; kèm một tin NGHỈ từng là tin ảnh còn dòng. Sổ băm sạch dòng tin ảnh. */
async function gieoBaNhom(c) {
  const o = {};
  const them = async (ten, id, gieo, them2 = {}) => {
    await gieo(c, id, them2.nghi ? { nghi: true } : {});
    o[ten] = await gieoCongKhai(c, id, { mediaKey: await gieoAnh(c, id, await tepAnh()), ...(them2.objectKey ? { objectKey: them2.objectKey } : {}) });
  };
  await them("rieng", "ht69-rieng", gieoTinAnh);
  await them("thuong", "ht69-thuong", gieoTinThuong);
  await them("chungThuong", "ht69-chung-thuong", gieoTinThuong);
  await them("chungAnh", "ht69-chung-anh", gieoTinAnh, { objectKey: o.chungThuong.object_key });
  await them("nghi", "ht69-nghi", gieoTinAnh, { nghi: true });
  await c.query("INSERT INTO cloud_sync_ledger_meta (k, v) VALUES ('tu_dien', 'thu')");
  for (const k of [o.thuong, o.chungThuong]) await ghiSoBam(c, k.media_key);
  return o;
}
const ghiSoBam = (c, khoa) => c.query(`INSERT INTO cloud_sync_ledger (tbl, pk, h, run_id) VALUES ('media_public', $1, '\\x00', 'thu')`, [JSON.stringify({ media_key: khoa })]);
const dongPub = async (c) => (await c.query("SELECT row_to_json(p)::text AS j FROM media_public p ORDER BY resource_record_key")).rows.map((r) => JSON.parse(r.j));

/** Chỗ sai của ca «dọn đúng nhóm» với một bản của lệnh; rỗng = đạt. Mỗi nhóm một dòng riêng. */
async function saiDonNhom(mod) {
  const c = await mayThu();
  const o = await gieoBaNhom(c);
  const truoc = await dongPub(c);
  const thuMuc = join(tam, `sl-${++nDb}`);
  const tepThung = [...new Set(Object.values(o).map((x) => x.object_key))];
  const thung = thungGia(tepThung, { thuMuc });
  const sai = [];
  let r;
  try { r = await mod.donAnhTinAnh(c, { dich: thung, thuMucSaoLuu: thuMuc, loi: LOI }); } catch (e) { return [`lệnh ném: ${e.message}`]; }
  if (thung.tep.has(o.rieng.object_key)) sai.push("tệp chỉ của tin ảnh còn trên thùng");
  if (!thung.tep.has(o.chungThuong.object_key)) sai.push("tệp dùng chung bị xoá");
  if (!thung.tep.has(o.thuong.object_key)) sai.push("tệp của tin thường bị xoá");
  if (!thung.tep.has(o.nghi.object_key)) sai.push("tệp của tin nghỉ bị xoá");
  if (!thung.log.every((x) => x.saoLuu)) sai.push("xoá trước khi có sao lưu");
  const sau = await dongPub(c);
  for (const id of ["ht69-rieng", "ht69-chung-anh"]) if (sau.some((x) => x.resource_record_key === id)) sai.push(`còn dòng media_public của ${id}`);
  const giu = (ds) => ds.filter((x) => !["ht69-rieng", "ht69-chung-anh"].includes(x.resource_record_key));
  if (JSON.stringify(giu(sau)) !== JSON.stringify(giu(truoc))) sai.push("dòng của tin khác đổi");
  const treo = await so(c, "SELECT count(*)::int AS n FROM media_anh_kiem k WHERE k.public_media_key IS NOT NULL AND NOT EXISTS (SELECT 1 FROM media_public p WHERE p.media_key = k.public_media_key)");
  if (treo) sai.push(`${treo} public_media_key trỏ dòng đã xoá`);
  const lien = await so(c, "SELECT count(*)::int AS n FROM media_anh_kiem WHERE public_media_key IS NOT NULL");
  if (lien !== 3) sai.push(`${lien} dòng sổ kiểm còn trỏ ảnh công khai, cần 3`);
  if (JSON.stringify([r.dong, r.xoa, r.khongCo, r.conLai]) !== "[2,1,0,0]") sai.push(`số trả về ${JSON.stringify([r.dong, r.xoa, r.khongCo, r.conLai])}`);
  const sl = JSON.parse(readFileSync(r.saoLuu, "utf8"));
  if (sl.dong.map((x) => x.media_key).sort().join() !== [o.rieng.media_key, o.chungAnh.media_key].sort().join() || !sl.bam) sai.push("sao lưu thiếu khoá hay băm");
  return sai;
}

test("HT69-AC-9 dọn đúng nhóm: xoá tệp chỉ của tin ảnh sau khi sao lưu; tệp dùng chung, tin thường, tin nghỉ còn nguyên; 0 dòng của tin ảnh", { timeout: 120_000 }, async () => {
  assert.deepEqual(await saiDonNhom(DON), []);
  const c = await mayThu();
  await gieoBaNhom(c);
  const n = await DON.demNhom(c);
  assert.deepEqual([n.dong, n.rieng.length, n.chung.length], [2, 1, 1], "HT69-AC-9: phép đếm");
});

test("HT69-AC-9 các cửa chặn: thiếu lời, sao lưu không ghi được, đồng bộ chưa loại dòng, sổ hỏng hay rỗng — 0 lời xoá, 0 dòng mất", { timeout: 180_000 }, async () => {
  const chan = async (nhan, thongDiep, { sua = async () => {}, ...o }) => {
    const c = await mayThu();
    const goc = await gieoBaNhom(c);
    await sua(c, goc);
    const truoc = [await dongPub(c), (await c.query("SELECT media_key, public_media_key FROM media_anh_kiem ORDER BY 1")).rows];
    const thung = thungGia([goc.rieng.object_key]);
    await assert.rejects(DON.donAnhTinAnh(c, { dich: thung, thuMucSaoLuu: join(tam, `sl-${++nDb}`), loi: LOI, ...o }), thongDiep, `HT69-AC-9 cửa «${nhan}»`);
    assert.equal(thung.log.length, 0, `HT69-AC-9 cửa «${nhan}»: có lời xoá`);
    assert.deepEqual([await dongPub(c), (await c.query("SELECT media_key, public_media_key FROM media_anh_kiem ORDER BY 1")).rows], truoc, `HT69-AC-9 cửa «${nhan}»: DB đổi`);
  };
  const tep = join(tam, "la-tep"); writeFileSync(tep, "x");
  await chan("thiếu lời", /thiếu --loi-manh/, { loi: undefined });
  await chan("lời rỗng", /thiếu --loi-manh/, { loi: "  " });
  await chan("thiếu thư mục sao lưu", /thiếu --sao-luu/, { thuMucSaoLuu: undefined });
  await chan("sao lưu không ghi được", /ENOTDIR|EEXIST/, { thuMucSaoLuu: join(tep, "con") });
  await chan("sao lưu trong kho git", /nằm trong kho git/, { thuMucSaoLuu: join(GOC, "ht69-khong-duoc-tao") });
  assert.ok(!existsSync(join(GOC, "ht69-khong-duoc-tao")), "HT69-AC-9: tạo thư mục trong kho git");
  await chan("cloud còn dòng tin ảnh", /đồng bộ chưa loại dòng/, { sua: (c, o) => ghiSoBam(c, o.chungAnh.media_key) });
  await chan("sổ hỏng", /sổ băm đồng bộ hong/, { sua: (c) => c.query("INSERT INTO cloud_sync_ledger_meta (k, v) VALUES ('hong', 'thu')") });
  await chan("sổ rỗng", /sổ băm đồng bộ rong/, { sua: (c) => c.query("DELETE FROM cloud_sync_ledger") });
  await chan("sổ không có media_public", /không có dòng media_public/, { sua: (c) => c.query("UPDATE cloud_sync_ledger SET tbl = 'sale_offers'") });
  await chan("chưa có bảng sổ", /sổ băm đồng bộ vang/, { sua: (c) => c.query("DROP TABLE cloud_sync_ledger, cloud_sync_ledger_meta") });
});

test("HT69-AC-9 xoá lỗi chạy lại: tệp lỗi còn, chạy --tiep xoá nốt; tệp đã mất tính là xong; tệp có tin mới trỏ tới thì giữ", { timeout: 120_000 }, async () => {
  const c = await mayThu();
  const o = await gieoBaNhom(c);
  await gieoTinAnh(c, "ht69-rieng2"); const r2 = await gieoCongKhai(c, "ht69-rieng2");
  await gieoTinAnh(c, "ht69-rieng3"); const r3 = await gieoCongKhai(c, "ht69-rieng3");
  const loiO = new Set([o.rieng.object_key, r3.object_key]);
  const thung = thungGia([o.rieng.object_key, r2.object_key, r3.object_key], { loiO });
  const mot = await DON.donAnhTinAnh(c, { dich: thung, thuMucSaoLuu: join(tam, `sl-${++nDb}`), loi: LOI });
  assert.deepEqual([mot.dong, mot.xoa, mot.conLai, [...thung.tep].sort()], [4, 1, 2, [...loiO].sort()]);
  // Một dòng mới (tin thường) trỏ đúng vào tệp r3 trước khi chạy lại: tệp ấy phải được giữ.
  await gieoTinThuong(c, "ht69-moi"); await gieoCongKhai(c, "ht69-moi", { objectKey: r3.object_key });
  loiO.clear();
  await assert.rejects(DON.donAnhTinAnh(c, { dich: thung, tiep: mot.saoLuu }), /thiếu --loi-manh/, "HT69-AC-9: --tiep vẫn cần lời");
  const hai = await DON.donAnhTinAnh(c, { dich: thung, tiep: mot.saoLuu, loi: LOI });
  assert.deepEqual([hai.dong, hai.xoa, hai.khongCo, hai.conLai, [...thung.tep]], [0, 1, 1, 0, [r3.object_key]]);
  writeFileSync(join(tam, "hong.json"), readFileSync(mot.saoLuu, "utf8").replace(r2.object_key, o.thuong.object_key));
  await assert.rejects(DON.donAnhTinAnh(c, { dich: thung, tiep: join(tam, "hong.json"), loi: LOI }), /không khớp băm/, "HT69-AC-9: sao lưu bị sửa phải bị từ chối");
});

test("HT69-AC-9 tin mới cùng ảnh được tệp mới: sau dọn, tin thường có đúng ảnh ấy và tin ảnh nhận bài chữ đều có tệp mới", { timeout: 120_000 }, async () => {
  const c = await mayThu();
  const local = await tepAnh();
  // Dòng ảnh của tin ảnh sinh bằng chính bộ dựng khi tin còn là tin thường (đúng đường sinh ra 199 dòng ở máy thu).
  await gieoTinThuong(c, "ht69-x"); await gieoAnh(c, "ht69-x", local);
  const mot = await dung(c); assert.ifError(mot.loi);
  await c.query(`INSERT INTO s03_image_post_reads (post_id, label_id, label_post_id, model, prompt_version, file_sha256, rule_version, outcome)
    VALUES ('bai-ht69-x', 1, 'bai-ht69-x', 'thu', 'thu', ARRAY['00'], 'thu', 'accepted')`);
  await c.query("INSERT INTO cloud_sync_ledger_meta (k, v) VALUES ('tu_dien', 'thu')"); await ghiSoBam(c, "khoa-cua-tin-khac-00000");
  const thung = thungGia(mot.tep);
  assert.equal((await DON.donAnhTinAnh(c, { dich: thung, thuMucSaoLuu: join(tam, `sl-${++nDb}`), loi: LOI })).xoa, 1);
  await gieoTinThuong(c, "ht69-y"); await gieoAnh(c, "ht69-y", local);
  await themBaiChu(c, "ht69-x");
  const hai = await dung(c); assert.ifError(hai.loi);
  assert.deepEqual([hai.dem.cong_khai, hai.goi, hai.tep.length], [2, 0, 1], "HT69-AC-9: hai tin cùng ảnh → hai dòng, một tệp mới, không gọi model lại");
  assert.notEqual(hai.tep[0], mot.tep[0], "HT69-AC-9: tệp mới phải khác tệp đã xoá");
  assert.deepEqual((await c.query("SELECT DISTINCT object_key FROM media_public")).rows.map((r) => r.object_key), hai.tep);
});

/** Phiên thứ hai vào đúng DB của một ca. */
async function phienHai(c) {
  const c2 = new pg.Client({ connectionString: urlDb(c.database), types: SC.localTypes });
  await c2.connect(); moDb.push(c2);
  return c2;
}

test("HT69-AC-9 chạy lại sai cờ: hết dòng thì từ chối và chỉ --tiep, không ghi sao lưu rỗng; đường sao lưu báo trước lời xoá đầu", { timeout: 120_000 }, async () => {
  const c = await mayThu();
  const o = await gieoBaNhom(c);
  const thung = thungGia([o.rieng.object_key], { loiO: new Set([o.rieng.object_key]) });
  const bao = [];
  const mot = await DON.donAnhTinAnh(c, { dich: thung, thuMucSaoLuu: join(tam, `sl-${++nDb}`), loi: LOI, bao: (d) => bao.push({ d, xoa: thung.log.length }) });
  assert.equal(mot.conLai, 1);
  assert.ok(bao.some((x) => x.d.includes(mot.saoLuu) && x.xoa === 0), "HT69-AC-9: đường sao lưu phải ra màn trước lời xoá đầu");
  const lan2 = join(tam, `sl-${++nDb}`);
  await assert.rejects(DON.donAnhTinAnh(c, { dich: thung, thuMucSaoLuu: lan2, loi: LOI }), /không còn dòng nào của tin ảnh.*--tiep/s);
  assert.ok(!existsSync(lan2), "HT69-AC-9: ghi sao lưu rỗng");
  assert.equal(thung.log.length, 1, "HT69-AC-9: lượt sai cờ có lời xoá");
});

test("HT69-AC-9 --tiep khi giao dịch chưa áp: từ chối, 0 lời xoá; chạy lại bằng --sao-luu thì xong", { timeout: 120_000 }, async () => {
  const c = await mayThu();
  const o = await gieoBaNhom(c);
  const thung = thungGia([o.rieng.object_key]);
  const thuMuc = join(tam, `sl-${++nDb}`);
  const dut = { query: (q, v) => (q === "COMMIT" ? Promise.reject(new Error("đứt trước COMMIT")) : c.query(q, v)) };
  await assert.rejects(DON.donAnhTinAnh(dut, { dich: thung, thuMucSaoLuu: thuMuc, loi: LOI }), /đứt trước COMMIT/);
  const tep = join(thuMuc, readdirSync(thuMuc)[0]);
  await assert.rejects(DON.donAnhTinAnh(c, { dich: thung, tiep: tep, loi: LOI }), /chưa áp.*--sao-luu/s);
  assert.equal(thung.log.length, 0);
  const lai = await DON.donAnhTinAnh(c, { dich: thung, thuMucSaoLuu: thuMuc, loi: LOI });
  assert.deepEqual([lai.dong, lai.xoa, lai.conLai], [2, 1, 0]);
});

test("HT69-AC-9 sai đích: lượt đầu mà thùng không có tệp thì thoát khác 0; đích thư mục trên DB máy thu bị từ chối trước mọi thay đổi", { timeout: 120_000 }, async () => {
  const c = await mayThu();
  await gieoBaNhom(c);
  const mot = await DON.donAnhTinAnh(c, { dich: thungGia([]), thuMucSaoLuu: join(tam, `sl-${++nDb}`), loi: LOI });
  assert.deepEqual([mot.xoa, mot.khongCo], [0, 1]);
  assert.equal(DON.ketLuan(mot).ma, 1); assert.match(DON.ketLuan(mot).loi.join("\n"), /không có trên thùng.*sai đích/s);
  const hai = await DON.donAnhTinAnh(c, { dich: thungGia([]), tiep: mot.saoLuu, loi: LOI });
  assert.deepEqual([hai.khongCo, DON.ketLuan(hai, { tiep: true }).ma], [1, 0], "HT69-AC-9: ở lượt --tiep, tệp đã mất là xong");
  const loi403 = thungGia([]); loi403.xoa = async () => { throw new Error("day-anh: supabase xoá trả 403"); };
  const ba = await DON.donAnhTinAnh(c, { dich: loi403, tiep: mot.saoLuu, loi: LOI });
  assert.equal(DON.ketLuan(ba, { tiep: true }).ma, 1); assert.match(DON.ketLuan(ba, { tiep: true }).loi.join("\n"), /1 × day-anh: supabase xoá trả 403/);
  const cau = [];
  const mayThuThat = { query: async (q) => { cau.push(q); return { rows: [{ db: "oneinvest" }] }; } };
  await assert.rejects(DON.donAnhTinAnh(mayThuThat, { dich: { ...thungGia([]), loai: "thu-muc" }, thuMucSaoLuu: join(tam, "khong-ghi"), loi: LOI }), /--dich thu-muc.*DB máy thu/s);
  assert.equal(cau.length, 1, "HT69-AC-9: đích sai phải dừng ngay sau câu hỏi tên DB");
});

test("HT69-AC-9 không chạy song song: đang dựng thì lệnh dọn dừng, đang dọn thì bộ dựng dừng; xong thì cả hai chạy lại được", { timeout: 120_000 }, async () => {
  const c = await mayThu();
  const o = await gieoBaNhom(c);
  await gieoTinThuong(c, "ht69-cho"); await gieoAnh(c, "ht69-cho", await tepAnh());
  const c2 = await phienHai(c);
  const thung = thungGia([o.rieng.object_key]);
  const don = () => DON.donAnhTinAnh(c, { dich: thung, thuMucSaoLuu: join(tam, `sl-${++nDb}`), loi: LOI });
  // Lệnh dọn chen vào giữa lượt dựng, đúng lúc model đang đọc ảnh.
  let loiDon = null;
  const d1 = await dung(c2, DUNG, { goiModel: async () => { await don().catch((e) => { loiDon = e; }); return { giay_to: false, lo_nguon: false, quote: "phòng" }; } });
  assert.ifError(d1.loi);
  assert.match(loiDon?.message ?? "lệnh dọn đã chạy", /bộ dựng ảnh.*đang chạy/s);
  assert.equal(thung.log.length, 0);
  // Bộ dựng chen vào giữa vòng xoá tệp (sau COMMIT của lệnh dọn).
  await gieoTinThuong(c, "ht69-cho2"); await gieoAnh(c, "ht69-cho2", await tepAnh());
  const xoaGoc = thung.xoa; let d2 = null;
  thung.xoa = async (k) => { d2 = await dung(c2); return xoaGoc(k); };
  assert.equal((await don()).xoa, 1);
  assert.match(d2?.loi?.message ?? "bộ dựng đã chạy", /lệnh dọn ảnh.*đang chạy/s);
  assert.equal(d2.goi, 0);
  assert.equal((await dung(c2)).dem?.cong_khai, 1, "HT69-AC-9: khoá phải nhả khi lệnh dọn xong");
});

const URL_DON = url("scripts/don-anh-tin-anh.mjs");
const DELETE_DONG = 'daXoa = (await client.query("DELETE FROM media_public WHERE media_key = ANY ($1::text[])", [khoa])).rowCount;';
for (const [nhan, cu, moi, can] of [
  ["không xoá dòng ánh xạ", DELETE_DONG, "daXoa = dong.length;", [/^tệp chỉ của tin ảnh còn trên thùng$/, /^còn dòng media_public của ht69-rieng$/, /^còn dòng media_public của ht69-chung-anh$/, /^số trả về/]],
  ["để sót dòng nhóm dùng chung", DELETE_DONG, `${DELETE_DONG.replace("[khoa]", "[dong.filter((r) => !r.chung).map((r) => r.media_key)]")} daXoa = dong.length;`, [/^còn dòng media_public của ht69-chung-anh$/]],
  ["không gỡ public_media_key", '      await client.query("UPDATE media_anh_kiem SET public_media_key = NULL WHERE public_media_key = ANY ($1::text[])", [khoa]);\n', "", [/^lệnh ném: .*media_anh_kiem_public_fk/]],
]) {
  test(`HT69-AC-9 chiều đỏ: ${nhan}`, { timeout: 120_000 }, async () => {
    const sai = await saiDonNhom(await banSaoMoDun(URL_DON, cu, moi));
    assert.equal(sai.length, can.length, `HT69-AC-9 chiều đỏ ${nhan}: có ${JSON.stringify(sai)}`);
    can.forEach((re, i) => assert.match(sai[i], re));
  });
}
