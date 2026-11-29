// danh-ba-s09-can.itest.mjs — DA43 nap-s09-can-cao-tang-vao-danh-ba: itest trên DB thử oneinvest_dbv_s43_<pid> dựng từ db/migrations
// (taoDbThu, đủ 115 · 125 · 130); xoá khi xong. Không bao giờ đụng DB `oneinvest`.
// Chạy: node --test --test-concurrency=1 pipeline/scripts/danh-ba-s09-can.itest.mjs
//   AC-1 ma trận toà trọn (bản thu viết trước, nạp qua bộ nạp DA56 `napDanhBaThuMuc`, mã tiền tố q43) ·
//   AC-4 ba toà · AC-5 căn S16, S08, không trục + trùng khoá · AC-6 lệch tầng, lệch toà, một thẻ mỗi toà · AC-7 toà chỉ có S09.
// Chiều đỏ: DBV_DOT_BIEN=<tên> (bản sao tệp hàm có đột biến, như mẫu banChep của DA56):
//   chua-goi-la-tron → AC-1 · bo-tim-co-san → AC-5 · duc-khi-khong-khop → AC-6 · ep-tang-ngoai-khuon → AC-7 · chon-theo-thu-tu → AC-5.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";
import pg from "pg";
import { GOC, taoDbThu, xoaDbThu } from "./db-thu-dbv.mjs";
import { napDanhBaThuMuc } from "../import-s09-danh-ba.mjs";
import { moiKhoa, upiToa } from "../lib/danh-ba-vat-the.mjs";

const TEN = `oneinvest_dbv_s43_${process.pid}`;
const TAM = mkdtempSync(join(tmpdir(), "s43-"));
const LIB = join(GOC, "pipeline/lib");
let db, URL_THU, cao, dungS09;

