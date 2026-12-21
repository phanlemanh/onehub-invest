// node --test scripts/check-freshness.test.mjs
// AU4 `freshness-theo-nguon-that`. Fixture dựng bằng CREATE TABLE … (LIKE public.<bảng>) trong schema tạm riêng của
// lượt chạy — không đụng bảng thật của DB local :5433 (chung với job đêm và ZCode). Ca module: schema trong giao dịch
// ROLLBACK. Ca CLI: schema đã commit (tiến trình con cần thấy), DROP SCHEMA … CASCADE cuối ca.
// Registry fixture dùng chuỗi canh thay tên/mã nguồn thật — ca AC-7 đòi chúng vắng khỏi mọi đầu ra.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { gzipSync } from "node:zlib";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { after, before, describe, test } from "node:test";

import { PROBES, TIME_SOURCE, describe as moTa, readFreshness } from "./lib/freshness.mjs";
import { cadenceMap122, doc140, nhipHienHanh, themCot122 } from "./lib/so-nguon-122.mjs";
import { SAO_LUU_SLO_GIO, docTrangThaiSaoLuu } from "./lib/sao-luu-ngoai-may.mjs";
import { chotDbThu } from "../pipeline/lib/db-thu-chot.mjs";

// Ca CLI chạy với thư mục trạng thái sao lưu RỖNG của riêng lượt (chưa bật) — không đọc ~/.oneinvest của máy chạy test.
const SAO_LUU_RONG = mkdtempSync(path.join(tmpdir(), "freshness-sao-luu-"));
// Cùng lẽ ấy cho nhịp sống S03 (VH2): thư mục bản thu RỖNG → «không đo được», không đổi mã thoát; không đọc bản thu thật của máy.
const NHIP_RONG = mkdtempSync(path.join(tmpdir(), "freshness-nhip-"));

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CLI = path.join(HERE, "check-freshness.mjs");
const require = createRequire(new URL("../app/package.json", import.meta.url));
const pg = require("pg");
// HT35: tệp này dựng lược đồ tạm + bảng (LIKE public.*) rồi ghi — chỉ DB thử oneinvest_suite_* (hay DB trống bước scripts
// oneinvest_ci_scripts_<pid>); thiếu DATABASE_URL thì bỏ qua cả tệp có lời, tên khác thì thoát 2 — trước mọi kết nối.
const DB_URL = chotDbThu({ ten: "check-freshness.test", khiThieu: "bo-qua" });

// NK1: nhịp không còn là hằng trong mã — một chỗ ghi là migration 122; fixture và ca biên đọc nó qua bộ đọc 122.
const SLO_HOURS = cadenceMap122();
/** HT48: sổ sau 140 — fixture chèn nhịp và slo_hours theo bản hiện hành (S02 24/192, mã khác slo_hours NULL). */
const HIEN = nhipHienHanh();
/** Mã hai ngưỡng (slo_hours khác NULL sau 140) — biên của chúng ở ma trận HT48-AC-2/3, không ở ma trận biên một ngưỡng. */
const HAI_NGUONG = Object.keys(HIEN).filter((k) => HIEN[k].slo_hours !== null);
/** Mã có câu đo riêng (PROBES) — ma trận biên và ma trận cột thời gian phủ đúng tập này; mã đo qua bảng nạp (S09, S16) có
 *  ca NK-AC-3 riêng ở cuối tệp. */
const PROBE_SLO = Object.fromEntries(Object.entries(SLO_HOURS).filter(([k]) => k in PROBES));
const NOW = new Date("2026-10-23T12:00:00Z");
const ago = (h) => new Date(NOW.getTime() - h * 3.6e6).toISOString();
const TABLES = ["source_registry", "airbnb_snapshots", "airdna_markets", "stg_zalo_posts", "stg_chotot_ads", "stg_s08_inventory",
  "stg_s10_stock", "stg_s10_project"];
const CANARY = "REALNAME-CANARY";
// source_ids canh — không literal nguồn thật nào trong tệp này
const IDS = {
  S01: ["canary-s01-a", "canary-s01-b"],
  S02: ["canary-s02"],
  S03: ["canary-s03-agent", "canary-s03-mock"],
  S04: ["canary-s04"],
  S05: ["canary-s05"],
  S06: ["canary-s06"],
  S08: ["canary-s08"],
  S10: ["canary-s10"],
  S11: ["canary-s11"],
};
const ALL_IDS = Object.values(IDS).flat();

let client = null;
let dbErr = null;
let seq = 0;
before(async () => {
  const c = new pg.Client({ connectionString: DB_URL });
  try {
    await c.connect();
    client = c;
  } catch (e) {
    dbErr = e.message;
  }
});
after(async () => client?.end());
const needDb = (t) => {
  if (!client) t.skip(`BỎ QUA — DB local không tới (${dbErr}); eval đòi ok nên lượt này CHƯA đạt`);
  return !client;
};

/** Hàng mẫu «mọi nguồn tươi» — mỗi ca sửa đúng chỗ nó đo. */
function baseFixture() {
  return {
    registry: [
      { code: "S01", status: "active", ids: IDS.S01 },
      { code: "S02", status: "active", ids: IDS.S02 },
      { code: "S03", status: "active", ids: IDS.S03 },
      { code: "S04", status: "completed", ids: IDS.S04 },
      { code: "S05", status: "active", ids: IDS.S05 },
      { code: "S06", status: "active", ids: IDS.S06 },
      { code: "S08", status: "active", ids: IDS.S08 },
      { code: "S10", status: "active", ids: IDS.S10 },
      { code: "S11", status: "active", ids: IDS.S11 },
    ],
    snapshots: [
      { id: "hanoi__s01a__1", city: "hanoi", source: IDS.S01[0], at: ago(24 * 9) },
      { id: "hanoi__s01b__1", city: "hanoi", source: IDS.S01[1], at: ago(24) },
      { id: "hcmc__s01b__1", city: "hcmc", source: IDS.S01[1], at: ago(48) },
      { id: "hanoi__s04__1", city: "hanoi", source: IDS.S04[0], at: ago(24 * 200) },
      { id: "hanoi__s03agent__1", city: "hanoi", source: IDS.S03[0], at: ago(1) },
      // bài S05 đi chung ống snapshot với S03 (source của S03), lần thu riêng
      { id: "hanoi__s05agent__1", city: "hanoi", source: IDS.S03[0], at: ago(2) },
      { id: "hanoi__s03mock__1", city: "hanoi", source: IDS.S03[1], at: ago(24 * 5) },
      { id: "hanoi__s06__1", city: "hanoi", source: IDS.S06[0], at: ago(10) },
      { id: "hcmc__s06__1", city: "hcmc", source: IDS.S06[0], at: ago(10) },
      { id: "vn__s08__1", city: "vn", source: IDS.S08[0], at: ago(2) },
      { id: "vn__s10__1", city: "vn", source: IDS.S10[0], at: ago(3) },
      { id: "vn__s11__1", city: "vn", source: IDS.S11[0], at: ago(4) },
    ],
    airdna: [{ id: "m1", country: "vn", at: ago(2) }], // HT48: S02 nhịp 24 + 12 — mẫu «mọi nguồn tươi» thu trong 36 giờ
    posts: [
      { id: "p-s03", snap: "hanoi__s03agent__1", agent: "hook-khac", at: ago(1) },
      { id: "p-s05", snap: "hanoi__s05agent__1", agent: IDS.S05[0], at: ago(2) },
      { id: "p-mock", snap: "hanoi__s03mock__1", agent: null, at: ago(24 * 5) },
    ],
    ads: [
      { id: 1, snap: "hanoi__s06__1", at: ago(10) },
      { id: 2, snap: "hcmc__s06__1", at: ago(10) },
    ],
    s08: [{ id: "s08u1", snap: "vn__s08__1", at: ago(2) }],
    s10: [{ id: "9001", snap: "vn__s10__1" }], // FR1: S10 đo trên bản thu có căn
    s10DuAn: [], // FR1: dòng tên dự án S10 — không tính là căn
  };
}

/** Dời giờ THU của một snapshot (và giờ nạp các hàng của nó theo cùng mốc) — tuổi tính theo snapshot. */
function ageSnapshot(f, id, at) {
  f.snapshots.find((s) => s.id === id).at = at;
  for (const r of [...f.posts, ...f.ads, ...(f.s08 ?? [])]) if (r.snap === id) r.at = at;
  return f;
}

async function seed(c, schema, f) {
  await c.query(`CREATE SCHEMA "${schema}"`);
  for (const t of TABLES) await c.query(`CREATE TABLE "${schema}".${t} (LIKE public.${t} INCLUDING ALL)`);
  await themCot122(c, schema); // DB chưa áp 122 thì LIKE thiếu cột của sổ mới
  const q = (sql, v) => c.query(sql.replaceAll("§", `"${schema}"`), v);
  for (const r of f.registry) {
    // Nhịp mặc định = migration 122; ca nào đo nhịp/bảng nạp/thị trường thì ghi đè trên chính dòng fixture.
    const cadence = "cadence" in r ? r.cadence : (HIEN[r.code]?.cadence_hours ?? null);
    const slo = "slo" in r ? r.slo : (HIEN[r.code]?.slo_hours ?? null);
    await q(`INSERT INTO §.source_registry (code, real_name, label_vi, status, source_ids, cadence_hours, slo_hours, stg_tables, measured_markets, reason)
             VALUES ($1,$2,'x',$3,$4,$5,$6,$7,$8,$9)`,
      [r.code, `${CANARY}-${r.code}`, r.status, r.ids, cadence, slo, r.stg ?? [], r.markets ?? null, r.reason ?? null]);
  }
  for (const s of f.snapshots) {
    await q(`INSERT INTO §.airbnb_snapshots (snapshot_id, city, source, manifest, collected_at) VALUES ($1,$2,$3,'{}',$4)`,
      [s.id, s.city, s.source, s.at]);
  }
  for (const a of f.airdna) {
    await q(`INSERT INTO §.airdna_markets (airdna_id, country_code, captured_at) VALUES ($1,$2,$3)`, [a.id, a.country, a.at]);
  }
  for (const p of f.posts) {
    await q(`INSERT INTO §.stg_zalo_posts (post_id, snapshot_id, text, agent_id, captured_at) VALUES ($1,$2,'x',$3,$4)`,
      [p.id, p.snap, p.agent, p.at]);
  }
  for (const a of f.ads) {
    await q(`INSERT INTO §.stg_chotot_ads (list_id, region_v2, city_code, category, ad_type, payload, snapshot_id, captured_at)
             VALUES ($1, 0, 'x', 0, 's', '{}', $2, $3)`, [a.id, a.snap, a.at]);
  }
  for (const u of f.s08 ?? []) {
    await q(`INSERT INTO §.stg_s08_inventory (source_id, snapshot_id, project_id, state, product_code, payload)
             VALUES ($1, $2, 'p1', 'notSold', 'x', '{}')`, [u.id, u.snap]);
  }
  for (const u of f.s10 ?? []) {
    await q(`INSERT INTO §.stg_s10_stock (stock_id, source_id, project_id, block_type, snapshot_id, raw_row, loaded_at)
             VALUES ($1, $2, '1', 177, $3, 'x', $4)`, [u.id, `s10:${u.id}`, u.snap, u.nap ?? NOW.toISOString()]);
  }
  for (const u of f.s10DuAn ?? []) {
    await q(`INSERT INTO §.stg_s10_project (project_id, project_label, snapshot_id) VALUES ($1, 'x', $2)`, [u.id, u.snap]);
  }
  // NK1: bảng nạp nguồn kho (S09, S16) — chỉ dựng khi fixture có dòng cho chúng.
  if (f.stgRows) {
    for (const t of STG_KHO) await c.query(`CREATE TABLE "${schema}".${t} (LIKE public.${t} INCLUDING ALL)`);
    let i = 0;
    for (const [t, snaps] of Object.entries(f.stgRows)) {
      for (const snap of snaps) {
        i++;
        if (t === "stg_s09_item")
          await q(`INSERT INTO §.${t} (snapshot_id, source_id, kind, payload) VALUES ($1, $2, 'du-an', '{}')`, [snap, `i${i}`]);
        else if (t === "stg_s16_can_chi_tiet")
          await q(`INSERT INTO §.${t} (snapshot_id, du_an, ma_can, dong) VALUES ($1, 'd', $2, $3)`, [snap, `m${i}`, i]);
        else if (t === "stg_s09_danh_ba")
          await q(`INSERT INTO §.${t} (snapshot_id, dong, kind, source_id, payload, meta) VALUES ($1, $2, 'du-an', $3, '{}', '{}')`, [snap, i, `d${i}`]);
        else if (t === "stg_s07_project_card")
          await q(`INSERT INTO §.${t} (snapshot_id, pj_id, captured_at, path) VALUES ($1, $2, now(), 'p')`, [snap, i]);
        else throw new Error(`fixture: chưa có khuôn chèn cho ${t}`);
      }
    }
  }
}
const STG_KHO = ["stg_s09_item", "stg_s16_can", "stg_s16_can_chi_tiet", "stg_s16_item", "stg_s16_khu", "stg_s16_toa",
  // NK5: bảng danh bạ S09 (115) và ba bảng S07 (093)
  "stg_s09_danh_ba", "stg_s07_project", "stg_s07_project_card", "stg_s07_sitemap_url"];

/** Ca module: schema tạm trong giao dịch ROLLBACK — không để lại gì. */
async function freshnessOf(f) {
  const schema = `freshness_test_${process.pid}_${++seq}`;
  await client.query("BEGIN");
  try {
    await seed(client, schema, f);
    await client.query(`SET LOCAL search_path TO "${schema}"`);
    return await readFreshness(client, { now: NOW });
  } finally {
    await client.query("ROLLBACK");
  }
}
const cell = (rows, code, city) => rows.filter((r) => r.code === code && r.city === city);
const one = (rows, code, city) => {
  const m = cell(rows, code, city);
  assert.equal(m.length, 1, `cần đúng một hàng ${code}/${city}, thấy ${m.length}: ${JSON.stringify(rows)}`);
  return m[0];
};

// ------------------------------------------------------------------ AC-1 --
describe("AC-1 S01", () => {
  test("AC-1 S01 gộp max hai source_id → fresh", async (t) => {
    if (needDb(t)) return;
    const r = one(await freshnessOf(baseFixture()), "S01", "hanoi");
    assert.equal(r.status, "fresh", "S01/hanoi: luồng cũ 9 ngày không được làm cả mã quá hạn");
    assert.equal(r.last, ago(24), "S01/hanoi: last phải là snapshot mới nhất của mọi source_id S01");
  });
  test("AC-1 chiều đỏ: snapshot mới 9 ngày → S01/<tp> stale", async (t) => {
    if (needDb(t)) return;
    const f = baseFixture();
    f.snapshots.find((s) => s.id === "hanoi__s01b__1").at = ago(24 * 9);
    assert.equal(one(await freshnessOf(f), "S01", "hanoi").status, "stale", "S01/hanoi phải stale khi cả hai luồng quá 8 ngày");
  });
});

// ------------------------------------------------------------------ AC-2 --
describe("AC-2 S02", () => {
  test("AC-2 S02 đọc airdna_markets → một hàng S02/vn fresh, không none", async (t) => {
    if (needDb(t)) return;
    const rows = await freshnessOf(baseFixture());
    assert.equal(one(rows, "S02", "vn").status, "fresh");
    assert.deepEqual(rows.filter((r) => r.code === "S02").map((r) => r.city), ["vn"], "S02 chỉ có đúng một hàng vn, không hàng none");
  });
  test("AC-2 chiều đỏ: captured_at 36 ngày → stale", async (t) => {
    if (needDb(t)) return;
    const f = baseFixture();
    f.airdna[0].at = ago(24 * 36);
    assert.equal(one(await freshnessOf(f), "S02", "vn").status, "stale", "S02/vn phải stale khi airdna_markets quá 35 ngày");
  });
});

// ------------------------------------------------------------------ AC-3 --
describe("AC-3 S03/S05", () => {
  test("AC-3 S03/S05 tách theo agent_id, mock cũ không làm S03 quá hạn", async (t) => {
    if (needDb(t)) return;
    const rows = await freshnessOf(baseFixture());
    const s05 = one(rows, "S05", "hanoi");
    assert.equal(s05.last, ago(2), "S05/hanoi đọc đúng hàng agent_id của S05");
    assert.equal(s05.status, "fresh");
    const s03 = one(rows, "S03", "hanoi");
    assert.equal(s03.last, ago(1), "S03/hanoi đọc hàng mới của S03, không lẫn hàng S05");
    assert.equal(s03.status, "fresh", "hàng mock 5 ngày không được làm S03 quá hạn");
  });
  test("AC-3 chiều đỏ: S05 97 giờ → stale, S03 vẫn fresh", async (t) => {
    if (needDb(t)) return;
    const f = ageSnapshot(baseFixture(), "hanoi__s05agent__1", ago(97));
    const rows = await freshnessOf(f);
    assert.equal(one(rows, "S05", "hanoi").status, "stale", "S05/hanoi phải stale ở 97 giờ (SLO 96)");
    assert.equal(one(rows, "S03", "hanoi").status, "fresh", "S03/hanoi không bị kéo theo S05");
  });
});

