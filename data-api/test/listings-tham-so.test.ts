/**
 * PB20 (listings-kiem-tham-so-o-bien) — `GET /v1/listings` kiểm tham số ở biên.
 *
 * Chạy trên DB thử oneinvest_suite_* — DB trống dựng từ migration (khuôn CI) hay bản chép máy thu:
 *   bash db/db-thu.sh oneinvest_suite_dapi_pb20 --chay sh -c 'cd data-api && node --import tsx --test test/listings-tham-so.test.ts'
 * Ba ma trận viết trước (22 + 18 + 14 ô). Mỗi ca gom mọi ô lệch rồi fail một lần; thông điệp ghim «PB20 ô <tham số>=<giá
 * trị> <đường|ngữ cảnh>: …» để probe chiều đỏ (pha.mjs) đọc. Ô hợp lệ có đối chứng dương: tập trả về ≥ 1 phần tử.
 * HT62 (bay-ca-data-api-tu-cay-du-lieu): tệp LUÔN tự cấy một phường và ba tin bán (bed 2 dưới trung vị 30% · bed 2 dưới trung
 * vị 8% · bed 0) kèm dòng bảng hạng cho hai tin bed 2, khoá mang hạt `ht62-<hạt>`; mọi phép tìm khoá cấy gọi kèm
 * `area=<phường cấy>`. Dọn theo tiền tố hạt ở `after()` (chạy cả khi ca đỏ) và ngay đầu `before()` (dòng sót của lượt cùng hạt).
 */
import assert from "node:assert/strict";
import { after, before, test } from "node:test";

const url = process.env.DATABASE_URL ?? "";
const tenDb = url.split("?")[0].split("/").pop() ?? "";
if (!tenDb.includes("_suite_")) {
  throw new Error(`PB20 từ chối chạy: DATABASE_URL phải trỏ DB thử oneinvest_suite_* (đang là «${tenDb || "trống"}»)`);
}
delete process.env.DATA_API_KEYS;
process.env.NODE_ENV = "test";

const { pool } = await import("../src/db/client.js");
const { default: app } = await import("../src/app.js");

// ── HT62: fixture tự cấy ──────────────────────────────────────────────────────────────────────────────────────────────
const HAT = (process.env.HT62_HAT ?? String(process.pid)).replace(/[^0-9]/g, "").padStart(5, "0").slice(-5);
const TIEN_TO = `ht62-${HAT}-pb20-`;
const TT = `vn-ht62${HAT}pb20`;
const PH = `${TT}-phuong-1`;
const CAY = { bed2Sau: `${TIEN_TO}bed2-30`, bed2Nong: `${TIEN_TO}bed2-08`, bed0: `${TIEN_TO}bed0` } as const;

/** Dọn mọi dòng mang hạt của tệp, con trước cha: hạng → lịch sử giá (trigger history_tin_moi) → tin → phường, thị trường. */
async function donCay() {
  await pool.query(`DELETE FROM offer_price_rank WHERE offer_id LIKE $1`, [`${TIEN_TO}%`]);
  await pool.query(`DELETE FROM history_transactional WHERE resource_record_key LIKE $1`, [`${TIEN_TO}%`]);
  await pool.query(`DELETE FROM sale_offer_records WHERE offer_id LIKE $1`, [`${TIEN_TO}%`]);
  await pool.query(`DELETE FROM areas WHERE id LIKE $1`, [`${TT}%`]);
}
async function cayTin(oid: string, bed: number) {
  await pool.query(
    `INSERT INTO sale_offer_records (offer_id, kind, area_id, price_vnd, area_m2, price_perm2, bedrooms, bathrooms, confidence,
       first_seen, last_seen, n_reposts, source, property_type, latitude, longitude, offer_status)
     VALUES ($1, 'sale', $2, 3500000000, 70, 50000000, $3, 2, 'high', '2026-11-01T00:00:00Z', now() - interval '1 day', 1, 'S06',
       'apartment', 21.03, 105.85, 'active')`,
    [oid, PH, bed],
  );
}
async function cayHang(oid: string, pct: number) {
  await pool.query(
    `INSERT INTO offer_price_rank (offer_id, kind, property_type, thuoc, cap, nut, n, trung_vi, p20, hang_pct, duoi_trung_vi_pct, nhan,
       can_xac_minh, ly_do, run_id)
     VALUES ($1, 'sale', 'apartment', 'gia-m2', 'phuong', $2, 12, 70000000, 55000000, 8, $3, 're-trong-phuong', false, 'ht62', $4)`,
    [oid, PH, pct, `${TIEN_TO}run`],
  );
}

