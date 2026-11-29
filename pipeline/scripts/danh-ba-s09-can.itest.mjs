// danh-ba-s09-can.itest.mjs — DA43 nap-s09-can-cao-tang-vao-danh-ba: itest trên DB thử oneinvest_dbv_s43_<pid> dựng từ db/migrations
// (taoDbThu, đủ 115 · 125 · 130); xoá khi xong. Không bao giờ đụng DB `oneinvest`.
// Chạy: node --test --test-concurrency=1 pipeline/scripts/danh-ba-s09-can.itest.mjs
//   AC-1 ma trận toà trọn (bản thu viết trước, nạp qua bộ nạp DA56 `napDanhBaThuMuc`, mã tiền tố q43).
// Chiều đỏ: DBV_DOT_BIEN=chua-goi-la-tron → ô «tầng gói 1 chưa gọi» đỏ (bản sao tệp hàm, như mẫu banChep của DA56).
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";
import pg from "pg";
import { GOC, taoDbThu, xoaDbThu } from "./db-thu-dbv.mjs";
import { napDanhBaThuMuc } from "../import-s09-danh-ba.mjs";

const TEN = `oneinvest_dbv_s43_${process.pid}`;
const TAM = mkdtempSync(join(tmpdir(), "s43-"));
let db, URL_THU, lib;

/** Hàm thật, hay bản sao có đột biến DBV_DOT_BIEN (thay `/* DOT-BIEN:<tên> *\/ true` bằng false-tương-đương). */
async function napLib() {
  const goc = join(GOC, "pipeline/lib/s09-can-cao-tang.mjs");
  const db_ = process.env.DBV_DOT_BIEN;
  if (!db_) return import(pathToFileURL(goc).href);
  const thay = { "chua-goi-la-tron": [/\/\* DOT-BIEN:chua-goi-la-tron \*\/ true/, "!chuaGoi"] }[db_];
  if (!thay) throw new Error(`đột biến lạ: ${db_}`);
  const ma = readFileSync(goc, "utf8");
  if (!thay[0].test(ma)) throw new Error(`không thấy chỗ đột biến ${db_}`);
  const tep = join(GOC, "pipeline/lib", `.dot-bien-${process.pid}.mjs`);
  writeFileSync(tep, ma.replace(thay[0], thay[1]));
  try { return await import(pathToFileURL(tep).href); } finally { rmSync(tep, { force: true }); }
}

/** Ghi một bản thu v16 giả (manifest + items-0001.json.gz có băm) rồi nạp qua bộ nạp của DA56. */
async function napBan(ten, items) {
  const dir = join(TAM, ten); mkdirSync(dir, { recursive: true });
  const gz = gzipSync(JSON.stringify(items));
  writeFileSync(join(dir, "items-0001.json.gz"), gz);
  writeFileSync(join(dir, "manifest.json"), JSON.stringify({ schemaVersion: 16, snapshotId: ten, city: "vn", source: "s09-danh-ba",
    counts: { items: items.length, failed: 0 },
    files: [{ name: "items-0001.json.gz", sha256: createHash("sha256").update(gz).digest("hex"), bytes: gz.length }] }));
  const log = console.log; console.log = () => {};
  try { return await napDanhBaThuMuc(dir, URL_THU); } finally { console.log = log; }
}

const DA = "q43-da";
const tangGoi1 = (toa, tangs) => ({ kind: "tang", sourceId: toa, meta: { duAnId: DA }, fetchedAt: "2026-11-24T00:00:00Z",
  payload: { code: "200", data: tangs.map(([id, name]) => ({ id, name })) } });
const tangCan = (toa, tang, tangTen, cans, { code = 200, at }) => ({ kind: "can-cao-tang", sourceId: tang, fetchedAt: at,
  meta: { duAnId: DA, toaId: toa, toaTen: `Toà ${toa}`, tangId: tang, tangTen, status: code, soCan: cans.length },
  payload: { code, data: code === 200 ? cans.map((id) => ({ id, code: `X.${tangTen}.${id.slice(-2)}`, name: `X.${tangTen}.${id.slice(-2)}`, increment_number: 1 })) : [] } });
