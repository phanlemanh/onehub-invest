// s01-lich.mjs — đọc tháng lịch từ payload «calendar» của một căn chi tiết S01 (hàm thuần, không DB).
// claudedp-2911-8: nguồn có hơn một tên truy vấn lịch và đặt dữ liệu dưới những khoá khác nhau
// (…PdpAvailabilityCalendar…, …StaysPdpAtomicAvailabilityCalendar…). Bộ nạp trước đây đọc cứng
// data.node.pdpAvailabilityCalendar.calendarMonths → nguồn đổi khoá là mất hết dòng đêm (nấc 1: 0/100).

/** Một «cụm tháng» hợp lệ: mảng calendarMonths không rỗng, mỗi tháng có mảng days. */
const laCumThang = (v) =>
  Array.isArray(v?.calendarMonths) &&
  v.calendarMonths.length > 0 &&
  v.calendarMonths.every((m) => Array.isArray(m?.days));

/**
 * Tìm mọi cụm tháng hợp lệ trong payload, trả cụm nhiều tháng nhất (kiểu cũ chỉ có một cụm);
 * không có thì []. Tìm theo cấu trúc nên không phụ thuộc khoá; quét tới độ sâu `maxDepth`, chống vòng lặp.
 */
export function calendarMonthsOf(calendar, maxDepth = 8) {
  let tot = null;
  const daThay = new Set();
  const di = (v, doSau) => {
    if (!v || typeof v !== "object" || doSau > maxDepth || daThay.has(v)) return;
    daThay.add(v);
    if (laCumThang(v) && (!tot || v.calendarMonths.length > tot.calendarMonths.length)) tot = v;
    for (const x of Object.values(v)) di(x, doSau + 1);
  };
  di(calendar, 0);
  return tot ? tot.calendarMonths : [];
}
