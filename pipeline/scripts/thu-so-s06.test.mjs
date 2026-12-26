import test, { after } from "node:test"; import assert from "node:assert/strict";
// import dạng namespace: hàm mới của vòng 4 gọi qua `boThu.…?.()` — chạy tệp này trên mã vòng 3 (e471e2809) thì
// chỉ đúng ca của điểm còn thiếu đỏ, chứ không phải cả tệp chết vì thiếu hàm xuất.
// 0512-2: bộ thu đọc state và địa chỉ web từ env LÚC NẠP module → trỏ state, snapshot sang thư mục tạm TRƯỚC khi
// nạp, rồi nạp bằng import động. main() chạy trong test không bao giờ ghi vào state hay snapshots của kho.
const GOC_TEST = mkdtempSync(join(tmpdir(), "s06-main-het-"));
process.env.S06_STATE_DIR = join(GOC_TEST, "state");
process.env.S06_SNAP_ROOT = join(GOC_TEST, "snap");
process.env.S06_WEB_BASE = "https://gia-thu-so.invalid";
// Tệp này KHÔNG dùng DB thật (main() chạy với client giả). Trỏ DATABASE_URL sang địa chỉ không nối được: bản giả nào
// hỏng thì test đỏ ngay, chứ không rơi về DB chung :5433 như mặc định của bộ thu. Ca có DB thật nằm ở tệp khác,
// chỉ chạy trong npm test của pipeline trên DB riêng của lượt.
process.env.DATABASE_URL = "postgres://127.0.0.1:1/gia";
// BT12 nấc 1 (claudedp-2612-4): phát quyền TRƯỚC khi nạp module — main() hỏi cổng
// quyền qua người đọc (lib/hoi-quyen.mjs) ngay sau rào wrapper; tệp trong tmp,
// không đụng tệp quyền thật ở thư mục nhà.
process.env.QUYEN_THU_TEP = join(GOC_TEST, "quyen-thu.json");
writeFileSync(process.env.QUYEN_THU_TEP, JSON.stringify({
  schemaVersion: 1, phat_luc: new Date().toISOString(),
  nguon: { S06: { chay: true, ly_do: "", don_vi: [] } },
}));
after(() => rmSync(GOC_TEST, { recursive: true, force: true }));
const boThu = await import("../thu-so-s06.mjs");
const { buocChanLienTiep, canDungNgay, chayNhieuLuong, chonBinary, chonTinChuaHetHan, duongProfile, KHONG_MO, laChromeBoThuCuaLenh, laySoTrang, maThoatLuot, nguongCaptcha, soTrinhDuyetCdp, truyViec, tuoiTinToiDa } = boThu;
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";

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
        .replace('"./lib/hoi-quyen.mjs"', JSON.stringify(pathToFileURL(join(dirname(MA_NGUON.pathname), "lib/hoi-quyen.mjs")).href))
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
  const cuoi = ma.indexOf("cong.thoat(6)", i);
  assert.ok(cuoi > i, "nhánh dừng phải thoát 6");
  const nhanhLech = ma.slice(i, cuoi + "cong.thoat(6)".length);
  assert.match(nhanhLech, /cong\.thoat\(6\)/);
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
        .replace('"./lib/hoi-quyen.mjs"', JSON.stringify(pathToFileURL(join(dirname(MA_NGUON.pathname), "lib/hoi-quyen.mjs")).href))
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
const MOC_DUOC_MO = "const duocMo = () => duocChay() && !dung.dungCaptcha && !dung.dungNgay && !denDung.daDung;";
const MOC_CON_TIEP = "const conTiep = () => conViec() && duocMo();";
const MOC_MA_THOAT = "export const maThoatLuot = ({ dungCaptcha, dungNgay, dungTinHieu }) => (dungCaptcha || dungNgay ? 2 : dungTinHieu ? 130 : 0);";
const DOI_KHONG_DEN = [MOC_DUOC_MO, "const duocMo = () => duocChay() && !dung.dungCaptcha && !dung.dungNgay;"]; // phép mở trang không nhìn đèn dừng
const DOI_MA_THEO_BO_DEM = [MOC_MA_THOAT, "export const maThoatLuot = ({ chanLienTiep, dungNgay, NGUONG = 2 }) => (chanLienTiep >= NGUONG || dungNgay ? 2 : 0);"];
const DOI_CO_THEO_BO_DEM = [ // cờ theo bộ đếm (không một chiều) và không nhấn đèn
  '      if (buoc.dung && !dung.dungCaptcha) {\n        dung.dungCaptcha = true;\n        denDung.xinDung("captcha");',
  '      dung.dungCaptcha = dung.chanLienTiep >= NGUONG;\n      if (buoc.dung) {',
];
const MOC_DAU_NGAY = ' · S06_DUNG_NGAY=${kq.status.startsWith("chan-403") ? 403 : 429}';
function kiemTinhVong2(ma) {
  assert.match(ma, /const NGUONG = nguongCaptcha\(\);/, "ngưỡng đọc một lần ở đầu main");
  assert.match(ma, /const duocMo = \(\) => duocChay\(\) && !dung\.dungCaptcha && !dung\.dungNgay && !denDung\.daDung;/, "phép mở trang chỉ đọc cờ dừng, đèn dừng và cửa sổ — không hỏi lại hàng (không thì tin cuối hàng không mở)");
  assert.match(ma, /const conTiep = \(\) => conViec\(\) && duocMo\(\);/, "điều kiện vòng = còn tin và còn được mở; đọc cờ, không đọc bộ đếm");
  assert.doesNotMatch(ma, /while \([^\n]*chanLienTiep/, "vòng lặp không còn điều kiện theo bộ đếm (lỗi vòng 1)");
  assert.match(ma, /kq = await laySo\(idx, v, duocMo\);/, "vòng lặp truyền đúng phép mở trang cho hàm mở");
  assert.match(ma, /if \(buoc\.dung && !dung\.dungCaptcha\) \{\s*dung\.dungCaptcha = true;/, "cờ chỉ bật khi đạt ngưỡng");
  assert.equal((ma.match(/dung\.dungCaptcha = /g) ?? []).length, 1, "cờ dừng chỉ được gán MỘT lần trong mã — một chiều, không đâu tắt");
  assert.match(ma, /export const maThoatLuot = \(\{ dungCaptcha, dungNgay, dungTinHieu \}\) => \(dungCaptcha \|\| dungNgay \? 2 : dungTinHieu \? 130 : 0\);/, "mã thoát đọc cờ");
  assert.match(ma, /cong\.thoat\(maThoatLuot\(dungLuong\)\);/, "main thoát theo cờ của lượt");
  assert.match(ma, /const buoc = buocChanLienTiep\(kq\.status, dung\.chanLienTiep, NGUONG\);/, "đếm qua hàm thuần");
  assert.match(ma, /dungLuong = await chayNhieuLuong\(\{\s*soLuong: THREADS,[\s\S]*?khiCoKetQua: xuLyKetQua,[\s\S]*?NGUONG,\s*denDung: _denDung,[\s\S]*?\}\);/, "main chạy vòng lặp chung và truyền đèn dừng của lượt");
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

// vòng 4 (MỞ LẠI lần ba): đối số là số nguyên; mọi lý do dừng nhấn MỘT đèn; 403/429 in dấu TRƯỚC bước ghi;
// tín hiệu — main là CHỦ DUY NHẤT của phần kết (nạp → tắt Chrome), handler chỉ nhấn đèn rồi đợi; nạp chạy một lần
function kiemTinhVong4(ma) {
  // đối số: chặn theo ĐỘ DÀI rồi mới so số; bộ duyệt đứng trước rào wrapper và mọi bước của main
  assert.match(ma, /const MINUTES = soNguyenCoHopLe\(flag\("minutes", 30\), "--minutes", 24 \* 60\);/, "--minutes qua bộ duyệt số nguyên");
  assert.match(ma, /const LIMIT = soNguyenCoHopLe\(flag\("limit", 0\), "--limit", 1_000_000\);/, "--limit qua bộ duyệt số nguyên");
  const iDuyet = ma.indexOf("function soNguyenCoHopLe(");
  const iRao = ma.indexOf('process.env.S06_TU_WRAPPER !== "1"');
  assert.ok(iDuyet > 0 && iDuyet < iRao, "bộ duyệt đối số đứng trước rào wrapper");
  const boDuyet = ma.slice(iDuyet, ma.indexOf("const MINUTES"));
  assert.match(boDuyet, /\/\^\\d\{1,9\}\$\/\.test\(chuoi\)/, "chặn theo ĐỘ DÀI chữ số trước khi so");
  assert.match(boDuyet, /process\.exit\(64\);/, "giá trị sai → thoát 64, không chạy");
  // 403/429: quyết định và dòng dấu máy đọc được nằm TRƯỚC bước ghi; quãng nghỉ nghe đèn dừng
  const iDau = ma.indexOf("console.log(`DỪNG NGAY — ");
  const iGhi = ma.indexOf("await khiCoKetQua(v, kq, Date.now() - tBat);");
  const iNghi = ma.indexOf("await Promise.race([nghi(), denDung.nghe]);");
  assert.ok(iDau > 0 && iDau < iGhi && iGhi < iNghi, "thứ tự trong vòng: quyết định + in dấu → ghi → nghỉ");
  assert.match(ma.slice(iDau, ma.indexOf("\n", iDau)), /S06_DUNG_NGAY=\$\{kq\.status\.startsWith\("chan-403"\) \? 403 : 429\}/, "dấu mang đúng mã 403 hoặc 429");
  assert.equal((ma.match(/console\.log\([^\n]*S06_DUNG_NGAY=/g) ?? []).length, 1, "đúng một dòng in dấu 403/429");
  // một luồng ném lỗi cũng nhấn đèn
  assert.match(ma, /denDung\.xinDung\("loi"\);\s*throw e;/, "luồng ném lỗi → nhấn đèn rồi ném lại lỗi");
  // tín hiệu: đèn có từ dòng đầu main; handler nhấn đèn, đợi main về đích, không nạp chùng
  const iMain = ma.indexOf("async function main(cong = CONG_THAT) {");
  const iDen = ma.indexOf("_denDung = taoDenDung();");
  assert.ok(iMain > 0 && iMain < iDen && iDen < iRao, "main tạo đèn dừng ngay dòng đầu, trước rào wrapper");
  assert.match(
    ma,
    /lamKhiNhanTinHieu\(\{\s*xinDung: \(\) => _denDung\?\.xinDung\("tin-hieu"\),\s*choVeDich: \(\) => _veDich,\s*flush: \(\) => _flushTruocThoat\?\.\(\),\s*tatChrome: \(\) => _tatChrome\?\.\(\),\s*\}\)\.then\(\(ma\) => \{ if \(ma !== null\) process\.exit\(ma\); \}, \(\) => process\.exit\(130\)\);/,
    "handler: nhấn đèn trước, đợi main về đích; chỉ thoát thay khi chính handler làm phần kết",
  );
  assert.match(ma, /_veDichXong\(\);[^\n]*\n\s*cong\.thoat\(maThoatLuot\(dungLuong\)\);/, "main báo «về đích» ở câu liền trước câu tự thoát theo cờ");
  // nạp chạy một lần: main và handler gọi chùng thì cùng đợi một lượt
  assert.match(ma, /const napMotLan = motLan\(flushTruocThoat\);/, "bước nạp của main đi qua bộ «chạy một lần»");
  assert.equal((ma.match(/await napMotLan\(\)/g) ?? []).length, 2, "main nạp ở hai chỗ (trong try và trong finally) đều qua bộ «chạy một lần»");
  assert.doesNotMatch(ma, /await flushTruocThoat\(\)/, "không còn chỗ nạp nào vòng qua bộ «chạy một lần»");
  assert.match(ma, /_flushTruocThoat = napMotLan;/, "handler cũng đi qua đúng bộ đó");
}
test("0312-19 vòng 4 tĩnh: đối số duyệt theo độ dài trước khi so, đứng trước rào wrapper; dấu 403/429 in TRƯỚC bước ghi; luồng ném lỗi nhấn đèn; tín hiệu — main là chủ phần kết, nạp chạy một lần", () => {
  kiemTinhVong4(readFileSync(MA_NGUON, "utf8"));
});
async function tinhDoVong4(doi, ten) {
  await banChep0319(doi, async (_mo, ban) => {
    let loi = null;
    try { kiemTinhVong4(readFileSync(ban, "utf8")); } catch (e) { loi = e; }
    assert.equal(loi?.code, "ERR_ASSERTION", loi ? `lệch kiểu khác (${loi.code ?? loi.name}): ${loi.message}` : `bản hỏng vẫn qua — ca tĩnh vòng 4 không bắt được: ${ten}`);
  });
}
test("0312-19 vòng 4 tĩnh-đỏ: bản handler không đợi main về đích (tự nạp chùng) → ca tĩnh phải đỏ", async () => {
  await tinhDoVong4([["choVeDich: () => _veDich,", "choVeDich: () => new Promise(() => {}),"]], "handler tự nạp chùng main");
});
test("0312-19 vòng 4 tĩnh-đỏ: bản nạp vòng qua bộ «chạy một lần» → ca tĩnh phải đỏ", async () => {
  await tinhDoVong4([["    try { await napMotLan(); await client.end().catch", "    try { await flushTruocThoat(); await client.end().catch"]], "nạp trong finally không qua bộ chạy một lần");
});

test("0312-19 chỉ-chạy-qua-wrapper: thiếu S06_TU_WRAPPER → lượt thu thật thoát 1 ngay tại rào (chưa nối DB, chưa đụng trình duyệt)", () => {
  const ma = readFileSync(MA_NGUON, "utf8");
  const iRao = ma.indexOf('process.env.S06_TU_WRAPPER !== "1"');
  assert.ok(iRao > 0, "có rào");
  assert.ok(iRao < ma.indexOf("pg.Client("), "rào đứng trước khi nối DB");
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
 *  `batDau` = trạng thái ban đầu của công tắc (vd { duocChay: false } = hết cửa sổ từ trước);
 *  `ghiThem(v, kq, sk)` chạy ngay sau khi kết quả được ghi vào sổ — để mô phỏng bước ghi ném lỗi;
 *  `truocKhiChay(sk)` chạy ngay trước khi khởi động vòng lặp — để nhấn đèn dừng từ trước (vòng 4). */
function sanKhau(boCanh, { NGUONG, soLuong = 2, nghi = async () => {}, mo, sauKhiLay, batDau = {}, ghiThem, truocKhiChay } = {}) {
  const mod = mo ?? { chayNhieuLuong, laySoTrang };
  const ids = Object.keys(boCanh).map(Number);
  const viec = ids.map((id) => ({ id, list_id: id, area: "a", region: "b", st: "t" }));
  const sk = {
    daMo: [], // các lần mở trang, theo thứ tự: { id, sauCo }
    ghi: [],  // các lần ghi kết quả: { id, status, dau } — dau = số dòng dấu đã in TRƯỚC lúc ghi
    co: { daBat: false, dongDung: 0, dong: [] }, // cờ đã bật? · số dòng DỪNG captcha đã in · mọi dòng có dấu máy đọc được
    denDung: boThu.taoDenDung?.() ?? { daDung: false, nghe: new Promise(() => {}), xinDung() {} }, // đèn dừng của lượt (vòng 4); mã vòng 3 chưa có → đèn giả không làm gì
    daXong: false, // vòng lặp đã kết thúc (được hay lỗi)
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
  console.log = (...a) => {
    const dong = a.map(String).join(" ");
    if (/S06_DUNG_(CAPTCHA|NGAY)=/.test(dong)) sk.co.dong.push(dong);
    if (dong.includes("S06_DUNG_CAPTCHA=")) { sk.co.daBat = true; sk.co.dongDung++; }
  };
  truocKhiChay?.(sk);
  // khởi động SAU khi sk đã có đủ — lời gọi sauKhiLay chạy đồng thoại ngay từ lượt lấy tin đầu
  sk.xong = mod.chayNhieuLuong({
    soLuong, NGUONG,
    conViec: () => sk.den.conViec && i < viec.length,
    layViec: () => { const v = viec[i++]; sauKhiLay?.(v, sk); return v; },
    laySo: (_idx, v, duocMo) => {
      if (!sk.trang.has(v.id)) sk.trang.set(v.id, new TrangGia({ ...boCanh[v.id], list_id: v.id }, (id) => sk.daMo.push({ id, sauCo: sk.co.daBat })));
      return mod.laySoTrang(sk.trang.get(v.id), v, duocMo);
    },
    khiCoKetQua: async (v, kq) => { sk.ghi.push({ id: v.id, status: kq.status, dau: sk.co.dong.length }); await ghiThem?.(v, kq, sk); },
    nghi,
    duocChay: () => sk.den.duocChay,
    denDung: sk.denDung, // vòng 4: test nhấn đèn như handler tín hiệu
  }).finally(() => { console.log = sk.logGoc; sk.daXong = true; });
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
    assert.deepEqual(d, { chanLienTiep: 0, dungCaptcha: false, dungNgay: true, dungTinHieu: false }, "403/429 là cờ riêng, không cần cờ captcha");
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
  assert.deepEqual(d, { chanLienTiep: 0, dungCaptcha: false, dungNgay: false, dungTinHieu: false });
  assert.equal(mod.maThoatLuot({ ...d, NGUONG: 2 }), 0, "không chặn gì → thoát 0");
  return sk;
}
test("0312-19 vòng 2 không chặn: hết hàng → mở đủ bốn tin (kể cả tin cuối), thoát 0; hết cửa sổ / hết việc từ đầu → không mở trang nào", { timeout: 20_000 }, async () => {
  await kbHetHang();
  const sk2 = sanKhau(boCanhCoSo(4), { NGUONG: 2, batDau: { duocChay: false } });
  assert.deepEqual(await sk2.xong, { chanLienTiep: 0, dungCaptcha: false, dungNgay: false, dungTinHieu: false }, "hết cửa sổ");
  const sk3 = sanKhau(boCanhCoSo(4), { NGUONG: 2, batDau: { conViec: false } });
  assert.deepEqual(await sk3.xong, { chanLienTiep: 0, dungCaptcha: false, dungNgay: false, dungTinHieu: false }, "hết việc");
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
    assert.deepEqual(d, { chanLienTiep: 0, dungCaptcha: false, dungNgay: false, dungTinHieu: false }, "không phải lỗi chặn");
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
const DOI_VONG1 = [ // vòng 1: không đèn dừng; điều kiện vòng, cờ dừng và mã thoát đều theo BỘ ĐẾM
  DOI_KHONG_DEN,
  [MOC_CON_TIEP, "const conTiep = () => conViec() && duocChay() && dung.chanLienTiep < NGUONG && !dung.dungNgay;"],
  DOI_CO_THEO_BO_DEM,
  DOI_MA_THEO_BO_DEM,
];
test("0312-19 vòng 2 bản hỏng = logic vòng 1 (b9a2c5aab) · ngưỡng 1: captcha ở A rồi B có số → hai luồng chạy tiếp, thoát 0", { timeout: 20_000 }, async () => {
  await chungMinhDoiVong2(DOI_VONG1, kb1);
});
test("0312-19 vòng 2 bản hỏng = logic vòng 1 (b9a2c5aab) · ngưỡng 2: hai captcha ở A rồi B có số → chạy tiếp, thoát 0", { timeout: 20_000 }, async () => {
  await chungMinhDoiVong2(DOI_VONG1, kb2);
});
test("0312-19 vòng 2 bản hỏng · cờ theo bộ đếm (không một chiều) và không nhấn đèn: tin có số của luồng kia tắt cờ → chạy tiếp", { timeout: 20_000 }, async () => {
  await chungMinhDoiVong2([DOI_KHONG_DEN, DOI_CO_THEO_BO_DEM], kb1);
});
test("0312-19 vòng 2 bản hỏng · chỉ mã thoát đọc bộ đếm: vòng dừng đúng nhưng lượt thoát 0", { timeout: 20_000 }, async () => {
  await chungMinhDoiVong2([DOI_MA_THEO_BO_DEM], kb1);
});
test("0312-19 vòng 2 bản hỏng · nghỉ TRƯỚC khi lấy tin mà không kiểm lại (và hàm mở trang không tự giữ luật): luồng đang nghỉ lúc cờ bật vẫn lấy tin kế", { timeout: 20_000 }, async () => {
  await chungMinhDoiVong2([
    ["    while (conTiep()) {\n      const v = layViec();", "    while (conTiep()) {\n      await nghi();\n      const v = layViec();"],
    ["  if (!duocMo()) return { status: KHONG_MO };", ""],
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

// ─── 0312-19 vòng 4 (MỞ LẠI lần ba, 03/12 17:31): số lớn lọt rào · dấu 403/429 · đèn dừng dùng chung · một chủ phần kết ───
// LL chấm e471e2809: --tran-tin 99999999999999999999 lọt rào bash (so số lỗi, cả hai phép so thành sai) và tới thẳng bộ thu;
// 403/429 không in dấu máy đọc được → bước ghi ném lỗi thì không còn dấu dừng ngày; nhận tín hiệu mà không dừng lấy tin.
const ngu = (ms) => new Promise((r) => setTimeout(r, ms));

// (5) --minutes không phải số thì từ chối; CHẶN ở bộ thu: --limit nhận nguyên số 20 chữ số lọt từ wrapper
function kiemK1(duongDan) {
  const env = { ...process.env };
  delete env.S06_TU_WRAPPER;
  delete env.S06_WEB_BASE; // mã vòng 3 dừng ở rào env (thoát 1) — không tới DB, không gọi nguồn
  const chay = (doi) => spawnSync(process.execPath, [duongDan, "--phase", "1", ...doi], { env, encoding: "utf8", timeout: 20_000 });
  for (const [doi, ten] of [
    [["--minutes", "abc"], "chữ"],
    [["--minutes", "99999999999999999999"], "số 20 chữ số"],
    [["--minutes", "1.5"], "thập phân"],
    [["--minutes"], "thiếu giá trị"],
    [["--limit", "99999999999999999999"], "trần tin 20 chữ số"],
    [["--limit", "abc"], "trần tin là chữ"],
  ]) {
    const r = chay(doi);
    assert.equal(r.status, 64, `${doi.join(" ")} (${ten}): mã thoát`);
    assert.match(r.stdout + r.stderr, /phải là số nguyên không âm/, `${ten}: nói rõ lý do`);
    assert.doesNotMatch(r.stdout + r.stderr, /chỉ chạy qua wrapper|thiếu env S06_WEB_BASE/, `${ten}: từ chối trước rào wrapper — trước mọi bước khác`);
  }
  // giá trị hợp lệ thì đi tiếp như cũ: đứng lại ở rào wrapper (test gọi thẳng, không có dấu của wrapper)
  const ok = chay(["--minutes", "5", "--limit", "25"]);
  assert.equal(ok.status, 1);
  assert.match(ok.stdout + ok.stderr, /chỉ chạy qua wrapper scripts\/thu-so-s06-run\.sh/);
}
test("0312-19 vòng 4 đối số: --minutes hay --limit là chữ, số 20 chữ số, thập phân, thiếu giá trị → thoát 64 TRƯỚC rào wrapper (chưa nối DB, chưa đụng trình duyệt); giá trị hợp lệ đi tiếp như cũ", { timeout: 60_000 }, () => {
  kiemK1(fileURLToPath(MA_NGUON));
});
test("0312-19 vòng 4 đối số-đỏ: bản đổi thẳng sang Number như vòng 3 → NaN lọt qua rào wrapper, số 20 chữ số lọt tới DB", { timeout: 60_000 }, async () => {
  await chungMinhDoiVong2([
    ['const MINUTES = soNguyenCoHopLe(flag("minutes", 30), "--minutes", 24 * 60);', 'const MINUTES = Number(flag("minutes", 30));'],
    ['const LIMIT = soNguyenCoHopLe(flag("limit", 0), "--limit", 1_000_000);', 'const LIMIT = Number(flag("limit", 0));'],
  ], async (_mo, ban) => kiemK1(ban));
});

// (1) 403/429 in dấu máy đọc được TRƯỚC bước ghi — bước ghi sau đó ném lỗi thì dấu vẫn có trong bản ghi
async function kbDauChan(mo, trangThai) {
  const sk = sanKhau(boCanhCoSo(12, { 1: { http: trangThai }, 2: GIU(2) }), {
    NGUONG: 2, mo,
    ghiThem: (v) => { if (v.id === 1) throw new Error("ghi state hỏng"); }, // bước ghi hỏng ngay sau khi vào sổ
  });
  try {
    await sk.choMo(2);   // A mở tin 1, B mở tin 2 — B đang dở
    await sk.taiXong(1); // A: bị chặn → in dấu TRƯỚC, rồi bước ghi ném lỗi
    await sk.taiXong(2); // B xong nốt tin đang dở
    const loi = await sk.xong.then(() => null, (e) => e);
    assert.equal(loi?.message, "ghi state hỏng", "lỗi của bước ghi vẫn ném ra cho main (lượt thoát 1, finally nạp + tắt Chrome)");
    assert.equal(sk.ghi[0].dau, 1, "dấu đã in TRƯỚC lúc bước ghi chạy");
    assert.match(sk.co.dong.join("\n"), new RegExp(`S06_DUNG_NGAY=${trangThai}\\b`), "dấu mang đúng mã");
    assert.deepEqual(dai(sk), [1, 2], "luồng kia chỉ xong tin đang dở, không mở tin mới");
  } finally { sk.don(); }
}
test("0312-19 vòng 4 403/429 in dấu máy đọc được TRƯỚC bước ghi: bước ghi ném lỗi ngay sau đó thì dấu vẫn có — wrapper vẫn ghi được dấu dừng ngày", { timeout: 20_000 }, async () => {
  await kbDauChan(undefined, 429);
  await kbDauChan(undefined, 403);
});
test("0312-19 vòng 4 403/429-đỏ: bản 403/429 không in dấu máy đọc được (như vòng 3) → bước ghi hỏng là mất dấu dừng ngày", { timeout: 20_000 }, async () => {
  await chungMinhDoiVong2([[MOC_DAU_NGAY, ""]], async (mo) => { await kbDauChan(mo, 429); await kbDauChan(mo, 403); });
});

// (3) nhận tín hiệu = nhấn đèn dừng ngay: không luồng nào mở tin mới; tin đang dở được làm nốt; thoát 130
async function kbTinHieuDangMo(mo) {
  const mod = modCua(mo);
  const sk = sanKhau(boCanhCoSo(12, { 1: GIU(1), 2: GIU(2), 3: GIU(3) }), { NGUONG: 2, mo });
  try {
    await sk.choMo(2);                    // A mở tin 1, B mở tin 2 — cả hai đang dở
    sk.denDung.xinDung?.("tin-hieu");     // tín hiệu INT/TERM tới: handler nhấn đèn NGAY
    await sk.taiXong(1);                  // A làm nốt tin đang dở
    await sk.taiXong(2);                  // B làm nốt tin đang dở
    let d = null;                         // đợi các luồng dừng hẳn — hoặc bắt gặp tin mới bị mở (tin 3 giữ lời hứa, không chờ nó)
    sk.xong.then((x) => { d = x; }, () => {});
    for (let k = 0; k < 200000 && d === null && sk.daMo.length < 3; k++) await Promise.resolve();
    assert.deepEqual(dai(sk), [1, 2], "không luồng nào mở tin mới sau tín hiệu");
    d = await sk.xong;
    assert.deepEqual(sk.ghi.map((g) => [g.id, g.status]), [[1, "co-so"], [2, "co-so"]], "tin đang dở được làm nốt và ghi");
    assert.equal(d.dungTinHieu, true, "lượt ghi nhận «dừng vì tín hiệu»");
    assert.equal(mod.maThoatLuot(d), 130, "thoát 130");
    assert.equal(sk.co.dongDung, 0, "tín hiệu không in dấu captcha");
  } finally { sk.don(); }
}
async function kbTinHieuDangNghi(mo) {
  const mod = modCua(mo);
  const sk = sanKhau(boCanhCoSo(12, { 1: GIU(1), 2: GIU(2) }), { NGUONG: 2, mo, nghi: () => new Promise((r) => sk.nghiCua.push(r)) });
  try {
    await sk.choMo(2);
    await sk.taiXong(1);
    await sk.choNghi(1);                  // A vào nghỉ
    await sk.taiXong(2);
    await sk.choNghi(2);                  // B cũng vào nghỉ
    sk.denDung.xinDung?.("tin-hieu");     // tín hiệu tới trong lúc CẢ HAI đang nghỉ
    const d = await Promise.race([sk.xong, ngu(300).then(() => "treo")]);
    assert.notEqual(d, "treo", "đèn bật thì luồng đang nghỉ kết thúc ngay, không đợi hết quãng nghỉ 8–15 s");
    assert.deepEqual(dai(sk), [1, 2], "nghỉ dứt thì không lấy tin kế");
    assert.equal(mod.maThoatLuot(d), 130, "thoát 130");
  } finally { sk.don(); }
}
async function kbTinHieuTuTruoc(mo) {
  const mod = modCua(mo);
  const sk = sanKhau(boCanhCoSo(6), { NGUONG: 2, mo, truocKhiChay: (s) => s.denDung.xinDung?.("tin-hieu") }); // tín hiệu tới trước cả vòng lặp
  try {
    const d = await sk.xong;
    assert.deepEqual(dai(sk), [], "đèn nhấn từ trước → không mở trang nào");
    assert.deepEqual(sk.ghi, [], "không ghi gì");
    assert.equal(mod.maThoatLuot(d), 130, "vẫn thoát 130 — tín hiệu tới sớm vẫn được nhớ");
  } finally { sk.don(); }
}
test("0312-19 vòng 4 tín hiệu: nhấn đèn ngay — hai luồng đang dở chỉ làm nốt tin ấy, không tin mới, thoát 130; đang nghỉ thì nghỉ dứt ngay; nhấn từ trước vòng lặp thì không mở trang nào", { timeout: 20_000 }, async () => {
  await kbTinHieuDangMo();
  await kbTinHieuDangNghi();
  await kbTinHieuTuTruoc();
});
test("0312-19 vòng 4 tín hiệu-đỏ: bản phép mở trang không nhìn đèn (vòng 3: nhận tín hiệu vẫn mở tin mới)", { timeout: 20_000 }, async () => {
  await chungMinhDoiVong2([DOI_KHONG_DEN], kbTinHieuDangMo);
  await chungMinhDoiVong2([DOI_KHONG_DEN], kbTinHieuTuTruoc);
});
test("0312-19 vòng 4 tín hiệu-đỏ: bản quãng nghỉ không nghe đèn → luồng đang nghỉ đợi hết quãng nghỉ", { timeout: 20_000 }, async () => {
  await chungMinhDoiVong2([["      await Promise.race([nghi(), denDung.nghe]);", "      await nghi();"]], kbTinHieuDangNghi);
});

// (3) một luồng ném lỗi cũng nhấn đèn — luồng kia không mở tin mới
async function kbLuongLoi(mo) {
  const sk = sanKhau(boCanhCoSo(12, { 1: GIU(1), 2: GIU(2), 3: GIU(3) }), {
    NGUONG: 2, mo,
    ghiThem: (v) => { if (v.id === 1) throw new Error("ghi state hỏng"); },
  });
  try {
    await sk.choMo(2);   // A mở tin 1, B mở tin 2
    await sk.taiXong(1); // A: bước ghi ném lỗi
    await sk.taiXong(2); // B làm nốt tin đang dở
    for (let k = 0; k < 200000 && sk.daMo.length < 3; k++) await Promise.resolve(); // để luồng chạy hết (không có gì phải chờ)
    assert.deepEqual(dai(sk), [1, 2], "một luồng ném lỗi thì luồng kia không mở tin mới");
    await assert.rejects(sk.xong, (e) => e?.message === "ghi state hỏng", "lỗi vẫn ném ra cho main");
  } finally { sk.don(); }
}
test("0312-19 vòng 4 một luồng ném lỗi: nhấn đèn dừng — luồng kia chỉ xong tin đang dở, lỗi vẫn ném ra cho main (finally nạp + tắt Chrome)", { timeout: 20_000 }, async () => { await kbLuongLoi(); });
test("0312-19 vòng 4 một luồng ném lỗi-đỏ: bản lỗi luồng không nhấn đèn → luồng kia mở tiếp tin mới", { timeout: 20_000 }, async () => {
  await chungMinhDoiVong2([['      denDung.xinDung("loi");\n      throw e;', "      throw e;"]], kbLuongLoi);
});

test("0312-19 vòng 4 maThoatLuot: bị chặn thắng tín hiệu; chỉ tín hiệu → 130; không gì → 0", () => {
  assert.equal(maThoatLuot({ chanLienTiep: 0, dungCaptcha: false, dungNgay: false, dungTinHieu: true }), 130, "dừng vì tín hiệu");
  assert.equal(maThoatLuot({ chanLienTiep: 0, dungCaptcha: true, dungNgay: false, dungTinHieu: true }), 2, "bị chặn mới là lý do đầu tiên — vẫn là 2 để wrapper ghi dấu dừng ngày");
  assert.equal(maThoatLuot({ chanLienTiep: 0, dungCaptcha: false, dungNgay: true, dungTinHieu: true }), 2);
  assert.equal(maThoatLuot({ chanLienTiep: 0, dungCaptcha: false, dungNgay: false, dungTinHieu: false }), 0);
});

// (3) handler tín hiệu: main là CHỦ DUY NHẤT của phần kết; handler nhấn đèn, đợi main, main treo quá hạn mới tự làm
async function kiemK5(mo) {
  assert.equal(typeof mo.lamKhiNhanTinHieu, "function", "phải có hàm xử lý tín hiệu tách ra được (export cho test)");
  const den = mo.taoDenDung();
  const thuTuc = [];
  const buoc = (ten, kq) => () => { thuTuc.push(ten); return kq; };
  // (a) main về đích trong hạn → handler KHÔNG nạp, KHÔNG tắt chùng
  let lucXinDung = -1;
  const a = await mo.lamKhiNhanTinHieu({
    xinDung: () => { lucXinDung = thuTuc.length; den.xinDung("tin-hieu"); },
    choVeDich: () => ngu(5).then(() => thuTuc.push("main về đích")),
    flush: buoc("handler nạp"), tatChrome: buoc("handler tắt"),
    hanCho: 200,
  });
  assert.equal(lucXinDung, 0, "nhấn đèn là việc đầu tiên, trước mọi await");
  assert.equal(den.daDung, true, "đèn của lượt được nhấn");
  assert.equal(a, null, "main đã tự kết thúc — handler không thoát thay");
  assert.deepEqual(thuTuc, ["main về đích"], "main là chủ phần kết: handler không nạp, không tắt chùng");
  // (b) main treo quá hạn → handler tự nạp rồi mới tắt, trả 130
  thuTuc.length = 0;
  const buocCham = (ten, xong) => async () => { thuTuc.push(ten); await ngu(5); thuTuc.push(xong); }; // 5 ms mới xong, tính từ lúc được gọi
  const b = await mo.lamKhiNhanTinHieu({
    xinDung: () => {}, choVeDich: () => new Promise(() => {}),
    flush: buocCham("handler nạp", "nạp xong"), tatChrome: buocCham("handler tắt", "tắt xong"),
    hanCho: 20,
  });
  assert.equal(b, 130);
  assert.deepEqual(thuTuc, ["handler nạp", "nạp xong", "handler tắt", "tắt xong"], "quá hạn thì tự làm, đúng thứ tự: nạp xong rồi mới tắt");
  // (c) bước treo hay ném lỗi không chặn bước kế; mỗi bước một hạn
  thuTuc.length = 0;
  const c = await mo.lamKhiNhanTinHieu({
    xinDung: () => {}, choVeDich: () => new Promise(() => {}), hanCho: 10, hanFlush: 10, hanTat: 10,
    flush: () => { thuTuc.push("handler nạp"); return new Promise(() => {}); },                       // treo
    tatChrome: () => { thuTuc.push("handler tắt"); return Promise.reject(new Error("tắt lỗi")); },       // ném lỗi (tạo lỗi lúc được gọi, không tạo sớm)
  });
  assert.equal(c, 130);
  assert.deepEqual(thuTuc, ["handler nạp", "handler tắt"], "bước treo hay ném lỗi không chặn bước kế");
}
test("0312-19 vòng 4 lamKhiNhanTinHieu: nhấn đèn trước mọi await; main về đích thì handler không nạp, không tắt chùng; main treo quá hạn thì tự nạp rồi tắt, trả 130; bước treo hay ném lỗi không chặn bước kế", { timeout: 20_000 }, async () => { await kiemK5(boThu); });
test("0312-19 vòng 4 lamKhiNhanTinHieu-đỏ: bản handler nạp chùng main / tắt Chrome trước khi nạp xong", { timeout: 20_000 }, async () => {
  await chungMinhDoiVong2([["  if (veDich) return null;", "  if (false) return null;"]], kiemK5); // main về đích mà handler vẫn tự nạp, tự tắt
  await chungMinhDoiVong2([["  await voiHan(flush, hanFlush);\n  await voiHan(tatChrome, hanTat);", "  await voiHan(tatChrome, hanTat);\n  await voiHan(flush, hanFlush);"]], kiemK5); // tắt Chrome trước, nạp sau
});

// nạp chạy MỘT lần: main và handler gọi chùng thì cùng đợi đúng một lượt — không nạp hai lần, không có bên đóng client giữa chừng
async function kiemK6(mo) {
  assert.equal(typeof mo.motLan, "function", "phải có bộ «chạy một lần» cho bước nạp");
  let soLan = 0;
  const cua = [];
  const chay = mo.motLan(() => { soLan++; return new Promise((r, j) => cua.push({ r, j })); });
  const p1 = chay();
  const p2 = chay(); // handler gọi chùng lúc main đang nạp
  assert.equal(soLan, 1, "hai lời gọi chùng → việc chạy MỘT lần");
  assert.equal(p1, p2, "hai bên cùng đợi đúng một lời hứa");
  cua[0].r("lượt 1");
  assert.deepEqual(await Promise.all([p1, p2]), ["lượt 1", "lượt 1"]);
  const p3 = chay();
  assert.equal(soLan, 2, "lượt xong thì lời gọi sau chạy lượt mới");
  cua[1].j(new Error("nạp lỗi"));
  await assert.rejects(p3, /nạp lỗi/, "lỗi của lượt vẫn tới bên gọi");
  const p4 = chay();
  assert.equal(soLan, 3, "lượt lỗi cũng tính là xong — lời gọi sau chạy lại, không kẹt");
  cua[2].r("lượt 3");
  assert.equal(await p4, "lượt 3");
}
test("0312-19 vòng 4 motLan: hai bên gọi chùng thì việc nạp chạy một lần, cùng đợi một lời hứa; xong hay lỗi thì lần sau chạy lượt mới", { timeout: 20_000 }, async () => { await kiemK6(boThu); });
test("0312-19 vòng 4 motLan-đỏ: bản không gộp lời gọi chùng → nạp hai lần", { timeout: 20_000 }, async () => {
  await chungMinhDoiVong2([["  return () => (dangChay ??= (async () => viec())().finally(() => { dangChay = null; }));", "  return () => (async () => viec())();"]], kiemK6);
});

// ─── 0512-2: chạy TỚI HẾT main() bằng bộ thu giả ───
// Lỗi thật (#667 → be9fc94cd, lượt 05/12 08:00): `const dungLuong` nằm trong khối try của main, còn dòng [nấc] và
// lệnh thoát đọc nó SAU khối finally → ReferenceError ở MỌI lượt thật, ngay sau khi nạp xong (thoát 1). Lọt vì mọi
// ca phía trên chỉ thử vòng lặp rời khỏi main. main() nay nhận một đối tượng «cổng»; ở đây mọi cổng là bản giả —
// DB, trình duyệt, tiến trình con, giờ ngủ, kill, lệnh thoát — không gì chạm máy thật ngoài thư mục tạm ở đầu tệp.
// importDir là bản THẬT: nó đọc đúng snapshot vừa ghi rồi gọi query trên client giả.
const DA_THOAT = new Error("đã gọi lệnh thoát (bản giả)");
DA_THOAT.daThoat = true;

/** Tab của main: MỘT tab dùng lại cho nhiều tin như bộ thu thật — mỗi lần goto lấy kịch bản của tin kế. */
class TabGia extends TrangGia {
  constructor(kichBan) { super(kichBan[0], () => {}); this.kichBan = kichBan; this.i = 0; this.daDong = false; }
  goto() { this.boCanh = this.kichBan[Math.min(this.i++, this.kichBan.length - 1)]; return super.goto(); }
  async close() { this.daDong = true; }
}

/** Chờ qua ranh giới GIÂY: id snapshot lấy tới giây, nên hai lần ghi cách nhau vài ms vẫn trùng id (lần sau ghi đè
 *  lên thư mục lần trước — log thật 05/12 08:00 là như vậy). Chờ vượt ranh giới thì hai lần ghi — nếu có — lộ thành
 *  hai thư mục trùng tin. Tối đa chờ 1,005 s. */
const sangGiayKe = () => new Promise((ok) => setTimeout(ok, 1005 - (Date.now() % 1000)));

/** Trình duyệt giả qua CDP: `lanChet` lần nối đầu ném lỗi (cổng chết → main phải spawn binary), lần sau nối được.
 *  `doiGiayKe`: lệnh đóng trình duyệt chờ qua ranh giới giây (giữa «flush cuối» và lệnh nạp cuối lượt). */
function cdpGia(kichBan, lanChet = 0, { doiGiayKe = false } = {}) {
  const tabs = [];
  let lan = 0;
  const browser = {
    daDong: false,
    contexts: () => [{ pages: () => tabs.slice(), newPage: async () => { const t = new TabGia(kichBan); tabs.push(t); return t; } }],
    newBrowserCDPSession: () => ({ send: async () => { const t = new TabGia(kichBan); tabs.push(t); }, detach: async () => {} }),
    close: async () => { browser.daDong = true; if (doiGiayKe) await sangGiayKe(); },
  };
  return { tabs, browser, chromium: { connectOverCDP: async () => { if (lan++ < lanChet) throw new Error("CDP chưa lên (bản giả)"); return browser; } } };
}

/** DB giả theo hợp đồng pg ({ rows }): trả hàng việc, ghi nhận đúng những gì importDir (bản thật) nạp vào, rồi trả
 *  số dòng stg có số cho khối đối chiếu state↔stg — số stg tính từ bản nạp, số state tính từ tệp state: hai đường độc lập. */
function dbGia(viec) {
  const db = { viec, soDaNap: new Set(), lenh: [], clientMo: 0, clientDong: 0 };
  class Client {
    constructor() { db.clientMo++; }
    async connect() {}
    async end() { db.clientDong++; }
    async query(text, values = []) {
      const t = String(text);
      db.lenh.push(t.trim().split("\n")[0]);
      if (t.includes("AS aid FROM stg_chotot_ads")) return { rows: [] };                              // tài khoản đã có số trong stg: không có
      if (t.includes("GROUP BY")) return { rows: db.viec };                                            // hàng việc
      if (t.includes("SELECT count(*) n FROM stg_chotot_ads")) return { rows: [{ n: String(db.soDaNap.size) }] }; // đối chiếu
      if (t.includes("INSERT INTO airbnb_snapshots")) return { rowCount: 1 };
      if (t.includes("UPDATE stg_chotot_ads SET seller")) {
        if (JSON.parse(values[1]).phone) db.soDaNap.add(String(values[0]));
        return { rowCount: 1 };
      }
      throw new Error(`DB giả không biết câu lệnh: ${t.slice(0, 70)}`);
    }
  }
  return { db, Client };
}

/** Lệnh ps, lsof, spawn của máy: cổng CDP do «pid 4242» nghe. `laCuaBoThu` = dòng lệnh pid ấy có profileDir của bộ
 *  thu hay không; `duongNghe` = binary mà `ps -o comm=` trả về (so với binary đã chọn — lệch thì thoát 6). */
function tienTrinhGia(profileDir, { laCuaBoThu = true, duongNghe } = {}) {
  const goi = [];
  const execFile = (cmd, args, opts, cb) => {
    const goiLai = typeof opts === "function" ? opts : cb;
    const a = Array.isArray(args) ? args : [];
    goi.push(`execFile ${cmd} ${a.join(" ")}`);
    if (cmd === "lsof") return goiLai(null, "4242\n");
    if (cmd === "ps" && a.includes("command=")) return goiLai(null, laCuaBoThu ? `/gia/Google Chrome --user-data-dir=${profileDir} --remote-debugging-port=9230` : "/usr/libexec/thing");
    if (cmd === "ps" && a.includes("comm=")) return goiLai(null, duongNghe);
    return goiLai(null, "Google Chrome giả 1.2.3"); // `<binary> --version`
  };
  return { goi, execFile, spawn: (cmd, args) => { goi.push(`spawn ${cmd} ${args[0]}`); return { pid: 4242, unref() {} }; } };
}

const STATE_TEST = process.env.S06_STATE_DIR; // thư mục tạm đã trỏ ở đầu tệp
const SNAP_TEST = process.env.S06_SNAP_ROOT;
const tinGia = (list_id, de = {}) => ({ account_id: 80000 + (list_id % 1000), so_tin: 1, list_id1: list_id, list_id2: null, area: "Cầu Giấy", region: "hanoi", st: "u", ...de });

/** Chạy main() TỚI HẾT với một bộ giả (mặc định là module thật; bản đột biến truyền vào `mod`). `kichBan`: kịch bản
 *  trang cho từng tin theo thứ tự hàng việc. Trả: chữ ra màn hình, mã thoát đã gọi, lỗi (nếu main ném), DB giả,
 *  các lệnh tiến trình con, các lần kill. */
async function chayMain(kichBan, { lanChet = 0, laCuaBoThu = true, duongNghe = boThu.chonBinary({}), coDauWrapper = true, doiGiayKe = false, mod = boThu } = {}) {
  rmSync(STATE_TEST, { recursive: true, force: true });
  rmSync(SNAP_TEST, { recursive: true, force: true });
  const { db, Client } = dbGia(kichBan.map((k) => tinGia(k.list_id)));
  const cdp = cdpGia(kichBan, lanChet, { doiGiayKe });
  const tp = tienTrinhGia(boThu.duongProfile(STATE_TEST), { laCuaBoThu, duongNghe });
  const kill = []; const thoatMa = []; const dong = [];
  const logGoc = console.log; const loiGoc = console.error;
  console.log = (...a) => { dong.push(a.map(String).join(" ")); };
  console.error = (...a) => { dong.push(a.map(String).join(" ")); };
  const dauGoc = process.env.S06_TU_WRAPPER;
  if (coDauWrapper) process.env.S06_TU_WRAPPER = "1"; else delete process.env.S06_TU_WRAPPER;
  let loi = null;
  try {
    await mod.main({
      pg: { Client }, chromium: () => cdp.chromium, spawn: tp.spawn, execFile: tp.execFile,
      sleep: async () => {}, // quãng nghỉ 8–15 s giữa hai tin: không chờ thật
      kill: (pid, sig) => { kill.push(`${pid}:${String(sig)}`); if (sig === 0) throw new Error("ESRCH: đã chết (bản giả)"); },
      thoat: (ma) => { thoatMa.push(ma); throw DA_THOAT; },
    }).catch((e) => { if (e !== DA_THOAT) loi = e; });
  } finally {
    console.log = logGoc; console.error = loiGoc;
    if (dauGoc === undefined) delete process.env.S06_TU_WRAPPER; else process.env.S06_TU_WRAPPER = dauGoc;
  }
  if (process.env.S06_TEST_DEBUG) console.error(`[chayMain] màn hình:\n${dong.join("\n")}\n[chayMain] DB: ${db.lenh.join(" | ")}\n[chayMain] tiến trình: ${tp.goi.join(" | ")} · kill: ${kill.join(",")} · thoát: ${JSON.stringify(thoatMa)} · lỗi: ${loi}`);
  return { dong, thoatMa, loi, db, cdp, goi: tp.goi, kill };
}
const nacCua = (dong) => JSON.parse(dong.find((d) => d.startsWith("[nấc] ")).slice("[nấc] ".length));

test("0512-2 main() chạy tới hết · lượt lành: hai tin có số → ghi snapshot, nạp, dòng [nấc] với chan_lien_tiep 0, đối chiếu state↔stg lệch 0, thoát 0", { timeout: 20_000 }, async () => {
  const r = await chayMain([
    { list_id: 9000000001, dienThoai: sdt(1), tuDong: true },
    { list_id: 9000000002, dienThoai: sdt(2), tuDong: true },
  ]);
  assert.equal(r.loi, null, `main() không được ném lỗi: ${r.loi?.stack ?? ""}`);
  assert.deepEqual(r.thoatMa, [0], "lượt lành gọi lệnh thoát ĐÚNG MỘT lần với mã 0, ở cuối main");
  const nac = nacCua(r.dong); // ← #667 sập ReferenceError ngay trước dòng này
  assert.equal(nac.tin_thu, 2);
  assert.equal(nac.co_so_luot, 2);
  assert.deepEqual(nac.errors, {});
  assert.equal(nac.chan_lien_tiep, 0, "kết quả của lượt (ngoài khối try) đọc được ở dòng [nấc]");
  assert.ok(r.dong.some((d) => /^trình duyệt: chrome · Google Chrome giả/.test(d)), "qua bước so trình đang nghe cổng CDP");
  assert.ok(r.dong.includes("nối theo PID cổng CDP 4242 (đã xác minh profileDir)"), "nối instance sống, xác minh PID rồi mới dùng");
  assert.equal(r.db.soDaNap.size, 2, "importDir (bản thật) nạp đủ hai số vào DB giả");
  assert.ok(r.db.lenh.some((l) => l.startsWith("INSERT INTO airbnb_snapshots")), "ghi dòng snapshot");
  const st = JSON.parse(readFileSync(join(STATE_TEST, "state.json"), "utf8"));
  assert.equal(Object.values(st.da_thu).filter((x) => x.phone).length, 2, "tệp state có hai số");
  const snap = readdirSync(join(SNAP_TEST, "vn"));
  assert.ok(snap.length >= 1 && existsSync(join(SNAP_TEST, "vn", snap[0], "manifest.json")), "snapshot v5 có manifest");
  assert.equal(r.dong.find((d) => d.startsWith("[đối chiếu]")), "[đối chiếu] state 2 số · stg 2 số · lệch 0", "khối đối chiếu state↔stg chạy được và khớp");
  assert.ok(r.dong.indexOf(r.dong.find((d) => d.startsWith("[nấc]"))) > r.dong.findIndex((d) => d.startsWith("✅")), "[nấc] in SAU khi nạp xong");
  assert.equal(r.cdp.browser.daDong, true, "ngắt nối trình duyệt");
  assert.ok(r.cdp.tabs.length === 1 && r.cdp.tabs[0].daDong && r.cdp.tabs[0].gotoDaGoi === 2, "một tab, dùng cho hai tin rồi đóng");
  assert.deepEqual(r.kill, ["4242:SIGTERM", "4242:0", "4242:SIGKILL", "4242:0"], "tắt Chrome của bộ thu: TERM, dò, KILL, dò");
  assert.equal(readFileSync(join(STATE_TEST, "chrome-pid"), "utf8"), "", "tệp PID được xoá sau khi tắt Chrome");
});

// ─── 0512-4: mỗi batch ghi raw ĐÚNG MỘT lần, nạp ĐÚNG MỘT lần ───
// Lỗi có từ 02/11 (báo zt-0512-1): «flush cuối» ghi snapshot mà không rút batch, rồi lệnh nạp cuối lượt thấy batch
// còn đầy → ghi thêm một bản nữa rồi mới nạp. Lượt thật 05/12 08:00: «flush cuối 25», «flush», hai dòng manifest ok,
// hai lần nạp 25 ads. Ca này viết TRƯỚC khi sửa (đỏ trên mã cũ), rồi sửa mới xanh. Trình duyệt giả chờ qua ranh giới
// giây trước lệnh nạp cuối lượt để hai lần ghi (nếu có) lộ thành hai thư mục, không che nhau.
test("0512-4 main() chạy tới hết · lượt lành: batch cuối lượt ghi raw đúng MỘT lần, MỘT manifest, nạp đúng MỘT lần (mỗi tin một UPDATE)", { timeout: 20_000 }, async () => {
  const r = await chayMain([
    { list_id: 9000000001, dienThoai: sdt(1), tuDong: true },
    { list_id: 9000000002, dienThoai: sdt(2), tuDong: true },
  ], { doiGiayKe: true });
  assert.equal(r.loi, null, `main() không được ném lỗi: ${r.loi?.stack ?? ""}`);
  assert.deepEqual(r.thoatMa, [0]);
  const goc = join(SNAP_TEST, "vn");
  const snap = readdirSync(goc);
  assert.equal(snap.length, 1, `hai tin còn sót = MỘT batch → đúng MỘT bản ghi raw trên đĩa (được ${snap.length} thư mục)`);
  const tep = readdirSync(join(goc, snap[0])).filter((f) => !f.startsWith("."));
  assert.equal(tep.filter((f) => f.startsWith("manifest")).length, 1, "đúng MỘT manifest");
  const items = tep.filter((f) => f.startsWith("items-"));
  assert.equal(items.length, 1, "đúng MỘT tệp items");
  assert.equal(JSON.parse(gunzipSync(readFileSync(join(goc, snap[0], items[0])))).length, 2, "batch hai tin nằm trọn trong một tệp");
  assert.equal(r.dong.filter((d) => d.startsWith("flush cuối")).length, 1, "một lần «flush cuối»");
  assert.equal(r.dong.filter((d) => d.startsWith("flush ") && !d.startsWith("flush cuối")).length, 0, "lệnh nạp cuối lượt KHÔNG ghi lại lần hai");
  assert.equal(r.dong.filter((d) => d.startsWith("manifest ok")).length, 1, "importDir (bản thật) đọc manifest đúng MỘT lần");
  assert.equal(r.db.lenh.filter((l) => l.startsWith("INSERT INTO airbnb_snapshots")).length, 1, "ghi dòng snapshot đúng MỘT lần");
  assert.equal(r.db.lenh.filter((l) => l.startsWith("UPDATE stg_")).length, 2, "hai tin, mỗi tin được nạp đúng MỘT lần");
  assert.equal(r.db.soDaNap.size, 2);
  assert.equal(r.dong.find((d) => d.startsWith("[đối chiếu]")), "[đối chiếu] state 2 số · stg 2 số · lệch 0");
});

test("0512-2 main() chạy tới hết · cổng CDP chết lần đầu, rồi hai captcha liền → spawn Chrome, dừng ở đúng ngưỡng, [nấc] với chan_lien_tiep 2, thoát 2", { timeout: 20_000 }, async () => {
  const r = await chayMain([
    { list_id: 9000000011, captcha: true, tuDong: true },
    { list_id: 9000000012, captcha: true, tuDong: true },
    { list_id: 9000000013, dienThoai: sdt(13), tuDong: true },
  ], { lanChet: 1 });
  assert.equal(r.loi, null, `main() không được ném lỗi: ${r.loi?.stack ?? ""}`);
  assert.deepEqual(r.thoatMa, [2], "bị chặn → thoát 2, vẫn gọi ở cuối main");
  assert.ok(r.goi.some((g) => g.startsWith("spawn ")), "cổng chết → main spawn binary rồi mới nối được");
  const nac = nacCua(r.dong);
  assert.equal(nac.tin_thu, 2, "dừng ở đúng tin thứ hai — tin thứ ba không mở");
  assert.deepEqual(nac.errors, { "chan-captcha": 2 });
  assert.equal(nac.chan_lien_tiep, 2);
  assert.ok(r.dong.some((d) => d.includes("S06_DUNG_CAPTCHA=2")), "in dấu máy đọc được cho wrapper");
  assert.equal(r.cdp.tabs[0].gotoDaGoi, 2, "không mở tin sau khi đạt ngưỡng");
  assert.equal(r.db.soDaNap.size, 0);
  assert.equal(r.dong.find((d) => d.startsWith("[đối chiếu]")), "[đối chiếu] state 0 số · stg 0 số · lệch 0");
});

test("0512-2 main() các lối ra sớm: thiếu dấu wrapper → thoát 1, chưa nối DB; Chrome lạ trên cổng CDP → thoát 1; trình đang nghe lệch binary → đóng DB, thoát 6", { timeout: 20_000 }, async () => {
  const a = await chayMain([], { coDauWrapper: false });
  assert.equal(a.loi, null); assert.deepEqual(a.thoatMa, [1]);
  assert.equal(a.db.clientMo, 0, "dừng ở rào: chưa tạo client DB nào");
  assert.ok(a.dong.some((d) => d.includes("chỉ chạy qua wrapper")));
  const b = await chayMain([], { laCuaBoThu: false });
  assert.equal(b.loi, null); assert.deepEqual(b.thoatMa, [1]);
  assert.ok(b.dong.some((d) => d.includes("KHÔNG phải của bộ thu")), "không chạy trên Chrome lạ");
  assert.equal(b.cdp.tabs.length, 0, "chưa tạo tab nào");
  const c = await chayMain([], { duongNghe: "/gia/TrinhKhac.app/Contents/MacOS/TrinhKhac" });
  assert.equal(c.loi, null); assert.deepEqual(c.thoatMa, [6]);
  assert.ok(c.dong.some((d) => d.includes("trình duyệt lệch")));
  assert.equal(c.db.clientDong, 1, "lệch trình → đóng DB rồi mới thoát 6");
  assert.equal(c.kill.length, 0, "trình không phải của mình: không kill");
});

test("0512-2 tiến trình thật: `--minutes 0` với DB giả chạy qua main() tới lệnh thoát 0 THẬT (cổng mặc định, không có bản giả nào của test)", { timeout: 20_000 }, () => {
  // nạp bản giả vào đúng module pg của script (cùng một đối tượng trong tiến trình con) — qua --import dạng data:, không thêm tệp
  const boNap = `import { createRequire } from "node:module"; const pg = createRequire(${JSON.stringify(fileURLToPath(MA_NGUON))})("pg"); pg.Client = class { async connect() {} async query() { return { rows: [] }; } async end() {} };`;
  const r = spawnSync(process.execPath, ["--import", `data:text/javascript,${encodeURIComponent(boNap)}`, fileURLToPath(MA_NGUON), "--minutes", "0"], { env: { ...process.env, S06_TU_WRAPPER: "1" }, encoding: "utf8", timeout: 20_000 });
  assert.equal(r.status, 0, `thoát ${r.status} — chữ ra: ${(r.stdout + r.stderr).slice(-400)}`);
  assert.match(r.stdout + r.stderr, /\[đo\] việc pha 1 còn lại: 0/);
  assert.doesNotMatch(r.stdout + r.stderr, /trình duyệt: |connectOverCDP/, "--minutes 0 không đụng trình duyệt");
});

// 0512-2 tĩnh: kết quả của lượt khai NGOÀI try của main; [nấc] và lệnh thoát đọc nó sau khối finally
function kiemTinh0512(ma) {
  const iKhai = ma.indexOf("let dungLuong = null;");
  const iTry = ma.indexOf("try { // 0311-3 vòng 3 (b) + vòng 4: try bọc tạo tab + vòng lặp, finally dùng biến ngoài");
  const iNac = ma.indexOf("chan_lien_tiep: dungLuong.chanLienTiep");
  const iThoat = ma.indexOf("cong.thoat(maThoatLuot(dungLuong));");
  assert.ok(iKhai > 0, "main khai kết quả của lượt bằng let");
  assert.ok(iKhai < iTry && iTry < iNac && iNac < iThoat, "khai TRƯỚC try; dòng [nấc] và lệnh thoát (sau finally) đọc được nó");
  assert.doesNotMatch(ma, /const dungLuong/, "không còn khai const trong khối try — lỗi #667");
  assert.match(ma, /export async function main\(cong = CONG_THAT\) \{/, "main nhận cổng, mặc định là bản thật");
  assert.match(ma, /thoat: \(ma\) => process\.exit\(ma\),/, "cổng mặc định thoát thật");
}
test("0512-2 tĩnh: kết quả của lượt khai NGOÀI try của main; main nhận cổng với bản thật làm mặc định", () => {
  kiemTinh0512(readFileSync(MA_NGUON, "utf8"));
});

test("0512-2 CA ĐỎ: bản để kết quả của lượt trong khối try như #667 → main() ném ReferenceError trước dòng [nấc], không gọi lệnh thoát", { timeout: 20_000 }, async () => {
  await banChep0319([["  let dungLuong = null;", "  // bản hỏng (#667): không khai ngoài try"], ["  dungLuong = await chayNhieuLuong({", "  const dungLuong = await chayNhieuLuong({"]], async (mo) => {
    const r = await chayMain([{ list_id: 9000000001, dienThoai: sdt(1), tuDong: true }], { mod: mo });
    assert.equal(r.loi?.name, "ReferenceError", `phải ném ReferenceError như lượt 05/12 08:03 (được: ${r.loi})`);
    assert.match(r.loi.message, /dungLuong/);
    assert.deepEqual(r.thoatMa, [], "sập trước lệnh thoát — ngoài đời thật là main().catch → thoát 1");
    assert.equal(r.dong.some((d) => d.startsWith("[nấc]")), false, "không có dòng [nấc]");
    assert.equal(r.db.soDaNap.size, 1, "số đã thu vẫn được nạp TRƯỚC khi sập — đúng như lần thật: mất [nấc]/[đối chiếu], không mất số");
  });
});

// ─── 0512-10: state và bản thu của bộ thu số ở MỘT gốc cố định ngoài mọi checkout ───
// Trước đây hai đường này suy từ ROOT của checkout gọi: lượt chạy tay từ worktree khác (02/11–01/12) và lượt lịch
// từ checkout chính (từ 03/12) dùng hai state, hai kho bản thu khác nhau — 15.194 mục cũ nằm ở worktree kia, lượt
// lịch khởi lại với state gần trống. Nay mặc định là MỘT đường tuyệt đối cố định dưới HOME, không phụ thuộc chỗ
// đặt script; S06_GOC đè cả gốc, S06_STATE_DIR / S06_SNAP_ROOT vẫn đè từng đường (test, itest).
test("0512-10 gocThuSo: mặc định là một gốc tuyệt đối cố định dưới HOME; S06_GOC đè cả gốc; S06_STATE_DIR và S06_SNAP_ROOT đè từng đường; đường tương đối bị từ chối", () => {
  const macDinh = { GOC: "/nha/thu/.oneinvest/thu-so-s06", STATE_DIR: "/nha/thu/.oneinvest/thu-so-s06", SNAP_ROOT: "/nha/thu/.oneinvest/thu-so-s06/seller-v5" };
  assert.deepEqual(boThu.gocThuSo({}, "/nha/thu"), macDinh, "không env → gốc cố định dưới HOME, không theo checkout");
  assert.deepEqual(boThu.gocThuSo({ S06_GOC: "/kho/rieng" }, "/nha/thu"), { GOC: "/kho/rieng", STATE_DIR: "/kho/rieng", SNAP_ROOT: "/kho/rieng/seller-v5" });
  assert.deepEqual(boThu.gocThuSo({ S06_STATE_DIR: "/a/state", S06_SNAP_ROOT: "/a/snap" }, "/nha/thu"), { ...macDinh, STATE_DIR: "/a/state", SNAP_ROOT: "/a/snap" }, "hai biến cũ vẫn đè từng đường — itest và bộ thử giữ nguyên");
  assert.throws(() => boThu.gocThuSo({ S06_GOC: "state/thu-so-s06" }, "/nha/thu"), /tuyệt đối/, "đường tương đối sẽ lại phụ thuộc cwd — từ chối");
  assert.throws(() => boThu.gocThuSo({ S06_STATE_DIR: "state/x" }, "/nha/thu"), /tuyệt đối/);
});

test("0512-10 tĩnh: bộ thu không còn suy state hay bản thu từ ROOT của checkout", () => {
  const ma = readFileSync(MA_NGUON, "utf8");
  assert.doesNotMatch(ma, /join\(ROOT, "state"/, "state và bản thu không còn theo checkout gọi");
  assert.match(ma, /const \{ STATE_DIR, SNAP_ROOT \} = gocThuSo\(\);/, "hai đường lấy từ hàm gốc cố định");
});

test("0512-10 tiến trình thật: hai «checkout» khác nhau gọi bộ thu → cùng đọc state ở gốc cố định dưới HOME, không phụ thuộc chỗ đặt script", { timeout: 30_000 }, () => {
  const nha = mkdtempSync(join(tmpdir(), "s06-nha-"));
  const wt2 = mkdtempSync(join(tmpdir(), "s06-wt2-"));
  try {
    const goc = join(nha, ".oneinvest", "thu-so-s06");
    mkdirSync(goc, { recursive: true });
    writeFileSync(join(goc, "state.json"), JSON.stringify({ da_thu: { 9000000001: { phone: null, status: "x", at: 1 }, 9000000002: { phone: null, status: "x", at: 1 } } }));
    // «checkout thứ hai»: tệp bộ thu được CHÉP sang một thư mục khác (tệp thật — nối mềm thì khối vào chính không
    // nhận ra module chính và main() không chạy), mọi mục còn lại của thư mục pipeline nối mềm sang
    const thuc = dirname(fileURLToPath(MA_NGUON));
    const tenThu = basename(fileURLToPath(MA_NGUON));
    mkdirSync(join(wt2, "pipeline"));
    for (const ten of readdirSync(thuc)) {
      if (ten === tenThu) copyFileSync(join(thuc, ten), join(wt2, "pipeline", ten));
      else symlinkSync(join(thuc, ten), join(wt2, "pipeline", ten));
    }
    assert.notEqual(dirname(join(wt2, "pipeline", tenThu)), thuc, "hai chỗ đặt script thật sự khác nhau");
    const env = { ...process.env, HOME: nha, S06_TU_WRAPPER: "1", S06_WEB_BASE: "https://gia-thu-so.invalid" };
    for (const k of ["S06_STATE_DIR", "S06_SNAP_ROOT", "S06_GOC"]) delete env[k]; // buộc đường mặc định
    const boNap = `import { createRequire } from "node:module"; const pg = createRequire(${JSON.stringify(fileURLToPath(MA_NGUON))})("pg"); pg.Client = class { async connect() {} async query() { return { rows: [] }; } async end() {} };`;
    const chayTu = (tep) => {
      const r = spawnSync(process.execPath, ["--import", `data:text/javascript,${encodeURIComponent(boNap)}`, tep, "--minutes", "0"], { env, encoding: "utf8", timeout: 20_000 });
      return { ma: r.status, ra: r.stdout + r.stderr };
    };
    const a = chayTu(join(thuc, tenThu));
    const b = chayTu(join(wt2, "pipeline", tenThu));
    for (const [ten, r] of [["thư mục thật", a], ["checkout thứ hai", b]]) {
      assert.equal(r.ma, 0, `${ten}: thoát 0 — chữ ra: ${r.ra.slice(-300)}`);
      assert.match(r.ra, /việc cần thu: 0 \(đã có state: 2\)/, `${ten}: đọc đúng state ở gốc cố định (2 mục)`);
      assert.ok(r.ra.includes(`state: ${goc} · bản thu: ${join(goc, "seller-v5")}`), `${ten}: in đúng hai đường của gốc cố định — chữ ra: ${r.ra.slice(-300)}`);
    }
    assert.equal(existsSync(join(wt2, "state")), false, "checkout thứ hai không tự tạo state riêng");
  } finally {
    rmSync(nha, { recursive: true, force: true });
    rmSync(wt2, { recursive: true, force: true });
  }
});
