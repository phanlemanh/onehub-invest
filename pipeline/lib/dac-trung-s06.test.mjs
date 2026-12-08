// dac-trung-s06.test.mjs — E1 của TS1 (thuoc-tinh-nguon-s06): tầng, hướng, nội thất, pháp lý của tin S06.
// Ma trận đọc từ bảng «Giá trị viết trước» của contract.md qua bộ đọc chung; tin giả dựng từ dòng thô thật đã che
// (fixtures/s06-thuoc-tinh.json), không viết tay khuôn payload.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { docDacTrungS06, LUAT_TS1, luatRutBoTrong } from "./dac-trung-s06.mjs";
import { bangGiaTri } from "../../_acceptance/thuoc-tinh-nguon-s06/probes/bang-gia-tri.mjs";

const BANG = bangGiaTri();
const FIX = JSON.parse(readFileSync(new URL("./fixtures/s06-thuoc-tinh.json", import.meta.url), "utf8")).dong;
const CAN_HO = 1010;
const MA_HUONG = ["east", "west", "south", "north", "northeast", "southeast", "northwest", "southwest"]; // mã 1–8 của AC-3

const doc = (dong, nhom = dong.category) => docDacTrungS06({ payload: dong.payload }, { nhom });
const truong = (out, field) => out.filter((d) => d.field === field);
/** Dòng fixture theo nhãn «danh mục·loại·khoá·chữ»; thiếu là lỗi fixture, không bỏ qua lặng. */
const dongCo = (nhan) => {
  const d = FIX.find((x) => x.nhan === nhan);
  assert.ok(d, `fixture thiếu dòng ${nhan}`);
  return d;
};
/** Bỏ khoá khác khỏi payload để ca chỉ đo đúng một khoá. */
const chiKhoa = (dong, ...khoa) => {
  const p = dong.payload;
  const giu = (arr) => (arr ?? []).filter((x) => khoa.includes(x.id));
  const payload = { type: p.type, feature_params: { compare: { items: giu(p.feature_params?.compare?.items) } }, params: giu(p.params) };
  for (const k of khoa) if (p[k] != null) payload[k] = p[k];
  return { ...dong, payload };
};

test("bảng «Giá trị viết trước» đọc đủ 8 hướng, 9 pháp lý, 5 nội thất", () => {
  assert.equal(BANG.huong.length, 8);
  assert.equal(BANG.phapLy.length, 9);
  assert.equal(BANG.noiThat.length, 5);
  assert.equal(new Set(BANG.phapLy.map((x) => x.ma)).size, 9, "chín mã pháp lý khác nhau từng đôi");
});

// AC-1
test("tầng: 1 và 10 từ dòng thật, 100 phát biểu; 0, 101, «abc» không", () => {
  for (const nhan of ["1010·s·floornumber·(không nhãn):1", "1030·u·floornumber·(không nhãn):10"]) {
    const d = chiKhoa(dongCo(nhan), "floornumber");
    const out = truong(doc(d), "floor_raw");
    assert.deepEqual(out, [{ field: "floor_raw", value: String(Number(d.payload.floornumber)), rule_id: "payload.floornumber" }], nhan);
  }
  const mau = chiKhoa(dongCo("1010·s·floornumber·(không nhãn):1"), "floornumber");
  const voi = (v) => truong(doc({ ...mau, payload: { ...mau.payload, floornumber: v } }), "floor_raw");
  assert.deepEqual(voi("100").map((x) => x.value), ["100"]);
  assert.deepEqual(voi("007").map((x) => x.value), ["7"], "chữ số không đệm");
  for (const rac of ["0", "101", "abc", "2.5", "", null]) assert.deepEqual(voi(rac), [], `tầng ${rac}`);
});

