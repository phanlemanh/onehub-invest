# PB18 — Liên hệ người bán trong tin cho khoá L3 (data-api-lien-he-nguoi-ban-trong-tin)

Hàng PB18 của `docs/plan/lo-trinh.json` (đợt `quan-ly-khach-api-2811`, T3, chín tiêu chí, mốc MSA hạn 09/12): «Khoá có lớp L3 nhận
khối liên hệ người bán (tên, SĐT E.164, căn cứ của số) ngay trong tin của /v1/listings, trong hạn mức tin có liên hệ mỗi ngày».
Bắt khi: khoá có L3 nhận `listAgent`, khoá thiếu L3 không nhận; vượt hạn mức tin có liên hệ thì tin vẫn trả nhưng không có
`listAgent`; cấy ngày sinh, giới tính vào dòng nguồn thì ca chiều đỏ đỏ. Căn cứ: ROADMAP §3 mục 65 câu (6) (sửa luật 02/11 «số
không nằm trong danh sách API» cho riêng data-api), (7)(c) (L2, L3 mở cho mọi đối tác, hạn mức là lớp chặn), (8) (nội bộ 20.000,
đối tác 2.000 tin/ngày; vượt thì tin vẫn trả, không `listAgent`), (9) và rào «không bao giờ ra API: ngày sinh, giới tính, mã tài
khoản Zalo, tin S02 và S08». Đứng trên PB14 (`apiKey.layers`, `dailyContactQuota`) và PB15 (khoá tư vấn theo khách, ngày giờ VN) —
nhánh cắt từ `feat/data-api-han-muc-ngay`. Trường Zalo (`hasZalo`…) là PB19, ngoài hàng. Không migration mới.

## 1. Vấn đề

`/v1/listings` hôm nay không mang liên hệ người bán. Mục 65 mở liên hệ cho khoá L3, có hạn mức tin mỗi ngày để chặn lấy số hàng
loạt; chưa có mã nào đọc `seller_name`, `seller_phone` trong data-api.

## 2. Phương án

### 2.1 Khối `listAgent` theo RESO

RESO DD 2.1: `Property.ListAgent` là đường dẫn sang resource `Member`. Khối mang:

| Khoá | RESO | Kiểu | Nguồn |
|---|---|---|---|
| `memberFullName` | Member.MemberFullName | string | `sale_offers.seller_name` |
| `memberPreferredPhone` | Member.MemberPreferredPhone | string (E.164, `^\+84\d{9}$`) | `sale_offers.seller_phone`; khác khuôn → `null` |
| `phoneBasis` | extension | `posted` · `linked` | `seller_phone_inferred`: false → `posted` (số in trên chính tin), true → `linked` (số ghép từ tin khác của cùng người) |

- Khai `listAgent` trong `src/contract/listing.ts` (resource Property, ddField ListAgent, type object) và khoá con ở một hằng
  `LIST_AGENT_KEYS` cùng tệp; `/openapi.json` sinh schema `ListAgent` từ đó. `phoneBasis` khai `api_extensions.listing` trong
  `pipeline/mappings.yaml` đủ sáu điều kiện ADR-0011.
- Chỉ tin từ `sale_offers` (bán, thuê dài hạn) có khối; tin thuê ngắn hạn (S01) không bao giờ có. Tin không có tên lẫn số → không
  khối, không tính hạn mức.

### 2.2 Ai nhận

- `apiKey.layers` có `L3` → được xét. Không có `apiKey` (chế độ mở) hay thiếu L3 → phần tử KHÔNG có khoá `listAgent` (vắng hẳn,
  không `null`), không đọc cột người bán.
- Đọc liên hệ bằng MỘT câu riêng, cột viết tên tường minh: `SELECT offer_id, seller_name, seller_phone, seller_phone_inferred FROM
  sale_offers WHERE offer_id = ANY($1) AND <điều kiện nguồn hiển thị của PB7>`; không `SELECT *`, không `to_jsonb(o)` — cột lạ
  (ngày sinh, giới tính, mã Zalo) cấy vào bảng không bao giờ tới đầu ra.

### 2.3 Hạn mức tin có liên hệ (nguyên tử, theo khách)

