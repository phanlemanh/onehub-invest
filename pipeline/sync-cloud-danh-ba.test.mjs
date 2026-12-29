// sync-cloud-danh-ba.test.mjs — DN4 danh bạ lên cloud AC-2, AC-8: sync-cloud chở năm bảng chiếu, soát bản chiếu trước khi gửi.
// Chạy: bash db/db-thu.sh oneinvest_suite_dn4s --chay node --test --test-concurrency=1 pipeline/sync-cloud-danh-ba.test.mjs
// DB của riêng lượt (chép máy thu) + migration 173. Ca phá dựng lược đồ phủ riêng (dn4s<n>) chứa BẢNG cùng tên với view chiếu và đọc
// bằng đúng đường đọc của sync (search_path phủ trước public). Cloud là exec GIẢ (khuôn sync-cloud-gan-tin.test.mjs): trả catalog dựng
// từ catalog máy thu, ghi lại câu nạp đầu rồi dừng. Không ca nào gọi cloud thật; thông điệp không in mã hay khoá.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import pg from "pg";
import { apDanhBaCloud } from "./lib/ap-danh-ba-cloud.mjs";
import { kiemBangDay } from "./lib/s16-soat.mjs";
import { docSourceNameEntries } from "./lib/source-name-entries.mjs";
import {
  BAN_CHIEU_MOI, BANG_TUY_CHON, COT_BAN_CHIEU, COT_SO_DU_AN, FILL, RENAME, TUOI_CANH_BAO_GIAY, banChieuVangMayThu, leakGate, localTypes,
  soatBanChieu, soatSoDuAn, syncOnce, trangThaiBanChieu, trangThaiSoDuAn,
} from "./sync-cloud.mjs";

const DB = process.env.DATABASE_URL;
const coDb = { skip: DB ? false : "thiếu DATABASE_URL — chạy qua db/db-thu.sh oneinvest_suite_dn4s --chay" };
const CATCHUP = "docs/ops/cloud-schema-catchup-2026-12-16-danh-ba-api.sql";
const NAM = ["registry_buildings", ...BAN_CHIEU_MOI];
const KHOA = randomBytes(24).toString("hex");

let c;
before(async () => {
  if (!DB) return;
  if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB)) throw new Error("DATABASE_URL phải là DB của riêng lượt oneinvest_suite_* (db/db-thu.sh --chay)");
  await apDanhBaCloud(DB, { khoa: KHOA }); // DN8: 175 + làm tươi bản chiếu bằng khoá thử của lượt
  c = new pg.Client({ connectionString: DB, types: localTypes });
  await c.connect();
  await c.query(readFileSync(new URL("../db/migrations/180_so_du_an_cong_khai.sql", import.meta.url), "utf8")); // PB41: sổ dự án
});
after(async () => { await c?.end(); });

