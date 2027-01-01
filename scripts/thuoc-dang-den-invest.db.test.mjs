// TT1 thuoc-dang-den-invest-theo-nguon — ca DB: E1 (đáp án tính tay), E3 (so tập với VISIBLE của app), E5 (chờ sync,
// thiếu mốc), E6 (--json), E7 (chỉ đọc, không lộ); HT86 thuoc-tt1-theo-chu-giu-cho: AC-1 (tin có dải diện tích), AC-2 (mốc dải).
//   bash db/db-thu.sh oneinvest_suite_tt1 --chay-trong node --test --test-concurrency=1 scripts/thuoc-dang-den-invest.db.test.mjs
// Tệp tự dựng DB riêng từ migration rồi xoá (lib/thuoc-dang-den-db-rieng.mjs): chạy thật ở lệnh trên, ở bước scripts của lượt
// chấm và ở job scripts của GitHub. Không có nơi dựng DB → TỪNG CA bỏ qua có tên và lý do; URL không phải DB thử → thoát 2.
// Khai ca bằng `ca(…)`, đừng dùng `test(…)` trần: ca trần chạy khi không có DB.
//
// Nhật ký sync: đoạn cắt từ log thật (fixtures/thuoc-dang-den/cloud-sync-trich.txt) dời nguyên khối theo số ngày nguyên,
// để ngày 28/11 của đoạn cắt rơi vào «hôm nay − 3». Giờ trong đồ thử viết theo giờ của đoạn cắt rồi dời cùng một khoảng.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

import { METHOD_VERSION, RULE, TAT_CA_RULE } from "../pipeline/lib/dien-tich-suy-ra.mjs";
import { dungDbRieng, noiDung } from "./lib/thuoc-dang-den-db-rieng.mjs";
import { cauCuThamSoMoi, rutVisible } from "./thuoc-dang-den-invest-visible.mjs";
import {
  PHAN,
  cauDo,
  chayChiDoc,
  docHangSoVisible,
  dungBang,
  docLuotSync,
  doTre,
  ngayVN,
  thamSoVisible,
} from "./thuoc-dang-den-invest.mjs";

// Đáp án tính tay đòi DB trống, và tệp ghi thật: luôn chạy trên DB riêng, không bao giờ trên DB của DATABASE_URL.
const NOI = noiDung();
if (NOI.tuChoi) {
  console.error(`thuoc-dang-den-invest.db: từ chối — ${NOI.tuChoi}`);
  process.exit(2);
}
const ca = (ten, fn) => test(ten, { skip: NOI.boQua ?? false }, fn);
let RIENG = null;

const DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(DIR, "..");
const SCRIPT = path.join(DIR, "thuoc-dang-den-invest.mjs");
const SQL_PATH = path.join(ROOT, "pipeline/sql/460_thuoc-do-tre.sql");
const pg = createRequire(path.join(ROOT, "app/package.json"))("pg");

const NGAY_MS = 86_400_000;
const PHUT = 60_000;
const HOM_NAY = ngayVN();
const congNgay = (ngay, k) => new Date(Date.parse(`${ngay}T00:00:00Z`) + k * NGAY_MS).toISOString().slice(0, 10);
// 28/11 của đoạn cắt → hôm nay − 3 (ngày trọn). Dời theo ngày nguyên nên giờ VN trong ngày giữ nguyên.
const DELTA = Date.parse(`${congNgay(HOM_NAY, -3)}T00:00:00Z`) - Date.parse("2026-11-28T00:00:00Z");
const T = (isoDoanCat) => new Date(Date.parse(isoDoanCat) + DELTA);
const D = (isoDoanCat) => ngayVN(T(isoDoanCat));
const D0 = D("2026-11-27T10:00:00Z"); // E3
const D1 = D("2026-11-28T00:00:00Z"); // E1 ngày thứ nhất
const D2 = D("2026-11-29T00:00:00Z"); // E1 ngày thứ hai
const D3 = D("2026-11-30T00:00:00Z"); // E5, E7 (hôm nay − 1)

