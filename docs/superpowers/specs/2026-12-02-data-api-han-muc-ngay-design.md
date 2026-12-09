# PB15 — Hạn mức lượt gọi mỗi ngày của khoá khách (data-api-han-muc-ngay)

Hàng PB15 của `docs/plan/lo-trinh.json` (đợt `quan-ly-khach-api-2811`, T2, sáu tiêu chí, mốc MSA hạn 09/12): «Mỗi khoá khách có
hạn mức lượt gọi theo ngày; vượt trần thì nhận 429 và biết khi nào gọi lại». Bắt khi: trần 5 lượt trên DB thử: lượt thứ 6 → 429
kèm `Retry-After` tới 0h giờ VN; mọi phản hồi mang `X-RateLimit-Limit`/`Remaining`; số trong `api_usage_daily` khớp số lời gọi.
Căn cứ: ROADMAP §3 mục 65 câu 5 (nội bộ 50.000, đối tác thử 5.000 lượt/ngày; chỉnh sau một tuần đo) và rào «hạn mức là lớp chặn
lấy số hàng loạt»; lược đồ PB13 (`api_usage_daily` PK `(key_id, day)`, hạn mức ở `api_agreements` theo khách — PB13 Hỏi-3); ngữ
cảnh `apiKey` của PB14 (`clientId`, `dailyCallQuota`). Đứng trên PB14 (nhánh cắt từ `feat/data-api-kiem-khoa-khach-tu-db`). Không
migration mới.

## 1. Vấn đề

Sau PB14 một khoá hợp lệ gọi bao nhiêu cũng được. Vercel chạy nhiều bản song song, nên đếm trong bộ nhớ tiến trình không chặn được:
phải đếm ở Postgres, nguyên tử.

## 2. Phương án

### 2.1 Đếm theo khách, ghi theo khoá

- Hạn mức `daily_call_quota` nằm ở thoả thuận của KHÁCH (PB13 Hỏi-3); `api_usage_daily` ghi theo KHOÁ. Trần áp lên tổng lượt hôm
  nay của mọi khoá của khách — xoay khoá (hai khoá sống cùng lúc) không nhân đôi hạn mức.
- Ngày = ngày lịch giờ Việt Nam (UTC+7, không đổi giờ mùa): `day = (now() + 7h)::date` tính ở Node, truyền vào câu.

### 2.2 Khoá tư vấn theo khách, rồi một câu đếm

Trong MỘT giao dịch trên một kết nối:

```sql
BEGIN;
SELECT pg_advisory_xact_lock(hashtextextended($2, 15));   -- $2 = client_id: mọi lời gọi của cùng khách xếp hàng ở đây
WITH khac AS (
  SELECT coalesce(sum(u.calls), 0)::int AS n
    FROM api_usage_daily u JOIN api_keys k ON k.id = u.key_id
   WHERE k.client_id = $2 AND u.day = $3 AND u.key_id <> $1)
INSERT INTO api_usage_daily AS t (key_id, day, calls)
SELECT $1, $3, 1 FROM khac WHERE khac.n < $4
ON CONFLICT (key_id, day) DO UPDATE
   SET calls = t.calls + 1, updated_at = now()
 WHERE t.calls + (SELECT n FROM khac) < $4
RETURNING t.calls + (SELECT n FROM khac) AS tong;
COMMIT;
```

- Câu đếm chạy SAU khi giữ khoá tư vấn của khách; dưới READ COMMITTED mỗi câu lấy ảnh chụp mới, nên `khac` và `t.calls` đều thấy
  mọi lượt đã commit của khách — trần chính xác cả khi nhiều khoá của một khách gọi đồng thời (không có biên vượt). Khoá nhả ở
  COMMIT/ROLLBACK.
- Không dòng trả về → 429. Có → `tong` là số lượt đã phục vụ hôm nay của khách kể cả lượt này.
- Giá: một kết nối và bốn lượt khứ hồi mỗi lời gọi có khoá; lời gọi của các khách khác nhau không chờ nhau.

### 2.3 Lượt nào được đếm (Hỏi-1)