// AC-2
for (const h of BANG.huong) {
  test(`hướng nhà, đất, mặt bằng: «${h.chu}» → ${h.ma}`, () => {
    for (const nhom of [1020, 1030, 1040]) {
      const d = chiKhoa(dongCo(`${nhom}·s·direction·${h.chu}`), "direction");
      assert.deepEqual(truong(doc(d), "direction_faces"), [{ field: "direction_faces", value: h.ma, rule_id: "payload.direction" }], `${nhom}`);
    }
  });
}
test("hướng: chữ lạ hay vắng không phát biểu", () => {
  const d = chiKhoa(dongCo("1020·s·direction·Hướng Nam"), "direction");
  const doiChu = (chu) => ({ ...d, payload: { ...d.payload, feature_params: { compare: { items: [{ id: "direction", label: "Hướng cửa chính", value: chu }] } }, params: [] } });
  assert.deepEqual(truong(doc(doiChu("Hướng Nam Nam")), "direction_faces"), []);
  assert.deepEqual(truong(doc({ ...d, payload: { direction: d.payload.direction } }), "direction_faces"), [], "mã không kèm chữ");
});

// AC-3
for (let ma = 1; ma <= 8; ma++) {
  test(`căn hộ: ban công mã ${ma} → ${MA_HUONG[ma - 1]}`, () => {
    for (const loai of ["s", "u"]) {
      const d = chiKhoa(dongCo(`1010·${loai}·balconydirection·(không nhãn):${ma}`), "balconydirection");
      assert.deepEqual(truong(doc(d, CAN_HO), "direction_faces"),
        [{ field: "direction_faces", value: MA_HUONG[ma - 1], rule_id: "payload.balconydirection" }], loai);
    }
  });
}
test("căn hộ chỉ có hướng cửa thì không phát biểu hướng", () => {
  for (const h of BANG.huong) {
    const d = chiKhoa(dongCo(`1010·s·direction·${h.chu}`), "direction");
    assert.deepEqual(truong(doc(d, CAN_HO), "direction_faces"), [], h.chu);
  }
});
test("căn hộ có cả hướng cửa và ban công: lấy ban công", () => {
  const d = dongCo("1010·s·direction·Hướng Nam");
  const out = truong(doc({ ...d, payload: { ...d.payload, balconydirection: "4" } }, CAN_HO), "direction_faces");
  assert.deepEqual(out.map((x) => [x.value, x.rule_id]), [["north", "payload.balconydirection"]]);
});
test("ban công ngoài 1–8 không phát biểu", () => {
  const d = chiKhoa(dongCo("1010·s·balconydirection·(không nhãn):1"), "balconydirection");
  for (const rac of ["0", "9", "abc"]) assert.deepEqual(truong(doc({ ...d, payload: { ...d.payload, balconydirection: rac } }, CAN_HO), "direction_faces"), [], rac);
});

// AC-4
const NOI_THAT_DONG = FIX.filter((x) => /·furnishing_(sell|rent)·/.test(x.nhan));
for (const n of BANG.noiThat) {
  test(`nội thất: «${n.chu}» → ${n.ma}`, () => {
    const dong = NOI_THAT_DONG.filter((x) => x.nhan.endsWith(`·${n.chu}`));
    assert.ok(dong.length > 0, `fixture không có tin nào mang chữ «${n.chu}»`);
    for (const d0 of dong) {
      const khoa = d0.nhan.split("·")[2];
      const out = truong(doc(chiKhoa(d0, khoa)), "furnished");
      assert.deepEqual(out, [{ field: "furnished", value: n.ma, rule_id: `payload.${khoa}` }], d0.nhan);
    }
  });
}
test("nội thất mã 3: tin bán «Hoàn thiện cơ bản» và tin thuê «Nhà trống» ra hai mã khác nhau", () => {
  const ban = chiKhoa(dongCo("1020·s·furnishing_sell·Hoàn thiện cơ bản"), "furnishing_sell");
  const thue = chiKhoa(dongCo("1020·u·furnishing_sell·Nhà trống"), "furnishing_sell");
  assert.equal(ban.payload.furnishing_sell, thue.payload.furnishing_sell, "hai tin cùng mã nguồn");
  assert.deepEqual([truong(doc(ban), "furnished")[0]?.value, truong(doc(thue), "furnished")[0]?.value], ["hoan_thien_co_ban", "nha_trong"]);
});
test("nội thất: chữ lạ hay vắng không phát biểu", () => {
  const d = chiKhoa(dongCo("1020·s·furnishing_sell·Nội thất đầy đủ"), "furnishing_sell");
  assert.deepEqual(truong(doc({ ...d, payload: { furnishing_sell: d.payload.furnishing_sell } }), "furnished"), [], "mã không kèm chữ");
  const la = { ...d, payload: { ...d.payload, feature_params: { compare: { items: [{ id: "furnishing_sell", label: "Tình trạng nội thất", value: "Nội thất sang" }] } } } };
  assert.deepEqual(truong(doc(la), "furnished"), []);
});