before(async () => {
  await donCay();
  await pool.query(`INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES ($1, NULL, 'market', $3, 'vn'), ($2, $1, 'submarket', $4, 'vn')`,
    [TT, PH, `HT62 Thị trường ${HAT}`, `HT62 Phường ${HAT}`]);
  await cayTin(CAY.bed2Sau, 2);
  await cayTin(CAY.bed2Nong, 2);
  await cayTin(CAY.bed0, 0);
  await cayHang(CAY.bed2Sau, 30);
  await cayHang(CAY.bed2Nong, 8);
});
after(async () => {
  try {
    await donCay();
  } finally {
    await pool.end();
  }
});

type Than = { data?: Array<Record<string, unknown>>; meta?: Record<string, number>; error?: { code: string; message: string } };
async function goi(q: string): Promise<{ status: number; than: Than }> {
  const res = await app.request(`/v1/listings?${q}`);
  return { status: res.status, than: (await res.json()) as Than };
}
/** Ô 400: thân phải đúng nguyên khuôn lỗi viết trước. */
function lech400(nhan: string, r: { status: number; than: Than }, message: string, lech: string[]) {
  const mong = JSON.stringify({ error: { code: "BAD_REQUEST", message } });
  if (r.status !== 400 || JSON.stringify(r.than) !== mong) {
    lech.push(`${nhan}: ${r.status} ${r.than?.error?.code ?? "-"} «${r.than?.error?.message ?? ""}» ≠ 400 BAD_REQUEST «${message}»`);
  }
}
const khoa = (t: Than) => (t.data ?? []).map((d) => String(d.listingKey));
/** TRỌN tập listingKey của một truy vấn: đi hết các trang 200 tin (PB20 vòng 2 — Mạnh trả lại: so trọn tập, không so trang
 *  đầu; trang đầu 50 tin của hai ngưỡng khác nhau vẫn có thể trùng nên bỏ kẹp không đỏ). */
async function tronTap(q: string): Promise<string[]> {
  const ra: string[] = [];
  for (let off = 0; off < 200_000; off += 200) {
    const r = await goi(`${q}&limit=200&offset=${off}`);
    if (r.status !== 200) throw new Error(`PB20 tronTap ${q}: ${r.status} ở offset ${off}`);
    const k = khoa(r.than);
    ra.push(...k);
    if (k.length < 200) break;
  }
  return ra.sort();
}

/** HT62: soát khoá cấy trên một ô (luôn kèm `area=<phường cấy>`): `co` phải có, `vang` phải vắng; thông điệp ghim theo design. */
async function soatCay(o: string, co: string[], vang: Array<[string, string]>, lech: string[]) {
  const r = await goi(`${o}&area=${PH}&limit=200`);
  if (r.status !== 200) {
    lech.push(`PB20 khoá cấy ô ${o}: ${r.status} ${r.than?.error?.code ?? "-"} ≠ 200`);
    return;
  }
  const k = new Set(khoa(r.than));
  for (const x of co) if (!k.has(x)) lech.push(`PB20 khoá cấy ${x} vắng ở ${o}`);
  for (const [x, thongDiep] of vang) if (k.has(x)) lech.push(thongDiep);
}

