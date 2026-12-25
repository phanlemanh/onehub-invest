// node --test scripts/so-nguon-kho.test.mjs — chạy dưới `bash db/db-thu.sh oneinvest_suite_nk --chay …` (config:executors.test.nk_db)
// NK1 so-nguon-kho-khai-bao AC-1: migration 122 khai năm cột, họ và nhịp từng mã, dòng S09/S17, S11 tạm dừng, S01 thị trường
// có lịch; áp lần hai không đổi ô nào. Áp 122 lên public của DB của riêng lượt (bản chép, xoá khi lệnh dừng) — từ chối chạy
// trên DB chung `oneinvest`. Chỉ in mã nguồn, không in real_name/source_ids.
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, describe, test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

import * as boDoc from "./lib/so-nguon-122.mjs";
import { cadenceMap122, doc122, nhip122 } from "./lib/so-nguon-122.mjs";

const require = createRequire(new URL("../app/package.json", import.meta.url));
const pg = require("pg");
const DB_URL = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";

/** Bảng mong đợi viết TRƯỚC: nhịp = đúng hằng SLO_HOURS trước NK1 (S01–S11), S16/S09 192 giữ chỗ (Hỏi-1), còn lại NULL. */
const MONG = {
  S01: { family: "flow", cadence_hours: 192, measured_markets: ["hanoi"] },
  S02: { family: "flow", cadence_hours: 840 },
  S03: { family: "flow", cadence_hours: 72 },
  S04: { family: "stock", cadence_hours: null },
  S05: { family: "flow", cadence_hours: 96 },
  S06: { family: "flow", cadence_hours: 36 },
  S07: { family: "stock", cadence_hours: null, stg_tables: ["stg_s07_project", "stg_s07_project_card", "stg_s07_sitemap_url"] },
  S08: { family: "stock", cadence_hours: 192 },
  S09: { family: "stock", cadence_hours: 192, status: "active", stg_tables: ["stg_s09_item"], real_name: null, source_ids: [] },
  S10: { family: "stock", cadence_hours: 192, stg_tables: ["stg_s10_project", "stg_s10_stock"] },
  S11: { family: "stock", cadence_hours: 192, status: "paused" },
  S12: { family: "stock", cadence_hours: null },
  S13: { family: "stock", cadence_hours: null },
  S14: { family: "stock", cadence_hours: null },
  S15: { family: "stock", cadence_hours: null },
  S16: {
    family: "stock",
    cadence_hours: 192,
    stg_tables: ["stg_s16_can", "stg_s16_can_chi_tiet", "stg_s16_item", "stg_s16_khu", "stg_s16_toa"],
  },
  S17: { family: "stock", cadence_hours: null, status: "draft", real_name: null, source_ids: [] },
};

/** Bảng mong đợi của sổ hiện hành: MONG (122), mã 140 chạm lấy nhịp của 140, rồi 149 (NK5) khi sổ đã áp — nhận biết bằng bảng
 * danh bạ của S09; 149 đòi S09 đúng hai bảng, S07 nhịp 48 khi đang thu hay tạm dừng (179 dừng S07 mà giữ nhịp). 179 (HT11): S08 đã
 * khai bảng nạp thì đòi đúng hai bảng, khai thiếu là lệch. */
export function mongHienHanh(rows, da140) {
  const mong = Object.fromEntries(Object.entries(MONG).map(([k, v]) => [k, da140[k] ? { ...v, cadence_hours: da140[k].cadence_hours } : v]));
  if (rows.find((r) => r.code === "S09")?.stg_tables?.includes("stg_s09_danh_ba")) {
    mong.S09 = { ...mong.S09, stg_tables: ["stg_s09_item", "stg_s09_danh_ba"] };
    if (["active", "paused"].includes(rows.find((r) => r.code === "S07")?.status)) mong.S07 = { ...mong.S07, cadence_hours: 48 };
  }
  if (rows.find((r) => r.code === "S08")?.stg_tables?.length) mong.S08 = { ...mong.S08, stg_tables: ["stg_s08_inventory", "stg_s08_project"] };
  return mong;
}

/** Hai cột tầng A của sổ nguồn (ADR-0007): trên bản chép máy thu chúng mang giá trị thật, không so với bảng mong đợi. */
export const COT_TANG_A = ["real_name", "source_ids"];