// ------------------------------------------------------------------ AC-4 --
test("AC-4 S06 theo thành phố của snapshot: hanoi fresh, hcmc stale", async (t) => {
  if (needDb(t)) return;
  const f = ageSnapshot(baseFixture(), "hcmc__s06__1", ago(40));
  const rows = await freshnessOf(f);
  assert.equal(one(rows, "S06", "hanoi").status, "fresh", "S06/hanoi 10 giờ phải tươi");
  assert.equal(one(rows, "S06", "hcmc").status, "stale", "S06/hcmc 40 giờ phải quá hạn (SLO 36)");
});

// ------------------------------------------------------------------ AC-5 --
describe("AC-5 SLO", () => {
  test("AC-5 S04 completed không đo, mã thiếu SLO → no-slo", async (t) => {
    if (needDb(t)) return;
    const f = baseFixture();
    f.registry.push({ code: "S07", status: "active", ids: ["canary-s07"] });
    f.snapshots.push({ id: "hanoi__s07__1", city: "hanoi", source: "canary-s07", at: ago(1) });
    const rows = await freshnessOf(f);
    assert.equal(rows.filter((r) => r.code === "S04").length, 0, "S04 completed không được đo");
    assert.deepEqual(rows.filter((r) => r.code === "S07").map((r) => r.status), ["no-slo"], "mã active chưa khai SLO phải ra đúng một no-slo");
  });
  test("AC-5 bảng SLO đúng từng giá trị giờ", () => {
    // khai-slo-s10-s11 AC-1: S10, S11 = 192 giờ (giám sát đợt duyệt 12/11). NK1: nhịp đọc từ migration 122 — các mã cũ giữ
    // đúng số; S09, S16 là mã đo qua bảng nạp (192 giữ chỗ, Hỏi-1 NK1).
    assert.deepEqual(SLO_HOURS, { S01: 192, S02: 840, S03: 72, S05: 96, S06: 36, S08: 192, S09: 192, S10: 192, S11: 192, S16: 192 });
  });
});

// ------------------------------------------------------- khai-slo-s10-s11 --
describe("KSL S10, S11 có SLO", () => {
  test("KSL-AC-2 bản thu S11 mới không làm S10 tươi; S10 mới không làm S11 tươi", async (t) => {
    if (needDb(t)) return;
    const f = baseFixture();
    f.snapshots.find((x) => x.id === "vn__s10__1").at = ago(193);
    f.snapshots.find((x) => x.id === "vn__s11__1").at = ago(1);
    let rows = await freshnessOf(f);
    assert.equal(one(rows, "S10", "vn").status, "stale", "S10 193 giờ phải quá hạn dù S11 mới thu");
    assert.equal(one(rows, "S11", "vn").status, "fresh");
    f.snapshots.find((x) => x.id === "vn__s10__1").at = ago(1);
    f.snapshots.find((x) => x.id === "vn__s11__1").at = ago(193);
    rows = await freshnessOf(f);
    assert.equal(one(rows, "S10", "vn").status, "fresh");
    assert.equal(one(rows, "S11", "vn").status, "stale", "S11 193 giờ phải quá hạn dù S10 mới thu");
  });
  test("KSL-AC-3 chưa có bản thu → none «chưa có dữ liệu», không còn no-slo", async (t) => {
    if (needDb(t)) return;
    const f = baseFixture();
    f.snapshots = f.snapshots.filter((x) => x.id !== "vn__s10__1" && x.id !== "vn__s11__1");
    const rows = await freshnessOf(f);
    for (const code of ["S10", "S11"]) {
      const m = rows.filter((r) => r.code === code);
      assert.deepEqual(m.map((r) => [r.status, r.sloHours]), [["none", 192]], `${code} không bản thu`);
      assert.equal(moTa(m[0]), `${code}: chưa có dữ liệu ở bảng nạp của nguồn`);
    }
  });
});

// ------------------------------------------------------------------ AC-6 --
describe("AC-6 thành phố", () => {
  test("AC-6 không ghép chéo thành phố, mã không dữ liệu → đúng một none", async (t) => {
    if (needDb(t)) return;
    const f = baseFixture();
    f.ads = [];
    const rows = await freshnessOf(f);
    assert.equal(cell(rows, "S03", "hcmc").length, 0, "S03 chỉ thu Hà Nội — không được có hàng S03/hcmc");
    assert.deepEqual(rows.filter((r) => r.code === "S01").map((r) => r.city), ["hanoi", "hcmc"], "S01 đúng hai thành phố có dữ liệu");
    assert.deepEqual(rows.filter((r) => r.code === "S06").map((r) => [r.city, r.status]), [[null, "none"]], "S06 không dữ liệu → đúng một none");
  });
  test("AC-6 chiều đỏ: bỏ S01/hcmc → không sinh none", async (t) => {
    if (needDb(t)) return;
    const f = baseFixture();
    f.snapshots = f.snapshots.filter((s) => s.id !== "hcmc__s01b__1");
    const s01 = (await freshnessOf(f)).filter((r) => r.code === "S01");
    assert.deepEqual(s01.map((r) => [r.city, r.status]), [["hanoi", "fresh"]], "bỏ S01/hcmc thì S01 còn một hàng, không none cho hcmc");
  });
});

// ------------------------------------------------------------------ AC-7 --
/** Ca CLI: schema tạm đã commit để tiến trình con thấy; xoá ở cuối ca. */
async function withSchema(f, fn) {
  const schema = `freshness_test_${process.pid}_${++seq}`;
  await seed(client, schema, f);
  try {
    return await fn(schema);
  } finally {
    await client.query(`DROP SCHEMA "${schema}" CASCADE`);
  }
}
function cli(schema, args = [], env = {}) {
  return new Promise((resolve) => {
    const c = spawn(process.execPath, [CLI, "--schema", schema, "--now", NOW.toISOString(), ...args], {
      env: { ...process.env, WEBHOOK_URL: "", SAO_LUU_THU_MUC: SAO_LUU_RONG, NHIP_SONG_THU_MUC: NHIP_RONG, ...env },
    });
    let stdout = "";
    let stderr = "";
    c.stdout.on("data", (d) => { stdout += d; });
    c.stderr.on("data", (d) => { stderr += d; });
    c.on("close", (code) => resolve({ code, stdout, stderr }));
  });
}
const s05Stale = () => ageSnapshot(baseFixture(), "hanoi__s05agent__1", ago(97));

describe("AC-7 CLI", () => {
  test("AC-7 CLI mọi hàng fresh → thoát 0", async (t) => {
    if (needDb(t)) return;
    const r = await withSchema(baseFixture(), (s) => cli(s));
    assert.equal(r.code, 0, `CLI phải thoát 0 khi mọi ô tươi\n${r.stderr}`);
    assert.match(r.stdout, /freshness OK/);
  });
  test("AC-7 CLI S05 97 giờ → thoát 1, dòng ghi 97 giờ / SLO 96, --json cùng hàng ageHours 97 sloHours 96 stale", async (t) => {
    if (needDb(t)) return;
    const [txt, js] = await withSchema(s05Stale(), async (s) => [await cli(s), await cli(s, ["--json"])]);
    assert.equal(txt.code, 1, "CLI chữ phải thoát 1 khi S05 quá hạn");
    assert.equal(js.code, 1, "CLI --json phải thoát 1 khi S05 quá hạn");
    assert.ok(txt.stderr.split("\n").includes("S05/hanoi: quá hạn — 97 giờ (SLO 96 giờ)"), `dòng S05/hanoi phải mang tuổi/SLO của chính nó:\n${txt.stderr}`);
    const rows = JSON.parse(js.stdout);
    const s05 = rows.filter((r) => r.code === "S05" && r.city === "hanoi");
    assert.deepEqual(s05.map((r) => [r.ageHours, r.sloHours, r.status]), [[97, 96, "stale"]]);
    assert.deepEqual(Object.keys(rows[0]).sort(), ["ageHours", "city", "code", "last", "sloHours", "status"]);
  });
  test("AC-7 CLI none/no-slo → thoát 1", async (t) => {
    if (needDb(t)) return;
    const f = baseFixture();
    f.ads = [];
    f.registry.push({ code: "S07", status: "active", ids: ["canary-s07"] });
    const r = await withSchema(f, (s) => cli(s));
    assert.equal(r.code, 1, "CLI phải thoát 1 khi có none/no-slo");
    assert.match(r.stderr, /^S06: chưa có dữ liệu/m);
    assert.match(r.stderr, /^S07: nguồn active chưa khai SLO/m);
  });

  let bodies = [];
  let hook = null;
  before(async () => {
    hook = createServer((req, res) => {
      let b = "";
      req.on("data", (d) => { b += d; });
      req.on("end", () => { bodies.push(b); res.end("ok"); });
    });
    await new Promise((r) => hook.listen(0, "127.0.0.1", r));
  });
  after(() => hook?.close());
  const hookUrl = () => `http://127.0.0.1:${hook.address().port}/`;

  test("AC-7 webhook nhận đúng một body có S05/hanoi", async (t) => {
    if (needDb(t)) return;
    bodies = [];
    const r = await withSchema(s05Stale(), (s) => cli(s, [], { WEBHOOK_URL: hookUrl() }));
    assert.equal(r.code, 1);
    assert.equal(bodies.length, 1, `webhook phải nhận đúng một body, nhận ${bodies.length}`);
    assert.match(JSON.parse(bodies[0]).text, /S05\/hanoi: quá hạn/);
  });
  test("AC-7 chuỗi canh có trong registry, vắng trong stdout/stderr/--json/webhook", async (t) => {
    if (needDb(t)) return;
    bodies = [];
    const f = s05Stale();
    const { reg, txt, js } = await withSchema(f, async (s) => ({
      reg: (await client.query(`SELECT real_name, source_ids FROM "${s}".source_registry`)).rows,
      txt: await cli(s, [], { WEBHOOK_URL: hookUrl() }),
      js: await cli(s, ["--json"]),
    }));
    // đối chứng dương: chuỗi canh thật sự nằm trong registry mà CLI đọc
    assert.ok(reg.some((r) => r.real_name.startsWith(CANARY)), "registry fixture phải mang real_name canh");
    assert.ok(reg.some((r) => r.source_ids.includes(IDS.S05[0])), "registry fixture phải mang source_ids canh");
    const outputs = { stdout: txt.stdout + js.stdout, stderr: txt.stderr + js.stderr, webhook: bodies.join("\n") };
    assert.ok(outputs.webhook.length > 0, "webhook phải có body để kiểm");
    for (const [name, text] of Object.entries(outputs)) {
      assert.ok(!text.includes(CANARY), `${name} lộ real_name`);
      for (const id of ALL_IDS) assert.ok(!text.includes(id), `${name} lộ source_id ${id}`);
    }
  });
});

// ------------------------------------------------------------------ AC-8 --
test("AC-8 DB hiện tại (chẩn đoán, không chặn)", async (t) => {
  const run = (args) => new Promise((resolve) => {
    const c = spawn(process.execPath, [CLI, ...args], { env: { ...process.env, WEBHOOK_URL: "" } });
    let stdout = "";
    c.stdout.on("data", (d) => { stdout += d; });
    c.stderr.resume();
    c.on("close", (code) => resolve({ code, stdout }));
  });
  const [js, txt] = [await run(["--json"]), await run([])];
  let bad = "không đọc được --json";
  try {
    bad = JSON.parse(js.stdout).filter((r) => r.status !== "fresh")
      .map((r) => `${r.code}/${r.city ?? "—"} ${r.status} last=${r.last ?? "—"}`).join(", ") || "(không)";
  } catch { /* DB không tới → in nguyên trạng thái */ }
  t.diagnostic(`live: thoát json=${js.code} chữ=${txt.code} · lỗi: ${bad} · chấm lúc ${new Date().toISOString()}`);
});

// ═══ freshness-do-gio-thu-that-s03 (GT-…): tuổi tính theo GIỜ THU của snapshot, không theo giờ nạp ═══

const PIPE = path.join(HERE, "..", "pipeline");
const SCRATCH = mkdtempSync(path.join(realpathSync(tmpdir()), "freshness-gt-"));

// source_id của ống S06 mà importer thật lọc (tên thư mục, manifest.source, item.source — PL1 #90). Đây là
// mã ống đã có trong tên importer, không phải real_name; chỉ GT-AC-1 dùng, AC-7 vẫn đo bằng IDS canh.
const S06_PIPE = "chotot-ads";

/** Snapshot S06 đúng DATA-CONTRACT cho importer thật: tên `<city>__<ống>__<mốc>`, manifest + sha256 + items gzip. */
function chototSnapshot(ts, { city, finishedAt, listIds }) {
  const name = `${city}__${S06_PIPE}__${ts}`;
  const dir = path.join(SCRATCH, name);
  mkdirSync(dir, { recursive: true });
  const items = listIds.map((id) => ({
    source: S06_PIPE,   // importer lọc theo trường này
    payload: { list_id: id, region_v2: 13000, category: 0, type: "s" }, // mã vùng thật khác 0: bộ nạp 1411-23 coi region_v2 falsy là thiếu
    meta: { city },
    fetchedAt: finishedAt,
  }));
  const gz = gzipSync(Buffer.from(JSON.stringify(items)));
  writeFileSync(path.join(dir, "items-0001.json.gz"), gz);
  writeFileSync(path.join(dir, "manifest.json"), JSON.stringify({
    schemaVersion: 1, snapshotId: name, city, source: S06_PIPE, finishedAt,
    files: [{ name: "items-0001.json.gz", sha256: createHash("sha256").update(gz).digest("hex") }],
  }));
  return dir;
}
/** Chạy importer THẬT pipeline/import-chotot.mjs với search_path trỏ schema tạm. */
function importChotot(schema, dir) {
  const u = new URL(DB_URL);
  u.searchParams.set("options", `-c search_path=${schema}`);
  return new Promise((resolve) => {
    const c = spawn(process.execPath, [path.join(PIPE, "import-chotot.mjs"), dir], {
      cwd: PIPE, env: { ...process.env, DATABASE_URL: u.toString() },
    });
    let err = "";
    c.stderr.on("data", (d) => { err += d; });
    c.stdout.resume();
    c.on("close", (code) => resolve({ code, err }));
  });
}
const noS06 = () => {
  const f = baseFixture();
  f.snapshots = f.snapshots.filter((x) => !x.id.includes("s06"));
  f.ads = [];
  // importer thật ghi airbnb_snapshots.source = manifest.source — registry S06 phải mang đúng mã ống đó
  f.registry.find((r) => r.code === "S06").ids = [S06_PIPE];
  return f;
};

// mốc trong tên = finishedAt: ago(40) = 2026-10-21T20:00Z, ago(10) = 2026-10-23T02:00Z
describe("GT-AC-1 S06 importer thật", () => {
  test("GT-AC-1 importer thật nạp lại snapshot S06 cũ → stale, last = finishedAt", async (t) => {
    if (needDb(t)) return;
    const a = chototSnapshot("2026-10-21T200000", { city: "hcmc", finishedAt: ago(40), listIds: [9001, 9002] });
    const r = await withSchema(noS06(), async (schema) => {
      for (const run of [1, 2]) {
        const x = await importChotot(schema, a);
        assert.equal(x.code, 0, `import-chotot lượt ${run} phải thoát 0\n${x.err.slice(0, 800)}`);
      }
      const nap = (await client.query(`SELECT max(captured_at) AS m FROM "${schema}".stg_chotot_ads`)).rows[0].m;
      await client.query(`SET search_path TO "${schema}"`);
      try { return { nap, rows: await readFreshness(client, { now: NOW }) }; } finally { await client.query("RESET search_path"); }
    });
    // từ giu-captured-at (#87) importer ghi captured_at = finishedAt (giờ thu) — nạp lại không làm nó thành mới
    assert.ok(r.nap, "importer phải nạp được hàng vào stg_chotot_ads (null = snapshot bị bỏ qua)");
    assert.equal(new Date(r.nap).toISOString(), ago(40), `importer phải ghi captured_at = finishedAt (thấy ${r.nap})`);
    const s06 = one(r.rows, "S06", "hcmc");
    assert.equal(s06.status, "stale", "S06/hcmc: nạp lại snapshot thu 40 giờ trước phải báo quá hạn");
    assert.equal(s06.last, ago(40), "S06/hcmc: last phải là finishedAt của snapshot (giờ thu)");
  });
  test("GT-AC-1 đối chứng: importer thật nạp snapshot thu 10 giờ → fresh", async (t) => {
    if (needDb(t)) return;
    const a = chototSnapshot("2026-10-21T200000001", { city: "hcmc", finishedAt: ago(40), listIds: [9101] });
    const b = chototSnapshot("2026-10-23T020000", { city: "hcmc", finishedAt: ago(10), listIds: [9101] });
    const rows = await withSchema(noS06(), async (schema) => {
      for (const d of [a, b]) { const x = await importChotot(schema, d); assert.equal(x.code, 0, x.err.slice(0, 800)); }
      await client.query(`SET search_path TO "${schema}"`);
      try { return await readFreshness(client, { now: NOW }); } finally { await client.query("RESET search_path"); }
    });
    const s06 = one(rows, "S06", "hcmc");
    assert.equal(s06.status, "fresh", "S06/hcmc: snapshot thu 10 giờ phải tươi");
    assert.equal(s06.last, ago(10), "S06/hcmc: last = finishedAt snapshot mới");
  });
});