let soPhu = 0;
/** Lược đồ phủ: mỗi mục là một BẢNG dựng bằng câu SELECT (đọc public, khoá thử đặt trong phiên dựng). */
async function dungPhu(bang) {
  const schema = `dn4s${process.pid}_${++soPhu}`;
  await c.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE; CREATE SCHEMA ${schema}`);
  await c.query("SELECT set_config('onehub.danh_ba_khoa', $1, false)", [KHOA]);
  for (const [t, sel] of Object.entries(bang)) await c.query(`CREATE TABLE ${schema}.${t} AS ${sel}`);
  return schema;
}
async function moPhu(schema) {
  const sp = schema ? `${schema},public` : "public";
  const l = new pg.Client({ connectionString: DB, types: localTypes, options: `-c search_path=${sp} -c onehub.danh_ba_khoa=${KHOA}` });
  await l.connect();
  return l;
}
async function soat(schema, opts) {
  const l = await moPhu(schema);
  try { await soatBanChieu(l, FILL, opts); return null; } catch (e) { return e; } finally { await l.end(); }
}

/** Cloud GIẢ: catalog cột lấy từ public của DB lượt; câu nạp staging đầu tiên ghi lại rồi ném để dừng lượt. */
// `quaStage`: nhận MỌI câu nạp (ghi dòng theo bảng vào `theoBang`) và dừng ở câu tráo — đo lượt chép trọn (E4).
// `vang`: bảng cloud chưa có (catalog cột không trả) · `cotThem`: { bảng: cột } thêm vào catalog cột cloud.
function cloudGia({ quaStage = false, vang = [], cotThem = {} } = {}) {
  const staged = [];
  const theoBang = new Map();
  const exec = async (sql) => {
    if (/INSERT INTO sync_stage\.rows/.test(sql)) {
      const m = sql.match(/(\$sync_[A-Za-z0-9]+\$)([\s\S]*)\1::jsonb/);
      const dong = JSON.parse(m[2]);
      staged.push(...dong);
      const tbl = sql.match(/SELECT '[^']*', '([^']+)', x FROM/)[1];
      theoBang.set(tbl, [...(theoBang.get(tbl) ?? []), ...dong]);
      if (quaStage) return [];
      throw new Error("DN4-DUNG-O-STAGE");
    }
    if (quaStage && /sync_stage\.swaps/.test(sql) && /INSERT INTO sync_stage\.swaps/.test(sql)) throw new Error("DN4-DUNG-O-SWAP");
    if (sql.includes("to_regclass('sync_stage.rows')")) return [{ r: "sync_stage.rows", s: "sync_stage.swaps" }];
    if (sql.includes("SELECT c.relname AS t, c.relkind::text AS kind")) return [...sql.matchAll(/'([a-z0-9_]+)'/g)].map((x) => ({ t: x[1], kind: "r" }));
    if (sql.includes("is_generated")) {
      const names = [...sql.matchAll(/'([a-z0-9_]+)'/g)].map((x) => x[1]);
      const { rows } = await c.query(`SELECT table_name AS t, column_name AS c FROM information_schema.columns
         WHERE table_schema = 'public' AND table_name = ANY($1) ORDER BY table_name, ordinal_position`, [names]);
      const ra = rows.filter((r) => !vang.includes(RENAME(r.t))).map((r) => ({ t: RENAME(r.t), c: r.c, gen: false }));
      for (const [t, cot] of Object.entries(cotThem)) if (names.includes(t)) ra.push({ t, c: cot, gen: false });
      return ra;
    }
    if (sql.includes("FROM pg_roles WHERE rolname = 'anon'")) return [{ n: 1 }];
    if (/to_regclass\('public\./.test(sql)) return [{ r: null }];
    return [];
  };
  return { exec, staged, theoBang };
}
async function chayLuot(schema, opts = {}) {
  const l = await moPhu(schema);
  const { che = true, fill = NAM, ...gia } = opts;
  const cg = cloudGia(gia);
  const log = [];
  let loi = null;
  try {
    await syncOnce({ local: l, exec: cg.exec, log: (s) => log.push(String(s)), fill, kieu: "tron", ghiSoBat: false, che });
  } catch (e) {
    loi = e;
  } finally {
    await l.end();
  }
  return { loi, staged: cg.staged, theoBang: cg.theoBang, log };
}

// ───── AC-2 (E3): danh sách bảng ─────
test("DN4-AC-2/trong-fill: bốn bảng chiếu mới đứng ngay sau registry_buildings, là bảng tuỳ chọn trỏ tệp DDL", () => {
  const i = FILL.indexOf("registry_buildings");
  assert.deepEqual(FILL.slice(i, i + 5), NAM, "DN4-AC-2 thứ tự FILL");
  for (const t of BAN_CHIEU_MOI) assert.equal(BANG_TUY_CHON.get(t), CATCHUP, `DN4-AC-2 ${t} phải là bảng tuỳ chọn trỏ ${CATCHUP}`);
  assert.equal(kiemBangDay(FILL), null, "DN4-AC-2 bảng chiếu không được trúng danh sách cấm S16");
  for (const t of ["registry_aliases", "field_assertions", "units", "buildings"]) assert.ok(!FILL.includes(t), `DN4-AC-2 ${t} không được vào FILL`);
  assert.deepEqual(Object.keys(COT_BAN_CHIEU).sort(), [...NAM].sort(), "DN4-AC-2 COT_BAN_CHIEU phủ đúng năm bảng");
});

test("DN4-AC-2/may-thu-chua-ap: máy thu chưa có view 173 → bỏ qua đúng bảng vắng", async () => {
  const gia = { query: async (_s, [ds]) => ({ rows: ds.filter((t) => t !== "registry_units").map((t) => ({ t })) }) };
  assert.deepEqual(await banChieuVangMayThu(gia), BAN_CHIEU_MOI.filter((t) => t !== "registry_units"));
  assert.deepEqual(await banChieuVangMayThu(gia, ["sale_offers"]), [], "DN4-AC-2 fill không có bảng chiếu thì không hỏi máy thu");
});

// ───── AC-2, AC-8 (E4, E9): soát bản chiếu ─────
test("DN4-AC-2/lanh: bản chiếu thật (có khoá) qua soát", coDb, async () => {
  assert.equal(await soat(null), null);
});

test("DN4-AC-2/cot-la: thêm một cột ngoài danh sách → dừng ở pha ban-chieu", coDb, async () => {
  const s = await dungPhu({ registry_units: "SELECT *, 'x'::text AS ghi_chu FROM public.registry_units LIMIT 5" });
  const e = await soat(s);
  assert.equal(e?.phase, "ban-chieu", `DN4-AC-2 cột lạ phải dừng ở ban-chieu, nhận ${e?.phase} ${e?.message}`);
  assert.match(e.message, /registry_units\.ghi_chu/);
});

test("DN4-AC-2/khoa-vang: code_hmac NULL → dừng, thông điệp không chứa giá trị", coDb, async () => {
  const s = await dungPhu({ registry_code_hashes: "SELECT NULL::text AS code_hmac, unit_code_hmac, object_key, building_key FROM public.registry_code_hashes LIMIT 3" });
  const e = await soat(s);
  assert.equal(e?.phase, "ban-chieu", `DN4-AC-2 khoá vắng phải dừng, nhận ${e?.phase}`);
  assert.match(e.message, /code_hmac: 3 dòng NULL/);
});

test("DN4-AC-2/ma-chu-ro: tên toà trùng một mã nguồn sống → dừng, không in mã", coDb, async () => {
  const { rows: [m] } = await c.query(`SELECT value FROM registry_aliases WHERE kind = 'ma_nguon' AND retired_at IS NULL ORDER BY id LIMIT 1`);
  assert.ok(m, "DN4-AC-2 tiền đề: DB lượt có mã nguồn sống");
  const s = await dungPhu({ registry_building_names: `SELECT building_key, ${c.escapeLiteral(` ${m.value.toLowerCase()} `)}::text AS name
      FROM public.registry_building_names LIMIT 1` });
  const e = await soat(s);
  assert.equal(e?.phase, "ban-chieu", `DN4-AC-2 mã chữ rõ phải dừng, nhận ${e?.phase}`);
  assert.match(e.message, /registry_building_names\.name 1 dòng/);
  assert.ok(!e.message.includes(m.value), "DN4-AC-2 thông điệp không được chứa mã");
});

test("DN4-AC-8/l4-sync: toà L4 lọt vào registry_buildings → dừng trước khi gửi", coDb, async () => {
  const s = await dungPhu({ v_toa_l4: "SELECT building_key FROM public.registry_buildings ORDER BY building_key LIMIT 1" });
  const e = await soat(s);
  assert.equal(e?.phase, "ban-chieu", `DN4-AC-8 toà L4 phải dừng, nhận ${e?.phase}`);
  assert.match(e.message, /1 toà vi phạm luật L4/);
});

// ───── Cả lượt: soát chạy trong syncOnce ─────
test("DN4-AC-2/luot: lượt sync với bản chiếu lành tới pha nạp; bản chiếu hỏng dừng ở ban-chieu, không câu nạp nào", coDb, async () => {
  const lanh = await chayLuot(await dungPhu({
    registry_buildings: "SELECT * FROM public.registry_buildings ORDER BY building_key LIMIT 3",
    registry_building_names: "SELECT * FROM public.registry_building_names ORDER BY building_key LIMIT 3",
    registry_units: "SELECT * FROM public.registry_units ORDER BY unit_key LIMIT 3",
    registry_code_hashes: "SELECT * FROM public.registry_code_hashes ORDER BY object_key LIMIT 3",
    registry_building_listing_counts: "SELECT * FROM public.registry_building_listing_counts ORDER BY building_key LIMIT 3",
  }));
  assert.ok(lanh.loi && /DN4-DUNG-O-STAGE/.test(lanh.loi.message), `DN4-AC-2 lượt lành phải tới pha nạp, dừng ở ${lanh.loi?.phase}: ${lanh.loi?.message}`);
  assert.ok(lanh.staged.length > 0, "DN4-AC-2 lượt lành có dòng nạp");
  const hong = await chayLuot(await dungPhu({ registry_code_hashes: "SELECT NULL::text AS code_hmac, unit_code_hmac, object_key, building_key FROM public.registry_code_hashes LIMIT 1" }));
  assert.equal(hong.loi?.phase, "ban-chieu", `DN4-AC-2 lượt hỏng phải dừng ở ban-chieu, nhận ${hong.loi?.phase}`);
  assert.equal(hong.staged.length, 0, "DN4-AC-2 lượt hỏng không được nạp dòng nào");
});

// ───── AC-3 (E4): chép trọn — số dòng gửi lên cloud = số dòng bảng chiếu máy thu, đúng tập khoá ─────
test("DN4-AC-3/chep-tron: registry_units, registry_code_hashes gửi đủ mọi dòng, đúng tập khoá; đối chứng bớt một dòng thì lệch", coDb, async () => {
  const phu = await dungPhu({
    registry_buildings: "SELECT * FROM public.registry_buildings ORDER BY md5(building_key) LIMIT 40",
    registry_building_names: "SELECT * FROM public.registry_building_names ORDER BY md5(building_key || name) LIMIT 40",
    registry_units: "SELECT * FROM public.registry_units ORDER BY md5(unit_key) LIMIT 700",
    registry_code_hashes: "SELECT * FROM public.registry_code_hashes ORDER BY md5(object_key || code_hmac) LIMIT 900",
    registry_building_listing_counts: "SELECT * FROM public.registry_building_listing_counts ORDER BY building_key LIMIT 40",
  });
  const r = await chayLuot(phu, { quaStage: true });
  assert.ok(r.loi && /DN4-DUNG-O-SWAP/.test(r.loi.message), `DN4-AC-3 lượt phải nạp xong và tới pha tráo, dừng ở ${r.loi?.phase}: ${r.loi?.message}`);
  for (const [t, khoa] of [["registry_units", ["unit_key"]], ["registry_code_hashes", ["code_hmac", "object_key"]]]) {
    const { rows } = await c.query(`SELECT ${khoa.join(" || '|' || ")} AS k FROM ${phu}.${t}`);
    const may = rows.map((x) => x.k).sort();
    const len = (r.theoBang.get(RENAME(t)) ?? []).map((x) => khoa.map((k) => x[k]).join("|")).sort();
    assert.ok(may.length >= 100, `DN4-AC-3 tiền đề: ${t} cần ≥ 100 dòng, có ${may.length}`);
    assert.equal(len.length, may.length, `DN4-AC-3 ${t}: gửi ${len.length} dòng ≠ máy thu ${may.length}`);
    assert.deepEqual(len, may, `DN4-AC-3 ${t}: tập khoá gửi lên khác tập khoá máy thu`);
    // Đối chứng cùng dữ liệu: bớt một dòng phía gửi thì phép so phải đỏ.
    assert.notDeepEqual(len.slice(1), may, `DN4-AC-3 ${t} chiều đỏ: bớt một dòng mà phép so vẫn bằng`);
  }
});

// ───── S4 vòng 2: ca E3, E4 tuyên mà chưa có ─────
/** Năm bảng chiếu nhỏ (3 dòng mỗi bảng, thứ tự cố định) đọc từ public; `deDe`: { bảng: câu SELECT thay }. */
async function phuNho(deDe = {}) {
  const goc = {
    registry_buildings: "SELECT * FROM public.registry_buildings ORDER BY building_key LIMIT 3",
    registry_building_names: "SELECT * FROM public.registry_building_names ORDER BY building_key, name LIMIT 3",
    registry_units: "SELECT * FROM public.registry_units ORDER BY unit_key LIMIT 3",
    registry_code_hashes: "SELECT * FROM public.registry_code_hashes ORDER BY object_key, code_hmac LIMIT 3",
    registry_building_listing_counts: "SELECT * FROM public.registry_building_listing_counts ORDER BY building_key LIMIT 3",
  };
  return dungPhu({ ...goc, ...deDe });
}

test("DN4-AC-2/ten-nguon: tên nguồn thật (bộ nạp sổ nguồn của kho) ở building_name → bộ chặn dừng trước khi gửi; bước che thay bằng mã S0x", coDb, async () => {
  const entries = await docSourceNameEntries(c);
  const e0 = entries.find((e) => !e.wholeOnly && e.realName.trim().length >= 4) ?? entries[0];
  assert.ok(e0, "DN4-AC-2 tiền đề: sổ nguồn của DB lượt có tên nguồn");
  const lanh = await chayLuot(await phuNho(), { che: false });
  assert.ok(lanh.loi && /DN4-DUNG-O-STAGE/.test(lanh.loi.message), `DN4-AC-2 đối chứng sạch (không cấy, không che) phải tới pha nạp, dừng ở ${lanh.loi?.phase}: ${lanh.loi?.message}`);
  const phu = await phuNho({
    registry_buildings: `SELECT building_key, universal_property_id, region_node_id, ${c.escapeLiteral(e0.realName)}::text AS building_name, iso_region,
        catalog_tier FROM public.registry_buildings ORDER BY building_key LIMIT 1`,
  });
  const chan = await chayLuot(phu, { che: false });
  assert.equal(chan.loi?.phase, "scan", `DN4-AC-2 tên nguồn ở building_name phải dừng ở pha soát, nhận ${chan.loi?.phase}`);
  assert.match(chan.loi.message, /registry_buildings\.building_name/, "DN4-AC-2 thông điệp phải nêu bảng.cột");
  assert.ok(!chan.loi.message.toLowerCase().includes(e0.realName.toLowerCase()), "DN4-AC-2 thông điệp không được chứa tên nguồn thật");
  assert.equal(chan.staged.length, 0, "DN4-AC-2 bị chặn mà vẫn có dòng nạp");
  const che = await chayLuot(phu, { quaStage: true });
  assert.ok(che.loi && /DN4-DUNG-O-SWAP/.test(che.loi.message), `DN4-AC-2 có bước che thì lượt tới pha tráo, dừng ở ${che.loi?.phase}: ${che.loi?.message}`);
  const gui = JSON.stringify(che.theoBang.get("registry_buildings") ?? []);
  assert.ok(!gui.toLowerCase().includes(e0.realName.toLowerCase()), "DN4-AC-2 dòng gửi lên còn tên nguồn thật");
  assert.ok(gui.includes(e0.code), `DN4-AC-2 dòng gửi lên phải mang mã ${e0.code} thay cho tên`);
});

test("DN4-AC-3/bo-qua: cloud thiếu một bảng chiếu → đúng một dòng «bỏ qua» nêu tệp DDL, bảng khác vẫn chép", coDb, async () => {
  const phu = await phuNho();
  const r = await chayLuot(phu, { quaStage: true, vang: ["registry_units"] });
  assert.ok(r.loi && /DN4-DUNG-O-SWAP/.test(r.loi.message), `DN4-AC-3 lượt phải tới pha tráo, dừng ở ${r.loi?.phase}: ${r.loi?.message}`);
  const dong = r.log.filter((l) => /bỏ qua registry_units\b/.test(l));
  assert.equal(dong.length, 1, `DN4-AC-3 cần đúng một dòng bỏ qua registry_units, có ${dong.length}`);
  assert.ok(dong[0].includes(CATCHUP), "DN4-AC-3 dòng bỏ qua phải nêu tệp DDL");
  assert.ok(!r.theoBang.has("registry_units"), "DN4-AC-3 bảng vắng trên cloud mà vẫn có dòng nạp");
  for (const t of NAM.filter((x) => x !== "registry_units")) {
    const { rows: [{ n }] } = await c.query(`SELECT count(*)::int AS n FROM ${phu}.${t}`);
    assert.equal((r.theoBang.get(t) ?? []).length, n, `DN4-AC-3 ${t}: gửi ${(r.theoBang.get(t) ?? []).length} ≠ máy thu ${n}`);
  }
});

/** Cloud giả cho leakGate: `bang` = { tên: số dòng } là các bảng đang có ở cloud; mọi soát khác sạch. */
function cloudLo(bang) {
  return async (sql) => {
    if (/table_name LIKE 'stg_%'/.test(sql)) return Object.keys(bang).filter((t) => t.startsWith("stg_")).map((t) => ({ table_name: t }));
    const reg = sql.match(/to_regclass\('(?:public\.)?([a-z_0-9]+)'\)/);
    if (reg) return [{ r: reg[1] in bang ? reg[1] : null }];
    const dem = sql.match(/FROM public\."?([a-z_0-9]+)"?/);
    if (dem && dem[1] in bang) return [{ n: bang[dem[1]] }];
    if (/FROM pg_roles WHERE rolname = 'anon'/.test(sql)) return [{ n: 1 }];
    if (/count\(\*\)/.test(sql)) return [{ n: 0 }];
    return [];
  };
}

test("DN4-AC-3/leak-gate: cloud có một dòng ở registry_aliases, field_assertions, offer_building, stg_x → đúng bốn vi phạm; đối chứng 0", async () => {
  const BON = ["registry_aliases", "field_assertions", "offer_building", "stg_x"];
  const lo = await leakGate(cloudLo(Object.fromEntries(BON.map((t) => [t, 1]))));
  assert.deepEqual([...lo].sort(), BON.map((t) => `${t}=1`).sort(), `DN4-AC-3 leakGate: ${lo.join(", ")}`);
  const sach = await leakGate(cloudLo(Object.fromEntries(BON.map((t) => [t, 0]))));
  assert.deepEqual(sach, [], `DN4-AC-3 đối chứng cloud sạch: ${sach.join(", ")}`);
});

// ═════ DN8 sửa đồng bộ danh bạ (danh-ba-len-cloud-sua-dong-bo) ═════
/** Lược đồ phủ chứa VIEW (không phải bảng) — máy thu đã áp 173 mà chưa áp 175. */
async function dungPhuView(bang) {
  const schema = `dn8v${process.pid}_${++soPhu}`;
  await c.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE; CREATE SCHEMA ${schema}`);
  for (const [t, sel] of Object.entries(bang)) await c.query(`CREATE VIEW ${schema}.${t} AS ${sel}`);
  return schema;
}
const BON_NHO = {
  registry_building_names: "SELECT * FROM public.registry_building_names ORDER BY building_key, name LIMIT 3",
  registry_units: "SELECT * FROM public.registry_units ORDER BY unit_key LIMIT 3",
  registry_code_hashes: "SELECT * FROM public.registry_code_hashes ORDER BY object_key, code_hmac LIMIT 3",
  registry_building_listing_counts: "SELECT * FROM public.registry_building_listing_counts ORDER BY building_key LIMIT 3",
};
/** Bảng phiên của lược đồ phủ: `null` = rỗng; còn lại là { giờ lùi, so_dong }. */
const phien = (p) => p === null
  ? "SELECT * FROM public.danh_ba_chieu_phien WHERE false"
  : `SELECT true AS id, now() - interval '${p.lui ?? 0} hours' AS lam_luc, 1::numeric AS giay, ${c.escapeLiteral(JSON.stringify(p.so))}::jsonb AS so_dong,
      'thu'::text AS khoa_kiem`;
