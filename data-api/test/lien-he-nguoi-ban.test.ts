/**
 * PB18 (`_acceptance/data-api-lien-he-nguoi-ban-trong-tin`): khoá có lớp L3 nhận khối `listAgent` (memberFullName,
 * memberPreferredPhone E.164, phoneBasis) trong tin của /v1/listings và /v1/listings/:listingKey, trong hạn mức tin có liên hệ
 * mỗi ngày theo khách (Hỏi-1, khuyến nghị); thiếu L3 không nhận; vượt hay đếm lỗi thì tin vẫn trả không khối; cột cấm không ra.
 *
 * Chạy trên cụm dùng một lần dựng từ migration (có 141), tuần tự:
 *   bash db/db-thu.sh oneinvest_suite_pb18 --chay-trong sh -c 'cd data-api && node --import tsx --test --test-concurrency=1 test/lien-he-nguoi-ban.test.ts'
 * Khoá tạo bằng bên viết thật (`taoKhachVaKhoa`). Mọi lỗi của một ca gom rồi báo một lần (probe pha.mjs đếm thông điệp ghim).
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const url = process.env.DATABASE_URL ?? "";
const tenDb = url.split("?")[0].split("/").pop() ?? "";
if (!tenDb.includes("_suite_")) throw new Error(`PB18 từ chối chạy: DATABASE_URL phải trỏ DB thử oneinvest_suite_* (đang là «${tenDb || "trống"}»)`);
delete process.env.DATA_API_KEYS;
delete process.env.LISTING_KEY_SECRET;
process.env.NODE_ENV = "test";
process.env.DATA_API_AUTH = "db";
// PB31: bản chạy tự khai — chế độ tra DB đòi DATA_API_ENVIRONMENT; các ca cũ chạy như bản thật.
process.env.DATA_API_ENVIRONMENT = "live";

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
// Cột cấm thứ ba mang tên nền tảng nhắn tin của S03: tên rút lúc chạy từ db/migrations qua bộ đọc tầng A (ngoài data-api/),
// để cây data-api/ — bản công khai — không chứa tên nguồn thật (bộ soát PB5). Nạp trong ca AC-5, không ở mức tệp: các ca
// khác không cần tệp nào ngoài data-api/ (như AC-7 chỉ cần pipeline/mappings.yaml).
async function cotUid(): Promise<string> {
  const tangA = await import(pathToFileURL(path.join(GOC, "scripts/lib/tier-a-source-names.mjs")).href);
  const cot = `${tangA.fold(tangA.sourceRegistrySeeds(GOC).find((e: { code: string }) => e.code === "S03").realName)}_uid`;
  if (!/^[a-z][a-z0-9_]*$/.test(cot)) throw new Error("PB18: tên cột cấm rút từ migration không hợp lệ");
  return cot;
}
const { pool } = await import("../src/db/client.js");
const { default: app } = await import("../src/app.js");
const authMod = await import("../src/middleware/auth.js");
const kk = await import("../src/lib/khoa-khach.js");
const ct = await import("../src/contract/listing.js");

const sql = async (q: string, p: unknown[] = []) => (await pool.query(q, p)).rows as Record<string, any>[];
const HAT = String(process.pid).padStart(5, "0").slice(-5);
const TT = `vn-pb18${HAT}`;
const PH = `${TT}-phuong-1`;
const oid = (s: string) => `pb18-${HAT}-${s}`;
const NGAN = `abnb_8${HAT}77101`;
const CANH = `CANH-PB18-${randomUUID()}`;
const SO_CANH = "+84900000018";
const TREN_TIN = { seller_phone: { rule_id: "s06-so-tren-tin" } };

// Bảy tin có liên hệ (thứ tự listingKey = thứ tự trang) + các dạng biên + tin ẩn.
const TIN: { k: string; source: string; ten: string | null; so: string | null; prov: object | null; mong: object | null }[] = [
  { k: oid("a1"), source: "S06", ten: "Anh Một", so: "+84911000001", prov: TREN_TIN, mong: { memberFullName: "Anh Một", memberPreferredPhone: "+84911000001", phoneBasis: "posted" } },
  { k: oid("a2"), source: "S06", ten: "Chị Hai", so: "+84911000002", prov: null, mong: { memberFullName: "Chị Hai", memberPreferredPhone: "+84911000002", phoneBasis: "linked" } },
  { k: oid("a3"), source: "S03", ten: "Anh Ba", so: "+84911000003", prov: null, mong: { memberFullName: "Anh Ba", memberPreferredPhone: "+84911000003", phoneBasis: "posted" } },
  { k: oid("a4"), source: "S03", ten: "Chị Bốn", so: "+84911000004", prov: { seller_phone: { rule_id: "s03-qua-nguoi-dang" } }, mong: { memberFullName: "Chị Bốn", memberPreferredPhone: "+84911000004", phoneBasis: "linked" } },
  { k: oid("a5"), source: "S05", ten: "Anh Năm", so: "+84911000005", prov: null, mong: { memberFullName: "Anh Năm", memberPreferredPhone: "+84911000005", phoneBasis: "posted" } },
  { k: oid("b1-so-lech"), source: "S06", ten: "Anh Lệch", so: "0911000006", prov: TREN_TIN, mong: { memberFullName: "Anh Lệch", memberPreferredPhone: null, phoneBasis: null } },
  { k: oid("b2-chi-ten"), source: "S06", ten: "Chị Tên", so: null, prov: null, mong: { memberFullName: "Chị Tên", memberPreferredPhone: null, phoneBasis: null } },
  { k: oid("b3-khong"), source: "S06", ten: null, so: null, prov: null, mong: null },
  // Tên chỉ khoảng trắng, số lệch khuôn: không gì dùng được → không khối, không tính hạn mức (soát mã vòng 2, R2-1).
  { k: oid("b4-trong-lech"), source: "S06", ten: "  ", so: "0911000007", prov: TREN_TIN, mong: null },
];
const AN = [{ k: oid("z-s02"), source: "S02" }, { k: oid("z-s08"), source: "S08" }];
const CO_LIEN_HE = TIN.filter((t) => t.mong !== null);

async function cayTin(k: string, source: string, ten: string | null, so: string | null, prov: object | null) {
  await sql(
    `INSERT INTO sale_offer_records (offer_id, kind, area_id, price_vnd, area_m2, price_perm2, bedrooms, confidence, first_seen, last_seen,
       n_reposts, source, property_type, offer_status, seller_name, seller_phone, field_provenance)
     VALUES ($1, 'sale', $2, 5000000000, 70, 71428571, 2, 'high', '2026-11-01T00:00:00Z', now(), 1, $3, 'apartment', 'active', $4, $5, $6)`,
    [k, PH, source, ten, so, JSON.stringify(prov ?? {})],
  );
}

before(async () => {
  await sql(`INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES ($1, NULL, 'market', $3, 'vn'), ($2, $1, 'submarket', $4, 'vn')`,
    [TT, PH, `PB18 Thị trường ${HAT}`, `PB18 Phường ${HAT}`]);
  for (const t of TIN) await cayTin(t.k, t.source, t.ten, t.so, t.prov);
  for (const t of AN) await cayTin(t.k, t.source, `Tên ẩn ${CANH}`, SO_CANH, null);
  await sql(`INSERT INTO listings (id, area_id, name, room_type, property_type, bedrooms, bathrooms, accommodates, price_listed, minimum_nights,
               latitude, longitude, last_seen, review_count) VALUES ($1, $2, 'PB18 Căn ngắn hạn', 'Entire home/apt', 'Apartment', 1, 1, 2, 900000, 1, 21.03, 105.85, now(), 0)`,
    [NGAN, PH]);
});
after(async () => {
  await pool.end();
});

async function khoa(o: { layers?: string[]; contact?: number; client?: string }) {
  if (o.client) {
    const khoaMoi = kk.taoKhoa();
    const r = await sql("INSERT INTO api_keys (client_id, key_prefix, key_hash, created_by) VALUES ($1,$2,$3,'pb18') RETURNING id", [o.client, kk.tienToKhoa(khoaMoi), kk.bamKhoa(khoaMoi)]);
    return { khoa: khoaMoi, keyId: String(r[0].id), clientId: o.client };
  }
  const c = await pool.connect();
  try {
    return await kk.taoKhachVaKhoa(c, { orgName: `PB18 ${randomUUID().slice(0, 6)}`, kind: "partner", createdBy: "pb18", layers: o.layers ?? ["L0", "L2", "L3"], dailyContactQuota: o.contact ?? 1000 });
  } finally {
    c.release();
  }
}
async function goi(duong: string, k?: string) {
  const res = await app.request(duong, k ? { headers: { authorization: `Bearer ${k}` } } : {});
  const vanBan = await res.text();
  let than: any = null;
  try {
    than = JSON.parse(vanBan);
  } catch {
    than = null;
  }
  return { status: res.status, than, vanBan, h: res.headers };
}
const TRANG = `/v1/listings?area=${PH}&limit=200`;
const TRANG5 = `/v1/listings?area=${PH}&kind=sale&limit=5`; // năm tin đầu theo listingKey: a1..a5, đều có liên hệ
const lienHe = async (keyId: string) => Number((await sql("SELECT coalesce(sum(contact_listings),0)::int n FROM api_usage_daily WHERE key_id = $1", [keyId]))[0].n);
const soKhoi = (data: any[]) => data.filter((d) => "listAgent" in d).length;

test("PB18-AC-1 khoá L3 nhận listAgent ở hai đường", async () => {
  const loi: string[] = [];
  const k = await khoa({});
  const r = await goi(TRANG, k.khoa);
  if (r.status !== 200) loi.push(`PB18 listAgent sai: trang ${r.status}`);
  const theo = (data: any[], key: string) => data.find((d) => d.listingKey === key);
  let soO = 0;
  for (const t of TIN) {
    for (const [duong, d] of [["trang", theo(r.than?.data ?? [], t.k)], ["chi-tiet", (await goi(`/v1/listings/${t.k}`, k.khoa)).than?.data]] as const) {
      soO += 1;
      // Đọc độc lập dòng DB.
      const [db] = await sql("SELECT seller_name, seller_phone, seller_phone_inferred FROM sale_offers WHERE offer_id = $1", [t.k]);
      if (!d) { loi.push(`PB18 listAgent sai: ${t.k} ${duong} thiếu tin`); continue; }
      if (t.mong === null) {
        if ("listAgent" in d) loi.push(`PB18 listAgent sai: ${t.k} ${duong} có khối khi không liên hệ`);
        continue;
      }
      const la = d.listAgent;
      if (!la) { loi.push(`PB18 listAgent sai: ${t.k} ${duong} thiếu khối`); continue; }
      if (JSON.stringify(Object.keys(la).sort()) !== JSON.stringify([...ct.LIST_AGENT_KEYS].sort())) loi.push(`PB18 listAgent sai: ${t.k} ${duong} khoá thừa`);
      if (la.memberFullName !== db.seller_name) loi.push(`PB18 listAgent sai: ${t.k} memberFullName`);
      for (const [kk2, v] of Object.entries(t.mong)) if (la[kk2] !== v) loi.push(`PB18 listAgent sai: ${t.k} ${kk2}`);
    }
  }
  assert.equal(soO, TIN.length * 2);
  const nh = r.than?.data?.find((d: any) => d.kind === "rent_st");
  if (!nh) loi.push("PB18 listAgent sai: thiếu tin ngắn hạn đối chứng");
  else if ("listAgent" in nh) loi.push("PB18 listAgent sai: tin ngắn hạn có khối");
  assert.equal(loi.length, 0, loi.join(" | "));
});

test("PB18-AC-2 thiếu L3 hay chế độ mở không nhận", async () => {
  const loi: string[] = [];
  const k = await khoa({ layers: ["L0", "L1", "L2"] });
  const kiem = (lo: string, v: { than: any; vanBan: string }) => {
    if ((v.than?.data ? [].concat(v.than.data) : []).some((d: any) => "listAgent" in d)) loi.push(`PB18 lộ liên hệ khi thiếu L3: ${lo} khối`);
    for (const t of CO_LIEN_HE) if ((t.so && v.vanBan.includes(t.so)) || (t.ten && v.vanBan.includes(t.ten))) loi.push(`PB18 lộ liên hệ khi thiếu L3: ${lo} ${t.k}`);
  };
  kiem("trang thiếu-L3", await goi(TRANG, k.khoa));
  kiem("chi-tiet thiếu-L3", await goi(`/v1/listings/${TIN[0].k}`, k.khoa));
  if ((await lienHe(k.keyId)) !== 0) loi.push("PB18 lộ liên hệ khi thiếu L3: có đếm");
  process.env.DATA_API_AUTH = "off";
  try {
    kiem("trang mở", await goi(TRANG));
    kiem("chi-tiet mở", await goi(`/v1/listings/${TIN[0].k}`));
  } finally {
    process.env.DATA_API_AUTH = "db";
  }
  const l3 = await khoa({});
  if (soKhoi((await goi(TRANG, l3.khoa)).than.data) !== CO_LIEN_HE.length) loi.push("PB18 lộ liên hệ khi thiếu L3: đối chứng L3 không có khối");
  assert.equal(loi.length, 0, loi.join(" | "));
});

/** Trigger làm câu đổi contact_listings ngủ trong vùng giành — buộc hai giao dịch chồng nhau ở ca đồng thời. */
async function nguTrongVungGianh(bat: boolean) {
  if (!bat) return sql("DROP TRIGGER IF EXISTS pb18_ngu ON api_usage_daily");
  await sql(`CREATE OR REPLACE FUNCTION pb18_ngu() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
    IF TG_OP = 'INSERT' OR NEW.contact_listings IS DISTINCT FROM OLD.contact_listings THEN PERFORM pg_sleep(0.15); END IF; RETURN NEW; END $$`);
  await sql("DROP TRIGGER IF EXISTS pb18_ngu ON api_usage_daily");
  await sql("CREATE TRIGGER pb18_ngu BEFORE INSERT OR UPDATE ON api_usage_daily FOR EACH ROW EXECUTE FUNCTION pb18_ngu()");
}