describe("GT-AC-2 S03/S05 nạp lại", () => {
  const reimported = (s03At, s05At) => {
    const f = baseFixture();
    f.snapshots.find((x) => x.id === "hanoi__s03agent__1").at = s03At;
    f.snapshots.find((x) => x.id === "hanoi__s05agent__1").at = s05At;
    for (const p of f.posts) if (p.id !== "p-mock") p.at = ago(1);   // giờ nạp mới — như upsert ghi now()
    return f;
  };
  test("GT-AC-2 S03/S05 nạp lại snapshot cũ → stale, last = collected_at", async (t) => {
    if (needDb(t)) return;
    const rows = await freshnessOf(reimported(ago(80), ago(97)));
    for (const [code, h] of [["S03", 80], ["S05", 97]]) {
      const r = one(rows, code, "hanoi");
      assert.equal(r.status, "stale", `${code}/hanoi: bài nạp lại 1 giờ nhưng snapshot thu ${h} giờ phải quá hạn`);
      assert.equal(r.last, ago(h), `${code}/hanoi: last = collected_at của snapshot`);
    }
  });
  test("GT-AC-2 đối chứng: snapshot thu trong SLO → fresh", async (t) => {
    if (needDb(t)) return;
    const rows = await freshnessOf(reimported(ago(70), ago(11)));
    assert.equal(one(rows, "S03", "hanoi").status, "fresh");
    assert.equal(one(rows, "S05", "hanoi").status, "fresh");
  });
});

describe("GT-AC-3 S03/S05 không kéo nhau", () => {
  const two = (s03At, s05At) => {
    const f = baseFixture();
    f.snapshots.find((x) => x.id === "hanoi__s03agent__1").at = s03At;
    f.snapshots.find((x) => x.id === "hanoi__s05agent__1").at = s05At;
    return f;
  };
  test("GT-AC-3 S03 cũ + S05 mới → S03 stale, S05 fresh", async (t) => {
    if (needDb(t)) return;
    const rows = await freshnessOf(two(ago(80), ago(1)));
    assert.equal(one(rows, "S03", "hanoi").status, "stale", "S05 mới không được làm S03 trông tươi");
    assert.equal(one(rows, "S05", "hanoi").status, "fresh");
  });
  test("GT-AC-3 chiều ngược: S03 mới + S05 cũ → S03 fresh, S05 stale", async (t) => {
    if (needDb(t)) return;
    const rows = await freshnessOf(two(ago(1), ago(97)));
    assert.equal(one(rows, "S03", "hanoi").status, "fresh");
    assert.equal(one(rows, "S05", "hanoi").status, "stale", "S03 mới không được làm S05 trông tươi");
  });
});

// Ma trận biên viết trước: 5 mã có SLO × {tuổi = SLO, SLO + 1}
const EDGE = [
  ["S01", "hanoi", (f, h) => { f.snapshots.find((x) => x.id === "hanoi__s01a__1").at = ago(400); f.snapshots.find((x) => x.id === "hanoi__s01b__1").at = ago(h); }],
  ["S02", "vn", (f, h) => { f.airdna[0].at = ago(h); }],
  ["S03", "hanoi", (f, h) => { f.snapshots.find((x) => x.id === "hanoi__s03agent__1").at = ago(h); f.snapshots.find((x) => x.id === "hanoi__s03mock__1").at = ago(400); }],
  ["S05", "hanoi", (f, h) => { f.snapshots.find((x) => x.id === "hanoi__s05agent__1").at = ago(h); }],
  ["S06", "hanoi", (f, h) => { f.snapshots.find((x) => x.id === "hanoi__s06__1").at = ago(h); }],
  ["S08", "vn", (f, h) => { f.snapshots.find((x) => x.id === "vn__s08__1").at = ago(h); }],
  ["S10", "vn", (f, h) => { f.snapshots.find((x) => x.id === "vn__s10__1").at = ago(h); }],
  ["S11", "vn", (f, h) => { f.snapshots.find((x) => x.id === "vn__s11__1").at = ago(h); }],
];
/** Ngưỡng biên của mã: một ngưỡng = SLO (nhịp 122); hai ngưỡng (HT48, S02) = nhịp + 12 giờ — một thị trường thì mới nhất =
 *  cũ nhất, ngưỡng nhịp là ngưỡng chặt hơn. Biên SLO vòng quay của S02 ở HT48-AC-3. */
const bien = (code) => (HAI_NGUONG.includes(code) ? HIEN[code].cadence_hours + 12 : SLO_HOURS[code]);
let edgeRan = 0;
describe("GT-AC-4 ma trận biên SLO", () => {
  for (const [code, city, set] of EDGE) {
    for (const [plus, want] of [[0, "fresh"], [1, "stale"]]) {
      test(`GT-AC-4 ${code} tuổi = SLO${plus ? "+1" : ""} → ${want}`, async (t) => {
        if (needDb(t)) return;
        const f = baseFixture();
        set(f, bien(code) + plus);
        const r = one(await freshnessOf(f), code, city);
        assert.equal(r.status, want, `${code}/${city}: tuổi ${bien(code) + plus} giờ (ngưỡng ${bien(code)}) phải ${want}`);
        edgeRan++;
      });
    }
  }
  test("GT-AC-4 ma trận biên đủ 16 ca", () => {
    assert.deepEqual(EDGE.map((e) => e[0]).sort(), Object.keys(PROBE_SLO).sort(), "ma trận phải phủ đúng mọi mã có SLO và câu đo riêng");
    assert.equal(edgeRan, 16, `chỉ ${edgeRan}/16 ca biên đã chạy tới cuối`);
  });
});

test("GT-AC-5 S01 hanoi fresh + hcmc stale cùng lúc, S04 completed quá hạn vẫn không đo", async (t) => {
  if (needDb(t)) return;
  const f = baseFixture();
  f.snapshots.find((x) => x.id === "hcmc__s01b__1").at = ago(24 * 9);
  const rows = await freshnessOf(f);
  assert.equal(one(rows, "S01", "hanoi").status, "fresh");
  assert.equal(one(rows, "S01", "hcmc").status, "stale", "S01/hcmc 9 ngày phải quá hạn độc lập với hanoi");
  assert.equal(rows.filter((r) => r.code === "S04").length, 0, "S04 completed (snapshot 200 ngày) không được đo");
});

// Ma trận viết trước mã → cột thời gian (giờ thu)
const TIME_MATRIX = {
  S01: "airbnb_snapshots.collected_at",
  S02: "airdna_markets.captured_at",
  S03: "airbnb_snapshots.collected_at",
  S05: "airbnb_snapshots.collected_at",
  S06: "airbnb_snapshots.collected_at",
  S08: "airbnb_snapshots.collected_at",
  S10: "airbnb_snapshots.collected_at",
  S11: "airbnb_snapshots.collected_at",
};
/** Cột mà SQL của probe thật sự lấy max — giải bí danh bảng từ FROM/JOIN. Trả danh sách lỗi có tên mã. */
function timeColumnProblems(probes, declared) {
  const out = [];
  for (const code of Object.keys(PROBE_SLO)) {
    const sql = probes[code]?.sql;
    if (!sql) { out.push(`${code}: không có probe`); continue; }
    const m = sql.match(/max\(\s*(?:(\w+)\.)?(\w+)\s*\)/);
    if (!m) { out.push(`${code}: SQL không có max(cột)`); continue; }
    const [, alias, col] = m;
    const table = alias
      ? sql.match(new RegExp(`(?:FROM|JOIN)\\s+(\\w+)\\s+${alias}\\b`))?.[1]
      : sql.match(/FROM\s+(\w+)/)?.[1];
    const got = `${table}.${col}`;
    if (got !== TIME_MATRIX[code]) out.push(`${code}: probe lấy max(${got}), ma trận đòi ${TIME_MATRIX[code]}`);
    if (declared[code] !== TIME_MATRIX[code]) out.push(`${code}: TIME_SOURCE khai ${declared[code]}, ma trận đòi ${TIME_MATRIX[code]}`);
  }
  return out;
}
describe("GT-AC-8 ma trận mã → cột thời gian", () => {
  test("GT-AC-8 TIME_SOURCE bằng ma trận viết trước, đủ mọi mã có SLO", () => {
    assert.deepEqual(TIME_SOURCE, TIME_MATRIX);
    assert.deepEqual(Object.keys(TIME_SOURCE).sort(), Object.keys(PROBE_SLO).sort());
  });
  test("GT-AC-8 SQL từng probe lấy max(đúng cột)", () => {
    assert.deepEqual(timeColumnProblems(PROBES, TIME_SOURCE), []);
  });
  test("GT-AC-8 bản sao đổi probe S06 về captured_at → bị bắt, nêu S06", async () => {
    const src = readFileSync(path.join(HERE, "lib", "freshness.mjs"), "utf8");
    const needle = "FROM stg_chotot_ads c JOIN airbnb_snapshots s";
    assert.ok(src.includes("SELECT s.city, max(s.collected_at) AS last\n          " + needle), "khuôn đột biến lệch mã nguồn probe S06");
    const mut = src.replace("SELECT s.city, max(s.collected_at) AS last\n          " + needle, "SELECT s.city, max(c.captured_at) AS last\n          " + needle);
    const f = path.join(SCRATCH, "freshness-mut.mjs");
    writeFileSync(f, mut);
    const m = await import(pathToFileURL(f).href);
    const p = timeColumnProblems(m.PROBES, m.TIME_SOURCE);
    assert.deepEqual(p, ["S06: probe lấy max(stg_chotot_ads.captured_at), ma trận đòi airbnb_snapshots.collected_at"]);
  });
});

test("GT-AC-6 DB hiện tại (chẩn đoán, không chặn)", async (t) => {
  const run = (args) => new Promise((resolve) => {
    const c = spawn(process.execPath, [CLI, ...args], { env: { ...process.env, WEBHOOK_URL: "" } });
    let stdout = "";
    c.stdout.on("data", (d) => { stdout += d; });
    c.stderr.resume();
    c.on("close", (code) => resolve({ code, stdout }));
  });
  const [js, txt] = [await run(["--json"]), await run([])];
  let bad = "không đọc được --json";
  try {
    bad = JSON.parse(js.stdout).filter((r) => r.status !== "fresh")
      .map((r) => `${r.code}/${r.city ?? "—"} ${r.status} last=${r.last ?? "—"}`).join(", ") || "(không)";
  } catch { /* DB không tới */ }
  const extra = [];
  if (client) {
    const { rows: reg } = await client.query(`SELECT code, source_ids FROM public.source_registry WHERE status='active'`);
    const ids = Object.fromEntries(reg.map((r) => [r.code, r.source_ids]));
    const others = (code) => reg.filter((r) => r.code !== code).flatMap((r) => r.source_ids);
    for (const code of ["S03", "S05"]) {
      const { rows: [r] } = await client.query(
        `SELECT max(p.captured_at) AS nap, max(s.collected_at) AS thu, count(*) FILTER (WHERE s.snapshot_id IS NULL)::int AS lech
         FROM public.stg_zalo_posts p LEFT JOIN public.airbnb_snapshots s USING (snapshot_id)
         WHERE p.agent_id = ANY($1) OR (s.source = ANY($1) AND (p.agent_id IS NULL OR NOT p.agent_id = ANY($2)))`,
        [ids[code] ?? [], others(code)]);
      extra.push(`${code} nạp=${r.nap?.toISOString?.() ?? "—"} thu=${r.thu?.toISOString?.() ?? "—"} lệch-snapshot=${r.lech}`);
    }
    const { rows: [c6] } = await client.query(
      `SELECT max(c.captured_at) AS nap, max(s.collected_at) AS thu, count(*) FILTER (WHERE s.snapshot_id IS NULL)::int AS lech
       FROM public.stg_chotot_ads c LEFT JOIN public.airbnb_snapshots s USING (snapshot_id)`);
    extra.push(`S06 nạp=${c6.nap?.toISOString?.() ?? "—"} thu=${c6.thu?.toISOString?.() ?? "—"} lệch-snapshot=${c6.lech}`);
  }
  t.diagnostic(`gt-live: thoát json=${js.code} chữ=${txt.code} · lỗi: ${bad} · ${extra.join(" · ")} · chấm lúc ${new Date().toISOString()}`);
});

describe("C12 sao lưu ngoài máy (sao-luu-ma-hoa-b2 AC-7)", () => {
  const thu = (tt, { xacNhan = true, hong = false } = {}) => {
    const d = mkdtempSync(path.join(tmpdir(), "c12-"));
    if (xacNhan) writeFileSync(path.join(d, "da-cat-khoa"), "x\n");
    if (tt) writeFileSync(path.join(d, "trang-thai.json"), hong ? "{\"ket_qua\": \"ok\", " : JSON.stringify(tt));
    return { d, tepTrangThai: path.join(d, "trang-thai.json"), tepXacNhan: path.join(d, "da-cat-khoa") };
  };
  const okCach = (h) => ({ ket_qua: "ok", lan_ok_cuoi: ago(h) });
  const doc = (x) => docTrangThaiSaoLuu({ tepTrangThai: x.tepTrangThai, tepXacNhan: x.tepXacNhan, now: NOW });
  test("C12 SLO là 36 giờ", () => assert.equal(SAO_LUU_SLO_GIO, 36, "C12: SLO"));
  test("C12a 35 giờ → ok", () => assert.deepEqual([doc(thu(okCach(35))).trangThai, doc(thu(okCach(35))).xau], ["ok", false], "C12a"));
  test("C12b 37 giờ → quá hạn, xấu", () => assert.deepEqual([doc(thu(okCach(37))).trangThai, doc(thu(okCach(37))).xau], ["qua-han", true], "C12b"));
  test("C12c lượt cuối lỗi → xấu dù bản tốt cuối còn mới", () => {
    const r = doc(thu({ ket_qua: "loi", buoc_loi: "backup", lan_ok_cuoi: ago(2) }));
    assert.deepEqual([r.trangThai, r.xau], ["loi", true], "C12c");
    assert.match(r.dong, /backup/, "C12c: dòng nêu bước lỗi");
  });
  test("C12d chưa có tệp, chưa bật → chua-bat, không xấu", () => {
    const r = doc(thu(null, { xacNhan: false }));
    assert.deepEqual([r.trangThai, r.xau], ["chua-bat", false], "C12d");
    assert.match(r.dong, /chưa bật/, "C12d: dòng");
  });
  test("C12e chưa có tệp mà đã bật → xấu", () => {
    const r = doc(thu(null));
    assert.deepEqual([r.trangThai, r.xau], ["chua-co-luot", true], "C12e");
    assert.match(r.dong, /đã bật mà chưa có lượt/, "C12e: dòng");
  });
  test("C12e2 tệp trạng thái hỏng → loi, xấu", () => assert.deepEqual([doc(thu({}, { hong: true })).trangThai, doc(thu({}, { hong: true })).xau], ["loi", true], "C12e2"));
  test("C12f lan_ok_cuoi ở tương lai (đồng hồ lùi) → ok, tuổi 0", () => {
    const r = doc(thu(okCach(-5)));
    assert.deepEqual([r.trangThai, r.tuoiGio, r.xau], ["ok", 0, false], "C12f");
  });
  test("C12 CLI: nguồn đều tươi, sao lưu 37 giờ → thoát 1, stderr nêu dòng sao lưu; 35 giờ → thoát 0", async (t) => {
    if (needDb(t)) return;
    const cu = thu(okCach(37));
    const moi = thu(okCach(35));
    const [r37, r35] = await withSchema(baseFixture(), async (s) => [await cli(s, [], { SAO_LUU_THU_MUC: cu.d }), await cli(s, [], { SAO_LUU_THU_MUC: moi.d })]);
    assert.equal(r37.code, 1, `C12 CLI 37h: mã\n${r37.stderr}`);
    assert.match(r37.stderr, /Sao lưu ngoài máy: quá hạn 36 giờ/, "C12 CLI 37h: stderr");
    assert.equal(r35.code, 0, `C12 CLI 35h: mã\n${r35.stderr}`);
    assert.match(r35.stdout, /Sao lưu ngoài máy: ok/, "C12 CLI 35h: stdout");
  });
});

// ======================================================================================================== NK1 ==
// so-nguon-kho-khai-bao AC-2/3/4: sổ ở AC-1 = sổ trước 122 (nhịp trống, S05 paused, S11, S16 active) rồi chạy CHÍNH migration
// 122 trong schema tạm; CLI (scripts/lib/freshness.mjs) và app (app/src/lib/freshness.ts, Node nạp thẳng TS) đọc cùng lược đồ.
const appFresh = await import(pathToFileURL(path.join(HERE, "..", "app", "src", "lib", "freshness.ts")).href);
const { doc122 } = await import("./lib/so-nguon-122.mjs");
const HAI_BAN = [["CLI", { readFreshness }], ["app", appFresh]];

