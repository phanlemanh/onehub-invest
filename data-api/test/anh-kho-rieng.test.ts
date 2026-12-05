/**
 * PB4 (anh-tin-qua-api-kho-rieng) — `/v1/listings` trả ảnh tin từ bảng ánh xạ kho riêng, không bao giờ URL ảnh của nguồn.
 *
 * Chạy trên DB thử oneinvest_suite_* — DB trống dựng từ migration (khuôn CI) hay bản chép máy thu:
 *   bash db/db-thu.sh oneinvest_suite_dapi_pb4 --chay sh -c 'cd data-api && node --import tsx --test test/anh-kho-rieng.test.ts'
 * HT62 (bay-ca-data-api-tu-cay-du-lieu): tệp LUÔN tự cấy một phường — 3 tin bán + 2 tin thuê dài (nguồn S06), 2 căn ngắn hạn,
 * dòng `media` S06 cho 2 tin bán + 2 tin thuê dài (host riêng của lượt `ht62-<hạt>.s06.invalid`), tin bán thứ ba không có dòng
 * nào — và chọn tin bằng `area=<phường cấy>`. Dọn theo tiền tố hạt ở `after()` (chạy cả khi ca đỏ) và đầu `before()`.
 * Bảng `media_public` là bảng GIẢ LẬP theo khuôn design §2.1 (Hỏi-1): test tự dựng, tự dọn; lược đồ mẫu và migration không
 * đổi. Mỗi ca gom mọi ô lệch rồi fail một lần; thông điệp ghim «PB4 …» để probe chiều đỏ (pha.mjs) đọc. Thông điệp không
 * bao giờ in host nguồn.
 */
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { after, before, test } from "node:test";

const url = process.env.DATABASE_URL ?? "";
const tenDb = url.split("?")[0].split("/").pop() ?? "";
if (!tenDb.includes("_suite_")) {
  throw new Error(`PB4 từ chối chạy: DATABASE_URL phải trỏ DB thử oneinvest_suite_* (đang là «${tenDb || "trống"}»)`);
}
delete process.env.DATA_API_KEYS;
delete process.env.LISTING_KEY_SECRET;
process.env.NODE_ENV = "test";
const ENV_GOC = process.env.MEDIA_PUBLIC_BASE_URL;

const { pool } = await import("../src/db/client.js");
const { default: app } = await import("../src/app.js");
const { listingKeySecret } = await import("../src/lib/listing-key.js");
const { LISTING_KEYS, MEDIA_KEYS } = await import("../src/contract/listing.js");

/** Gốc thùng công khai giả của test — tên miền `.invalid` không bao giờ trùng host nguồn. */
const GOC = "https://anh.pb4.invalid/kho/";
const HOST_GOC = new URL(GOC).host;

type Phan = Record<string, unknown>;
type Than = { data?: Phan[] | Phan; error?: { code: string } };
async function goi(duong: string): Promise<{ status: number; than: Than; van: string }> {
  const res = await app.request(duong);
  const van = await res.text();
  let than: Than = {};
  try {
    than = JSON.parse(van) as Than;
  } catch {
    /* thân không phải JSON: giữ rỗng, status nói lên */
  }
  return { status: res.status, than, van };
}
const ds = (t: Than) => (Array.isArray(t.data) ? t.data : []);

// ── HT62: fixture tự cấy ──────────────────────────────────────────────────────────────────────────────────────────────
const HAT = (process.env.HT62_HAT ?? String(process.pid)).replace(/[^0-9]/g, "").padStart(5, "0").slice(-5);
const TIEN_TO = `ht62-${HAT}-pb4-`;
const TT = `vn-ht62${HAT}pb4`;
const PH = `${TT}-phuong-1`;
const HOST_CAY = `ht62-${HAT}.s06.invalid`;
const BAN = [1, 2, 3].map((i) => `${TIEN_TO}ban-${i}`); // ban-1, ban-2 có dòng media; ban-3 không (đối chứng media null)
const THUE = [1, 2].map((i) => `${TIEN_TO}thue-${i}`);
const NGAN = [1, 2].map((i) => `${TIEN_TO}ngan-${i}`);
/** URL `media` đã cấy, nguyên văn — phải vắng trong thân trả về của mọi tin cấy. */
const URL_CAY: string[] = [];