// ── PB20-DB: đóng băng dải tin sát mốc 45 ngày (hàng nền data-api-test-khong-troi-theo-gio, 30/11) ─────────────────────
// Route lọc `last_seen >= now() - 45 ngày`; bản chép dữ liệu là ảnh tĩnh còn now() chạy, nên tin sát mốc rơi khỏi cửa sổ giữa hai
// lượt quét trọn tập của ô kẹp AC-2 (đỏ ngẫu nhiên). Ca này chạy ĐẦU TIÊN, chỉ trên DB thử (khoá ở đầu tệp): dời mọi tin trong 6 giờ
// đầu phía trong mốc tới mốc + 12 giờ — vẫn trong cửa sổ, không tin nào rơi trong 12 giờ tới — và chứng tin ngoài dải không đổi.
const DONG_BANG = `UPDATE sale_offers SET last_seen = $1::timestamptz + interval '12 hours'
  WHERE last_seen >= $1::timestamptz AND last_seen < $1::timestamptz + interval '6 hours'`;
async function soDai(moc: string, dai: string[]) {
  const { rows } = await pool.query(
    `SELECT count(*) FILTER (WHERE last_seen < $1::timestamptz)::int AS truoc,
            count(*) FILTER (WHERE last_seen >= $1::timestamptz)::int AS trong,
            md5(coalesce(string_agg(offer_id || '|' || last_seen::text, ',' ORDER BY offer_id) FILTER (WHERE NOT (offer_id = ANY($2::text[]))), '')) AS bam
       FROM sale_offers`, [moc, dai]);
  return rows[0] as { truoc: number; trong: number; bam: string };
}

test("PB20-DB đóng băng dải sát mốc 45 ngày", async () => {
  const lech: string[] = [];
  const { rows: m } = await pool.query(`SELECT (now() - interval '45 days')::text AS moc`);
  const moc = String(m[0].moc);
  const { rows: d } = await pool.query(
    `SELECT offer_id FROM sale_offers WHERE last_seen >= $1::timestamptz AND last_seen < $1::timestamptz + interval '6 hours'`, [moc]);
  const dai = d.map((r) => String(r.offer_id));
  const truoc = await soDai(moc, dai);
  const r = await pool.query(DONG_BANG, [moc]);
  console.log(`PB20-DB dời ${r.rowCount ?? 0} tin`);
  const sau = await soDai(moc, dai);
  for (const k of ["truoc", "trong", "bam"] as const) {
    if (truoc[k] !== sau[k]) lech.push(`PB20 đóng băng đổi tin ngoài dải: ${k} ${truoc[k]} ≠ ${sau[k]}`);
  }
  // Đếm dải theo MỐC ĐÃ CHỐT ($1), không theo now() mới: now() trôi vài giây nên tin ngay ngoài dải (mốc + 6 giờ, không được dời)
  // sẽ lọt vào cửa sổ đếm và chính ca này đỏ theo giờ (Mạnh trả lại PB23 vòng 1).
  const DEM_DAI = `SELECT count(*)::int AS n FROM sale_offers WHERE last_seen >= $1::timestamptz AND last_seen < $1::timestamptz + interval '6 hours'`;
  const { rows: con } = await pool.query(DEM_DAI, [moc]);
  if (con[0].n !== 0) lech.push(`PB20 đóng băng mốc 45 ngày hỏng: ${con[0].n} tin còn sát mốc`);
  // Đối chứng cùng lượt cho đúng lỗi ấy: cấy một tin ngay ngoài dải (mốc + 6 giờ + 1 giây), chờ now() trôi 1,5 giây — câu đếm theo
  // now() phải thấy nó (thước cũ đỏ), câu đếm theo mốc đã chốt thì không; trả tin về last_seen cũ.
  const { rows: mau } = await pool.query(
    `SELECT offer_id, last_seen::text AS ls FROM sale_offers WHERE last_seen >= $1::timestamptz + interval '1 day' ORDER BY offer_id LIMIT 1`, [moc]);
  if (!mau[0]) lech.push("PB20 đối chứng mốc trôi: không có tin để cấy");
  else {
    await pool.query(`UPDATE sale_offers SET last_seen = $1::timestamptz + interval '6 hours 1 second' WHERE offer_id = $2`, [moc, mau[0].offer_id]);
    try {
      await new Promise((r) => setTimeout(r, 1500));
      const theoNow = (await pool.query(
        `SELECT count(*)::int AS n FROM sale_offers WHERE last_seen >= now() - interval '45 days' AND last_seen < now() - interval '45 days' + interval '6 hours'`)).rows[0].n;
      const theoMoc = (await pool.query(DEM_DAI, [moc])).rows[0].n;
      if (theoNow < 1) lech.push(`PB20 đối chứng mốc trôi không đỏ: thước theo now() không thấy tin cấy (${theoNow})`);
      if (theoMoc !== 0) lech.push(`PB20 đóng băng mốc 45 ngày hỏng: ${theoMoc} tin còn sát mốc (đối chứng)`);
    } finally {
      await pool.query(`UPDATE sale_offers SET last_seen = $1::timestamptz WHERE offer_id = $2`, [mau[0].ls, mau[0].offer_id]);
    }
  }
  assert.deepEqual(lech, [], `PB20-DB ${lech.length} ô lệch:\n${lech.join("\n")}`);
});