/** Dời mọi giờ ISO và mã run của đoạn log cắt theo DELTA. */
function logDoiGio() {
  const goc = readFileSync(path.join(DIR, "fixtures/thuoc-dang-den/cloud-sync-trich.txt"), "utf8");
  const doiIso = (s) => new Date(Date.parse(s) + DELTA).toISOString();
  const doiMa = (ma) => {
    const t = new Date(Date.UTC(+ma.slice(0, 4), +ma.slice(4, 6) - 1, +ma.slice(6, 8), +ma.slice(8, 10), +ma.slice(10, 12), +ma.slice(12, 14)) + DELTA);
    return t.toISOString().replace(/[-:T]/g, "").slice(0, 14);
  };
  return goc
    .replace(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z/g, doiIso)
    .replace(/\(run (\d{14})-/g, (_, ma) => `(run ${doiMa(ma)}-`);
}

const TAM = mkdtempSync(path.join(tmpdir(), "tt1-db-"));
const LOG = path.join(TAM, "cloud-sync.log");
writeFileSync(LOG, logDoiGio());
const LUOT = docLuotSync(readFileSync(LOG, "utf8"));
const HANG_SO = docHangSoVisible();

// ---------- đồ thử ----------

const AREA = "vn-tt1-phuong-thu";
const SNAP = "tt1-snap";
// E7: chuỗi không được lọt ra đầu ra
const BI_MAT = { offerId: "offer_tt1_e7_bimat", ten: "Nguyễn Văn Bí Mật", sdt: "+84901234567", chu: "Bán căn hộ chính chủ ở Đống Đa, sổ đỏ" };

let listId = 990_000_000;

async function caiTinS06(c, { id, dang, sanSang, sua = {}, khongDuKien = false }) {
  const lid = ++listId;
  await c.query(
    `INSERT INTO stg_chotot_ads (list_id, region_v2, city_code, category, ad_type, payload, snapshot_id, list_time)
     VALUES ($1, 0, 'tt1', 1000, 's', '{}'::jsonb, $2, $3)`,
    [lid, SNAP, T(dang)],
  );
  const o = { kind: "sale", property_type: "apartment", price_vnd: 2_000_000_000, area_m2: 60, area_id: AREA, last_seen: new Date(), ...sua };
  await c.query(
    `INSERT INTO sale_offer_records (offer_id, kind, property_type, price_vnd, area_m2, area_id, source, post_ids,
       originating_system_key, first_seen, last_seen)
     VALUES ($1, $2, $3, $4, $5, $6, $7, '{}', $8, $9, $10)`,
    [id, o.kind, o.property_type, o.price_vnd, o.area_m2, o.area_id, sua.source ?? "S06", String(lid), new Date(T(dang).getTime() + PHUT), o.last_seen],
  );
  if (!khongDuKien) await caiDuKien(c, `S06:${lid}`, T(sanSang));
  return lid;
}

/** Dữ kiện dải diện tích đúng khuôn bên ghi (ghiDai của pipeline/lib/dien-tich-suy-ra.mjs); trigger 113, 154 của bảng canh khuôn. */
async function caiDai(c, subject, luc, [thap, cao]) {
  const { rows } = await c.query(
    `INSERT INTO field_assertions (resource_name, subject_key, field, value, value_low, evidence_tier, method, method_version, rule_id, evidence, observed_at, created_at)
     VALUES ('Property', $1, 'living_area', $2, $3, 'inferred', 'e1_rule', $4, $5, $6::jsonb, $7, $7) RETURNING id`,
    [subject, String(cao), String(thap), METHOD_VERSION, RULE.toa, JSON.stringify({ muc: "toa", n: 8 }), luc],
  );
  return rows[0].id;
}

async function caiDuKien(c, subject, luc) {
  await c.query(
    `INSERT INTO field_assertions (resource_name, subject_key, field, value, evidence_tier, method, observed_at, created_at)
     VALUES ('Property', $1, 'property_type', 'apartment', 'observed', 'parser', $2, $2)`,
    [subject, luc],
  );
}

/**
 * Tin S03 gộp từ `bai` (mỗi bài: {id, dang, nhan?, yDinh?, duKien?, dai?}). Mốc đăng = bài sớm nhất. `dai`: các dải theo thứ tự sinh
 * [{luc, khoang}], dải sau rút dải trước như bên ghi thật. `m2: null` là tin thiếu diện tích.
 */
async function caiTinS03(c, { id, bai, nguoiBan = null, m2 = 70 }) {
  for (const b of bai) {
    await c.query(`INSERT INTO stg_zalo_posts (post_id, snapshot_id, text, posted_at) VALUES ($1, $2, $3, $4)`, [b.id, SNAP, b.chu ?? "tin thử", T(b.dang)]);
    if (b.nhan) {
      await c.query(
        `INSERT INTO silver_labels (source_code, post_id, text_hash, model, prompt_version, listing_intent, json_ok, run_id, labeled_at)
         VALUES ('S03', $1, 'h', 'm', 'v', $3, true, 'r', $2)`,
        [b.id, T(b.nhan), b.yDinh ?? "offer"],
      );
    }
    if (b.duKien) await caiDuKien(c, `S03:${b.id}`, T(b.duKien));
    let truoc = null;
    for (const d of b.dai ?? []) {
      if (truoc) await c.query(`UPDATE field_assertions SET retracted_at = $2, retract_reason = 'dtsr: dải đổi' WHERE id = $1`, [truoc, T(d.luc)]);
      truoc = await caiDai(c, `S03:${b.id}`, T(d.luc), d.khoang);
    }
  }
  const dangSom = bai.map((b) => T(b.dang)).sort((a, b) => a - b)[0];
  await c.query(
    `INSERT INTO sale_offer_records (offer_id, kind, property_type, price_vnd, area_m2, area_id, source, post_ids, first_seen,
       last_seen, seller_name, seller_phone)
     VALUES ($1, 'sale', 'apartment', 3000000000, $7, $2, 'S03', $3, $4, now(), $5, $6)`,
    [id, AREA, bai.map((b) => b.id), new Date(dangSom.getTime() + PHUT), nguoiBan?.ten ?? null, nguoiBan?.sdt ?? null, m2],
  );
}

// E3: mỗi điều kiện của VISIBLE một tin vi phạm (tên mang điều kiện), cộng một tin đạt. Điều kiện `kind` bị CHECK của bảng
// chặn từ gốc (chỉ nhận sale, rent_lt) nên không cấy được: ca riêng kiểm CHECK ấy.
const VI_PHAM_E3 = {
  property_type_null: { property_type: null },
  property_type_unknown: { property_type: "unknown" },
  price_vnd: { price_vnd: 0 },
  area_m2: { area_m2: 0 },
  area_id: { area_id: null },
  OFFER_SALE_MIN_VND: { price_vnd: 400_000_000 },
  OFFER_RENT_MIN_VND: { kind: "rent_lt", price_vnd: 400_000 },
  OFFER_RENT_MAX_VND: { kind: "rent_lt", price_vnd: 500_000_000 },
  OFFER_RECENT_DAYS: { last_seen: new Date(Date.now() - 40 * NGAY_MS) },
  OFFER_PORTAL_SOURCES: { source: "S02" },
};

// HT86: sáu loại tin của bảng phủ ca (design HT86 §4), viết trước, và hai tin `chiMoc` chỉ cho ca mốc AC-2. `hien`: cổng có cho hiện không; `phut`: «đăng → hiện» tính tay.
// Mọi tin đăng 16:00Z ngày D0. Lượt đồng bộ của đoạn cắt: 16:33:41 → 16:51:57.879 (51,965′) · 17:49:23 → 18:07:20.304 (127,338′) ·
// 19:02:40 → 19:21:20.697 (201,345′).
const H = (gio) => `2026-11-27T${gio}:00Z`;
const TIN_HT86 = {
  co_m2: { hien: true, phut: 51.965, m2: 70, bai: { duKien: H("16:05") } },
  // có m² mà bài còn dữ kiện dải muộn: view không cho dải, mốc vẫn là dữ kiện đầu
  co_m2_con_dai: { hien: true, phut: 51.965, m2: 70, bai: { duKien: H("16:05"), dai: [{ luc: H("18:30"), khoang: [60, 72] }] } },
  // dải đến sau dữ kiện đầu: 17:20 → lượt 17:49:23
  co_dai: { hien: true, phut: 127.338, m2: null, bai: { duKien: H("16:05"), dai: [{ luc: H("17:20"), khoang: [60, 72] }] } },
  // dải đến trước dữ kiện khác: không đợi dữ kiện 17:00
  co_dai_som: { chiMoc: true, hien: true, phut: 51.965, m2: null, bai: { duKien: H("17:00"), dai: [{ luc: H("16:10"), khoang: [60, 72] }] } },
  // dải 16:20 bị rút, suy lại 18:30: lấy lần đầu
  co_dai_suy_lai: { chiMoc: true, hien: true, phut: 51.965, m2: null, bai: { duKien: H("16:05"), dai: [{ luc: H("16:20"), khoang: [60, 72] }, { luc: H("18:30"), khoang: [61, 73] }] } },
  dai_nhan_khac: { hien: false, m2: null, bai: { duKien: H("16:05"), nhan: H("16:06"), yDinh: "inquiry", dai: [{ luc: H("16:10"), khoang: [60, 72] }] } },
  thieu_m2_khong_dai: { hien: false, m2: null, bai: { duKien: H("16:05") } },
  s06_thieu_m2: { hien: false, s06: true },
};
const maHt86 = (ten) => `offer_tt1_ht86_${ten}`;

let c;
before(async () => {
  if (NOI.boQua) return;
  RIENG = await dungDbRieng(NOI);
  c = new pg.Client({ connectionString: RIENG.url });
  await c.connect();
  await c.query("BEGIN");
  await c.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ($1, 'tt1', 'S06', '{}'::jsonb)`, [SNAP]);
  await c.query(`INSERT INTO areas (id, region_type, name, country_code) VALUES ($1, 'ward', 'Phường thử TT1', 'VN') ON CONFLICT (id) DO NOTHING`, [AREA]);

  // E1 ngày D1 — S06: (đăng, đủ trường) → lượt đầu bắt đầu ≥ đủ trường của đoạn cắt
  await caiTinS06(c, { id: "offer_tt1_e1_s06_a", dang: "2026-11-28T00:00:00Z", sanSang: "2026-11-28T00:05:00Z" }); // run 00:09:41 → xong 00:28:51.070
  await caiTinS06(c, { id: "offer_tt1_e1_s06_b", dang: "2026-11-28T00:20:00Z", sanSang: "2026-11-28T00:40:00Z" }); // run 00:48:27 → 01:07:23.876
  await caiTinS06(c, { id: "offer_tt1_e1_s06_c", dang: "2026-11-28T01:00:00Z", sanSang: "2026-11-28T01:30:52Z" }); // bằng giây run 01:30:52 → 01:51:26.560
  // E1 ngày D1 — S03: x gộp hai bài (bài sớm nhất 00:50 là mốc đăng); đủ trường = dữ kiện trường đầu tiên, nhãn đọc gộp KHÔNG vào
  // mốc (lời Mạnh 05/12). y có nhãn 02:30 sau lượt 02:10:21: tính cả nhãn thì «hiện» lùi sang lượt 02:49:51 và E1 đỏ ở «S03 <D1> p50».
  await caiTinS03(c, {
    id: "offer_tt1_e1_s03_x",
    bai: [
      { id: "tt1-p-x1", dang: "2026-11-28T01:00:00Z", nhan: "2026-11-28T02:00:00Z" },
      { id: "tt1-p-x2", dang: "2026-11-28T00:50:00Z", duKien: "2026-11-28T02:05:00Z" },
    ],
  }); // đủ trường 02:05 → run 02:10:21 → 02:29:52.643
  await caiTinS03(c, {
    id: "offer_tt1_e1_s03_y",
    bai: [{ id: "tt1-p-y1", dang: "2026-11-28T02:00:00Z", nhan: "2026-11-28T02:30:00Z", duKien: "2026-11-28T02:05:00Z" }],
  }); // đủ trường 02:05 (bỏ nhãn 02:30) → run 02:10:21 → 02:29:52.643
  // nguồn khác: không bao giờ vào bảng
  await caiTinS06(c, { id: "offer_tt1_e1_s05", dang: "2026-11-28T00:00:00Z", sanSang: "2026-11-28T00:05:00Z", sua: { source: "S05" } });
  // E1 ngày D2
  await caiTinS06(c, { id: "offer_tt1_e1_s06_z", dang: "2026-11-29T00:25:00Z", sanSang: "2026-11-29T00:31:00Z" }); // run 00:32:44 → 00:51:47.643
  await caiTinS03(c, {
    id: "offer_tt1_e1_s03_w",
    bai: [{ id: "tt1-p-w1", dang: "2026-11-29T01:10:00Z", nhan: "2026-11-29T01:10:20Z", duKien: "2026-11-29T01:10:10Z" }],
  }); // đủ trường 01:10:10 (bỏ nhãn 01:10:20) → run 01:10:32 → 01:29:18.200

  // E3 ngày D0
  await caiTinS06(c, { id: "offer_tt1_e3_dat", dang: "2026-11-27T10:00:00Z", sanSang: "2026-11-27T10:05:00Z" });
  for (const [ten, sua] of Object.entries(VI_PHAM_E3)) {
    await caiTinS06(c, { id: `offer_tt1_e3_vi_${ten}`, dang: "2026-11-27T10:00:00Z", sanSang: "2026-11-27T10:05:00Z", sua });
  }

  // HT86 ngày D0
  for (const [ten, t] of Object.entries(TIN_HT86)) {
    if (t.s06) await caiTinS06(c, { id: maHt86(ten), dang: H("16:00"), sanSang: H("16:05"), sua: { area_m2: null } });
    else await caiTinS03(c, { id: maHt86(ten), m2: t.m2, bai: [{ id: `tt1-p-ht86-${ten}`, dang: H("16:00"), ...t.bai }] });
  }

  // E5 ngày D3: một tin thường, một tin đủ trường sau lượt cuối (chờ sync), một tin không dữ kiện (thiếu mốc)
  await caiTinS06(c, { id: "offer_tt1_e5_thuong", dang: "2026-11-30T00:00:00Z", sanSang: "2026-11-30T00:10:00Z" }); // run 00:25:49 → 00:43:40.458
  await caiTinS06(c, { id: "offer_tt1_e5_cho_sync", dang: "2026-11-30T02:50:00Z", sanSang: "2026-11-30T03:00:00Z" });
  await caiTinS06(c, { id: "offer_tt1_e5_thieu_moc", dang: "2026-11-30T01:00:00Z", khongDuKien: true });
  // E7 ngày D3: tin S03 mang mã, tên, SĐT, chữ bài có dấu
  await caiTinS03(c, {
    id: BI_MAT.offerId,
    bai: [{ id: "tt1-p-e7", dang: "2026-11-30T01:00:00Z", nhan: "2026-11-30T01:05:00Z", duKien: "2026-11-30T01:06:00Z", chu: BI_MAT.chu }],
    nguoiBan: { ten: BI_MAT.ten, sdt: BI_MAT.sdt },
  }); // đủ trường 01:06 → run 02:15:34 → 02:34:41.499
  await c.query("COMMIT");
});
after(async () => {
  await c?.end();
  await RIENG?.xoa();
});

const doNgay = (ngays) => doTre(c, { ngays, luot: LUOT, hangSo: HANG_SO, homNay: HOM_NAY });
const tim = (bang, nguon, ngay) => bang.find((d) => d.nguon === nguon && d.ngay === ngay);

// ---------- E1 ----------

/** Đáp án tính tay (phút, làm tròn 1 chữ số như đầu ra). percentile_cont nội suy tuyến tính trên dãy đã xếp. */
const DAP_AN_E1 = () => [
  // S06 D1: 28.851, 47.398, 51.443 → p50 47.398; p90 47.398 + 0.8 × 4.045 = 50.634. Đủ trường: 5, 20, 30.867 → 20
  { nguon: "S06", ngay: D1, n: 3, p50: 47.4, p90: 50.6, p50_san_sang: 20, cho_sync: 0, thieu_moc: 0, chua_hien: 0, phan: PHAN.do },
  // S03 D1: x 99.877 (từ bài sớm nhất 00:50), y 29.877 → p50 64.877; p90 29.877 + 0.9 × 70 = 92.877. Đủ trường: 75, 5 → 40
  { nguon: "S03", ngay: D1, n: 2, p50: 64.9, p90: 92.9, p50_san_sang: 40, cho_sync: 0, thieu_moc: 0, chua_hien: 0, phan: PHAN.do },
  // S06 D2: 26.794 → xanh (≤ 30, ≤ 120). Đủ trường 6
  { nguon: "S06", ngay: D2, n: 1, p50: 26.8, p90: 26.8, p50_san_sang: 6, cho_sync: 0, thieu_moc: 0, chua_hien: 0, phan: PHAN.xanh },
  // S03 D2: 19.303 → đỏ (p50 > 10). Đủ trường 0.167 (dữ kiện 01:10:10, không lấy nhãn 01:10:20)
  { nguon: "S03", ngay: D2, n: 1, p50: 19.3, p90: 19.3, p50_san_sang: 0.2, cho_sync: 0, thieu_moc: 0, chua_hien: 0, phan: PHAN.do },
];

/** Phép kiểm E1: trả tên ô lệch, dạng «S06 <ngày> p50». */
function kiemE1(bang) {
  const loi = [];
  for (const mong of DAP_AN_E1()) {
    const got = tim(bang, mong.nguon, mong.ngay);
    if (!got) {
      loi.push(`${mong.nguon} ${mong.ngay} vắng`);
      continue;
    }
    for (const k of ["n", "p50", "p90", "p50_san_sang", "cho_sync", "thieu_moc", "chua_hien", "phan"]) {
      if (got[k] !== mong[k]) loi.push(`${mong.nguon} ${mong.ngay} ${k}`);
    }
  }
  return loi;
}

ca("E1 số tin, p50, p90 và p50 đủ trường của từng nguồn × ngày bằng đáp án tính tay", async () => {
  const bang = await doNgay([D1, D2]);
  console.log(JSON.stringify(bang));
  assert.deepEqual(kiemE1(bang), []);
  assert.ok(bang.every((d) => d.nguon === "S03" || d.nguon === "S06"), "nguồn khác lọt vào bảng");
});

ca("E1 chiều đỏ: dời giờ đăng một tin S06 10 phút → ca đỏ «S06 <ngày> p50»", async () => {
  await c.query(`UPDATE stg_chotot_ads SET list_time = list_time + interval '10 minutes'
                 WHERE list_id = (SELECT originating_system_key::bigint FROM sale_offer_records WHERE offer_id = 'offer_tt1_e1_s06_b')`);
  try {
    const loi = kiemE1(await doNgay([D1, D2]));
    assert.ok(loi.includes(`S06 ${D1} p50`), loi.join(", "));
  } finally {
    await c.query(`UPDATE stg_chotot_ads SET list_time = list_time - interval '10 minutes'
                   WHERE list_id = (SELECT originating_system_key::bigint FROM sale_offer_records WHERE offer_id = 'offer_tt1_e1_s06_b')`);
  }
  assert.deepEqual(kiemE1(await doNgay([D1, D2])), [], "trả đồ thử về như cũ");
});

// Bản SQL trước lời Mạnh 05/12 (#629, c2f23a13): mốc đủ trường S03 = muộn hơn giữa nhãn đọc gộp offer và dữ kiện trường.
const SHA_CO_NHAN = "c2f23a13329efbd13cb298b1ad1b42612f8a1d9e";

ca("E1 chiều đỏ: SQL còn tính nhãn đọc gộp vào mốc S03 → ca đỏ «S03 <ngày> p50»", async () => {
  const sqlCu = spawnSync("git", ["show", `${SHA_CO_NHAN}:pipeline/sql/460_thuoc-do-tre.sql`], { cwd: ROOT, encoding: "utf8" });
  assert.equal(sqlCu.status, 0, `không đọc được SQL cũ ở ${SHA_CO_NHAN}: ${sqlCu.stderr}`);
  assert.ok(sqlCu.stdout.includes("silver_labels"), "SQL cũ không có vế nhãn: ca này không phân biệt được");
  assert.ok(!readFileSync(SQL_PATH, "utf8").includes("silver_labels"), "SQL hiện tại vẫn đọc silver_labels");
  // cùng cửa sổ lượt như doTre
  const tuMs = Date.parse(`${congNgay(D1, -2)}T00:00:00Z`);
  const runs = LUOT.filter((l) => l.bat_dau.getTime() >= tuMs).map((l) => [l.bat_dau.toISOString(), l.xong.toISOString()]);
  const r = await chayChiDoc(c, cauCuThamSoMoi(sqlCu.stdout), [JSON.stringify(runs), D1, D2, ...thamSoVisible(HANG_SO)]);
  const loi = kiemE1(dungBang(r.rows, [D1, D2], HOM_NAY));
  assert.ok(loi.includes(`S03 ${D1} p50`), loi.join(", "));
});

// ---------- E3 ----------

/** Tập mã tin lệnh đo coi là «hiện được»: chính CTE ung_vien của 460_thuoc-do-tre.sql. */
async function tapCuaLenh(sql = readFileSync(SQL_PATH, "utf8"), hangSo = HANG_SO) {
  const m = /(WITH runs AS \([\s\S]*?\n\),\nung_vien AS \([\s\S]*?\n\)),\n/.exec(sql);
  assert.ok(m, "không rút được CTE ung_vien");
  const q = `${m[1]} SELECT offer_id FROM ung_vien WHERE hien_duoc AND $3::date IS NOT NULL`;
  const r = await chayChiDoc(c, q, ["[]", D0, D3, ...thamSoVisible(hangSo)]);
  return new Set(r.rows.map((x) => x.offer_id));
}

async function tapCuaApp(visible) {
  const r = await chayChiDoc(
    c,
    `SELECT o.offer_id FROM sale_offers o WHERE ${visible} AND o.source IN ('S03', 'S06')
       AND o.first_seen >= ($1::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')`,
    [D0],
  );
  return new Set(r.rows.map((x) => x.offer_id));
}

/** So hai tập; trả tên điều kiện của tin lệch (tin vi phạm mang tên điều kiện trong mã). */
function kiemTap(lenh, app) {
  const lech = [...lenh].filter((x) => !app.has(x)).concat([...app].filter((x) => !lenh.has(x)));
  return lech.map((id) => id.replace(/^offer_tt1_(e3_vi|ht86)_/, ""));
}

ca("E3 tập tin lệnh đo bằng đúng tập VISIBLE của app trên cùng DB", async () => {
  const lenh = await tapCuaLenh();
  const app = await tapCuaApp(rutVisible());
  assert.deepEqual(kiemTap(lenh, app), []);
  assert.ok(lenh.has("offer_tt1_e3_dat"), "tin đạt phải vào tập");
  for (const ten of Object.keys(VI_PHAM_E3)) assert.ok(!lenh.has(`offer_tt1_e3_vi_${ten}`), `tin vi phạm ${ten} lọt vào tập`);
  console.log(`E3: ${lenh.size} tin hiện được, ${Object.keys(VI_PHAM_E3).length} tin vi phạm bị loại`);
});

ca("E3 điều kiện kind: CHECK của bảng chặn mọi giá trị ngoài sale, rent_lt", async () => {
  await assert.rejects(
    c.query(`INSERT INTO sale_offer_records (offer_id, kind, first_seen, last_seen) VALUES ('offer_tt1_e3_vi_kind', 'rent_st', now(), now())`),
    /check constraint/,
  );
});

ca("E3 hằng số lệnh dùng bằng giá trị trong offers-filters.ts", () => {
  const src = readFileSync(path.join(ROOT, "app/src/lib/offers-filters.ts"), "utf8");
  for (const ten of ["OFFER_SALE_MIN_VND", "OFFER_RENT_MIN_VND", "OFFER_RENT_MAX_VND", "OFFER_RECENT_DAYS"]) {
    const v = Number(new RegExp(`export const ${ten} = ([0-9_]+);`).exec(src)[1].replaceAll("_", ""));
    assert.equal(HANG_SO[ten], v, ten);
  }
});

ca("E3 chiều đỏ: sổ quyền thôi cho S06 lên cổng → lệnh mất đúng tin S06", async () => {
  const goc = await tapCuaLenh();
  const con = await tapCuaLenh(undefined, { ...HANG_SO, OFFER_PORTAL_SOURCES: HANG_SO.OFFER_PORTAL_SOURCES.filter((x) => x !== "S06") });
  const mat = [...goc].filter((x) => !con.has(x));
  assert.ok(mat.length > 0 && con.size > 0, "đồ thử thiếu tin S06 hay tin S03 đạt");
  const { rows } = await c.query("SELECT DISTINCT source FROM sale_offers WHERE offer_id = ANY($1::text[])", [mat]);
  assert.deepEqual(rows.map((x) => x.source), ["S06"]);
});

ca("E3 chiều đỏ: SQL bỏ điều kiện area_id → ca đỏ «area_id»", async () => {
  const sql = readFileSync(SQL_PATH, "utf8").replace(" AND o.area_id IS NOT NULL", "");
  const lech = kiemTap(await tapCuaLenh(sql), await tapCuaApp(rutVisible()));
  assert.deepEqual(lech, ["area_id"]);
});

ca("E3 chiều đỏ: bản sao offers-filters.ts đổi OFFER_SALE_MIN_VND → ca đỏ gọi tên hằng số", async () => {
  const goc = mkdtempSync(path.join(tmpdir(), "tt1-e3-"));
  mkdirSync(path.join(goc, "app/src/lib"), { recursive: true });
  for (const t of ["offers-filters.ts", "vocab.generated.ts", "offers-public.ts"]) {
    cpSync(path.join(ROOT, "app/src/lib", t), path.join(goc, "app/src/lib", t));
  }
  const tep = path.join(goc, "app/src/lib/offers-filters.ts");
  writeFileSync(tep, readFileSync(tep, "utf8").replace("OFFER_SALE_MIN_VND = 500_000_000", "OFFER_SALE_MIN_VND = 300_000_000"));
  // lệnh đọc bản sao đã đổi, app giữ bản thật: tập lệch đúng tin vi phạm ngưỡng bán
  const lech = kiemTap(await tapCuaLenh(undefined, docHangSoVisible(goc)), await tapCuaApp(rutVisible()));
  assert.deepEqual(lech, ["OFFER_SALE_MIN_VND"]);
});

// ---------- HT86: tin S03 thiếu m² có dải diện tích ----------

const SHA_TRUOC_HT86 = "284b1ff4d410889b81461d2d4be9fd07b4165617";
const SAU_LOAI = Object.keys(TIN_HT86).filter((ten) => !TIN_HT86[ten].chiMoc);

function sqlO(sha) {
  const r = spawnSync("git", ["show", `${sha}:pipeline/sql/460_thuoc-do-tre.sql`], { cwd: ROOT, encoding: "utf8" });
  assert.equal(r.status, 0, `không đọc được câu đo ở ${sha}: ${r.stderr}`);
  return cauCuThamSoMoi(r.stdout);
}

ca("HT86-AC-1 tập tin thước bằng tập cổng: sáu loại tin theo diện tích và dải", async () => {
  const lenh = await tapCuaLenh();
  assert.deepEqual(kiemTap(lenh, await tapCuaApp(rutVisible())), []);
  assert.equal(SAU_LOAI.length, 6);
  assert.deepEqual(Object.fromEntries(SAU_LOAI.map((ten) => [ten, lenh.has(maHt86(ten))])), Object.fromEntries(SAU_LOAI.map((ten) => [ten, TIN_HT86[ten].hien])));
});

ca("HT86-AC-1 chiều đỏ: câu đo ở main cũ lệch đúng một trong sáu loại, «co_dai»", async () => {
  const lech = kiemTap(await tapCuaLenh(sqlO(SHA_TRUOC_HT86)), await tapCuaApp(rutVisible()));
  assert.deepEqual(lech.filter((ten) => SAU_LOAI.includes(ten)), ["co_dai"]);
  assert.deepEqual(lech.filter((ten) => !SAU_LOAI.includes(ten)).sort(), ["co_dai_som", "co_dai_suy_lai"], "ngoài sáu loại chỉ lệch hai tin mang dải của ca mốc");
});

/** «Đăng → hiện» của từng tin HT86 theo câu đo, phút làm tròn 3 số. Thêm mã tin vào ba phần chiếu của 460 và thay câu tổng kết cuối bằng câu liệt kê tin. */
async function phutTungTin(goc = readFileSync(SQL_PATH, "utf8"), chay = chayChiDoc) {
  const sql = ["SELECT u.nguon, u.hien_duoc, c.dang", "SELECT u.nguon, u.hien_duoc, p.dang", "SELECT m.nguon, m.hien_duoc, m.dang"]
    .reduce((s, a) => thayMot(s, a, a.replace(/^SELECT (\w)\./, "SELECT $1.offer_id, $1.")), goc);
  const i = sql.lastIndexOf("\nSELECT nguon, to_char(ngay");
  assert.ok(i > 0, "không tìm được câu tổng kết của 460");
  const { params } = cauDo({ ngays: [D0], luot: LUOT, hangSo: HANG_SO, sql });
  const r = await chay(c, `${sql.slice(0, i)}
SELECT offer_id, round((extract(epoch FROM hien - dang) / 60)::numeric, 3)::float8 AS phut FROM t WHERE hien_duoc AND offer_id LIKE 'offer_tt1_ht86_%'`, params);
  return Object.fromEntries(r.rows.map((x) => [x.offer_id.replace("offer_tt1_ht86_", ""), x.phut]));
}
const DAP_AN_HT86 = Object.fromEntries(Object.entries(TIN_HT86).filter(([, t]) => t.hien).map(([ten, t]) => [ten, t.phut]));
/** Tên các tin lệch đáp án. */
const kiemPhut = (phut) => Object.keys({ ...DAP_AN_HT86, ...phut }).filter((ten) => phut[ten] !== DAP_AN_HT86[ten]).sort();

ca("HT86-AC-2 mốc của tin mang dải: muộn hơn giữa dữ kiện đầu và dải đầu tiên; tin có m² không đổi", async () => {
  const phut = await phutTungTin();
  assert.deepEqual(phut, DAP_AN_HT86);
  // số của bảng: năm tin 51,965 × 4 và 127,338 → p50 51,965; p90 = 51,965 + 0,6 × 75,373 = 97,189
  const o = tim(await doNgay([D0]), "S03", D0);
  assert.deepEqual([o.n, o.p50, o.p90, o.cho_sync, o.thieu_moc, o.chua_hien], [5, 52, 97.2, 0, 0, 2]);
});

const thayMot = (sql, a, b) => {
  assert.equal(sql.split(a).length, 2, `câu đo không còn đúng một chỗ «${a}»`);
  return sql.replace(a, b);
};
const DOT_BIEN_MOC = [
  ["bỏ vế dải", (s) => thayMot(s, "greatest(min(f.created_at), dai.luc)", "min(f.created_at)"), ["co_dai"]],
  ["lấy lần suy lại", (s) => thayMot(s, "f.value_low IS NOT NULL\n", "f.value_low IS NOT NULL AND f.retracted_at IS NULL\n"), ["co_dai_suy_lai"]],
  ["bỏ điều kiện thiếu m²", (s) => thayMot(thayMot(s, " AND u.hien_duoc AND u.thieu_m2", " AND u.hien_duoc"), "CASE WHEN u.thieu_m2 THEN", "CASE WHEN true THEN"), ["co_m2_con_dai"]],
];
for (const [ten, doi, mong] of DOT_BIEN_MOC) {
  ca(`HT86-AC-2 chiều đỏ: ${ten} → ca đỏ nêu «${mong}»`, async () => {
    assert.deepEqual(kiemPhut(await phutTungTin(doi(readFileSync(SQL_PATH, "utf8")))), mong);
  });
}

/** Đổi luật của dải ở tin «co_dai» lần lượt qua mọi luật bên ghi khai; trả tên luật mà câu đo không lấy làm mốc dải.
 *  Bảng dữ kiện chỉ cho thêm, nên đổi trong một giao dịch tắt trigger rồi lùi trọn. */
async function luatBiSot(sql) {
  const sot = [];
  const doi = (rule) => c.query("UPDATE field_assertions SET rule_id = $1 WHERE subject_key = 'S03:tt1-p-ht86-co_dai' AND field = 'living_area'", [rule]);
  await c.query("BEGIN");
  try {
    await c.query("SET LOCAL session_replication_role = replica");
    for (const rule of TAT_CA_RULE) {
      assert.equal((await doi(rule)).rowCount, 1);
      if ((await phutTungTin(sql, (cl, cau, ts) => cl.query(cau, ts))).co_dai !== DAP_AN_HT86.co_dai) sot.push(rule);
    }
  } finally {
    await c.query("ROLLBACK");
  }
  return sot;
}

ca("HT86-AC-2 mọi luật dải của bên ghi đều vào mốc; chiều đỏ: câu đo bỏ một luật thì nêu đúng luật ấy", async () => {
  assert.deepEqual(await luatBiSot(), []);
  for (const rule of TAT_CA_RULE) assert.deepEqual(await luatBiSot(thayMot(readFileSync(SQL_PATH, "utf8"), `'${rule}'`, "'x'")), [rule]);
});

// ---------- E5 ----------

function kiemE5(o) {
  const loi = [];
  if (o.n !== 1) loi.push("chờ sync");
  if (o.cho_sync !== 1) loi.push("đếm chờ sync");
  if (o.thieu_moc !== 1) loi.push("đếm thiếu mốc");
  if (o.p50 !== 43.7) loi.push("phân vị lẫn tin chờ sync hay thiếu mốc");
  return loi;
}

ca("E5 tin chờ sync và tin thiếu mốc không vào n và phân vị, được đếm riêng", async () => {
  const o = tim(await doNgay([D3]), "S06", D3);
  console.log(JSON.stringify(o));
  // tin thường: 00:00 → run 00:25:49 → 00:43:40.458 = 43.674′
  assert.deepEqual(kiemE5(o), []);
});

ca("E5 chiều đỏ: bỏ lọc (n tăng 2) → ca đỏ «chờ sync»", async () => {
  const o = tim(await doNgay([D3]), "S06", D3);
  assert.ok(kiemE5({ ...o, n: o.n + 2 }).includes("chờ sync"));
});

// ---------- E6, E7: CLI ----------

function chayCli(args) {
  const r = spawnSync(process.execPath, [SCRIPT, ...args], {
    encoding: "utf8",
    timeout: 300_000,
    env: { PATH: process.env.PATH, HOME: process.env.HOME, DATABASE_URL: RIENG.url, CLOUD_SYNC_LOG: LOG },
  });
  return { ma: r.status, out: r.stdout, err: r.stderr };
}

const TRUONG_JSON = ["nguon", "ngay", "n", "p50", "p90", "p50_san_sang", "cho_sync", "thieu_moc", "phan"];

function kiemE6(json, bang) {
  const loi = [];
  if (json.ma !== bang.ma) loi.push(`--json thoát ${json.ma} ≠ ${bang.ma}`);
  let mang;
  try {
    mang = JSON.parse(json.out);
  } catch {
    return [...loi, "JSON.parse lỗi"];
  }
  if (!Array.isArray(mang) || !mang.length) loi.push("không phải mảng có phần tử");
  for (const p of mang) for (const k of TRUONG_JSON) if (!(k in p)) loi.push(`thiếu ${k}`);
  return [...new Set(loi)];
}

ca("E6 --json: mảng JSON hợp lệ, đủ trường, mã thoát bằng lần chạy bảng (ca đỏ và ca thoát 0)", () => {
  for (const args of [["--ngay", D1], ["--ngay", HOM_NAY], ["--so-ngay", "4"]]) {
    const bang = chayCli(args);
    const json = chayCli([...args, "--json"]);
    assert.deepEqual(kiemE6(json, bang), [], `${args.join(" ")}: ${json.err}`);
    console.log(`E6 ${args.join(" ")}: thoát ${bang.ma}`);
  }
  assert.equal(chayCli(["--ngay", D1]).ma, 1, "ngày D1 đỏ → 1");
  assert.equal(chayCli(["--ngay", HOM_NAY]).ma, 0, "chỉ hôm nay (dở ngày) → 0");
});

ca("E6 chiều đỏ: ca đỏ mà --json thoát 0 → ca đỏ", () => {
  const bang = chayCli(["--ngay", D1]);
  assert.ok(kiemE6({ ...chayCli(["--ngay", D1, "--json"]), ma: 0 }, bang).some((l) => l.includes("--json thoát 0")));
});

function kiemLo(text) {
  const loi = [];
  if (text.includes(BI_MAT.offerId) || /offer_tt1_/.test(text)) loi.push("lộ mã tin");
  if (text.includes(BI_MAT.ten)) loi.push("lộ tên");
  if (text.includes(BI_MAT.sdt) || text.includes("901234567")) loi.push("lộ SĐT");
  if (text.includes(BI_MAT.chu) || text.includes("Đống Đa")) loi.push("lộ chữ bài");
  const ma = new Set(text.match(/\bS\d{2}\b/g) ?? []);
  for (const x of ma) if (x !== "S03" && x !== "S06") loi.push(`mã nguồn lạ ${x}`);
  return loi;
}

ca("E7 bảng, JSON và stderr chỉ mang mã S03, S06 — không mã tin, tên, SĐT, chữ bài", () => {
  for (const args of [["--ngay", D3], ["--ngay", D3, "--json"], ["--so-ngay", "4"], ["--so-ngay", "4", "--json"]]) {
    const r = chayCli(args);
    assert.deepEqual(kiemLo(r.out + r.err), [], args.join(" "));
    assert.ok(/S03/.test(r.out) && /S06/.test(r.out), "đầu ra phải có cả S03 và S06");
  }
});

ca("E7 giao dịch đo là READ ONLY: transaction_read_only = on, ghi qua cùng hàm báo lỗi", async () => {
  const r = await chayChiDoc(c, "SHOW transaction_read_only");
  assert.equal(r.rows[0].transaction_read_only, "on");
  const t = await chayChiDoc(c, "SHOW statement_timeout");
  assert.equal(t.rows[0].statement_timeout, "5min");
  await assert.rejects(
    chayChiDoc(c, `INSERT INTO areas (id, region_type, name, country_code) VALUES ('vn-tt1-ghi', 'ward', 'x', 'VN')`),
    (e) => e.code === "25006",
  );
});

ca("E7 chiều đỏ: in thêm offer_id → ca đỏ «lộ mã tin»", () => {
  const r = chayCli(["--ngay", D3, "--json"]);
  assert.ok(kiemLo(`${r.out}\n${BI_MAT.offerId}`).includes("lộ mã tin"));
});