/** Dọn mọi dòng mang hạt của tệp, con trước cha: media → lịch sử giá (trigger history_tin_moi) → tin → căn ngắn hạn → khu. */
async function donCay() {
  await pool.query(`DELETE FROM media WHERE resource_record_key LIKE $1`, [`${TIEN_TO}%`]);
  await pool.query(`DELETE FROM history_transactional WHERE resource_record_key LIKE $1`, [`${TIEN_TO}%`]);
  await pool.query(`DELETE FROM sale_offer_records WHERE offer_id LIKE $1`, [`${TIEN_TO}%`]);
  await pool.query(`DELETE FROM listing_records WHERE id LIKE $1`, [`${TIEN_TO}%`]);
  await pool.query(`DELETE FROM areas WHERE id LIKE $1`, [`${TT}%`]);
}
async function cayFixture() {
  await pool.query(`INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES ($1, NULL, 'market', $3, 'vn'), ($2, $1, 'submarket', $4, 'vn')`,
    [TT, PH, `HT62 Thị trường ${HAT}`, `HT62 Phường ${HAT}`]);
  const tin = [...BAN.map((k) => [k, "sale", 3_500_000_000, 50_000_000]), ...THUE.map((k) => [k, "rent_lt", 15_000_000, 214_285])] as const;
  for (const [oid, kind, gia, perm2] of tin) {
    await pool.query(
      `INSERT INTO sale_offer_records (offer_id, kind, area_id, price_vnd, area_m2, price_perm2, bedrooms, bathrooms, confidence,
         first_seen, last_seen, n_reposts, source, property_type, latitude, longitude, offer_status)
       VALUES ($1, $2, $3, $4, 70, $5, 2, 2, 'high', '2026-11-01T00:00:00Z', now() - interval '1 day', 1, 'S06', 'apartment',
         21.03, 105.85, 'active')`,
      [oid, kind, PH, gia, perm2],
    );
  }
  for (const [i, id] of NGAN.entries()) {
    await pool.query(
      `INSERT INTO listing_records (id, area_id, name, room_type, property_type, bedrooms, price_listed, last_seen, photo_urls)
       VALUES ($1, $2, $3, 'entire_home', 'apartment', 1, 900000, current_date, NULL)`,
      [id, PH, `HT62 Căn ngắn hạn ${HAT}-${i + 1}`],
    );
  }
  for (const oid of [BAN[0], BAN[1], ...THUE]) {
    for (const order of [1, 2]) {
      const u = `https://${HOST_CAY}/${oid}/${order}.webp`;
      URL_CAY.push(u);
      await pool.query(
        `INSERT INTO media (media_key, resource_record_key, originating_system_name, originating_system_resource_record_key, media_url, media_order)
         VALUES ($1, $2, 'S06', $3, $4, $5)`,
        [`${oid}-m${order}`, oid, `${oid}-nguon`, u, order],
      );
    }
  }
}

// ── Bốn tin để cấy: hai tin bán, một thuê dài, một ngắn hạn — chọn trong phường cấy (HT62), trang xếp theo listingKey ──────
type Tin = { kind: string; listingKey: string; nguon: string; khoa: string; trang: string };
const TIN: Tin[] = [];
const DOI_CHUNG: Record<string, string[]> = {}; // kind → listingKey các tin không ánh xạ trên cùng trang
const KIND = ["sale", "rent_lt", "rent_st"] as const;
const SO_TIN: Record<string, number> = { sale: 2, rent_lt: 1, rent_st: 1 };
const loiChon: string[] = [];

/** Dòng ánh xạ hợp lệ: ba ảnh mỗi tin, cấy theo thứ tự đảo (order 3, 2, 1). */
type DongAnh = { media_key: string; nguon: string; khoa: string; order: number; object_key: string; w: number | null; h: number | null };
const HOP: DongAnh[] = [];

