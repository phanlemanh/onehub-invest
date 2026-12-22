// s01-gia.itest.mjs — HT76 giá một đêm S01 đúng số đêm, phần cần DB (_acceptance/gia-mot-dem-s01: E3 ↔ AC-3, E4 ↔ AC-4).
// Bộ nạp và transform chạy như tiến trình riêng và COMMIT, nên chỉ chạy trên DB của riêng lượt:
//   bash db/db-thu.sh oneinvest_suite_ht76 --chay node --test --test-concurrency=1 --test-name-pattern=HT76-AC-3 pipeline/scripts/s01-gia.itest.mjs
// Mỗi ca cấy căn, phường riêng (đa giác nhỏ giữa biển, không trùng phường thật) — không đụng dữ liệu có sẵn của bản chép
// ngoài những gì chính lệnh áp sẽ đụng.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { SUPPORTED_SCHEMA_VERSIONS } from "../import-airbnb.mjs";
import { giaMotDem } from "../lib/s01-gia.mjs";

const { SnapshotWriter } = await import(new URL("../../collector/src/core/storage.ts", import.meta.url).href);

const PIPE = fileURLToPath(new URL("..", import.meta.url));
// Đường viết trọn từng chỗ: phép quét S4V-AC-5 so chúng với bảng vùng ở scripts/suite-neu-doi.mjs.
const MAU = new URL("../../_acceptance/gia-mot-dem-s01/mau/", import.meta.url);
const SQL_DAT_LAI = readFileSync(new URL("../../_acceptance/gia-mot-dem-s01/ap-may-thu/dat-lai-gia-dem.sql", import.meta.url), "utf8");
const sqlPipe = (ten) => readFileSync(join(PIPE, "sql", ten), "utf8");
const MAU_DAT_PHONG = JSON.parse(readFileSync(new URL("s01-khoi-dat-phong-gia.json", MAU), "utf8"));
const MAU_KHONG_GIA = JSON.parse(readFileSync(new URL("s01-pdp-khong-gia.json", MAU), "utf8"));

const DB_URL = process.env.DATABASE_URL;
let c;
before(async () => {
  if (!DB_URL) throw new Error("thiếu DATABASE_URL — chạy dưới bash db/db-thu.sh oneinvest_suite_ht76 --chay …");
  c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  const { rows: [{ db }] } = await c.query("SELECT current_database() AS db");
  if (db === "oneinvest" || db === "oneinvest_may_thu") throw new Error(`DATABASE_URL trỏ ${db} — thước HT76 ghi dữ liệu, chỉ chạy trên DB của riêng lượt`);
});
after(async () => { await c?.end(); });

const q = async (sql, p = []) => (await c.query(sql, p)).rows;
const so = (x) => (x === null || x === undefined ? null : Number(x));

/** Chạy một script pipeline như tiến trình riêng trên cùng DATABASE_URL. */
function chay(tep, args = []) {
  const r = spawnSync(process.execPath, [join(PIPE, tep), ...args], { cwd: PIPE, env: process.env, encoding: "utf8", maxBuffer: 64 << 20 });
  return { code: r.status, out: r.stdout ?? "", err: r.stderr ?? "" };
}

/** Phường cấy: đa giác vuông ~100 m quanh (lng, lat), cha là thị trường có sẵn. */
async function phuong(id, cha, lng, lat) {
  await c.query(
    `INSERT INTO areas (id, parent_id, region_type, name, country_code, geom, meta)
     VALUES ($1, $2, 'submarket', $1, 'vn', ST_Multi(ST_MakeEnvelope($3 - 0.0005, $4 - 0.0005, $3 + 0.0005, $4 + 0.0005, 4326)),
             '{"source":"osm-phuong"}')
     ON CONFLICT (id) DO NOTHING`,
    [id, cha, lng, lat],
  );
}

/** pdpSections tối thiểu đủ cho transform: toạ độ, sức chứa, loại phòng, và (tuỳ chọn) một ô giá. */
const pdpSec = ({ lat, lng, line = null }) => ({
  data: {
    node: { personCapacity: 2, location: { coordinate: { latitude: lat, longitude: lng } } },
    presentation: { stayProductDetailPage: { sections: {
      metadata: { loggingContext: { eventDataLogging: { roomType: "Entire home/apt" } } },
      sections: line ? [{ section: { structuredDisplayPrice: { primaryLine: line } } }] : [{ section: { __typename: "BookItSection" } }],
    } } },
  },
});
const datPhong = (line) => ({ data: { node: { pdpPresentation: { bookIt: { structuredDisplayPrice: line ? { primaryLine: line } : null } } } } });