// ── AC-1: bedroomsTotal — 11 giá trị × 2 đường = 22 ô ───────────────────────────────────────────────────────────────
const BED = ["2", "0", "abc", "2.5", "-1", "", "%20", "1e1", "0x2", "99999999999", "Infinity"];
const BED_HOP = new Set(["2", "0"]);
const DUONG: [string, string][] = [["thuong", "kind=sale"], ["gia-tot", "kind=sale&minBelowMedianPct=10"]];
const BED_CO_TIN = new Set(["2|thuong", "2|gia-tot", "0|thuong"]);

test("PB20-AC-1 bedroomsTotal ở biên", async () => {
  const lech: string[] = [];
  let so = 0;
  for (const [duong, q] of DUONG) {
    for (const v of BED) {
      so++;
      const nhan = `PB20 ô bedroomsTotal=${v} ${duong}`;
      const r = await goi(`${q}&bedroomsTotal=${v}`);
      if (!BED_HOP.has(v)) {
        lech400(nhan, r, "bedroomsTotal phải là số nguyên không âm", lech);
        continue;
      }
      if (r.status !== 200) { lech.push(`${nhan}: ${r.status} ${r.than?.error?.code ?? "-"} ≠ 200`); continue; }
      const d = r.than.data ?? [];
      if (BED_CO_TIN.has(`${v}|${duong}`) && d.length === 0) lech.push(`${nhan}: tập rỗng, đối chứng dương hỏng`);
      const sai = d.filter((x) => x.bedroomsTotal !== Number(v));
      if (sai.length > 0) lech.push(`${nhan}: ${sai.length} phần tử có bedroomsTotal khác ${v}`);
    }
  }
  // HT62: đối chứng dương nhắm khoá cấy, đối chứng âm cùng fixture.
  const lotBed = (x: string, n: number): [string, string] => [x, `PB20 khoá cấy ${x} lọt ở bedroomsTotal=${n}`];
  await soatCay("kind=sale&bedroomsTotal=2", [CAY.bed2Sau, CAY.bed2Nong], [lotBed(CAY.bed0, 2)], lech);
  await soatCay("kind=sale&minBelowMedianPct=10&bedroomsTotal=2", [CAY.bed2Sau], [lotBed(CAY.bed0, 2)], lech);
  await soatCay("kind=sale&bedroomsTotal=0", [CAY.bed0], [lotBed(CAY.bed2Sau, 0), lotBed(CAY.bed2Nong, 0)], lech);
  assert.equal(so, 22, "PB20-AC-1 số ô ≠ 22");
  assert.deepEqual(lech, [], `PB20-AC-1 ${lech.length} ô lệch:\n${lech.join("\n")}`);
});

// ── AC-2: minBelowMedianPct — 9 giá trị × 2 ngữ cảnh = 18 ô; kẹp 0–50 giữ (Hỏi-2) ────────────────────────────────────
const MIN = ["10", "-5", "60", "", "%20", "abc", "1e1", "0x10", "Infinity"];
const MIN_SO: Record<string, string> = { "-5": "0", "60": "50" }; // kẹp: cùng tập với giá trị kẹp tới
const NGU_CANH: [string, string][] = [["khong-bed", "kind=sale"], ["bed-2", "kind=sale&bedroomsTotal=2"]];

