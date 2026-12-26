// dong-ngay.mjs — C2 ghi chỉ số thu thập mỗi đêm: khuôn dòng `scorecard:chuan-dau-ra` của dq_check_results, dùng chung cho bước ghi (moi-dem.mjs) và
// lệnh đếm (chuoi-dat.mjs). Mỗi nguồn đang thu một dòng mỗi ngày. «Ngày» là ngày giờ VN của GIỜ MỐC, nằm trong detail.day; không dùng giờ ghi.
// Khuôn từng trường: docs/superpowers/specs/2026-12-26-chuan-dau-ra-moi-dem-design.md. Hồ sơ: _acceptance/chuan-dau-ra-moi-dem/.
import { ngayVn } from "./ban-thu.mjs";
import { KET_LUAN, O, gopKetLuan } from "./xet.mjs";

export const TEN_KIEM = "scorecard:chuan-dau-ra";
export const PHIEN_BAN = 1;
/** Từ giờ này (giờ VN) bước hằng ngày mới đo — Mạnh duyệt 26/12/2026, Hỏi-1. */
export const GIO_MOC = 11;
/** Mốc MSD1: đạt đủ bốn chuẩn ngần này ngày liền. */
export const NGAY_DICH = 7;
export const gioMocCua = (ngay) => Date.parse(`${ngay}T${String(GIO_MOC).padStart(2, "0")}:00:00+07:00`);
export const ngayTruoc = (ngay) => new Date(Date.parse(`${ngay}T00:00:00Z`) - 864e5).toISOString().slice(0, 10);

/** Mọi dòng đã lưu, đọc được: [{ id, code, day, measuredAt, cells }]. Dòng hỏng JSON hay thiếu ngày thì bỏ: ngày ấy coi như không có số. */
export async function docDong(client) {
  const { rows } = await client.query("SELECT id, entity, detail FROM dq_check_results WHERE check_name = $1 ORDER BY id", [TEN_KIEM]);
  return rows.flatMap(({ id, entity, detail }) => {
    try {
      const d = JSON.parse(detail);
      const measuredAt = Date.parse(d.measured_at);
      return /^\d{4}-\d\d-\d\d$/.test(d.day) && !Number.isNaN(measuredAt) ? [{ id, code: entity, day: d.day, measuredAt, cells: d.cells ?? {} }] : [];
    } catch { return []; }
  });
}
export const docDangThu = async (client) =>
  (await client.query("SELECT code FROM source_registry WHERE status = 'active' ORDER BY code")).rows.map((r) => r.code);

/** Kết quả của lệnh chuẩn đầu ra dùng được không. Ném Error với câu viết sẵn, không nhắc chữ nào của lệnh. */
export function soatKetQua(j) {
  const hong = (cau) => { throw new Error(`kết quả của lệnh chuẩn đầu ra ${cau}`); };
  if (!Array.isArray(j?.sources) || Number.isNaN(Date.parse(j.now))) hong("sai khuôn");
  const thu = j.sources.filter((s) => s?.cells);
  if (!thu.length) hong("không có nguồn đang thu nào");
  for (const s of thu) {
    if (!/^S\d\d$/.test(s.code)) hong("có mã nguồn lạ");
    for (const o of Object.keys(O)) {
      const c = s.cells[o];
      if (!c) hong(`thiếu ô «${O[o]}» của ${s.code}`);
      if (!Object.values(KET_LUAN).includes(c.verdict) || !Array.isArray(c.measures) || !c.measures.length || !Array.isArray(c.reasons)) hong(`sai khuôn ở ô «${O[o]}» của ${s.code}`);
      if (gopKetLuan(c.measures.map((m) => m.verdict)) !== c.verdict) hong(`có ô «${O[o]}» của ${s.code} lệch với số đo của chính nó`);
    }
    if (!Array.isArray(s.volume?.channels) || !s.volume.channels.length) hong(`thiếu số thu ngày trước của ${s.code}`);
  }
  // Mọi nguồn đều không có bản nào để kiểm khuôn: gần như chắc là trỏ nhầm kho, không phải mọi bộ thu cùng chết.
  if (thu.every((s) => s.cells.shape.measures.every((m) => !m.denominator))) hong("không thấy bản thu nào của mọi nguồn");
  return thu;
}

/** Các dòng của một lượt đo, theo thứ tự mã. `maDangThu`: nguồn đang thu trong sổ LÚC GHI; nguồn vừa tạm dừng thì thôi, nguồn chưa được đo là lỗi. */
export function dungDong(j, maDangThu) {
  const theoMa = new Map(soatKetQua(j).map((s) => [s.code, s]));
  if (!maDangThu.length) throw new Error("sổ nguồn không có nguồn nào đang thu");
  const thieu = maDangThu.filter((m) => !theoMa.has(m));
  if (thieu.length) throw new Error(`kết quả của lệnh chuẩn đầu ra thiếu nguồn ${thieu.join(", ")}`);
  const mocMs = Date.parse(j.now);
  return maDangThu.map((code) => {
    const { cells, volume } = theoMa.get(code);
    const o = Object.fromEntries(Object.keys(O).map((k) => [k, { verdict: cells[k].verdict, measures: cells[k].measures, reasons: cells[k].reasons, note: cells[k].note ?? "" }]));
    return { check_name: TEN_KIEM, entity: code, status: Object.values(o).every((c) => c.verdict === KET_LUAN.DAT) ? "pass" : "fail",
      detail: { version: PHIEN_BAN, day: ngayVn(mocMs), measured_at: new Date(mocMs).toISOString(), cells: o, volume } };
  });
}

/** Chuỗi ngày đạt liền của một nguồn, tính lùi từ hôm nay, hay từ hôm qua khi hôm nay chưa đo.
 *  Trả { ngay, dut, thieu, oHong }: số ngày liền; ngày làm đứt; ngày ấy thiếu dòng hay hỏng ở ô nào. `dut` null: nguồn chưa có dòng nào. */
export function chuoiNgay(dong, code, homNay) {
  // hai dòng cùng ngày không xảy ra (bước ghi thay cả ngày); nếu có thì dòng ghi sau thắng
  const cua = new Map(dong.filter((d) => d.code === code && d.day <= homNay).map((d) => [d.day, d]));
  if (!cua.size) return { ngay: 0, dut: null, thieu: true, oHong: [] };
  let d = cua.has(homNay) ? homNay : ngayTruoc(homNay), ngay = 0;
  for (;; d = ngayTruoc(d), ngay++) {
    const x = cua.get(d);
    if (!x) return { ngay, dut: d, thieu: true, oHong: [] };
    const oHong = Object.keys(O).filter((k) => x.cells[k]?.verdict !== KET_LUAN.DAT);
    if (oHong.length) return { ngay, dut: d, thieu: false, oHong: oHong.map((k) => ({ o: k, verdict: x.cells[k]?.verdict ?? null })) };
  }
}
