# PB40 ảnh tin chạy thật qua API — thiết kế

Hồ sơ: `_acceptance/anh-tin-chay-that-qua-api/` · hạng T3 · hàng vận hành · mốc MSA-sau.

## 1. Đích và số trên màn

`/v1/listings` trên vnre.io hôm nay trả `media: null` cho 100% tin. Đích: tỉ lệ tin có `media` khác null đi từ 0% lên con số
đo thật, ghi cạnh số kỳ vọng từ cloud. Mã đã có và đã ký (AC1 lệnh dựng + bảng + sync, PB4 bộ đọc data-api, AC4 cờ cổng ảnh);
thiếu là sáu việc vận hành chưa từng chạy.

## 2. Sáu bước, mỗi bước một lời

| Bước | Việc | Ai ghi | Lùi |
|---|---|---|---|
| 1 | DDL `media_public` + quyền `sync_swap`, một giao dịch | Management API | `DROP TABLE IF EXISTS media_public` |
| 2 | Thùng Storage công khai, chỉ `image/webp`, trần cỡ tệp | Storage API | xoá thùng (rỗng) |
| 3a | Lô thử `--ban-chep --dich thu-muc`: đo giá, tỉ lệ; không DB chung, không cloud | Mac mini, khoá s4 | xoá DB lượt |
| 3b | Lượt đủ `--dich supabase` trên DB chung theo trần đã duyệt; lời này phủ bước 4 | Mac mini, khoá s4 | xoá tệp theo `object_key` + `157-lui.sql` |
| 4 | Sync tự chép `media_public` (không rào máy riêng sau bước 1) | `sync-cloud.mjs` (tự chạy mỗi 15′) | xoá dòng máy thu rồi sync / lùi bước 1 |
| 5 | `MEDIA_PUBLIC_BASE_URL` trên project vnre-data-api + triển khai lại | Vercel | gỡ biến + triển khai lại |
| 6 | Đo qua vnre.io | lệnh đo chỉ đọc | — |

Mỗi bước tới thì: viết lệnh áp/kiểm của bước (dưới `ap-cloud/`), chạy thử, ghi năm thứ vào `ap-cloud/README.md`, trình Mạnh lời
riêng ở phiên PB40, áp, kiểm, báo giám sát số thật cạnh số chạy thử.

## 3. Bước 1 chi tiết

- Câu áp = hai tệp AC1 đã ký, nguyên văn, trong một giao dịch, đối chiếu sha256 lúc chạy. Không sửa tệp đã ký.
- Vì sao một giao dịch: đường tráo của sync chạy bằng `sync_swap` mỗi 15 phút; bảng có mà quyền chưa có thì lượt tráo hỏng.
- Chạy thử: Postgres 17.11 tạm (cùng bản cloud) dựng lại vai và quyền mặc định đo được trên cloud; 13 ca.
- RLS: tệp đã ký để tắt. Đọc (data-api, sync) và tráo đều qua vai BYPASSRLS; `anon`, `authenticated` bị REVOKE. Bật RLS là
  thay đổi bản đã ký — để ngoài phạm vi.

## 3b. Rào giữa bước 3 và bước 4

Sau bước 1, `BANG_TUY_CHON` của `sync-cloud.mjs` thôi bỏ qua `media_public`, nên dòng nào vào DB chung máy thu lên cloud trong
≤ 15 phút. Hai cách: (A, khuyến nghị) lô thử chạy trên bản chép, lời lượt đủ phủ luôn sync; (B) thêm cờ chặn trong sync, bật bằng
lời riêng — một hàng mã T3, khoảng một ngày. Hỏi-2 ở Cổng Phạm vi.

## 4. Phụ thuộc ảnh hưởng bước 3 trở đi

- AC5 `khuon-tra-loi-cong-anh` chưa mở: lượt E8 của AC1 loại 158/200 tin vì lời trả sai khuôn. Chạy bước 3 trước AC5 thì tỉ lệ
  công khai khoảng 21% và trả tiền model cho phần bị loại. Lô thử của bước 3 đo lại con số này trước khi đặt trần.
- AC3 `xet-lai-anh-roi-tin` chưa mở: ảnh rời tin (bài gom sang tin khác) vẫn lên cloud. Ghi chú của AC3: phải xong trước vòng
  hiện ảnh trên Invest; với mặt API cùng rủi ro.
- Thứ tự giữa PB40 bước 3 và AC5, AC3 là việc của giám sát; bước 1, 2 không phụ thuộc.

## 5. Đặc tả UX

Không chạm giao diện (mặt API, hàng vận hành).