/** Sổ có giá trị tầng A nào không — có thì đây là bản chép máy thu; DB lượt dựng từ migration (M5, CI) không có. */
export function coTangA(rows) {
  return rows.some((r) => r.real_name != null || (Array.isArray(r.source_ids) && r.source_ids.length > 0));
}

/** Số ô tầng A bỏ so theo từng mã khi `boTangA` (chỉ mã mà bảng mong đợi có cột tầng A). */
export function oBoSo(rows, mong = MONG) {
  const out = {};
  for (const r of rows) {
    const n = COT_TANG_A.filter((cot) => mong[r.code] && cot in mong[r.code]).length;
    if (n) out[r.code] = n;
  }
  return out;
}

/** So sổ với bảng mong đợi; trả danh sách lệch, mỗi mục gọi tên mã và cột (không in giá trị tầng A).
 * `boTangA`: bỏ so đúng hai cột COT_TANG_A, mọi cột khác vẫn so. */
export function soVoiMong(rows, mong = MONG, { boTangA = false } = {}) {
  const out = [];
  const by = new Map(rows.map((r) => [r.code, r]));
  for (const ma of ["S09", "S17"]) if (!by.has(ma)) out.push(`${ma}: không có dòng`);
  for (const r of rows) {
    const m = mong[r.code];
    if (!m) continue; // mã ngoài bảng (DB của máy khác) — chỉ đòi family có giá trị
    if (!["flow", "stock"].includes(r.family)) out.push(`${r.code}: family trống`);
    for (const [cot, v] of Object.entries(m)) {
      if (boTangA && COT_TANG_A.includes(cot)) continue;
      const got = r[cot];
      if (JSON.stringify(got ?? null) !== JSON.stringify(v)) out.push(`${r.code}: ${cot} lệch bảng mong đợi`);
    }
    if (!("measured_markets" in m) && r.measured_markets !== null) out.push(`${r.code}: measured_markets phải NULL`);
    if (!("stg_tables" in m) && r.stg_tables.length) out.push(`${r.code}: stg_tables phải rỗng`);
  }
  for (const r of rows) if (r.status === "paused" && !(r.reason ?? "").trim()) out.push(`${r.code}: paused thiếu reason`);
  return out;
}

const SO = `SELECT code, status, family, cadence_hours, universe, stg_tables, measured_markets, real_name, source_ids, reason,
                   resume_when, match_whole, label_vi
              FROM source_registry ORDER BY code`;

let c = null;
let dbErr = null;
let truoc = null;
const needDb = (t) => {
  if (!c) t.skip(`BỎ QUA — DB không tới (${dbErr}); eval đòi ok nên lượt này CHƯA đạt`);
  return !c;
};