- Trần = `daily_contact_quota` của thoả thuận, áp lên tổng `contact_listings` hôm nay (giờ VN) của mọi khoá của khách — cùng khuôn
  PB15: giao dịch giữ `pg_advisory_xact_lock(hashtextextended('lh:' || client_id, 15))`, rồi giành `n = min(số tin có liên hệ trong
  trang, trần − đã dùng)` bằng một câu `INSERT … ON CONFLICT (key_id, day) DO UPDATE SET contact_listings = t.contact_listings + n`.
- `n` tin đầu theo thứ tự trang nhận khối, phần còn lại không. Vượt trần → tin vẫn trả 200, không khối (mục 65 câu 8).
- Header `X-Contact-Limit`, `X-Contact-Remaining` trên lời gọi có L3.

### 2.3b Hỏi-1 — hạn mức tin có liên hệ đếm theo khách hay theo khoá? (chỉ người có)

AGENTS.md luật 6 (tóm lời 28/11) ghi «hạn mức tin có liên hệ mỗi ngày theo khoá»; ROADMAP §3 mục 65 câu 8 ghi «nội bộ 20.000 tin/ngày,
đối tác 2.000 tin/ngày» và PB13 đặt cột `daily_contact_quota` ở thoả thuận của khách. Khuyến nghị: **theo khách** — cùng đơn vị với
hạn mức lượt gọi (PB15), xin thêm khoá không nhân được trần, owner sửa một chỗ. Lối khác: **theo khoá** — mỗi khoá nhận trọn
`daily_contact_quota` của thoả thuận; đơn giản hơn (không cần khoá tư vấn), giá là khách có N khoá lấy được N lần số tin có liên
hệ. AC-3 đo theo lối chọn: theo khách → hai khoá một khách tổng 4; theo khoá → mỗi khoá 4.

### 2.3c Đếm lỗi

Câu giành lỗi → trang vẫn trả đủ tin, không khối nào, không header `X-Contact-Remaining` (chỉ `X-Contact-Limit`). Lối mở (trả khối
khi không đếm được) bỏ trần đúng lúc không ai đếm, trái rào mục 65; lối 503 chặn cả dữ liệu L2 khách vẫn được hưởng vì lỗi riêng
của L3.

### 2.4 Không làm

- Trường Zalo trong `listAgent` (PB19). Cổng Invest giữ nút «Xem số» (không đổi). Đổi role đăng nhập (AH2). Áp cloud (lời riêng).

## 3. Bảng phủ ca

Số đếm: bản chép DB máy thu trên M5 (02/12): S06 155.869 tin, có tên 155.869, có số 100.101 (86.781 số ghép `inferred`, 100.101 khớp
E.164); S03 10.656 tin, 10.583 có tên, 8.181 có số (2.161 ghép); S05 30 tin, 30 có số. Tin S02, S08 không ở `sale_offers` hiển thị
(PB7).

| Chiều | Giá trị | Số | Ai đọc phía sau |
|---|---|---|---|
| Lớp của khoá | có L3 · thiếu L3 · không khoá (mở) | 3 | khách API |
| Nguồn tin | S06 · S03 · S05 · S01 (thuê ngắn hạn) · S02/S08 (không hiển thị) | 5 | khách API |
| Liên hệ của tin | tên + số đăng · tên + số ghép · chỉ tên · không gì · số lệch E.164 | 5 | khách API |
| Hạn mức | dưới trần · trang vắt qua trần · đã chạm trần · hai lời gọi đồng thời · hai khoá một khách (Hỏi-1) · đường chi tiết vượt trần | 6 | Ops (PB16), khách |
| Trạng thái trần | có trần · rỗng (không thoả thuận) · 0 · trần < số đã dùng (hạ giữa ngày) | 4 | Ops (PB16) |
| Đường | `/v1/listings` · `/v1/listings/:listingKey` | 2 | khách API |
| Cột cấm cấy vào bảng | ngày sinh · giới tính · mã Zalo | 3 | rào mục 65 |
| Kho đếm | đủ · câu giành lỗi | 2 | vận hành |

Ngoài phạm vi, vì: trường Zalo (PB19), cổng Invest (không đổi), số đo thật trên cloud (áp cloud cần lời riêng).

## 4. Đặc tả UX

Bỏ: hàng API không có màn (sổ: `bỏ đặc-tả-UX`).