function nkFixture() {
  const f = baseFixture();
  // Sổ trước 122: không nhịp (cadence null), S05 paused như máy thu, S16 active với source_ids riêng; S09, S17 do 122 chèn.
  f.registry = f.registry.map((r) => ({ ...r, cadence: null, slo: null, ...(r.code === "S05" ? { status: "paused", reason: "x" } : {}) }));
  f.registry.push({ code: "S16", status: "active", ids: ["canary-s16"], cadence: null, slo: null });
  f.snapshots.push(
    { id: "vn__s01__cu", city: "vn", source: IDS.S01[0], at: ago(24 * 30) },
    // S16: bản thu có source NGOÀI source_ids của S16, có dòng ở stg_s16_can_chi_tiet → vẫn tính (đo qua bảng nạp).
    { id: "vn__s16__1", city: "vn", source: "canary-s16-thu-khac", at: ago(30) },
    // Bẫy: bản thu mới hơn mang source S16 nhưng chỉ có dòng ở bảng NGOÀI stg_tables của S16 (stg_s08_inventory).
    { id: "vn__s16__bay", city: "vn", source: "canary-s16", at: ago(1) },
    { id: "vn__s09__1", city: "vn", source: "canary-s09-thu", at: ago(5) },
  );
  f.s08 = [...f.s08, { id: "s16bay", snap: "vn__s16__bay", at: ago(1) }];
  f.stgRows = { stg_s16_can_chi_tiet: ["vn__s16__1", "vn__s16__1"], stg_s09_item: ["vn__s09__1"] };
  return f;
}

/** Seed + migration 122 trong schema tạm (ROLLBACK), `sua(q)` chỉnh sổ sau áp; trả hàng của từng bản. */
async function nkOf(f, { sua, ban = HAI_BAN, spy } = {}) {
  const schema = `freshness_nk_${process.pid}_${++seq}`;
  await client.query("BEGIN");
  try {
    await seed(client, schema, f);
    await client.query(`SET LOCAL search_path TO "${schema}"`);
    await client.query(doc122());
    await client.query(doc140()); // HT48: sổ tới bản 140 (S02 24/192)
    if (sua) await sua((sql) => client.query(sql));
    const out = {};
    for (const [ten, mod] of ban) out[ten] = await mod.readFreshness(spy ? spy(client) : client, { now: NOW });
    return out;
  } finally {
    await client.query("ROLLBACK");
  }
}
const key = (r) => [r.code, r.city, r.ageHours, r.sloHours, r.status];

// Bảng mong đợi viết TRƯỚC cho nkFixture() sau 122: mã · thành phố · tuổi · nhịp · trạng thái.
const NK_MONG = [
  ["S01", "hanoi", 24, 192, "fresh"],
  ["S02", "vn", 2, 192, "fresh"], // HT48: hai ngưỡng — một thị trường 2 giờ, cặp hiện là cũ nhất/SLO
  ["S03", "hanoi", 1, 72, "fresh"],
  ["S06", "hanoi", 10, 36, "fresh"],
  ["S06", "hcmc", 10, 36, "fresh"],
  ["S08", "vn", 2, 192, "fresh"],
  ["S09", "vn", 5, 192, "fresh"],
  ["S10", "vn", 3, 192, "fresh"],
  ["S16", "vn", 30, 192, "fresh"],
];

async function napBanPha(ten, from, to) {
  const goc = readFileSync(path.join(HERE, "lib", "freshness.mjs"), "utf8");
  const pha = goc.replace(from, to);
  assert.notEqual(pha, goc, `bản phá ${ten}: khuôn không khớp mã nguồn`);
  const f = path.join(SCRATCH, `freshness-nk-${ten}.mjs`);
  writeFileSync(f, pha);
  return import(pathToFileURL(f).href);
}

/** Đổi nhịp S06 trong sổ thành 9 giờ: hàng S06/hanoi (10 giờ) phải stale với nhịp 9. Trả lỗi theo tên mã. */
async function doiNhipLoi(ban) {
  const kq = await nkOf(nkFixture(), { ban, sua: (q) => q("UPDATE source_registry SET cadence_hours = 9 WHERE code = 'S06'") });
  const out = [];
  for (const [ten, rows] of Object.entries(kq)) {
    const r = rows.find((x) => x.code === "S06" && x.city === "hanoi");
    if (!r || r.sloHours !== 9 || r.status !== "stale") out.push(`${ten} S06: không đổi theo cadence_hours (sloHours ${r?.sloHours})`);
  }
  return out;
}

/** S16 không được lấy tuổi từ bản thu chỉ có dòng ở bảng ngoài stg_tables. */
async function bangNgoaiLoi(ban) {
  const kq = await nkOf(nkFixture(), { ban });
  return Object.entries(kq).flatMap(([ten, rows]) => {
    const r = rows.find((x) => x.code === "S16");
    return r?.ageHours === 30 ? [] : [`${ten} S16: tuổi ${r?.ageHours} — tính cả bản thu chỉ có dòng ngoài stg_tables`];
  });
}

/** S01 measured_markets {hanoi}: không hàng hcmc, vn. */
async function thiTruongLoi(ban) {
  const kq = await nkOf(nkFixture(), { ban });
  return Object.entries(kq).flatMap(([ten, rows]) => {
    const c = rows.filter((x) => x.code === "S01").map((x) => x.city);
    return JSON.stringify(c) === JSON.stringify(["hanoi"]) ? [] : [`${ten} S01: thành phố ${c.join(",")}`];
  });
}

describe("NK-AC-2 nhịp đọc từ sổ", () => {
  test("NK-AC-2 bảng mong đợi từng hàng (S01 hanoi, S02, S03, S06, S08, S10) khớp CLI và app", async (t) => {
    if (needDb(t)) return;
    const kq = await nkOf(nkFixture());
    for (const [ten, rows] of Object.entries(kq)) {
      assert.deepEqual(rows.filter((r) => r.code !== "S04").map(key), NK_MONG, `${ten}: lệch bảng mong đợi`);
    }
    assert.deepEqual(kq.app, kq.CLI, "app và CLI phải ra cùng từng hàng");
  });
  test("NK-AC-2 S05, S11 paused không có hàng; đổi sang active thì có hàng (thông điệp gọi tên mã)", async (t) => {
    if (needDb(t)) return;
    const kq = await nkOf(nkFixture());
    for (const [ten, rows] of Object.entries(kq))
      for (const ma of ["S05", "S11"]) assert.equal(rows.filter((r) => r.code === ma).length, 0, `${ten}: ${ma} paused mà còn hàng`);
    const bat = await nkOf(nkFixture(), { sua: (q) => q("UPDATE source_registry SET status = 'active' WHERE code IN ('S05','S11')") });
    for (const [ten, rows] of Object.entries(bat)) {
      assert.deepEqual(rows.filter((r) => r.code === "S05").map(key), [["S05", "hanoi", 2, 96, "fresh"]], `${ten}: S05 bật lại phải có hàng`);
      assert.deepEqual(rows.filter((r) => r.code === "S11").map(key), [["S11", "vn", 4, 192, "fresh"]], `${ten}: S11 bật lại phải có hàng`);
    }
  });
  test("NK-AC-2 sửa cadence_hours một mã: CLI và app cùng đổi", async (t) => {
    if (needDb(t)) return;
    assert.deepEqual(await doiNhipLoi(HAI_BAN), []);
  });
  test("NK-AC-2 sổ thiếu cột: hai bản ném lỗi gọi tên migration 122", async (t) => {
    if (needDb(t)) return;
    const schema = `freshness_nk_${process.pid}_${++seq}`;
    await client.query("BEGIN");
    try {
      await seed(client, schema, baseFixture());
      await client.query(`ALTER TABLE "${schema}".source_registry DROP COLUMN cadence_hours`);
      await client.query(`SET LOCAL search_path TO "${schema}"`);
      for (const [ten, mod] of HAI_BAN) {
        await client.query("SAVEPOINT sp");
        await assert.rejects(mod.readFreshness(client, { now: NOW }), /source_registry chưa có cột cadence_hours — áp migration 122/, `${ten}`);
        await client.query("ROLLBACK TO SAVEPOINT sp");
      }
    } finally {
      await client.query("ROLLBACK");
    }
    // Client trả dòng sổ thiếu khoá (client giả, bộ đọc cũ) cũng ném, không rơi về số cũ.
    const gia = { query: async () => ({ rows: [{ code: "S01", source_ids: [] }] }) };
    for (const [ten, mod] of HAI_BAN) await assert.rejects(mod.readFreshness(gia), /áp migration 122/, `${ten} client thiếu khoá`);
  });
  test("chiều đỏ NK-AC-2: bản phá đọc hằng cũ thì ca đổi nhịp đỏ", async (t) => {
    if (needDb(t)) return;
    const pha = await napBanPha("hang-cu", "const sloHours = cadence ?? null;",
      "const sloHours = ({ S01: 192, S02: 840, S03: 72, S05: 96, S06: 36, S08: 192, S09: 192, S10: 192, S11: 192, S16: 192 })[code] ?? (cadence, null);");
    assert.deepEqual(await doiNhipLoi([["CLI", pha]]), ["CLI S06: không đổi theo cadence_hours (sloHours 36)"]);
  });
});

describe("NK-AC-3 nguồn kho đo qua bảng nạp", () => {
  test("NK-AC-3 S16 đo qua stg_tables: tuổi từ snapshot có dòng stg_s16_can_chi_tiet, source ngoài source_ids", async (t) => {
    if (needDb(t)) return;
    const kq = await nkOf(nkFixture());
    for (const [ten, rows] of Object.entries(kq)) {
      assert.deepEqual(rows.filter((r) => r.code === "S16").map(key), [["S16", "vn", 30, 192, "fresh"]], ten);
      assert.ok(!rows.some((r) => r.status === "no-slo"), `${ten}: còn hàng chưa khai SLO`);
      assert.ok(!rows.map(moTa).some((d) => /S16: nguồn active chưa khai SLO/.test(d)), `${ten}: còn dòng S16 chưa khai SLO`);
    }
  });
  test("NK-AC-3 S09 có hàng, tuổi từ stg_s09_item", async (t) => {
    if (needDb(t)) return;
    const kq = await nkOf(nkFixture());
    for (const [ten, rows] of Object.entries(kq))
      assert.deepEqual(rows.filter((r) => r.code === "S09").map(key), [["S09", "vn", 5, 192, "fresh"]], ten);
  });
  test("NK-AC-3 snapshot chỉ có dòng ở bảng ngoài stg_tables không được tính", async (t) => {
    if (needDb(t)) return;
    assert.deepEqual(await bangNgoaiLoi(HAI_BAN), []);
  });
  test("NK-AC-3 tên bảng sai khuôn hay không có thật: hàng chưa có dữ liệu kèm lý do, không chạy SQL mang tên đó", async (t) => {
    if (needDb(t)) return;
    const XAU = "stg_x; DROP TABLE airbnb_snapshots";
    const sqls = [];
    const spy = (c) => ({ query: (sql, v) => (sqls.push(sql), c.query(sql, v)) });
    const kq = await nkOf(nkFixture(), {
      spy,
      sua: (q) => q(`UPDATE source_registry SET stg_tables = CASE code WHEN 'S16' THEN ARRAY['${XAU.replaceAll("'", "''")}']
                                                                    WHEN 'S09' THEN ARRAY['stg_khong_co_that'] END
                      WHERE code IN ('S16','S09')`),
    });
    for (const [ten, rows] of Object.entries(kq)) {
      const s16 = rows.filter((r) => r.code === "S16");
      const s09 = rows.filter((r) => r.code === "S09");
      assert.deepEqual(s16.map((r) => [r.status, r.sloHours]), [["none", 192]], `${ten} S16`);
      assert.match(s16[0].reason ?? "", /sai khuôn tên/, `${ten} S16 lý do`);
      assert.deepEqual(s09.map((r) => [r.status, r.sloHours]), [["none", 192]], `${ten} S09`);
      assert.match(s09[0].reason ?? "", /không có/, `${ten} S09 lý do`);
      assert.match(moTa(s09[0]), /^S09: chưa có dữ liệu ở bảng nạp của nguồn — bảng nạp không có/, `${ten} chữ CLI nêu lý do`);
    }
    assert.ok(!sqls.some((q) => q.includes("DROP TABLE") || q.includes("stg_khong_co_that")), "có câu SQL mang tên bảng xấu");
  });
  test("chiều đỏ NK-AC-3: bỏ lọc stg_tables thì ca bảng ngoài đỏ", async (t) => {
    if (needDb(t)) return;
    const pha = await napBanPha("bo-loc-stg", "const u = tables.map((t) => `SELECT snapshot_id FROM ${t}`).join(\" UNION \");",
      "const u = `SELECT snapshot_id FROM airbnb_snapshots WHERE city = 'vn' AND source LIKE 'canary-s16%'`;");
    assert.deepEqual(await bangNgoaiLoi([["CLI", pha]]), ["CLI S16: tuổi 1 — tính cả bản thu chỉ có dòng ngoài stg_tables"]);
  });
});

describe("NK-AC-4 thị trường có lịch", () => {
  test("NK-AC-4 S01 measured_markets {hanoi}: chỉ hàng hanoi ở CLI và app", async (t) => {
    if (needDb(t)) return;
    assert.deepEqual(await thiTruongLoi(HAI_BAN), []);
  });
  test("NK-AC-4 measured_markets NULL: mọi thành phố có dữ liệu như trước", async (t) => {
    if (needDb(t)) return;
    const kq = await nkOf(nkFixture(), { sua: (q) => q("UPDATE source_registry SET measured_markets = NULL WHERE code = 'S01'") });
    for (const [ten, rows] of Object.entries(kq)) {
      assert.deepEqual(rows.filter((r) => r.code === "S01").map((r) => [r.city, r.status]),
        [["hanoi", "fresh"], ["hcmc", "fresh"], ["vn", "stale"]], `${ten}: S01 mọi thành phố có dữ liệu`);
      assert.deepEqual(rows.filter((r) => r.code === "S06").map((r) => r.city), ["hanoi", "hcmc"], `${ten}: S06 (NULL) giữ mọi thành phố`);
    }
  });
  test("chiều đỏ NK-AC-4: bỏ lọc thị trường thì hcmc, vn hiện lại", async (t) => {
    if (needDb(t)) return;
    const pha = await napBanPha("bo-loc-tt", ".filter((r) => !markets || markets.includes(r.city))", "");
    assert.deepEqual(await thiTruongLoi([["CLI", pha]]), ["CLI S01: thành phố hanoi,hcmc,vn"]);
  });
});

// ═══ HT48 slo-s02-tam-ngay-canh-bao-dem-dau: S02 hai ngưỡng — nhịp (mới nhất + 12 giờ ân hạn) và SLO (cũ nhất) ═══
/** Sổ chỉ có S02 (sau 140: nhịp 24 · SLO 192); `airdna` = [[tuổi mới nhất, tuổi cũ nhất]] hay danh sách tuổi tự do. */
function s02Fixture(tuoi) {
  return {
    registry: [{ code: "S02", status: "active", ids: IDS.S02 }],
    snapshots: [],
    airdna: tuoi.map((h, i) => ({ id: `m${i}`, country: "vn", at: h === null ? null : ago(h) })),
    posts: [],
    ads: [],
    s08: [],
  };
}
/** Hàng S02/vn của một bản (mặc định CLI) trên lược đồ cấy trong giao dịch ROLLBACK. */
async function s02Of(f, mod = { readFreshness }) {
  const schema = `freshness_ht48_${process.pid}_${++seq}`;
  await client.query("BEGIN");
  try {
    await seed(client, schema, f);
    await client.query(`SET LOCAL search_path TO "${schema}"`);
    return one(await mod.readFreshness(client, { now: NOW }), "S02", "vn");
  } finally {
    await client.query("ROLLBACK");
  }
}
const sau = (r) => [r.status, r.ageHours, r.sloHours, r.newestAgeHours, r.oldestAgeHours, r.cadenceHours];

