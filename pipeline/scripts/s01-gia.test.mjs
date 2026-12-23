// s01-gia.test.mjs — HT76 giá một đêm S01 đúng số đêm (_acceptance/gia-mot-dem-s01, E1 ↔ AC-1, E2 ↔ AC-2). Thuần, không DB.
// Giá mong đợi viết tay trong bảng ca, không tính bằng hàm đang thử. Mỗi bản phá chạy trên CÙNG bảng ca và phải trượt
// với đúng thông điệp ghim của evals.yaml.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { giaMotDem, oGia, tongHopGia } from "../lib/s01-gia.mjs";
import { extractListing } from "../transform-airbnb.mjs";

const MAU = new URL("../../_acceptance/gia-mot-dem-s01/mau/", import.meta.url);
const mau = (ten) => JSON.parse(readFileSync(new URL(ten, MAU), "utf8"));

// ---- dựng payload theo đúng hai chỗ trang in giá ----
const sdp = (primaryLine, donGia) => ({
  primaryLine,
  explanationData: donGia ? { priceDetails: [{ items: [{ description: donGia, priceString: primaryLine?.price ?? primaryLine?.discountedPrice }] }] } : null,
});
const chiTiet = (...dsSdp) => ({
  pdpSections: { data: { presentation: { stayProductDetailPage: { sections: { sections: dsSdp.map((s) => ({ section: s === null ? {} : { structuredDisplayPrice: s } })) } } } } },
});
const datPhong = (s) => ({ data: { node: { pdpPresentation: { bookIt: { structuredDisplayPrice: s } } } } });

// ---- AC-1: ma trận 4 số đêm × 2 hình giảm giá × 3 quan hệ đơn giá in sẵn = 24 ca ----
// [số đêm, tổng in trên trang, giá một đêm mong đợi, đơn giá in sẵn khi «cao hơn»]
const SO_DEM = [
  [1, "900.000 ₫", 900000, "1.000.000 ₫"],
  [2, "1.500.000 ₫", 750000, "820.000 ₫"],
  [3, "2.100.000 ₫", 700000, "760.000 ₫"],
  [7, "3.500.000 ₫", 500000, "560.000 ₫"],
];
// đơn giá «bằng» = đúng giá một đêm mong đợi (viết tay, cùng hàng)
const BANG = { 1: "900.000 ₫", 2: "750.000 ₫", 3: "700.000 ₫", 7: "500.000 ₫" };
const CA_AC1 = [];
for (const [n, tong, mong, cao] of SO_DEM) {
  for (const giam of [true, false]) {
    for (const quanHe of ["bang", "cao-hon", "khong-co"]) {
      const dg = quanHe === "khong-co" ? null : `${n} đêm x ${quanHe === "bang" ? BANG[n] : cao}`;
      const line = giam
        ? { originalPrice: "9.999.000 ₫", discountedPrice: tong, qualifier: `cho ${n} đêm` }
        : { price: tong, qualifier: `cho ${n} đêm` };
      CA_AC1.push({ ten: `${n} đêm · ${giam ? "có giá sau giảm" : "một ô giá"} · đơn giá ${quanHe}`, n, tong, mong, payload: chiTiet(sdp(line, dg)) });
    }
  }
}
// hai ca chia lẻ + hai ca chữ khác lệ
const CA_LE = [
  { ten: "100.001 ₫ cho 2 đêm", n: 2, tong: "100.001 ₫", mong: 50001, payload: chiTiet(sdp({ price: "100.001 ₫", qualifier: "cho 2 đêm" })) },
  { ten: "100.000 ₫ cho 3 đêm", n: 3, tong: "100.000 ₫", mong: 33333, payload: chiTiet(sdp({ price: "100.000 ₫", qualifier: "cho 3 đêm" })) },
  { ten: "khoảng trắng không ngắt", n: 2, tong: "1.000.000\u00a0₫", mong: 500000, payload: chiTiet(sdp({ price: "1.000.000\u00a0₫", qualifier: "cho\u00a02\u00a0đêm" })) },
  { ten: "viết hoa", n: 2, tong: "1.000.000 ₫", mong: 500000, payload: chiTiet(sdp({ price: "1.000.000 ₫", qualifier: "Cho 2 Đêm" })) },
];

const so = (s) => { const d = String(s ?? "").replace(/[^\d]/g, ""); return d ? Number(d) : null; };
/** Phân loại ca trượt theo thông điệp ghim của E1. */
function kiemCa(fn, ca) {
  const got = fn(ca.payload)?.gia ?? null;
  if (got === ca.mong) return null;
  const tong = so(ca.tong);
  if (ca.n > 1 && got === tong) return "TONG THANH GIA DEM";
  if (ca.n !== 2 && got === Math.round(tong / 2)) return "CHIA CUNG";
  return `LAY DON GIA TRUOC GIAM`;
}

