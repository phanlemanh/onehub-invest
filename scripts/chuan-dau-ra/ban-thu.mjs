// ban-thu.mjs — BT21 lệnh kiểm chuẩn đầu ra từng nguồn: đọc bản thu trên đĩa và nhật ký bộ canh S03, CHỈ ĐỌC.
// Bộ kiểm khuôn (collector/contract/kiem.mjs, BT3) chạy như tiến trình riêng: bảng luật ranh giới không cho scripts nhập mã của
// collector. Tên thư mục mang tên nguồn thật, nên không hàm nào ở đây đưa tên thư mục hay đường dẫn vào chữ trả ra.
import { spawn } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { MOT_LUOT_MS, ngayVn } from "./xet.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const LENH_KIEM = path.join(REPO, "collector/contract/kiem.mjs");
export const NGAY_MS = 24 * 3600e3;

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

const NGAT_MS = 12 * 3600e3; // lượt dài nhất từng thấy là 10,1 giờ; quá mốc này mà chưa đóng gói thì tiến trình đã chết
const LUOT = "lượt thu mới nhất";
/** Lượt thu ấy ra sao: `undefined` đang ghi, `null` lành, chuỗi là câu lỗi. Bảng khuôn cho phép trường `error` và bản không có mục nào, nên
 *  những lượt này vẫn «đạt khuôn». Lượt ném lỗi trước khi có mục nào giữ tên `.partial` (collector/src/core/storage.ts, `giuTam`); nhiều bộ thu
 *  khác nuốt lỗi, chỉ đếm `failed`, rồi đóng gói 0 mục như bản thường. Thấy mục mà không lấy mục nào và không lỗi là hết việc, không phải hỏng. */
export function loiLuot(b, now) {
  const tep = path.join(b.dir, "manifest.json");
  if (!existsSync(tep)) return now - b.at > NGAT_MS ? `${LUOT} bị ngắt, không có tệp mô tả` : undefined;
  let m = null;
  try { m = JSON.parse(readFileSync(tep, "utf8")); } catch { /* vỡ JSON: bộ kiểm khuôn báo */ }
  if (b.dangGhi) return m?.error || now - b.at > NGAT_MS ? `${LUOT} hỏng, không ra mục nào${m?.error ? " (tệp mô tả ghi lỗi)" : ""}` : undefined;
  if (m?.error) return `${LUOT} bị đứt giữa chừng (tệp mô tả ghi lỗi)`;
  if (m?.counts?.items !== 0) return null;
  const { discovered, failed = m.counts.failed } = m.coverage ?? {};
  return failed > 0 || !(discovered > 0) ? `${LUOT} hỏng, không ra mục nào (${failed ?? 0} lần lỗi, thấy ${discovered ?? 0} mục)` : null;
}

/** Lô cuối của một lượt chia lô (bộ thu chi tiết S01) chỉ còn những mục lỗi dai: căn lỗi không vào danh sách đã thu nên quay lại ở lô sau, lô ấy ra
 *  0 mục rồi vòng lô dừng. Lượt ấy lành. Nguồn chặn giữa các lô thì khác: lô 0 mục có nhiều lỗi hơn lô ngay trước, hoặc chính lô ngay trước cũng lấy được ít hơn số lỗi. */
function chiConLoiDai(b, truoc) {
  if (!truoc || b.dangGhi || !coMoTa(truoc) || b.at - truoc.at > MOT_LUOT_MS) return false;
  const doc = (x) => { const m = JSON.parse(readFileSync(path.join(x.dir, "manifest.json"), "utf8")); return { error: m.error, muc: m.counts.items, loi: m.coverage?.failed ?? m.counts.failed ?? 0 }; };
  try {
    const [t, c] = [doc(truoc), doc(b)];
    return !t.error && !c.error && c.muc === 0 && c.loi > 0 && c.loi <= t.loi && t.muc > t.loi;
  } catch { return false; }
}