// Ma trận nhịp viết trước: [ô, mới nhất, cũ nhất, mong đợi [status, ageHours, sloHours, newest, oldest, cadence], khuôn reason]
const NHIP_MT = [
  ["35", 35, 100, ["fresh", 100, 192, 35, 100, 24], null],
  ["36", 36, 100, ["fresh", 100, 192, 36, 100, 24], null],
  ["37", 37, 100, ["stale", 37, 36, 37, 100, 24], /^lỡ nhịp: thị trường mới nhất 37 giờ \(nhịp 24 \+ 12\)$/],
  ["cả hai đỏ", 37, 193, ["stale", 37, 36, 37, 193, 24], /^lỡ nhịp: thị trường mới nhất 37 giờ \(nhịp 24 \+ 12\); vòng quay cũ: thị trường cũ nhất 193 giờ \(SLO 192\)$/],
];
/** Lỗi của ma trận nhịp trên một bản — mỗi mục gọi tên ô. */
async function nhipLoi(mod) {
  const out = [];
  for (const [o, moi, cu, mong, re] of NHIP_MT) {
    const r = await s02Of(s02Fixture([moi, cu]), mod);
    if (JSON.stringify(sau(r)) !== JSON.stringify(mong)) out.push(`ô ${o}: ${JSON.stringify(sau(r))} thay vì ${JSON.stringify(mong)}`);
    if (re ? !re.test(r.reason ?? "") : "reason" in r) out.push(`ô ${o}: reason «${r.reason ?? ""}»`);
  }
  return out;
}
// Ma trận SLO vòng quay viết trước: mới nhất 2 giờ, cũ nhất 191/192/193.
const VQ_MT = [
  ["191", 191, ["fresh", 191, 192, 2, 191, 24]],
  ["192", 192, ["fresh", 192, 192, 2, 192, 24]],
  ["193", 193, ["stale", 193, 192, 2, 193, 24]],
];
async function vongQuayLoi(mod) {
  const out = [];
  for (const [o, cu, mong] of VQ_MT) {
    const r = await s02Of(s02Fixture([2, cu]), mod);
    if (JSON.stringify(sau(r)) !== JSON.stringify(mong))
      out.push(`ô ${o}: ${JSON.stringify(sau(r))} thay vì ${JSON.stringify(mong)} (oldestAgeHours ${r.oldestAgeHours})`);
    if (o === "193" && !/^vòng quay cũ: thị trường cũ nhất 193 giờ \(SLO 192\)$/.test(r.reason ?? "")) out.push(`ô ${o}: reason «${r.reason ?? ""}»`);
  }
  return out;
}

describe("HT48-AC-2 nhịp S02", () => {
  test("HT48-AC-2 nhịp S02: 35/36 fresh, 37 lỡ nhịp, cả hai đỏ — ma trận viết trước", async (t) => {
    if (needDb(t)) return;
    assert.deepEqual(await nhipLoi({ readFreshness }), []);
  });
  test("HT48-AC-2 một thị trường: mới nhất = cũ nhất, một hàng", async (t) => {
    if (needDb(t)) return;
    const r = await s02Of(s02Fixture([10]));
    assert.deepEqual(sau(r), ["fresh", 10, 192, 10, 10, 24]);
  });
  test("HT48-AC-2 chiều đỏ: bỏ ân hạn thì ô 35 đỏ", async (t) => {
    if (needDb(t)) return;
    const pha = await napBanPha("bo-an-han", "export const AN_HAN_GIO = 12;", "export const AN_HAN_GIO = 0;");
    const loi = await nhipLoi(pha);
    assert.ok(loi.some((x) => x.startsWith("ô 35:") && x.includes('"stale"')), `ân hạn 0 (ngưỡng 24) phải làm ô 35 đỏ: ${loi.join(" | ")}`);
  });
});

describe("HT48-AC-3 SLO vòng quay S02", () => {
  test("HT48-AC-3 SLO vòng quay S02: 191/192 fresh, 193 quá hạn, describe đúng câu", async (t) => {
    if (needDb(t)) return;
    assert.deepEqual(await vongQuayLoi({ readFreshness }), []);
    assert.equal(moTa(await s02Of(s02Fixture([2, 193]))), "S02/vn: quá hạn — 193 giờ (SLO 192 giờ)");
  });
  test("HT48-AC-3 thị trường captured_at NULL không thành cũ nhất", async (t) => {
    if (needDb(t)) return;
    assert.deepEqual(sau(await s02Of(s02Fixture([2, 191, null]))), ["fresh", 191, 192, 2, 191, 24]);
  });
  test("HT48-AC-3 chiều đỏ: câu đo chỉ max() thì ô 193 đỏ, thông điệp nêu oldestAgeHours", async (t) => {
    if (needDb(t)) return;
    const pha = await napBanPha("chi-max", ", min(captured_at) AS first", "");
    const loi = await vongQuayLoi(pha);
    assert.ok(loi.some((x) => x.startsWith("ô 193:") && x.includes("oldestAgeHours 2")), `câu đo chỉ max() phải bị bắt ở ô 193: ${loi.join(" | ")}`);
  });
});

// AC-4: bản NGAY TRƯỚC HT48 (cha của commit gộp #642) làm thước cho mọi mã một ngưỡng. Sha cố định: merge-base sau khi HT48 vào
// main là chính bản mới, phép so thành so với chính nó.
const SHA_TRUOC_HT48 = "e3c375bc752c366723d049c58f5af2adea17023a";
const MA_MOT_NGUONG = ["S01", "S03", "S06", "S08", "S09", "S10", "S16"];
async function banTruoc() {
  const { execFileSync } = await import("node:child_process");
  const git = (...a) => execFileSync("git", a, { cwd: HERE, encoding: "utf8" }).trim();
  const ma = git("show", `${SHA_TRUOC_HT48}:scripts/lib/freshness.mjs`);
  assert.ok(!ma.includes("slo_hours"), "bản làm thước đã mang slo_hours — không phải bản trước HT48");
  const f = path.join(SCRATCH, `freshness-truoc-${SHA_TRUOC_HT48.slice(0, 8)}.mjs`);
  writeFileSync(f, ma);
  return import(pathToFileURL(f).href);
}
/** So từng hàng của mã một ngưỡng giữa bản trước vòng và bản mới; mỗi mục lệch gọi tên mã. */
async function motNguongLoi(sua, { truoc, moi = { readFreshness } } = {}) {
  const kq = await nkOf(nkFixture(), { ban: [["truoc", truoc ?? (await banTruoc())], ["moi", moi]], sua });
  const out = [];
  for (const ma of MA_MOT_NGUONG) {
    const a = kq.truoc.filter((r) => r.code === ma);
    const b = kq.moi.filter((r) => r.code === ma);
    if (JSON.stringify(a) !== JSON.stringify(b)) out.push(`${ma}: bản mới khác bản trước vòng`);
    if (b.some((r) => "cadenceHours" in r || "oldestAgeHours" in r)) out.push(`${ma}: mang khoá của mã hai ngưỡng`);
  }
  if (!kq.moi.some((r) => MA_MOT_NGUONG.includes(r.code))) out.push("không có hàng mã một ngưỡng nào để so");
  return out;
}
describe("HT48-AC-4 mã một ngưỡng", () => {
  test("HT48-AC-4 mã một ngưỡng: bản mới bằng bản merge-base từng hàng", async (t) => {
    if (needDb(t)) return;
    assert.deepEqual(await motNguongLoi(), []);
  });
  test("HT48-AC-4 chiều đỏ: S06 slo_hours = 1 thì lệch, ca nêu S06", async (t) => {
    if (needDb(t)) return;
    const loi = await motNguongLoi((q) => q("UPDATE source_registry SET slo_hours = 1 WHERE code = 'S06'"));
    assert.deepEqual(loi.map((x) => x.split(":")[0]), ["S06", "S06"], loi.join(" | "));
    // Dựng lại lỗi cũ: thước là chính bản mới (merge-base sau khi HT48 vào main) thì mất mục so «khác bản trước vòng».
    const lapLai = await motNguongLoi((q) => q("UPDATE source_registry SET slo_hours = 1 WHERE code = 'S06'"), { truoc: { readFreshness } });
    assert.deepEqual(lapLai, ["S06: mang khoá của mã hai ngưỡng"], "thước bằng chính bản mới không được ra đủ hai mục");
  });
});

// Bản mới đổi tuổi của mã một ngưỡng thì ca «bằng bản trước vòng» phải bắt.
describe("HT48-AC-4 đối chứng bản mới hỏng", () => {
  test("HT48-AC-4 chiều đỏ: bản mới đổi tuổi S06 thì ca nêu S06", async (t) => {
    if (needDb(t)) return;
    const moi = { readFreshness: async (...a) => (await readFreshness(...a)).map((r) => (r.code === "S06" ? { ...r, ageHours: r.ageHours + 1 } : r)) };
    assert.deepEqual(await motNguongLoi(undefined, { moi }), ["S06: bản mới khác bản trước vòng"]);
  });
});

describe("HT48-AC-6 sổ thiếu cột", () => {
  test("HT48-AC-6 thiếu slo_hours (42703 và dòng thiếu khoá) → lỗi nêu migration 140, hai bản", async (t) => {
    if (needDb(t)) return;
    const schema = `freshness_ht48_${process.pid}_${++seq}`;
    await client.query("BEGIN");
    try {
      await seed(client, schema, baseFixture());
      await client.query(`ALTER TABLE "${schema}".source_registry DROP COLUMN slo_hours`);
      await client.query(`SET LOCAL search_path TO "${schema}"`);
      for (const [ten, mod] of HAI_BAN) {
        await client.query("SAVEPOINT sp");
        await assert.rejects(mod.readFreshness(client, { now: NOW }), { message: "source_registry chưa có cột slo_hours — áp migration 140" }, `${ten} 42703`);
        await client.query("ROLLBACK TO SAVEPOINT sp");
      }
    } finally {
      await client.query("ROLLBACK");
    }
    const gia = { query: async () => ({ rows: [{ code: "S02", source_ids: [], cadence_hours: 24, stg_tables: [], measured_markets: null }] }) };
    for (const [ten, mod] of HAI_BAN)
      await assert.rejects(mod.readFreshness(gia), { message: "source_registry chưa có cột slo_hours — áp migration 140" }, `${ten} dòng thiếu khoá`);
  });
  test("HT48-AC-6 thiếu cadence_hours vẫn ra lỗi 122", async () => {
    // Dòng thiếu cả khoá 122 lẫn slo_hours: lỗi 122 thắng (xét trước) — hai ca tách nhau.
    const gia = { query: async () => ({ rows: [{ code: "S01", source_ids: [] }] }) };
    for (const [ten, mod] of HAI_BAN)
      await assert.rejects(mod.readFreshness(gia), { message: "source_registry chưa có cột cadence_hours — áp migration 122" }, ten);
  });
});

// HT48-AC-7: CLI thật trên sổ chỉ có S02 — dòng lỡ nhịp, --json, webhook, chuỗi canh.
describe("HT48-AC-7 CLI S02 lỡ nhịp", () => {
  let bodies = [];
  let hook = null;
  before(async () => {
    hook = createServer((req, res) => {
      let b = "";
      req.on("data", (d) => { b += d; });
      req.on("end", () => { bodies.push(b); res.end("ok"); });
    });
    await new Promise((r) => hook.listen(0, "127.0.0.1", r));
  });
  after(() => hook?.close());
  const url = () => `http://127.0.0.1:${hook.address().port}/`;
  const DONG = "S02/vn: quá hạn — lỡ nhịp: thị trường mới nhất 37 giờ (nhịp 24 + 12)";

  test("HT48-AC-7 CLI thật S02 37 giờ: thoát 1, dòng lỡ nhịp, --json stale cùng reason, webhook một body, chuỗi canh vắng", async (t) => {
    if (needDb(t)) return;
    bodies = [];
    const { reg, txt, js } = await withSchema(s02Fixture([37, 100]), async (s) => ({
      reg: (await client.query(`SELECT real_name, source_ids FROM "${s}".source_registry`)).rows,
      txt: await cli(s, [], { WEBHOOK_URL: url() }),
      js: await cli(s, ["--json"]),
    }));
    assert.equal(txt.code, 1, `CLI chữ phải thoát 1 khi S02 lỡ nhịp\n${txt.stderr}`);
    assert.equal(js.code, 1, "CLI --json phải thoát 1");
    assert.ok(txt.stderr.split("\n").includes(DONG), `stderr thiếu dòng lỡ nhịp:\n${txt.stderr}`);
    const s02 = JSON.parse(js.stdout).filter((r) => r.code === "S02" && r.city === "vn");
    assert.deepEqual(s02.map((r) => [r.status, r.ageHours, r.sloHours]), [["stale", 37, 36]]);
    assert.equal(`S02/vn: quá hạn — ${s02[0].reason}`, DONG, "--json mang cùng lý do với dòng chữ");
    assert.equal(bodies.length, 1, `webhook phải nhận đúng một body, nhận ${bodies.length}`);
    assert.ok(JSON.parse(bodies[0]).text.split("\n").includes(DONG), "body webhook thiếu dòng lỡ nhịp");
    assert.ok(reg.some((r) => r.real_name.startsWith(CANARY)) && reg.some((r) => r.source_ids.includes(IDS.S02[0])), "sổ phải mang chuỗi canh");
    const ra = { stdout: txt.stdout + js.stdout, stderr: txt.stderr + js.stderr, webhook: bodies.join("\n") };
    for (const [ten, text] of Object.entries(ra)) {
      assert.ok(!text.includes(CANARY), `${ten} lộ real_name`);
      assert.ok(!text.includes(IDS.S02[0]), `${ten} lộ source_id`);
    }
  });
  test("HT48-AC-7 chiều đỏ: 36 giờ thoát 0, webhook không nhận", async (t) => {
    if (needDb(t)) return;
    bodies = [];
    const r = await withSchema(s02Fixture([36, 100]), (s) => cli(s, [], { WEBHOOK_URL: url() }));
    assert.equal(r.code, 0, `S02 36 giờ còn trong ân hạn, CLI phải thoát 0\n${r.stderr}`);
    assert.equal(bodies.length, 0, "webhook không được nhận gì khi mọi ô tươi");
  });
});

// HT48-AC-10 (gom ý PR #528): không tới DB → dòng lỗi có mã và từng lỗi con, không dòng trống.
const { moTaLoi } = await import("./check-freshness.mjs");
function cliUrl(url, cli = CLI) {
  return new Promise((resolve) => {
    const c = spawn(process.execPath, [cli], { env: { ...process.env, DATABASE_URL: url, WEBHOOK_URL: "", SAO_LUU_THU_MUC: SAO_LUU_RONG, NHIP_SONG_THU_MUC: NHIP_RONG } });
    let stderr = "";
    c.stdout.resume();
    c.stderr.on("data", (d) => { stderr += d; });
    c.on("close", (code) => resolve({ code, stderr }));
  });
}
async function congTrong() {
  const { createServer: tao } = await import("node:net");
  const s = tao();
  await new Promise((r) => s.listen(0, "127.0.0.1", r));
  const p = s.address().port;
  await new Promise((r) => s.close(r));
  return p;
}
/** Lỗi của hàm in lỗi trên AggregateError message rỗng — mỗi mục nêu điều thiếu. */
function loiConLoi(fn) {
  const e1 = Object.assign(new Error("connect ECONNREFUSED ::1:5433"), { code: "ECONNREFUSED" });
  const e2 = Object.assign(new Error("connect ECONNREFUSED 127.0.0.1:5433"), { code: "ECONNREFUSED" });
  const dong = fn(Object.assign(new AggregateError([e1, e2], ""), { code: "ECONNREFUSED" }));
  const out = [];
  if (dong[0] !== "check-freshness: không chạy được — ECONNREFUSED") out.push(`dòng đầu «${dong[0]}»`);
  for (const e of [e1, e2]) if (!dong.some((l) => l.trim() === e.message)) out.push(`thiếu lỗi con «${e.message}»`);
  if (dong.some((l) => !l.trim())) out.push("có dòng trống");
  return out;
}
/** Lỗi của stderr CLI khi tới localhost (lỗi gộp ::1 + 127.0.0.1): rỗng = dòng đầu đúng và CÓ ít nhất một lỗi con đúng khuôn. */
function cliLoiConLoi(stderr) {
  const gd = stderr.split("\n").filter(Boolean);
  const out = [];
  if (!/^check-freshness: không chạy được — ECONNREFUSED$/.test(gd[0] ?? "")) out.push(`dòng đầu «${gd[0] ?? ""}»`);
  const con = gd.slice(1);
  if (con.length < 1) out.push("không có lỗi con nào");
  for (const l of con) if (!/^ {2}connect ECONNREFUSED /.test(l)) out.push(`lỗi con sai khuôn «${l}»`);
  return out;
}
describe("HT48-AC-10 không tới DB", () => {
  test("HT48-AC-10 không tới DB: thoát 1, dòng «check-freshness: không chạy được — <mã>» và từng lỗi con, không dòng trống", async () => {
    const cong = await congTrong();
    const r = await cliUrl(`postgres://x:x@127.0.0.1:${cong}/x`);
    assert.equal(r.code, 1);
    const dong = r.stderr.split("\n").filter((l, i, a) => i < a.length - 1 || l !== "");
    assert.match(dong[0], /^check-freshness: không chạy được — ECONNREFUSED$/, r.stderr);
    assert.ok(dong.every((l) => l.trim()), `stderr có dòng trống:\n${r.stderr}`);
    // localhost (::1 và 127.0.0.1) → lỗi gộp: mỗi lỗi con một dòng
    const g = await cliUrl(`postgres://x:x@localhost:${cong}/x`);
    assert.equal(g.code, 1);
    // Ghim: ít nhất một lỗi con — stderr chỉ có dòng đầu thì đỏ (vòng 1 HT48: vòng lặp trên mảng rỗng vẫn qua).
    assert.deepEqual(cliLoiConLoi(g.stderr), [], g.stderr);
    assert.deepEqual(loiConLoi(moTaLoi), []);
  });
  test("HT48-AC-10 chiều đỏ: bỏ in lỗi con thì ca đỏ, nêu «lỗi con»", async () => {
    const src = readFileSync(CLI, "utf8");
    const vong = 'Array.isArray(e?.errors) ? e.errors.map((x) => `  ${x?.message || x?.code || String(x)}`) : []';
    assert.ok(src.includes(vong), "khuôn phá lệch mã nguồn");
    const pha = src.replace(vong, "[]")
      .replace('"./lib/freshness.mjs"', JSON.stringify(pathToFileURL(path.join(HERE, "lib", "freshness.mjs")).href))
      .replace('"./lib/sao-luu-ngoai-may.mjs"', JSON.stringify(pathToFileURL(path.join(HERE, "lib", "sao-luu-ngoai-may.mjs")).href))
      .replace('"./lib/nhip-song.mjs"', JSON.stringify(pathToFileURL(path.join(HERE, "lib", "nhip-song.mjs")).href))
      .replace('"./lib/canh-bao/doc-nguon.mjs"', JSON.stringify(pathToFileURL(path.join(HERE, "lib", "canh-bao", "doc-nguon.mjs")).href)) // HT27
      .replace('new URL("../app/package.json", import.meta.url)', `new URL(${JSON.stringify(pathToFileURL(path.join(HERE, "..", "app", "package.json")).href)})`);
    assert.ok(!pha.includes('new URL("../app/package.json", import.meta.url)'), "khuôn nạp pg lệch mã nguồn");
    const f = path.join(SCRATCH, "check-freshness-bo-loi-con.mjs");
    writeFileSync(f, pha);
    const loi = loiConLoi((await import(pathToFileURL(f).href)).moTaLoi);
    assert.ok(loi.length === 2 && loi.every((x) => x.includes("lỗi con")), `bản phá phải bị bắt ở lỗi con: ${loi.join(" | ")}`);
    // Chiều đỏ ở bề mặt CLI: chạy THẬT bản phá tới localhost → stderr chỉ còn dòng đầu, phép kiểm CLI phải đỏ.
    const cong = await congTrong();
    const g = await cliUrl(`postgres://x:x@localhost:${cong}/x`, f);
    assert.equal(g.code, 1, g.stderr);
    assert.deepEqual(cliLoiConLoi(g.stderr), ["không có lỗi con nào"], g.stderr);
  });
});