// ---- ba bản phá (hàm giả dựng trên cùng payload) ----
const tienDau = (p) => oGia(p)[0]?.tien ?? null;
const PHA = {
  "TONG THANH GIA DEM": (p) => ({ gia: so(tienDau(p)) }), // bản cũ: tổng làm giá một đêm
  "LAY DON GIA TRUOC GIAM": (p) => { // lấy đơn giá in sẵn «N đêm x P»
    const sec = p.pdpSections?.data?.presentation?.stayProductDetailPage?.sections?.sections ?? [];
    for (const s of sec) {
      const d = s.section?.structuredDisplayPrice?.explanationData?.priceDetails?.[0]?.items?.[0]?.description;
      const m = String(d ?? "").match(/đêm x ([\d.\s\u00a0]+)/);
      if (m) return { gia: so(m[1]) };
    }
    return giaMotDem(p);
  },
  "CHIA CUNG": (p) => ({ gia: Math.round(so(tienDau(p)) / 2) }),
};

test("HT76-AC-1 ma trận 24 ca: giá một đêm = tổng sau giảm chia số đêm, không dùng đơn giá in sẵn", () => {
  assert.equal(CA_AC1.length, 24);
  let dat = 0;
  for (const ca of [...CA_AC1, ...CA_LE]) {
    const loi = kiemCa(giaMotDem, ca);
    assert.equal(loi, null, `${ca.ten}: ${loi} (ra ${giaMotDem(ca.payload).gia}, mong ${ca.mong})`);
    assert.equal(giaMotDem(ca.payload).soDem, ca.n, ca.ten);
    if (CA_AC1.includes(ca)) dat++;
  }
  console.log(`HT76-AC-1 ma trận ${dat}/24 · chia lẻ và chữ khác lệ ${CA_LE.length}/${CA_LE.length}`);
});

test("HT76-AC-1 chiều đỏ: ba bản phá trượt đúng thông điệp ghim", () => {
  for (const [ghim, fn] of Object.entries(PHA)) {
    const loi = new Set([...CA_AC1, ...CA_LE].map((ca) => kiemCa(fn, ca)).filter(Boolean));
    assert.ok(loi.has(ghim), `bản phá «${ghim}» phải bị bắt; ra: ${[...loi].join(", ") || "lọt"}`);
  }
});

// ---- AC-2: tám ca giá trống, không lấy số nào khác thay ----
const CAN_TUONG_TU = {
  pdpSections: { data: { presentation: { stayProductDetailPage: { sections: { sections: [
    { section: { __typename: "BookItSection" } },
    { section: { __typename: "SimilarListingsSection", listings: [{ pricingQuote: { structuredStayDisplayPrice: {
      primaryLine: { price: "1.234.000 ₫", qualifier: "cho 2 đêm" } } } }] } },
  ] } } } } },
};
const CA_AC2 = [
  ["không nhãn", chiTiet(sdp({ price: "1.000.000 ₫" })), "khong-nhan"],
  ["nhãn «cho 1 tháng»", chiTiet(sdp({ price: "30.000.000 ₫", qualifier: "cho 1 tháng" })), "khong-nhan"],
  ["nhãn «cho 0 đêm»", chiTiet(sdp({ price: "1.000.000 ₫", qualifier: "cho 0 đêm" })), "khong-nhan"],
  ["số tiền «$45»", chiTiet(sdp({ price: "$45", qualifier: "cho 1 đêm" })), "khong-phai-dong"],
  ["ô giá rỗng", chiTiet(sdp({})), "khong-o-gia"],
  ["không ô giá (mẫu thật)", { pdpSections: mau("s01-pdp-khong-gia.json") }, "khong-o-gia"],
  ["không ô giá, có căn tương tự mang giá ₫", CAN_TUONG_TU, "khong-o-gia"],
  ["payload rỗng", {}, "khong-o-gia"],
];

test("HT76-AC-2 tám ca giá trống, lý do đúng", () => {
  let dat = 0;
  for (const [ten, p, lyDo] of CA_AC2) {
    const kq = giaMotDem(p);
    assert.equal(kq.gia, null, `${ten}: ${kq.gia === 1234000 ? "GIA CUA CAN KHAC" : "DOAN SO DEM"} (ra ${kq.gia})`);
    assert.equal(kq.lyDo, lyDo, ten);
    dat++;
  }
  assert.equal(giaMotDem(null).gia, null);
  console.log(`HT76-AC-2 giá trống ${dat}/8`);
});

