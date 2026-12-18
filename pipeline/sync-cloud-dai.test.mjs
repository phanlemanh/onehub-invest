// node --test pipeline/sync-cloud-dai.test.mjs — GC3 dien-tich-suy-ra-len-cong E2 (thuần, không DB): offer_area_band đi lên cloud
// như bảng con của tin sống; tệp DDL cloud khớp cột view 158; quyền sync_swap ở tệp riêng, đúng ba quyền.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import * as SC from "./sync-cloud.mjs";

const doc = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const DDL = "docs/ops/cloud-schema-catchup-2026-12-02-offer-area-band.sql";
const GRANT = "docs/ops/cloud-grant-2026-12-02-offer-area-band-sync-swap.sql";

/** Phép kiểm, nhận một module sync-cloud (thật hay giả) — trả danh sách lỗi (dùng chung cho chiều đỏ). */
export function kiemCauHinh(sc) {
  const loi = [];
  const i = sc.FILL.indexOf("offer_area_band");
  if (i < 0) loi.push("offer_area_band không có trong FILL");
  else if (i < sc.FILL.indexOf("sale_offers")) loi.push("offer_area_band đứng trước sale_offers trong FILL");
  if (JSON.stringify(sc.CHILD_OF_LIVE.offer_area_band) !== JSON.stringify(["offer_id", "sale_offers", "offer_id"])) loi.push("CHILD_OF_LIVE thiếu offer_area_band");
  if (sc.BANG_TUY_CHON.get("offer_area_band") !== DDL) loi.push("BANG_TUY_CHON không trỏ tệp DDL của offer_area_band");
  return loi;
}

test("GC3-AC-2/cau-hinh: FILL, CHILD_OF_LIVE, BANG_TUY_CHON (kèm chiều đỏ)", () => {
  assert.deepEqual(kiemCauHinh(SC), []);
  const gia = { ...SC, CHILD_OF_LIVE: Object.fromEntries(Object.entries(SC.CHILD_OF_LIVE).filter(([k]) => k !== "offer_area_band")) };
  assert.deepEqual(kiemCauHinh(gia), ["CHILD_OF_LIVE thiếu offer_area_band"]);
});

test("GC3-AC-2/ddl: cột bảng cloud bằng cột view 158; REVOKE anon/authenticated; không GRANT trong tệp DDL; tệp GRANT đúng ba quyền", () => {
  const view = doc("db/migrations/158_offer_area_band.sql");
  const cotView = [...view.slice(view.indexOf("SELECT DISTINCT ON"), view.indexOf("FROM sale_offers")).matchAll(/AS (\w+)|o\.(offer_id),/g)]
    .map((m) => m[1] ?? m[2]);
  const ddl = doc(DDL);
  const than = ddl.slice(ddl.indexOf("CREATE TABLE"), ddl.indexOf(");"));
  const cotDdl = [...than.matchAll(/^\s{2}(\w+)\s/gm)].map((m) => m[1]);
  assert.deepEqual(cotDdl, cotView, "cột DDL cloud lệch view 158");
  assert.match(ddl, /REVOKE ALL ON offer_area_band FROM anon, authenticated;/);
  assert.doesNotMatch(ddl.replace(/^--.*$/gm, ""), /GRANT/);
  const g = doc(GRANT).replace(/^--.*$/gm, "");
  assert.match(g, /GRANT SELECT, INSERT, DELETE ON offer_area_band TO sync_swap;/);
  assert.doesNotMatch(g, /UPDATE/);
});

// HT64 sync-khong-ket-vi-dai E2, E3 (thuần): rào tụt của offer_area_band tin dòng sổ `dtsr:dai` mới nhất, sai lệch 10 %.
const NOW64 = new Date("2026-12-11T07:00:00Z");
const soDai = (remaining, gioTruoc) => ({ action: "dtsr:dai", at: new Date(NOW64 - gioTruoc * 3600_000), detail: { remaining } });
const MA_TRAN_AC2 = [
  ["(1) local 460, sổ 2 giờ remaining 460", { table: "offer_area_band", local: 460, audits: [soDai(460, 2)] }, true],
  ["(2) local 450 ≥ 90 % của 460", { table: "offer_area_band", local: 450, audits: [soDai(460, 2)] }, true],
  ["(3) local 400 < 90 % của 460", { table: "offer_area_band", local: 400, audits: [soDai(460, 2)] }, false],
  ["(4) sổ quá 24 giờ", { table: "offer_area_band", local: 460, audits: [soDai(460, 25)] }, false],
  ["(5) không sổ", { table: "offer_area_band", local: 460, audits: [] }, false],
  ["(6) sổ dtsr:dai không miễn sale_offers", { table: "sale_offers", local: 460, audits: [soDai(460, 2)] }, false],
  ["(7) local 1.600 ≥ 50 %, không sổ", { table: "offer_area_band", local: 1600, audits: [] }, true],
  ["(8) sổ cũ khớp, sổ mới không khớp", { table: "offer_area_band", local: 420, audits: [soDai(460, 20), soDai(2948, 1)] }, false],
];