// AC-5
for (const pl of BANG.phapLy) {
  test(`pháp lý: «${pl.chu}» → ${pl.ma}`, () => {
    const dong = FIX.filter((x) => x.nhan.endsWith(`·property_legal_document·${pl.chu}`));
    assert.ok(dong.length > 0, `fixture không có tin nào mang chữ «${pl.chu}»`);
    for (const d0 of dong) {
      const out = truong(doc(chiKhoa(d0, "property_legal_document")), "documents_available");
      assert.deepEqual(out, [{ field: "documents_available", value: pl.ma, rule_id: "payload.property_legal_document" }], d0.nhan);
    }
  });
}
test("pháp lý: chữ nguồn trùng mã số («1», «3») không phát biểu", () => {
  for (const nhan of ["1010·s·property_legal_document·1", "1010·u·property_legal_document·3"]) {
    assert.deepEqual(truong(doc(chiKhoa(dongCo(nhan), "property_legal_document")), "documents_available"), [], nhan);
  }
});

// Chiều đỏ: bản phá đọc MÃ SỐ thay chữ (một bảng mã cho mọi danh mục) phải lệch ở ca mã 3 nội thất và ca pháp lý mã 4.
test("chiều đỏ: bộ đọc theo mã số làm sai ca mã 3 nội thất và ca pháp lý mã 4", () => {
  const MA_NOI_THAT = { 1: "noi_that_cao_cap", 2: "noi_that_day_du", 3: "hoan_thien_co_ban", 4: "ban_giao_tho" };
  const MA_PHAP_LY = { 1: "da_co_so", 2: "dang_cho_so", 3: "giay_to_khac", 4: "hop_dong_dat_coc", 5: "hop_dong_mua_ban", 6: "so_hong_rieng" };
  const sai = [];
  for (const [nhan, khoa, bang, field] of [
    ["1020·u·furnishing_sell·Nhà trống", "furnishing_sell", MA_NOI_THAT, "furnished"],
    ["1020·s·property_legal_document·Không có sổ", "property_legal_document", MA_PHAP_LY, "documents_available"],
  ]) {
    const d = chiKhoa(dongCo(nhan), khoa);
    const dung = truong(doc(d), field)[0]?.value;
    const pha = bang[d.payload[khoa]];
    if (pha !== dung) sai.push(`${nhan}: mã ${d.payload[khoa]} → bản phá ${pha}, đúng ${dung}`);
  }
  assert.equal(sai.length, 2, `bản phá phải lệch đúng hai ô, lệch: ${sai.join(" | ")}`);
});

test("tin không có khoá nào của TS1 không thêm phát biểu mới", () => {
  const out = docDacTrungS06({ payload: { street_name: "Phố Huế" } }, { nhom: 1020 });
  assert.deepEqual(out.filter((d) => ["floor_raw", "direction_faces", "furnished", "documents_available"].includes(d.field)), []);
});

