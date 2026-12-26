// GT6 E8 (AC-8): cặp TIN còn sót trong một nhóm (người, loại, mã, thêm tầng khi cần). Xét từng cặp, không xét cả nhóm: nhóm có một tin khác
// diện tích không được che hai tin còn lại chỉ khác giá (lỗi thước vòng 3). Hàm thuần, tệp chỉ có hàm nên import được.
const TEN = { dt: "khác diện tích", pn: "khác số phòng", pk: "khác phân khu" };
/** Lý do hai tin không gộp được (Hỏi-5: bằng nhau hoặc thiếu một bên thì hợp); null = hợp. */
export function lyDoTach(x, y) {
  for (const f of ["dt", "pn", "pk"]) if (new Set([...x[f], ...y[f]]).size > 1) return TEN[f];
  return null;
}
/** @param {Array<{gia: string|null, dt: any[], pn: any[], pk: any[]}>} ds tin của một nhóm */
export function capTrongNhom(ds) {
  const ra = { chiKhacGia: [], lyDo: {} };
  for (let i = 0; i < ds.length; i++) for (let j = i + 1; j < ds.length; j++) {
    const l = lyDoTach(ds[i], ds[j]) ?? (ds[i].gia === ds[j].gia ? "cùng giá, bản chữ khác" : null);
    if (l) ra.lyDo[l] = (ra.lyDo[l] ?? 0) + 1; else ra.chiKhacGia.push([ds[i], ds[j]]);
  }
  return ra;
}
