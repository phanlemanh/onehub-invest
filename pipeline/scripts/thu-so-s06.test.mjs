import test from "node:test"; import assert from "node:assert/strict";
import { canDungNgay, chonBinary, chonTinChuaHetHan, duongProfile, laChromeBoThuCuaLenh, soTrinhDuyetCdp, truyViec, tuoiTinToiDa } from "../thu-so-s06.mjs";
import { readFileSync } from "node:fs";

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

// ─── 0112-7 MỞ LẠI (vòng 2): trình đang NGHE cổng CDP phải đúng trình đã chọn ───
// Bộ thu nối cổng TRƯỚC; instance cũ mở bằng trình khác còn sống thì biến chọn trình không tác dụng.
const MA_NGUON = new URL("../thu-so-s06.mjs", import.meta.url);
const CFT = "/ngoai-kho/cft/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing";
const THUONG = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
// realpath giả: hai đường khác nhau trỏ cùng một tệp (kiểu /Applications ↔ /private/… hoặc liên kết mềm)
const realpathGia = (lienKet) => (p) => lienKet[p] ?? p;

test("0112-7 MỞ LẠI soTrinhDuyetCdp: cùng đường (kể cả qua liên kết mềm) → khớp; lệch → không khớp, nêu cả hai đường và bảo đóng instance cũ; không đọc được → không khớp", () => {
  const khop = soTrinhDuyetCdp({ duongDangNghe: CFT, duongChon: CFT });
  assert.equal(khop.khop, true);
  assert.equal(khop.lyDo, null);
  assert.equal(khop.duong, CFT);
  const quaLienKet = soTrinhDuyetCdp({ duongDangNghe: "/link-den-cft", duongChon: CFT, realpath: realpathGia({ "/link-den-cft": CFT }) });
  assert.equal(quaLienKet.khop, true, "hai đường cùng trỏ một tệp → khớp (không dừng oan)");
  const lech = soTrinhDuyetCdp({ duongDangNghe: THUONG, duongChon: CFT });
  assert.equal(lech.khop, false, "cổng đang là Chrome thường mà lượt chọn cft → KHÔNG khớp");
  assert.match(lech.lyDo, /cổng CDP đang là trình/);
  assert.ok(lech.lyDo.includes(THUONG) && lech.lyDo.includes(CFT), "nêu cả hai đường để người vận hành biết đóng cái nào");
  assert.match(lech.lyDo, /đóng instance cũ rồi chạy lại/);
  assert.equal(soTrinhDuyetCdp({ duongDangNghe: "", duongChon: CFT }).khop, false, "không đọc được đường → không khớp (dừng, không đoán)");
  assert.equal(soTrinhDuyetCdp({ duongDangNghe: CFT, duongChon: "" }).khop, false);
  assert.equal(soTrinhDuyetCdp({ duongDangNghe: `  ${CFT}  `, duongChon: CFT }).khop, true, "khoảng trắng hai đầu không làm lệch");
});

test("0112-7 MỞ LẠI soTrinhDuyetCdp-đỏ: bản luôn khớp → Chrome thường đang nghe mà chọn cft vẫn khớp", async () => {
  // bản đột biến ghi ở thư mục TẠM (không rắc .ban-* vào kho); import tương đối duy nhất của script
  // (./import-chotot.mjs) đổi thành URL tuyệt đối của bản thật
  const { readFileSync, writeFileSync, mkdtempSync, rmSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join, dirname } = await import("node:path");
  const { pathToFileURL } = await import("node:url");
  const goc = readFileSync(MA_NGUON, "utf8");
  const moc = "  if (a === b) return { khop: true, lyDo: null, duong: a };";
  assert.ok(goc.includes(moc), "mốc đột biến phải còn trong mã");
  const tam = mkdtempSync(join(tmpdir(), "s06-ban-"));
  try {
    const ban = join(tam, "thu-so-s06.ban.mjs");
    const importThat = JSON.stringify(pathToFileURL(join(dirname(MA_NGUON.pathname), "import-chotot.mjs")).href);
    writeFileSync(
      ban,
      goc
        .replace(moc, "  return { khop: true, lyDo: null, duong: a };")
        .replace('"./import-chotot.mjs"', importThat)
        .replace('from "pg"', `from ${JSON.stringify(import.meta.resolve("pg"))}`),
    );
    const mo = await import(ban);
    assert.equal(mo.soTrinhDuyetCdp({ duongDangNghe: THUONG, duongChon: CFT }).khop, true,
      "bản hỏng nhận Chrome thường là khớp — ca soTrinhDuyetCdp phía trên phải đỏ khi áp");
  } finally {
    rmSync(tam, { recursive: true, force: true });
  }
});