// ═══ NK5 thuoc-s09-s07-nguon-kho: migration 149 — sổ nguồn khớp bản thu (S09 bảng danh bạ, source_ids suy từ bản thu, S07 đang thu) ═══
const TEP_149 = path.join(HERE, "..", "db", "migrations", "149_source_registry_khop_ban_thu.sql");
/** Toàn văn migration 149. */
const doc149 = () => readFileSync(TEP_149, "utf8");
/** Bản chép 149 có `from` thay bằng `to` — khuôn không khớp thì ném (ca đỏ không được qua vì khuôn lệch). */
function pha149(from, to) {
  const goc = doc149();
  const pha = goc.replace(from, to);
  assert.notEqual(pha, goc, "bản phá 149: khuôn không khớp tệp");
  return pha;
}
const NK5_MA = ["S07", "S09", "S16"];
const BAM_SO = "SELECT md5(string_agg(r::text, '|' ORDER BY r.code)) AS h FROM source_registry r";

/** Sổ trước 149 như máy thu (sau 122, 140): S07 nháp; S09 chỉ bảng item, bản thu cũ 428 giờ; S09 danh bạ 103 giờ; S16 như NK1.
 *  Nguồn cấy: canary-s09-thu (item), canary-s09-danh (danh bạ), canary-s16-thu-khac (S16), canary-s07 (S07), canary-bay (chỉ ở
 *  bảng S08 — ngoài stg_tables của mọi mã NK5), canary-chung (dòng ở bảng S09 và S16). Bản thu source NULL: cột NOT NULL (003)
 *  nên không cấy được; 149 vẫn lọc NULL phòng hờ. */
function nk5Fixture({ s07Tuoi = 47 } = {}) {
  const f = nkFixture();
  f.registry.push({ code: "S07", status: "draft", ids: ["canary-s07-cu"], cadence: null, slo: null });
  f.snapshots.find((x) => x.id === "vn__s09__1").at = ago(428);
  f.snapshots.push(
    { id: "vn__s09__danh", city: "vn", source: "canary-s09-danh", at: ago(103) },
    { id: "vn__s07__1", city: "vn", source: "canary-s07", at: ago(s07Tuoi) },
    { id: "vn__bay__1", city: "vn", source: "canary-bay", at: ago(3) },
    { id: "vn__chung__1", city: "vn", source: "canary-chung", at: ago(500) },
  );
  f.s08 = [...f.s08, { id: "s08bay", snap: "vn__bay__1", at: ago(3) }];
  f.stgRows = {
    stg_s16_can_chi_tiet: ["vn__s16__1", "vn__s16__1", "vn__chung__1"],
    stg_s09_item: ["vn__s09__1", "vn__chung__1"],
    stg_s09_danh_ba: ["vn__s09__danh"],
    stg_s07_project_card: ["vn__s07__1"],
  };
  return f;
}

/** Seed → 122 → 140 → `truocSua` → 149 (`lan` lần, bỏ khi `truoc`) → `sua`; trả hàng của từng bản, sổ sau áp, băm theo lần áp, NOTICE. */
async function nk5Of(f, { truoc = false, sql149 = doc149(), lan = 1, truocSua, sua, ban = HAI_BAN } = {}) {
  const schema = `freshness_nk5_${process.pid}_${++seq}`;
  const notices = [];
  const nghe = (n) => notices.push(n.message);
  await client.query("BEGIN");
  client.on("notice", nghe);
  try {
    await seed(client, schema, f);
    await client.query(`SET LOCAL search_path TO "${schema}"`);
    await client.query(doc122());
    await client.query(doc140());
    if (truocSua) await truocSua((sql) => client.query(sql));
    const soTruoc = (await client.query("SELECT * FROM source_registry ORDER BY code")).rows;
    const bam = [];
    if (!truoc)
      for (let i = 0; i < lan; i++) {
        await client.query(sql149);
        bam.push((await client.query(BAM_SO)).rows[0].h);
      }
    if (sua) await sua((sql) => client.query(sql));
    const so = (await client.query("SELECT * FROM source_registry ORDER BY code")).rows;
    const out = {};
    for (const [ten, mod] of ban) out[ten] = await mod.readFreshness(client, { now: NOW });
    return { out, so, soTruoc, bam, notices };
  } finally {
    client.off("notice", nghe);
    await client.query("ROLLBACK");
  }
}
const dongSo = (so, ma) => so.find((r) => r.code === ma);

/** Lỗi AC-1 của một bản 149 (áp hai lần): S09 bảng đúng thứ tự không lặp, lần hai không đổi ô nào, mã khác giữ nguyên. */
async function ac1Loi(sql149) {
  const { so, soTruoc, bam } = await nk5Of(nk5Fixture(), { sql149, lan: 2 });
  const loi = [];
  const bang = dongSo(so, "S09").stg_tables;
  if (new Set(bang).size !== bang.length) loi.push(`S09 stg_tables lặp: ${bang.length} phần tử, ${new Set(bang).size} khác nhau`);
  else if (JSON.stringify(bang) !== JSON.stringify(["stg_s09_item", "stg_s09_danh_ba"])) loi.push(`S09 stg_tables sai: ${bang.join(",")}`);
  if (bam[0] !== bam[1]) loi.push("áp lần hai đổi sổ");
  for (const r of soTruoc.filter((x) => !NK5_MA.includes(x.code)))
    if (JSON.stringify(dongSo(so, r.code)) !== JSON.stringify(r)) loi.push(`${r.code} đổi sau áp`);
  return loi;
}

/** Các nguồn của S07/S09/S16 mà sổ ghi ở hơn một mã (đếm trên MỌI mã của sổ); mỗi phần tử là danh sách mã, không giá trị. */
function nguonHaiMa(so) {
  const cua = [...new Set(so.filter((r) => NK5_MA.includes(r.code)).flatMap((r) => r.source_ids ?? []))];
  return cua.map((x) => so.filter((r) => (r.source_ids ?? []).includes(x)).map((r) => r.code)).filter((m) => m.length > 1);
}

/** Lỗi AC-3 của một bản 149: chỉ mã và số đếm, không giá trị id. */
async function ac3Loi(sql149) {
  const { so, soTruoc } = await nk5Of(nk5Fixture(), { sql149 });
  // Mong viết trước: id cũ ∪ nguồn cấy của chính bảng nạp; canary-bay, canary-chung, NULL không vào mã nào.
  const THEM = { S07: ["canary-s07"], S09: ["canary-s09-danh", "canary-s09-thu"], S16: ["canary-s16-thu-khac"] };
  const loi = [];
  for (const ma of NK5_MA) {
    const cu = dongSo(soTruoc, ma).source_ids;
    const moi = dongSo(so, ma).source_ids;
    const mong = [...cu, ...THEM[ma]];
    const thieu = mong.filter((x) => !moi.includes(x)).length;
    const la = moi.filter((x) => !mong.includes(x)).length;
    if (thieu || la || moi.length !== new Set(moi).size || moi.includes(null))
      loi.push(`${ma}: thiếu ${thieu}, thừa ${la}, ${moi.length} id (${new Set(moi).size} khác nhau)`);
  }
  const hai = nguonHaiMa(so);
  if (hai.length) loi.push(`${hai.length} nguồn ở hai mã: ${[...new Set(hai.flat())].join(", ")}`);
  for (const r of soTruoc.filter((x) => !NK5_MA.includes(x.code)))
    if (JSON.stringify(dongSo(so, r.code).source_ids) !== JSON.stringify(r.source_ids)) loi.push(`${r.code}: source_ids đổi`);
  return loi;
}

/** AC-4a: mọi chuỗi nháy đơn ngoài chú thích; trả các chuỗi ngoài danh sách cho phép. */
function chuoiLa(sql) {
  const CHO = /^(S\d\d|stg_[a-z0-9_]+|source_registry|airbnb_snapshots|draft|active)$/;
  const khongChuThich = sql.split("\n").map((l) => l.replace(/--.*$/, "")).join("\n");
  return [...khongChuThich.matchAll(/'([^']*)'/g)].map((m) => m[1]).filter((x) => !CHO.test(x));
}
/** AC-4b: số dòng (từ 1) của toàn văn chứa một giá trị sổ/snapshot (không phân biệt hoa thường). Tên bảng cho phép bỏ trước khi so
 *  (tên bảng là lược đồ công khai, không phải tên nguồn); giá trị dưới 4 ký tự bỏ (khớp vô nghĩa). Không trả giá trị. */
function dongMangGiaTri(sql, giaTri) {
  const gt = [...new Set(giaTri.filter((x) => typeof x === "string" && x.trim().length >= 4).map((x) => x.toLowerCase()))];
  return sql.split("\n").flatMap((l, i) => {
    const s = l.toLowerCase().replace(/\b(stg_[a-z0-9_]+|source_registry|airbnb_snapshots)\b/g, " ");
    return gt.some((v) => s.includes(v)) ? [i + 1] : [];
  });
}
async function giaTriSo() {
  const { rows } = await client.query(`
    SELECT real_name AS v FROM public.source_registry WHERE real_name IS NOT NULL
    UNION SELECT unnest(source_ids) FROM public.source_registry
    UNION SELECT DISTINCT source FROM public.airbnb_snapshots WHERE source IS NOT NULL`);
  return rows.map((r) => r.v);
}

describe("NK5-AC-1 S09 khai bảng danh bạ", () => {
  test("NK5-AC-1 S09 stg_tables thêm stg_s09_danh_ba, áp lần hai không đổi ô nào, mã khác giữ nguyên", async (t) => {
    if (needDb(t)) return;
    assert.deepEqual(await ac1Loi(doc149()), []);
  });
  test("chiều đỏ NK5-AC-1: bỏ điều kiện chưa có bảng thì áp hai lần lặp", async (t) => {
    if (needDb(t)) return;
    const loi = await ac1Loi(pha149("     AND NOT ('stg_s09_danh_ba' = ANY (stg_tables));", "     ;"));
    assert.ok(loi.some((x) => x.includes("lặp")), `bản phá phải bị bắt ở «lặp»: ${loi.join(" | ")}`);
  });
});

describe("NK5-AC-2 S09 tuổi theo bản thu mới nhất", () => {
  test("NK5-AC-2 S09/vn tuổi 103 fresh sau 149, 428 stale trước 149 — CLI và app", async (t) => {
    if (needDb(t)) return;
    const truoc = await nk5Of(nk5Fixture(), { truoc: true });
    const sau = await nk5Of(nk5Fixture());
    for (const [ten] of HAI_BAN) {
      assert.deepEqual(truoc.out[ten].filter((r) => r.code === "S09").map(key), [["S09", "vn", 428, 192, "stale"]], `${ten} trước 149`);
      assert.deepEqual(sau.out[ten].filter((r) => r.code === "S09").map(key), [["S09", "vn", 103, 192, "fresh"]], `${ten} sau 149`);
    }
  });
});

describe("NK5-AC-3 source_ids khớp bản thu", () => {
  test("NK5-AC-3 source_ids cộng nguồn bản thu của chính bảng nạp, giữ id cũ, không lặp, mã khác không đổi", async (t) => {
    if (needDb(t)) return;
    assert.deepEqual(await ac3Loi(doc149()), []);
  });
  test("NK5-AC-3 nguồn có ở bảng nạp của hai mã không được cộng, NOTICE chỉ nêu mã", async (t) => {
    if (needDb(t)) return;
    const { so, notices } = await nk5Of(nk5Fixture());
    for (const ma of NK5_MA) assert.ok(!dongSo(so, ma).source_ids.includes("canary-chung"), `${ma} nhận nguồn dùng chung`);
    const nk5 = notices.filter((n) => n.startsWith("NK5:"));
    assert.equal(nk5.length, 1, `cần đúng một NOTICE NK5, thấy ${nk5.length}`);
    assert.match(nk5[0], /^NK5: nguồn dùng chung ở S09, S16 — bỏ qua 1$/);
  });
  for (const [o, cay] of [
    ["source_ids của S08", "UPDATE source_registry SET source_ids = source_ids || 'canary-s09-danh'::text WHERE code = 'S08'"],
    ["bảng nạp của S10", "UPDATE source_registry SET stg_tables = ARRAY['stg_s09_danh_ba'] WHERE code = 'S10'"],
  ])
    test(`NK5-AC-3 mã ngoài ba mã đã có nguồn (${o}) thì S09 không nhận`, async (t) => {
      if (needDb(t)) return;
      const { so, notices } = await nk5Of(nk5Fixture(), { truocSua: (q) => q(cay) });
      assert.ok(dongSo(so, "S09").source_ids.includes("canary-s09-thu"), "đối chứng: nguồn không trùng vẫn được cộng");
      assert.ok(!dongSo(so, "S09").source_ids.includes("canary-s09-danh"), "S09 nhận nguồn của mã khác");
      assert.deepEqual(nguonHaiMa(so), []);
      assert.ok(notices.some((n) => n === `NK5: nguồn dùng chung ở ${o.includes("S08") ? "S08, S09" : "S09, S10"} — bỏ qua 1`), notices.filter((n) => n.startsWith("NK5:")).join(" | "));
    });
  test("chiều đỏ NK5-AC-3: bỏ lọc stg_tables thì ca gọi S16 và số đếm", async (t) => {
    if (needDb(t)) return;
    const loi = await ac3Loi(pha149(" AND EXISTS (SELECT 1 FROM $q$ || quote_ident(bang) || $q$ t WHERE t.snapshot_id = s.snapshot_id)$q$", "$q$"));
    assert.ok(loi.some((x) => /^S16: thiếu \d+, thừa \d+/.test(x)), `bản phá phải bị bắt ở S16: ${loi.join(" | ")}`);
    assert.ok(!loi.some((x) => x.includes("canary")), "thông điệp mang giá trị id");
  });
  test("chiều đỏ NK5-AC-3: bỏ chặn dùng chung thì ca gọi hai mã", async (t) => {
    if (needDb(t)) return;
    const loi = await ac3Loi(pha149("  DELETE FROM nk5_nguon n\n   WHERE n.source IN (SELECT source FROM nk5_giu GROUP BY source HAVING count(DISTINCT code) > 1);", ""));
    assert.ok(loi.some((x) => /^1 nguồn ở hai mã: S09, S16$/.test(x)), `bản phá phải bị bắt ở «hai mã»: ${loi.join(" | ")}`);
    assert.ok(!loi.some((x) => x.includes("canary")), "thông điệp mang giá trị id");
  });
});

