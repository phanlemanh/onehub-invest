# HT44 — Thước chm_api sau khi insights trả 410 (chm-api-sau-insights-410)

Hàng HT44 của `docs/plan/lo-trinh.json` (đợt `quan-ly-khach-api-2811`, T2, ba tiêu chí, mốc MSA hạn 09/12): «Thước chm_api của hồ sơ
chuyển hướng mã thị trường chạy xanh trở lại trên main». Bắt khi: executor `chm_api` xanh trên main sau khi `/v1/markets/:id/insights`
trả 410; ca chiều đỏ còn đỏ đúng chỗ. Căn cứ: hợp đồng mới từ Cổng Bằng chứng HT20 (Ngoài-1) — HT20 gỡ đường insights (410 cho mọi
mã, không truy vấn), ô insights của ma trận 9 ô `CHM-AC-7/8 data-api` trong `app/tests/chuyen-huong-ma-thi-truong.itest.tsx` còn đòi
200 có dữ liệu.

## Phương án

- Ô insights giữ chỗ trong ma trận 9 ô (số ô không đổi, `soO === 9`) nhưng đo đúng hợp đồng hôm nay: 410 cho cả mã ngắn lẫn mã dài,
  thân giống hệt. Không có dữ liệu để đột biến «bỏ đổi mã» bắt, nên ô này ra khỏi vòng đột biến; tám ô còn lại giữ nguyên đột biến
  (chiều đỏ).
- Không sửa cây hồ sơ đã ký `_acceptance/chuyen-huong-ma-thi-truong/`. Không sửa mã data-api.
- Mở lại phạm vi 04/12 (Mạnh): 064 đã áp ở mọi DB, nên `scripts/chuyen-huong-ma-thi-truong/acceptance.mjs` được sửa ở hai chỗ:
  `maDai()` lấy 32 mã dài từ `ma-dai-32.json` khi DB nguồn không còn mã dài (đối chiếu từng mã có mã ngắn tương ứng); và
  `dungTruoc064()` đưa bản gốc dùng một lần về trước 064 — gỡ dòng theo khoá ngoại trỏ tới 32 thị trường về NULL, đổi ngược các cột
  chữ và mảng mà 064 đổi xuôi, đổi khoá `areas` về mã dài. Trạng thái «sau» vẫn áp CHÍNH tệp 064 lên bản đó.

## Bảng phủ ca

| Chiều | Giá trị | Số | Ai đọc phía sau |
|---|---|---|---|
| Ô của ma trận | 8 ô có dữ liệu · ô insights (410) | 9 | executor chm_api, lượt ghim lại |
| Trạng thái | trước 064 · sau 064 | 2 | chm_api |
| Đột biến | 8 ô có dữ liệu bị bắt · ô insights không đột biến | 2 | chiều đỏ |
| Nguồn bản gốc | DB còn 32 mã dài · DB đã áp 064 (0 mã dài, 3027 phường + 9 tin treo dưới 32 thị trường, đo 04/12) | 2 | maDai, dungTruoc064 |

Ngoài phạm vi, vì: dựng lại đường insights (HT20 đã gỡ có chủ đích).

## Đặc tả UX

Bỏ: thước test, không màn (sổ: `bỏ đặc-tả-UX`).