const HAI_LICH = new Set(["S01", "S09"]);
const laGiuaTuan = (at) => { const d = new Date(at + 7 * 3600e3); return d.getUTCDay() === 3 && d.getUTCHours() === 20; };
/** Hai nguồn có hai lịch thu dùng chung một tên thư mục: S09 có quỹ căn hằng tuần và danh bạ căn, toà hằng tháng, phân biệt bằng loại của mục đầu;
 *  S01 có lượt tuần nhiều trang và lượt thử một trang hằng ngày (scripts/smoke-daily.sh), phân biệt bằng ghi chú số trang của bộ thu.
 *  Từ ZC42 tệp ấy quét đủ trang vào thứ Tư: bản nhiều trang bắt đầu 20:00–20:59 thứ Tư giờ VN là lượt giữa tuần, xét dấu hỏng riêng. Gộp vào
 *  lượt tuần thì thứ Tư lành xoá dấu của Chủ nhật hỏng, và làm lượt Chủ nhật hỏng kế tiếp trông như chưa tới hạn (denHanTuan).
 *  Trả "tuan", "giua-tuan", "khac", hay null khi lượt không để lại gì để đọc (một trang mà 0 mục có thể là lượt tuần hỏng ngay trang đầu). */
function lichThu(b) {
  try {
    const m = JSON.parse(readFileSync(path.join(b.dir, "manifest.json"), "utf8"));
    if (b.code === "S01") {
      const trang = /^(\d+) trang /.exec((m.coverage?.notes ?? []).find((n) => /^\d+ trang /.test(n)) ?? "")?.[1];
      return trang === undefined || (Number(trang) <= 1 && m.counts?.items === 0) ? null : Number(trang) > 1 ? (laGiuaTuan(b.at) ? "giua-tuan" : "tuan") : "khac";
    }
    const t = JSON.parse(gunzipSync(readFileSync(path.join(b.dir, m.files.find((f) => /^items/.test(f.name)).name))));
    return (Array.isArray(t) ? t : t.items)[0].kind === "quy-can" ? "tuan" : "khac";
  } catch { return null; }
}
/** Lượt tuần tới hạn khi lượt tuần lành gần nhất đã hơn 6,5 ngày (lượt thử ngay trước đó cách 6 ngày). Tuần trước hỏng rồi chạy bù muộn thì khoảng
 *  ấy ngắn hơn, nên cũng tới hạn khi đúng chỗ của lịch: 7 ngày, xê dịch 12 giờ, sau một lượt tuần đã biết, kể cả lượt hỏng, mà chưa có lượt tuần
 *  lành nào trong nửa tuần trước đó. `tuan`: các lượt tuần đã biết trước `b`, cũ trước. */
const DEN_HAN_TUAN_MS = 6.5 * NGAY_MS, XE_DICH_MS = NGAY_MS / 2;
function denHanTuan(b, tuan, loi) {
  const lanh = tuan.findLast((x) => loi(x) === null);
  if (lanh && b.at - lanh.at >= DEN_HAN_TUAN_MS) return true;
  return !(lanh && b.at - lanh.at < 3.5 * NGAY_MS) && tuan.some((x) => Math.abs(b.at - x.at - 7 * NGAY_MS) <= XE_DICH_MS);
}

/** Bản phải kiểm khuôn: bản mới nhất CÓ tệp mô tả của mỗi loại, của từng thành phố và từng lịch thu trong loại ấy, cộng mọi bản trong 24 giờ.
 *  `pending`: bản trong 24 giờ còn đang ghi. `dut`: thư mục → câu lỗi, khi lượt mới nhất của một thành phố hay một lịch thu là lượt hỏng (lượt sau
 *  tốt ở nơi khác hay lịch khác không xoá được dấu). Thành phố, lịch thu đứng quá `hanMs` thì thôi xét, trừ khi nó là lượt mới nhất của cả loại.
 *  Lượt hỏng không để lại gì thì tính là lượt tuần nếu lúc ấy lượt tuần đã tới hạn (denHanTuan), và chỉ lượt tuần lành mới xoá dấu; chưa tới hạn thì lượt lành
 *  kế tiếp ở cùng thành phố xoá dấu. */
