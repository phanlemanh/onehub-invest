// bi-danh-toa.test.mjs — DA75 bi-danh-toa-con-thieu: hàm thuần của luật gắn (AC-1 phạm vi Smart City, AC-2 hệ dự án con,
// AC-3 chặn đơn vị giống tên toà). Danh bạ dựng bằng chính `danhBaDuAn` mà bộ đọc DB dùng, từ dòng có khuôn của câu SQL.
//   node --test pipeline/scripts/bi-danh-toa/bi-danh-toa.test.mjs
import { strict as assert } from "node:assert";
import { test } from "node:test";

import { KHU_SLUG } from "../../lib/mau-hai-khu.mjs";
import { xetBai, xetTin } from "../../lib/ghep-tin-danh-muc.mjs";
import { DU_AN_GAN, HE_DU_AN_CON, danhBaDuAn } from "../../lib/ghep-tin-danh-muc-doc.mjs";

const OP1 = "1", SC = "4", MW = "592";
const toa = (key, vung, ...ten) => ({ key, upi: `upi-${key}`, vung, ten });
const nut = (id, parent_id, name, aliases = []) => ({ id, parent_id, name, aliases, nghi: false });

// Danh bạ cấy, cùng khuôn với hàng của docDanhBa: OP1 có phân khu S1 và toà S1.02; Smart City có phân khu Sapphire và toà S1.02
// riêng; Masteri Waterfront (dự án con, chưa có cha) có toà H2, M2, M3.
const toaMw = [toa("mw-h2", MW, "H2"), toa("mw-m2", MW, "M2"), toa("mw-m3", MW, "M3")];
const nutMw = nut(MW, null, "Masteri Waterfront", ["masteri waterfront"]);
const dungOp1 = ({ con = true, quaCha = false } = {}) => danhBaDuAn(OP1,
  [nut("11", OP1, "S1"), ...(con ? [quaCha ? { ...nutMw, parent_id: OP1 } : nutMw] : [])],
  [toa("op1-s102", "11", "S1.02"), ...(con ? toaMw : [])], new Set(con && !quaCha ? [MW] : []));
const dungSc = () => danhBaDuAn(SC, [nut("41", SC, "Sapphire")], [toa("sc-s102", "41", "S1.02")]);
const tin = (du_an, post) => ({ offer_id: `o-${post}`, du_an, property_type: "apartment", post_ids: [post] });

test("BDT-1: Smart City nằm trong phạm vi luật gắn, gắn đúng toà của chính nó", () => {
  assert.deepEqual([...DU_AN_GAN], [KHU_SLUG.op1, KHU_SLUG.gp, "vinhomes-smart-city"]);
  assert.equal(Object.keys(KHU_SLUG).length, 2, "KHU_SLUG của mẫu nhãn giữ hai khu");
  const danhBa = new Map([[OP1, dungOp1()], [SC, dungSc()]]);
  const bai = new Map([["p1", { cot: ["S1.02"], chu: null, banDoc: null }]]);
  const kq = xetTin(tin(SC, "p1"), (p) => bai.get(p), danhBa);
  assert.notEqual(kq.ly_do, "ngoai-pham-vi", "Smart City ngoai-pham-vi");
  assert.deepEqual(kq.gop, { status: "gan", muc: "toa", k: "sc-s102" }, "tin Smart City ghi S1.02 phải gắn toà S1.02 của Smart City");
  // Đối chứng: danh bạ không có Smart City thì tin ra ngoài phạm vi — đúng lỗi 0/474 của câu giao.
  assert.equal(xetTin(tin(SC, "p1"), (p) => bai.get(p), new Map([[OP1, dungOp1()]])).ly_do, "ngoai-pham-vi");
});

test("BDT-2: dự án con của hệ thành vùng con của dự án cha", () => {
  assert.deepEqual([...HE_DU_AN_CON[KHU_SLUG.op1]], ["s09-masteri-waterfront-d6e2befe"]);
  assert.deepEqual([...HE_DU_AN_CON["vinhomes-smart-city"]], ["s09-lumiere-evergreen-e5a58aa1"]);
  const bai = new Map([["p2", { cot: ["H2"], chu: "Bán căn H2 tầng 12", banDoc: null }]]);
  const doc = (p) => bai.get(p);
  for (const [ten, d] of [["hằng", dungOp1()], ["parent_id", dungOp1({ quaCha: true })]]) {
    const kq = xetTin(tin(OP1, "p2"), doc, new Map([[OP1, d]]));
    assert.deepEqual(kq.gop, { status: "gan", muc: "toa", k: "mw-h2" }, `hệ qua ${ten}: tin OP1 ghi H2 phải gắn toà H2 của Masteri Waterfront`);
    assert.equal(d.cha.get(MW), null, `hệ qua ${ten}: dự án con treo thẳng dưới dự án cha`);
  }
  // Dự án con khai trong hằng mà danh bạ đang treo dưới nút khác (cha lệch): trong hệ vẫn treo thẳng dưới dự án cha.
  const lech = danhBaDuAn(OP1, [nut("11", OP1, "S1"), { ...nutMw, parent_id: "999" }], [toa("op1-s102", "11", "S1.02"), ...toaMw], new Set([MW]));
  assert.equal(lech.cha.get(MW), null, "dự án con của hằng phải treo thẳng dưới dự án cha dù parent_id trỏ nút khác");
  // Tin của chính dự án con: danh bạ của nó không đổi vì hệ của dự án cha.
  const rieng = danhBaDuAn(MW, [], toaMw);
  assert.deepEqual(xetTin(tin(MW, "p2"), doc, new Map([[MW, rieng]])).gop, { status: "gan", muc: "toa", k: "mw-h2" });
  // Chiều đỏ: bỏ dự án con khỏi danh bạ cha thì H2 ra ngoài danh bạ.
  const khong = xetTin(tin(OP1, "p2"), doc, new Map([[OP1, dungOp1({ con: false })]]));
  assert.equal([...khong.bai.values()][0].ly_do, "ngoai-danh-ba", "H2 ngoai-danh-ba khi không có hệ");
});

// Ma trận viết trước: mỗi phần tử một chữ bài, model đọc cùng tên toà; đơn vị không được ra toà, tên toà thật phải ra toà.
const MA_TRAN = Object.freeze([
  ["75 m2", "M2", false], ["75m2", "M2", false], ["50tr/m2", "M2", false], ["3 m3", "M3", false], ["43m m2", "M2", false],
  ["toà M2", "M2", true], ["M2-1508", "M2", true], ["M2 tầng 12", "M2", true], ["căn 1508 M2", "M2", true],
]);

test("BDT-3: tên giống đơn vị diện tích, thể tích không tính là tên toà", () => {
  const d = dungOp1();
  assert.equal(MA_TRAN.length, 9);
  for (const [chu, ten, laToa] of MA_TRAN) {
    const banDoc = { label_id: "1", model: "thu", building: { v: ten, cc: "chu_bai", trich_ok: true, trich: chu } };
    const kq = xetBai({ cot: [], chu: `Bán căn ${chu} view hồ`, banDoc }, d);
    if (laToa) assert.equal(kq.k, `mw-${ten.toLowerCase()}`, `«${chu}» phải ra toà ${ten}`);
    else assert.notEqual(kq.muc, "toa", `${chu} la don vi, khong phai toa`);
  }
});