const DOT_BIEN = {
  "chua-goi-la-tron": ["cao", /\/\* DOT-BIEN:chua-goi-la-tron \*\/ true/, "!chuaGoi"],
  "bo-tim-co-san": ["dung", /\/\* DOT-BIEN:bo-tim-co-san \*\/ \[/, "[] || ["],
  "duc-khi-khong-khop": ["dung", /\/\* DOT-BIEN:duc-khi-khong-khop \*\/ co\.coNguonKhac/, "false"],
  "ep-tang-ngoai-khuon": ["cao", /\/\* DOT-BIEN:ep-tang-ngoai-khuon \*\/ !TANG\.test\(tang\)/, "false"],
  "chon-theo-thu-tu": ["cao", /\/\* DOT-BIEN:chon-theo-thu-tu \*\/ \[\.\.\.cans\]\.sort\(/, "[...cans].reverse().sort(() => 0, "],
};

/** Hàm thật, hay bản sao hai tệp hàm (cao tầng + bước dựng) có đột biến DBV_DOT_BIEN; bản sao xoá ngay sau import. */
async function napLib() {
  const ten = process.env.DBV_DOT_BIEN;
  if (!ten) return [await import(pathToFileURL(join(LIB, "s09-can-cao-tang.mjs")).href), await import(pathToFileURL(join(LIB, "s09-can-dung.mjs")).href)];
  const db_ = DOT_BIEN[ten];
  if (!db_) throw new Error(`đột biến lạ: ${ten}`);
  const tCao = join(LIB, `.dot-bien-${process.pid}-cao.mjs`), tDung = join(LIB, `.dot-bien-${process.pid}-dung.mjs`);
  let maCao = readFileSync(join(LIB, "s09-can-cao-tang.mjs"), "utf8");
  let maDung = readFileSync(join(LIB, "s09-can-dung.mjs"), "utf8").replace('"./s09-can-cao-tang.mjs"', `"./.dot-bien-${process.pid}-cao.mjs"`);
  if (db_[0] === "cao") { if (!db_[1].test(maCao)) throw new Error(`không thấy chỗ đột biến ${ten}`); maCao = maCao.replace(db_[1], db_[2]); }
  else { if (!db_[1].test(maDung)) throw new Error(`không thấy chỗ đột biến ${ten}`); maDung = maDung.replace(db_[1], db_[2]); }
  writeFileSync(tCao, maCao); writeFileSync(tDung, maDung);
  try { return [await import(pathToFileURL(tCao).href), await import(pathToFileURL(tDung).href)]; }
  finally { rmSync(tCao, { force: true }); rmSync(tDung, { force: true }); }
}

/** Ghi một bản thu v16 giả (manifest + items-0001.json.gz có băm) rồi nạp qua bộ nạp của DA56. */
async function napBan(ten, items) {
  const dir = join(TAM, ten); mkdirSync(dir, { recursive: true });
  const gz = gzipSync(JSON.stringify(items));
  writeFileSync(join(dir, "items-0001.json.gz"), gz);
  writeFileSync(join(dir, "manifest.json"), JSON.stringify({ schemaVersion: 16, snapshotId: ten, city: "vn", source: "s09-danh-ba",
    counts: { items: items.length, failed: 0 },
    files: [{ name: "items-0001.json.gz", sha256: createHash("sha256").update(gz).digest("hex"), bytes: gz.length }] }));
  const log = console.log; console.log = () => {};
  try { return await napDanhBaThuMuc(dir, URL_THU); } finally { console.log = log; }
}

const DA = "q43-da";
const tangGoi1 = (toa, tangs) => ({ kind: "tang", sourceId: toa, meta: { duAnId: DA }, fetchedAt: "2026-11-24T00:00:00Z",
  payload: { code: "200", data: tangs.map(([id, name]) => ({ id, name })) } });
/** cans: [uuid] (mã tự sinh) hoặc [[uuid, mã]]. */
const tangCan = (toa, tang, tangTen, cans, { code = 200, at }) => ({ kind: "can-cao-tang", sourceId: tang, fetchedAt: at,
  meta: { duAnId: DA, toaId: toa, toaTen: `Toà ${toa}`, tangId: tang, tangTen, status: code, soCan: cans.length },
  payload: { code, data: code === 200 ? cans.map((x) => {
    const [id, ma] = Array.isArray(x) ? x : [x, `X.${tangTen}.${x.slice(-2)}`];
    return { id, code: ma, name: ma, increment_number: 1 };
  }) : [] } });
const T1 = "2026-11-24T03:00:00Z", T2 = "2026-11-25T03:00:00Z";

// Ma trận AC-1 viết trước: mỗi ô một toà; [ô, toà, bản thu, kỳ vọng {tron, lyDo, soCan}]
const MA_TRAN = [
  ["loi-roi-tot", "q43-t-a", { S1: { code: 500 }, S2: { cans: ["q43-c-a01", "q43-c-a02"] } }, { tron: true, soCan: 2 }],
  ["tot-roi-loi", "q43-t-b", { S1: { cans: ["q43-c-b01", "q43-c-b02"] }, S2: { code: 500 } }, { tron: true, soCan: 2 }],
  ["tot-roi-rong", "q43-t-c", { S1: { cans: ["q43-c-c01"] }, S2: { cans: [] } }, { tron: true, soCan: 1 }],
  ["tot-hai-ban-khong-dem-trung", "q43-t-g", { S1: { cans: ["q43-c-g01", "q43-c-g02"] }, S2: { cans: ["q43-c-g01", "q43-c-g02"] } },
    { tron: true, soCan: 2 }],
  ["tang-goi-1-chua-goi", "q43-t-d", { S1: { cans: ["q43-c-d01"] }, chuaGoi: true }, { tron: false, lyDo: "tang-chua-goi", soCan: 1 }],
  ["tang-chi-ban-rong", "q43-t-e", { S1: { cans: [] } }, { tron: true, soCan: 0 }],
  ["tang-chi-ban-loi", "q43-t-f", { S1: { code: 500 }, S2: { code: 503 } }, { tron: false, lyDo: "tang-loi", soCan: 0 }],
];

// ---- Toà của AC-4…AC-7 (danh bạ dựng tay; khoá thật theo khuôn, mã nguồn giả lập) ----
const K = {}; // tên → khoá vật thể
const TOA = {
  // AC-4 + AC-7: toà có bí danh, đủ tầng, chỉ có S09 → đúc
  chiS09: { id: "q43-t4-chi-s09", biDanh: true, tang: [
    ["q43-t4a-03", "03", [["q43-c4-a1", "A.03.01"], ["q43-c4-a2", "A.03.02"]]],
    ["q43-t4a-04", "04", [["q43-c4-a3", "A.04.01"]]],
    ["q43-t4a-x", "1+2", [["q43-c4-a4", "A.1+2.05"]]]] },
  // AC-4: toà không có bí danh
  chuaNoi: { id: "q43-t4-chua-noi", biDanh: false, tang: [["q43-t4b-03", "03", [["q43-c4-b1", "C.03.01"]]]] },
  // AC-4: toà có bí danh, một tầng lỗi
  tangLoi: { id: "q43-t4-tang-loi", biDanh: true, tang: [["q43-t4c-03", "03", [["q43-c4-c1", "D.03.01"]]], ["q43-t4c-04", "04", null]] },
  // AC-5 + AC-6: toà có S16 (trục 5, tầng 7, 9 không có), S08 (trục 6 tầng 7), căn S16 không trục
  coS16: { id: "q43-t5-co-s16", biDanh: true, tang: [
    ["q43-t5-07", "07", [["q43-c5-b1", "B.07.05"], ["q43-c5-b9", "X_07_05"], ["q43-c5-b2", "B.07.06"], ["q43-c5-b4", "B.07.99"]]],
    ["q43-t5-09", "09", [["q43-c5-b5", "B.09.05"]]],
    ["q43-t5-ph", "PH", [["q43-c5-b3", "B.PH.01"]]]] },
};

async function dungDanhBa(iso, nodeId) {
  const toa = async (ten, toaId, biDanh) => {
    const k = moiKhoa("bld"); K[ten] = k;
    await db.query(`INSERT INTO buildings (building_key, region_node_id, upi, iso_region, catalog_tier) VALUES ($1,$2,$3,$4,'mot_loi_khai')`,
      [k, nodeId, upiToa(iso, k), iso]);
    if (biDanh) await db.query(`INSERT INTO registry_aliases (object_key, kind, value, source) VALUES ($1,'ma_nguon',$2,'S09')`, [k, `danh-ba-toa/${toaId}`]);
    return k;
  };
  for (const [ten, t] of Object.entries(TOA)) await toa(ten, t.id, t.biDanh);
  const b = K.coS16;
  const truc = async (ten, nguon, gt) => { const s = moiKhoa("stk"); K[ten] = s;
    await db.query(`INSERT INTO stacks (stack_key, building_key, catalog_tier) VALUES ($1,$2,'xac_minh')`, [s, b]);
    await db.query(`INSERT INTO registry_aliases (object_key, kind, value, source) VALUES ($1,'ma_nguon',$2,$3)`, [s, gt, nguon]); return s; };
  const can = async (ten, nguon, gt, s, f) => { const u = moiKhoa("unt"); K[ten] = u;
    await db.query(`INSERT INTO units (unit_key, building_key, stack_key, floor, sub_id, catalog_tier) VALUES ($1,$2,$3,$4,$5,'xac_minh')`,
      [u, b, s, f, s ? `${s}:${f}` : u]);
    await db.query(`INSERT INTO registry_aliases (object_key, kind, value, source) VALUES ($1,'ma_nguon',$2,$3)`, [u, gt, nguon]); return u; };
  const s5 = await truc("truc5", "S16", "q43-da16/q43-t16/B/05");
  const s6 = await truc("truc6", "S08", "q43-pid/B/06");
  await can("canS16", "S16", "q43-da16/B-0705", s5, "7");
  await can("canS08", "S08", "q43-pid/B.07.06", s6, "7");
  await can("canKhongTruc", "S16", "q43-da16/B.PH.01", null, null);
}

before(async () => {
  [cao, dungS09] = await napLib();
  URL_THU = await taoDbThu(TEN);
  db = new pg.Client({ connectionString: URL_THU });
  await db.connect();
  const goi1 = [], s1 = [], s2 = [];
  for (const [, toa, ban] of MA_TRAN) {
    const tang = `${toa}-01`;
    goi1.push(tangGoi1(toa, ban.chuaGoi ? [[tang, "01"], [`${toa}-02`, "02"]] : [[tang, "01"]]));
    for (const [k, dich, at] of [["S1", s1, T1], ["S2", s2, T2]]) {
      const b = ban[k]; if (!b) continue;
      dich.push(tangCan(toa, tang, "01", b.cans ?? [], { code: b.code ?? 200, at }));
    }
  }
  for (const t of Object.values(TOA)) {
    goi1.push(tangGoi1(t.id, t.tang.map(([id, ten]) => [id, ten])));
    for (const [id, ten, cans] of t.tang) s1.push(tangCan(t.id, id, ten, cans ?? [], { code: cans ? 200 : 500, at: T1 }));
  }
  await napBan("q43__s09-danh-ba__goi1", goi1);
  await napBan("q43__s09-danh-ba__s1", s1);
  await napBan("q43__s09-danh-ba__s2", s2);
  const iso = (await db.query("SELECT iso_region FROM iso_regions ORDER BY 1 LIMIT 1")).rows[0].iso_region;
  const node = (await db.query(`INSERT INTO asset_nodes (node_type, name, slug) VALUES ('project','Dự án q43','q43-du-an') RETURNING id`)).rows[0].id;
  await dungDanhBa(iso, node);
});
after(async () => { await db?.end().catch(() => {}); await xoaDbThu(TEN); rmSync(TAM, { recursive: true, force: true }); });

const rows = async (sql, p = []) => (await db.query(sql, p)).rows;
const chay = async () => {
  await db.query("BEGIN");
  try { const r = await dungS09.buocS09Can(db, { log: () => {}, lanDau: true }); await db.query("COMMIT"); return r; }
  catch (e) { await db.query("ROLLBACK"); throw e; }
};
let lan1, lan2;

test("AC-1 ma trận toà trọn — mỗi ô một assert trạng thái trọn và số căn không đếm trùng", async () => {
  const { toa } = await cao.docDauVaoCan(db);
  for (const [o, t, , mong] of MA_TRAN) {
    const x = toa.get(t);
    assert.ok(x, `ô «${o}»: thiếu toà`);
    assert.deepEqual({ tron: x.tron, lyDo: x.lyDo, soCan: x.can.length }, { tron: mong.tron, lyDo: mong.lyDo, soCan: mong.soCan }, `ô «${o}»`);
  }
});

test("AC-1 bộ đếm đầu vào — tầng tốt, rỗng, lỗi, chưa gọi và căn cộng đúng ma trận", async () => {
  const { dem } = await cao.docDauVaoCan(db);
  // ma trận AC-1: 5 tốt · 1 rỗng · 1 lỗi · 1 chưa gọi · 8 căn; toà AC-4…7: 8 tầng tốt, 1 lỗi, 12 căn
  assert.deepEqual({ tot: dem.tang_tot, rong: dem.tang_rong, loi: dem.tang_loi, chua_goi: dem.tang_chua_goi, can: dem.can, toa: dem.toa },
    { tot: 13, rong: 1, loi: 2, chua_goi: 1, can: 20, toa: 11 });
});

test("rào gộp khác áp — chưa dựng lần đầu thì bước đêm bỏ qua, không ghi gì", async () => {
  await db.query("BEGIN");
  const r = await dungS09.buocS09Can(db, { log: () => {} });
  await db.query("ROLLBACK");
  assert.deepEqual(r, { bo_qua: "chua-dung-lan-dau" });
});

test("bước căn chạy được (lượt một và lượt hai)", async () => {
  lan1 = await chay();
  lan2 = await chay();
  assert.ok(lan1 && lan2);
});

const canCuaToa = (bk) => rows(`SELECT u.unit_key, u.stack_key, u.floor, u.catalog_tier,
    (SELECT array_agg(a.value ORDER BY a.value) FROM registry_aliases a WHERE a.object_key = u.unit_key AND a.source = 'S09' AND a.kind = 'ma_nguon' AND a.retired_at IS NULL) s09
  FROM units u WHERE u.building_key = $1 AND u.status = 'active' ORDER BY u.floor NULLS LAST, u.unit_key`, [bk]);

test("AC-4 căn chỉ vào dưới toà đã có và đã thu trọn — hai toà kia 0 trục, 0 căn, đếm theo lý do", async () => {
  assert.equal((await canCuaToa(K.chiS09)).length, 4, "toà có bí danh, đủ tầng: có căn");
  for (const t of ["chuaNoi", "tangLoi"]) {
    assert.equal((await canCuaToa(K[t])).length, 0, `toà «${t}»: 0 căn`);
    assert.equal((await rows("SELECT 1 FROM stacks WHERE building_key = $1", [K[t]])).length, 0, `toà «${t}»: 0 trục`);
  }
  // toà chưa nối: 1 căn của AC-4 + 8 căn ma trận AC-1 (không bí danh) − 0 mã hỏng; toà chưa trọn: 1 căn của AC-4
  assert.equal(lan1.toa_chua_noi, 9, "toà chưa nối");
  assert.equal(lan1.toa_chua_tron, 1, "toà chưa trọn");
});

test("AC-5 căn trùng S16, S08 thành bí danh của cùng căn; trùng khoá: uuid nhỏ nhất đi tiếp", async () => {
  const ds = await canCuaToa(K.coS16);
  assert.equal(ds.length, 3, "số căn trong toà không đổi");
  const theo = Object.fromEntries(ds.map((u) => [u.unit_key, u.s09]));
  assert.deepEqual(theo[K.canS16], ["danh-ba-can/q43-c5-b1"], "căn S16 nhận đúng bí danh của căn uuid nhỏ nhất (b1, không b9)");
  assert.deepEqual(theo[K.canS08], ["danh-ba-can/q43-c5-b2"], "căn S08");
  assert.deepEqual(theo[K.canKhongTruc], ["danh-ba-can/q43-c5-b3"], "căn không trục, khớp theo mã chuẩn hoá");
  assert.equal(lan1.trung_khoa, 1, "b9 đếm trùng khoá");
  assert.equal((await rows("SELECT 1 FROM registry_aliases WHERE value = 'danh-ba-can/q43-c5-b9'")).length, 0, "b9 ở stg");
  const hai = await rows(`SELECT object_key FROM registry_aliases WHERE source = 'S09' AND kind = 'ma_nguon' AND value LIKE 'danh-ba-can/%'
     AND retired_at IS NULL GROUP BY object_key HAVING count(*) > 1`);
  assert.equal(hai.length, 0, "không căn nào mang hai bí danh S09");
});

test("AC-6 căn không khớp ở toà có S16 không sinh căn mới — một thẻ mỗi toà, số lệch theo loại, chạy lại không nhân thẻ", async () => {
  const the = await rows(`SELECT item_id, status, title, evidence FROM review_queue WHERE item_type = 'entity_match' AND item_id LIKE 's09-can-lech:%'`);
  assert.equal(the.length, 1, "một thẻ");
  assert.equal(the[0].item_id, "s09-can-lech:q43-t5-co-s16");
  assert.deepEqual({ lt: the[0].evidence.so_lech_tang, kc: the[0].evidence.so_khong_co, bk: the[0].evidence.building_keys },
    { lt: 1, kc: 1, bk: [K.coS16] }, "B.09.05 lệch tầng, B.07.99 lệch toà");
  const chu = JSON.stringify(the[0]);
  for (const cam of ["B.09.05", "B.07.99", "Toà ", "q43-c5"]) assert.ok(!chu.includes(cam), `thẻ không mang «${cam}»`);
  assert.equal(lan1.cho_the, 2);
  assert.equal(lan2.the_moi, 0, "chạy lại: 0 thẻ mới");
});

test("AC-7 toà chỉ có S09 được đúc đủ căn — căn chuẩn có trục, tầng đúng, bậc mot_loi_khai; tầng ngoài khuôn không trục", async () => {
  const ds = await canCuaToa(K.chiS09);
  const coTruc = ds.filter((u) => u.stack_key);
  assert.deepEqual(coTruc.map((u) => [u.floor, u.catalog_tier, u.s09.length]), [["3", "mot_loi_khai", 1], ["3", "mot_loi_khai", 1], ["4", "mot_loi_khai", 1]]);
  const khong = ds.filter((u) => !u.stack_key);
  assert.deepEqual(khong.map((u) => [u.floor, u.s09]), [[null, ["danh-ba-can/q43-c4-a4"]]], "tầng «1+2» → căn không trục");
  const truc = await rows("SELECT catalog_tier FROM stacks WHERE building_key = $1", [K.chiS09]);
  assert.deepEqual(truc.map((s) => s.catalog_tier), ["mot_loi_khai", "mot_loi_khai"], "hai trục (số 1, số 2)");
  assert.equal(lan1.duc_moi, 4);
});

test("chạy lại — 0 khoá mới, 0 bí danh mới, mọi căn đã đặt nằm ở «đã có»", async () => {
  assert.equal(lan2.khoa_moi, 0);
  assert.equal(lan2.bi_danh + lan2.duc_moi + lan2.cho_the, 2, "chỉ hai căn chờ thẻ được xếp lại");
  assert.equal(lan2.da_co, lan1.bi_danh + lan1.duc_moi);
});
