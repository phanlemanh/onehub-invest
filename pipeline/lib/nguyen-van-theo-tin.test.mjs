// nguyen-van-theo-tin.test.mjs — PL37 E1, E2 (phần hàm thuần): ma trận viết trước, mỗi ô một assert, đối chứng đỏ ghim ô.
import { test } from "node:test";
import assert from "node:assert/strict";

import { nguyenVanTheoTin, oDat } from "./nguyen-van-theo-tin.mjs";

const CHU = "Bán gấp căn 2PN toà S2.05 Vinhomes Ocean Park, tầng trung, giá tốt";
const CAN_CU = ["chu_bai", "kien_thuc_nghe", "ngu_canh_nhom", "anh"];

/** Ma trận 4 căn cứ × 2 trich_ok × 2 trích-trong-bài × 2 giá-trị-trong-trích = 32 ô; kỳ vọng viết tay: chỉ một ô đạt. */
function maTran() {
  const ra = [];
  for (const cc of CAN_CU) for (const ok of [true, false]) for (const trongBai of [true, false]) for (const trongTrich of [true, false]) {
    const trich = trongBai ? "căn 2PN toà S2.05 Vinhomes" : "toà S9.09 mặt sông";
    const v = trongTrich ? (trongBai ? "S2.05" : "S9.09") : "S3.01";
    ra.push({ ten: `${cc}·${ok}·${trongBai ? "trong-bai" : "ngoai-bai"}·${trongTrich ? "trong-trich" : "ngoai-trich"}`,
      o: { v, cc, trich, trich_ok: ok }, dat: cc === "chu_bai" && ok && trongBai && trongTrich });
  }
  return ra;
}

test("PL37-AC-1 ma trận 32 ô: chỉ ô chu_bai·true·trong-bai·trong-trich đạt", () => {
  const m = maTran();
  assert.equal(m.length, 32);
  assert.equal(m.filter((x) => x.dat).length, 1);
  for (const x of m) assert.equal(oDat(x.o, CHU), x.dat, `ô ${x.ten}`);
});

test("PL37-AC-1 trích khác khoảng trắng, xuống dòng, dạng Unicode vẫn đạt; giá trị rỗng không đạt", () => {
  const chu = "Bán căn\n toà   S2.05\tgiá tốt";
  assert.equal(oDat({ v: "S2.05", cc: "chu_bai", trich: "căn toà S2.05", trich_ok: true }, chu), true, "ô khoảng trắng");
  assert.equal(oDat({ v: "s2.05", cc: "chu_bai", trich: "toà S2.05", trich_ok: true }, chu), true, "ô hoa thường");
  assert.equal(oDat({ v: "S2.05", cc: "chu_bai", trich: "toà S2.05".normalize("NFD"), trich_ok: true }, chu), true, "ô NFD");
  assert.equal(oDat({ v: "  ", cc: "chu_bai", trich: "toà S2.05", trich_ok: true }, chu), false, "ô giá trị rỗng");
  assert.equal(oDat({ v: null, cc: "chu_bai", trich: "toà S2.05", trich_ok: true }, chu), false, "ô giá trị null");
});

test("PL37-AC-1 đối chứng đỏ: bỏ điều kiện giá-trị-trong-trích thì ô cấy lệch bị bắt", () => {
  const oCay = { v: "S3.01", cc: "chu_bai", trich: "căn 2PN toà S2.05 Vinhomes", trich_ok: true };
  const oDatHong = (o, chu) => o.cc === "chu_bai" && o.trich_ok === true && chu.includes(o.trich);
  assert.equal(oDatHong(oCay, CHU), true, "bản hỏng nhận ô cấy");
  assert.equal(oDat(oCay, CHU), false, "ô chu_bai·true·trong-bai·ngoai-trich phải bị chặn");
});

const bai = (luc, toa, pk) => ({ chu: `toà ${toa ?? ""} phân khu ${pk ?? ""} bán`, luc,
  o: { building: toa ? { v: toa, cc: "chu_bai", trich: `toà ${toa}`, trich_ok: true } : null,
       subzone: pk ? { v: pk, cc: "chu_bai", trich: `phân khu ${pk}`, trich_ok: true } : null } });

test("PL37-AC-2 gộp nhiều bài: cùng toà một giá trị, hai toà NULL, bài trượt không ảnh hưởng", () => {
  assert.deepEqual(nguyenVanTheoTin([bai("2026-11-01", "s2.05"), bai("2026-11-03", "S2.05"), bai("2026-11-02", "S2 05")]),
    { toa: "S2.05", phanKhu: null }, "ca cùng toà khác hoa/dấu chấm → bài mới nhất");
  assert.deepEqual(nguyenVanTheoTin([bai("2026-11-01", "S2.05"), bai("2026-11-02", "S3.01")]), { toa: null, phanKhu: null }, "ca hai toà");
  const truot = bai("2026-11-05", "S9.09"); truot.o.building.trich_ok = false;
  assert.deepEqual(nguyenVanTheoTin([bai("2026-11-01", "S2.05"), truot]), { toa: "S2.05", phanKhu: null }, "ca một đạt một trượt");
});

test("PL37-AC-2 phân khu: cùng giá trị, hai giá trị, một trượt", () => {
  assert.deepEqual(nguyenVanTheoTin([bai("2026-11-01", null, "The Rainbow"), bai("2026-11-02", null, "the rainbow")]),
    { toa: null, phanKhu: "the rainbow" }, "ca cùng phân khu → bài mới nhất");
  assert.deepEqual(nguyenVanTheoTin([bai("2026-11-01", null, "The Rainbow"), bai("2026-11-02", null, "The Origami")]),
    { toa: null, phanKhu: null }, "ca hai phân khu");
  const truot = bai("2026-11-05", null, "The Origami"); truot.o.subzone.cc = "ngu_canh_nhom";
  assert.deepEqual(nguyenVanTheoTin([bai("2026-11-01", null, "The Rainbow"), truot]), { toa: null, phanKhu: "The Rainbow" }, "ca một đạt một trượt");
});

test("PL37-AC-2 đối chứng đỏ: lấy bài đầu thay vì NULL khi mâu thuẫn bị bắt", () => {
  const ds = [bai("2026-11-01", "S2.05"), bai("2026-11-02", "S3.01")];
  const hong = (b) => b.find((x) => x.o.building)?.o.building.v ?? null;
  assert.equal(hong(ds), "S2.05", "bản hỏng trả bài đầu");
  assert.equal(nguyenVanTheoTin(ds).toa, null, "tin hai toà phải NULL");
});
