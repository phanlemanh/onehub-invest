// danh-ba-s09-can.itest.mjs — DA43 nap-s09-can-cao-tang-vao-danh-ba: itest trên DB thử oneinvest_dbv_s43_<pid> dựng từ db/migrations
// (taoDbThu, đủ 115 · 125 · 130); xoá khi xong. Không bao giờ đụng DB `oneinvest`.
// Chạy: node --test --test-concurrency=1 pipeline/scripts/danh-ba-s09-can.itest.mjs
//   AC-1 ma trận toà trọn (bản thu viết trước, nạp qua bộ nạp DA56 `napDanhBaThuMuc`, mã tiền tố q43) ·
//   AC-4 ba toà · AC-5 căn S16, S08, không trục + trùng khoá · AC-6 lệch tầng, lệch toà, một thẻ mỗi toà · AC-7 toà chỉ có S09.
// Chiều đỏ: DBV_DOT_BIEN=<tên> (bản sao tệp hàm có đột biến, như mẫu banChep của DA56):
//   chua-goi-la-tron → AC-1 · bo-tim-co-san → AC-5 · duc-khi-khong-khop → AC-6 · ep-tang-ngoai-khuon → AC-7 · chon-theo-thu-tu → AC-5 ·
//   bo-moc → AC-8 «bước đêm không gì mới» · bo-toa-moi → AC-8 «bước đêm chỉ có toà mới» · de-ma-toa → «một toà, hai mã toà S09».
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
import { execFileSync } from "node:child_process";
import { FILL } from "../sync-cloud.mjs";
import { guardValues } from "../lib/tier-a-guard.mjs";
import { docSourceNameEntries } from "../lib/source-name-entries.mjs";

const TEN = `oneinvest_dbv_s43_${process.pid}`;
const TAM = mkdtempSync(join(tmpdir(), "s43-"));
const LIB = join(GOC, "pipeline/lib");
let db, URL_THU, cao, dungS09;