describe("NK-AC-1 migration 122", () => {
  // Móc DB nằm TRONG khối: ca thuần (ap122NeuThieu, ap122VaoSchema trên client giả) không phụ thuộc DB, nên rào tên DB ném
  // không huỷ chúng. Bốn ca của khối cần DB của riêng lượt (db-thu --chay) — trên CI chúng nằm trong scripts/ci-bo-qua.json.
  before(async () => {
    try {
      c = new pg.Client({ connectionString: DB_URL });
      await c.connect();
    } catch (e) {
      dbErr = e.message;
      c = null;
      return;
    }
    const { rows: [{ db }] } = await c.query("SELECT current_database() AS db");
    if (db === "oneinvest") {
      await c.end();
      c = null;
      // CI: DB trống của job tên đúng «oneinvest»; bốn ca đã lọc theo ci-bo-qua.json — không áp gì, không ném.
      if (process.env.CI === "true") {
        dbErr = "CI: cần DB của riêng lượt (db-thu --chay)";
        return;
      }
      throw new Error("so-nguon-kho.test: không áp 122 lên DB chung oneinvest — chạy qua db/db-thu.sh --chay");
    }
    truoc = (await c.query("SELECT code FROM source_registry ORDER BY code")).rows.map((r) => r.code);
    await c.query(doc122());
  });
  after(async () => {
    await c?.end();
    c = null;
  });
  /** Nhịp của 140 khi DB lượt đã có cột slo_hours, ngược lại rỗng. */
  const doc140NeuCo = async () => {
    const { rows: [{ co140 }] } = await c.query(
      `SELECT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = current_schema()
                        AND table_name = 'source_registry' AND column_name = 'slo_hours') AS co140`,
    );
    return co140 ? boDoc.nhip140() : {};
  };

  test("NK-AC-1 năm cột, CHECK và giá trị từng mã đúng bảng viết trước", async (t) => {
    if (needDb(t)) return;
    const { rows: cot } = await c.query(
      `SELECT column_name, data_type, is_nullable, column_default FROM information_schema.columns
        WHERE table_schema = current_schema() AND table_name = 'source_registry'
          AND column_name IN ('family','cadence_hours','universe','stg_tables','measured_markets') ORDER BY column_name`,
    );
    assert.deepEqual(
      cot.map((x) => [x.column_name, x.data_type, x.is_nullable]),
      [
        ["cadence_hours", "integer", "YES"],
        ["family", "text", "YES"],
        ["measured_markets", "ARRAY", "YES"],
        ["stg_tables", "ARRAY", "NO"],
        ["universe", "jsonb", "NO"],
      ],
      "năm cột đúng kiểu",
    );
    const rows = (await c.query(SO)).rows;
    // HT48: bản chép từ máy thu đã áp 140 thì nhịp S02 là của 140 (24) — mã 140 chạm lấy nhịp của 140, còn lại của 122.
    const da140 = await doc140NeuCo();
    const mong = mongHienHanh(rows, da140);
    const boTangA = coTangA(rows);
    if (boTangA) t.diagnostic(`bản chép máy thu: bỏ so tầng A — ${Object.entries(oBoSo(rows, mong)).map(([ma, n]) => `${ma} ${n} ô`).join(", ")}`);
    else t.diagnostic("DB lượt không có giá trị tầng A: so đủ mọi cột");
    assert.deepEqual(soVoiMong(rows, mong, { boTangA }), [], "sổ sau 122 lệch bảng mong đợi");
    assert.ok(rows.every((r) => JSON.stringify(r.universe) === "{}"), "universe để {} (không ước)");
    const s11 = rows.find((r) => r.code === "S11");
    if (s11) assert.ok(s11.resume_when?.trim(), "S11 paused có điều kiện bật lại");
    // Dòng có sẵn trước 122 vẫn còn, chỉ thêm S09, S17.
    assert.deepEqual(rows.map((r) => r.code).filter((x) => !truoc.includes(x)).sort(), ["S09", "S17"].filter((x) => !truoc.includes(x)));
    // Bộ đọc test (so-nguon-122.mjs) ra cùng nhịp với sổ thật sau áp — test khác đọc nhịp qua nó.
    const doc = nhip122();
    for (const r of rows) if (doc[r.code] && !da140[r.code] && mong[r.code].cadence_hours === MONG[r.code].cadence_hours) assert.equal(doc[r.code].cadence_hours, r.cadence_hours, `${r.code}: bộ đọc 122 lệch sổ`);
    assert.deepEqual(cadenceMap122(), { S01: 192, S02: 840, S03: 72, S05: 96, S06: 36, S08: 192, S09: 192, S10: 192, S11: 192, S16: 192 });
  });

  test("NK-AC-1 áp 122 lần hai: không ô nào đổi, match_whole giữ", async (t) => {
    if (needDb(t)) return;
    const a = (await c.query(SO)).rows;
    await c.query(doc122());
    const b = (await c.query(SO)).rows;
    assert.deepEqual(b, a, "lần áp thứ hai đổi ô");
    // Ô người vận hành đổi sau áp không bị áp lại ghi đè.
    await c.query("BEGIN");
    try {
      await c.query("UPDATE source_registry SET cadence_hours = 100, match_whole = NOT match_whole WHERE code = 'S16'");
      await c.query(doc122());
      const s16 = (await c.query("SELECT cadence_hours, match_whole FROM source_registry WHERE code = 'S16'")).rows[0];
      const goc = a.find((r) => r.code === "S16");
      if (goc) {
        assert.equal(s16.cadence_hours, 100, "áp lại ghi đè nhịp người vận hành đã đổi");
        assert.equal(s16.match_whole, !goc.match_whole, "áp lại đổi match_whole");
      }
    } finally {
      await c.query("ROLLBACK");
    }
  });

  test("chiều đỏ NK-AC-1: family ngoài flow|stock bị CHECK chặn", async (t) => {
    if (needDb(t)) return;
    for (const [cot, v] of [["family", "'kho'"], ["cadence_hours", "0"]]) {
      await c.query("BEGIN");
      try {
        await assert.rejects(c.query(`UPDATE source_registry SET ${cot} = ${v} WHERE code = 'S01'`), /check constraint/, `${cot} = ${v} phải bị CHECK chặn`);
      } finally {
        await c.query("ROLLBACK");
      }
    }
  });

  test("chiều đỏ NK-AC-1: bảng mong đợi lệch một nhịp thì ca đỏ gọi tên mã", async (t) => {
    if (needDb(t)) return;
    const rows = (await c.query(SO)).rows;
    const mong = mongHienHanh(rows, await doc140NeuCo());
    const lech = { ...mong, S06: { ...mong.S06, cadence_hours: 12 } };
    const boTangA = coTangA(rows);
    assert.deepEqual(soVoiMong(rows, lech, { boTangA }), ["S06: cadence_hours lệch bảng mong đợi"]);
    // Dựng lại lỗi cũ: so với bảng 122 trần khi sổ đã áp 140 thì S02 phải đỏ; sổ tụt về nhịp cũ 840 thì bảng hiện hành cũng bắt.
    if (Object.keys(await doc140NeuCo()).length) {
      const tho = { ...MONG, S09: mong.S09, S07: mong.S07, S08: mong.S08 };
      assert.deepEqual(soVoiMong(rows, tho, { boTangA }), ["S02: cadence_hours lệch bảng mong đợi"]);
      const tut = rows.map((r) => (r.code === "S02" ? { ...r, cadence_hours: 840 } : r));
      assert.deepEqual(soVoiMong(tut, mong, { boTangA }), ["S02: cadence_hours lệch bảng mong đợi"]);
    }
    // HT48: trên bản chép máy thu, đổi một cột KHÔNG thuộc tầng A của S09 thì ca vẫn đỏ gọi tên.
    const dotS09 = rows.map((r) => (r.code === "S09" ? { ...r, status: r.status === "active" ? "draft" : "active" } : r));
    assert.deepEqual(soVoiMong(dotS09, mong, { boTangA: true }).filter((x) => x.startsWith("S09")), ["S09: status lệch bảng mong đợi"]);
    // Bộ đọc 122 trên bản đột biến (S05 96 → 12) ra số đột biến — bộ đọc thật sự đọc tệp, không trả hằng.
    const dot = doc122().replace("('S05', 'flow',  96)", "('S05', 'flow',  12)");
    assert.notEqual(dot, doc122(), "đột biến không đổi gì");
    assert.equal(cadenceMap122(dot).S05, 12);
    // Thiếu dòng S09 thì đỏ gọi tên.
    assert.deepEqual(soVoiMong(rows.filter((r) => r.code !== "S09"), mong, { boTangA }), ["S09: không có dòng"]);
  });
});

