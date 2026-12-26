// muc-ghi-thuoc-tinh.test.mjs — DA80 thuoc-tinh-can-theo-tung-ma, AC-6 phần thuần: đếm ô mới, đổi, mất và mức mỗi lượt ghi. Không DB.
import { test } from "node:test";
import assert from "node:assert/strict";
import { MUC, chupO, docCo, soO, xetMuc } from "../lib/muc-ghi-thuoc-tinh.mjs";

const KHONG = { moi: null, doi: null, mat: null };
const dat = (so, khai = {}) => xetMuc({ moi: 0, doi: 0, mat: 0, ...so }, { ...KHONG, ...khai });
const ma2 = (argv, chu) => assert.throws(() => docCo(argv), (e) => e.ma === 2 && chu.test(e.message), argv.join(" "));

test("DA80-AC-6 không khai: 100 ô mới ghi được, 101 thì dừng và nêu số, mức, tên cờ", () => {
  assert.equal(MUC, 100);
  assert.deepEqual(dat({ moi: 100 }), []);
  const l = dat({ moi: 101 });
  assert.equal(l.length, 1);
  for (const x of [/ô mới/, /101/, /100/, /--du-kien-moi/]) assert.match(l[0], x);
});
test("DA80-AC-6 không khai: ô đổi cộng ô mất tính chung một mức", () => {
  assert.deepEqual(dat({ doi: 60, mat: 40 }), []);
  const l = dat({ doi: 60, mat: 41 });
  assert.equal(l.length, 1);
  for (const x of [/101/, /60/, /41/, /--du-kien-doi/, /--du-kien-mat/]) assert.match(l[0], x);
  assert.deepEqual(dat({ moi: 100, doi: 50, mat: 50 }), [], "ô mới không cộng vào ô đổi, ô mất");
});
test("DA80-AC-6 số đã khai: biên 5 ô hay 1%, lấy số lớn hơn, cả thiếu lẫn thừa", () => {
  for (const loai of ["moi", "doi", "mat"]) {
    for (const [khai, duoc, dung] of [[100, [95, 100, 105], [94, 106]], [1000, [990, 1010], [989, 1011]], [0, [0, 5], [6]], [12482, [12358, 12606], [12357, 12607]]]) {
      for (const n of duoc) assert.deepEqual(dat({ [loai]: n }, { [loai]: khai }), [], `${loai} khai ${khai} thật ${n}`);
      for (const n of dung) {
        const l = dat({ [loai]: n }, { [loai]: khai });
        assert.equal(l.length, 1, `${loai} khai ${khai} thật ${n}`);
        assert.ok(l[0].includes(String(khai)) && l[0].includes(String(n)) && l[0].includes(`--du-kien-${loai}`), l[0]);
      }
    }
  }
});
test("DA80-AC-6 loại không khai vẫn theo mức 100, không trốn sau loại đã khai", () => {
  assert.equal(dat({ moi: 5000, mat: 101 }, { moi: 5000 }).length, 1);
  assert.equal(dat({ doi: 500, mat: 101 }, { doi: 500 }).length, 1);
  assert.deepEqual(dat({ doi: 500, mat: 100 }, { doi: 500 }), []);
  assert.equal(dat({ doi: 101, mat: 500 }, { mat: 500 }).length, 1);
  assert.equal(dat({ moi: 101, doi: 60, mat: 41 }).length, 2);
});
test("DA80-AC-6 đọc cờ: số nguyên không âm; thiếu số, số âm, chữ, khai hai lần thì mã 2", () => {
  assert.deepEqual(docCo(["--ghi", "--du-kien-moi", "67", "--du-kien-mat", "0"]), { moi: 67, doi: null, mat: 0 });
  assert.deepEqual(docCo([]), KHONG);
  ma2(["--du-kien-moi"], /--du-kien-moi/);
  ma2(["--du-kien-moi", "--ghi"], /--du-kien-moi/);
  for (const v of ["-1", "abc", "1.5", "", "1e3", " 7"]) ma2(["--du-kien-doi", v], /--du-kien-doi/);
  ma2(["--du-kien-mat", "1", "--du-kien-mat", "2"], /hai lần/);
});
test("DA80-AC-6 so ô trước và sau: mới, đổi, mất; ô y nguyên không tính", () => {
  const truoc = new Map([["u1|living_area", "80"], ["u1|bedrooms", "2"], ["u2|lot_size_area", "90"]]);
  const sau = new Map([["u1|living_area", "80"], ["u1|bedrooms", "3"], ["u3|direction_faces", "E"]]);
  const r = soO(truoc, sau);
  assert.deepEqual([r.moi, r.doi, r.mat], [1, 1, 1]);
  assert.deepEqual(r.chi_tiet, [
    { unit_key: "u1", field: "bedrooms", loai: "doi" },
    { unit_key: "u3", field: "direction_faces", loai: "moi" },
    { unit_key: "u2", field: "lot_size_area", loai: "mat" },
  ]);
  const y = soO(truoc, new Map(truoc));
  assert.deepEqual([y.moi, y.doi, y.mat, y.chi_tiet], [0, 0, 0, []]);
});
test("DA80-AC-6 chụp ô: số viết khác mà bằng nhau là một, hướng không kể thứ tự, ô trống không vào", async () => {
  const c = (rows) => ({ query: async (s, p) => { assert.match(s, /v_unit_thuoc_tinh/); assert.deepEqual(p, [["u1"]]); return { rows }; } });
  const dong = { unit_key: "u1", living_area: "80.0", building_area_total: null, lot_size_area: null, bedrooms: 2, bathrooms: null, direction_faces: ["S", "E"], property_type: "apartment" };
  const m = await chupO(c([dong]), ["u1"]);
  assert.deepEqual([...m].sort(), [["u1|bedrooms", "2"], ["u1|direction_faces", "E,S"], ["u1|living_area", "80"], ["u1|property_type", "apartment"]]);
  assert.equal((await chupO({ query: () => assert.fail("không căn nào thì không hỏi DB") }, [])).size, 0);
});
