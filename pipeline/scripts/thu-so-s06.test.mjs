import test from "node:test"; import assert from "node:assert/strict";
import { canDungNgay, chonBinary, chonTinChuaHetHan, laChromeBoThuCuaLenh, truyViec, tuoiTinToiDa } from "../thu-so-s06.mjs";

// 0311-3 MỞ LẠI (1): 403/429 dừng cả lượt NGAY từ lần đầu — Mạnh chốt; nhãn
// chan-429 kèm Retry-After (-ra-Ns) vẫn phải bắt được.
test("canDungNgay: 403/429 dừng ngay (kèm nhãn Retry-After); captcha/khong-ra-so/timeout KHÔNG", () => {
  assert.equal(canDungNgay("chan-429"), true);
  assert.equal(canDungNgay("chan-429-ra-69743s"), true, "nhãn có Retry-After vẫn phải dừng ngay");
  assert.equal(canDungNgay("chan-403"), true);
  assert.equal(canDungNgay("chan-captcha"), false, "captcha giữ luật 5 lần liền");
  assert.equal(canDungNgay("khong-ra-so"), false);
  assert.equal(canDungNgay("timeout"), false);
  assert.equal(canDungNgay("co-so"), false);
});

// 0311-3 MỞ LẠI (4): tin mới nhất het-han làm tài khoản rơi khỏi việc — chọn
// tin mới nhất KHÔNG het-han (list_id1 → list_id2), ước ~100 tài khoản.
test("chonTinChuaHetHan: nhảy sang tin kế khi tin mới nhất het-han", () => {
  const state = { da_thu: { "111": { status: "het-han", phone: null }, "222": { status: "co-so", phone: "+84900000001" } } };
  // list_id1 het-han → chọn list_id2
  assert.equal(chonTinChuaHetHan({ list_id1: 111, list_id2: 222 }, state), 222);
  // cả hai het-han → vẫn trả list_id1 (tài khoản sẽ rơi — chấp nhận, hiếm)
  const s2 = { da_thu: { "111": { status: "het-han" }, "222": { status: "het-han" } } };
  assert.equal(chonTinChuaHetHan({ list_id1: 111, list_id2: 222 }, s2), 111);
  // chưa có state → list_id1
  assert.equal(chonTinChuaHetHan({ list_id1: 333, list_id2: 444 }, { da_thu: {} }), 333);
  // không list_id2, list_id1 het-han → list_id1 (không còn lựa chọn)
  assert.equal(chonTinChuaHetHan({ list_id1: 111 }, state), 111);
});

// 0311-3 MỞ LẠI vòng 3 (d): chỉ tắt tiến trình có đối số chứa đúng profileDir
// của bộ thu — PID bị tái dùng / tệp PID cũ không giết nhầm Chrome khác.
test("laChromeBoThuCuaLenh: chứa profileDir thì được tắt; không chứa thì sống", () => {
  const dir = "/Users/x/y/state/thu-so-s06/chrome-profile";
  assert.equal(laChromeBoThuCuaLenh(`/Applications/Google Chrome.app/... --user-data-dir=${dir} --remote-debugging-port=9230`, dir), true, "tiến trình bộ thu → bị tắt");
  assert.equal(laChromeBoThuCuaLenh("/Applications/Google Chrome.app/... --user-data-dir=/Users/x/khac", dir), false, "Chrome khác → KHÔNG đụng");
  assert.equal(laChromeBoThuCuaLenh("/usr/libexec/thing --user-data-dir=/tmp/other", dir), false, "tiến trình PID tái dùng → KHÔNG đụng");
  assert.equal(laChromeBoThuCuaLenh("", dir), false, "dòng lệnh rỗng → không đụng");
  assert.equal(laChromeBoThuCuaLenh("c gì đó", ""), false, "thiếu profileDir → luôn false");
});

// 0112-7 (mục 60): bộ thu chọn binary qua env — không đặt env thì đúng đường cũ;
// chọn ứng viên mà thiếu đường thì NÉM rõ (không lặng lẽ mở Chrome thường của Mạnh).
test("0112-7 chonBinary: mặc định đúng đường cũ; cft/beta theo env; thiếu đường hoặc giá trị sai thì ném", () => {
  assert.equal(chonBinary({}), "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "không env → hành vi cũ");
  assert.equal(chonBinary({ ONEHUB_TRINH_DUYET: "chrome" }), "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome");
  assert.equal(chonBinary({ ONEHUB_TRINH_DUYET: "cft", ONEHUB_BROWSER_CFT: "/ngoai-kho/cft/Chrome for Testing" }), "/ngoai-kho/cft/Chrome for Testing");
  assert.equal(chonBinary({ ONEHUB_TRINH_DUYET: "beta", ONEHUB_BROWSER_BETA: "/ngoai-kho/beta/Chrome Beta" }), "/ngoai-kho/beta/Chrome Beta");
  assert.throws(() => chonBinary({ ONEHUB_TRINH_DUYET: "cft" }), /ONEHUB_BROWSER_CFT/, "thiếu đường cft → ném, không về chrome");
  assert.throws(() => chonBinary({ ONEHUB_TRINH_DUYET: "beta" }), /ONEHUB_BROWSER_BETA/, "thiếu đường beta → ném");
  assert.throws(() => chonBinary({ ONEHUB_TRINH_DUYET: "cờ-do" }), /chỉ chrome \| cft \| beta/, "giá trị lạ → ném");
});

// 0112-7: hàng «tin trong N ngày» — 0 = truy vấn cũ nguyên vẹn; N > 0 thì thêm HAVING
// theo tin mới nhất của tài khoản, SAU GROUP BY và TRƯỚC ORDER BY, tham số qua $1.
test("0112-7 truyViec: 0 → không HAVING; N → HAVING đúng chỗ, tham số qua $1", () => {
  const cu = truyViec(0);
  assert.doesNotMatch(cu.text, /HAVING/, "không lọc → truy vấn như trước");
  assert.deepEqual(cu.values, []);
  const q4 = truyViec(4);
  assert.match(q4.text, /HAVING max\(list_time\) >= now\(\) - \(\$1 \* interval '1 day'\)/);
  assert.deepEqual(q4.values, [4], "số ngày đi bằng tham số, không nối chuỗi");
  assert.ok(q4.text.indexOf("GROUP BY 1") < q4.text.indexOf("HAVING"), "HAVING phải sau GROUP BY");
  assert.ok(q4.text.indexOf("HAVING") < q4.text.indexOf("ORDER BY so_tin DESC"), "HAVING phải trước ORDER BY");
  assert.equal(q4.text.replace("\n    HAVING max(list_time) >= now() - ($1 * interval '1 day')", ""), cu.text, "ngoài HAVING, truy vấn giống hệt bản không lọc");
});

test("0112-7 tuoiTinToiDa: thiếu/rỗng/âm/không phải số → 0; số dương → floor", () => {
  assert.equal(tuoiTinToiDa({}), 0);
  assert.equal(tuoiTinToiDa({ S06_TIN_TRONG_NGAY: "" }), 0);
  assert.equal(tuoiTinToiDa({ S06_TIN_TRONG_NGAY: "abc" }), 0);
  assert.equal(tuoiTinToiDa({ S06_TIN_TRONG_NGAY: "-3" }), 0);
  assert.equal(tuoiTinToiDa({ S06_TIN_TRONG_NGAY: "4" }), 4);
  assert.equal(tuoiTinToiDa({ S06_TIN_TRONG_NGAY: "2.9" }), 2);
});