async function dungBang(dong: DongAnh[]) {
  await pool.query(`DROP TABLE IF EXISTS media_public`);
  await pool.query(`CREATE TABLE media_public (
    media_key text PRIMARY KEY, originating_system_name text NOT NULL, resource_record_key text NOT NULL,
    media_order int, object_key text NOT NULL, image_width int, image_height int)`);
  for (const d of dong) {
    await pool.query(
      `INSERT INTO media_public (media_key, originating_system_name, resource_record_key, media_order, object_key, image_width, image_height)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [d.media_key, d.nguon, d.khoa, d.order, d.object_key, d.w, d.h],
    );
  }
}
const boBang = () => pool.query(`DROP TABLE IF EXISTS media_public`);
function datGoc(v: string | undefined) {
  if (v === undefined) delete process.env.MEDIA_PUBLIC_BASE_URL;
  else process.env.MEDIA_PUBLIC_BASE_URL = v;
}

before(async () => {
  await boBang();
  datGoc(undefined);
  await donCay();
  await cayFixture();
  const secret = listingKeySecret();
  for (const kind of KIND) {
    const trang = `/v1/listings?kind=${kind}&area=${PH}`;
    const r = await goi(trang);
    const d = ds(r.than);
    if (r.status !== 200 || d.length < SO_TIN[kind] + 1) {
      loiChon.push(`PB4 không có tin để cấy: ${kind} (${r.status}, ${d.length} tin)`);
      continue;
    }
    for (const x of d.slice(0, SO_TIN[kind])) {
      const listingKey = String(x.listingKey);
      let khoa = listingKey;
      if (kind === "rent_st") {
        const { rows } = await pool.query(
          `SELECT id FROM listings WHERE substr(encode(hmac('S01|' || id, $1::text, 'sha256'), 'hex'), 1, 16) = $2`,
          [secret, listingKey],
        );
        if (!rows[0]) { loiChon.push(`PB4 không có tin để cấy: rent_st (khoá ${listingKey} không ra id)`); continue; }
        khoa = String(rows[0].id);
      }
      TIN.push({ kind, listingKey, nguon: String(x.originatingSystemName ?? ""), khoa, trang });
    }
    DOI_CHUNG[kind] = d.slice(SO_TIN[kind]).map((x) => String(x.listingKey));
  }
  for (const t of TIN) {
    for (const order of [3, 2, 1]) {
      HOP.push({
        media_key: `pb4-${randomBytes(6).toString("hex")}`,
        nguon: t.nguon,
        khoa: t.khoa,
        order,
        object_key: `${randomBytes(10).toString("hex")}.webp`,
        w: order === 2 ? null : 320 * order,
        h: order === 2 ? null : 240 * order,
      });
    }
  }
});

after(async () => {
  try {
    await boBang();
    await donCay();
  } finally {
    datGoc(ENV_GOC);
    await pool.end();
  }
});

/** Mảng ảnh kỳ vọng của một tin theo các dòng hợp lệ và một gốc. */
function mong(t: Tin, g: string) {
  return HOP.filter((d) => d.nguon === t.nguon && d.khoa === t.khoa)
    .sort((a, b) => a.order - b.order)
    .map((d) => ({ mediaKey: d.media_key, order: d.order, mediaUrl: g + d.object_key, mediaCategory: "Photo", imageWidth: d.w, imageHeight: d.h }));
}
/** media của bốn tin ở danh sách (trang của kind) và chi tiết. */
async function anhBonTin(): Promise<Array<{ t: Tin; duong: string; status: number; media: unknown }>> {
  const ra: Array<{ t: Tin; duong: string; status: number; media: unknown }> = [];
  const trang = new Map<string, { status: number; than: Than }>();
  for (const t of TIN) {
    if (!trang.has(t.trang)) trang.set(t.trang, await goi(t.trang));
    const p = trang.get(t.trang)!;
    const x = ds(p.than).find((y) => y.listingKey === t.listingKey);
    ra.push({ t, duong: "danh-sach", status: p.status, media: x ? x.media : "«không thấy tin»" });
    const c = await goi(`/v1/listings/${t.listingKey}`);
    const cd = c.than.data as Phan | undefined;
    ra.push({ t, duong: "chi-tiet", status: c.status, media: cd && !Array.isArray(cd) ? cd.media : "«không thấy tin»" });
  }
  return ra;
}

test("PB4-AC-1 ảnh từ bảng ánh xạ", async () => {
  const lech = [...loiChon];
  await dungBang(HOP);
  datGoc(GOC);
  let so = 0;
  const theoTin = new Map<string, string[]>();
  for (const o of await anhBonTin()) {
    const nhan = `PB4 ảnh ${o.t.listingKey} ${o.duong}`;
    const m = mong(o.t, GOC);
    if (o.status !== 200) lech.push(`${nhan}: ${o.status} ≠ 200`);
    else if (JSON.stringify(o.media) !== JSON.stringify(m)) lech.push(`${nhan}: ${JSON.stringify(o.media)} ≠ ${JSON.stringify(m)}`);
    theoTin.set(o.t.listingKey, [...(theoTin.get(o.t.listingKey) ?? []), JSON.stringify(o.media)]);
  }
  for (const [k, v] of theoTin) {
    so++;
    if (v.length !== 2 || v[0] !== v[1]) lech.push(`PB4 ảnh ${k} danh-sach/chi-tiet: hai đường ra hai mảng khác nhau`);
  }
  // Đối chứng: tin không ánh xạ trên cùng trang có media null.
  let doiChung = 0;
  for (const kind of KIND) {
    const r = await goi(`/v1/listings?kind=${kind}&area=${PH}`);
    for (const x of ds(r.than)) {
      if (!(DOI_CHUNG[kind] ?? []).includes(String(x.listingKey))) continue;
      doiChung++;
      if (x.media !== null) lech.push(`PB4 ảnh ${x.listingKey} danh-sach: ${JSON.stringify(x.media)} ≠ null (tin không ánh xạ)`);
    }
  }
  if (doiChung < 1) lech.push("PB4 ảnh: không có tin đối chứng không ánh xạ");
  // Khoá nối: mã nguồn S0x của tin bán, thuê dài hạn bằng mã bộ ghi hiện có ghi trong bảng media cho cùng tin. Bộ so phải
  // đối chiếu được ≥ 1 cặp thật (tin có dòng media) và bắt được một cặp lệch cấy — không thì «xanh mà không kiểm gì» (vòng 1).
  const soKhoaNoi = async (cap: Array<[string, string, string]>) => {
    const ra: string[] = [];
    let doi = 0;
    for (const [nhan, khoa, nguon] of cap) {
      const { rows } = await pool.query(`SELECT DISTINCT originating_system_name AS n FROM media WHERE resource_record_key = $1`, [khoa]);
      if (rows.length) doi++;
      for (const r of rows) if (r.n !== nguon) ra.push(`PB4 ảnh ${nhan} khoá nối: media ghi «${r.n}» ≠ «${nguon}»`);
    }
    return { ra, doi };
  };
  const banThue = TIN.filter((x) => x.kind !== "rent_st");
  for (const t of banThue) if (!/^S[0-9]{2}$/.test(t.nguon)) lech.push(`PB4 ảnh ${t.listingKey} khoá nối: nguồn «${t.nguon}» không dạng S0x`);
  const kn = await soKhoaNoi(banThue.map((t) => [t.listingKey, t.khoa, t.nguon]));
  lech.push(...kn.ra);
  let doi = kn.doi;
  if (doi < 1) {
    // Ba tin đầu trang không có dòng media: đối chiếu trên mẫu tin hiển thị có dòng media (vẫn đi qua API để lấy nguồn).
    const { rows: mau } = await pool.query(
      `SELECT DISTINCT m.resource_record_key AS k FROM media m JOIN sale_offers o ON o.offer_id = m.resource_record_key
        WHERE o.kind IN ('sale', 'rent_lt') ORDER BY 1 LIMIT 20`);
    const cap: Array<[string, string, string]> = [];
    for (const r of mau) {
      const c = await goi(`/v1/listings/${r.k}`);
      const d = c.than.data as Phan | undefined;
      if (c.status === 200 && d && !Array.isArray(d)) cap.push([String(r.k), String(r.k), String(d.originatingSystemName ?? "")]);
    }
    const k2 = await soKhoaNoi(cap);
    lech.push(...k2.ra);
    doi = k2.doi;
  }
  if (doi < 1) lech.push("PB4 ảnh khoá nối: không đối chiếu được tin nào có dòng media");
  const { rows: mot } = await pool.query(`SELECT resource_record_key AS k, originating_system_name AS n FROM media WHERE originating_system_name ~ '^S[0-9]{2}$' LIMIT 1`);
  if (mot[0]) {
    const sai = (await soKhoaNoi([["cay-lech", String(mot[0].k), mot[0].n === "S98" ? "S97" : "S98"]])).ra;
    if (sai.length !== 1) lech.push("PB4 ảnh khoá nối: bộ so không bắt được cặp lệch cấy");
  } else lech.push("PB4 ảnh khoá nối: bảng media không có dòng để cấy cặp lệch");
  assert.equal(so, 4, `PB4-AC-1 số tin assert ≠ 4${lech.length ? `\n${lech.join("\n")}` : ""}`);
  assert.deepEqual(lech, [], `PB4-AC-1 ${lech.length} ô lệch:\n${lech.join("\n")}`);
});

/** Host nguồn rút lúc chạy từ bảng media và listings.photo_urls (không viết trong test). */
async function hostNguon(): Promise<string[]> {
  const ra = new Set<string>();
  const them = (u: string) => {
    try {
      const h = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(u) ? u : `https://${u.replace(/^\/+/, "")}`).host.toLowerCase();
      if (h && h.includes(".")) ra.add(h);
    } catch {
      /* chuỗi không phải URL: bỏ */
    }
  };
  const { rows: a } = await pool.query(`SELECT DISTINCT substring(media_url from '^[a-zA-Z]+://[^/?#]+') AS u FROM media WHERE media_url IS NOT NULL`);
  for (const r of a) if (r.u) them(String(r.u));
  const { rows: b } = await pool.query(
    `SELECT DISTINCT split_part(regexp_replace(x, '^[a-zA-Z]+://', ''), '/', 1) AS u
       FROM listings l, jsonb_array_elements_text(CASE WHEN jsonb_typeof(l.photo_urls) = 'array' THEN l.photo_urls ELSE '[]'::jsonb END) x`,
  );
  for (const r of b) if (r.u) them(String(r.u));
  ra.delete(HOST_GOC);
  return [...ra];
}
const demHost = (van: string, hosts: string[]) => {
  const v = van.toLowerCase();
  return hosts.reduce((n, h) => n + (v.split(h).length - 1), 0);
};

