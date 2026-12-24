// PL22: 5 phút một lượt nhanh, tính cả lượt bị bỏ khi bước 15 phút (ảnh, giá mồi, hạng giá) chạy lấn và lúc đẩy riêng phải nhường đồng bộ thường.
// Bài tới đều trong ngày (không dùng giờ bài thật), nên chỉ để thấy phần cộng thêm của việc nhường. Đơn vị giây.
const NGAY = 86400, pp = (a, q) => { const s = a.sort((x, y) => x - y); return (s[Math.floor(q * (s.length - 1))] / 60).toFixed(1); };
function chay({ san, day, phu, dbChay, tron, lech }) {
  const dongBo = []; // lượt thường: hẹn 15 phút, 03:00 chép trọn
  for (let t = lech; t < NGAY; t += 900) { const dai = t >= 10800 && t < 11700 ? tron : dbChay; const bd = Math.max(t, dongBo.at(-1)?.[1] ?? 0); if (dongBo.length && bd > t + 899) continue; dongBo.push([bd, bd + dai]); }
  const len = []; let ranh = 0, phuCuoi = -900, boNap = 0, nhuong = 0, luot = 0;
  for (let t = 0; t < NGAY; t += 300) {
    if (ranh > t) { boNap++; continue; }
    luot++; let xong = t + san; const gap = dongBo.find(([a, b]) => a < xong + day && b > xong);
    if (gap) nhuong++; else { len.push([t, xong + day]); xong += day; }
    if (t - phuCuoi >= 900) { xong += phu; phuCuoi = t; }
    ranh = xong;
  }
  const th = dongBo.map(([a, b]) => [a - san, b]); // lượt thường mang theo tin đã sẵn sàng trước lúc nó đọc
  const cho = [];
  for (let b = 0; b < NGAY - 7200; b += 7) { const m1 = b + 30; const x = Math.min(len.find(([t]) => t >= m1)?.[1] ?? 9e9, 9e9); const nap = m1 + 0; const y = th.find(([a]) => a >= Math.ceil(nap / 300) * 300)?.[1] ?? 9e9; cho.push(Math.min(x, y) - b); }
  return `p50 ${pp(cho, 0.5)} · p90 ${pp(cho, 0.9)} · p95 ${pp(cho, 0.95)} · lâu nhất ${pp(cho, 1)} phút · lượt chạy ${luot}, bỏ vì lượt trước chưa xong ${boNap}, nhường đồng bộ ${nhuong}`;
}
for (const [ten, o] of [["không nhường, không bước 15 phút", { san: 150, day: 60, phu: 0, dbChay: 0, tron: 0 }], ["máy thu, tăng dần 130 s", { san: 150, day: 60, phu: 150, dbChay: 130, tron: 800 }], ["máy thu, tăng dần 60 s", { san: 150, day: 30, phu: 150, dbChay: 60, tron: 800 }], ["máy thu, bước 15 phút tách khoá", { san: 150, day: 60, phu: 0, dbChay: 130, tron: 800 }], ["chưa bật tăng dần, lượt thường 800 s", { san: 150, day: 60, phu: 150, dbChay: 800, tron: 800 }]])
  for (const lech of [0, 150]) console.log(`${ten}, đồng bộ lệch ${lech} s: ${chay({ ...o, lech })}`);