- Middleware `quota` gắn SAU `layerGrant`: lời gọi 401, 403, 503 của xác thực không đếm.
- Không có `apiKey` (chế độ mở, `/health`, `/openapi.json`) → không đếm, không header.
- Khoá không có thoả thuận hiệu lực (`dailyCallQuota` rỗng) → chỉ tới được đường lớp `none` (410); không đếm, không header.
- Trần bị hạ giữa ngày xuống dưới số đã dùng (PB16 sửa thoả thuận) → lời gọi kế 429, `X-RateLimit-Remaining: 0`.
- **Hỏi-1 — lời gọi 429 có tăng `calls` không? (chỉ người có).** Khuyến nghị: **không** — `calls` là số lượt đã phục vụ, luôn ≤
  trần; Ops (PB16) đọc «lượt dùng hôm nay» đúng nghĩa đã dùng. Lối khác: **có** — `calls` là số lời gọi tới (kể cả bị từ chối),
  bám chữ «khớp số lời gọi» của bắt-khi và cho Ops thấy khách đang dội bao nhiêu lần vượt trần (dấu hiệu lấy số hàng loạt);
  `X-RateLimit-Remaining` kẹp ở 0. Giá của lối khác: câu đếm tăng ở mọi nhánh, AC-1 đổi kỳ vọng `calls` sau sáu lời gọi từ 5 sang
  6, ô phá `dem-ca-429` đổi thành `bo-dem-429`.

### 2.4 Header và 429

- Mọi phản hồi của lời gọi có khoá mang `X-RateLimit-Limit: <trần>` và `X-RateLimit-Remaining: <trần − tong>` (không âm).
- Vượt trần → 429 `{"error":{"code":"DAILY_QUOTA_EXCEEDED","message":"Daily call quota exceeded; retry after 00:00 Asia/Ho_Chi_Minh"}}`,
  `Retry-After: <số giây tới 00:00 giờ VN kế tiếp>` (≥ 1), `X-RateLimit-Remaining: 0`; handler không chạy.

### 2.5 Ghi đếm lỗi thì đóng

- Câu đếm lỗi (bảng thiếu, DB không tới) → 503 `USAGE_UNAVAILABLE`, handler không chạy — hạn mức là lớp chặn lấy số hàng loạt
  (mục 65), không được mở cửa vô hạn khi đếm hỏng. Thân không mang chữ lỗi của pg.

### 2.6 Không làm

- Hạn mức tin có liên hệ `contact_listings` (PB18). Trang xem lượt dùng (PB16). Đổi role đăng nhập (AH2). Áp cloud (lời riêng).

## 3. Bảng phủ ca

Số đếm: bản chép DB máy thu trên M5 (02/12) — `api_usage_daily` chưa có (141 chưa áp lên máy thu), 0 khoá; trần thật theo mục 65:
nội bộ 50.000, đối tác 5.000.

| Chiều | Giá trị | Số | Ai đọc phía sau |
|---|---|---|---|
| Lượt so với trần | dưới trần · đúng trần · vượt trần | 3 | khách API |
| Số khoá của khách | 1 · 2 (xoay khoá) | 2 | khách API, PB16 |
| Đồng thời | tuần tự · 20 lời gọi cùng lúc trên một khoá · 20 lời gọi cùng lúc chia hai khoá một khách | 3 | Vercel nhiều bản |
| Ngày | trong ngày · 23:59:59 → 00:00:00 giờ VN (ngày mới, đếm lại) | 2 | khách API (Retry-After) |
| Kết cục lời gọi | 200/404/410 (đếm) · 401/403/503 xác thực (không đếm) · 429 (không tăng — Hỏi-1) | 3 | PB16 (lượt dùng) |
| Trạng thái hạn mức | có trần · rỗng (không thoả thuận hiệu lực) · trần < số đã dùng (hạ giữa ngày) | 3 | PB16 (sửa thoả thuận) |
| Kho đếm | đủ bảng · thiếu `api_usage_daily` · DB không tới | 3 | vận hành (503) |
| Không khoá | chế độ mở · `/health` · `/openapi.json` | 3 | dev, giám sát |

Ngoài phạm vi, vì: hạn mức tin có liên hệ (PB18), trang Ops (PB16).

## 4. Đặc tả UX

Bỏ: hàng API không có màn (sổ: `bỏ đặc-tả-UX`).
