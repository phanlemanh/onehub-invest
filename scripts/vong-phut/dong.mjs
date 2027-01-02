// dong.mjs — BT37 biểu đồ vòng phút: câu đo một ngày và khuôn dòng `s03-vong-phut` của dq_check_results. Thuần, không chạm DB.
// «Đăng», «hiện», «cổng hiện được» là của thước TT1 (pipeline/sql/460_thuoc-do-tre.sql); ở đây chỉ thay phần gộp cuối để thêm mốc cắt.
// Mỗi ngày đăng (giờ VN) một dòng. Thiết kế: docs/superpowers/specs/2027-01-01-bieu-do-vong-phut-design.md.
export const TEN_KIEM = "s03-vong-phut";
export const PHIEN_BAN = 1;
/** Đo lùi ngần này ngày; cũng là số ngày nhiều nhất dựng lại được. */
export const SO_NGAY_DO = 28;
/** Từ giờ này (giờ VN) bước hằng ngày mới đo: sau lượt nạp 00:00, trước buổi sáng. */
export const GIO_DO = 5;
/** Đích của thước TT1 cho S03, phút. */
export const DICH = Object.freeze({ p50: 10, p90: 30 });
/** Số ngày trước dùng để biết ngày thường nhận bao nhiêu bài. */
export const NGAY_TRUNG_VI = 14;

export const congNgay = (ngay, k) => new Date(Date.parse(`${ngay}T00:00:00Z`) + k * 864e5).toISOString().slice(0, 10);
export const dauNgay = (ngay) => Date.parse(`${ngay}T00:00:00+07:00`);
export const ngayVn = (ms) => new Date(ms + 7 * 3600e3).toISOString().slice(0, 10);
/** Ngày đăng `ngay` chốt từ 00:00 ngày D+2 giờ VN: hết ngày hôm sau. */
export const daChot = (ngay, luc) => luc >= dauNgay(congNgay(ngay, 2));

const MOC_GOP = "\nSELECT nguon, to_char(ngay, 'YYYY-MM-DD') AS ngay,";
const HAN = "(ngay + 2)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh'";
/** Câu 460 với phần gộp cuối thay bằng bốn nhóm của một ngày S03. `cat: false` bỏ mốc cắt, chỉ cho phép thử so với TT1. */
export function cauNgay(sql460, { cat = true } = {}) {
  const [dau, duoi, ...thua] = sql460.split(MOC_GOP);
  if (duoi === undefined || thua.length) throw new Error("câu đo của TT1 đổi khuôn: không thấy đúng một phần gộp cuối");
  const phut = "extract(epoch FROM hien - dang) / 60";
  const kip = cat ? `hien < ${HAN}` : "hien IS NOT NULL";
  return `${dau}
SELECT to_char(ngay, 'YYYY-MM-DD') AS ngay, count(*)::int AS tong,
  count(*) FILTER (WHERE ${kip})::int AS n,
  percentile_cont(0.5) WITHIN GROUP (ORDER BY ${phut}) FILTER (WHERE ${kip}) AS p50,
  percentile_cont(0.9) WITHIN GROUP (ORDER BY ${phut}) FILTER (WHERE ${kip}) AS p90,
  count(*) FILTER (WHERE ${kip} AND ${phut} <= ${DICH.p50})::int AS kip10,
  count(*) FILTER (WHERE ${kip} AND ${phut} <= ${DICH.p90})::int AS kip30,
  count(*) FILTER (WHERE hien IS NOT NULL AND NOT (${kip}))::int AS muon,
  count(*) FILTER (WHERE hien_duoc AND hien IS NULL)::int AS cho,
  count(*) FILTER (WHERE NOT hien_duoc)::int AS chua_hien
FROM t WHERE nguon = 'S03'
GROUP BY ngay ORDER BY ngay`;
}

const tron1 = (x) => (x == null ? null : Math.round(Number(x) * 10) / 10);
const RONG = { n: 0, p50: null, p90: null, kip10: 0, kip30: 0, muon: 0, cho: 0, chua_hien: 0 };

/** Bài của ngày dưới nửa trung vị các ngày trước. `truoc` không gồm ngày đang xét. */
export function thieuBai(bai, truoc) {
  if (!truoc.length) return false;
  const s = [...truoc].sort((a, b) => a - b), g = s.length >> 1;
  return bai < (s.length % 2 ? s[g] : (s[g - 1] + s[g]) / 2) / 2;
}

/**
 * `detail` của một ngày. `moi`: dòng câu đo trả (vắng: ngày không có tin); `cu`: detail đã lưu của ngày ấy.
 * Ngày đã chốt giữ n, hai số phút và hai số kịp của dòng cũ. Tin hiện được thêm sau khi chốt là tin muộn, kể cả khi câu đo xếp nó vào «kịp» vì giờ đủ
 * trường cũ; số muộn không giảm khi tin muộn bị gỡ. Tin lên kịp bị gỡ sau khi chốt không được trừ vào tin muộn mới, nên số muộn ít nhất bằng số câu đo xếp vào «muộn».
 */
export function gopDong({ ngay, moi = RONG, cu = null, bai, baiTruoc, doi, luc, dungLai = false }) {
  const so = { n: moi.n, p50: tron1(moi.p50), p90: tron1(moi.p90), kip10: moi.kip10, kip30: moi.kip30, muon: moi.muon };
  if (cu?.chot) {
    const { n, p50, p90, kip10, kip30, muon } = cu.chu;
    Object.assign(so, { n, p50, p90, kip10, kip30, muon: Math.max(muon, moi.muon, moi.n + moi.muon - n) });
  }
  return {
    v: PHIEN_BAN, ngay, do_luc: new Date(luc).toISOString(), chot: daChot(ngay, luc), dung_lai: cu?.chot ? cu.dung_lai : dungLai,
    bai, thieu_bai: thieuBai(bai, baiTruoc), chua_hien: moi.chua_hien, chu: { ...so, cho: moi.cho }, anh: null, doi,
  };
}

/** Các lần đổi công tắc theo ngày giờ VN. `dong`: [{ che_do, at }] theo thứ tự ghi; giá trị lạ đọc là `tat` như bên dùng; ghi lại cùng giá trị thì bỏ. */
export function doiCongTac(dong, ten, cheDo) {
  let truoc = "tat";
  return dong.flatMap(({ che_do, at }) => {
    const toi = cheDo.includes(che_do) ? che_do : "tat", tu = truoc;
    truoc = toi;
    const luc = new Date(at).getTime();
    return toi === tu ? [] : [{ ngay: ngayVn(luc), ten, tu, toi, luc: new Date(luc).toISOString() }];
  });
}