export function chonBanKiem(ds, { now, hanMs = 7 * NGAY_MS }) {
  const chon = new Set();
  const dut = new Map();
  const nho = new Map(), truoc = new Map();
  let pending = 0;
  const loi = (b) => { if (!nho.has(b)) { const cau = loiLuot(b, now); nho.set(b, cau && chiConLoiDai(b, truoc.get(b)) ? null : cau); } return nho.get(b); };
  for (const cua of Map.groupBy(ds, (b) => b.source).values()) {
    const theoNoi = [...Map.groupBy(cua, (b) => b.city).values()];
    for (const noi of theoNoi) noi.forEach((b, i) => truoc.set(b, noi[i - 1]));
    const cuoiLoai = cua.findLast((b) => loi(b) !== undefined);
    const tot = cua.findLast(coMoTa);
    if (tot) chon.add(tot.dir);
    for (const noi of theoNoi) {
      const gan = noi.filter((b) => b === cuoiLoai || now - b.at <= hanMs);
      const tuanDaBiet = [];
      const lich = new Map(HAI_LICH.has(noi[0].code) ? noi.map((b) => {
        const l = lichThu(b) ?? (loi(b) && denHanTuan(b, tuanDaBiet, loi) ? "tuan" : null);
        if (l === "tuan") tuanDaBiet.push(b);
        return [b, l];
      }) : []);
      for (const dong of [gan, ...["tuan", "giua-tuan", "khac"].map((l) => gan.filter((b) => lich.get(b) === l))]) {
        const lanh = dong.findLast(coMoTa);
        if (lanh) chon.add(lanh.dir);
        const cuoi = dong.findLast((b) => loi(b) !== undefined);
        if (!cuoi || !loi(cuoi)) continue;
        chon.add(cuoi.dir);
        dut.set(cuoi.dir, loi(cuoi));
      }
    }
  }
  for (const b of ds) if (now - b.at <= NGAY_MS) { if (coMoTa(b)) chon.add(b.dir); else if (loi(b) === undefined) pending++; }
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

/** `cau`: câu lỗi của lượt mới nhất. Bản đạt khuôn vẫn không đạt; lượt không ra mục nào hay bị ngắt không có gì để kiểm khuôn nên
 *  chỉ nói câu ấy. Loại bản thu đã khai không thu thì vẫn miễn. */
export const xetLuotDut = (kq, cau) => {
  if (!cau || kq.verdict === "mien") return kq;
  return { verdict: "hong", reasons: kq.verdict === "hong" && cau.includes("đứt giữa chừng") ? [cau, ...kq.reasons] : [cau] };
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

/** Số thu của ngày VN trọn gần nhất: { day, runs, items, snapshots, unreadable }. Cùng cách đếm lượt và ngày với docNhip; khác ở chỗ bản không đọc
 *  được số mục thì đếm vào `unreadable` chứ không thành 0 mục, và `items` null khi có bản mà không bản nào đọc được. */
export function docSoThu(ds, { now }) {
  const day = ngayVn(now - NGAY_MS);
  const docDuoc = (b) => {
    try { return Number.isInteger(JSON.parse(readFileSync(path.join(b.dir, "manifest.json"), "utf8")).counts?.items); } catch { return false; }
  };
  const { days } = docNhip(ds, { now });
  const d = days.find((x) => x.day === day);
  const hong = docNhip(ds.filter((b) => now - b.at < 3 * NGAY_MS && !docDuoc(b)), { now }).days.find((x) => x.day === day).snapshots;
  return { day, runs: d.runs, items: d.snapshots && d.snapshots === hong ? null : d.items, snapshots: d.snapshots, unreadable: hong };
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
