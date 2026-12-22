// nguon-kho.test.mjs — NK2 thước vận hành nguồn kho, ca thuần (không DB): _acceptance/thuoc-van-hanh-nguon-kho E3 (AC-3), E5 (AC-4).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { diaChiDb, dotBienMoiTruong, gomLanThu, ngayDo, themLanRong, tinhThe, xepThe } from "../lib/nguon-kho.mjs";

const lan = (dong, luc, bang = "stg_a") => ({ snapshot_id: `snap-${luc}`, luc, theo_bang: { [bang]: dong }, dong });
const nguon = (status, stg_tables = ["stg_a", "stg_b"]) => ({ code: "K91", status, stg_tables });
const ma = (t) => t.detail.canh_bao.map((c) => c.ma);

// Ma trận bảy ca viết trước (AC-3), một assert mỗi ca.
const CA = [
  ["active · khai hai bảng · 0 dòng", nguon("active"), [], [], "fail", ["nap-0-dong"], "đã khai 2 bảng nạp, 0 dòng"],
  ["active · một bảng thiếu", nguon("active"), [lan(5, "2026-12-01T00:00:00.000Z")], ["stg_b"], "fail", ["bang-thieu"], "bảng nạp không có trong DB: stg_b"],
  ["active · không khai bảng", nguon("active", []), [], [], "warn", ["chua-khai-bang-nap"], "chưa khai bảng nạp trong sổ nguồn"],
  ["draft", nguon("draft"), [], [], "skip", [], null],
  ["paused", nguon("paused"), [], [], "skip", [], null],
  ["completed", nguon("completed"), [], [], "skip", [], null],
  ["active · có dòng", nguon("active"), [lan(7, "2026-12-01T00:00:00.000Z")], [], "pass", [], null],
];
for (const [ten, n, l, thieu, status, canh, lyDo] of CA) {
  test(`NK2-AC-3 ${ten} → ${status}${canh.length ? ` ${canh.join(",")}` : ""}`, () => {
    const t = tinhThe(n, l, thieu);
    assert.deepEqual({ status: t.status, canh: ma(t), lyDo: t.detail.canh_bao[0]?.ly_do ?? (status === "skip" ? t.detail.ly_do : null) },
      { status, canh, lyDo: lyDo ?? (status === "skip" ? `nguồn ${n.status}` : null) });
  });
}
test("NK2-AC-3 chiều đỏ: đột biến coi draft là active thì ca draft không còn skip", () => {
  assert.notEqual(tinhThe(nguon("draft"), [], [], { dotBien: "draft-la-active" }).status, "skip");
});

// AC-4: lần trước 1000 dòng.
const haiLan = (moi, opts) => tinhThe(nguon("active", ["stg_a"]), [lan(1000, "2026-12-01T00:00:00.000Z"), lan(moi, "2026-12-02T00:00:00.000Z")], [], opts);
test("NK2-AC-4 949 sau 1000 → co-rut, fail, lý do nêu dòng và phần trăm", () => {
  const t = haiLan(949);
  assert.deepEqual([t.status, ma(t), t.detail.canh_bao[0].ly_do], ["fail", ["co-rut"], "lần gần nhất ít hơn lần trước 51 dòng (−5,1%)"]);
});
test("NK2-AC-4 950 sau 1000 (đúng 5%) → không co-rut", () => assert.deepEqual([haiLan(950).status, ma(haiLan(950))], ["pass", []]));
test("NK2-AC-4 1200 sau 1000 → không co-rut, biến động +200", () => {
  const t = haiLan(1200);
  assert.deepEqual([ma(t), t.detail.bien_dong], [[], { dong: 200, ti_le: 0.2 }]);
});
test("NK2-AC-4 một lần thu → không có biến động", () => {
  const t = tinhThe(nguon("active", ["stg_a"]), [lan(1000, "2026-12-01T00:00:00.000Z")]);
  assert.deepEqual([t.detail.bien_dong, t.detail.lan_truoc, ma(t)], [null, null, []]);
});
test("NK2-AC-4 chiều đỏ: ngưỡng 10% làm ca 949 mất co-rut (thước bắt được đột biến ngưỡng)", () => {
  assert.deepEqual(ma(haiLan(949, { dotBien: "nguong-10" })), [], "ngưỡng 10% không bật ở −5,1% — ca 949 ở trên đỏ khi ngưỡng đổi");
});