/** Mọi đường GET không tham số đường dẫn khai trong /openapi.json. */
async function duongKhongThamSo(): Promise<string[]> {
  const r = await goi("/openapi.json");
  const paths = (JSON.parse(r.van) as { paths: Record<string, Record<string, unknown>> }).paths;
  return Object.entries(paths).filter(([p, m]) => m.get && !p.includes("{")).map(([p]) => p);
}

test("PB4-AC-2 lưới chặn URL nguồn", async () => {
  const lech = [...loiChon];
  const hosts = await hostNguon();
  if (hosts.length < 1) lech.push("PB4 lọt host nguồn: tập host nguồn rỗng — bộ quét không có gì để đếm");
  const { rows: mu } = await pool.query(`SELECT media_url FROM media WHERE media_url ~ '^https?://' LIMIT 1`);
  const urlNguon = String(mu[0]?.media_url ?? `https://${hosts[0] ?? "x.invalid"}/a.webp`);
  const hostMot = new URL(urlNguon).host;
  // Đối chứng dương của bộ quét: ba chuỗi cấy mang host nguồn → đếm đúng 3.
  const cay = [`{"mediaUrl":"${urlNguon}"}`, `x ${hostMot.toUpperCase()} y`, `//${hostMot}/z.webp`];
  const thay = cay.filter((s) => demHost(s, hosts) >= 1).length;
  if (thay !== 3) lech.push(`PB4 bộ quét host không thấy chuỗi cấy: ${thay}/3`);

  const HONG = [
    ["url-day-du", urlNguon],
    ["hai-gach", `//${hostMot}/x.webp`],
    ["len-thu-muc", "../x.webp"],
    ["len-hai-cap", "a/../../x.webp"],
    ["rong", ""],
    ["co-query", `x.webp?u=${urlNguon}`],
  ] as const;
  const hong: DongAnh[] = [];
  for (const t of TIN) {
    for (const [o, k] of HONG) {
      hong.push({ media_key: `pb4-hong-${o}-${randomBytes(4).toString("hex")}`, nguon: t.nguon, khoa: t.khoa, order: 0, object_key: k, w: null, h: null });
    }
  }
  await dungBang([...HOP, ...hong]);
  datGoc(GOC);
  const tenO = new Map(hong.map((d) => [d.media_key, d.media_key.split("-")[2]]));
  // (a) mỗi dòng hỏng bị bỏ: mảng chỉ còn dòng hợp lệ của AC-1.
  for (const o of await anhBonTin()) {
    const arr = Array.isArray(o.media) ? (o.media as Phan[]) : [];
    for (const a of arr) {
      if (tenO.has(String(a.mediaKey))) lech.push(`PB4 dòng hỏng lọt: ${o.t.listingKey} ${tenO.get(String(a.mediaKey))} (${o.duong})`);
    }
    if (JSON.stringify(o.media) !== JSON.stringify(mong(o.t, GOC))) lech.push(`PB4 dòng hỏng lọt: ${o.t.listingKey} mảng ${o.duong} khác mảng hợp lệ`);
  }
  // (b) quan hệ host, (c) bộ quét host: danh sách ba kind, chi tiết bốn tin, mọi đường GET không tham số.
  const duong = [...KIND.map((k) => `/v1/listings?kind=${k}`), ...KIND.map((k) => `/v1/listings?kind=${k}&area=${PH}`),
    ...TIN.map((t) => `/v1/listings/${t.listingKey}`), ...(await duongKhongThamSo())];
  // HT62: chuỗi URL media đã cấy, nguyên văn, vắng trong thân trả về của mọi tin cấy (danh sách phường cấy + chi tiết từng tin).
  if (!hosts.includes(HOST_CAY)) lech.push(`PB4 lọt host nguồn: host cấy ${HOST_CAY} không có trong tập host rút từ bảng media`);
  const tinCay = [...KIND.map((k) => `/v1/listings?kind=${k}&area=${PH}`), ...TIN.map((t) => `/v1/listings/${t.listingKey}`)];
  for (const d of tinCay) {
    const van = (await goi(d)).van;
    for (const u of URL_CAY) if (van.includes(u)) lech.push(`PB4 URL cấy ${u} lọt ở ${d}`);
  }
  let phanTuAnh = 0;
  for (const d of duong) {
    const r = await goi(d);
    if (r.status >= 500) lech.push(`PB4 lọt host nguồn: ${d} trả ${r.status}`);
    const n = demHost(r.van, hosts);
    if (n > 0) lech.push(`PB4 lọt host nguồn: ${d} ${n} lần`);
    const phan = Array.isArray(r.than.data) ? r.than.data : r.than.data ? [r.than.data] : [];
    for (const p of phan) {
      if (!Array.isArray(p?.media)) continue;
      for (const a of p.media as Phan[]) {
        phanTuAnh++;
        let h = "";
        try { h = new URL(String(a.mediaUrl)).host; } catch { /* không phải URL */ }
        if (h !== HOST_GOC) lech.push(`PB4 host ảnh khác gốc: ${d} ${String(p.listingKey)}`);
      }
    }
  }
  if (phanTuAnh < TIN.length * 3) lech.push(`PB4 host ảnh khác gốc: đếm ${phanTuAnh} phần tử ảnh < ${TIN.length * 3}`);
  assert.deepEqual(lech, [], `PB4-AC-2 ${lech.length} ô lệch:\n${lech.join("\n")}`);
});

