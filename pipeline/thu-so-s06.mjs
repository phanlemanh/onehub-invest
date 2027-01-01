// thu-so-s06.mjs — thu SĐT người bán S06 (claudedp-3010-7, phạm vi mới 02/11:
// Mạnh bỏ trần — mọi tin thu được kèm SĐT +84 và danh tính; không đăng nhập,
// không tài khoản thu mới, tin phone_hidden không lấy, không nhắn người bán).
// ZC40 (s06-thu-so-hong-phai-bao) thêm HAI MÃ THOÁT MỚI: 7 = lượt hỏng theo luật
// (ba tin lỗi trang liền nhau, hay quá nửa số tin ĐÃ MỞ lỗi trang) — vẫn nạp số
// đã lấy, tệp bọc KHÔNG ghi dấu dừng ngày; 4 = nạp số vào DB hỏng — bản thu nằm
// chờ trong sổ cho-nap.json, lượt sau nạp bù trước khi mở trang.
//
// Cách: mở trang tin trên web S06 (URL dựng từ area/region — server redirect
// về đúng trang theo list_id), bấm «hiện số», đọc SĐT từ liên kết tel:,
// chuẩn hoá +84, ghi RawItem v5 (seller) vào snapshot NGOÀI đường quét
// (seller-v5 dưới gốc cố định, xem gocThuSo) — bu-seller-v5.mjs đối chiếu +
// bù. Nạp cuối lượt bằng importer NHÁNH.
// Tên miền web đọc từ env S06_WEB_BASE (tầng A — không hardcode, không log).
// 03/11 claudedp-0311-3: MẠNH BỎ PHA 2 — chỉ còn pha 1, mỗi tài khoản đúng
// một lần (không gọi lại tài khoản đã có số); không lấy mẫu mặc định (72/72
// đã đo «một tài khoản một số» 100%).
//
// Dùng (claudedp-0312-19): lượt thật CHỈ qua wrapper ../scripts/thu-so-s06-run.sh — wrapper đặt dấu
//   S06_TU_WRAPPER=1; gọi thẳng node với --minutes > 0 mà thiếu dấu → thoát 1, không mở trình duyệt.
//     node thu-so-s06.mjs --minutes 0                       đo số việc rồi thoát (không cần wrapper)
//     bash scripts/thu-so-s06-run.sh [--tran-tin N] [--nguong-captcha K]
// Dừng an toàn: lỗi chặn liên tiếp (captcha/nút không ra số/lỗi trang/timeout) đạt ngưỡng
// S06_NGUONG_CAPTCHA — mặc định 2, tối đa 2 (hạ từ 5, claudedp-0312-19) → thoát 2; 403/429
// dừng ngay từ lần đầu. MỞ LẠI 03/12: đạt ngưỡng là CỜ DỪNG MỘT CHIỀU của cả lượt — tin lành của
// luồng kia không gỡ được; mọi luồng kiểm cờ trước mỗi tin; mã thoát đọc cờ (chayNhieuLuong).
// MỞ LẠI lần ba 03/12: 403/429 cũng in dấu máy đọc được (S06_DUNG_NGAY=) TRƯỚC bước ghi; nhận INT/TERM
// là nhấn đèn dừng ngay (không tin mới trong lúc nạp); một luồng ném lỗi cũng nhấn đèn; --minutes, --limit
// không phải số nguyên thì từ chối (thoát 64). Phần kết của lượt (nạp → tắt Chrome) có MỘT chủ là main:
// handler tín hiệu chỉ nhấn đèn rồi đợi main về đích, main treo quá hạn mới tự làm (lamKhiNhanTinHieu).
import { readFile, writeFile, mkdir, readdir, rm } from "node:fs/promises";
import { existsSync, realpathSync } from "node:fs";
import { createHash, randomUUID } from "node:crypto";
import { gzipSync } from "node:zlib";
import { join, dirname, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { setTimeout as sleep } from "node:timers/promises";
import { spawn, execFile } from "node:child_process";
import { homedir } from "node:os";
import pg from "pg";
import { importDir } from "./import-chotot.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
let _tatChrome = null; // 0211-14 (3a): handler tín hiệu gọi được — Chrome không ở lại khi Ctrl-C
let _flushTruocThoat = null; // 0311-3 MỞ LẠI (3): tín hiệu/lỗi cũng flush + nạp trước khi thoát
let _denDung = null; // 0312-19 vòng 4: đèn dừng của lượt — handler tín hiệu nhấn ngay, trước mọi việc
let _veDichXong = () => {}; // 0312-19 vòng 4: main gọi ngay trước khi thoát
const _veDich = new Promise((r) => { _veDichXong = r; }); // 0312-19 vòng 4: «main đã chạy xong phần kết» — handler tín hiệu CHỈ đợi, không nạp chùng
/** 0512-2: cổng ra ngoài của main() — DB, trình duyệt, tiến trình con, giờ ngủ, kill, lệnh thoát. Lượt thật dùng
 *  bản thật (mặc định); tệp test truyền bản giả để chạy TỚI HẾT main(). Trước đây không có ca nào chạy hết main()
 *  nên lỗi phạm vi của `dungLuong` (khai trong khối try, đọc sau khối) lọt tới main: MỌI lượt thật sập ngay sau
 *  khi nạp xong (05/12 08:03, thoát 1). `chromium` là hàm lấy lần đầu — không nạp playwright-core khi --minutes 0. */
const CONG_THAT = Object.freeze({
  pg,
  chromium: () => createRequire(join(ROOT, "collector", "package.json"))("playwright-core").chromium,
  spawn: (...args) => spawn(...args),
  execFile: (...args) => execFile(...args),
  sleep,
  kill: (pid, sig) => process.kill(pid, sig),
  thoat: (ma) => process.exit(ma),
});
// vòng 4 e2e: cho test chạy state riêng (env) — không đụng state thật
/** 0512-10: gốc cố định của bộ thu số — state (state.json, profile trình duyệt, pid) và kho bản thu nằm ở MỘT đường
 *  tuyệt đối cố định dưới HOME, NGOÀI mọi checkout. Trước đây hai đường này suy từ ROOT của checkout gọi: lượt chạy
 *  tay từ worktree khác (02/11–01/12) và lượt lịch từ checkout chính (từ 03/12) dùng hai state, hai kho bản thu —
 *  15.194 mục cũ nằm ở worktree kia, lượt lịch khởi lại với state gần trống. `S06_GOC` đè cả gốc; `S06_STATE_DIR` /
 *  `S06_SNAP_ROOT` vẫn đè từng đường (test, itest) — mọi đường phải tuyệt đối, kẻo lại phụ thuộc cwd.
 *  Khoá lượt của wrapper (khoa-luot) và bước bù bu-seller-v5.mjs chưa theo gốc này. */
export function gocThuSo(env = process.env, nha = homedir()) {
  const goc = env.S06_GOC ?? join(nha, ".oneinvest", "thu-so-s06");
  const tuyetDoi = (ten, giaTri) => {
    if (!isAbsolute(giaTri)) throw new Error(`${ten} phải là đường tuyệt đối (được: ${giaTri})`);
    return giaTri;
  };
  return {
    GOC: tuyetDoi("S06_GOC", goc),
    STATE_DIR: tuyetDoi("S06_STATE_DIR", env.S06_STATE_DIR ?? goc),
    SNAP_ROOT: tuyetDoi("S06_SNAP_ROOT", env.S06_SNAP_ROOT ?? join(goc, "seller-v5")),
  };
}
const { STATE_DIR, SNAP_ROOT } = gocThuSo();
const WEB_BASE = process.env.S06_WEB_BASE; // tầng A — chỉ trong env local
const DB_URL = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";

const args = process.argv.slice(2);
const flag = (k, d) => {
  const i = args.indexOf(`--${k}`);
  return i >= 0 ? args[i + 1] : d;
};
const PHASE = Number(flag("phase", 1));
if (PHASE !== 1) {
  console.error("pha 2 đã bỏ theo Mạnh 03/11 (claudedp-0311-3 đ3) — chỉ còn pha 1, mỗi tài khoản một lần");
  process.exit(1);
}
const THREADS = Number(flag("threads", 1));
if (THREADS > 2) {
  // 0311-3 MỞ LẠI (5): Mạnh duyệt 2 luồng — không trần trước đây
  console.error("--threads > 2 không được duyệt (Mạnh chốt 2 luồng, 0311-3 MỞ LẠI)");
  process.exit(1);
}
/** 0312-19 vòng 4: đối số phải là SỐ NGUYÊN không âm, tối đa `toiDa` — không phải số, thiếu giá trị hay số
 *  quá lớn thì TỪ CHỐI (thoát 64) trước khi main làm gì. Trước đây `--minutes abc` thành NaN, mà NaN > 0 là
 *  sai nên lọt qua rào «chỉ chạy qua wrapper»; `--limit` thì nhận nguyên số 20 chữ số lọt từ wrapper. */
function soNguyenCoHopLe(giaTri, ten, toiDa) {
  const chuoi = String(giaTri ?? "").trim();
  if (!/^\d{1,9}$/.test(chuoi) || Number(chuoi) > toiDa) {
    console.error(`❌ ${ten} phải là số nguyên không âm, tối đa ${toiDa} (nhận: '${chuoi.slice(0, 30)}') — không chạy`);
    process.exit(64);
  }
  return Number(chuoi);
}
const MINUTES = soNguyenCoHopLe(flag("minutes", 30), "--minutes", 24 * 60);
const MAU = Number(flag("mau", 0)); // 0311-3 đ2: mặc định 0 — mẫu 1tk-1số đã đo 72/72 (100%)
const LIMIT = soNguyenCoHopLe(flag("limit", 0), "--limit", 1_000_000);


const slug = (s) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** Chuẩn hoá SĐT VN về +84 + 9 chữ số; null nếu không phải số di động. */
export function chuanHoa84(raw) {
  const m = String(raw ?? "").replace(/[\s.\-()]/g, "").match(/(?:\+84|84|0)(3\d|5\d|7\d|8\d|9\d)(\d{7})$/);
  return m ? `+84${m[1]}${m[2]}` : null;
}

const jitter = () => 8000 + Math.floor(Math.random() * 7000); // nghỉ 8–15s (Mạnh duyệt 0211-16, thay 3–8s)

/** 0311-3 MỞ LẠI (1): 403/429 dừng CẢ LƯỢT NGAY từ lần đầu (Mạnh chốt) —
 * captcha/khong-ra-so/timeout đếm liên tiếp, dừng khi đạt ngưỡng S06_NGUONG_CAPTCHA (mặc định 2 — 0312-19). Export cho test. */
export const canDungNgay = (status) => /^chan-4(03|29)/.test(String(status));

/** 0311-3 MỞ LẠI vòng 3 (d): dòng lệnh tiến trình có chứa đúng đường profileDir
 * của bộ thu thì mới được tắt — PID tái dùng/tệp cũ không giết nhầm Chrome khác.
 * Export cho test. */
export const laChromeBoThuCuaLenh = (cmdline, profileDir) =>
  Boolean(profileDir) && String(cmdline ?? "").includes(profileDir);

/** 0112-7 (mục 60 — trình duyệt chuyên dụng): chọn binary của bộ thu qua env, cùng
 * khuôn lớp 2011-5: chrome (mặc định — giữ đúng đường cũ, không đổi hành vi khi không
 * đặt env) | cft | beta. Thiếu đường ứng viên thì NÉM rõ, không lặng lẽ về chrome.
 * Export cho test. */
export function chonBinary(env = process.env) {
  // 0112-7 MỞ LẠI (3): đặt biến nhưng rỗng (hoặc toàn khoảng trắng) = VANG, không phải giá trị lạ
  const uv = (env.ONEHUB_TRINH_DUYET ?? "").trim() || "chrome";
  if (uv === "chrome") return "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
  const khoa = uv === "cft" ? "ONEHUB_BROWSER_CFT" : uv === "beta" ? "ONEHUB_BROWSER_BETA" : null;
  if (!khoa) throw new Error(`ONEHUB_TRINH_DUYET sai: '${uv}' — chỉ chrome | cft | beta`);
  const duong = env[khoa];
  if (!duong || !String(duong).trim()) throw new Error(`chọn ONEHUB_TRINH_DUYET=${uv} mà thiếu ${khoa}`);
  return String(duong).trim();
}

/** 0112-7 MỞ LẠI (1): so binary của tiến trình ĐANG NGHE cổng CDP với binary đã chọn — bộ thu
 *  nối cổng TRƯỚC, nên khi instance cũ (mở bằng trình khác) còn sống thì đổi biến chọn trình
 *  chỉ là trên giấy. Hai đường chuẩn hoá (realpath khi đường tồn tại — tránh lệch do liên kết
 *  mềm) rồi so nguyên chuỗi. Thuần; `realpath` truyền vào để test. Export cho test. */
export function soTrinhDuyetCdp({ duongDangNghe, duongChon, realpath = (p) => realpathSync(p) }) {
  const chuan = (p) => {
    const s = String(p ?? "").trim();
    if (!s) return "";
    try {
      return realpath(s);
    } catch {
      return s;
    }
  };
  const a = chuan(duongDangNghe);
  const b = chuan(duongChon);
  if (!a) return { khop: false, lyDo: "không đọc được đường binary của tiến trình đang nghe cổng CDP — dừng lượt" };
  if (a === b) return { khop: true, lyDo: null, duong: a };
  return {
    khop: false,
    lyDo: `cổng CDP đang là trình «${a}», lượt này đã chọn «${b}» — đóng instance cũ rồi chạy lại (bộ thu không tự tắt trình không phải của mình)`,
    duong: a,
  };
}

/** 0112-7 MỞ LẠI (2): thư mục profile. Mặc định MỘT profile chung cho mọi trình (như trước);
 *  S06_PROFILE_DIR tách riêng khi cần (vd mỗi ứng viên một profile — mục 60). Thuần. Export cho test. */
export const duongProfile = (stateDir, env = process.env) => {
  const rieng = (env.S06_PROFILE_DIR ?? "").trim();
  return rieng || join(stateDir, "chrome-profile");
};

/** 0112-7: tuổi tối đa (ngày) của tin MỚI NHẤT trong tài khoản để tài khoản vào hàng
 * việc — chỉ định hàng «tin trong N ngày». 0 = không lọc (hành vi cũ). Export cho test. */
export const tuoiTinToiDa = (env = process.env) => {
  const n = Number(env.S06_TIN_TRONG_NGAY ?? 0);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
};

/** 0312-19: ngưỡng «lỗi chặn liên tiếp» của lượt (captcha, không ra số, lỗi trang, timeout).
 *  Mặc định 2 — hạ từ 5 sau lượt 03/12 11:30 (3 captcha/27 tin, hai cái liền, ngưỡng 5 không dừng).
 *  env S06_NGUONG_CAPTCHA do wrapper truyền theo --nguong-captcha; ngoài 1..2 → ném, lượt không chạy. */
export const NGUONG_CAPTCHA_MAC_DINH = 2;
export function nguongCaptcha(env = process.env) {
  const v = String(env.S06_NGUONG_CAPTCHA ?? "").trim();
  if (v === "") return NGUONG_CAPTCHA_MAC_DINH;
  if (v !== "1" && v !== "2") throw new Error(`S06_NGUONG_CAPTCHA ngoài khoảng cho phép (1..2): '${v}'`);
  return Number(v);
}

/** 0312-19: một bước đếm lỗi chặn liên tiếp — trạng thái thuộc họ chặn thì cộng, không thì về 0;
 *  đạt ngưỡng thì dừng lượt. Thuần; main dùng hàm này. Export cho test. */
export function buocChanLienTiep(trangThai, hienTai = 0, nguong = NGUONG_CAPTCHA_MAC_DINH) {
  const dem = /^(chan|khong-ra-so|loi-trang|timeout)/.test(String(trangThai ?? "")) ? hienTai + 1 : 0;
  return { dem, dung: dem >= nguong };
}

/** 0312-19 vòng 4: đèn dừng MỘT CHIỀU dùng chung — vòng lặp và handler tín hiệu cùng nhìn một đèn. Nhấn
 *  một lần, không bỏ; `nghe` là lời hứa resolve đúng khi đèn bật, để quãng nghỉ nghe thấy mà kết thúc ngay.
 *  main tạo đèn TRƯỚC khi nối DB, để tín hiệu tới sớm hơn vòng lặp vẫn được nhớ. Export cho test. */
export function taoDenDung() {
  let bao;
  const den = { daDung: false, lyDo: null, nghe: new Promise((r) => { bao = r; }) };
  den.xinDung = (lyDo = "khong-ro") => {
    if (den.daDung) return;
    den.daDung = true;
    den.lyDo = lyDo;
    bao();
  };
  return den;
}

/** 0312-19 vòng 2: vòng lặp thu của TẤT CẢ luồng — tách khỏi main để test chạy được bằng trang giả.
 *  Mỗi luồng kiểm «còn chạy» (còn tin · chưa hết cửa sổ · chưa dừng) NGAY TRƯỚC KHI LẤY TIN — lần kiểm
 *  này cũng là lần kiểm sau quãng nghỉ — và từ lần kiểm tới lệnh mở trang không có await nào;
 *  laySoTrang còn tự kiểm lại ngay tại điểm mở.
 *  Lỗi chặn liên tiếp đếm chung mọi luồng theo thứ tự HOÀN THÀNH. Đạt ngưỡng → bật cờ dừng MỘT CHIỀU
 *  `dungCaptcha`: kết quả lành của luồng kia (luồng đó đang dở một tin) KHÔNG gỡ được cờ. 403/429 →
 *  `dungNgay`, cũng một chiều. Luồng đang dở một tin khi cờ bật thì làm nốt tin ấy, rồi không lấy tin nào nữa.
 *  Vòng 1 (b9a2c5aab) đọc điều kiện vòng và mã thoát từ BỘ ĐẾM: captcha ở luồng A, rồi luồng B xong một
 *  tin có số → đếm về 0 → mọi luồng chạy tiếp, thoát 0 (LL bắt, MỞ LẠI 03/12).
 *  Vòng 4 (MỞ LẠI lần ba): mọi lý do dừng cùng nhấn `denDung` — kể cả tín hiệu INT/TERM từ ngoài và một
 *  luồng ném lỗi — nên luồng đang nghỉ kết thúc ngay, không đợi hết quãng nghỉ.
 *  @param {object} o  soLuong · conViec() còn tin? · layViec() lấy một tin · laySo(idx, v, duocMo) mở trang
 *    (duocMo = còn được mở trang: chưa dừng và còn trong cửa sổ)
 *    · khiCoKetQua(v, kq, ms) ghi state/snapshot/đếm · nghi() quãng nghỉ · duocChay() còn trong cửa sổ?
 *    · NGUONG · denDung (taoDenDung; handler tín hiệu giữ cùng một đèn) */
export async function chayNhieuLuong({
  soLuong, conViec, layViec, laySo, khiCoKetQua, nghi, duocChay = () => true, NGUONG = nguongCaptcha(), denDung = taoDenDung(),
}) {
  const dung = { chanLienTiep: 0, dungCaptcha: false, dungNgay: false, dungTinHieu: false };
  // hai phép, KHÔNG gộp: điều kiện vòng còn hỏi «còn tin trong hàng?»; phép mở trang thì không — tin đã lấy
  // rồi, hỏi lại hàng sẽ làm tin CUỐI hàng (lấy xong là hàng rỗng) không bao giờ được mở
  const duocMo = () => duocChay() && !dung.dungCaptcha && !dung.dungNgay && !denDung.daDung;
  const conTiep = () => conViec() && duocMo();
  async function vongCuaLuong(idx) {
    while (conTiep()) {
      const v = layViec();
      const tBat = Date.now();
      let kq;
      try {
        kq = await laySo(idx, v, duocMo);
      } catch (e) {
        kq = { status: e.message?.includes("Timeout") ? "timeout" : "loi-trang" };
      }
      if (kq.status === KHONG_MO) break; // cờ vừa bật, trang không mở — không ghi gì cho tin này
      // quyết định dừng nằm TRƯỚC mọi await của bước ghi: cờ bật ngay khi kết quả về
      // 0211-9 (1): loi-trang/timeout cũng là dấu hiệu đường chết — đếm chung
      const buoc = buocChanLienTiep(kq.status, dung.chanLienTiep, NGUONG);
      dung.chanLienTiep = buoc.dem;
      // 0312-19: đúng một dòng máy đọc được — wrapper dò cụm «DUNG_CAPTCHA» ở cuối dòng để ghi dấu dừng ngày
      if (buoc.dung && !dung.dungCaptcha) {
        dung.dungCaptcha = true;
        denDung.xinDung("captcha");
        console.log(`DỪNG — lỗi chặn liên tiếp đạt ngưỡng ${NGUONG} (${kq.status}) · S06_DUNG_CAPTCHA=${NGUONG}`);
      }
      // 0311-3 MỞ LẠI (1): 403/429 → dừng CẢ LƯỢT NGAY từ lần đầu (Mạnh chốt)
      if (canDungNgay(kq.status)) {
        dung.dungNgay = true;
        denDung.xinDung("chan-403-429");
        const ra = kq.status.match(/-ra-(\d+)s/);
        // 03/12 vòng 4: cũng là dấu máy đọc được, in TRƯỚC bước ghi — wrapper vẫn ghi được dấu dừng
        // ngày khi bước ghi sau đó ném lỗi và lượt thoát 1
        console.log(`DỪNG NGAY — ${kq.status}${ra ? ` (Retry-After ${ra[1]} giây)` : ""} · S06_DUNG_NGAY=${kq.status.startsWith("chan-403") ? 403 : 429}`);
      }
      await khiCoKetQua(v, kq, Date.now() - tBat);
      // quãng nghỉ nghe thấy đèn dừng: đã dừng thì không nằm nghỉ nữa
      await Promise.race([nghi(), denDung.nghe]);
    }
  }
  // 03/12 vòng 4: luồng nào ném lỗi (bước ghi, ghi state…) thì nhấn đèn dừng — luồng kia không mở tin mới
  async function motLuong(idx) {
    try {
      await vongCuaLuong(idx);
    } catch (e) {
      denDung.xinDung("loi");
      throw e;
    }
  }
  await Promise.all(Array.from({ length: soLuong }, (_, i) => motLuong(i)));
  dung.dungTinHieu = denDung.lyDo === "tin-hieu";
  return dung;
}

/** 0312-19 vòng 2 + vòng 4: mã thoát của lượt đọc CỜ DỪNG, không đọc bộ đếm — bộ đếm đã bị tin lành của
 *  luồng kia đưa về 0 ngay sau khi đạt ngưỡng. Bị chặn → 2; dừng vì tín hiệu → 130 (cùng mã như khi handler
 *  tự thoát), kể cả khi luồng chính về đích trước handler. ZC40: lượt hỏng theo luật KHÔNG qua hàm này —
 *  main thoát 7 trên đường riêng trước lời gọi này (hỏng không phải bị chặn, không ghi dấu dừng ngày). */
export const maThoatLuot = ({ dungCaptcha, dungNgay, dungTinHieu }) => (dungCaptcha || dungNgay ? 2 : dungTinHieu ? 130 : 0);

/** ZC40 (s06-thu-so-hong-phai-bao): bốn nhóm trạng thái tính vào mức hỏng của lượt —
 *  trang mất (404/410), lỗi máy chủ (5xx), trang rỗng, không có nút. het-han (tin rời
 *  danh sách), trang-khac, chan-*, khong-mo, co-so … KHÔNG tính. */
export const laLoaiHong = (status) =>
  status === "khong-nut" ||
  status === "trang-rong" ||
  (typeof status === "string" && (status.startsWith("trang-mat") || status.startsWith("loi-may-chu")));

/** ZC40: luật hỏng của lượt — `cot` là dãy trạng thái THEO THỨ TỰ XONG (hai luồng xen kẽ
 *  đếm theo thứ tự kết quả, không theo thứ tự hàng việc). Hỏng khi BA tin lỗi trang LIỀN
 *  NHAU (ba loại khác nhau cũng hỏng), hoặc QUÁ NỬA số tin của lượt từ NĂM tin trở lên
 *  lỗi trang. Lượt một, hai tin không bao giờ hỏng vì luật này. Thuần — E2 bảng ca. */
export function luatHong(cot, tongTin) {
  const soHong = cot.filter(laLoaiHong).length;
  if (soHong === 0) return false;
  let soLien = 0;
  for (const st of cot) {
    if (!laLoaiHong(st)) { soLien = 0; continue; }
    soLien++;
    if (soLien >= 3) return true;
  }
  return (tongTin >= 5 && soHong * 2 > tongTin);
}

/** 0312-19 vòng 4: một việc chỉ chạy MỘT lượt tại mỗi thời điểm — hai bên gọi chùng thì cùng đợi đúng lượt đó.
 *  main và handler tín hiệu cùng gọi bước nạp thì không nạp hai lần, không có bên nào đóng client giữa chừng.
 *  Lượt xong — được hay lỗi — thì lời gọi sau chạy lượt mới. Export cho test. */
export const motLan = (viec) => {
  let dangChay = null;
  return () => (dangChay ??= (async () => viec())().finally(() => { dangChay = null; })); // gọi là chạy ngay
};

/** 0312-19 vòng 4: việc làm khi nhận INT/TERM. (1) nhấn đèn dừng NGAY, trước mọi await — không luồng nào mở
 *  tin mới sau đó. (2) Phần kết của lượt (nạp → tắt Chrome → thoát 130 theo cờ) có CHỦ DUY NHẤT là main: đèn
 *  bật là vòng lặp kết thúc và main chạy nốt phần kết. Handler CHỈ ĐỢI main về đích, không tự nạp chùng — hai
 *  bên nạp cùng lúc thì main đóng client giữa lúc kia còn đang nạp. (3) Quá hanCho mà main chưa về đích (treo)
 *  thì mới tự làm, mỗi bước một hạn: nạp, rồi tắt Chrome; bước nào ném lỗi hay quá hạn thì sang bước kế.
 *  Trả 130 khi tự kết thúc, null khi main đã tự kết thúc. Thuần với phần việc được truyền vào — export cho test. */
export async function lamKhiNhanTinHieu({ xinDung, choVeDich, flush, tatChrome, hanCho = 25000, hanFlush = 20000, hanTat = 10000 }) {
  // việc xong (được hay lỗi) thì trả kết quả; quá hạn thì trả `macDinh` — và xoá hẹn giờ, không để đồng hồ treo lại
  const voiHan = (viec, ms, macDinh = undefined) =>
    new Promise((res) => {
      const h = setTimeout(() => res(macDinh), ms);
      Promise.resolve().then(viec).then((kq) => res(kq), () => res(macDinh)).finally(() => clearTimeout(h));
    });
  xinDung(); // trước mọi await
  const veDich = await voiHan(() => Promise.resolve().then(choVeDich).then(() => true, () => true), hanCho, false);
  if (veDich) return null;
  await voiHan(flush, hanFlush);
  await voiHan(tatChrome, hanTat);
  return 130;
}

/** Truy vấn việc của pha 1; có lọc tuổi thì thêm HAVING theo tin mới nhất của tài khoản
 * (sau GROUP BY, trước ORDER BY). Tham số đi qua $1 — không nối chuỗi. Export cho test. */
export function truyViec(ngay = 0) {
  const having = ngay > 0 ? "\n    HAVING max(list_time) >= now() - ($1 * interval '1 day')" : "";
  return {
    text: `
    SELECT (payload->>'account_id') AS account_id, count(*)::int AS so_tin,
      (array_agg(list_id ORDER BY list_time DESC))[1]   AS list_id1,
      (array_agg(list_id ORDER BY list_time DESC))[2]   AS list_id2,
      (array_agg(area_name ORDER BY list_time DESC))[1] AS area,
      (array_agg(payload->>'region_name' ORDER BY list_time DESC))[1] AS region,
      (array_agg(ad_type ORDER BY list_time DESC))[1]   AS st
    FROM stg_chotot_ads
    WHERE (payload->>'phone_hidden') IS DISTINCT FROM 'true'
    GROUP BY 1${having} ORDER BY so_tin DESC`,
    values: ngay > 0 ? [ngay] : [],
  };
}

async function docState() {
  try {
    return JSON.parse(await readFile(join(STATE_DIR, "state.json"), "utf8"));
  } catch {
    return { da_thu: {} }; // { [list_id]: { phone | null, status, at } }
  }
}
async function ghiState(state) {
  await mkdir(STATE_DIR, { recursive: true });
  const tmp = join(STATE_DIR, `state-${randomUUID()}.tmp`);
  await writeFile(tmp, JSON.stringify(state));
  const { rename } = await import("node:fs/promises");
  await rename(tmp, join(STATE_DIR, "state.json"));
}

/** Việc cần làm — pha 1: mỗi tài khoản một tin (nhiều tin trước) + mẫu; pha 2: còn lại. */
async function docViec(client, state) {
  // 0112-7: S06_TIN_TRONG_NGAY=N → chỉ tài khoản có tin trong N ngày (hàng tin mới)
  const ngay = tuoiTinToiDa();
  if (ngay > 0) console.log(`[hàng] chỉ tài khoản có tin mới nhất trong ≤ ${ngay} ngày (S06_TIN_TRONG_NGAY)`);
  const q = truyViec(ngay);
  const rows = (await client.query(q.text, q.values)).rows;
  // 0211-9 (2): chỉ tin CÓ SỐ hoặc trạng thái CHỐT (het-han) tính là đã xử lý —
  // loi-trang/chan/timeout/khong-nut/khong-ra-so/so-khong-hop-le/trang-khac được
  // thử lại ở lượt sau (trước đây phone null cũng coi là xong → 175+19 tin lỗi
  // bị bỏ vĩnh viễn).
  const daTh = (id) => {
    const x = state.da_thu[id];
    return !!x && (x.phone !== null || x.status === "het-han");
  };
  // 0311-3 đ1: mỗi tài khoản ĐÚNG MỘT LẦN — tài khoản ĐÃ CÓ SỐ ở BẤT KỲ tin nào
  // (state hoặc stg) rời khỏi hàng việc (đo 03/11: 590 tk có số nhưng 542 tin
  // mới nhất chưa có → 542 lời gọi thừa nếu chỉ theo dõi list_id1/2).
  const tkDaSo = new Set(
    (await client.query(
      "SELECT DISTINCT payload->>'account_id' AS aid FROM stg_chotot_ads WHERE seller->>'phone' LIKE '+84%' AND (payload->>'phone_hidden') IS DISTINCT FROM 'true'",
    )).rows.map((r) => r.aid),
  );
  // state: tài khoản có số ở list_id1/list_id2 bất kỳ (map qua chính rows)
  for (const r of rows) {
    const co = (id) => id && state.da_thu[id] && state.da_thu[id].phone;
    if (co(r.list_id1) || co(r.list_id2)) tkDaSo.add(r.account_id);
  }
  // 0311-3 đ2: mẫu mặc định 0 (đã đo 72/72) — chỉ khi --mau N tường minh
  const mau = [];
  let n = 0;
  for (const r of rows) {
    if (MAU > 0 && r.list_id2 && !daTh(r.list_id2) && n < MAU) {
      mau.push({ ...r, list_id: r.list_id2, mau: true });
      n++;
    }
  }
  const viec = [...mau];
  for (const r of rows) {
    if (tkDaSo.has(r.account_id)) continue; // đã có số ở tin bất kỳ — không gọi lại
    // 0311-3 MỞ LẠI (4): tin mới nhất het-han làm tài khoản rơi khỏi việc —
    // chọn tin mới nhất KHÔNG het-han của tài khoản (list_id1 → list_id2).
    const lid = chonTinChuaHetHan(r, state);
    if (lid && !daTh(lid)) viec.push({ ...r, list_id: lid, mau: false });
  }
  return viec;
}

/** 0311-3 MỞ LẠI (4): tin mới nhất chưa het-han của tài khoản (state theo list_id).
 * Export cho test. */
export function chonTinChuaHetHan(row, state) {
  for (const lid of [row.list_id1, row.list_id2]) {
    if (!lid) continue;
    const x = state?.da_thu?.[String(lid)];
    if (!x || x.status !== "het-han") return lid;
  }
  return row.list_id1 ?? null;
}

// BT4 lần 2 (claudedp-2512-9): hàm dựng bản ghi v5 — tách nguyên khối item của
// xuLyKetQua, main và test bên thu dùng chung (mỗi neo giữ đúng một chỗ).
// Giám sát 03/12: dòng source lề 10 nằm trong main() — hàm nhận nen từ người
// gọi, không viết tên nguồn (lưới soát dòng `+ source:` của CI).
export function dungItemSoNguoiBan(v, kq, nen) {
  if (!nen || typeof nen.source !== "string" || !nen.source) {
    throw new Error("dungItemSoNguoiBan: thiếu nen.source — bản ghi không được ghi thiếu nguồn");
  }
  return {
    ...nen,
    sourceId: `ct-${v.list_id}`,
    kind: "ad",
    fetchedAt: new Date().toISOString(),
    payload: { list_id: v.list_id },
    seller: {
      accountRef: v.account_id ? `S06:${v.account_id}` : null,
      displayName: null,
      phone: kq.phone ?? null,
      phoneStatus: kq.phone ? "available" : "error",
      seenAt: new Date().toISOString(),
    },
  };
}

/** ZC40 (AC-3, MỞ LẠI điểm 4): sổ chờ nạp `cho-nap.json` cạnh kho bản thu — tên
 *  bản thu ghi vào sổ NGAY khi ghi xong bản thu (lượt bị KILL giữa bước ghi và
 *  bước nạp thì số nằm trong sổ, lượt sau nạp bù); gạch khỏi sổ chỉ khi nạp xong.
 *  Hỏng khuôn thì NÉM (báo lỗi, lượt thoát khác 0) — chỉ coi sổ rỗng khi tệp
 *  KHÔNG tồn tại. Ghi qua tệp tạm rồi đổi tên, không ghi tại chỗ. */
const TEP_CHO_NAP = join(SNAP_ROOT, "cho-nap.json");
export function docChoNap() {
  if (!existsSync(TEP_CHO_NAP)) return Promise.resolve([]);
  return readFile(TEP_CHO_NAP, "utf8").then((chu) => {
    const ds = JSON.parse(chu); // hỏng khuôn → ném ở đây
    if (!Array.isArray(ds)) throw new Error("sổ chờ nạp không phải danh sách — chờ người làm xem");
    return ds.map(String);
  });
}
export async function ghiChoNap(ds) {
  if (!Array.isArray(ds)) throw new Error("ghi sổ chờ: phải là danh sách");
  if (ds.length === 0) {
    await rm(TEP_CHO_NAP, { force: true });
    return;
  }
  // MỞ LẠI điểm 4b: BỎ xoá tệp cũ — rename ĐÈ trực tiếp (xoá trước tạo khe hở
  // không sổ: KILL đúng lúc ấy thì lượt sau đọc ra rỗng, mất dấu số chờ).
  const tmp = `${TEP_CHO_NAP}.tmp`;
  await writeFile(tmp, JSON.stringify(ds, null, 2));
  await (await import("node:fs/promises")).rename(tmp, TEP_CHO_NAP);
}

/** Ghi batch items v5 ra snapshot ngoài đường quét. */
const daFlush = []; // dir bản v5 đã ghi trong lượt — nạp hết cuối lượt (0211-16)
export { ghiSnapshot };
async function ghiSnapshot(batch, cityCode) {
  const city = cityCode || "vn";
  const ts = new Date().toISOString().replace(/[:.]/g, "").slice(0, 17);
  const snapshotId = `${city}__chotot-ads__${ts}`;
  const dir = join(SNAP_ROOT, city, snapshotId);
  await mkdir(join(dir, "media"), { recursive: true }).catch(() => {});
  await mkdir(dir, { recursive: true });
  const files = [];
  for (let i = 0; i < batch.length; i += 1000) {
    const name = `items-${String(files.length + 1).padStart(4, "0")}.json.gz`;
    const gz = gzipSync(JSON.stringify(batch.slice(i, i + 1000)));
    await writeFile(join(dir, name), gz);
    files.push({ name, sha256: createHash("sha256").update(gz).digest("hex"), bytes: gz.length });
  }
  const manifest = {
    schemaVersion: 5,
    snapshotId,
    city,
    source: "chotot-ads",
    startedAt: batch[0]?.fetchedAt ?? new Date().toISOString(),
    finishedAt: new Date().toISOString(),
    counts: { items: batch.length, failed: 0 },
    coverage: { discovered: batch.length, captured: batch.length, failed: 0, methods: { hienSo: batch.length }, notes: ["seller-phone pha " + PHASE] },
    files,
  };
  await writeFile(join(dir, "manifest.json"), JSON.stringify(manifest, null, 2));
  daFlush.push(dir);
  // ZC40 MỞ LẠI điểm 4(c): tên bản thu vào sổ NGAY khi ghi xong bản thu — lượt bị
  // KILL giữa bước ghi và bước nạp thì số vẫn nằm trong sổ cho lượt sau nạp bù.
  const choTruoc = await docChoNap();
  if (!choTruoc.includes(dir)) await ghiChoNap([...choTruoc, dir]);
  return snapshotId;
}

/** 0312-19 vòng 2: tin KHÔNG được mở vì cờ dừng vừa bật — vòng lặp không ghi gì cho tin này. */
export const KHONG_MO = "khong-mo";

/** Mở trang tin trên tab TÁI DÙNG, bấm hiện số, trả { status, phone }.
 *  `duocMo` = phép «còn được mở trang không», kiểm NGAY TẠI ĐIỂM mở trang: giữa lần này với lần kiểm
 *  ở vòng lặp không có await nào chen giữa; hàm mở trang tự giữ luật của chính nó. */
export async function laySoTrang(page, viec, duocMo = () => true) {
  if (!duocMo()) return { status: KHONG_MO };
  const loai = viec.st === "s" ? "mua-ban-nha-dat" : "cho-thue-nha-dat";
  const url = `${WEB_BASE}/${loai}-${slug(viec.area)}-${slug(viec.region)}/${viec.list_id}.htm`;
  try {
    const res = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30_000 });
    if (process.env.S06_DEBUG) console.log(`[dbg] HTTP ${res?.status()} → ${page.url().replace(WEB_BASE, "«che»")}`);
    // 0211-11: chan gắn nhãn nguồn chặn — chỉ nhãn, không URL/tên miền
    if (res && (res.status() === 403 || res.status() === 429)) {
      // 0211-13 (2): tôn trọng Retry-After — chỉ ghi nhãn số giây, không tự đổi nhịp
      const ra = res.headers()["retry-after"];
      return { status: `chan-${res.status()}${ra ? `-ra-${ra}s` : ""}` };
    }
    // ZC40 (s06-thu-so-hong-phai-bao) — MỞ LẠI lần 2 điểm 1 + lần 3 điểm 1/2: giữ
    // NGUYÊN đường chờ của bản cũ (1,2 giây → pathOk → chờ nút tối đa 10 giây) cho
    // MỌI mã — chữ captcha hay «đã bán» có thể hiện MUỘN (đọc sớm là nới rào captcha).
    // ĐỔI NHÃN ở hai chỗ kết, xét theo THỨ TỰ: captcha → tin rời danh sách (CHỈ khi
    // mã 404/410/5xx — trang chuyển hướng 200 có chữ «hết hạn/đã bán» là trang-khac
    // như bản cũ, lượt sau thử lại) → theo mã (404/410 «trang mất», 5xx «lỗi máy
    // chủ» — máy chủ lỗi hay trả thân rỗng: gắn theo mã TRƯỚC khi xét rỗng) →
    // thân rỗng (chỉ với mã thường) → không có nút.
    const maHttp = res?.status() ?? 0;
    const laLoaiTrangLoi = maHttp === 404 || maHttp === 410 || maHttp >= 500;
    await page.waitForTimeout(1200);
    const pathOk = page.url().includes(`/${viec.list_id}.htm`);
    if (!pathOk) {
      const body = (await page.content()).toLowerCase();
      if (body.includes("captcha")) return { status: "chan-captcha" };
      if (laLoaiTrangLoi && (body.includes("không còn") || body.includes("hết hạn") || body.includes("đã bán"))) return { status: "het-han" };
      if (maHttp === 404 || maHttp === 410) return { status: `trang-mat-${maHttp}` };
      if (maHttp >= 500) return { status: `loi-may-chu-${maHttp}` };
      return { status: "trang-khac" };
    }
    // nút hiện số (đã kiểm 02/11: KHÔNG đòi đăng nhập)
    const nut = await page
      .waitForSelector('button:has-text("Hiện số"), button:has-text("hiển thị số")', { timeout: 10_000 })
      .catch(() => null);
    if (!nut) {
      const body = (await page.content()).toLowerCase();
      if (body.includes("captcha")) return { status: "chan-captcha" };
      // nhánh KHÔNG NÚT: tin hết hạn thường trả 200 — xét rời danh sách cho MỌI mã
      // (nguyên bản cũ); chỉ nhánh PATHOK SAI (trang chuyển hướng) mới hạn chế theo mã.
      if (body.includes("không còn") || body.includes("hết hạn") || body.includes("đã bán")) return { status: "het-han" };
      if (maHttp === 404 || maHttp === 410) return { status: `trang-mat-${maHttp}` };
      if (maHttp >= 500) return { status: `loi-may-chu-${maHttp}` };
      // ZC40 MỞ LẠI điểm 2: rỗng là phần chữ VÀ phần tử trong body đều không có gì —
      // trình duyệt thật trả <html><head></head><body></body></html> cho thân rỗng,
      // so chuỗi rỗng không đúng lần nào. Xét SAU mã — máy chủ lỗi hay trả thân
      // rỗng, xếp vào «trang rỗng» là sai loại (lần 3 điểm 2).
      const rong = await page
        .evaluate(() => {
          const b = document.body;
          return !b || (b.children.length === 0 && (b.innerText ?? "").trim() === "");
        })
        .catch(() => false);
      if (rong) return { status: "trang-rong" };
      return { status: "khong-nut" };
    }
    await nut.scrollIntoViewIfNeeded();
    await nut.click();
    await page.waitForTimeout(1800); // số people-bán hiện sau click; hotline 1900 nền tảng có sẵn từ trước
    // Gom số theo NGUỒN để ưu tiên đúng: tel: (bỏ đầu 19xx = hotline nền tảng,
    // có sẵn footer trước khi bấm), nút «Gọi…» sau khi đổi, thân trang.
    const soNguon = await page.evaluate(() => {
      const digit = (s) => String(s ?? "").replace(/\D/g, "");
      const tel = [...document.querySelectorAll('a[href^="tel:"]')]
        .map((a) => digit(a.getAttribute("href"))).filter(Boolean);
      const nutGoi = [...document.querySelectorAll("button, a")]
        .filter((e) => /^(gọi|call)/i.test((e.textContent || "").trim()))
        .flatMap((e) => [...((e.textContent || "").match(/(?:\+84|84|0)\d{9,10}/g) ?? [])]).map(digit);
      const body = [...(document.body.innerText.match(/(?:\+84|0)(?:3\d|5\d|7\d|8\d|9\d)\d{7}/g) ?? [])].map(digit);
      return { tel, nutGoi, body };
    });
    const khacHotline = (ds) => ds.filter((s) => !s.startsWith("19"));
    const phone =
      [khacHotline(soNguon.tel), soNguon.nutGoi, khacHotline(soNguon.body), soNguon.tel, soNguon.body]
        .flat()
        .map(chuanHoa84)
        .find(Boolean) ?? null;
    if (!phone) return { status: "khong-ra-so" }; // dấu hiệu bị chặn nếu lặp lại
    return { status: "co-so", phone };
  } finally {
    // tab giữ nguyên cho tin kế — KHÔNG close (0211-10 b)
  }
}

