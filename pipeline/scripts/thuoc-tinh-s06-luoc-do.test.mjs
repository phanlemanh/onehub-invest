// thuoc-tinh-s06-luoc-do.test.mjs — E2 của TS1 (thuoc-tinh-nguon-s06), AC-6: lược đồ máy thu của migration 169.
// Chỉ chạy trên DB của riêng lượt: bash db/db-thu.sh oneinvest_suite_ts1 --chay-trong node --test --test-concurrency=1 <tệp này>
// (cụm dùng một lần, DB trống từ migration, đã gồm 169). Mỗi ca BEGIN…ROLLBACK. Miền mã đọc từ bảng «Giá trị viết trước».
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test as testGoc } from "node:test";

import pg from "pg";

import { resolveOffers, subjectKey, writeAssertions } from "../lib/assert.mjs";
import { bangGiaTri } from "../../_acceptance/thuoc-tinh-nguon-s06/probes/bang-gia-tri.mjs";

const DB_URL = process.env.DATABASE_URL;
const MIG = readFileSync(join(import.meta.dirname, "../../db/migrations/169_thuoc_tinh_nguon_s06.sql"), "utf8");
const BANG = bangGiaTri();
// Cột của view sale_offers trước 169 (định nghĩa 159), đúng thứ tự.
const COT_CU = ["offer_id", "area_id", "kind", "price_vnd", "area_m2", "price_perm2", "bedrooms", "phuong_raw", "confidence",
  "first_seen", "last_seen", "n_reposts", "post_ids", "source", "price_tier", "district_raw", "seller_name", "seller_phone",
  "seller_phone_hash", "seller_ref", "bait_gap_pct", "listing_url", "property_type", "street_raw", "block_raw", "floor_raw",
  "bathrooms", "retired_at", "retired_reason", "superseded_by", "originating_system_key", "field_provenance", "offer_status",
  "street_number", "unit_number", "frontage_length", "lot_size_dimensions", "stories", "latitude", "longitude",
  "seller_phone_inferred", "building_name_post", "subdivision_name_post"];
const COT_MOI = ["direction_faces", "furnished", "documents_available"];

// CI không có DB thử: cả tệp bỏ qua có lý do (khuôn #719). Có DATABASE_URL mà không phải DB của lượt thì vẫn từ chối.
// Bộ chung `npm test` gọi db-thu.sh --chay (DB trong container, localhost:5433) — không phải cụm dùng một lần: bỏ qua có lý do
// thay vì ném lỗi lúc nạp (GS phán 09/12, tiền lệ 9b85579e2). E7 của TS1 vẫn gọi --chay-trong nên phép đo đã ký không đổi.
const SKIP = !DB_URL ? "cần DATABASE_URL trỏ DB của lượt (db/db-thu.sh oneinvest_suite_* --chay-trong)"
  : !/127\.0\.0\.1:\d+\/oneinvest_suite_/.test(DB_URL) ? "chỉ chạy trên cụm dùng một lần (db-thu.sh … --chay-trong); bộ chung --chay bỏ qua"
  : false;
const test = (ten, fn) => testGoc(ten, { skip: SKIP }, fn);

async function trongGiaoDich(fn) {
  const c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  try {
    await c.query("BEGIN");
    return await fn(c);
  } finally {
    await c.query("ROLLBACK").catch(() => {});
    await c.end();
  }
}

const cotView = async (c) => (await c.query(
  `SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'sale_offers'
    ORDER BY ordinal_position`)).rows.map((r) => r.column_name);

const dauLuocDo = async (c) => (await c.query(`SELECT
    pg_get_functiondef('resolve_offer_fields(text[])'::regprocedure) AS ham,
    pg_get_viewdef('sale_offers'::regclass, true) AS view,
    (SELECT pg_get_constraintdef(oid) FROM pg_constraint WHERE conname = 'field_assertions_field_chk') AS chk,
    (SELECT count(*) FROM pg_trigger WHERE tgname = 'field_assertions_gia_tri_169') AS trg,
    (SELECT count(*) FROM ref_lookup WHERE lookup_name IN ('furnished_level', 'documents_available')) AS lookup`)).rows[0];

