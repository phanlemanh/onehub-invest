// dead-man-hen-gio.mjs — canh chính bộ hẹn giờ của job dead-man (HT114). Thuần, không I/O: đầu vào là danh sách lượt
// `workflow_dispatch` gần nhất của dead-man.yml, đầu ra là bộ hẹn giờ đang sống, đã ngừng, hay chưa đủ để nói. Chỉ import
// node:* hay đường tương đối (job chạy trên runner GitHub không `npm ci`).
import { LoiKhuon } from "./dead-man.mjs";

/**
 * Ngưỡng của bộ hẹn giờ — chỗ duy nhất. Nhịp khai 15′: `ngungPhut` là bốn nhịp không tới; `lienPhut` là khoảng tối đa giữa
 * hai lượt gọi liền nhau để tin là nhịp thật, không phải một lượt bấm tay.
 */
export const NGUONG_HEN_GIO = Object.freeze({ ngungPhut: 60, lienPhut: 20 });

export const KHOA_HEN_GIO = "dm-hen-gio";

/** Đường đọc (GET) mười lượt gọi gần nhất. */
export const DUONG_LUOT_GOI = "repos/phanlemanh/onehub-invest/actions/workflows/dead-man.yml/runs?event=workflow_dispatch&per_page=10";

/** Trả lời của GitHub → giờ tạo từng lượt; kết cục nào cũng tính, vì được tạo tức là bộ hẹn giờ đã gọi. Sai khuôn → ném. */
export function docLuotGoi(json) {
  const luot = json?.workflow_runs;
  if (!Array.isArray(luot)) throw new LoiKhuon("workflow_runs: không phải mảng");
  return luot.map((l) => {
    const gio = l?.created_at;
    if (typeof gio !== "string" || !Number.isFinite(Date.parse(gio))) throw new LoiKhuon("created_at: không phải chuỗi giờ ISO");
    return new Date(gio);
  });
}

const phutGiua = (sau, truoc) => (sau.getTime() - truoc.getTime()) / 60000;

/**
 * "ngung": không lượt nào, hay lượt gần nhất quá `ngungPhut`. "song": hai lượt gần nhất cách không quá `lienPhut`.
 * "chua-ro": có lượt mới nhưng chưa thành nhịp (bấm tay, hay nhịp đầu tiên sau khi sống lại) — giữ nguyên issue.
 */
export function xetHenGio({ luot, bayGio }) {
  const [cuoi, truoc] = [...luot].sort((a, b) => b - a);
  if (!cuoi || phutGiua(bayGio, cuoi) > NGUONG_HEN_GIO.ngungPhut) return "ngung";
  if (truoc && phutGiua(cuoi, truoc) <= NGUONG_HEN_GIO.lienPhut) return "song";
  return "chua-ro";
}
