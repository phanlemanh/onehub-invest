// ban-thu.mjs — BT21 lệnh kiểm chuẩn đầu ra từng nguồn: đọc bản thu trên đĩa và nhật ký bộ canh S03, CHỈ ĐỌC.
// Bộ kiểm khuôn (collector/contract/kiem.mjs, BT3) chạy như tiến trình riêng: bảng luật ranh giới không cho scripts nhập mã của
// collector. Tên thư mục mang tên nguồn thật, nên không hàm nào ở đây đưa tên thư mục hay đường dẫn vào chữ trả ra.
import { spawn } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MOT_LUOT_MS } from "./xet.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const LENH_KIEM = path.join(REPO, "collector/contract/kiem.mjs");
export const NGAY_MS = 24 * 3600e3;
const GIO_VN = 7 * 3600e3;
export const ngayVn = (ms) => new Date(ms + GIO_VN).toISOString().slice(0, 10);

const RE_GIO = /^(\d{4})-?(\d\d)-?(\d\d)T(\d\d)-?(\d\d)-?(\d\d)/;
/** Giờ trong tên thư mục bản thu, ms; không đọc được → null. */
export function gioTen(ten) {
  const m = RE_GIO.exec(ten);
  const t = m ? Date.parse(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}Z`) : NaN;
  return Number.isNaN(t) ? null : t;
}

/** Mọi bản thu của một kho tới `now`: [{ dir, source, city, at, dangGhi }]. `dangGhi`: thư mục còn tên tạm `.partial`. Kho không có → ném. */
export function lietKe(goc, { now }) {
  const ra = [];
  for (const tp of readdirSync(goc, { withFileTypes: true })) {
    if (!tp.isDirectory() || tp.name.startsWith(".")) continue;
    for (const x of readdirSync(path.join(goc, tp.name), { withFileTypes: true })) {
      const p = x.name.split("__");
      if (!x.isDirectory() || p.length < 3) continue;
      const at = gioTen(p.at(-1));
      if (at === null || at > now) continue;
      ra.push({ dir: path.join(goc, tp.name, x.name), source: p[1], city: tp.name, at, dangGhi: x.name.endsWith(".partial") });
    }
  }
  return ra.sort((a, b) => a.at - b.at);
}
const coMoTa = (b) => !b.dangGhi && existsSync(path.join(b.dir, "manifest.json"));

/** Tệp mô tả ghi lỗi: bộ thu bị chặn hay đứt giữa chừng rồi vẫn đóng gói phần đã có. Bảng khuôn cho phép trường này nên bản ấy vẫn «đạt khuôn». */
function moTaGhiLoi(b) {
  try { return Boolean(JSON.parse(readFileSync(path.join(b.dir, "manifest.json"), "utf8"))?.error); } catch { return false; } // vỡ JSON: bộ kiểm khuôn báo
}
/** Lượt ném lỗi trước khi có mục nào: bộ thu ghi tệp mô tả mang lỗi rồi GIỮ tên `.partial` (collector/src/core/storage.ts, `giuTam`). */
const hongTron = (b) => b.dangGhi && moTaGhiLoi(b);

/** Bản phải kiểm khuôn: bản mới nhất CÓ tệp mô tả của mỗi loại, cộng mọi bản trong 24 giờ. `pending`: bản trong 24 giờ chưa có tệp mô tả.
 *  `dut`: thư mục → câu lỗi, khi lượt MỚI NHẤT của một loại ở một thành phố bị đứt hay hỏng trọn. Đã có lượt sau tốt ở chính thành phố ấy thì
 *  không tính; thành phố đứng quá bảy ngày chỉ tính khi nó là bản mới nhất của cả loại (nguồn đã thôi thu nơi ấy). Bộ thu ghi mỗi lô một bản nên
 *  lô lỗi mà lô kế cùng lượt lại tốt thì không thấy ở đây. */
export function chonBanKiem(ds, { now }) {
  const chon = new Set();
  const dut = new Map();
  let pending = 0;
  for (const cua of Map.groupBy(ds, (b) => b.source).values()) {
    const tot = cua.findLast(coMoTa);
    if (tot) chon.add(tot.dir);
    const daXong = (b) => coMoTa(b) || hongTron(b);
    const cuoiLoai = cua.findLast(daXong);
    for (const ds1 of Map.groupBy(cua, (b) => b.city).values()) {
      const cuoi = ds1.findLast(daXong);
      if (!cuoi || !moTaGhiLoi(cuoi) || (cuoi !== cuoiLoai && now - cuoi.at > 7 * NGAY_MS)) continue;
      chon.add(cuoi.dir);
      dut.set(cuoi.dir, cuoi.dangGhi ? "lượt thu mới nhất hỏng, không ra mục nào (tệp mô tả ghi lỗi)" : "lượt thu mới nhất bị đứt giữa chừng (tệp mô tả ghi lỗi)");
    }
  }
  for (const b of ds) if (now - b.at <= NGAY_MS) { if (coMoTa(b)) chon.add(b.dir); else if (!hongTron(b)) pending++; }
  return { dirs: [...chon], pending, dut };
}

/** Lý do bỏ qua mà bảng khuôn ĐÃ KHAI cho loại hay khoảng ngày ấy — không phải bản phải kiểm. Mọi lý do khác là chưa kiểm được. */
const MIEN = [/^nằm trong danh sách không thu$/, /^ngoài khuôn khai rõ /];

/** Đọc đầu ra của bộ kiểm khuôn thành kết luận. Thoát 0 kèm «BỎ QUA» không phải là đạt. */
export function docKetQua(code, stdout) {
  const dong = stdout.trimEnd().split("\n");
  const cuoi = dong.at(-1) ?? "";
  if (code === 0 && cuoi.startsWith("KẾT QUẢ: ĐẠT")) return { verdict: "dat", reasons: [] };
  if (code === 0 && cuoi.startsWith("KẾT QUẢ: BỎ QUA")) {
    const lyDo = /^KẾT QUẢ: BỎ QUA \((.*)\)(?: · cảnh báo \d+)?$/.exec(cuoi)?.[1] ?? "không rõ lý do";
    return { verdict: MIEN.some((re) => re.test(lyDo)) ? "mien" : "khong-ro", reasons: [`bộ kiểm khuôn bỏ qua: ${lyDo}`] };
  }
  if (code === 1 && cuoi.startsWith("KẾT QUẢ: HỎNG"))
    return { verdict: "hong", reasons: [...new Set(dong.filter((d) => d.startsWith("LỆCH ")).map((d) => d.slice(5).replace(/^item #\d+: /, "")))] };
  return { verdict: "khong-ro", reasons: ["bộ kiểm khuôn không chạy trọn"] };
}

/** `cau`: câu lỗi của lượt mới nhất bị đứt hay hỏng trọn. Bản đạt khuôn vẫn không đạt; thư mục hỏng trọn không có gì để kiểm khuôn nên
 *  chỉ nói câu ấy. Loại bản thu đã khai không thu thì vẫn miễn. */
export const xetLuotDut = (kq, cau) => {
  if (!cau || kq.verdict === "mien") return kq;
  return { verdict: "hong", reasons: kq.verdict === "hong" && !cau.includes("không ra mục nào") ? [cau, ...kq.reasons] : [cau] };
};

/** Chạy bộ kiểm khuôn cho từng bản, `song` tiến trình cùng lúc. */
export async function kiemKhuon(dirs, { env, song = 4, hanMs = 60e3 }) {
  const ra = new Array(dirs.length);
  let i = 0;
  const mot = (dir) => new Promise((xong) => {
    const p = spawn(process.execPath, [LENH_KIEM, dir], { env, stdio: ["ignore", "pipe", "ignore"], timeout: hanMs });
    let out = "";
    p.stdout.setEncoding("utf8").on("data", (d) => { out += d; });
    p.on("error", () => xong(docKetQua(null, "")));
    p.on("close", (code) => xong(docKetQua(code, out)));
  });
  await Promise.all(Array.from({ length: Math.min(song, dirs.length) }, async () => {
    while (i < dirs.length) { const k = i++; ra[k] = await mot(dirs[k]); }
  }));
  return ra;
}

/** Nhịp bảy ngày lịch giờ VN tính cả hôm nay. Giờ của bản là lúc BẮT ĐẦU trong tệp mô tả (tên thư mục của vài bộ thu là lúc xong).
 *  Bản cách bản liền trước không quá 60 phút thuộc cùng một lượt; lượt tính cho ngày nó bắt đầu, mục và bản tính cho ngày của bản. */
export function docNhip(ds, { now }) {
  const days = Array.from({ length: 7 }, (_, k) => ({ day: ngayVn(now - (6 - k) * NGAY_MS), runs: 0, items: 0, snapshots: 0 }));
  const cua = new Map(days.map((d) => [d.day, d]));
  const ban = ds.filter((b) => now - b.at < 9 * NGAY_MS).map((b) => {
    try {
      const m = JSON.parse(readFileSync(path.join(b.dir, "manifest.json"), "utf8"));
      const t = Date.parse(m.startedAt ?? "");
      return { at: Number.isNaN(t) || t > now ? b.at : t, items: Number.isInteger(m.counts?.items) ? m.counts.items : 0 };
    } catch { return { at: b.at, items: 0 }; } // chưa có tệp mô tả vẫn là một lần gọi nguồn
  }).sort((a, b) => a.at - b.at);
  let truoc = -Infinity;
  for (const b of ban) {
    const d = cua.get(ngayVn(b.at));
    if (d) { d.snapshots++; d.items += b.items; if (b.at - truoc > MOT_LUOT_MS) d.runs++; }
    truoc = b.at;
  }
  return { days };
}

const RE_DONG = /^(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:?\d\d)) (.*)$/;
/** Dòng nhật ký có giờ; dòng không giờ (lý do xuống dòng) mang giờ của dòng trước. */
function docDong(tep, now) {
  let at = null;
  const ra = [];
  for (const l of readFileSync(tep, "utf8").split("\n")) {
    if (l.trim() === "") continue;
    const m = RE_DONG.exec(l);
    if (m) at = Date.parse(m[1].replace(/([+-]\d\d)(\d\d)$/, "$1:$2"));
    if (at === null || at <= now) ra.push({ at, chu: m ? m[2] : "" });
  }
  return ra;
}
/** Hai nhật ký của bộ canh S03 (scripts/zalo-watchdog.sh): số lần dừng khẩn trong bảy ngày, và bộ canh còn chạy không. */
export function docBoCanh({ log, alerts }, { now }) {
  let ok, bao;
  try { ok = docDong(log, now); bao = docDong(alerts, now); } catch { return { stops: 0, lastStop: null, lastOkMin: null, unknown: 0, missing: true }; }
  const gan = bao.filter((d) => d.at === null || now - d.at <= 7 * NGAY_MS);
  const dung = gan.filter((d) => /^KILL(:| TAY:)/.test(d.chu));
  const cuoi = ok.at(-1);
  const cuoiOk = cuoi && /^ok — /.test(cuoi.chu) && cuoi.at !== null;
  return {
    stops: dung.length,
    lastStop: dung.length ? ngayVn(dung.at(-1).at ?? now) : null,
    lastOkMin: cuoiOk ? (now - cuoi.at) / 60e3 : null,
    unknown: gan.length - dung.length - gan.filter((d) => /^WARN(:| )/.test(d.chu)).length + (cuoi && !cuoiOk ? 1 : 0),
    missing: false,
  };
}