const phatBieu = (osk, field, value) => ({ subject_key: subjectKey("S06", osk), field, value, evidence_tier: "fact",
  method: "source_field", method_version: "test@169", rule_id: `payload.test`, observed_at: "2026-12-05T00:00:00Z" });

async function themTin(c, id) {
  await c.query(`INSERT INTO sale_offer_records (offer_id, kind, first_seen, last_seen, source, originating_system_key, field_provenance)
                 VALUES ($1, 'sale', now(), now(), 'S06', $1, '{}')`, [id]);
}

test("view sale_offers giữ cột cũ đúng tên, đúng thứ tự; ba cột mới ở cuối", async () => {
  await trongGiaoDich(async (c) => {
    const cot = await cotView(c);
    assert.deepEqual(cot.slice(0, COT_CU.length), COT_CU, "COT-CU-DOI");
    assert.deepEqual(cot.slice(COT_CU.length, COT_CU.length + COT_MOI.length), COT_MOI, "COT-MOI-SAI");
  });
});

test("chạy migration lần hai không đổi gì", async () => {
  await trongGiaoDich(async (c) => {
    const truoc = await dauLuocDo(c);
    await c.query(MIG);
    const sau = await dauLuocDo(c);
    assert.deepEqual(sau, truoc, "LAN-HAI-DOI");
    assert.equal(Number(truoc.trg), 1);
    assert.equal(Number(truoc.lookup), BANG.noiThat.length + BANG.phapLy.length);
    assert.match(truoc.ham, /thuoc_tinh_169/);
    assert.match(truoc.chk, /'furnished'::text, 'documents_available'::text/, "CHECK-SAI-DANG");
    assert.equal((truoc.ham.match(/thuoc_tinh_169/g) ?? []).length, 1, "VA-HAI-LAN");
  });
});

for (const [field, ds] of [["furnished", BANG.noiThat], ["documents_available", BANG.phapLy]]) {
  test(`field_assertions nhận đủ ${ds.length} mã ${field} của bảng`, async () => {
    await trongGiaoDich(async (c) => {
      const kq = await writeAssertions(c, ds.map((x, i) => phatBieu(`mien-${field}-${i}`, field, x.ma)));
      assert.equal(kq.inserted, ds.length);
    });
  });
  for (const rac of ["3", "khac", `${ds[0].ma}_x`]) {
    test(`chiều đỏ: ${field} ngoài miền «${rac}» bị từ chối`, async () => {
      await trongGiaoDich(async (c) => {
        await assert.rejects(writeAssertions(c, [phatBieu(`ngoai-${field}`, field, rac)]),
          (e) => new RegExp(`${field} ngoài`).test(e.message) && e.message.includes(rac));
      });
    });
  }
}

test("resolve_offer_fields đưa ba trường đã phân xử lên ba cột mới, kèm nguồn trong field_provenance", async () => {
  await trongGiaoDich(async (c) => {
    await c.query(`INSERT INTO ops_audit (actor, action) VALUES ('test', 'phat-bieu:cat-chuyen')`);
    await themTin(c, "ts1-a");
    await themTin(c, "ts1-b");
    await writeAssertions(c, [
      phatBieu("ts1-a", "direction_faces", "southeast"),
      phatBieu("ts1-a", "furnished", "hoan_thien_co_ban"),
      phatBieu("ts1-a", "documents_available", "so_hong_rieng"),
      phatBieu("ts1-a", "floor_raw", "12"),
    ]);
    await resolveOffers(c, ["ts1-a", "ts1-b"]);
    const { rows } = await c.query(`SELECT offer_id, floor_raw, direction_faces, furnished, documents_available, field_provenance
                                      FROM sale_offers WHERE offer_id IN ('ts1-a', 'ts1-b') ORDER BY offer_id`);
    assert.deepEqual(rows.map((r) => [r.offer_id, r.floor_raw, r.direction_faces, r.furnished, r.documents_available]),
      [["ts1-a", "12", "southeast", "hoan_thien_co_ban", "so_hong_rieng"], ["ts1-b", null, null, null, null]]);
    for (const f of COT_MOI) assert.equal(rows[0].field_provenance[f]?.method, "source_field", `NGUON-${f}`);
  });
});