// ---- HT11: bảng mong đợi nhận sổ trước và sau 179 (ca thuần, không DB) ----
test("HT11-AC-8 bảng mong đợi nhận sổ trước và sau 179", () => {
  const so = (s08, s07) => Object.entries(mongHienHanh([{ code: "S09", stg_tables: ["stg_s09_item", "stg_s09_danh_ba"] }, s08, s07], {}));
  const lay = (s08, s07, ma) => Object.fromEntries(so(s08, s07))[ma];
  const HAI = ["stg_s08_inventory", "stg_s08_project"];
  const s07 = { code: "S07", status: "paused" };
  assert.equal(lay({ code: "S08", stg_tables: [] }, s07, "S08").stg_tables, undefined);     // trước 179: đòi rỗng
  assert.deepEqual(lay({ code: "S08", stg_tables: HAI }, s07, "S08").stg_tables, HAI);
  assert.deepEqual(lay({ code: "S08", stg_tables: HAI.slice(0, 1) }, s07, "S08").stg_tables, HAI); // khai thiếu: vẫn đòi đủ
  assert.equal(lay({ code: "S08", stg_tables: HAI }, s07, "S07").cadence_hours, 48);
  assert.equal(lay({ code: "S08", stg_tables: HAI }, { code: "S07", status: "draft" }, "S07").cadence_hours, null);
});