describe("NK5-AC-4 149 không mang tên nguồn", () => {
  test("NK5-AC-4 149 chỉ có chuỗi trong danh sách cho phép", () => {
    assert.deepEqual(chuoiLa(doc149()), []);
  });
  test("chiều đỏ NK5-AC-4: cấy chuỗi lạ thì ca gọi tên chuỗi", () => {
    assert.deepEqual(chuoiLa(pha149("WHERE code = 'S09'", "WHERE code = 'lạ'")), ["lạ"]);
  });
  test("NK5-AC-4 toàn văn 149 (kể cả chú thích) không chứa giá trị nào của sổ", async (t) => {
    if (needDb(t)) return;
    const gt = await giaTriSo();
    assert.ok(gt.length > 0, "DB lượt không có giá trị sổ nào để so");
    assert.deepEqual(dongMangGiaTri(doc149(), gt), [], "149 mang giá trị của sổ ở các dòng trên");
  });
  test("chiều đỏ NK5-AC-4: chú thích mang một giá trị sổ thì ca gọi số dòng, không in giá trị", async (t) => {
    if (needDb(t)) return;
    const gt = (await giaTriSo()).filter((x) => x.trim().length >= 4);
    assert.ok(gt.length > 0, "DB lượt không có giá trị sổ nào để cấy");
    const sql = `-- ${gt[0]}\n${doc149()}`;
    const dong = dongMangGiaTri(sql, gt);
    assert.deepEqual(dong, [1]);
    assert.ok(!JSON.stringify(dong).toLowerCase().includes(gt[0].toLowerCase()), "kết quả mang giá trị");
  });
});

describe("NK5-AC-5 S07 vào đo, nhịp 48", () => {
  test("NK5-AC-5 S07 active nhịp 48: 47 giờ fresh, 49 giờ stale kèm dòng CLI, trước 149 không có hàng — CLI và app", async (t) => {
    if (needDb(t)) return;
    const truoc = await nk5Of(nk5Fixture(), { truoc: true });
    const o47 = await nk5Of(nk5Fixture({ s07Tuoi: 47 }));
    const o49 = await nk5Of(nk5Fixture({ s07Tuoi: 49 }));
    assert.deepEqual([dongSo(o47.so, "S07").status, dongSo(o47.so, "S07").cadence_hours], ["active", 48]);
    for (const [ten] of HAI_BAN) {
      assert.equal(truoc.out[ten].filter((r) => r.code === "S07").length, 0, `${ten}: trước 149 có hàng S07`);
      assert.deepEqual(o47.out[ten].filter((r) => r.code === "S07").map(key), [["S07", "vn", 47, 48, "fresh"]], `${ten} 47 giờ`);
      const r49 = o49.out[ten].filter((r) => r.code === "S07");
      assert.deepEqual(r49.map(key), [["S07", "vn", 49, 48, "stale"]], `${ten} 49 giờ`);
      assert.equal(moTa(r49[0]), "S07/vn: quá hạn — 49 giờ (SLO 48 giờ)", `${ten} dòng CLI`);
    }
  });
});

describe("NK5-AC-6 chặn đúng chỗ", () => {
  test("NK5-AC-6 S07 paused hay active giữ nguyên trạng thái, lý do, nhịp", async (t) => {
    if (needDb(t)) return;
    const giu = await nk5Of(nk5Fixture(), { truocSua: (q) => q("UPDATE source_registry SET cadence_hours = 72 WHERE code = 'S07'") });
    assert.deepEqual([dongSo(giu.so, "S07").status, dongSo(giu.so, "S07").cadence_hours], ["active", 72], "nháp đã có nhịp thì giữ nhịp");
    for (const [o, sql] of [
      ["paused", "UPDATE source_registry SET status = 'paused', reason = 'x', cadence_hours = NULL WHERE code = 'S07'"],
      ["active 72", "UPDATE source_registry SET status = 'active', reason = NULL, cadence_hours = 72 WHERE code = 'S07'"],
    ]) {
      const { so, soTruoc } = await nk5Of(nk5Fixture(), { truocSua: (q) => q(sql) });
      const chon = (r) => [r.status, r.reason, r.cadence_hours];
      assert.deepEqual(chon(dongSo(so, "S07")), chon(dongSo(soTruoc, "S07")), `ô ${o}`);
    }
  });
  test("NK5-AC-6 lược đồ không có source_registry: 149 không lỗi, không tạo bảng", async (t) => {
    if (needDb(t)) return;
    const schema = `freshness_nk5_rong_${process.pid}_${++seq}`;
    await client.query("BEGIN");
    try {
      await client.query(`CREATE SCHEMA "${schema}"`);
      await client.query(`SET LOCAL search_path TO "${schema}"`);
      await client.query(doc149());
      const { rows } = await client.query("SELECT count(*)::int AS n FROM pg_tables WHERE schemaname = $1", [schema]);
      assert.equal(rows[0].n, 0);
    } finally {
      await client.query("ROLLBACK");
    }
  });
});

/** Thân ca AC-7 với một bản 149; trả lý do bỏ qua khi DB không có bản thu S09, lỗi thì ném. */
async function ac7(sql149) {
    const coBang = async (b) => (await client.query("SELECT to_regclass($1) IS NOT NULL AS c", [`public.${b}`])).rows[0].c;
    const s09Bang = [];
    for (const b of ["stg_s09_item", "stg_s09_danh_ba"]) if (await coBang(b)) s09Bang.push(b);
    const coS09 = s09Bang.length
      ? (await client.query(`SELECT EXISTS (SELECT 1 FROM public.airbnb_snapshots s WHERE ${s09Bang
          .map((b) => `EXISTS (SELECT 1 FROM public.${b} t WHERE t.snapshot_id = s.snapshot_id)`).join(" OR ")}) AS c`)).rows[0].c
      : false;
    if (!coS09) return "NK5-AC-7: DB không có bản thu S09";

    const now = new Date();
    const tuoi = async (bangs) => {
      const co = [];
      for (const b of bangs) if (await coBang(b)) co.push(b);
      if (!co.length) return null;
      const { rows } = await client.query(`SELECT max(s.collected_at) AS m FROM public.airbnb_snapshots s WHERE ${co
        .map((b) => `EXISTS (SELECT 1 FROM public.${b} t WHERE t.snapshot_id = s.snapshot_id)`).join(" OR ")}`);
      return rows[0].m ? Math.floor((now.getTime() - new Date(rows[0].m).getTime()) / 3.6e6) : null;
    };
    const s09Truoc = await tuoi(["stg_s09_item"]);
    const s09Sau = await tuoi(["stg_s09_item", "stg_s09_danh_ba"]);
    const s07Sau = await tuoi(["stg_s07_project", "stg_s07_project_card", "stg_s07_sitemap_url"]);
    const bamPublic = async () => (await client.query(BAM_SO.replace("FROM source_registry", "FROM public.source_registry"))).rows[0].h;
    const bamTruoc = await bamPublic();

    const schema = `freshness_nk5_that_${process.pid}_${++seq}`;
    await client.query("BEGIN");
    try {
      await client.query(`CREATE SCHEMA "${schema}"`);
      await client.query(`CREATE TABLE "${schema}".source_registry AS SELECT * FROM public.source_registry`);
      await client.query(`SET LOCAL search_path TO "${schema}", public`);
      // Dựng lại sổ TRƯỚC 149 trên bản chép — máy thu đã áp 149 thì ca vẫn đo đúng lượt áp.
      await client.query("UPDATE source_registry SET stg_tables = array_remove(stg_tables, 'stg_s09_danh_ba') WHERE code = 'S09'");
      await client.query("UPDATE source_registry SET status = 'draft', cadence_hours = NULL WHERE code = 'S07'");
      const doc = async () => Object.fromEntries(await Promise.all(HAI_BAN.map(async ([ten, mod]) => [ten, await mod.readFreshness(client, { now })])));
      const truoc = await doc();
      await client.query(sql149);
      // Đo TRƯỚC ROLLBACK: sau ROLLBACK vết ghi nhầm đã mất.
      assert.equal(await bamPublic(), bamTruoc, "sổ public bị ghi");
      const so = (await client.query(`SELECT code, status, cadence_hours, source_ids, stg_tables FROM "${schema}".source_registry`)).rows;
      const sau = await doc();
      for (const [ten] of HAI_BAN) {
        const s09t = truoc[ten].filter((r) => r.code === "S09" && r.city === "vn");
        if (s09Truoc !== null) assert.deepEqual(s09t.map((r) => r.ageHours), [s09Truoc], `${ten}: S09 trước áp lệch đo độc lập trên bảng item`);
        const s09 = sau[ten].filter((r) => r.code === "S09" && r.city === "vn");
        assert.equal(s09.length, 1, `${ten}: S09/vn sau áp có ${s09.length} hàng`);
        assert.equal(s09[0].ageHours, s09Sau, `${ten}: S09 sau áp lệch đo độc lập trên hai bảng`);
        assert.equal(s09[0].status, s09[0].ageHours <= s09[0].sloHours ? "fresh" : "stale", `${ten}: S09 trạng thái lệch quan hệ`);
        const s07So = so.find((r) => r.code === "S07");
        assert.ok(s07So, `${ten}: sổ không có dòng S07`);
        assert.deepEqual([s07So.status, s07So.cadence_hours], ["active", 48], `${ten}: S07 sau áp phải đang thu, nhịp 48`);
        if (s07Sau !== null) {
          const s07 = sau[ten].filter((r) => r.code === "S07" && r.city === "vn");
          assert.equal(s07.length, 1, `${ten}: S07/vn có ${s07.length} hàng`);
          assert.deepEqual([s07[0].ageHours, s07[0].sloHours], [s07Sau, 48], `${ten}: S07 lệch đo độc lập`);
          assert.equal(s07[0].status, s07[0].ageHours <= s07[0].sloHours ? "fresh" : "stale", `${ten}: S07 trạng thái lệch quan hệ`);
        }
        const khac = (rows) => JSON.stringify(rows.filter((r) => !NK5_MA.includes(r.code)));
        assert.equal(khac(sau[ten]), khac(truoc[ten]), `${ten}: hàng mã khác đổi sau áp`);
      }
      // source_ids: mọi nguồn trên bản thu có dòng ở bảng nạp của mã nằm trong source_ids đúng mã; không nguồn nào ở hai mã.
      const loi = [];
      for (const ma of NK5_MA) {
        const r = so.find((x) => x.code === ma);
        if (!r) continue;
        const co = [];
        for (const b of r.stg_tables ?? []) if (await coBang(b)) co.push(b);
        const nguon = co.length
          ? (await client.query(`SELECT DISTINCT s.source FROM public.airbnb_snapshots s WHERE s.source IS NOT NULL AND (${co
              .map((b) => `EXISTS (SELECT 1 FROM public.${b} t WHERE t.snapshot_id = s.snapshot_id)`).join(" OR ")})`)).rows.map((x) => x.source)
          : [];
        const ngoai = nguon.filter((x) => !(r.source_ids ?? []).includes(x)).length;
        if (ngoai) loi.push(`${ma}: ${ngoai}/${nguon.length} nguồn bản thu ngoài source_ids`);
      }
      const hai = nguonHaiMa(so);
      if (hai.length) loi.push(`${hai.length} nguồn ở hai mã: ${[...new Set(hai.flat())].join(", ")}`);
      assert.deepEqual(loi, []);
    } finally {
      await client.query("ROLLBACK");
    }
  return null;
}
describe("NK5-AC-7 dữ liệu thật", () => {
  test("NK5-AC-7 dữ liệu thật: sổ chép áp 149 khớp đo độc lập trên bản thu thật, public không bị ghi", async (t) => {
    if (needDb(t)) return;
    const boQua = await ac7(doc149());
    if (boQua) t.skip(boQua);
  });
  test("chiều đỏ NK5-AC-7: bản 149 ghi nhầm vào public thì ca gọi «sổ public bị ghi»", async (t) => {
    if (needDb(t)) return;
    let boQua = null;
    const chay = async () => { boQua = await ac7(`${doc149()}\nUPDATE public.source_registry SET label_vi = label_vi || ' x' WHERE code = 'S09';`); if (boQua) throw new Error("bỏ qua"); };
    await assert.rejects(chay, /sổ public bị ghi|bỏ qua/);
    if (boQua) t.skip(boQua);
  });
  test("chiều đỏ NK5-AC-7: bản 149 không đưa S07 vào thu thì ca gọi S07", async (t) => {
    if (needDb(t)) return;
    let boQua = null;
    const chay = async () => { boQua = await ac7(pha149("     AND status = 'draft';", "     AND status = 'paused';")); if (boQua) throw new Error("bỏ qua"); };
    await assert.rejects(chay, /S07 sau áp phải đang thu|bỏ qua/);
    if (boQua) t.skip(boQua);
  });
});

// ======================================================================================================== FR1 ==
// do-s10-tren-stg: S10 đo trên bản thu có dòng ở bảng căn (stg_s10_stock), không đo mức bản thu. Ca ở mức ngoài cùng, hai bản
// (CLI, app) cùng lược đồ tạm. Hàm «…Loi» trả danh sách chỗ lệch có tên bản và mã: rỗng là đạt, chiều đỏ đòi đúng danh sách.

/** Bản NGAY TRƯỚC FR1. Sha cố định, cùng lẽ với SHA_TRUOC_HT48. */
const SHA_TRUOC_FR1 = "9b7f744026098022e17cccffd4243b8a5c52ac5e";
async function banTruocFr1() {
  const { execFileSync } = await import("node:child_process");
  const ma = execFileSync("git", ["show", `${SHA_TRUOC_FR1}:scripts/lib/freshness.mjs`], { cwd: HERE, encoding: "utf8" });
  assert.ok(!ma.includes("stg_s10_stock"), "bản làm thước đã nhắc stg_s10_stock — không phải bản trước FR1");
  const f = path.join(SCRATCH, "freshness-truoc-fr1.mjs");
  writeFileSync(f, ma);
  return import(pathToFileURL(f).href);
}
/** Đọc độ tươi của từng bản trên lược đồ cấy từ `f`, trong giao dịch ROLLBACK. */
async function fr1Of(f, ban = HAI_BAN) {
  const schema = `freshness_fr1_${process.pid}_${++seq}`;
  await client.query("BEGIN");
  try {
    await seed(client, schema, f);
    await client.query(`SET LOCAL search_path TO "${schema}"`);
    const out = {};
    for (const [ten, mod] of ban) out[ten] = await mod.readFreshness(client, { now: NOW });
    return out;
  } finally {
    await client.query("ROLLBACK");
  }
}
/** Mẫu S10 dựng lại từ đầu, nguồn khác giữ nguyên «tươi». `thu`: [giờ trước, có căn?, có tên dự án?] của từng bản thu S10. */
function fr1Fixture(thu, { stg } = {}) {
  const f = baseFixture();
  f.snapshots = f.snapshots.filter((s) => s.source !== IDS.S10[0]);
  f.s10 = [];
  f.s10DuAn = [];
  thu.forEach(([h, can, ten], i) => {
    const id = `vn__s10__fr1_${i}`;
    f.snapshots.push({ id, city: "vn", source: IDS.S10[0], at: ago(h) });
    if (can) f.s10.push({ id: String(9100 + i), snap: id });
    if (ten) f.s10DuAn.push({ id: "1", snap: id });
  });
  if (stg) f.registry.find((r) => r.code === "S10").stg = stg;
  return f;
}
const hangS10 = (rows) => rows.filter((r) => r.code === "S10").map((r) => [r.city, r.ageHours, r.status]);
/** Chạy bảng ô viết trước [tên ô, mẫu, hàng S10 mong đợi]; mỗi chỗ lệch một dòng «<bản> <ô>: S10 …». */
async function fr1Loi(o, ban = HAI_BAN) {
  const out = [];
  for (const [ten, f, mong] of o) {
    for (const [b, rows] of Object.entries(await fr1Of(f, ban))) {
      const co = JSON.stringify(hangS10(rows));
      if (co !== JSON.stringify(mong)) out.push(`${b} ${ten}: S10 ${co}`);
    }
  }
  return out;
}

const FR1_AC1 = () => [
  ["ô 193", fr1Fixture([[193, true], [1, false]]), [["vn", 193, "stale"]]],
  ["ô 168", fr1Fixture([[168, true], [1, false]]), [["vn", 168, "fresh"]]],
];
test("FR1-AC-1 lượt 0 căn không làm mới tuổi: 193 giờ stale, 168 giờ fresh — CLI và app", async (t) => {
  if (needDb(t)) return;
  assert.deepEqual(await fr1Loi(FR1_AC1()), []);
  for (const [ten, rows] of Object.entries(await fr1Of(FR1_AC1()[0][1])))
    assert.equal(moTa(one(rows, "S10", "vn")), "S10/vn: quá hạn — 193 giờ (SLO 192 giờ)", ten);
});
test("chiều đỏ FR1-AC-1: bản trước vòng ra fresh 1 giờ ở cả hai ô", async (t) => {
  if (needDb(t)) return;
  assert.deepEqual(await fr1Loi(FR1_AC1(), [["truoc", await banTruocFr1()]]),
    ['truoc ô 193: S10 [["vn",1,"fresh"]]', 'truoc ô 168: S10 [["vn",1,"fresh"]]']);
});

