// quyet.mjs — BT7: một đợt snapshot thì chạy bước nào, theo thứ tự nào. Thuần hàm: không đọc đĩa, DB, đồng hồ.
// Không nhận log hay sổ lượt chạy làm đầu vào: bóng không được nhìn việc lệnh cũ đã làm.
import { CHUOI } from "./chuoi.mjs";
import { CHO_GHI_DO } from "./dot.mjs";

const PHUT = 60_000;
/** Các vùng còn lại đều không có dữ liệu trong 7 ngày trước: im chừng này là đủ. */
const CHO_VUNG_RONG = 5 * PHUT;
/** Còn vùng thường có dữ liệu mà chưa thấy: im chừng này thì chạy phần đã có. */
const CHO_VUNG_THIEU = 60 * PHUT;

const congGio = (gio, cho) => new Date(gio.getTime() + cho);

/**
 * @param d       đợt của dot.mjs
 * @param dsVung  vùng đang chạy, đúng thứ tự lệnh cũ dùng
 * @param vungBiet  mọi vùng trong sổ, ở bất kỳ trạng thái nào
 * @param ganDay  vùng thường có dữ liệu trước đợt, của vungGanDay; rỗng là không biết
 */
export function quyetDot(d, { dsVung, vungBiet, ganDay, now }) {
  const cuoi = d.snap.at(-1);
  const boQua = { decision: "skip", reason: "khong-phai-luot-hang-ngay", eligibleAt: cuoi.finishedAt };
  // Ghi chú mở đầu bằng chữ không phải vùng: đợt thu số, thu đuôi, bù từ sổ.
  if (d.ghiChu.some((v) => !vungBiet.has(v))) return boQua;

  // Chưa có lượt hằng ngày nào trước nó thì không biết vùng nào mới hay luôn rỗng: coi mọi vùng là thường có dữ liệu.
  const thuong = ganDay.size === 0 ? new Set(dsVung) : ganDay;
  // Dãy vùng đã thu, kể cả vùng lỗi (có ghi chú, không có snapshot). Vùng tắt giữa lượt thì bỏ ra khỏi dãy.
  const day = [...new Set([...d.ghiChu, cuoi.vung])].filter((v) => dsVung.includes(v));
  // Vùng vừa bật chưa từng có snapshot thì không đòi nó có mặt trong dãy.
  const sosanh = dsVung.filter((v) => day.includes(v) || thuong.has(v));
  const nap = dsVung.flatMap((v) => d.snap.filter((s) => s.vung === v));
  // Lượt hằng ngày luôn thu từ vùng đầu danh sách, và có ghi chú của nó kể cả khi nó lỗi hay rỗng.
  if ((day.length > 0 && day[0] !== dsVung[0]) || !day.every((v, i) => v === sosanh[i])) return boQua;
  // Mọi vùng đã có snapshot vừa bị tắt: bộ thu đọc danh sách từ đầu nên có thể vẫn đang thu tiếp. Chờ như còn vùng thiếu rồi mới bỏ qua.
  if (nap.length === 0) {
    const het = congGio(cuoi.finishedAt, CHO_VUNG_THIEU);
    return now < het ? { decision: "wait" } : { ...boQua, eligibleAt: het };
  }

  const sau = dsVung.slice(dsVung.indexOf(day.at(-1)) + 1);
  const cho = sau.length === 0 ? 0 : sau.some((v) => thuong.has(v)) ? CHO_VUNG_THIEU : CHO_VUNG_RONG;
  const eligibleAt = congGio(cuoi.finishedAt, cho);
  if (now < eligibleAt) return { decision: "wait" };
  return {
    decision: "run",
    snap: nap.map((s) => s.id),
    regions: [...dsVung],
    missing: dsVung.filter((v) => thuong.has(v) && !nap.some((s) => s.vung === v)),
    steps: [...nap.map((s) => ({ step: "nap", snapshotId: s.id })), ...CHUOI.steps.map((step) => ({ step, snapshotId: null }))],
    eligibleAt,
  };
}

/** Manifest không đọc được: bỏ qua, gọi tên. */
export const quyetHong = (h) => ({ decision: "skip", reason: "manifest-hong", eligibleAt: congGio(h.at, CHO_GHI_DO) });