test("HT76-AC-2 chiều đỏ: đường dự phòng regex lấy giá căn khác; thiếu nhãn coi là 1 đêm", () => {
  // bản dự phòng cũ của transform-airbnb.mjs (trước HT76): chuỗi giá ₫ đầu tiên trong cả payload
  const regexCu = (p) => {
    const m = String(JSON.stringify(p.pdpSections ?? {})).match(/"(?:discountedPrice|priceString|price)":"([\d.,\s]+)₫/);
    return { gia: m ? so(m[1]) : null };
  };
  assert.equal(regexCu(CAN_TUONG_TU).gia, 1234000, "GIA CUA CAN KHAC: bản phá phải lấy giá căn tương tự");
  const doanMotDem = (p) => { const o = oGia(p)[0]; return { gia: o && /₫/.test(o.tien) ? so(o.tien) : null }; };
  const truot = CA_AC2.filter(([, p]) => doanMotDem(p).gia !== null).map(([ten]) => ten);
  assert.ok(truot.includes("không nhãn"), `DOAN SO DEM: bản coi thiếu nhãn là 1 đêm phải bị bắt (lọt: ${truot.join(", ")})`);
});

test("HT76-AC-2 transform không còn đường dự phòng regex", () => {
  assert.equal(extractListing(CAN_TUONG_TU).priceListed, null, "GIA CUA CAN KHAC");
});

test("HT76-AC-1 mẫu thật hai chỗ in giá", () => {
  const dp = giaMotDem({ pdpBookIt: mau("s01-khoi-dat-phong-gia.json") });
  assert.deepEqual([dp.gia, dp.soDem, dp.nguon], [1515491, 2, "dat-phong"]);
  const ct = giaMotDem({ pdpSections: mau("s01-pdp-gia-cu.json") });
  assert.deepEqual([ct.gia, ct.soDem, ct.nguon], [1515491, 2, "chi-tiet"]);
  // khối đặt phòng có mặt mà không ô giá → rơi sang chi tiết trang
  const roi = giaMotDem({ pdpBookIt: datPhong(null), pdpSections: mau("s01-pdp-gia-cu.json") });
  assert.deepEqual([roi.gia, roi.nguon], [1515491, "chi-tiet"], "SAI THU TU KHOI");
  // hai khối khác số → khối đặt phòng
  const hai = giaMotDem({ pdpBookIt: datPhong(sdp({ price: "2.000.000 ₫", qualifier: "cho 2 đêm" })), pdpSections: mau("s01-pdp-gia-cu.json") });
  assert.deepEqual([hai.gia, hai.nguon], [1000000, "dat-phong"], "SAI THU TU KHOI");
  const thuTu = oGia({ pdpBookIt: datPhong(sdp({ price: "1 ₫", qualifier: "cho 1 đêm" })), pdpSections: mau("s01-pdp-gia-cu.json") }).map((o) => o.nguon);
  assert.equal(thuTu[0], "dat-phong", "SAI THU TU KHOI");
  assert.ok(thuTu.length > 1 && thuTu.slice(1).every((n) => n === "chi-tiet"), `SAI THU TU KHOI: ${thuTu.join(", ")}`);
});

// ---- AC-2 báo cáo lô: dòng đếm và CẢNH BÁO ----
const kqDoc = (n, gia) => ({ gia, soDem: n, lyDo: null, nhan: `cho ${n} đêm`, nguon: "chi-tiet" });
const kqTrong = (lyDo, nhan = null) => ({ gia: null, soDem: null, lyDo, nhan, nguon: null });

test("HT76-AC-2 báo cáo: nhãn lạ thì cảnh báo, chỉ thiếu ô giá thì không, căn mất giá thì cảnh báo", () => {
  const lo1 = tongHopGia([
    { id: "a1", kq: kqDoc(2, 750000), giaCu: null }, { id: "a2", kq: kqDoc(1, 900000), giaCu: null }, { id: "a3", kq: kqDoc(2, 500000), giaCu: null },
    { id: "b1", kq: kqTrong("khong-nhan", "cho 1 tháng"), giaCu: null }, { id: "b2", kq: kqTrong("khong-nhan", "/đêm"), giaCu: null },
    { id: "c1", kq: kqTrong("khong-o-gia"), giaCu: null },
  ]);
  assert.deepEqual(lo1.dem, { cho_1_dem: 1, cho_2_dem: 2, khong_nhan: 2, khong_o_gia: 1 });
  assert.equal(lo1.canhBao.length, 1, lo1.canhBao.join("\n"));
  assert.match(lo1.canhBao[0], /^CẢNH BÁO .*2 căn.*cho 1 tháng.*\/đêm/u);

  const lo2 = tongHopGia([{ id: "c1", kq: kqTrong("khong-o-gia"), giaCu: null }, { id: "c2", kq: kqTrong("khong-o-gia"), giaCu: null }]);
  assert.deepEqual(lo2.canhBao, [], "căn chưa từng có giá mà thiếu ô giá chỉ được đếm");

  const lo3 = tongHopGia([
    { id: "abnb_1", kq: kqTrong("khong-o-gia"), giaCu: 1200000 }, { id: "abnb_2", kq: kqTrong("khong-o-gia"), giaCu: 800000 },
    { id: "abnb_3", kq: kqDoc(1, 900000), giaCu: 900000 },
  ]);
  assert.equal(lo3.dem.mat_gia, 2);
  assert.equal(lo3.canhBao.length, 1);
  assert.match(lo3.canhBao[0], /^CẢNH BÁO .*2 căn.*mất giá/u);
  assert.match(lo1.dong, /^giá S01: /);
});