const DOT_BIEN = {
  "chua-goi-la-tron": ["cao", /\/\* DOT-BIEN:chua-goi-la-tron \*\/ true/, "!chuaGoi"],
  "bo-tim-co-san": ["dung", /\/\* DOT-BIEN:bo-tim-co-san \*\/ \[/, "[] || ["],
  "duc-khi-khong-khop": ["dung", /\/\* DOT-BIEN:duc-khi-khong-khop \*\/ co\.coNguonKhac/, "false"],
  "ep-tang-ngoai-khuon": ["cao", /\/\* DOT-BIEN:ep-tang-ngoai-khuon \*\/ !TANG\.test\(tang\)/, "false"],
  "bo-moc": ["dung", /\/\* DOT-BIEN:bo-moc \*\/ moc && vao && vao <= moc/, "false"],
  "bo-toa-moi": ["dung", /\(SELECT max\(first_seen\) FROM registry_aliases WHERE source = 'S09' AND kind = 'ma_nguon' AND value LIKE 'danh-ba-toa\/%' AND retired_at IS NULL\)/, "NULL::timestamptz"],
  "chon-theo-thu-tu": ["cao", /\/\* DOT-BIEN:chon-theo-thu-tu \*\/ \[\.\.\.cans\]\.sort\(/, "[...cans].reverse().sort(() => 0, "],
  // Lỗi cũ trước 01/12: trạng thái toà đánh theo bk, mã toà S09 sau đè mã trước.
  "de-ma-toa": ["dung", /return new Map\(bd\.map\(\(r\) => \[r\.toa_id, theoBk\.get\(r\.bk\)\]\)\);/,
    "return new Map([...new Map(bd.map((r) => [r.bk, r.toa_id]))].map(([bk, id]) => [id, theoBk.get(bk)]));"],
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
  // S4-r1: chiều ngược — một mã căn S09 không trỏ hai căn
  const maHaiCan = await rows(`SELECT value FROM registry_aliases WHERE source = 'S09' AND kind = 'ma_nguon' AND value LIKE 'danh-ba-can/%'
     AND retired_at IS NULL GROUP BY value HAVING count(DISTINCT object_key) > 1`);
  assert.equal(maHaiCan.length, 0, "mã S09 trỏ hai căn");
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

// ---- AC-9: mọi thứ rời máy chỉ mang mã S09 ----------------------------------------------------------------------------------
const BANG_CAM = [/^stg_/, "buildings", "stacks", "units", "registry_aliases"];
const bangCamTrongDay = (fill) => fill.filter((t) => BANG_CAM.some((m) => (m instanceof RegExp ? m.test(t) : m === t)));
const VUNG = [/^pipeline\/lib\/s09-can-(cao-tang|dung)/, /^pipeline\/lib\/s16-dung/, /^pipeline\/scripts\/danh-ba-s09-can/,
  /^docs\/superpowers\/(plans|specs)\/2026-11-(18|26)-nap-s09-can-cao-tang/, /^_acceptance\/nap-s09-can-cao-tang-vao-danh-ba\//];
const noiTrung = (h) => h.path.replace(/\[\d+\]/g, "").split(".").slice(0, 2).join(".");

test("AC-9 danh sách đẩy không có stg và ba bảng vật thể; thẻ, log, tệp của hàng 0 tên thật; cấy tên vào thẻ thì bộ soát đỏ, không in giá trị", async () => {
  assert.deepEqual(bangCamTrongDay(FILL), [], "danh sách đẩy cloud có bảng cấm");
  assert.deepEqual(bangCamTrongDay([...FILL, "stg_s09_danh_ba", "units"]), ["stg_s09_danh_ba", "units"], "chiều đỏ: bộ kiểm bảng cấm phải bắt");
  // Danh sách tên nguồn thật: DB máy thu, chỉ đọc; rỗng hay đọc không được thì đỏ (không âm thầm bỏ phần soát).
  const may = new pg.Client({ connectionString: process.env.S09_MAY_THU ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" });
  await may.connect();
  let entries, dinhDanh;
  try {
    await may.query("SET default_transaction_read_only = on");
    entries = await docSourceNameEntries(may);
    dinhDanh = new Set((await may.query(`SELECT table_name AS t FROM information_schema.tables WHERE table_schema = 'public'
        UNION SELECT column_name FROM information_schema.columns WHERE table_schema = 'public'`)).rows.map((r) => r.t));
  } finally { await may.end(); }
  assert.ok(entries.length > 0, "không đọc được danh sách tên nguồn — phần soát tên không chạy được");
  const boDinhDanh = (t) => String(t).replace(/[A-Za-z0-9_]+/g, (w) => (dinhDanh.has(w) ? " " : w));
  await db.query("BEGIN");
  try {
    const log = [];
    await dungS09.buocS09Can(db, { log: (x) => log.push(x), lanDau: true });
    const the = (await db.query("SELECT item_id, title, evidence, decision_note FROM review_queue WHERE item_id LIKE 's09-can-lech:%' ORDER BY item_id")).rows;
    assert.ok(the.length >= 1 && log.length >= 1, "tiền đề: phải có thẻ và log để soát");
    const tep = execFileSync("git", ["-C", GOC, "ls-files"], { encoding: "utf8" }).split("\n").filter((f) => VUNG.some((re) => re.test(f)) && !/\.(png|jpe?g|webp|gif)$/i.test(f));
    assert.ok(tep.length >= 4, `tiền đề: phải có tệp của hàng để soát, thấy ${tep.length}`);
    const noiDung = Object.fromEntries(tep.map((f) => { try { return [f, boDinhDanh(readFileSync(join(GOC, f), "utf8"))]; } catch { return [f, ""]; } }));
    assert.deepEqual(guardValues({ review_queue: the, log: log.map(boDinhDanh), tep: noiDung }, entries).map(noiTrung), [],
      "thẻ, log hay tệp của hàng mang tên nguồn thật");
    const GIA = "zz-nguon-gia-lap-s43";
    await db.query("UPDATE review_queue SET evidence = evidence || jsonb_build_object('ghi', $1::text) WHERE item_id LIKE 's09-can-lech:%'", [`từ ${GIA}`]);
    const the2 = (await db.query("SELECT item_id, title, evidence, decision_note FROM review_queue WHERE item_id LIKE 's09-can-lech:%'")).rows;
    const trung = guardValues({ review_queue: the2 }, [...entries, { code: "S99", realName: GIA, wholeOnly: false }]);
    assert.deepEqual([...new Set(trung.map(noiTrung))], ["review_queue.evidence"], "chiều đỏ: cấy tên giả lập vào thẻ phải bị bắt ở review_queue.evidence");
    assert.ok(!JSON.stringify(trung).includes(GIA), "bộ soát in giá trị trúng");
  } finally { await db.query("ROLLBACK"); }
});

// ---- AC-8: chạy lại và đổi thứ tự nguồn không đổi tập căn ------------------------------------------------------------------------
// Hai DB riêng, cùng bộ dòng: toà «E8» có S09 gói 1 (tầng 02–04) + năm căn cao tầng S09, và S16 năm căn (khuôn «toà.tầng.trục»: 02.01, 02.02, 03.01, 03.03, 04.01).
// Mã chung (theo tầng, số): 02.01, 02.02, 03.01, 04.01 ↔ A.02.01, A.02.02, A.03.01, A.04.01. Riêng S16: 03.03 (S16 thắng cấu trúc — đúc ở cả hai thứ tự).
// Riêng S09: A.03.05 — S16 trước: lên thẻ, không căn; S09 trước: căn đã đúc ở yên và lên thẻ của toà (luật đã khai ở AC-8).
// Một «lượt dựng» = bước S09 gói 1 → S16 → căn S09 (thứ tự trong dung()); thứ tự NGUỒN là dữ liệu nào về trước.
import { buocS09DanhBa } from "../lib/s09-dung.mjs";
import { KIND_GOI_1, SOURCE_ID_DANH_MUC_GOI_1 } from "../lib/s09-danh-ba-can.mjs";
import { buocS16 } from "../lib/s16-dung.mjs";

const SLUG8 = "q43-e8n";
const CAN16 = [["2", "E8.02.01"], ["2", "E8.02.02"], ["3", "E8.03.01"], ["3", "E8.03.03"], ["4", "E8.04.01"]];
const CAN09 = { "02": [["q43-e8c-1", "A.02.01"], ["q43-e8c-2", "A.02.02"]], "03": [["q43-e8c-3", "A.03.01"], ["q43-e8c-4", "A.03.05"]],
  "04": [["q43-e8c-5", "A.04.01"]] };

async function napS09E8(c) {
  await c.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ('q43-e8-s09', 'vn', 's09-danh-ba', '{}')`);
  let dong = 0;
  const ghi = (kind, sid, payload, meta = {}) => c.query(
    `INSERT INTO stg_s09_danh_ba (snapshot_id, dong, kind, source_id, payload, meta, fetched_at) VALUES ('q43-e8-s09', $1, $2, $3, $4::jsonb, $5::jsonb, '2026-11-24T00:00:00Z')`,
    [++dong, kind, sid, JSON.stringify(payload), JSON.stringify(meta)]);
  await ghi(KIND_GOI_1.danhMuc, SOURCE_ID_DANH_MUC_GOI_1, { code: "200", data: [{ id: "q43-e8", name: "Q43 E8 S09", project_locations: [{ province: "Hà Nội", province_code: "01" }] }] });
  await ghi(KIND_GOI_1.toa, "q43-e8", { code: "200", data: [{ id: "q43-e8-A", name: "E8" }] });
  await ghi(KIND_GOI_1.tang, "q43-e8-A", { code: "200", data: Object.keys(CAN09).map((f) => ({ id: `q43-e8-A-${f}`, name: f })) }, { duAnId: "q43-e8" });
  for (const [f, cans] of Object.entries(CAN09)) {
    await ghi("can-cao-tang", `q43-e8-A-${f}`, { code: 200, data: cans.map(([id, code]) => ({ id, code, name: code, increment_number: 1 })) },
      { duAnId: "q43-e8", toaId: "q43-e8-A", toaTen: "E8", tangId: `q43-e8-A-${f}`, tangTen: f, status: 200, soCan: cans.length });
  }
}
async function napS16E8(c) {
  await c.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ('q43-e8-s16', 'vn', 'S16', '{}')`);
  await c.query(`INSERT INTO stg_s16_khu (snapshot_id, du_an, khu_id, khu_ten) VALUES ('q43-e8-s16', 'q8', 'K1', 'Khu 1')`);
  await c.query(`INSERT INTO stg_s16_toa (snapshot_id, du_an, khu_id, khu_nhan, toa_id, toa_ten) VALUES ('q43-e8-s16', 'q8', 'K1', 'K1', 'TA', 'E8')`);
  for (const [f, ma] of CAN16) {
    await c.query(`INSERT INTO stg_s16_can (snapshot_id, du_an, khu_nhan, toa_id, toa_ten, tang, ma_can, pha) VALUES ('q43-e8-s16', 'q8', 'K1', 'TA', 'E8', $1, $2, 1)`, [f, ma]);
  }
}
const luotDung = async (c, P, b16 = buocS16) => {
  await buocS09DanhBa(c, { log: () => {}, noi: { "q43-e8": SLUG8 }, noiS16: { q8: SLUG8 } });
  await b16(c, { log: () => {}, khu: new Map([[P, { id: P, slug: SLUG8 }]]), isoKhu: new Map([[P, "VN-HN"]]), noi: { q8: SLUG8 } });
  const r = await dungS09.buocS09Can(c, { log: () => {}, lanDau: true }); return r;
};
/** Ảnh nội dung không phụ thuộc khoá sinh: mỗi căn mang mã S16 → các bí danh của nó; thẻ theo mã; số đếm bảng. */
async function anhE8(c) {
  const q = async (sql) => (await c.query(sql)).rows;
  const can16 = (await q(`SELECT string_agg(a.source || '|' || a.value, ';' ORDER BY a.source, a.value) AS s FROM units u
      JOIN registry_aliases a ON a.object_key = u.unit_key AND a.retired_at IS NULL AND a.kind = 'ma_nguon'
     WHERE u.status = 'active' GROUP BY u.unit_key HAVING bool_or(a.source = 'S16')`)).map((r) => r.s).sort();
  const the = (await q(`SELECT item_id FROM review_queue WHERE item_id LIKE 's09-can-lech:%'`)).map((r) => r.item_id).sort();
  const dem = (await q(`SELECT (SELECT count(*) FROM units)::int AS can, (SELECT count(*) FROM stacks)::int AS truc,
      (SELECT count(*) FROM registry_aliases)::int AS bi_danh, (SELECT count(*) FROM review_queue)::int AS the`))[0];
  const chiS09 = (await q(`SELECT count(*)::int AS n FROM units u WHERE NOT EXISTS (SELECT 1 FROM registry_aliases a WHERE a.object_key = u.unit_key
      AND a.source <> 'S09' AND a.kind = 'ma_nguon')`))[0].n;
  return { can16, the, dem, chiS09 };
}

test("AC-8 hai thứ tự nguồn ra cùng tập căn và bí danh trên mã chung; dựng lại 0 mới; đỏ «thứ tự» khi bước S16 bỏ tra căn S09", async () => {
  const mo = async (hau) => { const c = new pg.Client({ connectionString: await taoDbThu(`${TEN}_${hau}`) }); await c.connect(); return c; };
  const nut = async (c) => (await c.query(`INSERT INTO asset_nodes (node_type, name, slug, aliases, area_ids, dd_field, meta)
      VALUES ('project', 'Q43 E8 Dự án', $1, '{}', '{}', 'SubdivisionName', '{}') RETURNING id::int AS id`, [SLUG8])).rows[0].id;
  const chay = async (b16) => {
    const [d1, d2] = [await mo("a"), await mo("b")];
    try {
      const [P1, P2] = [await nut(d1), await nut(d2)];
      await napS09E8(d1); await luotDung(d1, P1, b16); await napS16E8(d1); await luotDung(d1, P1, b16); // S09 về trước
      await napS16E8(d2); await luotDung(d2, P2, b16); await napS09E8(d2); await luotDung(d2, P2, b16); // S16 về trước
      const [a1, a2] = [await anhE8(d1), await anhE8(d2)];
      for (const [c, P] of [[d1, P1], [d2, P2]]) { await luotDung(c, P, b16); await luotDung(c, P, b16); }
      return { a1, a2, b1: await anhE8(d1), b2: await anhE8(d2) };
    } finally {
      await d1.end().catch(() => {}); await d2.end().catch(() => {});
      await xoaDbThu(`${TEN}_a`); await xoaDbThu(`${TEN}_b`);
    }
  };
  const { a1, a2, b1, b2 } = await chay();
  assert.equal(a1.can16.length, 5, "tiền đề: năm căn mang mã S16");
  assert.equal(a1.can16.filter((s) => s.includes("S09|danh-ba-can/")).length, 4, "tiền đề: bốn mã chung mang bí danh S09");
  assert.deepEqual(a1.can16, a2.can16, "thứ tự: căn và bí danh trên mã chung khác nhau giữa hai thứ tự nguồn");
  assert.deepEqual(a1.the, ["s09-can-lech:q43-e8-A"], "S09 trước: căn S09 còn lại lên một thẻ của toà");
  assert.deepEqual(a2.the, ["s09-can-lech:q43-e8-A"], "S16 trước: căn S09 không khớp lên một thẻ của toà");
  assert.deepEqual([a1.chiS09, a2.chiS09], [1, 0], "luật đã khai: căn S09 còn lại chỉ có ở thứ tự S09 trước");
  assert.deepEqual([b1.dem, b2.dem], [a1.dem, a2.dem], "dựng lại sinh khoá, bí danh hay thẻ mới");

  const ten = `.dot-bien-${process.pid}-s16.mjs`;
  const ma = readFileSync(join(LIB, "s16-dung.mjs"), "utf8");
  assert.ok(ma.includes("/* DOT-BIEN:bo-tra-s09 */ bS09"), "không thấy chỗ đột biến bo-tra-s09");
  writeFileSync(join(LIB, ten), ma.replace("/* DOT-BIEN:bo-tra-s09 */ bS09", "false"));
  let hong;
  try { hong = (await import(pathToFileURL(join(LIB, ten)).href)).buocS16; } finally { rmSync(join(LIB, ten), { force: true }); }
  const r = await chay(hong);
  assert.notDeepEqual(r.a1.can16, r.a2.can16, "thứ tự: đột biến bỏ tra căn S09 trong bước S16 mà hai thứ tự vẫn ra cùng tập");
});

// ---- AC-8 bước đêm: mốc danh_ba_moc (144) ------------------------------------------------------------------------------------
// Đếm câu gửi tới view căn bằng bọc c.query: không có bản thu hay toà mới từ lượt trước → 0 câu đọc view; chỉ có toà S09 mới
// (bí danh DA42 mới, vd sau thẻ luật — không bản thu mới) → có đọc, và căn của toà ấy vào.
const docView = (fn) => async () => {
  let n = 0;
  const goc = db.query.bind(db);
  db.query = (sql, ...r) => { if (typeof sql === "string" && /FROM v_s09_db_can_cao_tang/.test(sql)) n++; return goc(sql, ...r); };
  try { const kq = await fn(); return { n, kq }; } finally { db.query = goc; }
};
const dem1 = () => dungS09.buocS09Can(db, { log: () => {}, dem: true });

test("AC-8 bước đêm — không có gì mới: 0 câu đọc view căn, không ghi", async () => {
  await db.query("BEGIN");
  try {
    const { n, kq } = await docView(dem1)();
    assert.deepEqual({ n, kq }, { n: 0, kq: { bo_qua: "khong-co-gi-moi" } }, "không gì mới");
  } finally { await db.query("ROLLBACK"); }
});

test("AC-8 bước đêm — chỉ có toà S09 mới (không bản thu mới): có đọc view, căn của toà ấy vào", async () => {
  await db.query("BEGIN");
  try {
    const bk = moiKhoa("bld");
    const { region_node_id: node, iso_region: iso } = (await db.query("SELECT region_node_id, iso_region FROM buildings LIMIT 1")).rows[0];
    await db.query(`INSERT INTO buildings (building_key, region_node_id, upi, iso_region, catalog_tier) VALUES ($1,$2,$3,$4,'mot_loi_khai')`,
      [bk, node, upiToa(iso, bk), iso]);
    await db.query(`INSERT INTO registry_aliases (object_key, kind, value, source, first_seen) VALUES ($1,'ma_nguon','danh-ba-toa/q43-t-g','S09', now() + interval '1 second')`, [bk]);
    const { n, kq } = await docView(dem1)();
    assert.ok(n > 0, "toà mới: phải đọc view căn");
    assert.equal(kq.duc_moi, 2, "toà mới «q43-t-g»: hai căn đúc");
  } finally { await db.query("ROLLBACK"); }
});

// S4-r1 (AC-8, migration 150): rào theo dấu vân tay nội dung — bản thu cũ nạp muộn và căn nguồn khác mới vào toà S09 đều làm bước đêm chạy.
const treMuon = async (buoc) => {
  await db.query("BEGIN");
  try {
    // bản thu mới trong sổ bản thu (khoá ngoại của stg), chép từ bản đã nạp, rồi một dòng căn cao tầng giờ thu 30 ngày trước
    await db.query(`INSERT INTO airbnb_snapshots SELECT (jsonb_populate_record(NULL::airbnb_snapshots,
        to_jsonb(s) || jsonb_build_object('snapshot_id', 'q43__s09-danh-ba__nap-muon'))).*
      FROM airbnb_snapshots s WHERE s.snapshot_id = (SELECT snapshot_id FROM stg_s09_danh_ba WHERE kind = 'can-cao-tang' ORDER BY 1 LIMIT 1)`);
    await db.query(`INSERT INTO stg_s09_danh_ba (snapshot_id, dong, kind, source_id, payload, meta, fetched_at)
      SELECT 'q43__s09-danh-ba__nap-muon', dong, kind, source_id, payload, meta, fetched_at - interval '30 days'
        FROM stg_s09_danh_ba WHERE kind = 'can-cao-tang' ORDER BY snapshot_id, dong LIMIT 1`);
    const goc = db.query.bind(db); let n = 0;
    db.query = (sql, ...r) => { if (typeof sql === "string" && /FROM v_s09_db_can_cao_tang/.test(sql)) n++; return goc(sql, ...r); };
    try { await buoc(db, { log: () => {}, dem: true }); } finally { db.query = goc; }
    return n;
  } finally { await db.query("ROLLBACK"); }
};

test("AC-8 bước đêm — bản thu cũ (giờ thu trước mốc) nạp muộn: có đọc view căn", async () => {
  assert.ok((await treMuon(dungS09.buocS09Can)) > 0, "bản thu nạp muộn: phải đọc view căn");
});

test("AC-8 bước đêm — chiều đỏ: đột biến rào theo giờ thu thì bỏ qua bản thu nạp muộn", async () => {
  const ten = `.dot-bien-${process.pid}-moc-gio.mjs`;
  const ma = readFileSync(join(LIB, "s09-can-dung.mjs"), "utf8");
  const cho = "coDau ? Boolean(cu?.dau) && cu.dau === dau :";
  assert.ok(ma.includes(cho), "không thấy chỗ rào theo dấu vân tay");
  writeFileSync(join(LIB, ten), ma.replace(cho, "false ? false :"));
  let hong;
  try { hong = (await import(pathToFileURL(join(LIB, ten)).href)).buocS09Can; } finally { rmSync(join(LIB, ten), { force: true }); }
  assert.equal(await treMuon(hong), 0, "rào theo giờ thu: đột biến vẫn đọc view — phép đo không phân biệt hai rào");
});

test("AC-8 bước đêm — căn S16 mới vào toà S09 (không bản thu mới): có đọc view, căn S09 chờ thẻ nhận bí danh", async () => {
  await db.query("BEGIN");
  try {
    const u = moiKhoa("unt");
    await db.query(`INSERT INTO units (unit_key, building_key, stack_key, floor, sub_id, catalog_tier) VALUES ($1,$2,$3,'9',$4,'xac_minh')`,
      [u, K.coS16, K.truc5, `${K.truc5}:9`]);
    await db.query(`INSERT INTO registry_aliases (object_key, kind, value, source) VALUES ($1,'ma_nguon','q43-da16/B-0905','S16')`, [u]);
    const { n, kq } = await docView(dem1)();
    assert.ok(n > 0, "căn S16 mới: phải đọc view căn");
    const bd = (await db.query(`SELECT value FROM registry_aliases WHERE object_key = $1 AND source = 'S09' AND retired_at IS NULL`, [u])).rows;
    assert.deepEqual(bd.map((r) => r.value), ["danh-ba-can/q43-c5-b5"], "B.09.05 (chờ thẻ lệch tầng) nhận bí danh trên căn S16 mới");
    assert.ok(kq.bi_danh >= 1);
  } finally { await db.query("ROLLBACK"); }
});

// GS phán 01/12: một toà danh bạ mang HAI mã toà S09 (DB máy thu: một toà, 464 căn rơi «toà chưa nối» vì mã sau đè mã trước). Hai toà ma trận
// AC-1 «q43-t-a», «q43-t-b» (trọn, chưa nối, cùng tầng 01, số 01 và 02 trùng nhau) cùng trỏ một toà chỉ có S09: căn của CẢ HAI mã vào toà
// ấy. S4-r1 (AC-5, ô «trùng khoá ở toà chỉ S09»): căn mã trước (a01, a02) được đúc, căn mã sau cùng tầng/số (b01, b02) đi phần «trùng
// khoá» — không đúc căn thứ hai cùng trục, cùng tầng (0 căn hai khoá), không bí danh. Trong giao dịch, ROLLBACK.
const haiMa = async (buoc) => {
  await db.query("BEGIN");
  try {
    const bk = moiKhoa("bld");
    const { region_node_id: node, iso_region: iso } = (await db.query("SELECT region_node_id, iso_region FROM buildings LIMIT 1")).rows[0];
    await db.query(`INSERT INTO buildings (building_key, region_node_id, upi, iso_region, catalog_tier) VALUES ($1,$2,$3,$4,'mot_loi_khai')`,
      [bk, node, upiToa(iso, bk), iso]);
    for (const id of ["q43-t-a", "q43-t-b"]) {
      await db.query(`INSERT INTO registry_aliases (object_key, kind, value, source) VALUES ($1,'ma_nguon',$2,'S09')`, [bk, `danh-ba-toa/${id}`]);
    }
    const kq = await buoc(db, { log: () => {}, lanDau: true });
    const vao = (await db.query(`SELECT a.value FROM registry_aliases a JOIN units u ON u.unit_key = a.object_key
      WHERE u.building_key = $1 AND a.source = 'S09' AND a.kind = 'ma_nguon' AND a.value LIKE 'danh-ba-can/%' AND a.retired_at IS NULL ORDER BY 1`, [bk]))
      .rows.map((r) => r.value);
    const haiKhoa = Number((await db.query(`SELECT count(*) AS n FROM (SELECT stack_key, floor FROM units WHERE building_key = $1 AND status = 'active'
      AND stack_key IS NOT NULL GROUP BY 1, 2 HAVING count(*) > 1) z`, [bk])).rows[0].n);
    const soCan = Number((await db.query("SELECT count(*) AS n FROM units WHERE building_key = $1 AND status = 'active'", [bk])).rows[0].n);
    return { kq, vao, haiKhoa, soCan };
  } finally { await db.query("ROLLBACK"); }
};

test("một toà, hai mã toà S09 — căn mã trước được đúc, căn mã sau cùng tầng/số đi «trùng khoá», 0 căn hai khoá", async () => {
  const { kq, vao, haiKhoa, soCan } = await haiMa(dungS09.buocS09Can);
  assert.deepEqual(vao, ["q43-c-a01", "q43-c-a02"].map((x) => `danh-ba-can/${x}`), "căn mã trước vào toà, căn mã sau không mang bí danh");
  assert.equal(soCan, 2, "toà chỉ có hai căn (01, 02)");
  assert.equal(haiKhoa, 0, "căn hai khoá: hai mã toà cùng tầng/số không được đúc thành hai căn cùng trục, cùng tầng");
  // lượt chấm lại cả fixture: so với lượt nền cùng dữ liệu KHÔNG có toà hai mã — chênh đúng hai căn trùng khoá (b01, b02) và hai căn đúc
  await db.query("BEGIN");
  let nen;
  try { nen = await dungS09.buocS09Can(db, { log: () => {}, lanDau: true }); } finally { await db.query("ROLLBACK"); }
  assert.equal(kq.trung_khoa - nen.trung_khoa, 2, "ô trùng khoá ở toà chỉ S09: b01, b02");
  assert.equal(kq.duc_moi - nen.duc_moi, 2, "ô trùng khoá ở toà chỉ S09: chỉ a01, a02 được đúc");
});

test("một toà, hai mã toà S09 — chiều đỏ: đột biến bỏ đăng ký căn vừa đúc thì ra căn hai khoá", async () => {
  const ten = `.dot-bien-${process.pid}-dang-ky.mjs`;
  const ma = readFileSync(join(LIB, "s09-can-dung.mjs"), "utf8");
  // gỡ trọn khối đăng ký (cả nhánh có trục lẫn nhánh theo mã), không chỉ tắt nhánh if
  const cho = /\n\s*if \(!ngoaiKhuon\) co\.theoKhoa\.set\([^\n]*\n\s*else co\.khongTruc\.set\([^\n]*/;
  assert.ok(cho.test(ma), "không thấy khối đăng ký căn vừa đúc");
  writeFileSync(join(LIB, ten), ma.replace(cho, ""));
  let hong;
  try { hong = (await import(pathToFileURL(join(LIB, ten)).href)).buocS09Can; } finally { rmSync(join(LIB, ten), { force: true }); }
  const { haiKhoa } = await haiMa(hong);
  assert.equal(haiKhoa, 2, "căn hai khoá: đột biến bỏ đăng ký căn vừa đúc mà không ra căn hai khoá — phép đo không phân biệt");
});