const SO_BA = Object.fromEntries(BAN_CHIEU_MOI.map((t) => [t, 3]));
const dongBo = (log) => log.filter((l) => /bỏ qua bốn bảng chiếu/.test(l));

test("DN8-AC-3/view-chua-175: bốn bảng chiếu còn là view → một dòng bỏ qua «chưa áp 175», không gửi chúng, registry_buildings vẫn gửi", coDb, async () => {
  const s = await dungPhuView({ ...BON_NHO });
  await c.query(`CREATE TABLE ${s}.registry_buildings AS SELECT * FROM public.registry_buildings ORDER BY building_key LIMIT 3`);
  const lv = await moPhu(s);
  try { assert.equal((await trangThaiBanChieu(lv)).kieu, "view", "DN8-AC-3 lược đồ view phải nhận là view"); } finally { await lv.end(); }
  let r;
  try { r = await chayLuot(s, { quaStage: true }); } finally {
    // View phủ đọc bảng chiếu public: để lại thì lượt làm tươi sau không xoá được bảng cũ.
    await c.query(`DROP SCHEMA IF EXISTS ${s} CASCADE`);
  }
  assert.ok(r.loi && /DN4-DUNG-O-SWAP/.test(r.loi.message), `DN8-AC-3 lượt phải tới pha tráo, dừng ở ${r.loi?.phase}: ${r.loi?.message}`);
  const dong = dongBo(r.log);
  assert.equal(dong.length, 1, `DN8-AC-3 cần đúng một dòng bỏ qua, có ${dong.length}: ${r.log.join(" | ")}`);
  assert.match(dong[0], /chưa áp db\/migrations\/175/);
  for (const t of BAN_CHIEU_MOI) assert.ok(!r.theoBang.has(t), `DN8-AC-3 view chưa 175 mà vẫn gửi ${t}`);
  assert.equal((r.theoBang.get("registry_buildings") ?? []).length, 3, "DN8-AC-3 registry_buildings phải vẫn gửi");
  // Đối chứng cùng dữ liệu: là BẢNG đã làm tươi thì registry_units được gửi (kiểm relkind là thứ phân biệt hai ca).
  const bangLanh = await dungPhu({ ...BON_NHO, danh_ba_chieu_phien: phien({ so: SO_BA }) });
  const d = await chayLuot(bangLanh, { quaStage: true });
  assert.equal((d.theoBang.get("registry_units") ?? []).length, 3, `DN8-AC-3 đối chứng: bảng đã làm tươi mà không gửi registry_units: ${d.loi?.message}`);
});