test("PB18-AC-3 hạn mức tin có liên hệ", async () => {
  const loi: string[] = [];
  const ca = (ten: string, khoi: number, dem: number, mk: number, md: number) => { if (khoi !== mk || dem !== md) loi.push(`PB18 hạn mức liên hệ sai: ${ten} ${khoi} ${dem}`); };
  // Trang vắt qua trần 3.
  const k = await khoa({ contact: 3 });
  const r1 = await goi(TRANG5, k.khoa);
  const d1 = r1.than.data as any[];
  if (d1.length !== 5 || !d1.slice(0, 3).every((d) => "listAgent" in d) || d1.slice(3).some((d) => "listAgent" in d)) loi.push("PB18 hạn mức liên hệ sai: vat-tran thứ tự");
  ca("vat-tran", soKhoi(d1), await lienHe(k.keyId), 3, 3);
  if (r1.h.get("x-contact-limit") !== "3" || r1.h.get("x-contact-remaining") !== "0") loi.push("PB18 hạn mức liên hệ sai: header vat-tran");
  const r2 = await goi(TRANG5, k.khoa);
  if (r2.status !== 200 || r2.than.data.length !== 5) loi.push("PB18 hạn mức liên hệ sai: cham-tran mất tin");
  ca("cham-tran", soKhoi(r2.than.data), await lienHe(k.keyId), 0, 3);
  // Đường chi tiết, trần 2.
  const kc = await khoa({ contact: 2 });
  const ct3 = [];
  for (const t of CO_LIEN_HE.slice(0, 3)) ct3.push(await goi(`/v1/listings/${t.k}`, kc.khoa));
  ca("chi-tiet", ct3.filter((x) => x.status === 200 && "listAgent" in x.than.data).length, await lienHe(kc.keyId), 2, 2);
  if (ct3[2].status !== 200 || ct3[2].h.get("x-contact-remaining") !== "0") loi.push("PB18 hạn mức liên hệ sai: chi-tiet lần 3");
  // Trần 0, trần hạ 5 → 2 khi đã dùng 3.
  const k0 = await khoa({ contact: 0 });
  ca("tran-0", soKhoi((await goi(TRANG5, k0.khoa)).than.data), await lienHe(k0.keyId), 0, 0);
  const kh = await khoa({ contact: 5 });
  await goi(`/v1/listings?area=${PH}&kind=sale&limit=3`, kh.khoa);
  await sql("UPDATE api_agreements SET daily_contact_quota = 2 WHERE client_id = $1", [kh.clientId]);
  authMod.demKhoaMacDinh.xoa();
  const rh = await goi(TRANG5, kh.khoa);
  ca("tran-ha", soKhoi(rh.than.data), await lienHe(kh.keyId), 0, 3);
  if (rh.h.get("x-contact-remaining") !== "0") loi.push("PB18 hạn mức liên hệ sai: tran-ha header");
  // Đồng thời: hai lời một khách (trần 4), hai khoá một khách (trần 4) — giao dịch chồng nhau bằng trigger ngủ.
  await nguTrongVungGianh(true);
  try {
    const kd = await khoa({ contact: 4 });
    const q3 = `/v1/listings?area=${PH}&kind=sale&limit=3`;
    authMod.demKhoaMacDinh.xoa();
    await goi("/v1/markets", kd.khoa); // nạp đệm khoá trước khi bắn đồng thời
    const [x, y] = await Promise.all([goi(q3, kd.khoa), goi(q3, kd.khoa)]);
    ca("dong-thoi", soKhoi(x.than.data) + soKhoi(y.than.data), await lienHe(kd.keyId), 4, 4);
    const ka = await khoa({ contact: 4 });
    const kb = await khoa({ client: ka.clientId });
    await goi("/v1/markets", ka.khoa);
    await goi("/v1/markets", kb.khoa);
    const [u, v] = await Promise.all([goi(q3, ka.khoa), goi(q3, kb.khoa)]);
    ca("hai-khoa", soKhoi(u.than.data) + soKhoi(v.than.data), (await lienHe(ka.keyId)) + (await lienHe(kb.keyId)), 4, 4);
  } finally {
    await nguTrongVungGianh(false);
  }
  assert.equal(loi.length, 0, loi.join(" | "));
});