// ---- HT48 vòng 2: bỏ so tầng A chỉ trên bản chép máy thu, chỉ hai cột (ca thuần, không DB, giá trị giả) ----
test("HT48 NK-AC-1 tầng A: bản chép máy thu bỏ so đúng hai cột, DB lượt giữ độ chặt #522", () => {
  const sach = Object.entries(MONG).map(([code, m]) => ({
    code, status: m.status ?? "active", family: m.family, cadence_hours: m.cadence_hours, universe: {},
    stg_tables: m.stg_tables ?? [], measured_markets: m.measured_markets ?? null, real_name: null, source_ids: [], reason: "x",
  }));
  assert.equal(coTangA(sach), false, "sổ dựng từ migration không có tầng A");
  assert.deepEqual(soVoiMong(sach), []);
  // Giá trị giả «gia-tri-gia» đứng thay giá trị tầng A — không giá trị thật nào vào test.
  const mayThu = sach.map((r) => (["S09", "S17"].includes(r.code) ? { ...r, real_name: "gia-tri-gia", source_ids: ["gia-tri-gia"] } : r));
  assert.equal(coTangA(mayThu), true);
  assert.deepEqual(oBoSo(mayThu), { S09: 2, S17: 2 }, "số ô bỏ so theo mã");
  assert.deepEqual(soVoiMong(mayThu, MONG, { boTangA: coTangA(mayThu) }), [], "chỉ hai cột tầng A được bỏ");
  // Chiều đỏ: DB lượt (không bỏ) vẫn bắt real_name/source_ids lệch như #522.
  assert.deepEqual(soVoiMong(mayThu), [
    "S09: real_name lệch bảng mong đợi", "S09: source_ids lệch bảng mong đợi",
    "S17: real_name lệch bảng mong đợi", "S17: source_ids lệch bảng mong đợi",
  ]);
  // Chiều đỏ: trên bản chép máy thu, đổi cột không thuộc tầng A của S09 (status, stg_tables, cadence_hours) vẫn đỏ.
  for (const [cot, v] of [["status", "draft"], ["stg_tables", []], ["cadence_hours", 24]]) {
    const dot = mayThu.map((r) => (r.code === "S09" ? { ...r, [cot]: v } : r));
    assert.ok(soVoiMong(dot, MONG, { boTangA: true }).includes(`S09: ${cot} lệch bảng mong đợi`), `S09 ${cot} phải đỏ`);
  }
});

// ---- ap122NeuThieu (GS duyệt 21/11): bản chép DB thử chưa áp 122 thì áp CHÍNH tệp 122; DB khác mà thiếu cột thì ném lỗi ----
/** Client giả: câu hỏi hình trả {db, co, co140}; ghi mọi câu SQL. HT48: `co140` (cột slo_hours) mặc định theo `co`. */
const gia = (db, co, co140 = co) => {
  const sqls = [];
  return { sqls, query: async (sql) => (sqls.push(sql), sql.includes("current_database()") ? { rows: [{ db, co, co140 }] } : { rows: [] }) };
};
/** Bản chép so-nguon-122.mjs ra thư mục tạm cần đường tuyệt đối tới hai tệp migration. */
const ghimTep = (src) => src
  .replace('new URL("../../db/migrations/122_source_registry_family_cadence.sql", import.meta.url)', `new URL(${JSON.stringify(pathToFileURL(boDoc.TEP_122).href)})`)
  .replace('new URL("../../db/migrations/140_source_registry_slo_hours.sql", import.meta.url)', `new URL(${JSON.stringify(pathToFileURL(boDoc.TEP_140).href)})`);