test("DN8-AC-3/chua-lam-tuoi + rong: bảng phiên rỗng hay ghi 0 căn → một dòng bỏ qua có tên, không tráo bảng rỗng", coDb, async () => {
  for (const [ten, p, mau] of [["chua-lam-tuoi", null, /bản chiếu chưa làm tươi/], ["rong", { so: { ...SO_BA, registry_units: 0 } }, /bản chiếu rỗng/]]) {
    const s = await dungPhu({ ...BON_NHO, danh_ba_chieu_phien: phien(p) });
    const r = await chayLuot(s, { quaStage: true });
    const dong = dongBo(r.log);
    assert.equal(dong.length, 1, `DN8-AC-3 ${ten}: cần đúng một dòng bỏ qua, có ${dong.length}`);
    assert.match(dong[0], mau, `DN8-AC-3 ${ten}: dòng bỏ qua sai lý do`);
    for (const t of BAN_CHIEU_MOI) assert.ok(!r.theoBang.has(t), `DN8-AC-3 ${ten}: vẫn gửi ${t}`);
  }
});

test("DN8-AC-3/da-lam-tuoi + chieu-cu: đã làm tươi → bốn bảng chép trọn; cũ 49 giờ → thêm đúng một dòng cảnh báo", coDb, async () => {
  for (const [ten, lui, canhBao] of [["da-lam-tuoi", 1, 0], ["chieu-cu", 49, 1]]) {
    const s = await dungPhu({ ...BON_NHO, danh_ba_chieu_phien: phien({ so: SO_BA, lui }) });
    const r = await chayLuot(s, { quaStage: true });
    assert.ok(r.loi && /DN4-DUNG-O-SWAP/.test(r.loi.message), `DN8-AC-3 ${ten}: lượt phải tới pha tráo, dừng ở ${r.loi?.phase}: ${r.loi?.message}`);
    assert.equal(dongBo(r.log).length, 0, `DN8-AC-3 ${ten}: không được bỏ qua`);
    for (const t of BAN_CHIEU_MOI) assert.equal((r.theoBang.get(t) ?? []).length, 3, `DN8-AC-3 ${ten}: ${t} gửi ${(r.theoBang.get(t) ?? []).length} ≠ 3`);
    assert.equal(r.log.filter((l) => /cảnh báo: bản chiếu cũ/.test(l)).length, canhBao, `DN8-AC-3 ${ten}: số dòng cảnh báo bản chiếu cũ`);
  }
  assert.equal(TUOI_CANH_BAO_GIAY, 48 * 3600);
});