test("HT64-AC-2/ma-tran: tám ca viết trước, cloud 2.948", () => {
  const sai = MA_TRAN_AC2.filter(([, a, ok]) => SC.shrinkVerdict({ ...a, cloud: 2948, now: NOW64 }).ok !== ok).map(([ten]) => ten);
  assert.deepEqual(sai, []);
  assert.equal(MA_TRAN_AC2.length, 8);
  const qua = SC.shrinkVerdict({ ...MA_TRAN_AC2[0][1], cloud: 2948, now: NOW64 });
  assert.match(qua.reason, /dtsr:dai mới nhất \(2026-12-11T05:00:00\.000Z, remaining 460\)/);
  for (const i of [2, 7]) assert.match(SC.shrinkVerdict({ ...MA_TRAN_AC2[i][1], cloud: 2948, now: NOW64 }).reason, /local tụt offer_area_band: \d+ < 50% của 2948/);
  // Đối chứng dương: cách so cũ (một dòng bất kỳ, so bằng) cho qua ca (8) — thước phân biệt được hai cách.
  assert.equal(SC.shrinkVerdict({ ...MA_TRAN_AC2[7][1], local: 460, cloud: 2948, now: NOW64, lech: {} }).ok, true);
  assert.equal(SC.shrinkVerdict({ ...MA_TRAN_AC2[7][1], local: 460, cloud: 2948, now: NOW64 }).ok, false);
});

test("HT64-AC-2/thieu-so: dòng sổ mới nhất không mang remaining (bước dải ghi lúc thiếu view) → dừng, kể cả local 0", () => {
  for (const remaining of [null, undefined, "", "abc"]) {
    for (const local of [0, 460]) {
      const v = SC.shrinkVerdict({ table: "offer_area_band", local, cloud: 2948, now: NOW64, audits: [soDai(remaining, 2)] });
      assert.equal(v.ok, false, `remaining ${JSON.stringify(remaining)}, local ${local}`);
      assert.match(v.reason, /local tụt offer_area_band/);
    }
  }
  // Dòng mới nhất thiếu số không nhường cho dòng cũ hơn có số.
  assert.equal(SC.shrinkVerdict({ table: "offer_area_band", local: 460, cloud: 2948, now: NOW64, audits: [soDai(460, 5), soDai(null, 1)] }).ok, false);
  // Đối chứng dương: remaining 0 là số thật (bảng rỗng hợp lệ) → qua.
  assert.equal(SC.shrinkVerdict({ table: "offer_area_band", local: 0, cloud: 2948, now: NOW64, audits: [soDai(0, 2)] }).ok, true);
});

test("HT64-AC-2/khai-bao: chỉ offer_area_band khai dtsr:dai, sai lệch 0,9, bảng khác giữ SHRINK_MIN 0,5", () => {
  assert.deepEqual(SC.SHRINK_AUDIT, { offer_area_band: "dtsr:dai" });
  assert.deepEqual(SC.SHRINK_AUDIT_LECH, { "dtsr:dai": 0.9 });
  assert.equal(SC.SHRINK_MIN, 0.5);
});

const bangSo = (xoa) => new Map([["offer_area_band", { xoa: Array.from({ length: xoa }, (_, i) => [i]) }]]);
const soKhoa = (n, t = "offer_area_band") => ({ bang: new Map([[t, { size: n }]]) });

test("HT64-AC-3/*: chặn xoá tăng dần — sổ dtsr:dai khớp thì đi tiếp, không sổ thì dừng như cũ, bảng khác giữ chặn", () => {
  const counts = { offer_area_band: 460 };
  const mien = SC.chanXoaTangDan({ bangSo: bangSo(2488), so: soKhoa(2948), counts, audits: [soDai(460, 2)], now: NOW64 });
  assert.equal(mien.length, 1);
  assert.match(mien[0], /xoá offer_area_band: 2488 khoá > 50% của 2948 dòng sổ — tụt offer_area_band có sổ dtsr:dai/);
  assert.throws(() => SC.chanXoaTangDan({ bangSo: bangSo(2488), so: soKhoa(2948), counts, audits: [], now: NOW64 }),
    /xoá offer_area_band: 2488 khoá > 50% của 2948 dòng sổ — không tráo/);
  const khac = new Map([["sale_offers", { xoa: Array.from({ length: 600 }, (_, i) => [i]) }]]);
  assert.throws(() => SC.chanXoaTangDan({ bangSo: khac, so: soKhoa(1000, "sale_offers"), counts: { sale_offers: 400 }, audits: [soDai(400, 2)], now: NOW64 }),
    /xoá sale_offers: 600 khoá > 50% của 1000 dòng sổ — không tráo/);
  // Xoá dưới 50 % thì không xét sổ.
  assert.deepEqual(SC.chanXoaTangDan({ bangSo: bangSo(100), so: soKhoa(2948), counts, audits: [], now: NOW64 }), []);
});
