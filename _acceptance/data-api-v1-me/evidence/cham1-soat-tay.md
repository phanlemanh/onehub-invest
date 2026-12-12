# Soát tay của M5 chấm-1 — PB28 đường /v1/me cho khách, S4 vòng 2 tại 27805eaf

Chỉ đọc mã, không import probe, không chạy thêm lệnh ngoài executor của hồ sơ.

## Năm điểm vòng 1 (hết / còn / mới)

| Điểm | Trạng thái | Căn cứ trong `data-api/test/v1-me.test.ts` |
|---|---|---|
| (1) lượt dùng qua câu ghi thật | hết | `ghiLuot` (dòng 80–89) gọi `q.demLuot` mỗi lượt và `lh.giaLienHe`; AC-1 gọi thật `/v1/markets` (dòng 225) |
| (2) E6 đủ hai ô | hết | dòng 599 «(a) valid_to quá khứ», dòng 600 «(b) valid_from tương lai» |
| (3) E5 soát tiền tố ba khoá, không phân biệt hoa thường | hết | `biMat` dòng 558–561 có `tienToKhoa` của k, k2, khac; `soatLo` hạ chữ thường hai phía (dòng 209, 211); chiều đỏ cấy `data.key.prefix` thường (573) và viết hoa (574) |
| (4) chiều đỏ có ghim cho E1–E4, E6, E8 | hết | mỗi thông điệp ghim có ca đỏ: «usage.calls 3 ≠ 2», «còn lại âm», «bị tính hạn mức: 429», «chế độ mở trả 200 không khoá», «trần không thoả thuận phải null», «đọc hỏng trả 200», «pool bọc không đếm được» |
| (5) E4 đếm 6 ô | hết | `soO` cộng theo từng ô, `if (soO !== 6)` gom lỗi rồi assert |

## Tham số `now` của `taoMeRoute`

- App gắn `meRoute = taoMeRoute(async () => pool)` (routes/me.ts dòng 77): bản chạy thật dùng `Date.now` mặc định.
- Handler không đọc query, param, header hay thân request nào; `day` chỉ suy từ `now()`. Bộ ghi lượt (`taoQuota`) có đồng hồ
  riêng. Không có đường nào để lời gọi thật đổi ngày tính hạn mức.
- Ca chiều đỏ «cộng mọi khách» của E2 (dòng 289–316): đồng hồ route dời 3650 ngày nên ngày ấy chỉ có ba dòng của ca (A 2, A2 1,
  B 7); tổng cả ngày đo từ bảng (`tongNgay`) bằng 10 và thông điệp «PB28 lượt lẫn khách khác: 10 ≠ 3» được chọn theo số đo,
  không gán theo giá trị. Ca vẫn chứng đúng điều eval hứa. Khác chữ eval một chỗ nhỏ: hàng «hôm qua» tính từ đồng hồ đã dời
  (`T − 86400000`), không từ `now` thật.

## Mục mới của hội đồng đã đối chiếu mã

Ngoài-1 (khách không trần thấy `usage.calls = 0`) đúng với mã: `quota.ts` dòng 75 `if (!k || k.dailyCallQuota == null) return next();`
bỏ qua `demLuot`, nên khách không trần không có dòng lượt nào để `/v1/me` đọc.
