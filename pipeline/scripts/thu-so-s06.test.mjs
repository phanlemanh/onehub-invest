import test from "node:test"; import assert from "node:assert/strict";
import { buocChanLienTiep, canDungNgay, chayNhieuLuong, chonBinary, chonTinChuaHetHan, duongProfile, KHONG_MO, laChromeBoThuCuaLenh, laySoTrang, maThoatLuot, nguongCaptcha, soTrinhDuyetCdp, truyViec, tuoiTinToiDa } from "../thu-so-s06.mjs";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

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

// ─── 0312-19 (B) + 0312-21: ngưỡng lỗi chặn liên tiếp 5 → 2; lượt thu thật chỉ đi qua wrapper ───
// Sau lượt 03/12 11:30: 27 tin, 3 captcha (hai cái liền), ngưỡng 5 không dừng — LL phải dừng tay.

// bản đột biến ở thư mục TẠM; import tương đối và gói của script đổi thành URL tuyệt đối của bản thật
async function banChep0319(doi, chay) {
  const { writeFileSync, mkdtempSync, rmSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join, dirname } = await import("node:path");
  const { pathToFileURL } = await import("node:url");
  const goc = readFileSync(MA_NGUON, "utf8");
  let moi = goc;
  for (const [tim, thay] of doi) {
    if (!moi.includes(tim)) throw new Error(`mốc đột biến không còn trong mã: ${tim.slice(0, 50)}`); // lỗi thường — ca «-đỏ» chỉ công nhận lỗi khẳng định
    moi = moi.replace(tim, thay);
  }
  assert.notEqual(moi, goc, "bản chép không đổi được");
  const tam = mkdtempSync(join(tmpdir(), "s06-ban-"));
  try {
    const ban = join(tam, "thu-so-s06.ban.mjs");
    writeFileSync(
      ban,
      moi
        .replace('"./import-chotot.mjs"', JSON.stringify(pathToFileURL(join(dirname(MA_NGUON.pathname), "import-chotot.mjs")).href))
        .replace('from "pg"', `from ${JSON.stringify(import.meta.resolve("pg"))}`),
    );
    return await chay(await import(ban), ban);
  } finally {
    rmSync(tam, { recursive: true, force: true });
  }
}

test("0312-19 nguongCaptcha: vắng → 2 (hạ từ 5); chỉ nhận 1 hoặc 2; ngoài khoảng → ném", () => {
  assert.equal(nguongCaptcha({}), 2, "mặc định 2");
  assert.equal(nguongCaptcha({ S06_NGUONG_CAPTCHA: "" }), 2, "rỗng = vắng");
  assert.equal(nguongCaptcha({ S06_NGUONG_CAPTCHA: " 2 " }), 2);
  assert.equal(nguongCaptcha({ S06_NGUONG_CAPTCHA: "1" }), 1, "lượt 25 tin dừng ở 1 captcha (0312-21)");
  for (const v of ["3", "5", "0", "-1", "2.5", "abc"]) {
    assert.throws(() => nguongCaptcha({ S06_NGUONG_CAPTCHA: v }), /ngoài khoảng cho phép \(1\.\.2\)/, `giá trị '${v}'`);
  }
});

test("0312-19 nguongCaptcha-đỏ: bản nhận mọi số → 5 vẫn được nhận", async () => {
  await banChep0319([['if (v !== "1" && v !== "2") throw', "if (false) throw"]], async (mo) => {
    assert.equal(mo.nguongCaptcha({ S06_NGUONG_CAPTCHA: "5" }), 5, "bản hỏng nhận 5 — ca nguongCaptcha phía trên phải đỏ khi áp");
  });
});