test("PB18-AC-4 phoneBasis và dạng liên hệ", async () => {
  const loi: string[] = [];
  const k = await khoa({});
  const d = (await goi(TRANG, k.khoa)).than.data as any[];
  for (const t of TIN) {
    const x = d.find((e) => e.listingKey === t.k);
    if (t.mong === null) {
      if (x && "listAgent" in x) loi.push(`PB18 phoneBasis sai: khong-gi có khối`);
      continue;
    }
    const pb = (t.mong as any).phoneBasis;
    if (x?.listAgent?.phoneBasis !== pb) loi.push(`PB18 phoneBasis sai: ${pb ?? "null"} (${t.k})`);
    if (x?.listAgent?.memberPreferredPhone !== (t.mong as any).memberPreferredPhone) loi.push(`PB18 phoneBasis sai: so ${t.k}`);
  }
  if ((await lienHe(k.keyId)) !== CO_LIEN_HE.length) loi.push(`PB18 phoneBasis sai: tin không liên hệ bị tính hạn mức`);
  assert.equal(loi.length, 0, loi.join(" | "));
});

test("PB18-AC-5 trường cấm và tin ẩn", async () => {
  const loi: string[] = [];
  const COT_UID = await cotUid();
  await sql(`ALTER TABLE sale_offer_records ADD COLUMN IF NOT EXISTS seller_birth_date text, ADD COLUMN IF NOT EXISTS seller_gender text, ADD COLUMN IF NOT EXISTS ${COT_UID} text`);
  await sql(`UPDATE sale_offer_records SET seller_birth_date = $1 || '-ns', seller_gender = $1 || '-gt', ${COT_UID} = $1 || '-uid'`, [CANH]);
  const goc = (await sql("SELECT pg_get_viewdef('sale_offers'::regclass, true) AS d"))[0].d as string;
  const moi = goc.replace(/\s+FROM sale_offer_records/i, `, seller_birth_date, seller_gender, ${COT_UID}\n   FROM sale_offer_records`);
  await sql(`CREATE OR REPLACE VIEW sale_offers AS ${moi}`);
  const dc = await sql(`SELECT count(*)::int n FROM sale_offers WHERE ${COT_UID} LIKE $1`, [`${CANH}%`]);
  if (dc[0].n === 0) loi.push("PB18 lộ trường cấm: đối chứng — canh không có trong DB");
  const k = await khoa({});
  const than: string[] = [(await goi(TRANG, k.khoa)).vanBan];
  for (const t of [...TIN, ...AN]) than.push((await goi(`/v1/listings/${t.k}`, k.khoa)).vanBan);
  const tat = than.join("\n");
  for (const [cot, canh] of [["seller_birth_date", `${CANH}-ns`], ["seller_gender", `${CANH}-gt`], ["uid-S03", `${CANH}-uid`], ["tin-an-ten", `Tên ẩn ${CANH}`], ["tin-an-so", SO_CANH]] as const) {
    if (tat.includes(canh)) loi.push(`PB18 lộ trường cấm: ${cot}`);
  }
  if (!tat.includes("Anh Một")) loi.push("PB18 lộ trường cấm: đối chứng — tên S06 vắng khỏi thân");
  assert.equal(loi.length, 0, loi.join(" | "));
});