test("PB20-AC-2 minBelowMedianPct ở biên", async () => {
  const lech: string[] = [];
  let so = 0;
  for (const [ngu, q] of NGU_CANH) {
    for (const v of MIN) {
      so++;
      const nhan = `PB20 ô minBelowMedianPct=${v} ${ngu}`;
      const r = await goi(`${q}&minBelowMedianPct=${v}`);
      if (!["10", "-5", "60"].includes(v)) {
        lech400(nhan, r, "minBelowMedianPct phải là số", lech);
        continue;
      }
      if (r.status !== 200) { lech.push(`${nhan}: ${r.status} ${r.than?.error?.code ?? "-"} ≠ 200`); continue; }
      if (ngu === "khong-bed" && v === "10" && khoa(r.than).length === 0) lech.push(`${nhan}: tập rỗng, đối chứng dương hỏng`);
      const kep = MIN_SO[v];
      if (kep !== undefined) {
        const a = await tronTap(`${q}&minBelowMedianPct=${v}`), b = await tronTap(`${q}&minBelowMedianPct=${kep}`);
        if (ngu === "khong-bed" && b.length === 0) lech.push(`${nhan}: tập so (${kep}) rỗng, đối chứng dương hỏng`);
        if (JSON.stringify(a) !== JSON.stringify(b)) lech.push(`${nhan}: trọn tập khác trọn tập của ${kep} (${a.length} ≠ ${b.length})`);
      }
    }
  }
  // HT62: tin 30% có ở ngưỡng 10, tin 8% vắng ở ngưỡng 10 và có ở mức kẹp 0 (-5 kẹp về 0).
  const lot8 = (o: string): [string, string] => [CAY.bed2Nong, `PB20 khoá cấy 8% lọt ở ${o}`];
  await soatCay("kind=sale&minBelowMedianPct=10", [CAY.bed2Sau], [lot8("minBelowMedianPct=10")], lech);
  await soatCay("kind=sale&minBelowMedianPct=0", [CAY.bed2Sau, CAY.bed2Nong], [], lech);
  await soatCay("kind=sale&minBelowMedianPct=-5", [CAY.bed2Sau, CAY.bed2Nong], [], lech);
  assert.equal(so, 18, "PB20-AC-2 số ô ≠ 18");
  assert.deepEqual(lech, [], `PB20-AC-2 ${lech.length} ô lệch:\n${lech.join("\n")}`);
});

// ── AC-3: limit, offset — 7 giá trị × 2 tham số = 14 ô; kẹp limit 1–200 giữ (Hỏi-2) ──────────────────────────────────
const TRANG = ["10", "0", "500", "", "abc", "-1", "1.5"];
const META: Record<string, Record<string, number>> = {
  limit: { "10": 10, "0": 50, "500": 200 },
  offset: { "10": 10, "0": 0, "500": 500 },
};

test("PB20-AC-3 limit, offset ở biên", async () => {
  const lech: string[] = [];
  let so = 0;
  for (const p of ["limit", "offset"]) {
    for (const v of TRANG) {
      so++;
      const nhan = `PB20 ô ${p}=${v}`;
      const r = await goi(`kind=sale&${p}=${v}`);
      const mong = META[p][v];
      if (mong === undefined) {
        lech400(nhan, r, `${p} phải là số nguyên không âm`, lech);
        continue;
      }
      if (r.status !== 200) { lech.push(`${nhan}: ${r.status} ${r.than?.error?.code ?? "-"} ≠ 200`); continue; }
      if (r.than.meta?.[p] !== mong) lech.push(`${nhan}: meta.${p} ${r.than.meta?.[p]} ≠ ${mong}`);
    }
  }
  assert.equal(so, 14, "PB20-AC-3 số ô ≠ 14");
  assert.deepEqual(lech, [], `PB20-AC-3 ${lech.length} ô lệch:\n${lech.join("\n")}`);
});