const T1 = "2026-11-24T03:00:00Z", T2 = "2026-11-25T03:00:00Z";

// Ma trận AC-1 viết trước: mỗi ô một toà; [toà, tầng gói 1, bản thu S1, bản thu S2, kỳ vọng {tron, lyDo, soCan}]
const MA_TRAN = [
  ["loi-roi-tot", "q43-t-a", { S1: { code: 500 }, S2: { cans: ["q43-c-a01", "q43-c-a02"] } }, { tron: true, soCan: 2 }],
  ["tot-roi-loi", "q43-t-b", { S1: { cans: ["q43-c-b01", "q43-c-b02"] }, S2: { code: 500 } }, { tron: true, soCan: 2 }],
  ["tot-roi-rong", "q43-t-c", { S1: { cans: ["q43-c-c01"] }, S2: { cans: [] } }, { tron: true, soCan: 1 }],
  ["tot-hai-ban-khong-dem-trung", "q43-t-g", { S1: { cans: ["q43-c-g01", "q43-c-g02"] }, S2: { cans: ["q43-c-g01", "q43-c-g02"] } },
    { tron: true, soCan: 2 }],
  ["tang-goi-1-chua-goi", "q43-t-d", { S1: { cans: ["q43-c-d01"] }, chuaGoi: true }, { tron: false, lyDo: "tang-chua-goi", soCan: 1 }],
  ["tang-chi-ban-rong", "q43-t-e", { S1: { cans: [] } }, { tron: true, soCan: 0 }],
  ["tang-chi-ban-loi", "q43-t-f", { S1: { code: 500 }, S2: { code: 503 } }, { tron: false, lyDo: "tang-loi", soCan: 0 }],
];

before(async () => {
  lib = await napLib();
  URL_THU = await taoDbThu(TEN);
  db = new pg.Client({ connectionString: URL_THU });
  await db.connect();
  const goi1 = [], s1 = [], s2 = [];
  for (const [o, toa, ban] of MA_TRAN) {
    const tang = `${toa}-01`;
    goi1.push(tangGoi1(toa, ban.chuaGoi ? [[tang, "01"], [`${toa}-02`, "02"]] : [[tang, "01"]]));
    for (const [k, dich, at] of [["S1", s1, T1], ["S2", s2, T2]]) {
      const b = ban[k]; if (!b) continue;
      dich.push(tangCan(toa, tang, "01", b.cans ?? [], { code: b.code ?? 200, at }));
    }
    assert.ok(o);
  }
  await napBan("q43__s09-danh-ba__goi1", goi1);
  await napBan("q43__s09-danh-ba__s1", s1);
  await napBan("q43__s09-danh-ba__s2", s2);
});
after(async () => { await db?.end().catch(() => {}); await xoaDbThu(TEN); rmSync(TAM, { recursive: true, force: true }); });

test("AC-1 ma trận toà trọn — mỗi ô một assert trạng thái trọn và số căn không đếm trùng", async () => {
  const { toa } = await lib.docDauVaoCan(db);
  for (const [o, t, , mong] of MA_TRAN) {
    const x = toa.get(t);
    assert.ok(x, `ô «${o}»: thiếu toà`);
    assert.deepEqual({ tron: x.tron, lyDo: x.lyDo, soCan: x.can.length },
      { tron: mong.tron, lyDo: mong.lyDo, soCan: mong.soCan }, `ô «${o}»`);
  }
});

test("AC-1 bộ đếm đầu vào — tầng tốt, rỗng, lỗi, chưa gọi và căn cộng đúng ma trận", async () => {
  const { dem } = await lib.docDauVaoCan(db);
  assert.deepEqual({ tot: dem.tang_tot, rong: dem.tang_rong, loi: dem.tang_loi, chua_goi: dem.tang_chua_goi, can: dem.can, toa: dem.toa, du_an: dem.du_an },
    { tot: 5, rong: 1, loi: 1, chua_goi: 1, can: 8, toa: 7, du_an: 1 });
});
