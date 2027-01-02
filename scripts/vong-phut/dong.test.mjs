// node --test scripts/vong-phut/dong.test.mjs — BT37 phần thuần của lệnh đo: câu đo dựng từ câu TT1, chốt ngày, thiếu bài, đổi công tắc. Không DB.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { cauNgay, daChot, doiCongTac, gopDong, thieuBai } from "./dong.mjs";

const SQL = readFileSync(new URL("../../pipeline/sql/460_thuoc-do-tre.sql", import.meta.url), "utf8");
const vn = (s) => Date.parse(`${s}+07:00`);
const moi = (o = {}) => ({ n: 5, p50: 6.04, p90: 16, kip10: 3, kip30: 5, muon: 4, cho: 1, chua_hien: 2, ...o });
const vao = (o = {}) => ({ ngay: "2026-12-10", moi: moi(), bai: 10, baiTruoc: Array(14).fill(10), doi: [], luc: vn("2026-12-12T05:00:00"), ...o });

test("câu đo giữ nguyên phần định nghĩa của TT1, chỉ thay phần gộp cuối; 460 đổi khuôn thì ném", () => {
  const cau = cauNgay(SQL), dau = SQL.slice(0, SQL.indexOf("\nSELECT nguon, to_char(ngay"));
  assert.ok(cau.startsWith(dau) && cau.includes("$12"));
  assert.match(cau.slice(dau.length), /hien < \(ngay \+ 2\)::timestamp AT TIME ZONE 'Asia\/Ho_Chi_Minh'/);
  assert.doesNotMatch(cauNgay(SQL, { cat: false }).slice(dau.length), /ngay \+ 2/);
  assert.throws(() => cauNgay(SQL.replace("SELECT nguon, to_char(ngay", "SELECT nguon , to_char(ngay")), /đổi khuôn/);
});
test("ngày chốt đúng lúc 00:00 ngày D+2 giờ VN", () => {
  assert.equal(daChot("2026-12-10", vn("2026-12-11T23:59:59.999")), false);
  assert.equal(daChot("2026-12-10", vn("2026-12-12T00:00:00")), true);
});
test("ngày đã chốt giữ năm số; tin hiện thêm là tin muộn kể cả khi câu đo xếp vào «kịp»; số muộn không giảm", () => {
  const cu = gopDong(vao({ dungLai: true }));
  assert.deepEqual(cu.chu, { n: 5, p50: 6, p90: 16, kip10: 3, kip30: 5, muon: 4, cho: 1 });
  const sau = gopDong(vao({ cu, moi: moi({ n: 6, p50: 99, p90: 99, kip10: 0, kip30: 0, muon: 7, cho: 0 }), luc: vn("2026-12-20T05:00:00") }));
  assert.deepEqual(sau.chu, { n: 5, p50: 6, p90: 16, kip10: 3, kip30: 5, muon: 8, cho: 0 });
  assert.equal(sau.dung_lai, true);
  assert.equal(gopDong(vao({ cu: sau, moi: moi({ n: 1, muon: 0 }) })).chu.muon, 8);
});
test("ngày đã chốt: tin kịp bị gỡ không nuốt tin lên muộn mới, và tự nó không thành tin muộn", () => {
  const cu = gopDong(vao({ moi: moi({ n: 10, muon: 0, cho: 0 }) }));
  assert.equal(gopDong(vao({ cu, moi: moi({ n: 5, muon: 4, cho: 0 }) })).chu.muon, 4);
  assert.equal(gopDong(vao({ cu, moi: moi({ n: 5, muon: 0, cho: 0 }) })).chu.muon, 0);
});
test("dòng tạm tính thì lượt sau tính lại trọn; ngày không có tin ra số 0 và phút trống", () => {
  const tam = gopDong(vao({ luc: vn("2026-12-11T05:00:00") }));
  assert.equal(tam.chot, false);
  assert.equal(gopDong(vao({ cu: tam, moi: moi({ n: 9 }) })).chu.n, 9);
  // ngày còn tạm tính lúc dựng lại, hôm sau bước hằng ngày tính trọn và chốt: không còn là số dựng lại
  const tamDungLai = gopDong(vao({ luc: vn("2026-12-11T05:00:00"), dungLai: true }));
  assert.deepEqual([tamDungLai.dung_lai, gopDong(vao({ cu: tamDungLai })).dung_lai], [true, false]);
  assert.deepEqual(gopDong(vao({ moi: undefined })).chu, { n: 0, p50: null, p90: null, kip10: 0, kip30: 0, muon: 0, cho: 0 });
});
test("thiếu bài: dưới nửa trung vị mới tính; đúng một nửa thì không; chưa có ngày trước thì không", () => {
  const t = Array(14).fill(100);
  assert.deepEqual([0, 49, 50, 51].map((b) => thieuBai(b, t)), [true, true, false, false]);
  assert.equal(thieuBai(0, []), false);
  assert.equal(thieuBai(0, Array(14).fill(0)), false);
});
test("đổi công tắc: ngày theo giờ VN, ghi lại cùng giá trị thì bỏ, giá trị lạ đọc là tắt", () => {
  const d = (che_do, at) => ({ che_do, at: new Date(vn(at)) });
  const ra = doiCongTac([d("tat", "2026-12-01T08:00:00"), d("nap", "2026-12-10T23:30:00"), d("nap", "2026-12-11T09:00:00"), d("la", "2026-12-12T09:00:00")], "x", ["tat", "nap", "day"]);
  assert.deepEqual(ra.map((r) => [r.ngay, r.tu, r.toi]), [["2026-12-10", "tat", "nap"], ["2026-12-12", "nap", "tat"]]);
});