/** Sổ đã có cột → không làm gì ở MỌI DB (kể cả oneinvest, tên lạ): không ném, 0 câu DDL, chỉ một câu hỏi hình. */
async function coCotLoi(mod) {
  const out = [];
  for (const db of ["oneinvest", "oneinvest_lan_khac", "postgres", "oneinvest_suite_x"]) {
    const c = gia(db, true);
    const kq = await mod.ap122NeuThieu(c).then((v) => v, (e) => `ném: ${e.message.slice(0, 40)}`);
    if (kq !== false) out.push(`${db}: đã có cột mà không phải phép không (${kq})`);
    if (c.sqls.length !== 1 || c.sqls.some((q) => /ALTER|INSERT|UPDATE|CREATE|DROP/.test(q))) out.push(`${db}: đã có cột mà chạy ${c.sqls.length - 1} câu thêm`);
  }
  return out;
}
/** Lỗi của bộ rào: mỗi mục gọi tên DB. Rỗng = rào đúng. */
async function raoLoi(mod) {
  const out = [];
  for (const db of ["oneinvest", "oneinvest_lan_khac", "postgres"]) {
    const c = gia(db, false);
    const loi = await mod.ap122NeuThieu(c).then(() => null, (e) => e.message);
    if (!loi || !/từ chối áp 122 vào DB «/.test(loi) || !loi.includes(db)) out.push(`${db}: không bị từ chối`);
    if (c.sqls.some((q) => q.includes("ALTER TABLE"))) out.push(`${db}: đã chạy SQL của 122`);
  }
  out.push(...(await coCotLoi(mod)));
  for (const db of ["oneinvest_suite_nk_123", "oneinvest_dbv_x"]) {
    const c = gia(db, false);
    if ((await mod.ap122NeuThieu(c)) !== true || !c.sqls.some((q) => q.includes(doc122().trim().slice(0, 200)))) out.push(`${db}: không áp chính tệp 122`);
  }
  return out;
}
describe("NK ap122NeuThieu", () => {
  test("NK ap122NeuThieu: DB thiếu cột mà không phải DB thử thì ném lỗi gọi tên DB; đã có cột thì không làm gì; DB thử thì áp chính tệp 122", async () => {
    assert.deepEqual(await raoLoi(boDoc), []);
  });
  test("chiều đỏ ap122NeuThieu: gỡ rào tên DB thì ca từ chối đỏ", async () => {
    const goc = readFileSync(fileURLToPath(new URL("./lib/so-nguon-122.mjs", import.meta.url)), "utf8");
    const rao = "  if (!DB_THU.test(r.db))\n    throw new Error(";
    assert.ok(goc.includes(rao), "khuôn phá lệch mã nguồn");
    const pha = ghimTep(goc.replace(rao, "  if (false)\n    throw new Error("));
    const dir = mkdtempSync(path.join(tmpdir(), "nk-rao-"));
    try {
      writeFileSync(path.join(dir, "so-nguon-122.mjs"), pha);
      const mod = await import(pathToFileURL(path.join(dir, "so-nguon-122.mjs")).href);
      assert.deepEqual(await raoLoi(mod), ["oneinvest: không bị từ chối", "oneinvest: đã chạy SQL của 122", "oneinvest_lan_khac: không bị từ chối",
        "oneinvest_lan_khac: đã chạy SQL của 122", "postgres: không bị từ chối", "postgres: đã chạy SQL của 122"]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

test("NK ap122NeuThieu: đã có cột trên DB tên lạ (oneinvest, postgres) → không làm gì, 0 câu DDL", async () => {
  assert.deepEqual(await coCotLoi(boDoc), []);
});
test("chiều đỏ ap122NeuThieu: đảo thứ tự (rào tên trước kiểm cột) thì ca «đã có cột» đỏ", async () => {
  const goc = readFileSync(fileURLToPath(new URL("./lib/so-nguon-122.mjs", import.meta.url)), "utf8");
  const kiemCot = "  if (r.co && r.co140) return false;\n";
  const rao = "  if (!DB_THU.test(r.db))\n    throw new Error(`ap122NeuThieu: từ chối áp ${r.co ? \"140\" : \"122\"} vào DB «${r.db}» — chỉ bản chép DB thử (oneinvest_suite_*, oneinvest_dbv_*)`);\n";
  assert.ok(goc.includes(kiemCot) && goc.includes(rao), "khuôn phá lệch mã nguồn");
  const pha = ghimTep(goc.replace(kiemCot, "").replace(rao, rao + kiemCot));
  const dir = mkdtempSync(path.join(tmpdir(), "nk-thu-tu-"));
  try {
    writeFileSync(path.join(dir, "so-nguon-122.mjs"), pha);
    const mod = await import(pathToFileURL(path.join(dir, "so-nguon-122.mjs")).href);
    const loi = await coCotLoi(mod);
    assert.deepEqual(loi.map((x) => x.split(":")[0]), ["oneinvest", "oneinvest_lan_khac", "postgres"], loi.join(" | "));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("NK ap122VaoSchema: từ chối public và tên rỗng, 0 câu SQL", async () => {
  for (const s of ["public", ""]) {
    const c = gia("oneinvest_suite_x", false);
    await assert.rejects(boDoc.ap122VaoSchema(c, s), /chỉ lược đồ tạm/, `«${s}» phải bị từ chối`);
    assert.equal(c.sqls.length, 0, `«${s}»: không được chạy câu nào`);
  }
  const c = gia("oneinvest_suite_x", false);
  await boDoc.ap122VaoSchema(c, "nk_tam");
  assert.ok(c.sqls.length === 2 && c.sqls[0].startsWith('SET search_path TO "nk_tam";') && c.sqls[0].includes(doc122().trim().slice(0, 200)), "áp chính tệp 122 trong lược đồ tạm");
  // HT48: rồi tới 140 trong cùng lược đồ
  assert.ok(c.sqls[1].startsWith('SET search_path TO "nk_tam";') && c.sqls[1].includes(boDoc.doc140().trim().slice(0, 200)), "áp chính tệp 140 sau 122");
});

// ═══ HT48 slo-s02-tam-ngay-canh-bao-dem-dau (HT48-AC-1): migration 140 tách nhịp khỏi SLO ═══
// Áp 140 lên public của DB của riêng lượt (cùng rào: không DB chung `oneinvest`). Chỉ in mã nguồn.
const BAM_SO = "SELECT md5(string_agg(row_to_json(r)::text, '|' ORDER BY code)) AS h FROM source_registry r";
describe("HT48-AC-1 migration 140", () => {
  let k = null;
  let kErr = null;
  let anhTruoc = null;
  const canDb = (t) => {
    if (!k) t.skip(`BỎ QUA — DB không tới (${kErr}); eval đòi ok nên lượt này CHƯA đạt`);
    return !k;
  };
  before(async () => {
    try {
      k = new pg.Client({ connectionString: DB_URL });
      await k.connect();
    } catch (e) {
      kErr = e.message;
      k = null;
      return;
    }
    const { rows: [{ db }] } = await k.query("SELECT current_database() AS db");
    if (db === "oneinvest") {
      await k.end();
      k = null;
      if (process.env.CI === "true") {
        kErr = "CI: cần DB của riêng lượt (db-thu --chay)";
        return;
      }
      throw new Error("so-nguon-kho.test: không áp 140 lên DB chung oneinvest — chạy qua db/db-thu.sh --chay");
    }
    await k.query(doc122()); // sổ có cột của 122 trước (bản chép đã áp thì phép không)
    anhTruoc = new Map((await k.query("SELECT code, cadence_hours FROM source_registry ORDER BY code")).rows.map((r) => [r.code, r.cadence_hours]));
    await k.query(boDoc.doc140());
  });
  after(async () => {
    await k?.end();
    k = null;
  });

  test("HT48-AC-1 áp 140 hai lần: S02 24/192, dòng khác giữ nguyên, lần hai không đổi băm", async (t) => {
    if (canDb(t)) return;
    const { rows: cot } = await k.query(
      `SELECT data_type, is_nullable FROM information_schema.columns
        WHERE table_schema = current_schema() AND table_name = 'source_registry' AND column_name = 'slo_hours'`,
    );
    assert.deepEqual(cot.map((x) => [x.data_type, x.is_nullable]), [["integer", "YES"]], "cột slo_hours integer, NULL được");
    const sau = (await k.query("SELECT code, cadence_hours, slo_hours FROM source_registry ORDER BY code")).rows;
    const lech = [];
    for (const r of sau) {
      if (r.code === "S02") {
        if (r.cadence_hours !== 24 || r.slo_hours !== 192) lech.push(`S02: [${r.cadence_hours}, ${r.slo_hours}] thay vì [24, 192]`);
      } else {
        if (r.cadence_hours !== anhTruoc.get(r.code)) lech.push(`${r.code}: cadence_hours đổi`);
        if (r.slo_hours !== null) lech.push(`${r.code}: slo_hours phải NULL`);
      }
    }
    assert.ok(sau.some((r) => r.code === "S02"), "sổ không có dòng S02");
    assert.deepEqual(lech, [], "sổ sau 140 lệch bảng mong đợi");
    const a = (await k.query(BAM_SO)).rows[0].h;
    await k.query(boDoc.doc140());
    assert.equal((await k.query(BAM_SO)).rows[0].h, a, "lần áp 140 thứ hai đổi ô");
    // Bộ đọc test ra cùng số với sổ sau áp.
    assert.deepEqual(boDoc.nhip140(), { S02: { cadence_hours: 24, slo_hours: 192 } });
    assert.deepEqual(boDoc.nhipHienHanh().S02, { cadence_hours: 24, slo_hours: 192 });
    assert.deepEqual(boDoc.nhipHienHanh().S06, { cadence_hours: 36, slo_hours: null });
  });

  test("HT48-AC-1 chiều đỏ: slo_hours = 0 bị ràng buộc từ chối", async (t) => {
    if (canDb(t)) return;
    await k.query("BEGIN");
    try {
      await assert.rejects(k.query("UPDATE source_registry SET slo_hours = 0 WHERE code = 'S01'"), /source_registry_slo_hours_check/,
        "slo_hours = 0 phải bị CHECK chặn, thông điệp nêu tên ràng buộc");
    } finally {
      await k.query("ROLLBACK");
    }
  });

  test("HT48-AC-1 áp lại không ghi đè ô đã đổi", async (t) => {
    if (canDb(t)) return;
    await k.query("BEGIN");
    try {
      await k.query("UPDATE source_registry SET cadence_hours = 30, slo_hours = 200 WHERE code = 'S02'");
      await k.query(boDoc.doc140());
      const r = (await k.query("SELECT cadence_hours, slo_hours FROM source_registry WHERE code = 'S02'")).rows[0];
      assert.deepEqual([r.cadence_hours, r.slo_hours], [30, 200], "áp lại 140 ghi đè ô người vận hành đã đổi");
    } finally {
      await k.query("ROLLBACK");
    }
  });
});

test("HT48 ap122NeuThieu nâng 140: DB thử thiếu slo_hours thì áp chính tệp 140; DB tên lạ thì ném; đủ hai cột thì phép không", async () => {
  const dau140 = boDoc.doc140().trim().slice(0, 200);
  const thu = gia("oneinvest_suite_nk_1", true, false);
  assert.equal(await boDoc.ap122NeuThieu(thu), true, "DB thử thiếu slo_hours phải được áp");
  assert.ok(thu.sqls.some((q) => q.includes(dau140)), "phải áp CHÍNH tệp 140");
  assert.ok(!thu.sqls.some((q) => q.includes(doc122().trim().slice(0, 200))), "đã có cột 122 thì không áp lại 122");
  for (const db of ["oneinvest", "postgres"]) {
    const c = gia(db, true, false);
    await assert.rejects(boDoc.ap122NeuThieu(c), new RegExp(`từ chối áp 140 vào DB «${db}»`), `${db} thiếu slo_hours phải bị từ chối`);
    assert.ok(!c.sqls.some((q) => q.includes(dau140)), `${db}: đã chạy SQL của 140`);
  }
  const du = gia("oneinvest", true, true);
  assert.equal(await boDoc.ap122NeuThieu(du), false);
  assert.equal(du.sqls.length, 1, "đủ hai cột mà vẫn chạy thêm câu");
});

test("chiều đỏ HT48 ap122NeuThieu: bỏ nhánh 140 thì ca nâng 140 đỏ", async () => {
  const goc = readFileSync(fileURLToPath(new URL("./lib/so-nguon-122.mjs", import.meta.url)), "utf8");
  const nhanh = "    if (!r.co140) await c.query(`SET search_path TO public; ${doc140()}; RESET search_path`);\n";
  assert.ok(goc.includes(nhanh), "khuôn phá lệch mã nguồn");
  const dir = mkdtempSync(path.join(tmpdir(), "ht48-140-"));
  try {
    writeFileSync(path.join(dir, "so-nguon-122.mjs"), ghimTep(goc.replace(nhanh, "")));
    const mod = await import(pathToFileURL(path.join(dir, "so-nguon-122.mjs")).href);
    const thu = gia("oneinvest_suite_nk_1", true, false);
    await mod.ap122NeuThieu(thu);
    assert.ok(!thu.sqls.some((q) => q.includes(boDoc.doc140().trim().slice(0, 200))), "bản phá vẫn áp 140 — thước không đo nhánh 140");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
