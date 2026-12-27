// sync-cloud-gan-tin.test.mjs — VT1 gan-tin-len-cloud AC-4, AC-5, AC-6: sync-cloud chở bảng gắn tin và bảng toà lên cloud.
// Chạy: bash db/db-thu.sh oneinvest_suite_vt1s --chay node --test --test-concurrency=1 pipeline/sync-cloud-gan-tin.test.mjs
// DB của riêng lượt (chép máy thu) + migration 148. Mỗi ca dựng lược đồ phủ riêng (vt1s<n>) chứa BẢNG cùng tên với view/bảng thật
// (sale_offers, offer_registry_link, registry_buildings…) và đọc bằng đúng đường đọc của sync (syncOnce với search_path phủ trước
// public). Cloud là exec GIẢ (khuôn của sync-cloud-che.test.mjs): trả catalog dựng từ catalog máy thu, ghi lại câu nạp đầu rồi dừng.
// Không ca nào gọi cloud thật. Tên nguồn: đọc từ source_registry của DB lượt; thông điệp ca không in token.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import pg from "pg";
import { findSourceNames } from "./lib/mask-source-names.mjs";
import { docSourceNameEntries } from "./lib/source-name-entries.mjs";
import * as SC from "./sync-cloud.mjs";
import { BANG_TUY_CHON, CHILD_OF_LIVE, FILL, RENAME, leakGate, localTypes, syncOnce } from "./sync-cloud.mjs";

const DB = process.env.DATABASE_URL;
const coDb = { skip: DB ? false : "thiếu DATABASE_URL — chạy qua db/db-thu.sh oneinvest_suite_vt1s --chay" };
const MIG = readFileSync(new URL("../db/migrations/148_gan_tin_len_cloud.sql", import.meta.url), "utf8");
const CATCHUP = "docs/ops/cloud-schema-catchup-2026-12-01-gan-tin.sql";
const HAI = ["registry_buildings", "offer_registry_link"];
const CAM = ["field_assertions", "registry_aliases", "offer_project", "offer_building", "offer_unit"];

let c;
before(async () => {
  if (!DB) return;
  c = new pg.Client({ connectionString: DB, types: localTypes });
  await c.connect();
  const { rows: [{ db }] } = await c.query("SELECT current_database() AS db");
  if (db === "oneinvest") throw new Error("DATABASE_URL trỏ DB oneinvest dùng chung — chạy qua db/db-thu.sh (DB của lượt)");
  await c.query(MIG);
});
after(async () => { await c?.end(); });