test("DN8-RF/doi-giua-luot: bảng chiếu đổi tên sau khi mở snapshot đọc → soát dừng «đổi giữa lượt», không gửi bảng rỗng", coDb, async () => {
  const s = await dungPhu({ ...BON_NHO, danh_ba_chieu_phien: phien({ so: SO_BA }) });
  const l = await moPhu(s);
  try {
    await l.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    await l.query("SELECT 1");
    // Lượt làm tươi chen giữa (trên lược đồ phủ): bảng mới tạo SAU snapshot, đổi tên vào chỗ bảng cũ.
    await c.query(`CREATE TABLE ${s}.registry_units_moi AS SELECT * FROM ${s}.registry_units;
      ALTER TABLE ${s}.registry_units RENAME TO registry_units_cu; ALTER TABLE ${s}.registry_units_moi RENAME TO registry_units`);
    let loi = null;
    try { await soatBanChieu(l, FILL); } catch (e) { loi = e; }
    assert.equal(loi?.phase, "ban-chieu", `DN8-RF bảng đổi giữa lượt phải dừng ở ban-chieu, nhận ${loi?.phase} ${loi?.message}`);
    assert.match(loi.message, /đổi giữa lượt: registry_units đọc 0 dòng, lần làm tươi ghi 3/);
  } finally {
    await l.query("ROLLBACK").catch(() => {});
    await l.end();
  }
  // Đối chứng: cùng lược đồ, snapshot mở SAU khi đổi tên → khớp, soát qua.
  assert.equal(await soat(s), null, "DN8-RF đối chứng: snapshot mới mà soát vẫn dừng");
});