test("PB18-AC-6 lỗi đếm thì không lộ", async () => {
  const loi: string[] = [];
  const k = await khoa({});
  await goi("/v1/markets", k.khoa);
  await sql(`CREATE OR REPLACE FUNCTION pb18_hong() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
    IF (TG_OP = 'INSERT' AND NEW.contact_listings > 0) OR (TG_OP = 'UPDATE' AND NEW.contact_listings IS DISTINCT FROM OLD.contact_listings) THEN
      RAISE EXCEPTION 'pb18 cấy lỗi đếm'; END IF; RETURN NEW; END $$`);
  await sql("CREATE TRIGGER pb18_hong BEFORE INSERT OR UPDATE ON api_usage_daily FOR EACH ROW EXECUTE FUNCTION pb18_hong()");
  try {
    const goi0 = Number((await sql("SELECT coalesce(sum(calls),0)::int n FROM api_usage_daily WHERE key_id = $1", [k.keyId]))[0].n);
    for (const [duong, d] of [["trang", TRANG], ["chi-tiet", `/v1/listings/${TIN[0].k}`]] as const) {
      const r = await goi(d, k.khoa);
      const ds = r.than?.data ? [].concat(r.than.data) : [];
      if (r.status !== 200 || ds.length === 0 || ds.some((x: any) => "listAgent" in x)) loi.push(`PB18 lỗi đếm mà lộ liên hệ: ${duong} ${r.status}`);
      if (r.h.has("x-contact-remaining")) loi.push(`PB18 lỗi đếm mà lộ liên hệ: ${duong} header`);
      if (/relation|api_usage_daily|cấy lỗi/.test(r.vanBan)) loi.push(`PB18 lỗi đếm mà lộ liên hệ: ${duong} chữ lỗi pg`);
    }
    const goi1 = Number((await sql("SELECT coalesce(sum(calls),0)::int n FROM api_usage_daily WHERE key_id = $1", [k.keyId]))[0].n);
    if (goi1 !== goi0 + 2) loi.push(`PB18 lỗi đếm mà lộ liên hệ: calls ${goi0}→${goi1}`);
  } finally {
    await sql("DROP TRIGGER IF EXISTS pb18_hong ON api_usage_daily");
  }
  if (soKhoi((await goi(TRANG, k.khoa)).than.data) === 0) loi.push("PB18 lỗi đếm mà lộ liên hệ: đối chứng — gỡ trigger vẫn không khối");
  assert.equal(loi.length, 0, loi.join(" | "));
});