test("0312-19 buocChanLienTiep: họ chặn cộng dồn, tin lành về 0, đạt ngưỡng thì dừng — phát lại đúng 27 trạng thái của lượt 03/12 11:30", () => {
  const phat = (trangThai, nguong) => {
    let d = 0;
    let dungTai = null;
    trangThai.forEach((s, i) => {
      if (dungTai) return;
      const b = buocChanLienTiep(s, d, nguong);
      d = b.dem;
      if (b.dung) dungTai = i + 1;
    });
    return { dem: d, dungTai };
  };
  // theo state của lượt: hết hạn, 11 có số, captcha, 3 có số, 2 captcha liền, 9 có số
  const homNay = ["het-han", ...Array(11).fill("co-so"), "chan-captcha", ...Array(3).fill("co-so"), "chan-captcha", "chan-captcha", ...Array(9).fill("co-so")];
  assert.equal(homNay.length, 27);
  assert.deepEqual(phat(homNay, 5), { dem: 0, dungTai: null }, "ngưỡng cũ 5: không dừng — đúng việc đã xảy ra");
  assert.deepEqual(phat(homNay, 2), { dem: 2, dungTai: 18 }, "ngưỡng 2: dừng ở tin 18 lúc 11:33:50");
  assert.deepEqual(phat(homNay, 1), { dem: 1, dungTai: 13 }, "ngưỡng 1: dừng ở tin 13 lúc 11:33:00");
  assert.deepEqual(buocChanLienTiep("chan-captcha", 0, 2), { dem: 1, dung: false });
  assert.deepEqual(buocChanLienTiep("chan-captcha", 1, 2), { dem: 2, dung: true });
  assert.deepEqual(buocChanLienTiep("chan-429-ra-69743s", 0, 2), { dem: 1, dung: false }, "vẫn vào bộ đếm; 403/429 dừng ngay ở canDungNgay");
  assert.deepEqual(buocChanLienTiep("co-so", 1, 2), { dem: 0, dung: false }, "tin lành cắt chuỗi");
  for (const s of ["het-han", "khong-nut", "trang-khac", "so-khong-hop-le", undefined]) {
    assert.deepEqual(buocChanLienTiep(s, 1, 2), { dem: 0, dung: false }, `'${s}' không thuộc họ chặn`);
  }
  assert.deepEqual(buocChanLienTiep("timeout", 1, 2), { dem: 2, dung: true }, "timeout cùng họ chặn như trước");
  assert.deepEqual(buocChanLienTiep("loi-trang", 1, 2), { dem: 2, dung: true });
  assert.deepEqual(buocChanLienTiep("khong-ra-so", 1, 2), { dem: 2, dung: true });
  assert.deepEqual(buocChanLienTiep("chan-captcha"), { dem: 1, dung: false }, "thiếu mọi tham số → đếm từ 0 với ngưỡng mặc định 2");
});

test("0312-19 buocChanLienTiep-đỏ: bản không cắt chuỗi khi gặp tin lành → captcha cách nhau vẫn tính liền", async () => {
  const moc = 'const dem = /^(chan|khong-ra-so|loi-trang|timeout)/.test(String(trangThai ?? "")) ? hienTai + 1 : 0;';
  await banChep0319([[moc, 'const dem = /^(chan|khong-ra-so|loi-trang|timeout)/.test(String(trangThai ?? "")) ? hienTai + 1 : hienTai;']], async (mo) => {
    const mot = mo.buocChanLienTiep("chan-captcha", 0, 2).dem;
    const sauLanh = mo.buocChanLienTiep("co-so", mot, 2).dem;
    assert.equal(mo.buocChanLienTiep("chan-captcha", sauLanh, 2).dung, true, "bản hỏng dừng ở tin 14 — ca phát lại 27 trạng thái phía trên phải đỏ khi áp");
  });
});

