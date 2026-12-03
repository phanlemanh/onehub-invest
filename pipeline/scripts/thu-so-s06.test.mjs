import test from "node:test"; import assert from "node:assert/strict";
import { buocChanLienTiep, canDungNgay, chonBinary, chonTinChuaHetHan, duongProfile, laChromeBoThuCuaLenh, nguongCaptcha, soTrinhDuyetCdp, truyViec, tuoiTinToiDa } from "../thu-so-s06.mjs";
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
    assert.ok(moi.includes(tim), `mốc đột biến phải còn trong mã: ${tim.slice(0, 50)}`);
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

test("0312-19 tĩnh: vòng lượt và mã thoát theo NGUONG; đúng một dấu S06_DUNG_CAPTCHA cho wrapper; ngưỡng 5 đã bỏ", () => {
  const ma = readFileSync(MA_NGUON, "utf8");
  assert.match(ma, /const NGUONG = nguongCaptcha\(\);/);
  assert.match(ma, /chanLienTiep < NGUONG && !dungNgay403429\)/, "vòng lượt theo ngưỡng mới");
  assert.match(ma, /process\.exit\(chanLienTiep >= NGUONG \|\| dungNgay403429 \? 2 : 0\)/, "đạt ngưỡng → thoát 2");
  assert.match(ma, /const buoc = buocChanLienTiep\(kq\.status, chanLienTiep, NGUONG\);/, "đếm qua hàm thuần");
  assert.doesNotMatch(ma, /chanLienTiep [<>]=? 5\b/, "không còn ngưỡng 5 viết tay");
  assert.equal((ma.match(/S06_DUNG_CAPTCHA=/g) ?? []).length, 1, "đúng một dấu máy đọc được");
  assert.match(ma, /S06_DUNG_CAPTCHA=\$\{NGUONG\}/);
});

test("0312-19 tĩnh-đỏ: bản về ngưỡng 5 ở vòng lượt → ca tĩnh phải đỏ", async () => {
  const moc = "Date.now() < deadline && chanLienTiep < NGUONG && !dungNgay403429) {";
  await banChep0319([[moc, "Date.now() < deadline && chanLienTiep < 5 && !dungNgay403429) {"]], async (_mo, ban) => {
    const ma = readFileSync(ban, "utf8");
    assert.doesNotMatch(ma, /chanLienTiep < NGUONG && !dungNgay403429\)/, "bản hỏng không còn theo NGUONG — ca tĩnh phía trên phải đỏ khi áp");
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