// Khuôn DS1 cho bốn trường TS1 (sửa trong hợp đồng theo E3: tin S06 nguồn bỏ khoá nội thất, phát biểu cũ còn sống, 08/12).
const BON = ["floor_raw", "direction_faces", "furnished", "documents_available"];
const MAU_CO = {
  floor_raw: ["1010·s·floornumber·(không nhãn):10", "floornumber"],
  direction_faces: ["1020·s·direction·Hướng Bắc", "direction"],
  furnished: ["1010·s·furnishing_sell·Nội thất cao cấp", "furnishing_sell"],
  documents_available: ["1010·s·property_legal_document·Sổ hồng riêng", "property_legal_document"],
};
/** Bỏ hẳn khoá `khoa` khỏi tin: khoá cấp gốc lẫn nhãn trong compare.items và params. */
const boKhoa = (dong, khoa) => {
  const p = dong.payload;
  const bo = (arr) => (arr ?? []).filter((x) => x.id !== khoa);
  const payload = { ...p, feature_params: { compare: { items: bo(p.feature_params?.compare?.items) } }, params: bo(p.params) };
  delete payload[khoa];
  return { ...dong, payload };
};

test("LUAT_TS1 đúng bốn trường TS1; mọi rule_id bộ đọc ghi cho bốn trường trên cả fixture đều có trong bảng", () => {
  assert.deepEqual(Object.keys(LUAT_TS1).sort(), [...BON].sort());
  let n = 0;
  for (const d of FIX) {
    for (const x of doc(d)) {
      if (!BON.includes(x.field)) continue;
      n++;
      assert.ok(LUAT_TS1[x.field].includes(x.rule_id), `${d.nhan}: ${x.field} ghi rule_id ${x.rule_id} ngoài LUAT_TS1`);
    }
  }
  assert.ok(n > 0, "fixture phải ra phát biểu TS1");
});

for (const f of BON) {
  test(`nguồn bỏ khoá thì rút ${f} theo mọi rule_id của trường; đối chứng: nguồn còn khoá thì không rút`, () => {
    const [nhan, khoa] = MAU_CO[f];
    const co = chiKhoa(dongCo(nhan), khoa);
    assert.equal(truong(doc(co), f).length, 1, `${nhan}: dòng đối chứng phải ra giá trị`);
    assert.deepEqual(luatRutBoTrong(doc(co)).filter((x) => x.field === f), [], "nguồn còn khoá: không rút");
    const bo = boKhoa(co, khoa);
    assert.deepEqual(truong(doc(bo), f), [], "bỏ khoá thì bộ đọc không ra trường");
    assert.deepEqual(luatRutBoTrong(doc(bo)).filter((x) => x.field === f), LUAT_TS1[f].map((rule_id) => ({ field: f, rule_id })));
  });
}

test("khoá còn mà chữ không đọc được cũng rút (cùng điều kiện với đếm độc lập của E3)", () => {
  const co = chiKhoa(dongCo(MAU_CO.floor_raw[0]), "floornumber");
  const rac = { ...co, payload: { ...co.payload, floornumber: "abc" } };
  assert.deepEqual(luatRutBoTrong(doc(rac)).filter((x) => x.field === "floor_raw"), [{ field: "floor_raw", rule_id: "payload.floornumber" }]);
});

test("tin không có khoá TS1 nào: rút đủ sáu cặp (trường, rule_id); chỉ trường vắng mới bị rút", () => {
  const out = docDacTrungS06({ payload: { street_name: "Phố Huế" } }, { nhom: 1020 });
  assert.equal(luatRutBoTrong(out).length, 6);
  const coNoiThat = chiKhoa(dongCo(MAU_CO.furnished[0]), "furnishing_sell");
  assert.deepEqual([...new Set(luatRutBoTrong(doc(coNoiThat)).map((x) => x.field))].sort(), ["direction_faces", "documents_available", "floor_raw"]);
});
