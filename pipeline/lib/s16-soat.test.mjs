// s16-soat.test.mjs — DA33 nap-s16-vao-danh-ba E9 (AC-9): mã đăng nhập S16 không rời máy; tên nguồn thật không vào diff.
// Token tổng hợp dài (dạng id thật), không giá trị thật nào của nguồn.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";
import pg from "pg";
import { BANG_CAM_S16, kiemBangDay, soatDuLieu, soatS16, thongDiepS16 } from "./s16-soat.mjs";
import { FILL, syncOnce } from "../sync-cloud.mjs";

const MA = "QZ9.081101", TOA_ID = "1700000000001_4242", KHU_ID = "1700000000002_7777";
// Hai tập như tokenS16 trả (lời AC-9 sửa, chờ Mạnh duyệt 17/11): định danh soát mọi bảng, mã căn chỉ ở bảng S16 chạm được.
const TOKEN = { dinhDanh: new Set([TOA_ID, KHU_ID]), maCan: new Set([MA]) };
const sach = new Map([["asset_nodes", [JSON.stringify({ id: 1, name: "Q Khu", meta: { a: "QZ9.08" } })]]]);

// Sửa 05/12 (DN4): Mạnh «DN4: mã S16 đăng nhập lên cloud chỉ /ops — đồng ý» — bốn bảng danh bạ vật thể rời danh sách cấm; bảng thô S16
// vẫn cấm. Ca dưới giữ chiều chặn trên hai bảng stg S16.
test("DA33-AC-9 (a) bảng stg S16 trong danh sách đẩy → dừng trước khi gửi, nêu bảng", async () => {
  assert.equal(kiemBangDay(FILL), null, "FILL thật đang chứa bảng cấm");
  for (const t of ["stg_s16_can", "stg_s16_toa"]) {
    let goi = 0;
    await assert.rejects(
      syncOnce({ local: {}, exec: async () => { goi++; return []; }, log: () => {}, fill: [...FILL, t] }),
      (e) => e.phase === "scan" && e.message.includes(t), `DA33-AC-9 (a) ${t} không bị chặn`);
    assert.equal(goi, 0, `DA33-AC-9 (a) ${t}: đã gọi cloud trước khi chặn`);
  }
  assert.equal(BANG_CAM_S16.length, 1);
  for (const t of ["buildings", "stacks", "units", "registry_aliases"]) assert.equal(kiemBangDay([t]), null, `DN4: ${t} được lên cloud`);
});

const ca = [
  ["(b) mã căn trong asset_nodes", new Map([["asset_nodes", [JSON.stringify({ id: 2, name: `Căn ${MA}`, meta: {} })]]]), MA, "asset_nodes.name"],
  ["(c) toa_id trong asset_nodes", new Map([["asset_nodes", [JSON.stringify({ id: 3, meta: { s16: [TOA_ID] } })]]]), TOA_ID, "asset_nodes.meta"],
  ["(d) toa_id ở bảng khác trong FILL", new Map([...sach, ["sale_offers", [JSON.stringify({ offer_id: "o1", field_provenance: { x: TOA_ID } })]]]), TOA_ID, "sale_offers.field_provenance"],
  ["(d) khu_id ở bảng khác trong FILL", new Map([...sach, ["properties", [JSON.stringify({ id: "p1", note: `khu ${KHU_ID}` })]]]), KHU_ID, "properties.note"],
];
for (const [ten, data, gt, noi] of ca) {
  test(`DA33-AC-9 ${ten} → trúng, thông điệp nêu bảng.cột, không giá trị`, () => {
    const hit = soatDuLieu(data, TOKEN);
    assert.ok(hit, `DA33-AC-9 ${ten} không bị bắt`);
    assert.equal(`${hit.bang}.${hit.cot}`, noi);
    const m = thongDiepS16(hit);
    assert.ok(!m.includes(gt) && !m.toUpperCase().includes(gt.toUpperCase()), `DA33-AC-9 ${ten}: thông điệp lộ giá trị`);
  });
}

test("DA33-AC-9 (e) toa_id trong evidence một thẻ → soatS16 trả đường, không giá trị", () => {
  const the = { item_id: "s16:abcd", evidence: { nguon: "S16", khoa_toa: ["bld_X"], x: [{ y: `toà ${TOA_ID}` }] } };
  assert.deepEqual(soatS16(the, TOKEN), { duong: "evidence.x[0].y" });
  assert.equal(soatS16({ item_id: "s16:abcd", evidence: { nguon: "S16", s16_ref: "0123456789abcdef" } }, TOKEN), null);
});