/** Dựng snapshot bằng SnapshotWriter thật rồi chạy bộ nạp. */
async function napSnapshot(city, items, schemaVersion) {
  const root = mkdtempSync(join(tmpdir(), "ht76-"));
  try {
    const w = new SnapshotWriter(root, city, "airbnb-listing", { schemaVersion });
    await w.write(items.map((it) => ({ source: "airbnb-listing", kind: "listing", sourceId: it.id, fetchedAt: new Date().toISOString(), payload: it.payload })));
    await w.finalize({ discovered: items.length, captured: items.length, failed: 0, methods: {} });
    return { ...chay("import-airbnb.mjs", [join(root, city, w.snapshotId)]), snapshotId: w.snapshotId };
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

// ---------------- AC-3: bản thu v17 ----------------
const CA_AC3 = [
  { ten: "khối đặt phòng có giá", id: "9907631", bookIt: MAU_DAT_PHONG, line: null, mong: 1515491 },
  { ten: "khối đặt phòng null, chi tiết trang có giá", id: "9907632", bookIt: null, line: { price: "1.800.000 ₫", qualifier: "cho 2 đêm" }, mong: 900000 },
  { ten: "hai khối khác số", id: "9907633", bookIt: MAU_DAT_PHONG, line: { price: "1.800.000 ₫", qualifier: "cho 2 đêm" }, mong: 1515491 },
  { ten: "cả hai không giá", id: "9907634", bookIt: MAU_KHONG_GIA, line: null, mong: null },
];

/** Thông điệp ghim của E3 cho một danh sách phiên bản. */
const kiemPhienBan = (ds) => (ds.includes(17) ? null : "V17 BI TU CHOI");

test("HT76-AC-3 bản thu v17 được nạp, khối đặt phòng lưu nguyên, giá đọc khối đặt phòng trước", async () => {
  assert.equal(kiemPhienBan(SUPPORTED_SCHEMA_VERSIONS), null, "V17 BI TU CHOI");
  assert.equal(kiemPhienBan([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]), "V17 BI TU CHOI", "căn cứ dương: danh sách trước vòng phải từ chối v17");

  const items = [];
  for (const [i, ca] of CA_AC3.entries()) {
    const lng = 160 + i * 0.01, lat = 10.5;
    await phuong(`vn-hanoi-ht76-ac3-${i}`, "vn-hanoi", lng, lat);
    items.push({ id: ca.id, payload: { pdpSections: pdpSec({ lat, lng, line: ca.line }), pdpBookIt: ca.bookIt } });
  }
  const nap = await napSnapshot("hanoi", items, 17);
  assert.equal(nap.code, 0, `bộ nạp phải nhận v17: V17 BI TU CHOI\n${nap.err}`);
  const tf = chay("transform-airbnb.mjs", ["hanoi"]);
  assert.equal(tf.code, 0, tf.err);

  let dat = 0;
  for (const ca of CA_AC3) {
    const [stg] = await q(`SELECT payload->'pdpBookIt' AS dp FROM stg_abnb_listings WHERE listing_id = $1 AND snapshot_id = $2`, [ca.id, nap.snapshotId]);
    assert.ok(stg, `${ca.ten}: stg phải có dòng`);
    assert.deepEqual(stg.dp, ca.bookIt, `${ca.ten}: khối đặt phòng phải lưu nguyên vẹn trong stg`);
    const [l] = await q(`SELECT price_listed FROM listing_records WHERE id = $1`, [`abnb_${ca.id}`]);
    assert.ok(l, `${ca.ten}: transform phải ghi căn`);
    const sai = ca.line && so(l.price_listed) === giaMotDem({ pdpSections: pdpSec({ lat: 0, lng: 0, line: ca.line }) }).gia && ca.bookIt?.data?.node?.pdpPresentation?.bookIt?.structuredDisplayPrice;
    assert.equal(so(l.price_listed), ca.mong, `${ca.ten}: ${sai ? "SAI THU TU KHOI" : "giá sai"} (ra ${l.price_listed})`);
    dat++;
  }
  // căn cứ dương «SAI THU TU KHOI»: bản đọc chi tiết trang trước ra số khác ở ca hai khối
  const caHai = CA_AC3[2];
  assert.notEqual(giaMotDem({ pdpSections: pdpSec({ lat: 0, lng: 0, line: caHai.line }) }).gia, caHai.mong, "SAI THU TU KHOI: ca hai khối phải phân biệt được thứ tự");

  let tuChoi = 0;
  for (const v of [12, 13, 14, 15, 16, 18]) {
    const id = `99076${v}0`;
    const truoc = (await q(`SELECT count(*)::int n FROM stg_abnb_listings WHERE listing_id = $1`, [id]))[0].n;
    const r = await napSnapshot("hanoi", [{ id, payload: { pdpSections: pdpSec({ lat: 10.6, lng: 161, line: { price: "1 ₫", qualifier: "cho 1 đêm" } }) } }], v);
    const sau = (await q(`SELECT count(*)::int n FROM stg_abnb_listings WHERE listing_id = $1`, [id]))[0].n;
    assert.notEqual(r.code, 0, `phiên bản ${v} phải bị từ chối`);
    assert.equal(sau, truoc, `phiên bản ${v}: stg không được thêm dòng`);
    tuChoi++;
  }
  console.log(`HT76-AC-3 v17 ${dat}/4 · từ chối ${tuChoi}/6`);
});

// ---------------- AC-4: đặt lại giá đêm một lần, rồi chỉ lấp đêm trống ----------------
const DEM = Array.from({ length: 10 }, (_, i) => `2027-03-${String(i + 1).padStart(2, "0")}`);
const BIEN = [
  { ten: "transform-airbnb hanoi", city: "hanoi", cha: "vn-hanoi", chayTf: () => chay("transform-airbnb.mjs", ["hanoi"]) },
  { ten: "transform-airbnb hcmc", city: "hcmc", cha: "vn-hcmc", chayTf: () => chay("transform-airbnb.mjs", ["hcmc"]) },
  { ten: "transform-hcmc-simple", city: "hcmc", cha: "vn-hcmc", chayTf: () => chay("transform-hcmc-simple.mjs") },
];
const lineTong = (tong) => ({ price: tong, qualifier: "cho 2 đêm" });

/** Dòng stg của bản thu cấy (kèm dòng cha airbnb_snapshots mà khoá ngoại đòi). */
async function cayBanThu(city, snapshotId, listingId, payload) {
  await c.query(
    `INSERT INTO airbnb_snapshots (snapshot_id, city, source, collected_at, manifest)
     VALUES ($1, $2, 'airbnb-listing', now(), '{"ht76":true}') ON CONFLICT (snapshot_id) DO NOTHING`,
    [snapshotId, city],
  );
  await c.query(
    `INSERT INTO stg_abnb_listings (listing_id, snapshot_id, fetched_at, payload) VALUES ($1, $2, now(), $3)
     ON CONFLICT (listing_id, snapshot_id) DO UPDATE SET payload = EXCLUDED.payload`,
    [listingId, snapshotId, JSON.stringify(payload)],
  );
}

async function cayCan(i, b) {
  const lng = 162 + i * 0.01, lat = 10.5;
  const ph = `${b.cha}-ht76-ac4-${i}`, phNgoai = `${b.cha}-ht76-ac4-${i}-ngoai`;
  await phuong(ph, b.cha, lng, lat);
  await phuong(phNgoai, b.cha, lng, lat + 0.005);
  const s01 = `abnb_990764${i}`, ngoai = `ht76ngoai_${i}`;
  for (const [id, area, gia, giaDem, la] of [[s01, ph, 1000000, 1000000, lat], [ngoai, phNgoai, 777000, 700000, lat + 0.005]]) {
    await c.query(
      `INSERT INTO listing_records (id, area_id, name, price_listed, latitude, longitude, last_seen, originating_system_key)
       VALUES ($1, $2, $1, $3, $4, $5, current_date, $1)`,
      [id, area, gia, la, lng],
    );
    for (const [k, d] of DEM.entries()) {
      await c.query(`INSERT INTO nights (listing_id, night, available, price) VALUES ($1, $2, $3, $4)`, [id, d, k >= 4, giaDem]);
    }
  }
  await cayBanThu(b.city, `${b.city}__airbnb-listing__20991231T000000.000Z`, `990764${i}`, { pdpSections: pdpSec({ lat, lng, line: lineTong("1.000.000 ₫") }) });
  return { s01, ngoai, ph };
}

/** Thông điệp ghim của E4 cho giá đêm của căn S01 (mong một giá) và căn ngoài S01 (mong giữ 700.000). */
async function loiDem(can, mong) {
  const dem = await q(`SELECT listing_id, price FROM nights WHERE listing_id = ANY ($1) AND night = ANY ($2::date[])`, [can.flatMap((x) => [x.s01, x.ngoai]), DEM]);
  for (const x of can) {
    const s = dem.filter((d) => d.listing_id === x.s01).map((d) => so(d.price));
    const n = dem.filter((d) => d.listing_id === x.ngoai).map((d) => so(d.price));
    if (n.some((g) => g !== 700000)) return "SUA CAN NGOAI S01";
    if (s.some((g) => g === 1000000)) return "DEM GIU TONG CU";
    if (s.some((g) => g !== mong)) return mong === 500000 ? "DOI GIA DEM DA QUA" : `giá đêm khác ${mong}`;
  }
  return null;
}

test("HT76-AC-4 giá đêm đặt lại một lần lúc áp, chỉ số tính theo giá mới, transform về sau chỉ lấp đêm trống", async () => {
  const can = [];
  for (const [i, b] of BIEN.entries()) {
    can.push(await cayCan(i, b));
    const r = b.chayTf();
    assert.equal(r.code, 0, `${b.ten}: ${r.err}`);
    const [l] = await q(`SELECT price_listed FROM listing_records WHERE id = $1`, [can[i].s01]);
    assert.equal(so(l.price_listed), 500000, `${b.ten}: giá căn phải là tổng chia số đêm (TONG THANH GIA DEM)`);
  }
  // căn cứ dương: trước câu đặt lại, đêm vẫn mang tổng cũ
  assert.equal(await loiDem(can, 500000), "DEM GIU TONG CU", "căn cứ dương: thiếu câu đặt lại thì đêm giữ tổng cũ");

  // chiều đỏ trong giao dịch lùi: câu đặt lại bỏ điều kiện S01 → sửa cả căn ngoài S01
  await c.query("BEGIN");
  try {
    const khongLoc = SQL_DAT_LAI.replace(/AND l\.id LIKE 'abnb\\_%'\s*/, "");
    assert.notEqual(khongLoc, SQL_DAT_LAI, "bản phá phải bỏ được điều kiện S01 của câu đặt lại");
    await c.query(khongLoc);
    assert.equal(await loiDem(can, 500000), "SUA CAN NGOAI S01", "căn cứ dương: câu đặt lại không lọc S01 phải bị bắt");
  } finally { await c.query("ROLLBACK"); }

  await c.query(SQL_DAT_LAI);
  assert.equal(await loiDem(can, 500000), null);
  const lan2 = await c.query(SQL_DAT_LAI);
  assert.equal(lan2.rowCount, 0, "chạy lần hai không đổi dòng nào");

  for (const f of ["300_metrics.sql", "400_breakdowns.sql", "410_listing_stats.sql"]) await c.query(sqlPipe(f));
  let dat = 0;
  for (const [i, b] of BIEN.entries()) {
    const [m] = await q(
      `SELECT sum(revenue)::float8 dt, sum(booked_nights)::int dat, sum(available_nights)::int trong FROM market_metrics WHERE area_id = $1`, [can[i].ph]);
    const adr = m.dt / m.dat, revpar = m.dt / (m.dat + m.trong);
    assert.deepEqual([m.dt, adr, revpar], [2000000, 500000, 200000], `${b.ten}: doanh thu, ADR, RevPAR của phường cấy`);
    const [s] = await q(`SELECT revenue::float8 dt FROM listing_stats WHERE listing_id = $1`, [can[i].s01]);
    assert.equal(s?.dt, 2000000, `${b.ten}: listing_stats theo giá mới`);
    dat++;
  }

  // chiều đỏ trong giao dịch lùi: transform ghi đè cả đêm đã có giá
  await c.query("BEGIN");
  try {
    await c.query(`UPDATE listing_records SET price_listed = 600000 WHERE id = ANY ($1)`, [can.map((x) => x.s01)]);
    await c.query(`UPDATE nights n SET price = l.price_listed FROM listings l WHERE l.id = n.listing_id AND l.id = ANY ($1)`, [can.map((x) => x.s01)]);
    assert.equal(await loiDem(can, 500000), "DOI GIA DEM DA QUA", "căn cứ dương: ghi đè đêm đã có giá phải bị bắt");
  } finally { await c.query("ROLLBACK"); }

  // bản thu sau đổi giá: chỉ chạy transform → giá căn mới, đêm cũ giữ 500.000
  for (const [i, b] of BIEN.entries()) {
    const lng = 162 + i * 0.01;
    await cayBanThu(b.city, `${b.city}__airbnb-listing__20991231T000001.000Z`, `990764${i}`, { pdpSections: pdpSec({ lat: 10.5, lng, line: lineTong("1.200.000 ₫") }) });
  }
  for (const b of BIEN) assert.equal(b.chayTf().code, 0, b.ten);
  for (const x of can) {
    const [l] = await q(`SELECT price_listed FROM listing_records WHERE id = $1`, [x.s01]);
    assert.equal(so(l.price_listed), 600000);
  }
  assert.equal(await loiDem(can, 500000), null, "DOI GIA DEM DA QUA");
  console.log(`HT76-AC-4 ${dat}/3`);
});