// ───── AC-5 (E5): soát cột tầng ─────
/**
 * N kỳ vọng tính độc lập trong JS: số chữ số của tầng số lớn nhất ở bảng gốc `units` (public của DB lượt) không trùng `ma` (mã đã chuẩn
 * hoá). Bản chép thật: N = 2 (M5 17/12).
 */
async function nKyVong(ma) {
  const { rows } = await c.query(String.raw`SELECT DISTINCT btrim(floor) AS f FROM public.units WHERE btrim(floor) ~ '^[0-9]{1,9}$'`);
  const bo = new Set(ma.map((x) => x.toUpperCase()));
  return rows.filter((r) => !bo.has(r.f)).reduce((n, r) => Math.max(n, String(Number(r.f)).length), 0);
}
let MA_DAI = null; // mã số dài hơn N đúng một chữ số — dựng theo N của DB lượt để ca «tang-so-dai» không phụ thuộc dữ liệu
async function maDai() {
  if (!MA_DAI) MA_DAI = "7".repeat((await nKyVong(["12", "AB12/C3"])) + 1);
  return MA_DAI;
}
/** Lược đồ phủ cho soát cột tầng: ba mã sống (mã dự án «12», mã dự án số dài hơn N một chữ số, mã căn có chữ), toà, tên, căn cố định.
 *  `tangGoc`: tầng của ba căn nền; `units`: thêm bảng `units` vào lược đồ phủ (che bảng gốc public) với đúng các tầng ấy. */
async function phuTang({ tang = [], ten = "Toà Một", tangGoc = ["45", "3", "12"], units = false } = {}) {
  const can = [...tangGoc.map((f, i) => [`u${i + 1}`, f]), ...tang.map((f, i) => [`ux${i}`, f])];
  const dai = await maDai();
  return dungPhu({
    registry_aliases: `SELECT * FROM (VALUES ('ma_nguon', 'du_an/12', NULL::timestamptz), ('ma_nguon', 'du_an/${dai}', NULL::timestamptz),
        ('ma_nguon', 'AB12/C3', NULL::timestamptz)) v(kind, value, retired_at)`,
    ...(units ? { units: `SELECT * FROM (VALUES ${can.map(([u, f]) => `(${c.escapeLiteral(u)}, ${c.escapeLiteral(f)})`).join(", ")}) v(unit_key, floor)` } : {}),
    registry_buildings: `SELECT 'dn8_b1'::text AS building_key, NULL::text AS universal_property_id, NULL::int AS region_node_id,
        ${c.escapeLiteral(ten)}::text AS building_name, NULL::text AS iso_region, NULL::text AS catalog_tier`,
    registry_building_names: `SELECT 'dn8_b1'::text AS building_key, ${c.escapeLiteral(ten)}::text AS name`,
    registry_units: `SELECT u AS unit_key, 'dn8_b1'::text AS building_key, f AS floor, 'active'::text AS status, NULL::text AS merged_into,
        NULL::text AS living_area, NULL::text AS bedrooms, NULL::text AS bathrooms, NULL::text AS property_type
        FROM (VALUES ${can.map(([u, f]) => `(${c.escapeLiteral(u)}, ${c.escapeLiteral(f)})`).join(", ")}) v(u, f)`,
  });
}

test("DN8-AC-5/tang-so-ngan · tang-so-dai · tang-ma-chu: miễn hẹp ở cột tầng (N tính trên units của máy thu)", coDb, async () => {
  assert.ok((await nKyVong(["12", "AB12/C3"])) >= 2, "DN8-AC-5 tiền đề: units của DB lượt có tầng số 2 chữ số không trùng mã");
  assert.equal(await soat(await phuTang()), null, "DN8-AC-5 tang-so-ngan: mã dự án 2 chữ số ở cột tầng phải qua");
  for (const [ten, f] of [["tang-so-dai", await maDai()], ["tang-ma-chu", "AB12/C3"]]) {
    const e = await soat(await phuTang({ tang: [f] }));
    assert.equal(e?.phase, "ban-chieu", `DN8-AC-5 ${ten}: phải chặn, nhận ${e?.phase} ${e?.message}`);
    assert.match(e.message, /registry_units\.floor 1 dòng/, `DN8-AC-5 ${ten}: thông điệp`);
    assert.ok(!e.message.includes(f), `DN8-AC-5 ${ten}: thông điệp không được chứa giá trị cấy`);
  }
});

test("DN8-AC-5/lat-nho: lát bảng chiếu chỉ có tầng 3 và tầng 12 trùng mã → vẫn qua (N theo units); units chỉ có hai tầng ấy → chặn", coDb, async () => {
  // M5 S4 17/12: N tính trên lát 3 căn tụt về 1 và chặn oan tầng 2 chữ số trùng mã ở 5 ca dn4_sync. Chiều đỏ cùng fixture: lược đồ phủ
  // che cả `units` bằng đúng hai tầng ấy → N = 1 → tầng 12 trùng mã phải bị chặn.
  assert.equal(await soat(await phuTang({ tangGoc: ["3", "12"] })), null, "DN8-AC-5 lát nhỏ mà tầng 12 trùng mã bị chặn — N đang tính theo lát");
  const e = await soat(await phuTang({ tangGoc: ["3", "12"], units: true }));
  assert.equal(e?.phase, "ban-chieu", `DN8-AC-5 chiều đỏ: units chỉ có tầng 3, 12 thì N = 1 và tầng 12 phải bị chặn, nhận ${e?.phase} ${e?.message}`);
  assert.match(e.message, /registry_units\.floor 1 dòng/);
});

test("DN8-AC-5/ma-du-an-tran: mã dự án bỏ tiền tố du_an/ ở tên toà và bí danh → chặn, nêu đúng bảng.cột", coDb, async () => {
  const e = await soat(await phuTang({ ten: await maDai() }));
  assert.equal(e?.phase, "ban-chieu", `DN8-AC-5 ma-du-an-tran: phải chặn, nhận ${e?.phase} ${e?.message}`);
  assert.match(e.message, /registry_buildings\.building_name 1 dòng/);
  assert.match(e.message, /registry_building_names\.name 1 dòng/);
  assert.ok(!e.message.includes(await maDai()), "DN8-AC-5 thông điệp không được chứa mã");
});