/** Dòng gọi tên mã trong stderr của lệnh thật (dòng thước khác không mở đầu bằng mã). */
const dongMa = (stderr) => stderr.split("\n").filter((l) => /^S\d{2}\b/.test(l));
const KHONG_CLOUD_SYNC = { CLOUD_SYNC_LOG: path.join(NHIP_RONG, "khong-co.log") };
test("FR1-AC-2 bản thu mới, bảng căn rỗng: S10 none, lệnh thoát 1", async (t) => {
  if (needDb(t)) return;
  const f = fr1Fixture([[1, false]]);
  assert.deepEqual(await fr1Loi([["rỗng", f, [[null, null, "none"]]]]), []);
  await withSchema(f, async (schema) => {
    const chu = await cli(schema, [], KHONG_CLOUD_SYNC);
    assert.deepEqual([chu.code, dongMa(chu.stderr)], [1, ["S10: chưa có dữ liệu ở bảng nạp của nguồn"]], chu.stderr);
    const js = await cli(schema, ["--json"], KHONG_CLOUD_SYNC);
    assert.deepEqual([js.code, hangS10(JSON.parse(js.stdout))], [1, [[null, null, "none"]]]);
  });
});
test("đối chứng FR1-AC-2: thêm một dòng căn thì cùng lệnh thoát 0", async (t) => {
  if (needDb(t)) return;
  await withSchema(fr1Fixture([[1, true]]), async (schema) => {
    const chu = await cli(schema, [], KHONG_CLOUD_SYNC);
    assert.deepEqual([chu.code, dongMa(chu.stderr)], [0, []], chu.stderr);
  });
});
test("chiều đỏ FR1-AC-2: bản trước vòng ra S10 fresh trên cùng dữ liệu", async (t) => {
  if (needDb(t)) return;
  assert.deepEqual(await fr1Loi([["rỗng", fr1Fixture([[1, false]]), [[null, null, "none"]]]], [["truoc", await banTruocFr1()]]),
    ['truoc rỗng: S10 [["vn",1,"fresh"]]']);
});

/** Hai bảng nạp của S10 đọc từ chính tệp migration 122 — sổ mẫu khai đúng như máy thu. */
function stgS10Cua122() {
  const m = doc122().match(/\('S10', '\{([^}]+)\}'::text\[\]\)/);
  assert.ok(m, "không thấy dòng stg_tables của S10 trong migration 122");
  return m[1].split(",");
}
const FR1_AC3 = () => {
  const stg = stgS10Cua122();
  assert.deepEqual(stg, ["stg_s10_project", "stg_s10_stock"], "migration 122 khai S10 khác hai bảng đã biết");
  return [
    ["chỉ tên", fr1Fixture([[1, false, true]], { stg }), [[null, null, "none"]]],
    ["chỉ tên + cũ có căn", fr1Fixture([[193, true, true], [1, false, true]], { stg }), [["vn", 193, "stale"]]],
  ];
};
test("FR1-AC-3 bản thu chỉ có tên dự án không tính: none, và stale 193 giờ khi có bản thu cũ có căn — CLI và app", async (t) => {
  if (needDb(t)) return;
  assert.deepEqual(await fr1Loi(FR1_AC3()), []);
});
test("chiều đỏ FR1-AC-3: bản phá bỏ câu riêng của S10 để đo theo stg_tables thì S10 ra fresh", async (t) => {
  if (needDb(t)) return;
  const pha = await napBanPha("s10-theo-so", /\n  S10: \{\n[\s\S]*?\n  \},/, "");
  assert.ok(!("S10" in pha.PROBES), "bản phá phải mất câu riêng của S10");
  assert.deepEqual(await fr1Loi(FR1_AC3(), [["CLI", pha]]),
    ['CLI chỉ tên: S10 [["vn",1,"fresh"]]', 'CLI chỉ tên + cũ có căn: S10 [["vn",1,"fresh"]]']);
});

// Tên ống S10 mà bộ nạp thật nhận (ALLOWLIST của import-airbnb.mjs) — cùng lẽ với S06_PIPE.
const S10_PIPE = "s10-bang-hang";
/** Bản thu S10 đúng DATA-CONTRACT cho bộ nạp thật: một dự án có tên, `coCan` = trang trả về có một dòng căn hay không. */
function s10Snapshot(ts, { finishedAt, coCan }) {
  const name = `vn__${S10_PIPE}__${ts}`;
  const dir = path.join(SCRATCH, name);
  mkdirSync(dir, { recursive: true });
  const items = [{
    source: S10_PIPE, sourceId: "p1-bt177", kind: "stock_table", fetchedAt: finishedAt,
    payload: { html: coCan ? '<tr class="p_row"><td data-url="/x?stock_id=9201">A-01</td></tr>' : "", cond: {} },
    meta: { request: { project_id: "1", block_type: "177", price_max: "999", area_max: "999" }, duAn: "Dự án thử", projectLabel: "Dự án thử" },
  }];
  const gz = gzipSync(Buffer.from(JSON.stringify(items)));
  writeFileSync(path.join(dir, "items-0001.json.gz"), gz);
  writeFileSync(path.join(dir, "manifest.json"), JSON.stringify({
    schemaVersion: 11, snapshotId: name, city: "vn", source: S10_PIPE, finishedAt,
    files: [{ name: "items-0001.json.gz", sha256: createHash("sha256").update(gz).digest("hex") }],
  }));
  return { name, dir };
}
/** Chạy bộ nạp THẬT pipeline/import-airbnb.mjs với search_path trỏ schema tạm. */
function importS10(schema, dir) {
  const u = new URL(DB_URL);
  u.searchParams.set("options", `-c search_path=${schema}`);
  return new Promise((resolve) => {
    const c = spawn(process.execPath, [path.join(PIPE, "import-airbnb.mjs"), dir], { cwd: PIPE, env: { ...process.env, DATABASE_URL: u.toString() } });
    let ra = "";
    c.stdout.on("data", (d) => { ra += d; });
    c.stderr.on("data", (d) => { ra += d; });
    c.on("close", (code) => resolve({ code, ra }));
  });
}
test("FR1-AC-3 qua bộ nạp thật: bản thu có tên dự án và 0 căn thì none, thêm bản thu có căn thì fresh", async (t) => {
  if (needDb(t)) return;
  const rong = s10Snapshot("2026-10-23T110000", { finishedAt: ago(1), coCan: false });
  const co = s10Snapshot("2026-10-23T100000", { finishedAt: ago(2), coCan: true });
  const f = fr1Fixture([], { stg: stgS10Cua122() });
  f.registry.find((r) => r.code === "S10").ids = [S10_PIPE];
  await withSchema(f, async (schema) => {
    const dem = async (id) => Object.fromEntries(await Promise.all(["airbnb_snapshots", "stg_s10_project", "stg_s10_stock"].map(async (b) =>
      [b, (await client.query(`SELECT count(*)::int AS n FROM "${schema}".${b} WHERE snapshot_id = $1`, [id])).rows[0].n])));
    const doHaiBan = async () => {
      await client.query(`SET search_path TO "${schema}"`);
      try {
        const out = [];
        for (const [ten, mod] of HAI_BAN) out.push([ten, hangS10(await mod.readFreshness(client, { now: NOW }))]);
        return out;
      } finally { await client.query("RESET search_path"); }
    };
    const a = await importS10(schema, rong.dir);
    assert.equal(a.code, 0, a.ra.slice(0, 800));
    assert.deepEqual(await dem(rong.name), { airbnb_snapshots: 1, stg_s10_project: 1, stg_s10_stock: 0 }, "bộ nạp ghi bản thu 0 căn khác điều ca này giả định");
    assert.deepEqual(await doHaiBan(), HAI_BAN.map(([ten]) => [ten, [[null, null, "none"]]]));
    const b = await importS10(schema, co.dir);
    assert.equal(b.code, 0, b.ra.slice(0, 800));
    assert.equal((await dem(co.name)).stg_s10_stock, 1, b.ra.slice(0, 800));
    assert.deepEqual(await doHaiBan(), HAI_BAN.map(([ten]) => [ten, [["vn", 2, "fresh"]]]));
  });
});

test("FR1-AC-4 một lượt có dự án 0 căn và dự án có căn: fresh 2 giờ", async (t) => {
  if (needDb(t)) return;
  assert.deepEqual(await fr1Loi([["trộn", fr1Fixture([[2, true, true], [1, false, true]]), [["vn", 2, "fresh"]]]]), []);
});
/** Bản thu 193 giờ, dòng căn nạp lại đúng lúc đo (loaded_at = NOW). */
const FR1_NAP_LAI = () => {
  const f = fr1Fixture([[193, true]]);
  f.s10[0].nap = NOW.toISOString();
  return [["nạp lại", f, [["vn", 193, "stale"]]]];
};
test("FR1-AC-4 nạp lại hôm nay bản thu 193 giờ vẫn stale", async (t) => {
  if (needDb(t)) return;
  assert.deepEqual(await fr1Loi(FR1_NAP_LAI()), []);
});
test("chiều đỏ FR1-AC-4: bản phá lấy max(loaded_at) thì ca nạp lại ra fresh", async (t) => {
  if (needDb(t)) return;
  const pha = await napBanPha("s10-gio-nap", "max(s.collected_at) AS last\n          FROM stg_s10_stock k", "max(k.loaded_at) AS last\n          FROM stg_s10_stock k");
  assert.deepEqual(await fr1Loi(FR1_NAP_LAI(), [["CLI", pha]]), ['CLI nạp lại: S10 [["vn",0,"fresh"]]']);
});

/** Mẫu đủ mã đang đo, S05 và S11 bật lại, S10 có thêm bản thu 0 căn (nên riêng S10 phải khác bản trước). Trả mã đã so và mã lệch. */
async function fr1NguonKhac(ban) {
  const f = nkFixture();
  f.snapshots.push({ id: "vn__s10__0can", city: "vn", source: IDS.S10[0], at: ago(1) });
  let active = [];
  const kq = await nkOf(f, {
    ban: [["truoc", await banTruocFr1()], ...ban],
    sua: async (q) => {
      await q("UPDATE source_registry SET status = 'active' WHERE code IN ('S05','S11')");
      active = (await q("SELECT code FROM source_registry WHERE status = 'active' ORDER BY code")).rows.map((r) => r.code);
    },
  });
  const cua = (rows, ma) => JSON.stringify(rows.filter((r) => r.code === ma));
  const daSo = [...new Set(kq.truoc.map((r) => r.code))].filter((c) => c !== "S10").sort();
  const lech = [];
  for (const [ten] of ban) {
    assert.notEqual(cua(kq[ten], "S10"), cua(kq.truoc, "S10"), `${ten}: mẫu không làm S10 khác bản trước — phép so không có gì để thấy`);
    for (const ma of daSo) if (cua(kq[ten], ma) !== cua(kq.truoc, ma)) lech.push(`${ten} ${ma}`);
    if (kq[ten].length !== kq.truoc.length) lech.push(`${ten} số hàng`);
  }
  return { active, daSo, lech };
}
test("FR1-AC-5 mọi mã trừ S10 trùng bản trước vòng từng hàng", async (t) => {
  if (needDb(t)) return;
  const { active, daSo, lech } = await fr1NguonKhac(HAI_BAN);
  t.diagnostic(`mã đã so: ${daSo.join(", ")}`);
  assert.deepEqual(daSo, active.filter((c) => c !== "S10"));
  for (const ma of ["S05", "S11"]) assert.ok(daSo.includes(ma), `${ma} phải nằm trong tập đã so`);
  assert.deepEqual(lech, []);
});
test("chiều đỏ FR1-AC-5: bản phá đổi câu đo S11 theo S10 thì ca nêu S11", async (t) => {
  if (needDb(t)) return;
  const pha = await napBanPha("s11-theo-s10", "S11: {\n    sql: `SELECT city, max(collected_at) AS last FROM airbnb_snapshots",
    "S11: {\n    sql: `SELECT city, max(collected_at) AS last FROM stg_s10_stock JOIN airbnb_snapshots USING (snapshot_id)");
  assert.deepEqual((await fr1NguonKhac([["CLI", pha]])).lech, ["CLI S11"]);
});
test("FR1-AC-5 dữ liệu thật: mã khác trùng bản trước vòng, tuổi S10 bằng số tính độc lập", async (t) => {
  if (needDb(t)) return;
  // Số độc lập: lấy hai bảng rồi tính trong JS — không dùng câu đo.
  const so = (await client.query("SELECT status, source_ids, cadence_hours, measured_markets FROM public.source_registry WHERE code = 'S10'")).rows[0];
  const thu = (await client.query("SELECT snapshot_id, city, source, collected_at FROM public.airbnb_snapshots")).rows;
  const coCan = new Set((await client.query("SELECT DISTINCT snapshot_id FROM public.stg_s10_stock")).rows.map((r) => r.snapshot_id));
  const cuoi = {};
  for (const r of thu) {
    if (!so?.source_ids.includes(r.source) || !coCan.has(r.snapshot_id)) continue;
    const city = r.city.replace(/^vn-(?=.)/, "");
    if (so.measured_markets && !so.measured_markets.includes(city)) continue;
    if (!cuoi[city] || r.collected_at > cuoi[city]) cuoi[city] = r.collected_at;
  }
  if (Object.keys(cuoi).length === 0) return t.skip("FR1-AC-5: DB không có bản thu S10 có căn");
  assert.equal(so.status, "active", "S10 trong sổ phải đang đo");
  const now = new Date();
  const mong = Object.entries(cuoi).sort(([a], [b]) => a.localeCompare(b)).map(([city, at]) => {
    const h = Math.floor((now.getTime() - at.getTime()) / 3.6e6);
    return [city, h, h <= so.cadence_hours ? "fresh" : "stale"];
  });
  const khac = (rows) => rows.filter((r) => r.code !== "S10");
  const truoc = khac(await (await banTruocFr1()).readFreshness(client, { now }));
  assert.ok(truoc.length >= 3, "dữ liệu thật phải có hàng của mã khác để so");
  for (const [ten, mod] of HAI_BAN) {
    const rows = await mod.readFreshness(client, { now });
    assert.deepEqual(khac(rows), truoc, `${ten}: mã khác lệch bản trước vòng`);
    assert.deepEqual(hangS10(rows), mong, `${ten}: tuổi S10 lệch số tính độc lập`);
  }
  t.diagnostic(`S10 thật: ${JSON.stringify(mong)} · ${coCan.size} bản thu có căn · ${truoc.length} hàng mã khác`);
});

// Ba trạng thái viết trước: [ô, bản thu S10, hàng S10, chữ tóm tắt /ops] — mẫu có 8 mã đang đo, bảy mã kia tươi.
const FR1_BA = [
  ["có căn mới", [[2, true]], [["vn", 2, "fresh"]], "8/8 nguồn đạt SLO"],
  ["có căn quá hạn, lượt 0 căn mới", [[193, true], [1, false]], [["vn", 193, "stale"]], "7/8 nguồn đạt SLO"],
  ["chưa từng có căn", [[1, false]], [[null, null, "none"]], "7/8 nguồn đạt SLO"],
];
/** Chỗ lệch giữa CLI và bản app ở ba trạng thái, kèm chữ tóm tắt của bản app. */
async function fr1BaTrangThai(banApp) {
  const out = [];
  for (const [o, thu, mong, chu] of FR1_BA) {
    const kq = await fr1Of(fr1Fixture(thu), [["CLI", { readFreshness }], ["app", banApp]]);
    if (JSON.stringify(hangS10(kq.CLI)) !== JSON.stringify(mong)) out.push(`CLI ${o}: S10 ${JSON.stringify(hangS10(kq.CLI))}`);
    const s = (rows) => JSON.stringify(rows.filter((r) => r.code === "S10"));
    if (s(kq.app) !== s(kq.CLI)) out.push(`app ${o}: S10 lệch CLI`);
    const co = banApp.sloSummaryText(banApp.summarizeFreshness(kq.app));
    if (co !== chu) out.push(`app ${o}: tóm tắt «${co}»`);
  }
  return out;
}
test("FR1-AC-6 ba trạng thái S10: CLI và app cùng hàng, tóm tắt /ops đếm S10 đạt đúng ở trạng thái đầu", async (t) => {
  if (needDb(t)) return;
  assert.deepEqual(await fr1BaTrangThai(appFresh), []);
});
test("chiều đỏ FR1-AC-6: bản app giữ câu đo cũ thì ca nêu S10", async (t) => {
  if (needDb(t)) return;
  const goc = readFileSync(path.join(HERE, "..", "app", "src", "lib", "freshness.ts"), "utf8");
  const pha = goc.replace("SELECT s.city, max(s.collected_at) AS last\n          FROM stg_s10_stock k JOIN airbnb_snapshots s USING (snapshot_id)\n          WHERE s.source = ANY($1) GROUP BY s.city",
    "SELECT city, max(collected_at) AS last FROM airbnb_snapshots\n          WHERE source = ANY($1) GROUP BY city");
  assert.notEqual(pha, goc, "khuôn đột biến không khớp bản app");
  const f = path.join(SCRATCH, "freshness-fr1-app-cu.ts");
  writeFileSync(f, pha);
  assert.deepEqual(await fr1BaTrangThai(await import(pathToFileURL(f).href)), [
    "app có căn quá hạn, lượt 0 căn mới: S10 lệch CLI", "app có căn quá hạn, lượt 0 căn mới: tóm tắt «8/8 nguồn đạt SLO»",
    "app chưa từng có căn: S10 lệch CLI", "app chưa từng có căn: tóm tắt «8/8 nguồn đạt SLO»",
  ]);
});