test("DA33-AC-9 (f) mã căn S16 trong bảng sinh từ tin rao → xanh (số căn người bán ghi công khai, không phải rò)", () => {
  for (const [bang, dong] of [["sale_offers", { offer_id: "o2", unit_number: MA, block_raw: MA.toLowerCase() }],
    ["properties", { id: "p2", note: `căn ${MA}` }]]) {
    assert.equal(soatDuLieu(new Map([...sach, [bang, [JSON.stringify(dong)]]]), TOKEN), null, `DA33-AC-9 (f) mã căn ở ${bang} bị coi là rò`);
  }
  // Đối chứng: cùng giá trị ấy trong bảng S16 chạm được vẫn đỏ, và cách gọi Set trần (luật cũ) vẫn bắt ở bảng tin rao.
  assert.ok(soatDuLieu(new Map([["asset_nodes", [JSON.stringify({ id: 9, name: MA })]]]), TOKEN), "đối chứng (f): mã căn ở asset_nodes không bị bắt");
  assert.ok(soatDuLieu(new Map([["sale_offers", [JSON.stringify({ unit_number: MA })]]]), new Set([MA])), "đối chứng (f): Set trần không bắt ở sale_offers");
});

test("DN4 (lời Mạnh 05/12) mã S16 trong registry_object_aliases → xanh; cùng giá trị ở bảng khác vẫn đỏ", () => {
  const biDanh = [JSON.stringify({ object_key: "unt_X", kind: "ma_nguon", value: MA, source: "S16" }),
    JSON.stringify({ object_key: "bld_X", kind: "ma_nguon", value: TOA_ID, source: "S16" })];
  assert.equal(soatDuLieu(new Map([...sach, ["registry_object_aliases", biDanh]]), TOKEN), null, "DN4: bảng chỉ /ops bị soát S16");
  // Đối chứng: định danh S16 ở bảng toà (không miễn) và mã căn ở asset_nodes vẫn đỏ.
  assert.deepEqual(soatDuLieu(new Map([["buildings", [JSON.stringify({ building_key: "bld_X", note: TOA_ID })]]]), TOKEN),
    { bang: "buildings", cot: "note" }, "đối chứng DN4: toa_id ở buildings không bị bắt");
  assert.ok(soatDuLieu(new Map([["registry_object_aliases", biDanh], ["asset_nodes", [JSON.stringify({ name: MA })]]]), TOKEN),
    "đối chứng DN4: miễn một bảng làm mất soát ở bảng sau");
});

test("DA33-AC-9 payload sạch → xanh; mã trong chuỗi dài hơn không khớp nhầm (ca âm)", () => {
  assert.equal(soatDuLieu(sach, TOKEN), null);
  assert.equal(soatDuLieu(new Map([["asset_nodes", [JSON.stringify({ a: `${MA}X`, b: `X${TOA_ID}` })]]]), TOKEN), null,
    "ca âm: chuỗi con bị bắt nhầm");
  assert.equal(soatDuLieu(sach, null), null);
});

