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
