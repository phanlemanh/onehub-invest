// DN4 danh bạ lên cloud, E12 (AC-10): lệnh đo do-danh-ba-cloud.mjs chạy được trên một bản data-api thật dựng trong test.
//   bash db/db-thu.sh oneinvest_suite_dn4o --chay node --test --test-concurrency=1 pipeline/scripts/do-danh-ba-cloud.test.mjs
// DB lượt (bản chép DB máy thu hay DB dựng từ migration) được áp 173 ngay trong test, cấy một dự án, một toà, một căn có mã nguồn;
// data-api chạy bằng src/index.ts thật trên một cổng riêng. Chiều đỏ: bản data-api không có khoá danh bạ trả 503 → lệnh in
// DIRECTORY_UNAVAILABLE và thoát 1. Thông điệp ghim «DN4-AC-10 …».
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import { after, before, test } from "node:test";

import pg from "pg";

import { apDanhBaCloud, lamTuoiTheoToa } from "../lib/ap-danh-ba-cloud.mjs";
import { doDanhBa } from "./do-danh-ba-cloud.mjs";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const url0 = process.env.DATABASE_URL ?? "";
const LUOT = /\/oneinvest_suite_[a-z0-9_]+(\?|$)/.test(url0);
const KHOA = randomBytes(24).toString("hex");
const KHOA_API_GIA = `vnre_test_${randomBytes(8).toString("hex")}`;
const HAT = String(process.pid).replace(/[^0-9]/g, "").padStart(5, "0").slice(-5);
const khoa = (loai, n) => `${loai}_01DN5${HAT}${String(n).padStart(16, "0")}`;
const T1 = khoa("bld", 1), C1 = khoa("unt", 1);
const PHUONG = `vn-dn4o-phuong-${HAT}`;
const DU_AN = `DN4O Dự Án Đo ${HAT}`;
const TEN_TOA = `Tháp Đo ${HAT}`;
const SO_CAN = `DN5C-${HAT}-0912`;
const MA_CAN = `DN5${HAT}/${SO_CAN}`;

function urlCoKhoa(url) {
  const u = new URL(url);
  u.searchParams.set("options", `${u.searchParams.get("options") ? `${u.searchParams.get("options")} ` : ""}-c onehub.danh_ba_khoa=${KHOA}`);
  return u.toString();
}

const ban = [];
/** Chạy data-api thật (src/index.ts) trên một cổng; trả base URL khi /health trả 200. */
async function chayDataApi(cong, coKhoa) {
  const env = { ...process.env, PORT: String(cong), NODE_ENV: "test", DATA_API_AUTH: "off", DATABASE_URL: urlCoKhoa(url0) };
  delete env.DATA_API_KEYS;
  if (coKhoa) env.DANH_BA_HMAC_KEY = KHOA;
  else delete env.DANH_BA_HMAC_KEY;
  const p = spawn(process.execPath, ["--import", "tsx", "src/index.ts"], { cwd: `${ROOT}data-api`, env, stdio: ["ignore", "pipe", "pipe"] });
  let loi = "";
  p.stderr.on("data", (d) => { loi += d; });
  ban.push(p);
  const base = `http://127.0.0.1:${cong}`;
  for (let i = 0; i < 150; i++) {
    try {
      if ((await fetch(`${base}/health`)).status === 200) return base;
    } catch { /* chưa nghe cổng */ }
    if (p.exitCode !== null) throw new Error(`data-api thoát sớm (${p.exitCode}): ${loi.slice(-400)}`);
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`data-api không nghe cổng ${cong}: ${loi.slice(-400)}`);
}

function chayDo(base, them = []) {
  const r = spawnSync(process.execPath, ["pipeline/scripts/do-danh-ba-cloud.mjs", "--base", base, ...them], {
    cwd: ROOT, encoding: "utf8", timeout: 60_000, env: { ...process.env, VNRE_KHOA_DO: KHOA_API_GIA },
  });
  return { ma: r.status, ra: `${r.stdout ?? ""}`, loi: `${r.stderr ?? ""}` };
}

const c = LUOT ? new pg.Client({ connectionString: urlCoKhoa(url0) }) : null;

before(async () => {
  if (!LUOT) return;
  await apDanhBaCloud(url0);
  await c.connect();
  await c.query(`INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES ($1, NULL, 'submarket', $2, 'vn')`, [PHUONG, `DN4O Phường ${HAT}`]);
  const duAnId = Number((await c.query(
    `INSERT INTO asset_nodes (node_type, name, slug, catalog_tier, area_ids) VALUES ('project', $1, $2, 'xac_minh', ARRAY[$3]) RETURNING id`,
    [DU_AN, `dn4o-du-an-${HAT}`, PHUONG])).rows[0].id);
  await c.query(`INSERT INTO buildings (building_key, region_node_id, upi, iso_region, catalog_tier) VALUES ($1, $2, $3, 'VN-HN', 'xac_minh')`,
    [T1, duAnId, `urn:vnre:upi:1:VN:VN-HN:${T1}`]);
  await c.query(`INSERT INTO registry_aliases (object_key, kind, value, source, first_seen) VALUES ($1, 'ten', $2, 'S09', now())`, [T1, TEN_TOA]);
  await c.query(`INSERT INTO units (unit_key, building_key, floor, sub_id, catalog_tier) VALUES ($1, $2, '9', $1, 'xac_minh')`, [C1, T1]);
  await c.query(`INSERT INTO registry_aliases (object_key, kind, value, source, first_seen) VALUES ($1, 'ma_nguon', $2, 'S16', now())`, [C1, MA_CAN]);
  // DN8: sau 175 bản chiếu là bảng tĩnh — làm tươi dòng của toà, nút vừa cấy (lượt trọn ~10 phút trên bản chép máy thu).
  await lamTuoiTheoToa(c, [T1], [`node:${duAnId}`]);
});