export async function main(cong = CONG_THAT) {
  // 0312-19 vòng 4: đèn dừng có từ dòng đầu của lượt — tín hiệu tới trước cả khi vòng lặp bắt đầu vẫn được nhớ
  _denDung = taoDenDung();
  // 0312-19: lượt thu thật CHỈ đi qua wrapper scripts/thu-so-s06-run.sh — dấu S06_TU_WRAPPER=1 do
  // wrapper đặt; thiếu → từ chối TRƯỚC khi nối DB hay mở trình duyệt (không có đường vòng qua
  // wrapper). --minutes 0 (đo số việc, không trình duyệt) không cần dấu.
  if (MINUTES > 0 && process.env.S06_TU_WRAPPER !== "1") {
    console.error("❌ lượt thu thật chỉ chạy qua wrapper scripts/thu-so-s06-run.sh (thiếu S06_TU_WRAPPER=1) — không mở trình duyệt, không gọi nguồn");
    cong.thoat(1);
  }
  // 0312-19: ngưỡng lỗi chặn liên tiếp — ngoài khoảng thì ném (main.catch → thoát 1), lượt không chạy
  const NGUONG = nguongCaptcha();
  if (!WEB_BASE) {
    // tầng A — chỉ thoát khi CHẠY chính, không khi test import module
    console.error("thiếu env S06_WEB_BASE (tầng A — đặt trong .env local, không lên kho)");
    cong.thoat(1);
  }

  // MỞ LẠI 0211-7 đD: che cả tên miền trong log (tầng A — không vào nac*.log)
  console.log(`[thu-so-s06] pha ${PHASE} · luồng ${THREADS} · cửa sổ ${MINUTES}′ · web=«che»`);
  // 0512-10: nói rõ lượt này đọc state và ghi bản thu ở đâu — không còn ai phải đoán theo checkout
  console.log(`[thu-so-s06] state: ${STATE_DIR} · bản thu: ${SNAP_ROOT}`);
  const client = new cong.pg.Client({ connectionString: DB_URL });
  await client.connect();
  // ZC40 MỞ LẠI lần 5 (việc 1, AC-3): Postgres restart giữa lượt — pg Client phát
  // sự kiện 'error'; KHÔNG nghe thì EventEmitter văng ngay, tiến trình chết mã 1
  // không qua finally: số vừa thu nằm ngoài DB mà không ai biết, lượt sau coi đã
  // xong. Nghe để SỐNG SÓT — lỗi này có thể tới hơn một lần. Kết nối phụ ở dòng đối
  // chiếu cuối lượt cũng phải tự nghe: try/catch không bắt được sự kiện 'error'.
  let napBuHong = false; // DB đứt giữa lượt (nạp hỏng) → lượt thoát 4
  if (typeof client.on === "function") {
    client.on("error", (e) => {
      napBuHong = true;
      console.log(`DB mất kết nối giữa lượt — giữ phần đã thu trong sổ chờ, cuối lượt thoát 4: ${e.message}`);
    });
  } // Client giả không phải EventEmitter (một số ca test cũ) → bỏ qua nghe, hành vi cũ
  const state = await docState();
  // ZC40 (AC-3): sổ chờ dùng hàm module (docChoNap/ghiChoNap ở đầu tệp).
  const napMotDir = async (d) => {
    try {
      await importDir(client, d);
      return true;
    } catch (e) {
      console.log(`nạp ${d} lỗi: ${e.message}`);
      return false;
    }
  };
  // 0311-3: --minutes 0 là lượt CHỈ ĐO — chạy không qua tệp bọc nên KHÔNG có khoá
  // lượt: KHÔNG nạp bù, KHÔNG ghi sổ chờ (ZC40 MỞ LẠI điểm 3). docViec nằm TRONG
  // nhánh này — lượt thật chỉ đếm hàng việc MỘT lần, SAU nạp bù (lần 3 điểm 3).
  if (MINUTES <= 0) {
    const viecDo = await docViec(client, state);
    console.log(`việc cần thu: ${viecDo.length} (đã có state: ${Object.keys(state.da_thu).length})`);
    console.log(`[đo] việc pha 1 còn lại: ${viecDo.length}`);
    await client.end();
    cong.thoat(0);
  }
  // ZC40 (AC-3, MỞ LẠI điểm 2+3): nạp bù MỌI bản còn chờ từ sổ — MỘT khối duy nhất,
  // TRƯỚC khi đếm hàng việc (số nạp bù đưa tài khoản rời hàng việc — lượt lành kế
  // không mở lại trang đã có số). Nạp bù HỎNG thì giữ bản trong sổ, ghi nhớ hỏng và
  // THU TIẾP như thường — cuối lượt thoát 4; hàng việc rỗng mà DB vẫn hỏng cũng
  // thoát 4 (0 trang mở). Riêng SỔ HỎNG KHUÔN thoát 4 NGAY (chờ người làm).
  {
    let choDau;
    try {
      choDau = await docChoNap();
    } catch (e) {
      console.log(`sổ chờ nạp hỏng khuôn — chờ người làm xem: ${e.message}`);
      await client.end().catch(() => {});
      cong.thoat(4);
    }
    if (choDau.length > 0) {
      console.log(`nạp bù ${choDau.length} bản còn chờ (không mở trang)`);
      let hongDau = false;
      for (const d of choDau.slice()) {
        const ok = await napMotDir(d);
        if (ok) choDau.splice(choDau.indexOf(d), 1);
        else hongDau = true;
      }
      await ghiChoNap(choDau);
      if (hongDau) {
        napBuHong = true; // thu tiếp như thường — cuối lượt thoát 4 (MỞ LẠI điểm 2)
        console.log("nạp bù hỏng — DB chưa ghi được; giữ bản trong sổ, thu tiếp, cuối lượt thoát 4");
      }
    }
  }
  let viec = await docViec(client, state);
  if (LIMIT > 0) viec = viec.slice(0, LIMIT);
  console.log(`việc cần thu: ${viec.length} (đã có state: ${Object.keys(state.da_thu).length})`);

  // Chrome THẬT attach qua CDP (profile riêng tạm) — context launcher sạch bị
  // Cloudflare chặn 403 (đo 02/11); attach CDP như DevTools: trình duyệt thật,
  // cùng đường mạng, không đổi IP/proxy, không giả fingerprint (luật 0211-6).
  const CDP_PORT = Number(process.env.S06_CDP_PORT ?? 9230);
  const { spawn } = cong;
  // 0112-7 MỞ LẠI (2): profile. Mặc định MỌI trình dùng chung <STATE_DIR>/chrome-profile (như
  // trước) — chuyển sang cft/beta là dùng lại profile của Chrome thường: cookie của nguồn vẫn
  // nằm trong đó nhưng profile có thể bị nâng cấp một chiều (cft/beta thường mới hơn Chrome
  // thường). Muốn tách thì đặt S06_PROFILE_DIR (profile trống; S06 không đăng nhập nên chỉ mất
  // cookie clearance, lượt đầu sẽ đi qua thử thách của nguồn lại).
  const profileDir = duongProfile(STATE_DIR, process.env);
  await mkdir(profileDir, { recursive: true });
  // open -hna (-h = ẩn): cửa sổ không nhảy đè màn hình Mạnh (phàn nàn 2/11);
  // window-position ngoài màn hình + thu về Dock sau khi connect (tab CDP vẫn
  // chạy khi minimize — đã kiểm với lượt đang chạy).
  // 0211-13 (1): THỬ NỐI TRƯỚC — cổng đã trả lời thì dùng instance đang sống,
  // KHÔNG spawn (spawn khi instance cũ còn sống làm Chrome mới nhường chỗ và
  // KÍCH HOẠT cửa sổ cũ — bộ thu chiếm trước màn hình từ 17:26 tới 17:4x VN).
  // Chỉ khi cổng chết mới spawn binary (không qua open — đỡ giật tiêu điểm).
  // 0112-7 (mục 60): binary chọn qua env — mặc định vẫn là đường cũ (Chrome thường)
  const CHROME_BIN = chonBinary(process.env);
  let chromeProc = null;
  const chromium = cong.chromium();
  // 0311-3 MỞ LẠI vòng 3 (a)(d): tatChrome + PID định nghĩa TRƯỚC vòng chờ CDP
  // và TRƯỚC khi dùng — tín hiệu lúc đang chờ CDP hay throw 'chưa lên sau 30 lần'
  // đều đã có lối tắt. Kill chỉ khi dòng lệnh tiến trình CHỨA profileDir bộ thu
  // (tệp PID cũ + PID bị tái dùng không giết nhầm tiến trình khác của Mạnh).
  const PID_F = join(STATE_DIR, "chrome-pid");
  await mkdir(STATE_DIR, { recursive: true });
  const { execFile } = cong;
  /** (d) đọc dòng lệnh tiến trình (ps) rồi kiểm chứa profileDir — chỉ qua ps,
   * không giết gì ở đây. Trả false khi tiến trình không còn/ps lỗi. */
  const laChromeBoThu = (pid, dir) => new Promise((res) => {
    execFile("ps", ["-o", "command=", "-p", String(pid)], (e, out) =>
      res(!e && laChromeBoThuCuaLenh(String(out), dir)));
  });
  const pidCuaMinh = async () => {
    let pid = chromeProc?.pid;
    if (!pid) { try { pid = Number((await readFile(PID_F, "utf8")).trim()); } catch {} }
    return pid || null;
  };
  const tatChrome = async () => {
    let pid = await pidCuaMinh();
    if (!pid) return;
    if (!(await laChromeBoThu(pid, profileDir))) {
      console.log(`PID ${pid} không phải Chrome bộ thu (thiếu profileDir) — không đụng, xoá tệp PID`);
      try { await writeFile(PID_F, ""); } catch {}
      return;
    }
    for (const sig of ["SIGTERM", "SIGKILL"]) {
      try { cong.kill(pid, sig); } catch { break; }
      for (let i = 0; i < 10; i++) {
        await sleep(300);
        try { cong.kill(pid, 0); } catch { break; } // đã chết
      }
    }
    try { await writeFile(PID_F, ""); } catch {} // đã tắt — xoá để lượt sau không giết nhầm
  };
  _tatChrome = tatChrome;
  let browser;
  try {
    browser = await chromium.connectOverCDP(`http://127.0.0.1:${CDP_PORT}`);
    console.log("nối Chrome CDP đang sống — không spawn");
  } catch {
    chromeProc = spawn(CHROME_BIN, [
      `--remote-debugging-port=${CDP_PORT}`, `--user-data-dir=${profileDir}`,
      "--no-first-run", "--no-default-browser-check", "--window-position=-2400,100",
      "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding",
      "--disable-background-timer-throttling", "about:blank",
    ], { stdio: "ignore", detached: true });
    chromeProc.unref();
    await writeFile(PID_F, String(chromeProc.pid)); // (a) ghi NGAY sau spawn
    try {
      for (let lan = 0; ; lan++) {
        try {
          browser = await chromium.connectOverCDP(`http://127.0.0.1:${CDP_PORT}`);
          break;
        } catch (e) {
          if (lan >= 30) throw new Error(`Chrome CDP chưa lên sau 30 lần thử: ${e.message}`);
          await sleep(1000);
        }
      }
    } catch (e) {
      await tatChrome(); // (a) đường throw phải tắt Chrome mình vừa spawn
      throw e;
    }
  }
  if (!chromeProc) {
    // (d) nối instance sống: PID phải HỢP LỆ (dòng lệnh chứa profileDir);
    // tệp trống/lỗi → tìm PID nghe cổng CDP rồi kiểm cùng điều kiện — không
    // khớp thì DỪNG LƯỢT (không chạy trên Chrome lạ), thoát 1.
    let pid = await pidCuaMinh();
    let hopLe = pid && (await laChromeBoThu(pid, profileDir));
    if (!hopLe) {
      const { execFile } = cong;
      const cdpPid = await new Promise((res) =>
        // vòng 4: -sTCP:LISTEN — chỉ tiến trình NGHE cổng, không bắt tiến trình đang nối
        execFile("lsof", ["-nP", `-iTCP:${CDP_PORT}`, "-sTCP:LISTEN", "-t"], (e, out) => res(e ? null : Number(String(out).trim().split(/\s+/)[0]) || null)));
      if (cdpPid && (await laChromeBoThu(cdpPid, profileDir))) {
        await writeFile(PID_F, String(cdpPid));
        console.log(`nối theo PID cổng CDP ${cdpPid} (đã xác minh profileDir)`);
      } else {
        console.error("Chrome đang sống trên cổng CDP KHÔNG phải của bộ thu (thiếu profileDir) — dừng lượt, không chạy trên Chrome lạ");
        cong.thoat(1);
      }
    }
  }

  // 0112-7 MỞ LẠI (1): trình ĐANG NGHE cổng CDP phải đúng trình đã chọn — bộ thu nối cổng trước,
  // instance cũ mở bằng trình khác còn sống thì biến chọn trình không có tác dụng gì. Lệch → dừng
  // lượt, mã thoát 6, KHÔNG tự tắt tiến trình (laChromeBoThu chỉ tắt Chrome của bộ thu; instance
  // của Mạnh không đụng). Khớp → in một dòng để nhật ký nói rõ đang chạy trình nào.
  {
    const { execFile } = cong;
    const chay = (cmd, args) =>
      new Promise((res) => execFile(cmd, args, { timeout: 10_000 }, (e, out) => res(e ? null : String(out).trim())));
    const pidNghe = await chay("lsof", ["-nP", `-iTCP:${CDP_PORT}`, "-sTCP:LISTEN", "-t"]).then((s) => (s ? Number(s.split(/\s+/)[0]) : null));
    const duongNghe = pidNghe ? await chay("ps", ["-o", "comm=", "-p", String(pidNghe)]) : null;
    const kq = soTrinhDuyetCdp({ duongDangNghe: duongNghe, duongChon: CHROME_BIN });
    if (!kq.khop) {
      if (chromeProc) await tatChrome(); // Chrome lượt này tự mở mà lệch → tắt của mình trước khi dừng
      console.error(`❌ trình duyệt lệch: ${kq.lyDo}`);
      await client.end().catch(() => {});
      cong.thoat(6);
    }
    const phienBan = await chay(CHROME_BIN, ["--version"]).catch(() => null);
    console.log(`trình duyệt: ${(process.env.ONEHUB_TRINH_DUYET ?? "").trim() || "chrome"} · ${phienBan || "(không đọc được phiên bản)"} · ${kq.duong}`);
  }

  const contexts = [browser.contexts()[0]]; // mọi luồng dùng chung context (cookie CF dùng chung)
  // 0211-10 (b): mỗi luồng giữ đúng MỘT tab tạo MỘT lần đầu qua
  // Target.createTarget {background: true} — không nhấc Chrome lên; tái dùng
  // bằng goto cho mọi tin (điều phối nghi newPage mỗi tin là nguyên nhân
  // cửa sổ bung). Fallback: context.newPage() nếu đường CDP không trả page.
  const ctx0 = contexts[0];
  const tabs = [];
  // 0311-3 MỞ LẠI vòng 4: các khai báo này phải NGOÀI try — vòng 3 để trong khối
  // try khiến finally gọi flushTruocThoat ném ReferenceError (bị catch rỗng nuốt)
  // và giayMoiTin dùng thu cũng ném → mọi lượt thoát 1, mất [nấc]/[đối chiếu].
  const ketQua = { co_so: 0, khac_so: 0 };
  const errors = {};
  const cotHong = []; // ZC40: dãy trạng thái THEO THỨ TỰ XONG — luật hỏng đọc cột này
  const batch = [];
  const flushTruocThoat = async () => {
    if (batch.length > 0) {
      const sid = await ghiSnapshot(batch.splice(0, batch.length), "vn");
      console.log(`flush ${sid}`);
    }
    const cho = await docChoNap();
    let hong = false;
    for (const d of daFlush.slice()) {
      const ok = await napMotDir(d);
      if (ok) {
        daFlush.splice(daFlush.indexOf(d), 1);
        const i = cho.indexOf(d);
        if (i >= 0) cho.splice(i, 1);
      } else {
        hong = true;
        if (!cho.includes(d)) cho.push(d);
      }
    }
    await ghiChoNap(cho);
    if (hong) napBuHong = true;
  };
  const napMotLan = motLan(flushTruocThoat); // 0312-19 vòng 4: handler tín hiệu gọi chùng với main thì cùng đợi MỘT lượt nạp
  _flushTruocThoat = napMotLan;
  const mau = { da_do: 0, trung: 0, khac: 0 };
  const deadline = Date.now() + MINUTES * 60_000;
  const t0 = Date.now();
  let thu = 0;
  let iViec = 0;
  // 0512-2: kết quả của lượt khai NGOÀI try — dòng [nấc] và mã thoát ở dưới đọc nó sau khối finally. Vòng 2
  // (0312-19) để const BÊN TRONG try: mọi lượt thật sập ngay sau khi nạp xong (ReferenceError, thoát 1) — cùng
  // lớp lỗi với lần 0311-3 vòng 4 ghi ngay trên đây; lọt vì không ca test nào chạy tới hết main().
  let dungLuong = null;
  try { // 0311-3 vòng 3 (b) + vòng 4: try bọc tạo tab + vòng lặp, finally dùng biến ngoài
  for (let i = 0; i < THREADS; i++) {
    let tab = null;
    try {
      // 0211-11: cấp theo DÒNG THỜI GIAN — chụp pages trước, tạo target, đợi
      // page MỚI xuất hiện (không thuộc tập trước). Tìm theo url about:blank
      // khiến luồng 2+ lấy lại tab chưa điều hướng của luồng 1 → goto đè nhau.
      const truoc = new Set(ctx0.pages());
      const cdpSs = await browser.newBrowserCDPSession();
      await cdpSs.send("Target.createTarget", { url: "about:blank", background: true });
      await cdpSs.detach();
      for (let lan = 0; lan < 40 && !tab; lan++) {
        await sleep(250);
        tab = ctx0.pages().find((pg) => !truoc.has(pg));
      }
    } catch { /* rơi xuống fallback */ }
    tabs.push(tab ?? (await ctx0.newPage()));
  }
  if (new Set(tabs).size !== THREADS) {
    throw new Error(`tab trùng nhau: ${new Set(tabs).size}/${THREADS} — không chạy`);
  }

  // 0312-19 vòng 2: vòng lặp và cờ dừng ở chayNhieuLuong (xuất khẩu — test chạy bằng trang giả); hàm dưới là
  // phần ghi của MỘT tin. Các dòng ghi nằm trong một khối tròn và giữ đúng lề như lúc còn trong vòng lặp:
  // dời chỗ hay đổi lề là «dòng thêm» so với main, và lưới soát tên bắt (dòng `source:` có sẵn trên main).
  async function xuLyKetQua(v, kq, ms) {
    {
      thu++;

      if (process.env.S06_DEBUG) console.log(`[dbg] tin ${v.list_id} → ${kq.status}${kq.phone ? " (có số)" : ""} · ${ms}ms`);
      cotHong.push(kq.status);
      if (kq.status === "co-so") ketQua.co_so++;
      else if (kq.status === "so-khong-hop-le") ketQua.khac_so++;
      else errors[kq.status] = (errors[kq.status] ?? 0) + 1;

      // state + mẫu đo
      const soTin1 = state.da_thu[v.list_id1 ?? v.list_id]?.phone;
      if (v.mau) {
        mau.da_do++;
        if (kq.phone && soTin1) kq.phone === soTin1 ? mau.trung++ : mau.khac++;
      }
      const cu = state.da_thu[v.list_id];
      state.da_thu[v.list_id] = {
        phone: kq.phone ?? null, status: kq.status, at: new Date().toISOString(), ms,
        ...(cu ? { lan_truoc: { status: cu.status, phone: cu.phone ?? null, at: cu.at } } : {}),
      };

      // item v5 MỎNG (MỞ LẠI 0211-7 đB): lượt lấy số chỉ mang list_id + seller —
      // importer đường seller-only KHÔNG đụng captured_at/payload/cột khác.
      // Lỗi trang (het-han/khong-nut + ZC40: trang-mat/loi-may-chu/trang-rong) là
      // `error` theo hợp đồng, không phải hidden_by_source.
      if (kq.phone || kq.status === "het-han" || kq.status === "khong-nut" || kq.status === "trang-khac" || laLoaiHong(kq.status)) {
        batch.push(dungItemSoNguoiBan(v, kq, {
          source: "chotot-ads",
        }));
        if (batch.length >= 500) {
          const sid = await ghiSnapshot(batch.splice(0, 500), v.city_code ?? "vn");
          console.log(`flush 500 → ${sid}`);
        }
      }
      // 0311-3 MỞ LẠI (3): ghi state sau MỖI tin có kết quả — dừng giữa lượt
      // không còn mất kết quả đã thu (trước đây tới 24 tin)
      await ghiState(state);
      if (thu % 25 === 0) {
        const giay = ((Date.now() - t0) / 1000 / thu).toFixed(1);
        console.log(`tiến độ ${thu}/${viec.length} · ${giay}s/tin · có số ${ketQua.co_so} · lỗi ${JSON.stringify(errors)}`);
      }
    }
  }
  // 0311-3 vòng 3 (b): vòng lặp nằm trong try đã mở trước tabs — không mở try kép
  dungLuong = await chayNhieuLuong({
    soLuong: THREADS,
    conViec: () => iViec < viec.length,
    layViec: () => viec[iViec++],
    laySo: (idx, v, duocMo) => laySoTrang(tabs[idx % tabs.length], v, duocMo),
    khiCoKetQua: xuLyKetQua,
    nghi: () => cong.sleep(jitter()),
    duocChay: () => Date.now() < deadline,
    NGUONG,
    denDung: _denDung, // 0312-19 vòng 4: handler tín hiệu nhấn cùng đèn này
  });
  // 0211-12 (3): đóng tab đã cấp — browser.close qua CDP chỉ NGẮT KẾT NỐI,
  // tab tích lại sau mỗi lượt (10 tab cho 2 luồng sau vài lượt).
  for (const t of tabs) await t.close().catch(() => {});
  await ghiState(state);
  if (batch.length > 0) {
    const sid = await ghiSnapshot(batch, "vn");
    console.log(`flush cuối ${batch.length} → ${sid}`);
    batch.length = 0; // 0512-4: đã ghi xong — rút batch, để lệnh nạp cuối lượt không ghi lại cùng batch (ghi lỗi thì batch còn nguyên cho flush trong finally)
  }
  await browser.close().catch(() => {});
  // 0211-16: nạp NGAY mọi bản v5 của lượt vào stg — số không nằm chờ trong snapshot
  await napMotLan();
  await client.end().catch(() => {});
  } finally {
    // 0211-14 (3a) + 0311-3 MỞ LẠI (3): mọi đường ra (lỗi giữa lượt) đều
    // flush + nạp trước, rồi tắt Chrome — không mất số đã thu, không sót Chrome
    try { await napMotLan(); await client.end().catch(() => {}); } catch {}
    await tatChrome();
  }

  const giayMoiTin = thu > 0 ? (Date.now() - t0) / 1000 / thu : 0;
  const tong = viec.length + Object.keys(state.da_thu).length;
  const conLai = Math.max(0, tong - thu);
  const duKienGio = (conLai * giayMoiTin * 1.0) / 3600; // cùng số luồng hiện tại
  const tiLeTrung = mau.da_do > 0 ? (mau.trung / (mau.trung + mau.khac || 1) * 100).toFixed(1) : null;
  const tongCoSo = Object.values(state.da_thu).filter((x) => x.phone).length;
  // ZC40: lượt hỏng theo luật (ba tin lỗi trang liền / quá nửa) — vẫn chạy hết
  // phần việc và nạp số đã lấy (đã chạy phía trên), chỉ khác MÃ THOÁT.
  // MỞ LẠI điểm 3: «quá nửa» chia số tin ĐÃ MỞ (cotHong.length) — 25 việc hết giờ
  // sau 10 tin với 6 hỏng phải báo, dù chưa chạm mốc dự định.
  const luanHong = luatHong(cotHong, cotHong.length);
  const hong = {
    "trang-mat": cotHong.filter((s) => s.startsWith("trang-mat")).length,
    "loi-may-chu": cotHong.filter((s) => s.startsWith("loi-may-chu")).length,
    "trang-rong": cotHong.filter((s) => s === "trang-rong").length,
    "khong-nut": cotHong.filter((s) => s === "khong-nut").length,
  };
  console.log(
    `[nấc] ${JSON.stringify({
      pha: PHASE, luong: THREADS, tin_thu: thu, giay_moi_tin: +giayMoiTin.toFixed(1),
      co_so_luot: ketQua.co_so, tong_co_so_state: tongCoSo, errors,
      hong, luat_hong: luanHong,
      mau_1tk_1so: mau.da_do ? { da_do: mau.da_do, trung_so: mau.trung, khac_so: mau.khac, ti_le_trung_phan_tram: tiLeTrung } : null,
      con_lai: conLai, gio_du_kien_xong: +duKienGio.toFixed(1), chan_lien_tiep: dungLuong.chanLienTiep,
    })}`,
  );
  // 0211-15: đối chiếu state↔stg cuối lượt — lệch khác 0 nghĩa là có số bị
  // mất ở bước flush/nạp (đã mất 71 số một lần) → chạy node bu-seller-v5.mjs
  try {
    const c2 = new cong.pg.Client({ connectionString: DB_URL });
    c2.on?.("error", () => {}); // câu truy vấn đang chạy tự ném vào catch bên dưới; đối chiếu chỉ để báo, không đổi mã thoát
    await c2.connect();
    const stg = Number((await c2.query("SELECT count(*) n FROM stg_chotot_ads WHERE seller->>'phone' LIKE '+84%'")).rows[0].n);
    await c2.end();
    const st = Object.values(state.da_thu).filter((x) => x.phone).length;
    console.log(`[đối chiếu] state ${st} số · stg ${stg} số · lệch ${st - stg}${st !== stg ? " — CHẠY: node bu-seller-v5.mjs" : ""}`);
  } catch (e) { console.log('[đối chiếu] lỗi:', e.message); }
  // 0311-3 MỞ LẠI (1): 403/429 cũng thoát 2 · 0312-19 vòng 2: đọc CỜ DỪNG, không đọc bộ đếm
  // ZC40 (AC-3 + AC-1/AC-2, MỞ LẠI điểm 5): thứ tự mã thoát — BỊ CHẶN 2 và TÍN HIỆU
  // 130 xét TRƯỚC (hàm maThoatLuot), rồi NẠP HỎNG 4, rồi LƯỢT HỎNG 7 (không đè lên
  // mã chặn/tín hiệu như bản trước). Đường 2/130 đi qua lời gọi cuối như bản cũ.
  if (maThoatLuot(dungLuong) === 0) {
    if (napBuHong) {
      console.log("nạp cuối lượt hỏng — thoát 4; số nằm chờ trong sổ, lượt sau nạp bù");
      cong.thoat(4);
    }
    if (luanHong) {
      cong.thoat(7);
    }
  }
  _veDichXong(); // 0312-19 vòng 4: phần kết đã chạy xong — handler tín hiệu không tự nạp
  cong.thoat(maThoatLuot(dungLuong));
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error("❌", e);
    process.exit(1);
  });
  // Ctrl-C / SIGTERM giữa lượt: đừng để Chrome ở lại chiếm màn hình
  // 0311-3 MỞ LẠI vòng 3 (c): tín hiệu → flush + nạp TRƯỚC (có hạn thời gian
  // để không treo Ctrl-C), chạy đúng MỘT LẦN nếu nhận tín hiệu hai lần.
  let daNhanTinHieu = false;
  for (const sig of ["SIGINT", "SIGTERM"]) {
    process.on(sig, () => {
      if (daNhanTinHieu) return; // tín hiệu lần 2 — đang thoát
      daNhanTinHieu = true;
      console.log(`nhận ${sig} — dừng lấy tin ngay, flush + nạp rồi tắt Chrome`);
      // 0312-19 vòng 4: nhấn đèn dừng TRƯỚC — không tin mới nào mở sau tín hiệu; phần kết do main chạy
      lamKhiNhanTinHieu({
        xinDung: () => _denDung?.xinDung("tin-hieu"),
        choVeDich: () => _veDich,
        flush: () => _flushTruocThoat?.(),
        tatChrome: () => _tatChrome?.(),
      }).then((ma) => { if (ma !== null) process.exit(ma); }, () => process.exit(130));
    });
  }
}