// ---- Tầng A: tên nguồn thật không nằm trong tệp hàng này thêm hay đổi ----
const GOC = join(import.meta.dirname, "../..");
async function tokenTangA() {
  const ra = new Set();
  const bang = [];
  // Tên thư mục bản thu S16 ở máy thu (tầng A) — phần sau «s16-».
  for (const d of [join(GOC, "collector/snapshots/vn"), join(homedir(), "dev/onehub-invest/collector/snapshots/vn")]) {
    if (!existsSync(d)) continue;
    for (const f of readdirSync(d)) {
      const m = /^vn__s16-(.+?)__/.exec(f);
      if (m) { ra.add(m[1].toLowerCase()); ra.add(m[1].toLowerCase().replace(/-/g, " ")); }
    }
  }
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" });
  try {
    await c.connect();
    await c.query("SET default_transaction_read_only = on");
    const { rows } = await c.query(`SELECT DISTINCT lower(x) AS x FROM (SELECT real_name AS x FROM source_registry
                                      UNION ALL SELECT unnest(source_ids) FROM source_registry) s WHERE length(x) >= 5`);
    for (const r of rows) ra.add(r.x);
    // Tên bảng có sẵn của DB (vd bảng snapshot chung mang tên một nguồn từ đời đầu) không phải lần lộ tên mới.
    bang.push(...(await c.query("SELECT lower(table_name) AS t FROM information_schema.tables WHERE table_schema = 'public'")).rows.map((r) => r.t));
  } catch { /* máy không có DB local */ } finally { await c.end().catch(() => {}); }
  return { tk: ra, bang: bang.sort((a, b) => b.length - a.length) };
}
/** Dòng «+» của diff mang token tầng A, sau khi bỏ tên bảng có sẵn: [[tệp, số dòng]]. Không trả token. */
// Đếm theo tệp: mỗi token, số lần ở dòng «+» trừ số lần ở dòng «-». Dòng có sẵn token mà hàng này chỉ sửa phần khác của nó
// (vd nối thêm một tệp test vào dòng "test" của package.json) cho 0 — token không do hàng này thêm. Dư > 0 thì báo tệp.
function dongLo(diff, tk, bang) {
  const dem = new Map(); // tep → Map(token → +/-)
  let tep = null;
  const dau = (l) => {
    let noi = l.toLowerCase();
    for (const b of bang) if (noi.includes(b)) noi = noi.split(b).join(" ");
    return noi;
  };
  for (const l of diff.split("\n")) {
    if (l.startsWith("+++ ")) { tep = l.slice(6); continue; }
    if (l.startsWith("--- ")) continue;
    const chieu = l.startsWith("+") ? 1 : l.startsWith("-") ? -1 : 0;
    if (!chieu) continue;
    const noi = dau(l.slice(1));
    for (const x of tk) {
      const n = noi.split(x).length - 1;
      if (!n) continue;
      if (!dem.has(tep)) dem.set(tep, new Map());
      dem.get(tep).set(x, (dem.get(tep).get(x) ?? 0) + chieu * n);
    }
  }
  const trung = [];
  for (const [f, m] of dem) {
    const du = [...m.values()].filter((v) => v > 0).reduce((a, v) => a + v, 0);
    if (du) trung.push([f, du]);
  }
  return trung;
}
test("DA33-AC-9 tệp hàng này thêm hay đổi không mang tên nguồn thật", async (t) => {
  const { tk, bang } = await tokenTangA();
  if (!tk.size) { t.skip("máy này không có sổ nguồn hay thư mục bản thu — không có token tầng A để soát"); return; }
  let base;
  try { base = execFileSync("git", ["-C", GOC, "merge-base", "HEAD", "origin/main"], { encoding: "utf8" }).trim(); }
  catch { t.skip("không có origin/main"); return; }
  // Chỉ dòng hàng này thêm (diff -U0, dòng «+»), trừ tệp máy sinh (bản đồ, lộ trình) và ảnh.
  const diff = execFileSync("git", ["-C", GOC, "diff", "-U0", base, "--", ".", ":!*.png", ":!LO-TRINH.html", ":!PRODUCT-MAP.md"],
    { encoding: "utf8", maxBuffer: 64 << 20 });
  const t0 = [...tk][0];
  const doiChung = dongLo(`+++ b/q.mjs\n+const x = "${t0}";\n+const y = "${bang[0] ?? "q"}";`, tk, bang);
  assert.deepEqual(doiChung, [["q.mjs", 1]], "đối chứng tầng A: dòng cấy token không bị bắt");
  // Dòng có sẵn token, hàng này chỉ sửa phần khác → không bắt; sửa mà thêm một lần token nữa → bắt.
  assert.deepEqual(dongLo(`+++ b/p.json\n-"a": "${t0} x"\n+"a": "${t0} x y"`, tk, bang), [], "sửa dòng có sẵn token bị bắt nhầm");
  assert.deepEqual(dongLo(`+++ b/p.json\n-"a": "${t0} x"\n+"a": "${t0} x ${t0}"`, tk, bang), [["p.json", 1]], "thêm token vào dòng có sẵn không bị bắt");
  const trung = dongLo(diff, tk, bang);
  assert.deepEqual(trung, [], `dòng thêm mang tên nguồn thật (${trung.length} tệp)`);
});