test("DN8-AC-5/do-mien: miễn mọi mã số thì tang-so-dai lọt; bỏ hẳn miễn thì tang-so-ngan bị chặn (hai chiều đỏ)", coDb, async () => {
  assert.equal(await soat(await phuTang({ tang: [await maDai()] }), { mienTang: "moi-so" }), null,
    "DN8-AC-5 chiều đỏ: miễn mọi mã số phải để mã 4 chữ số lọt (nếu không, ca tang-so-dai không phân biệt gì)");
  const e = await soat(await phuTang(), { mienTang: "khong" });
  assert.equal(e?.phase, "ban-chieu", "DN8-AC-5 chiều đỏ: bỏ hẳn miễn thì mã 2 chữ số ở cột tầng phải bị chặn");
});

// ═════ PB41 đường tìm dự án (data-api-du-an-cho-inventory) AC-5: sổ dự án registry_projects ═════
const SO = "registry_projects";
const CATCHUP_SO = "docs/ops/cloud-schema-catchup-2026-12-21-so-du-an.sql";
const DAY = [...NAM, SO];
const chuoi = (x) => c.escapeLiteral(x);
/** Hai dòng sổ đủ 18 cột; `ghi` thay giá trị chữ của dòng thứ nhất. */
const soHai = ({ name = "Dự án thử một", slug = "du-an-thu-mot", khac = "Tên khác một" } = {}) => [[1, name, slug, khac], [2, "Dự án thử hai", "du-an-thu-hai", "Tên khác hai"]]
  .map(([id, ten, sl, tk]) => `SELECT ${id}::bigint AS project_node_id, ${chuoi(ten)}::text AS name, ${chuoi(sl)}::text AS slug,
    ARRAY[${chuoi("Tên lành")}, ${chuoi(tk)}]::text[] AS alternate_names, 'VN-HN'::text AS iso_region, NULL::text AS city, 1 AS building_count,
    NULL::int AS subzone_count, 7 AS unit_count, NULL::text AS investor, NULL::text AS legal_status, NULL::text AS project_scale,
    NULL::text AS development_status, NULL::text AS sales_status, 'mot_loi_khai'::text AS catalog_tier, 'active'::text AS status,
    NULL::bigint AS merged_into, '2026-12-21T03:00:00.123Z'::timestamptz(3) AS modified_at`).join(" UNION ALL ");
const phienSo = (p) => (p === null ? "SELECT * FROM public.danh_ba_so_du_an_phien WHERE false"
  : `SELECT true AS mot_dong, now() - interval '${p.lui ?? 0} hours' AS lam_luc, ${p.so ?? 2}::int AS so_dong, 0::int AS so_doi`);
const phuSo = (hang, p = {}) => phuNho({ [SO]: hang ?? soHai(), danh_ba_so_du_an_phien: phienSo(p) });
const boQuaSo = (log) => log.filter((l) => /^\s*bỏ qua registry_projects\b/.test(l));
const toiTrao = (r, ten) => assert.ok(r.loi && /DN4-DUNG-O-SWAP/.test(r.loi.message), `PB41 ${ten}: lượt phải tới pha tráo, dừng ở ${r.loi?.phase}: ${r.loi?.message}`);
/** Bảng khác vẫn tráo: năm bảng chiếu gửi đủ ba dòng mỗi bảng, sổ dự án không gửi dòng nào. */
function chiBoSo(r, ten, mau) {
  toiTrao(r, ten);
  const dong = boQuaSo(r.log);
  assert.equal(dong.length, 1, `PB41 ${ten}: cần đúng một dòng bỏ qua, có ${dong.length}: ${r.log.join(" | ")}`);
  assert.match(dong[0], mau, `PB41 ${ten}: sai lý do`);
  assert.ok(!r.theoBang.has(SO), `PB41 ${ten}: vẫn gửi ${SO}`);
  assert.equal((r.theoBang.get("registry_units") ?? []).length, 3, `PB41 ${ten}: bảng khác phải vẫn gửi`);
}

test("PB41-sync/trong-fill: đứng ngay sau project_public_profiles, là bảng tuỳ chọn, 18 cột; hai bảng của máy thu không vào FILL", () => {
  assert.equal(FILL[FILL.indexOf("project_public_profiles") + 1], SO);
  assert.equal(BANG_TUY_CHON.get(SO), CATCHUP_SO);
  assert.equal(COT_SO_DU_AN.length, 18);
  for (const t of ["danh_ba_so_du_an", "danh_ba_so_du_an_phien"]) assert.ok(!FILL.includes(t), `${t} không được vào FILL`);
  for (const t of ["ten_cu", "lan_dau"]) assert.ok(!COT_SO_DU_AN.includes(t), `${t} chỉ ở máy thu`);
});

test("PB41-sync/trang-thai: bốn trạng thái sổ ở máy thu (client giả)", async () => {
  const gia = (co, p) => ({ query: async (sql) => ({ rows: /to_regclass/.test(sql) ? [{ co }] : p ? [p] : [] }) });
  assert.deepEqual(await trangThaiSoDuAn(gia(false)), { kieu: "vang", tuoiGiay: null });
  assert.deepEqual(await trangThaiSoDuAn(gia(true, null)), { kieu: "chua-lam-tuoi", tuoiGiay: null });
  assert.deepEqual(await trangThaiSoDuAn(gia(true, { so_dong: 0, tuoi: 5 })), { kieu: "rong", tuoiGiay: 5 });
  assert.deepEqual(await trangThaiSoDuAn(gia(true, { so_dong: 706, tuoi: 5 })), { kieu: "tuoi", tuoiGiay: 5 });
});

test("PB41-sync/khong-fill: FILL không có sổ thì soát không hỏi máy thu", async () => {
  await soatSoDuAn({ query: async () => { throw new Error("không được hỏi"); } }, ["sale_offers"]);
});

