// phu.mjs — BT6 so-luot-chay-moi-job: so lịch đang cài với hai danh sách khai báo, nói sổ phủ bao nhiêu lịch và gọi tên phần còn lại. Hàm thuần.
import { bamNgan, khopTen } from "./lich.mjs";

const moiNhanMotLan = (ds) => [...new Map(ds.map((m) => [m.label, m])).values()];

/** `lich`: kết quả docLich. `la`: lịch đang cài mà không khai (băm nhãn); `vang`: lịch khai mà không cài; `trung`: hai tệp lịch cùng nhãn; `hong`: tệp lịch không đọc được. */
export function doPhu(lich, { MUC, CHUA_IN }) {
  const doc = lich.filter((l) => l.label);
  const caiDat = (m) => doc.some((l) => khopTen(l.label, m.label));
  const coMuc = moiNhanMotLan(MUC);
  const coSo = coMuc.filter(caiDat);
  const chuaCo = CHUA_IN.filter(caiDat);
  const khai = [...coMuc, ...CHUA_IN];
  const la = doc.filter((l) => !khai.some((m) => khopTen(l.label, m.label))).map((l) => bamNgan(l.label));
  const trung = khai.filter((m) => doc.filter((l) => khopTen(l.label, m.label)).length > 1).map((m) => m.schedule);
  const vang = khai.filter((m) => !caiDat(m)).map((m) => m.schedule);
  const hong = lich.filter((l) => l.loi).map((l) => l.loi);
  return {
    tong: lich.length, coSo: coSo.map((m) => m.schedule), chuaDo: chuaCo.filter((m) => !m.running), chayLienTuc: chuaCo.filter((m) => m.running),
    la, vang, trung, hong, ma: la.length || vang.length || trung.length || hong.length ? 1 : 0,
  };
}

/** Các dòng in ra màn hình: `ra` là kết quả, `loi` là chỗ phải sửa. */
export function dongPhu({ tong, coSo, chuaDo, chayLienTuc, la, vang, trung, hong }) {
  return {
    ra: [
      `sổ phủ ${coSo.length} trên ${tong} lịch · chưa đo ${chuaDo.length} · chạy liên tục ${chayLienTuc.length}`,
      ...[...chuaDo, ...chayLienTuc].map((m) => `${m.schedule}: ${m.reason} — ${m.lane}`),
    ],
    loi: [...la.map((b) => `lịch lạ: ${b}`), ...vang.map((t) => `lịch vắng: ${t}`), ...trung.map((t) => `lịch trùng nhãn: ${t}`), ...hong],
  };
}