test("PB18-AC-7 hợp đồng", async () => {
  const loi: string[] = [];
  if (ct.LISTING_KEY_NAMES.includes("listAgent")) loi.push("PB18 hợp đồng thiếu: listAgent lọt vào khoá bắt buộc");
  const o = ct.LISTING_OPTIONAL_KEYS.find((k) => k.key === "listAgent");
  if (!o || o.resource !== "Property" || o.ddField !== "ListAgent" || o.type !== "object") loi.push("PB18 hợp đồng thiếu: LISTING_OPTIONAL_KEYS.listAgent");
  if (JSON.stringify(ct.LIST_AGENT_KEYS) !== JSON.stringify(["memberFullName", "memberPreferredPhone", "phoneBasis"])) loi.push("PB18 hợp đồng thiếu: LIST_AGENT_KEYS");
  process.env.DATA_API_AUTH = "off";
  let doc: any;
  try {
    doc = (await goi("/openapi.json")).than;
  } finally {
    process.env.DATA_API_AUTH = "db";
  }
  const L = doc?.components?.schemas?.Listing;
  if (!L?.properties?.listAgent?.properties || Object.keys(L.properties.listAgent.properties).length !== 3) loi.push("PB18 hợp đồng thiếu: /openapi.json Listing.listAgent");
  if ((L?.required ?? []).includes("listAgent")) loi.push("PB18 hợp đồng thiếu: listAgent trong required");
  const map = readFileSync(path.join(GOC, "pipeline/mappings.yaml"), "utf8");
  const khoi = map.slice(map.indexOf("  listing:"), map.indexOf("  listing:") + 3000);
  const pb = khoi.slice(khoi.indexOf("    phoneBasis:"), khoi.indexOf("    phoneBasis:") + 1500);
  for (const t of ["tra_cuu:", "ly_do:", "migration:", "check:", "khai_bao:", "dq:"]) if (!pb.includes(t)) loi.push(`PB18 hợp đồng thiếu: mappings phoneBasis ${t}`);
  const readme = readFileSync(path.join(GOC, "data-api/README.md"), "utf8");
  const ml = readme.slice(readme.indexOf("#### Listing"), readme.indexOf("#### Listing") + 8000);
  if (!ml.includes("`listAgent`") || !ml.includes("`L3`")) loi.push("PB18 hợp đồng thiếu: README mục Listing");
  assert.equal(loi.length, 0, loi.join(" | "));
});