test("PB41-sync/da-lam-tuoi + so-cu: gửi đủ dòng, đúng 18 cột; sổ cũ 49 giờ thêm đúng một dòng cảnh báo", coDb, async () => {
  for (const [lui, canhBao] of [[1, 0], [49, 1]]) {
    const r = await chayLuot(await phuSo(null, { lui }), { quaStage: true, fill: DAY });
    toiTrao(r, "da-lam-tuoi");
    const gui = r.theoBang.get(SO) ?? [];
    assert.deepEqual(gui.map((d) => Number(d.project_node_id)).sort(), [1, 2]);
    for (const d of gui) assert.deepEqual(Object.keys(d).sort(), [...COT_SO_DU_AN].sort());
    assert.deepEqual(gui.find((d) => Number(d.project_node_id) === 1).alternate_names, ["Tên lành", "Tên khác một"]);
    assert.equal(boQuaSo(r.log).length, 0);
    assert.equal(r.log.filter((l) => /cảnh báo: sổ dự án cũ/.test(l)).length, canhBao, `PB41 số dòng cảnh báo khi sổ cũ ${lui} giờ`);
  }
});

test("PB41-sync/cloud-thieu-bang: cloud chưa có bảng → một dòng bỏ qua nêu tệp DDL, bảng khác vẫn tráo", coDb, async () => {
  chiBoSo(await chayLuot(await phuSo(), { quaStage: true, fill: DAY, vang: [SO] }), "cloud-thieu-bang", new RegExp(CATCHUP_SO.replaceAll(".", "\\.")));
});

test("PB41-sync/may-thu-chua-ap: máy thu chưa có view → một dòng bỏ qua nêu 180, bảng khác vẫn tráo", coDb, async () => {
  await c.query(`ALTER VIEW public.${SO} RENAME TO registry_projects_an`);
  try {
    chiBoSo(await chayLuot(await phuNho(), { quaStage: true, fill: DAY }), "may-thu-chua-ap", /db\/migrations\/180/);
  } finally { await c.query(`ALTER VIEW public.registry_projects_an RENAME TO ${SO}`); }
});

test("PB41-sync/so-rong: sổ chưa làm tươi hay 0 dòng → một dòng bỏ qua có tên, không tráo bảng rỗng", coDb, async () => {
  chiBoSo(await chayLuot(await phuSo(null, null), { quaStage: true, fill: DAY }), "chua-lam-tuoi", /chưa làm tươi/);
  chiBoSo(await chayLuot(await phuSo(`SELECT * FROM (${soHai()}) x WHERE false`, { so: 0 }), { quaStage: true, fill: DAY }), "so-rong", /sổ rỗng/);
});

test("PB41-sync/ten-nguon: tên nguồn thật ở name hay ở phần tử alternate_names → che thì không còn chữ rõ, tắt che thì lượt dừng nêu bảng.cột", coDb, async () => {
  const entries = await docSourceNameEntries(c);
  const e0 = entries.find((e) => !e.wholeOnly && e.realName.trim().length >= 4) ?? entries[0];
  assert.ok(e0, "PB41 tiền đề: sổ nguồn của DB lượt có tên nguồn");
  for (const [cot, cay] of [["name", { name: `Dự án ${e0.realName}` }], ["alternate_names", { khac: `Dự án ${e0.realName}` }]]) {
    const phu = await phuSo(soHai(cay));
    const chan = await chayLuot(phu, { che: false, fill: DAY });
    assert.equal(chan.loi?.phase, "scan", `PB41 tên nguồn ở ${cot} phải dừng ở pha soát, nhận ${chan.loi?.phase}`);
    assert.ok(chan.loi.message.includes(`${SO}.${cot}`), `PB41 thông điệp phải nêu ${SO}.${cot}`);
    assert.ok(!chan.loi.message.toLowerCase().includes(e0.realName.toLowerCase()), "PB41 thông điệp chứa tên nguồn");
    assert.equal(chan.staged.length, 0);
    const che = await chayLuot(phu, { quaStage: true, fill: DAY });
    toiTrao(che, `che ${cot}`);
    const gui = JSON.stringify(che.theoBang.get(SO) ?? []);
    assert.ok(gui.includes(e0.code) && !gui.toLowerCase().includes(e0.realName.toLowerCase()), `PB41 ${cot}: dòng gửi còn tên nguồn hoặc thiếu mã thay`);
  }
});

test("PB41-sync/ma-nguon + cot-la: mã nguồn sống ở name hay alternate_names, cột lạ → dừng nêu bảng.cột, không in giá trị; slug trùng mã thì qua", coDb, async () => {
  const { rows: [m] } = await c.query("SELECT value FROM registry_aliases WHERE kind = 'ma_nguon' AND retired_at IS NULL AND length(value) >= 6 ORDER BY id LIMIT 1");
  assert.ok(m, "PB41 tiền đề: DB lượt có mã nguồn sống");
  const soatSo = async (hang) => {
    const l = await moPhu(await phuSo(hang));
    try { await soatSoDuAn(l, DAY); return null; } catch (e) { return e; } finally { await l.end(); }
  };
  for (const [cot, cay] of [["name", { name: ` ${m.value.toLowerCase()} ` }], ["alternate_names", { khac: m.value }]]) {
    const e = await soatSo(soHai(cay));
    assert.equal(e?.phase, "ban-chieu", `PB41 mã ở ${cot} phải dừng, nhận ${e?.phase} ${e?.message}`);
    assert.ok(e.message.includes(`${SO}.${cot}: 1 dòng`), e.message);
    assert.ok(!e.message.toLowerCase().includes(m.value.toLowerCase()), "PB41 thông điệp chứa mã");
  }
  assert.equal(await soatSo(soHai({ slug: m.value })), null, "PB41 đối chứng: slug trùng mã phải qua (slug đã công khai từ trước)");
  const la = await soatSo(`SELECT *, 'x'::text AS ten_cu FROM (${soHai()}) x`);
  assert.match(la?.message ?? "", /registry_projects\.ten_cu/);
  // Một cái tên ở bảng phụ không được làm tin rao trên cổng cũ đi: cả lượt chỉ bỏ sổ, cloud giữ dòng cũ, bảng khác vẫn tráo.
  const luot = await chayLuot(await phuSo(soHai({ name: m.value })), { quaStage: true, fill: DAY });
  chiBoSo(luot, "ma-nguon", /mã nguồn ở chữ rõ.*registry_projects\.name: 1 dòng/);
  assert.ok(!luot.log.join("\n").toLowerCase().includes(m.value.toLowerCase()), "PB41 nhật ký chứa mã");
});