// vòng 2: vòng lặp tách ra khỏi main; điều kiện vòng và mã thoát đọc CỜ DỪNG, không đọc bộ đếm
const MOC_DUOC_MO = "const duocMo = () => duocChay() && !dung.dungCaptcha && !dung.dungNgay;";
const MOC_CON_TIEP = "const conTiep = () => conViec() && duocMo();";
const MOC_MA_THOAT = "export const maThoatLuot = ({ dungCaptcha, dungNgay }) => (dungCaptcha || dungNgay ? 2 : 0);";
function kiemTinhVong2(ma) {
  assert.match(ma, /const NGUONG = nguongCaptcha\(\);/, "ngưỡng đọc một lần ở đầu main");
  assert.match(ma, /const duocMo = \(\) => duocChay\(\) && !dung\.dungCaptcha && !dung\.dungNgay;/, "phép mở trang chỉ đọc cờ dừng và cửa sổ — không hỏi lại hàng (không thì tin cuối hàng không mở)");
  assert.match(ma, /const conTiep = \(\) => conViec\(\) && duocMo\(\);/, "điều kiện vòng = còn tin và còn được mở; đọc cờ, không đọc bộ đếm");
  assert.doesNotMatch(ma, /while \([^\n]*chanLienTiep/, "vòng lặp không còn điều kiện theo bộ đếm (lỗi vòng 1)");
  assert.match(ma, /kq = await laySo\(idx, v, duocMo\);/, "vòng lặp truyền đúng phép mở trang cho hàm mở");
  assert.match(ma, /if \(buoc\.dung && !dung\.dungCaptcha\) \{\s*dung\.dungCaptcha = true;/, "cờ chỉ bật khi đạt ngưỡng");
  assert.equal((ma.match(/dung\.dungCaptcha = /g) ?? []).length, 1, "cờ dừng chỉ được gán MỘT lần trong mã — một chiều, không đâu tắt");
  assert.match(ma, /export const maThoatLuot = \(\{ dungCaptcha, dungNgay \}\) => \(dungCaptcha \|\| dungNgay \? 2 : 0\);/, "mã thoát đọc cờ");
  assert.match(ma, /process\.exit\(maThoatLuot\(dungLuong\)\);/, "main thoát theo cờ của lượt");
  assert.match(ma, /const buoc = buocChanLienTiep\(kq\.status, dung\.chanLienTiep, NGUONG\);/, "đếm qua hàm thuần");
  assert.match(ma, /const dungLuong = await chayNhieuLuong\(\{\s*soLuong: THREADS,[\s\S]*?khiCoKetQua: xuLyKetQua,[\s\S]*?NGUONG,\s*\}\);/, "main chạy vòng lặp chung");
  assert.match(ma, /laySo: \(idx, v, duocMo\) => laySoTrang\(tabs\[idx % tabs\.length\], v, duocMo\)/, "phép «còn được mở» truyền cho hàm mở trang");
  assert.match(ma, /if \(!duocMo\(\)\) return \{ status: KHONG_MO \};/, "hàm mở trang kiểm ngay tại điểm mở");
  assert.match(ma, /while \(conTiep\(\)\) \{\s*const v = layViec\(\);/, "giữa lần kiểm và lệnh lấy tin không có await");
  assert.doesNotMatch(ma, /chanLienTiep [<>]=? 5\b/, "không còn ngưỡng 5 viết tay");
  assert.equal((ma.match(/S06_DUNG_CAPTCHA=/g) ?? []).length, 1, "đúng một dấu máy đọc được");
  assert.match(ma, /S06_DUNG_CAPTCHA=\$\{NGUONG\}/);
  // GS (MỞ LẠI lần 2, 03/12): dòng `source:` của bản ghi snapshot có sẵn trên main phải giữ nguyên lề — dời chỗ
  // hay đổi lề là «dòng thêm» so với main, và lưới soát tên bắt. Ở đây chỉ so lề, không viết tên nguồn.
  assert.match(ma, /^ {10}source: "[a-z]+-ads",$/m, "dòng source của bản ghi snapshot giữ lề 10 như trên main");
}
test("0312-19 vòng 2 tĩnh: điều kiện vòng và mã thoát đọc cờ dừng một chiều; phép mở trang không hỏi lại hàng; main đi qua chayNhieuLuong; phép «còn được mở» tới tận hàm mở trang", () => {
  kiemTinhVong2(readFileSync(MA_NGUON, "utf8"));
});

test("0312-19 vòng 3 tĩnh-đỏ: bản dời lề dòng source có sẵn trên main (dòng thêm) → ca tĩnh phải đỏ", async () => {
  await banChep0319([["\n          source: \"", "\n            source: \""]], async (_mo, ban) => {
    let loi = null;
    try { kiemTinhVong2(readFileSync(ban, "utf8")); } catch (e) { loi = e; }
    assert.equal(loi?.code, "ERR_ASSERTION", loi ? `lệch kiểu khác (${loi.code ?? loi.name}): ${loi.message}` : "bản hỏng vẫn qua — ca tĩnh không bắt được dòng source bị dời lề");
  });
});

test("0312-19 vòng 2 tĩnh-đỏ: bản để điều kiện vòng đọc bộ đếm như vòng 1 → ca tĩnh phải đỏ", async () => {
  await banChep0319([[MOC_CON_TIEP, "const conTiep = () => conViec() && duocChay() && dung.chanLienTiep < NGUONG && !dung.dungNgay;"]], async (_mo, ban) => {
    let loi = null;
    try { kiemTinhVong2(readFileSync(ban, "utf8")); } catch (e) { loi = e; }
    assert.equal(loi?.code, "ERR_ASSERTION", loi ? `lệch kiểu khác (${loi.code ?? loi.name}): ${loi.message}` : "bản hỏng vẫn qua — ca tĩnh không bắt được điều kiện vòng đọc bộ đếm");
  });
});

test("0312-19 chỉ-chạy-qua-wrapper: thiếu S06_TU_WRAPPER → lượt thu thật thoát 1 ngay tại rào (chưa nối DB, chưa đụng trình duyệt)", () => {
  const ma = readFileSync(MA_NGUON, "utf8");
  const iRao = ma.indexOf('process.env.S06_TU_WRAPPER !== "1"');
  assert.ok(iRao > 0, "có rào");
  assert.ok(iRao < ma.indexOf("new pg.Client("), "rào đứng trước khi nối DB");
  assert.ok(iRao < ma.indexOf("connectOverCDP"), "rào đứng trước khi đụng trình duyệt");
  const env = { ...process.env };
  delete env.S06_TU_WRAPPER;
  delete env.S06_WEB_BASE;
  const r = spawnSync(process.execPath, [fileURLToPath(MA_NGUON), "--phase", "1", "--minutes", "5"], { env, encoding: "utf8", timeout: 20_000 });
  assert.equal(r.status, 1);
  assert.match(r.stdout + r.stderr, /chỉ chạy qua wrapper scripts\/thu-so-s06-run\.sh/);
  assert.doesNotMatch(r.stdout + r.stderr, /thiếu env S06_WEB_BASE|connectOverCDP|việc cần thu/, "dừng ở rào, chưa đi tới bước kế");
});

test("0312-19 chỉ-chạy-qua-wrapper-đỏ: bản bỏ rào → chạy thẳng không có dấu vẫn đi qua", async () => {
  const moc = 'if (MINUTES > 0 && process.env.S06_TU_WRAPPER !== "1") {';
  await banChep0319([[moc, "if (false) {"]], async (_mo, ban) => {
    const env = { ...process.env };
    delete env.S06_TU_WRAPPER;
    delete env.S06_WEB_BASE;
    const r = spawnSync(process.execPath, [ban, "--phase", "1", "--minutes", "5"], { env, encoding: "utf8", timeout: 20_000 });
    assert.doesNotMatch(r.stdout + r.stderr, /chỉ chạy qua wrapper/, "bản hỏng không rào — ca chỉ-chạy-qua-wrapper phía trên phải đỏ khi áp");
  });
});

// ─── 0312-19 vòng 2 (MỞ LẠI 03/12): cờ dừng captcha MỘT CHIỀU giữa hai luồng ───
// Vòng 1 (b9a2c5aab) đọc điều kiện vòng và mã thoát từ BỘ ĐẾM: captcha ở luồng A, rồi luồng B xong một tin
// có số → đếm về 0 → mọi luồng chạy tiếp, thoát 0 (LL bắt). Trang giả: chính laySoTrang chạy trên một
// «trang» giả do test điều khiển — mỗi tin một lời hứa tải trang, test bấm theo đúng thứ tự LL nêu.

const sdt = (n) => `090${String(n).padStart(7, "0")}`; // 090 + 7 chữ số
// kịch bản trang cho `so` tin: mặc định đều có số và TỰ tải xong, ghi đè theo id (tin cần «đang dở» thì bỏ tuDong)
const boCanhCoSo = (so, de = {}) => Object.fromEntries(Array.from({ length: so }, (_, k) => [k + 1, de[k + 1] ?? { dienThoai: sdt(k + 1), tuDong: true }]));
const GIU = (n) => ({ dienThoai: sdt(n) }); // tin có số, chờ test bấm tải xong

class TrangGia {
  constructor(boCanh, khiMo) { this.boCanh = boCanh; this.khiMo = khiMo; this.dangTai = null; this.daTaiXong = false; this.gotoDaGoi = 0; }
  goto() {
    this.gotoDaGoi++;
    this.khiMo(this.boCanh.list_id);
    return new Promise((resolve, reject) => {
      this.dangTai = {
        resolve: () => { this.daTaiXong = true; resolve({ status: () => this.boCanh.http ?? 200, headers: () => ({}) }); },
        reject: () => { this.daTaiXong = true; reject(this.boCanh.loi ?? new Error("mất kết nối")); },
      };
      if (this.boCanh.tuDong) this.ketThuc();
    });
  }
  ketThuc() { (this.boCanh.loi ? this.dangTai.reject : this.dangTai.resolve)(); } // tải xong theo kịch bản
  url() { return this.boCanh.chuyen ? "https://goc-vi-du.invalid/trang-khac" : `https://goc-vi-du.invalid/cho-thue-nha-dat-a-b/${this.boCanh.list_id}.htm`; }
  async waitForTimeout() {}
  async content() { return this.boCanh.captcha ? "vui lòng nhập captcha" : this.boCanh.hetHan ? "tin này đã bán" : ""; }
  async waitForSelector() { return this.boCanh.dienThoai ? { scrollIntoViewIfNeeded: async () => {}, click: async () => {} } : null; }
  async evaluate() { return { tel: [], nutGoi: this.boCanh.dienThoai ? [this.boCanh.dienThoai] : [], body: [] }; }
}

/** Dựng sân khấu: hàng tin `boCanh` (id → kịch bản trang), chạy vòng lặp THẬT với trang giả. Tin có kịch bản
 *  `tuDong` tự tải xong; tin khác chờ test bấm taiXong(id). `mo` = module thật (mặc định) hoặc bản đột biến.
 *  `nghi` là hàm nghỉ của luồng; `sauKhiLay(v, sk)` chạy ngay sau khi một luồng lấy tin, trước khi mở trang;
 *  `batDau` = trạng thái ban đầu của công tắc (vd { duocChay: false } = hết cửa sổ từ trước). */
function sanKhau(boCanh, { NGUONG, soLuong = 2, nghi = async () => {}, mo, sauKhiLay, batDau = {} } = {}) {
  const mod = mo ?? { chayNhieuLuong, laySoTrang };
  const ids = Object.keys(boCanh).map(Number);
  const viec = ids.map((id) => ({ id, list_id: id, area: "a", region: "b", st: "t" }));
  const sk = {
    daMo: [], // các lần mở trang, theo thứ tự: { id, sauCo }
    ghi: [],  // các lần ghi kết quả: { id, status }
    co: { daBat: false, dongDung: 0 }, // cờ đã bật? · số dòng DỪNG đã in
    den: { conViec: true, duocChay: true, ...batDau }, // công tắc của test: còn việc? còn trong cửa sổ?
    nghiCua: [], // các quãng nghỉ đang chờ (khi nghi là cổng)
    trang: new Map(),
    logGoc: console.log,
    xong: null,
    cho: async (dk, ten) => {
      for (let k = 0; k < 200000 && !dk(); k++) await Promise.resolve();
      assert.ok(dk(), `hết chờ: ${ten}`);
    },
    dangMo: () => [...sk.trang.values()].filter((t) => t.gotoDaGoi > 0 && !t.daTaiXong),
    choMo: (n) => sk.cho(() => sk.daMo.length >= n, `mở đủ ${n} trang (đã mở ${sk.daMo.length})`),
    taiXong: async (id) => { sk.trang.get(id).dangTai.resolve(); await sk.cho(() => sk.ghi.some((g) => g.id === id), `tin ${id} được ghi`); },
    choNghi: (n) => sk.cho(() => sk.nghiCua.length >= n, `${n} luồng vào nghỉ (đã ${sk.nghiCua.length})`),
    don: () => { console.log = sk.logGoc; sk.den.duocChay = false; for (const t of sk.trang.values()) t.dangTai?.resolve(); for (const r of sk.nghiCua.splice(0)) r(); },
  };
  let i = 0;
  console.log = (...a) => { if (String(a[0]).includes("S06_DUNG_CAPTCHA=")) { sk.co.daBat = true; sk.co.dongDung++; } };
  // khởi động SAU khi sk đã có đủ — lời gọi sauKhiLay chạy đồng thoại ngay từ lượt lấy tin đầu
  sk.xong = mod.chayNhieuLuong({
    soLuong, NGUONG,
    conViec: () => sk.den.conViec && i < viec.length,
    layViec: () => { const v = viec[i++]; sauKhiLay?.(v, sk); return v; },
    laySo: (_idx, v, duocMo) => {
      if (!sk.trang.has(v.id)) sk.trang.set(v.id, new TrangGia({ ...boCanh[v.id], list_id: v.id }, (id) => sk.daMo.push({ id, sauCo: sk.co.daBat })));
      return mod.laySoTrang(sk.trang.get(v.id), v, duocMo);
    },
    khiCoKetQua: async (v, kq) => { sk.ghi.push({ id: v.id, status: kq.status }); },
    nghi,
    duocChay: () => sk.den.duocChay,
  }).finally(() => { console.log = sk.logGoc; });
  sk.xong.catch(() => {}); // lỗi của vòng lặp sẽ ném lại khi kịch bản await sk.xong
  return sk;
}

const dai = (sk) => sk.daMo.map((x) => x.id);

// module thật (mặc định) hoặc bản đột biến — kịch bản và phép kiểm dùng cùng một nguồn
const modCua = (mo) => mo ?? { chayNhieuLuong, laySoTrang, maThoatLuot };

function kiemDung(sk, d, mod, { mo: ids, ghi, NGUONG, dem }) {
  assert.deepEqual(dai(sk), ids, "đúng những tin đã mở — không tin nào khác");
  assert.equal(sk.daMo.filter((x) => x.sauCo).length, 0, "KHÔNG tin nào mở sau khi cờ bật");
  assert.deepEqual(sk.ghi.map((g) => [g.id, g.status]), ghi, "tin đang dở được làm nốt và ghi, đúng trạng thái");
  assert.equal(sk.co.dongDung, 1, "đúng một dòng DỪNG trong lượt");
  assert.equal(d.dungCaptcha, true, "cờ dừng bật");
  assert.equal(d.chanLienTiep, dem, "số đếm cuối lượt đúng theo thứ tự kết quả");
  assert.equal(mod.maThoatLuot({ ...d, NGUONG }), 2, "lượt thoát 2 — mã thoát đọc CỜ, không đọc bộ đếm");
}

// kịch bản 1 — ĐÚNG THỨ TỰ LL NÊU, ngưỡng 1: captcha ở luồng A khi luồng B đang dở; B xong bằng tin CÓ SỐ
async function kb1(mo) {
  const mod = modCua(mo);
  const sk = sanKhau(boCanhCoSo(12, { 1: { captcha: true }, 2: GIU(2) }), { NGUONG: 1, mo });
  try {
    await sk.choMo(2);  // A mở tin 1, B mở tin 2 — B đang dở
    await sk.taiXong(1); // A: captcha → đạt ngưỡng 1 → cờ bật
    await sk.taiXong(2); // B xong tin đang dở: CÓ SỐ → bộ đếm về 0
    kiemDung(sk, await sk.xong, mod, { mo: [1, 2], ghi: [[1, "chan-captcha"], [2, "co-so"]], NGUONG: 1, dem: 0 }); // đếm về 0 vì tin có số của B
  } finally { sk.don(); }
}
test("0312-19 vòng 2 hai luồng · ngưỡng 1: captcha ở A khi B đang dở, B xong bằng tin có số → không tin nào mở thêm, thoát 2", { timeout: 20_000 }, async () => { await kb1(); });

// kịch bản 2 — ngưỡng 2: hai captcha ở A (đủ ngưỡng) trong lúc B VẪN đang dở tin đầu; B xong bằng tin có số
async function kb2(mo) {
  const mod = modCua(mo);
  const sk = sanKhau(boCanhCoSo(12, { 1: { captcha: true }, 2: GIU(2), 3: { captcha: true } }), { NGUONG: 2, mo });
  try {
    await sk.choMo(2);   // A mở tin 1, B mở tin 2 — B đang dở
    await sk.taiXong(1); // A: captcha (đếm 1)
    await sk.choMo(3);   // A nghỉ xong, mở tin 3 — B VẪN đang dở tin 2
    await sk.taiXong(3); // A: captcha (đếm 2 → cờ bật)
    await sk.taiXong(2); // B xong tin đang dở: CÓ SỐ → đếm về 0
    kiemDung(sk, await sk.xong, mod, { mo: [1, 2, 3], ghi: [[1, "chan-captcha"], [3, "chan-captcha"], [2, "co-so"]], NGUONG: 2, dem: 0 }); // đếm về 0 vì tin có số của B
  } finally { sk.don(); }
}
test("0312-19 vòng 2 hai luồng · ngưỡng 2: hai captcha ở A đủ ngưỡng khi B đang dở, B xong bằng tin có số → không tin nào mở thêm, thoát 2", { timeout: 20_000 }, async () => { await kb2(); });

// kịch bản 3 — luồng đang NGHỊ khi cờ bật: nghỉ xong phải kiểm lại trước khi lấy tin kế
async function kb3(mo) {
  const mod = modCua(mo);
  const sk = sanKhau(boCanhCoSo(12, { 1: GIU(1), 2: { captcha: true } }), { NGUONG: 1, mo, nghi: () => new Promise((r) => sk.nghiCua.push(r)) });
  try {
    await sk.choMo(2);   // A mở tin 1, B mở tin 2
    await sk.taiXong(1); // A: có số → vào nghỉ
    await sk.choNghi(1);
    await sk.taiXong(2); // B: captcha → cờ bật TRONG KHI A ĐANG NGHỊ
    await sk.choNghi(2); // B xong tin của mình cũng vào nghỉ
    for (const r of sk.nghiCua.splice(0)) r(); // cả hai nghỉ xong
    kiemDung(sk, await sk.xong, mod, { mo: [1, 2], ghi: [[1, "co-so"], [2, "chan-captcha"]], NGUONG: 1, dem: 1 }); // ở đây tin có số về TRƯỚC captcha
  } finally { sk.don(); }
}
test("0312-19 vòng 2 hai luồng · luồng đang nghỉ khi cờ bật: nghỉ xong không lấy tin kế, thoát 2", { timeout: 20_000 }, async () => { await kb3(); });

// 403/429 giữ nguyên luật: dừng cả lượt ngay từ lần đầu, luồng kia xong tin đang dở rồi thôi
test("0312-19 vòng 2 hai luồng · 403/429: dừng ngay từ lần đầu, luồng kia chỉ xong tin đang dở, thoát 2", { timeout: 20_000 }, async () => {
  const sk = sanKhau(boCanhCoSo(12, { 1: { http: 429 }, 2: GIU(2) }), { NGUONG: 2 });
  try {
    await sk.choMo(2);
    await sk.taiXong(1);
    await sk.taiXong(2);
    const d = await sk.xong;
    assert.deepEqual(dai(sk), [1, 2]);
    assert.deepEqual(sk.ghi.map((g) => [g.id, g.status]), [[1, "chan-429"], [2, "co-so"]]);
    assert.deepEqual(d, { chanLienTiep: 0, dungCaptcha: false, dungNgay: true }, "403/429 là cờ riêng, không cần cờ captcha");
    assert.equal(maThoatLuot(d), 2);
    assert.equal(sk.co.dongDung, 0, "403/429 in dòng DỪNG NGAY, không in dấu captcha");
  } finally { sk.don(); }
});

// ── hết hàng: TIN CUỐI hàng vẫn phải được mở (phép mở trang không được hỏi lại «còn tin không»)
async function kbHetHang(mo) {
  const mod = modCua(mo);
  const sk = sanKhau(boCanhCoSo(4), { NGUONG: 2, mo });
  const d = await sk.xong;
  assert.deepEqual([...dai(sk)].sort((a, b) => a - b), [1, 2, 3, 4], "hai luồng mở đủ bốn tin, kể cả tin cuối hàng");
  assert.equal(new Set(dai(sk)).size, 4, "mỗi tin đúng một lần");
  assert.deepEqual(d, { chanLienTiep: 0, dungCaptcha: false, dungNgay: false });
  assert.equal(mod.maThoatLuot({ ...d, NGUONG: 2 }), 0, "không chặn gì → thoát 0");
  return sk;
}
test("0312-19 vòng 2 không chặn: hết hàng → mở đủ bốn tin (kể cả tin cuối), thoát 0; hết cửa sổ / hết việc từ đầu → không mở trang nào", { timeout: 20_000 }, async () => {
  await kbHetHang();
  const sk2 = sanKhau(boCanhCoSo(4), { NGUONG: 2, batDau: { duocChay: false } });
  assert.deepEqual(await sk2.xong, { chanLienTiep: 0, dungCaptcha: false, dungNgay: false }, "hết cửa sổ");
  const sk3 = sanKhau(boCanhCoSo(4), { NGUONG: 2, batDau: { conViec: false } });
  assert.deepEqual(await sk3.xong, { chanLienTiep: 0, dungCaptcha: false, dungNgay: false }, "hết việc");
  assert.deepEqual([...dai(sk2), ...dai(sk3), ...sk2.ghi, ...sk3.ghi].length, 0, "không mở, không ghi");
});

// một luồng: mở từng tin, tải xong từng tin, tới khi lượt kết thúc
async function chayTungTin(sk) {
  for (let buoc = 0; buoc < 100; buoc++) {
    let d = null;
    sk.xong.then((x) => { d = x; });
    for (let k = 0; k < 200000 && d === null && sk.dangMo().length === 0; k++) await Promise.resolve();
    if (d !== null) return d;
    const ds = sk.dangMo();
    assert.equal(ds.length, 1, "một luồng → đúng một trang đang mở");
    const id = ds[0].boCanh.list_id;
    ds[0].ketThuc();
    await sk.cho(() => sk.ghi.some((g) => g.id === id), `tin ${id} được ghi`);
  }
  throw new Error("quá 100 tin trong kịch bản một luồng");
}
const motLuong = async (boCanh, NGUONG) => {
  const sk = sanKhau(boCanh, { NGUONG, soLuong: 1 });
  try { return { sk, d: await chayTungTin(sk) }; } finally { sk.don(); }
};
test("0312-19 vòng 2 một luồng: có số, có số, captcha, captcha → dừng ở đúng tin thứ 4, thoát 2; ngưỡng 1 → dừng ở tin thứ 3", { timeout: 20_000 }, async () => {
  const a = await motLuong(boCanhCoSo(12, { 3: { captcha: true }, 4: { captcha: true } }), 2);
  assert.deepEqual(dai(a.sk), [1, 2, 3, 4]);
  assert.deepEqual(a.sk.ghi.map((g) => g.status), ["co-so", "co-so", "chan-captcha", "chan-captcha"]);
  assert.equal(a.d.dungCaptcha, true);
  assert.equal(maThoatLuot(a.d), 2);
  const b = await motLuong(boCanhCoSo(12, { 2: { captcha: true } }), 1);
  assert.deepEqual(dai(b.sk), [1, 2]);
  assert.equal(maThoatLuot(b.d), 2);
});
test("0312-19 vòng 2 một luồng · lỗi trang và timeout cùng họ chặn: hai lỗi liền → dừng, thoát 2", { timeout: 20_000 }, async () => {
  const a = await motLuong({ 1: { loi: new Error("net::ERR_FAILED") }, 2: { loi: new Error("net::ERR_FAILED") }, 3: { dienThoai: sdt(3) } }, 2);
  assert.deepEqual(dai(a.sk), [1, 2]);
  assert.deepEqual(a.sk.ghi.map((g) => g.status), ["loi-trang", "loi-trang"]);
  assert.equal(maThoatLuot(a.d), 2);
  const b = await motLuong({ 1: { loi: new Error("page.waitForSelector: Timeout 10000ms exceeded.") }, 2: { loi: new Error("page.waitForSelector: Timeout 10000ms exceeded.") } }, 2);
  assert.deepEqual(b.sk.ghi.map((g) => g.status), ["timeout", "timeout"]);
  assert.equal(maThoatLuot(b.d), 2);
});

// ── tin KHÔNG mở thì không được ghi gì (ghi với trạng thái lạ sẽ làm tin rơi khỏi hàng việc)
async function kbKhongMo(mo) {
  const mod = modCua(mo);
  const sk = sanKhau(boCanhCoSo(6), { NGUONG: 2, mo, sauKhiLay: (_v, s) => { s.den.duocChay = false; } }); // cửa sổ đóng ngay sau khi lấy tin đầu
  try {
    const d = await sk.xong;
    assert.deepEqual(dai(sk), [], "trang không mở");
    assert.deepEqual(sk.ghi, [], "không ghi gì cho tin không mở");
    assert.deepEqual(d, { chanLienTiep: 0, dungCaptcha: false, dungNgay: false }, "không phải lỗi chặn");
    assert.equal(mod.maThoatLuot({ ...d, NGUONG: 2 }), 0);
  } finally { sk.don(); }
}
test("0312-19 vòng 2 tin không mở: cửa sổ đóng ngay trước điểm mở → trả khong-mo, không ghi kết quả, không mở trang", { timeout: 20_000 }, async () => { await kbKhongMo(); });

// ── hàm mở trang tự giữ luật: không được mở thì không đụng trang
test("0312-19 vòng 2 laySoTrang: phép «còn được mở» sai → trả khong-mo, không gọi goto; đúng hoặc vắng → mở như thường", async () => {
  let goto = 0;
  const v = { list_id: 7, area: "a", region: "b", st: "t" };
  const tCam = new TrangGia({ list_id: 7, captcha: true, tuDong: true }, () => { goto++; });
  assert.deepEqual(await laySoTrang(tCam, v, () => false), { status: KHONG_MO }, "không được mở → trả dấu không mở");
  assert.equal(goto, 0, "không gọi goto");
  const tMo = new TrangGia({ list_id: 7, captcha: true, tuDong: true }, () => { goto++; });
  assert.deepEqual(await laySoTrang(tMo, v, () => true), { status: "chan-captcha" }, "được mở → mở như thường");
  assert.deepEqual(await laySoTrang(tMo, v), { status: "chan-captcha" }, "không truyền phép → được mở, như mọi lời gọi cũ");
  assert.equal(goto, 2, "đúng hai lần mở thật");
});

// ── bản hỏng: đúng logic vòng 1 (b9a2c5aab) và các biến thể — kịch bản dương phải đỏ
async function chungMinhDoiVong2(doi, kichBan) {
  let loi = null;
  await banChep0319(doi, async (mo) => { try { await kichBan(mo); } catch (e) { loi = e; } });
  assert.equal(loi?.code, "ERR_ASSERTION", loi ? `lệch kiểu khác (${loi.code ?? loi.name}): ${loi.message}` : "bản đột biến vẫn qua — test không bắt được lỗi này");
}
const DOI_VONG1 = [
  [MOC_CON_TIEP, "const conTiep = () => conViec() && duocChay() && dung.chanLienTiep < NGUONG && !dung.dungNgay;"],
  [MOC_MA_THOAT, "export const maThoatLuot = ({ chanLienTiep, dungNgay, NGUONG = 2 }) => (chanLienTiep >= NGUONG || dungNgay ? 2 : 0);"],
];
test("0312-19 vòng 2 bản hỏng = logic vòng 1 (b9a2c5aab) · ngưỡng 1: captcha ở A rồi B có số → hai luồng chạy tiếp, thoát 0", { timeout: 20_000 }, async () => {
  await chungMinhDoiVong2(DOI_VONG1, kb1);
});
test("0312-19 vòng 2 bản hỏng = logic vòng 1 (b9a2c5aab) · ngưỡng 2: hai captcha ở A rồi B có số → chạy tiếp, thoát 0", { timeout: 20_000 }, async () => {
  await chungMinhDoiVong2(DOI_VONG1, kb2);
});
test("0312-19 vòng 2 bản hỏng · cờ theo bộ đếm (không một chiều): tin có số của luồng kia tắt cờ → chạy tiếp", { timeout: 20_000 }, async () => {
  await chungMinhDoiVong2([["      await khiCoKetQua(v, kq, Date.now() - tBat);", "      dung.dungCaptcha = dung.chanLienTiep >= NGUONG;\n      await khiCoKetQua(v, kq, Date.now() - tBat);"]], kb1);
});
test("0312-19 vòng 2 bản hỏng · chỉ mã thoát đọc bộ đếm: vòng dừng đúng nhưng lượt thoát 0", { timeout: 20_000 }, async () => {
  await chungMinhDoiVong2([DOI_VONG1[1]], kb1);
});
test("0312-19 vòng 2 bản hỏng · nghỉ TRƯỚC khi lấy tin mà không kiểm lại: luồng đang nghỉ lúc cờ bật vẫn lấy tin kế", { timeout: 20_000 }, async () => {
  await chungMinhDoiVong2([
    ["    while (conTiep()) {\n      const v = layViec();", "    while (conTiep()) {\n      await nghi();\n      const v = layViec();"],
    ["      await nghi();\n    }\n  }\n  await Promise.all(Array.from({ length: soLuong }", "    }\n  }\n  await Promise.all(Array.from({ length: soLuong }"],
  ], kb3);
});
test("0312-19 vòng 2 bản hỏng · phép mở trang hỏi lại «còn tin không» → tin cuối hàng không bao giờ được mở", { timeout: 20_000 }, async () => {
  await chungMinhDoiVong2([[MOC_DUOC_MO, "const duocMo = () => conViec() && duocChay() && !dung.dungCaptcha && !dung.dungNgay;"]], kbHetHang);
});
test("0312-19 vòng 2 bản hỏng · hàm mở trang bỏ kiểm «còn được mở»: cửa sổ đóng vẫn mở trang", { timeout: 20_000 }, async () => {
  await chungMinhDoiVong2([["  if (!duocMo()) return { status: KHONG_MO };", ""]], kbKhongMo);
});
test("0312-19 vòng 2 bản hỏng · tin không mở vẫn được ghi: ghi trạng thái lạ cho tin chưa mở", { timeout: 20_000 }, async () => {
  await chungMinhDoiVong2([["      if (kq.status === KHONG_MO) break;", "      if (false) break;"]], kbKhongMo);
});