test("PB4-AC-3 đóng khi thiếu", async () => {
  const lech = [...loiChon];
  const O: Array<{ o: string; bang: boolean; goc: string | undefined }> = [
    { o: "a", bang: false, goc: GOC },
    { o: "b", bang: true, goc: undefined },
    { o: "c", bang: true, goc: "http://anh.pb4.invalid/kho/" },
    { o: "d", bang: true, goc: "https://anh.pb4.invalid/kho/?x=1" },
  ];
  let so = 0;
  for (const o of O) {
    so++;
    if (o.bang) await dungBang(HOP);
    else await boBang();
    datGoc(o.goc);
    for (const x of await anhBonTin()) {
      if (x.status !== 200 || x.media !== null) {
        lech.push(`PB4 ô môi trường ${o.o}: ${x.status} media ${JSON.stringify(x.media)} ${x.t.listingKey} ${x.duong} ≠ 200 media null`);
      }
    }
    if (o.bang) {
      // Đối chứng: cùng bảng cùng dòng với gốc hợp lệ ra mảng ở bốn tin.
      datGoc(GOC);
      const dc = await anhBonTin();
      const co = new Set(dc.filter((x) => Array.isArray(x.media) && (x.media as unknown[]).length > 0).map((x) => x.t.listingKey));
      if (co.size !== 4) lech.push(`PB4 ô môi trường ${o.o}: đối chứng hỏng (${co.size}/4 tin có mảng)`);
    }
  }
  await boBang();
  assert.equal(so, 4, "PB4-AC-3 số ô ≠ 4");
  assert.deepEqual(lech, [], `PB4-AC-3 ${lech.length} ô lệch:\n${lech.join("\n")}`);
});