/** Lược đồ phủ: mỗi mục là một BẢNG chép từ public theo điều kiện; view/bảng thật cùng tên bị che khi đọc qua search_path phủ. */
async function dungPhu(schema, bang) {
  await c.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE; CREATE SCHEMA ${schema}`);
  for (const [t, where] of Object.entries(bang)) await c.query(`CREATE TABLE ${schema}.${t} AS SELECT * FROM public.${t} ${where}`);
  // Sổ băm RỖNG đi cùng bảng chép vài dòng: để sổ thật ở public thì lớp chặn xoá (HT85 AC-11) hiểu là máy thu mất cả bảng và dừng lượt,
  // đúng thiết kế. Tình huống ấy có ca riêng: HT85-AC-11/so-day-bang-phu ở dưới.
  for (const t of ["cloud_sync_ledger", "cloud_sync_ledger_meta"]) await c.query(`CREATE TABLE ${schema}.${t} (LIKE public.${t} INCLUDING ALL)`);
}
async function moPhu(schema) {
  const l = new pg.Client({ connectionString: DB, types: localTypes, options: `-c search_path=${schema},public` });
  await l.connect();
  return l;
}

/** Cloud GIẢ: `vang` = tên bảng cloud coi như chưa áp DDL (không có cột trong catalog). */
function cloudGia({ vang = [] } = {}) {
  const calls = [];
  const staged = [];
  const exec = async (sql) => {
    calls.push(sql);
    if (/INSERT INTO sync_stage\.rows/.test(sql)) {
      const m = sql.match(/(\$sync_[A-Za-z0-9]+\$)([\s\S]*)\1::jsonb/);
      staged.push(...JSON.parse(m[2]));
      throw new Error("VT1-DUNG-O-STAGE");
    }
    if (sql.includes("to_regclass('sync_stage.rows')")) return [{ r: "sync_stage.rows", s: "sync_stage.swaps" }];
    if (sql.includes("SELECT c.relname AS t, c.relkind::text AS kind")) {
      return [...sql.matchAll(/'([a-z0-9_]+)'/g)].map((x) => ({ t: x[1], kind: "r" }));
    }
    if (sql.includes("is_generated")) {
      const names = [...sql.matchAll(/'([a-z0-9_]+)'/g)].map((x) => x[1]).filter((t) => !vang.includes(t));
      const loc = names.map((t) => t.replace(/^ref_calib_/, "airdna_"));
      const { rows } = await c.query(
        `SELECT table_name AS t, column_name AS c FROM information_schema.columns WHERE table_schema = 'public' AND table_name = ANY($1)
         ORDER BY table_name, ordinal_position`, [loc]);
      return rows.map((r) => ({ t: RENAME(r.t), c: r.c, gen: false }));
    }
    if (sql.includes("aclexplode")) return [];
    if (sql.includes("FROM pg_roles WHERE rolname = 'anon'")) return [{ n: 1 }];
    if (/to_regclass\('public\./.test(sql)) return [{ r: null }];
    return [];
  };
  return { exec, calls, staged, soCauNap: () => calls.filter((s) => /INSERT INTO sync_stage\.rows/.test(s)).length };
}
async function chayLuot(local, opts, cloud = {}) {
  const cg = cloudGia(cloud);
  const log = [];
  let loi = null;
  try {
    await syncOnce({ local, exec: cg.exec, log: (s) => log.push(String(s)), ...opts });
  } catch (e) {
    loi = e;
  }
  return { loi, staged: cg.staged, soCauNap: cg.soCauNap(), log };
}
const quaScan = (r) => r.loi && /VT1-DUNG-O-STAGE/.test(r.loi.message) && r.loi.phase === "stage";

// ───── AC-4 (E4) ─────
test("VT1-AC-4/trong-fill", () => {
  for (const t of HAI) {
    assert.ok(FILL.includes(t), `FILL thiếu ${t}`);
    assert.equal(BANG_TUY_CHON.get(t), CATCHUP, `${t} phải là bảng tuỳ chọn trỏ ${CATCHUP}`);
  }
  assert.ok(FILL.indexOf("registry_buildings") > FILL.indexOf("asset_nodes"), "registry_buildings sau asset_nodes");
  assert.deepEqual(CHILD_OF_LIVE.offer_registry_link, ["offer_id", "sale_offers", "offer_id"], "offer_registry_link là con của tin sống");
  for (const t of CAM) assert.ok(!FILL.includes(t), `${t} không được vào FILL`);
});

/** Hai tin có dòng gắn; tin thứ hai «nghỉ» (vắng khỏi sale_offers phủ). Trả mã hai tin. */
async function phuTinNghi(schema) {
  const { rows } = await c.query(`SELECT offer_id FROM offer_registry_link ORDER BY offer_id LIMIT 2`);
  assert.equal(rows.length, 2, "tiền đề: DB lượt có ít nhất hai tin gắn danh bạ");
  const [song, nghi] = rows.map((r) => r.offer_id);
  await dungPhu(schema, {
    sale_offers: `WHERE offer_id = ${c.escapeLiteral(song)}`,
    offer_registry_link: `WHERE offer_id IN (${c.escapeLiteral(song)}, ${c.escapeLiteral(nghi)})`,
  });
  return { song, nghi };
}
test("VT1-AC-4/tin-nghi", coDb, async () => {
  const { song, nghi } = await phuTinNghi("vt1s1");
  const l = await moPhu("vt1s1");
  try {
    const r = await chayLuot(l, { fill: ["offer_registry_link"] });
    assert.ok(quaScan(r), `lượt phải tới câu nạp (pha ${r.loi?.phase}: ${r.loi?.message?.slice(0, 120)})`);
    const ids = r.staged.map((x) => x.offer_id);
    assert.ok(ids.includes(song), "tin sống phải có dòng trong payload");
    assert.ok(!ids.includes(nghi), "tin nghỉ không được có dòng trong payload (offer_registry_link là con của tin sống)");
  } finally {
    await l.end();
  }
});
// VT1 gộp trước GT9 (GS 01/12): khi bộ lọc tin ảnh của GT9 (IMAGE_ONLY_ROWS) có trong sync-cloud, MỌI bảng FILL là con của
// sale_offers phải có mục lọc — thiếu là dòng con của tin ảnh lên cloud trong khi tin ở lại máy thu. Trước GT9 chốt này không có gì
// để soát; ca tin ảnh thật bên dưới chạy khi export có mặt.
export function conThieuLocTinAnh(sc = SC) {
  if (!sc.IMAGE_ONLY_ROWS) return null;
  return Object.entries(sc.CHILD_OF_LIVE)
    .filter(([t, [, cha]]) => cha === "sale_offers" && sc.FILL.includes(t) && !sc.IMAGE_ONLY_ROWS[t])
    .map(([t]) => t);
}
test("VT1-AC-4/chot-tin-anh", () => {
  // Đối chứng hai chiều của chính hàm chốt, trên module giả: thiếu mục thì nêu tên, đủ mục thì rỗng, chưa có GT9 thì null.
  const gia = { FILL: ["sale_offers", "offer_registry_link", "nights"], CHILD_OF_LIVE: { offer_registry_link: ["offer_id", "sale_offers", "offer_id"], nights: ["listing_id", "listings", "id"] } };
  assert.equal(conThieuLocTinAnh(gia), null, "chưa có IMAGE_ONLY_ROWS thì không soát");
  assert.deepEqual(conThieuLocTinAnh({ ...gia, IMAGE_ONLY_ROWS: { sale_offers: "x" } }), ["offer_registry_link"], "thiếu mục phải nêu tên bảng");
  assert.deepEqual(conThieuLocTinAnh({ ...gia, IMAGE_ONLY_ROWS: { sale_offers: "x", offer_registry_link: "y" } }), []);
  const thieu = conThieuLocTinAnh();
  if (thieu === null) return;
  assert.deepEqual(thieu, [], `IMAGE_ONLY_ROWS thiếu bảng con của tin: ${thieu?.join(", ")} — dòng con của tin đọc từ ảnh sẽ lên cloud`);
});
test("VT1-AC-4/tin-anh", { skip: !DB ? coDb.skip : SC.IMAGE_ONLY_ROWS ? false : "chưa có bộ lọc tin ảnh của GT9 ở main — chốt VT1-AC-4/chot-tin-anh thay; ca này chạy khi GT9 gộp" }, async () => {
  const { song, nghi } = await phuTinNghi("vt1s2");
  // Cả hai tin sống; tin thứ hai là tin S03 đọc từ ảnh (view của GT9 trong lược đồ phủ) → ở lại máy thu.
  await c.query(`INSERT INTO vt1s2.sale_offers SELECT * FROM public.sale_offers WHERE offer_id = $1`, [nghi]);
  await c.query(`CREATE VIEW vt1s2.s03_image_offer_ids AS SELECT ${c.escapeLiteral(nghi)}::text AS offer_id`);
  const l = await moPhu("vt1s2");
  try {
    const r = await chayLuot(l, { fill: ["offer_registry_link"] });
    assert.ok(quaScan(r), `lượt phải tới câu nạp (pha ${r.loi?.phase})`);
    const ids = r.staged.map((x) => x.offer_id);
    assert.ok(ids.includes(song), "tin thường phải có dòng");
    assert.ok(!ids.includes(nghi), "tin đọc từ ảnh không được lên payload: offer_registry_link thiếu mục IMAGE_ONLY_ROWS");
  } finally {
    await l.end();
  }
});
test("VT1-AC-4/cloud-thieu-bang", coDb, async () => {
  await phuTinNghi("vt1s3");
  await c.query(`CREATE TABLE vt1s3.registry_buildings AS SELECT * FROM public.registry_buildings LIMIT 3`);
  const l = await moPhu("vt1s3");
  try {
    const r = await chayLuot(l, { fill: ["sale_offers", ...HAI] }, { vang: HAI });
    assert.ok(quaScan(r), `cloud thiếu hai bảng tuỳ chọn: lượt không được dừng (pha ${r.loi?.phase}: ${r.loi?.message?.slice(0, 120)})`);
    for (const t of HAI) {
      const dong = r.log.filter((s) => s.includes(`bỏ qua ${t} — cloud chưa có bảng`));
      assert.equal(dong.length, 1, `đúng một dòng cảnh báo cho ${t}`);
      assert.ok(dong[0].includes(CATCHUP), `dòng cảnh báo ${t} phải nêu tệp DDL`);
    }
    assert.ok(r.staged.length > 0, "các bảng khác vẫn có câu nạp");
  } finally {
    await l.end();
  }
});

// HT85 AC-11: cùng cách dựng, nhưng sổ băm đầy mà bảng tin co quá nửa → dừng ở lớp chặn xoá, không gửi dòng nào. Sổ rỗng thì đi tiếp.
test("HT85-AC-11/so-day-bang-phu: sổ băm 10 tin, bảng phủ còn 1 tin → dừng pha shrink, 0 câu nạp; cùng bảng ấy mà sổ rỗng → tới câu nạp", coDb, async () => {
  const { song } = await phuTinNghi("vt1s5");
  const l = await moPhu("vt1s5");
  try {
    const rong = await chayLuot(l, { fill: ["sale_offers"] });
    assert.ok(quaScan(rong), `đối chứng sổ rỗng: lượt phải tới câu nạp (pha ${rong.loi?.phase}: ${rong.loi?.message?.slice(0, 120)})`);
    assert.deepEqual(rong.staged.map((x) => x.offer_id), [song], "tiền đề: bảng phủ còn đúng một tin");
    await c.query("INSERT INTO vt1s5.cloud_sync_ledger (tbl, pk, h, run_id) SELECT 'sale_offers', 'cu-' || i, decode('00', 'hex'), 'thu' FROM generate_series(1, 10) i");
    const day = await chayLuot(l, { fill: ["sale_offers"] });
    assert.equal(day.loi?.phase, "shrink", `sổ đầy mà bảng co: phải dừng ở pha shrink (pha ${day.loi?.phase}: ${day.loi?.message?.slice(0, 120)})`);
    assert.match(day.loi.message, /sale_offers \(10 khoá trên 10\)/);
    assert.equal(day.soCauNap, 0, "lớp chặn xoá dừng mà vẫn có câu nạp");
  } finally {
    await l.end();
  }
});

// ───── AC-5 (E5): tên toà mang tên nguồn thật ─────
test("VT1-AC-5/che-ten-toa", coDb, async () => {
  const entries = await docSourceNameEntries(c);
  const e = entries.find((x) => x.realName.trim().length >= 4);
  assert.ok(e, "tiền đề: sổ của lượt có tên nguồn");
  await dungPhu("vt1s4", { registry_buildings: "ORDER BY building_key LIMIT 5", sale_offers: "LIMIT 0" });
  const { rows: [k] } = await c.query("SELECT building_key FROM vt1s4.registry_buildings ORDER BY 1 LIMIT 1");
  await c.query("UPDATE vt1s4.registry_buildings SET building_name = $1 WHERE building_key = $2", [`Toà A ${e.realName}`, k.building_key]);
  const l = await moPhu("vt1s4");
  try {
    const bat = await chayLuot(l, { fill: ["registry_buildings"] });
    assert.ok(quaScan(bat), `có che mà lượt không qua scan (pha ${bat.loi?.phase})`);
    const gui = bat.staged.find((r) => r.building_key === k.building_key);
    assert.ok(gui, "dòng toà cấy phải có trong payload");
    assert.equal(findSourceNames(JSON.stringify(bat.staged), entries).length, 0, "payload đã che còn tên nguồn");
    assert.ok(gui.building_name.includes(e.code), "tên toà gửi đi phải mang mã nguồn thay cho tên thật");
    const tat = await chayLuot(l, { fill: ["registry_buildings"], che: false });
    assert.equal(tat.loi?.phase, "scan", "tắt che mà lượt không dừng ở scan");
    assert.ok(tat.loi.message.includes("registry_buildings.building_name"), "thông điệp phải nêu registry_buildings.building_name");
    assert.equal(findSourceNames(tat.loi.message, entries).length, 0, "thông điệp không được chứa tên nguồn");
    assert.equal(tat.soCauNap, 0, "exec cloud giả không được nhận câu nạp");
  } finally {
    await l.end();
  }
});

// ───── AC-6 (E6): năm bảng cấm trên cloud — ma trận 5 × {vắng, rỗng, có dòng} ─────
function execGia(bang, trangThai) {
  return async (sql) => {
    if (/table_name LIKE 'stg_%'/.test(sql)) return [];
    const reg = sql.match(/to_regclass\('(?:public\.)?([a-z_0-9]+)'\)/);
    if (reg) return [{ r: reg[1] === bang && trangThai !== "vang" ? bang : null }];
    if (new RegExp(`FROM public\\."${bang}"`).test(sql)) return [{ n: trangThai === "co-dong" ? 7 : 0 }];
    if (/FROM pg_roles WHERE rolname = 'anon'/.test(sql)) return [{ n: 1 }];
    if (/count\(\*\)/.test(sql)) return [{ n: 0 }];
    return [];
  };
}
for (const bang of CAM) {
  for (const tt of ["vang", "rong", "co-dong"]) {
    test(`VT1-AC-6/${bang}/${tt}`, async () => {
      const leaks = (await leakGate(execGia(bang, tt))).filter((x) => x.startsWith(`${bang}=`));
      assert.deepEqual(leaks, tt === "co-dong" ? [`${bang}=7`] : [], `${bang} ${tt}`);
    });
  }
}