test("NK2-AC-4 lần thu mới nạp 0 dòng → co-rut −100%; lần rỗng cũ hơn lần có dòng thì không đổi gì; hai lần rỗng không che lần có dòng", () => {
  const co = [lan(900, "2026-12-01T00:00:00.000Z"), lan(1000, "2026-12-02T00:00:00.000Z")];
  const rong = (...luc) => luc.map((l) => ({ snapshot_id: `rong-${l}`, luc: l }));
  const the = (r) => tinhThe(nguon("active", ["stg_a"]), themLanRong(co, r));
  const t = the(rong("2026-12-04T00:00:00.000Z", "2026-12-03T00:00:00.000Z"));
  assert.deepEqual([t.status, t.detail.canh_bao[0]?.ly_do, t.detail.lan_gan, t.detail.lan_truoc, t.detail.tong_dong],
    ["fail", "lần gần nhất ít hơn lần trước 1.000 dòng (−100,0%)", { luc: "2026-12-04T00:00:00.000Z", theo_bang: {}, dong: 0 },
      { luc: "2026-12-02T00:00:00.000Z", dong: 1000 }, 1900]);
  const cu = the(rong("2026-12-01T12:00:00.000Z"));
  assert.deepEqual([cu.status, cu.detail.lan_gan.dong, cu.detail.lan_truoc.dong], ["pass", 1000, 900]);
});

// Phụ trợ dùng chung của AC-2/AC-7: thứ tự lần thu và thứ tự thẻ.
test("NK2-AC-2 gom lần thu: theo giờ; snapshot thiếu giờ coi là cũ hơn, giữa chúng theo chuỗi", () => {
  const dem = [
    { code: "K91", bang: "stg_a", snapshot_id: "b", dong: 3 }, { code: "K91", bang: "stg_b", snapshot_id: "b", dong: 2 },
    { code: "K91", bang: "stg_a", snapshot_id: "a", dong: 4 }, { code: "K91", bang: "stg_a", snapshot_id: "z0", dong: 1 },
    { code: "K91", bang: "stg_a", snapshot_id: "y0", dong: 1 },
  ];
  const ds = gomLanThu(dem, new Map([["a", "2026-12-02T00:00:00.000Z"], ["b", "2026-12-01T00:00:00.000Z"]])).get("K91");
  assert.deepEqual(ds.map((l) => [l.snapshot_id, l.dong]), [["y0", 1], ["z0", 1], ["b", 5], ["a", 4]]);
});
test("NK2-AC-5 detail không mang snapshot_id; đột biến đưa vào thì thấy", () => {
  const l = [lan(10, "2026-12-01T00:00:00.000Z"), lan(12, "2026-12-02T00:00:00.000Z")];
  assert.ok(!JSON.stringify(tinhThe(nguon("active", ["stg_a"]), l).detail).includes("snap-"));
  assert.ok(JSON.stringify(tinhThe(nguon("active", ["stg_a"]), l, [], { dotBien: "snapshot-vao-detail" }).detail).includes("snap-"));
});
test("NK2-AC-7 xếp thẻ đỏ → vàng → đạt → mờ, rồi theo mã", () => {
  const ds = [{ code: "S3", status: "skip" }, { code: "S2", status: "pass" }, { code: "S9", status: "fail" }, { code: "S1", status: "warn" }, { code: "S0", status: "fail" }];
  assert.deepEqual(xepThe(ds).map((t) => t.code), ["S0", "S9", "S1", "S2", "S3"]);
});
test("NK2-AC-1 ngày của dòng là ngày giờ VN: 18:30Z ngày 20 → ngày 21; đột biến UTC → ngày 20", () => {
  const t = new Date("2026-12-20T18:30:00Z");
  assert.deepEqual([ngayDo(t), ngayDo(t, { dotBien: "ngay-utc" })], ["2026-12-21", "2026-12-20"]);
});
test("NK2-AC-5 biến môi trường chỉ mở đột biến «loi»; mọi đột biến khác của thước không lọt vào job thật", () => {
  const ca = ["loi", "bo-chan-lo", "snapshot-vao-detail", "bo-dieu-kien-ngay", "ngay-utc", "draft-la-active", "nguong-10", undefined];
  assert.deepEqual(ca.map((v) => dotBienMoiTruong({ NK2_DOT_BIEN: v })), ["loi", undefined, undefined, undefined, undefined, undefined, undefined, undefined]);
});

test("NK2 địa chỉ DB: env riêng thiếu DATABASE_URL thì ném lỗi, không tự rơi về DB chung", () => {
  assert.throws(() => diaChiDb({}), /thiếu DATABASE_URL/);
  assert.equal(diaChiDb({ DATABASE_URL: "postgres://o:o@localhost:1/rieng" }), "postgres://o:o@localhost:1/rieng");
});

test("NK2 địa chỉ DB: job đêm truyền process.env thì cùng địa chỉ với bước DO3, cả khi có biến lẫn khi vắng", () => {
  const macDinh = (tep) => readFileSync(new URL(tep, import.meta.url), "utf8").match(/process\.env\.DATABASE_URL \?\? "([^"]+)"/)?.[1];
  assert.ok(macDinh("../do-lam-giau.mjs"), "không thấy địa chỉ mặc định của DO3");
  assert.equal(macDinh("../lib/nguon-kho.mjs"), macDinh("../do-lam-giau.mjs"));
  assert.equal(diaChiDb(process.env), process.env.DATABASE_URL ?? macDinh("../do-lam-giau.mjs"));
});