test("0112-7 MỞ LẠI chonBinary: biến đặt nhưng rỗng hoặc toàn khoảng trắng = vắng → Chrome thường; khoảng trắng hai bên vẫn nhận ứng viên", () => {
  assert.equal(chonBinary({ ONEHUB_TRINH_DUYET: "" }), THUONG, "rỗng = vắng, không phải giá trị lạ");
  assert.equal(chonBinary({ ONEHUB_TRINH_DUYET: "   " }), THUONG, "toàn khoảng trắng = vắng");
  assert.equal(chonBinary({ ONEHUB_TRINH_DUYET: " cft ", ONEHUB_BROWSER_CFT: ` ${CFT} ` }), CFT, "cắt khoảng trắng hai đầu ở cả hai biến");
  assert.throws(() => chonBinary({ ONEHUB_TRINH_DUYET: "cft", ONEHUB_BROWSER_CFT: "  " }), /ONEHUB_BROWSER_CFT/, "đường ứng viên rỗng vẫn là thiếu");
  assert.throws(() => chonBinary({ ONEHUB_TRINH_DUYET: "cft", ONEHUB_BROWSER_CFT: undefined }), /ONEHUB_BROWSER_CFT/);
  assert.throws(() => chonBinary({ ONEHUB_TRINH_DUYET: "cờ-do" }), /chỉ chrome \| cft \| beta/, "giá trị lạ thật vẫn ném");
});

test("0112-7 MỞ LẠI duongProfile: mặc định <state>/chrome-profile (mọi trình chung như trước); S06_PROFILE_DIR đè; rỗng → mặc định", () => {
  assert.equal(duongProfile("/tt/state/thu-so-s06", {}), "/tt/state/thu-so-s06/chrome-profile", "không đặt env → đúng đường cũ");
  assert.equal(duongProfile("/tt/state/thu-so-s06", { S06_PROFILE_DIR: "" }), "/tt/state/thu-so-s06/chrome-profile");
  assert.equal(duongProfile("/tt/state/thu-so-s06", { S06_PROFILE_DIR: "  " }), "/tt/state/thu-so-s06/chrome-profile");
  assert.equal(duongProfile("/tt/state/thu-so-s06", { S06_PROFILE_DIR: " /goc-ngoai-kho/s06 " }), "/goc-ngoai-kho/s06", "tách profile theo trình khi cần");
});

test("0112-7 MỞ LẠI tĩnh: sau khi nối/spawn phải so trình đang nghe cổng; lệch thì thoát 6 và KHÔNG đóng hay tắt trình duyệt đang sống", () => {
  const ma = readFileSync(MA_NGUON, "utf8");
  assert.match(ma, /soTrinhDuyetCdp\(\{ duongDangNghe: duongNghe, duongChon: CHROME_BIN \}\)/, "gọi hàm so với đúng hai đường");
  assert.match(ma, /"lsof", \["-nP", `-iTCP:\$\{CDP_PORT\}`, "-sTCP:LISTEN", "-t"\]/, "lấy PID của tiến trình NGHE cổng (không bắt tiến trình đang nối)");
  const i = ma.indexOf("const kq = soTrinhDuyetCdp({ duongDangNghe: duongNghe, duongChon: CHROME_BIN });");
  assert.ok(i > 0, "có nhánh so sau khi nối");
  const cuoi = ma.indexOf("process.exit(6)", i);
  assert.ok(cuoi > i, "nhánh dừng phải thoát 6");
  const nhanhLech = ma.slice(i, cuoi + "process.exit(6)".length);
  assert.match(nhanhLech, /process\.exit\(6\)/);
  assert.match(nhanhLech, /❌ trình duyệt lệch/, "có nhánh dừng khi lệch");
  assert.doesNotMatch(nhanhLech, /browser\.close|browser\.contexts|\.kill\(/, "nhánh dừng không đóng, không tắt trình đang nghe — instance không phải của bộ thu phải còn nguyên");
  assert.match(nhanhLech, /if \(chromeProc\) await tatChrome\(\)/, "chỉ tắt Chrome mà CHÍNH lượt này đã tự mở");
  assert.match(ma, /trình duyệt: /, "khớp thì in một dòng nói rõ đang chạy trình nào");
});