test("PB4-AC-4 hợp đồng khoá ảnh", async () => {
  const lech = [...loiChon];
  const k = LISTING_KEYS.find((x) => x.key === "media");
  if (!k || k.type !== "array") lech.push("PB4 hợp đồng khoá: LISTING_KEYS.media type lệch");
  if (!k || !/bảng ánh xạ kho riêng/.test(k.why) || !/null/.test(k.why)) lech.push("PB4 hợp đồng khoá: LISTING_KEYS.media why lệch");
  const MONG = ["mediaKey", "order", "mediaUrl", "mediaCategory", "imageWidth", "imageHeight"];
  if (JSON.stringify([...MEDIA_KEYS]) !== JSON.stringify(MONG)) lech.push("PB4 hợp đồng khoá: MEDIA_KEYS lệch");
  const api = JSON.parse((await goi("/openapi.json")).van) as { components: { schemas: { Listing: { properties: Record<string, Phan> } } } };
  const m = api.components.schemas.Listing.properties.media as { type?: string[]; items?: { type?: string; required?: string[] } } | undefined;
  if (!m || !m.type?.includes("array") || !m.type?.includes("null")) lech.push("PB4 hợp đồng khoá: openapi media.type lệch");
  if (m?.items?.type !== "object") lech.push("PB4 hợp đồng khoá: openapi media.items.type lệch");
  if (JSON.stringify(m?.items?.required) !== JSON.stringify(MONG)) lech.push("PB4 hợp đồng khoá: openapi media.items.required lệch");
  await dungBang(HOP);
  datGoc(GOC);
  let dem = 0;
  for (const o of await anhBonTin()) {
    for (const a of Array.isArray(o.media) ? (o.media as Phan[]) : []) {
      dem++;
      if (JSON.stringify(Object.keys(a)) !== JSON.stringify(MONG)) lech.push(`PB4 hợp đồng khoá: phần tử ảnh ${o.t.listingKey} ${o.duong} lệch`);
    }
  }
  if (dem < 1) lech.push("PB4 hợp đồng khoá: phần tử ảnh trả về lệch (không có phần tử nào)");
  await boBang();
  assert.deepEqual(lech, [], `PB4-AC-4 ${lech.length} ô lệch:\n${lech.join("\n")}`);
});