after(async () => {
  for (const p of ban) p.kill("SIGTERM");
  if (c) await c.end().catch(() => {});
});

test("DN4-AC-10/do: bốn đường 200, in số dự án, toà, căn; không in khoá API", { skip: !LUOT && "cần DB lượt oneinvest_suite_*" }, async () => {
  const base = await chayDataApi(41000 + (Number(HAT) % 2000), true);
  const r = chayDo(base, ["--mau-du-an", DU_AN, "--mau-can", `${DU_AN}|${TEN_TOA}|${SO_CAN}`, "--dem-db"]);
  assert.equal(r.ma, 0, `DN4-AC-10 lệnh đo thoát ${r.ma}:\n${r.ra}${r.loi}`);
  for (const [ten, tong] of [["tim-du-an", "1"], ["toa-theo-du-an", "1"], ["mot-toa", "-"], ["tra-can", "1"]]) {
    assert.ok(r.ra.split("\n").includes(`${ten} 200 ${tong}`), `DN4-AC-10 thiếu dòng «${ten} 200 ${tong}»:\n${r.ra}`);
  }
  assert.match(r.ra, /^du-an-tong 200 [1-9][0-9]*$/m, "DN4-AC-10 thiếu số dự án");
  assert.match(r.ra, /^so du_an=[1-9][0-9]* toa=[1-9][0-9]* can=[1-9][0-9]*$/m, "DN4-AC-10 thiếu dòng số dự án, toà, căn");
  for (const cam of [KHOA_API_GIA, KHOA, MA_CAN]) assert.ok(!`${r.ra}${r.loi}`.includes(cam), "DN4-AC-10 lệnh đo in khoá hay mã nguồn");
  // Căn mẫu không có → thoát 1.
  const sai = chayDo(base, ["--mau-du-an", DU_AN, "--mau-can", `${DU_AN}|${TEN_TOA}|KHONG-CO-${HAT}`]);
  assert.equal(sai.ma, 1, `DN4-AC-10 căn mẫu tra rỗng phải thoát 1:\n${sai.ra}`);
});

test("DN4-AC-10/do-503: data-api không có danh bạ → in DIRECTORY_UNAVAILABLE, thoát 1", { skip: !LUOT && "cần DB lượt oneinvest_suite_*" }, async () => {
  const base = await chayDataApi(43000 + (Number(HAT) % 2000), false);
  const r = chayDo(base, ["--mau-du-an", DU_AN]);
  assert.equal(r.ma, 1, `DN4-AC-10 503 phải thoát 1:\n${r.ra}`);
  assert.match(r.ra, /DIRECTORY_UNAVAILABLE/, `DN4-AC-10 thiếu mã DIRECTORY_UNAVAILABLE:\n${r.ra}`);
});

// Không cần DB: lời gọi hỏng mà không phải 503 cũng làm lệnh thoát 1 (finding vòng 1). fetch giả trả theo đường.
test("DN4-AC-10/do-ma-thoat: 401, 404, 500, lỗi mạng, không dự án có toà, thiếu DATABASE_URL → thoát 1; đủ 200 → thoát 0", async () => {
  const du = { data: [{ projectId: 7, buildingCount: 1, universalPropertyId: "u1" }], meta: { total: 1 } };
  const fetchTheo = (ma, { boToa = false } = {}) => async (url) => {
    if (ma === "mang") throw Object.assign(new TypeError("fetch failed"), { cause: { code: "ECONNREFUSED" } });
    const than = boToa && url.includes("/v1/projects") ? { data: [{ projectId: 7, buildingCount: 0 }], meta: { total: 1 } } : du;
    return { status: ma, json: async () => (ma === 200 ? than : { error: { code: `E${ma}` } }) };
  };
  const chay = (f, them = {}) => doDanhBa({ base: "http://gia", fetchFn: f, ...them });
  assert.equal((await chay(fetchTheo(200))).ma, 0, "DN4-AC-10 đủ 200 phải thoát 0");
  for (const m of [401, 404, 500, "mang"]) assert.equal((await chay(fetchTheo(m))).ma, 1, `DN4-AC-10 ${m} phải thoát 1`);
  assert.equal((await chay(fetchTheo(200, { boToa: true }))).ma, 1, "DN4-AC-10 không dự án có toà phải thoát 1");
  assert.equal((await chay(fetchTheo(200), { demDb: true, dbUrl: undefined })).ma, 1, "DN4-AC-10 --dem-db thiếu DATABASE_URL phải thoát 1");
});
