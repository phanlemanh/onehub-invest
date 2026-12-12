# PB28 đường /v1/me cho khách — thiết kế

Hàng PB28, đợt `cong-nha-phat-trien-1212` (ROADMAP §3 mục 76 câu 2, Mạnh 12/12). Hạng T3: đọc khoá và thoả thuận của khách,
chạm middleware hạn mức.

## Vì sao

Giai đoạn 1 chưa có bảng điều khiển cho khách (giữ mục 65 câu 3: chỉ owner cấp khoá). Lập trình viên của khách cần một chỗ
tự xem bằng chính khoá của mình: lớp dữ liệu được mở, hạn mức mỗi ngày, đã dùng bao nhiêu hôm nay, khoá còn hạn tới bao giờ.
Trang «Lớp dữ liệu và hạn mức» và «Xác thực» của tài liệu (PB29, PB30) sẽ chỉ khách gọi `/v1/me` để kiểm khoá.

## Hình dạng phản hồi

`GET /v1/me`, khoá qua `Authorization: Bearer <khoá>` hoặc `X-API-Key` (đúng hai lối của PB3).

```json
{
  "data": {
    "layers": ["L0", "L1", "L2"],
    "quota": { "dailyCalls": 5, "dailyContactListings": 0 },
    "usage": {
      "day": "2026-12-12",
      "timeZone": "Asia/Ho_Chi_Minh",
      "calls": 3,
      "contactListings": 0,
      "callsRemaining": 2,
      "contactListingsRemaining": 0,
      "resetsAt": "2026-12-12T17:00:00.000Z"
    },
    "key": { "expiresAt": null }
  }
}
```

- `layers`, `quota` lấy từ ngữ cảnh khoá mà middleware `auth` đã tra (cùng giá trị các đường khác đang áp, kể cả độ trễ đệm
  ≤ 30 s của PB14). Không đọc lại thoả thuận trong handler: đọc lại thì khách thấy lớp mới trong khi lời gọi dữ liệu vẫn 403
  tới hết hạn đệm.
- Không thoả thuận đang hiệu lực → `layers: []`, hai trần `null`, hai số còn lại `null`; `calls`, `contactListings` vẫn là số
  thật đã dùng.
- `usage.calls`, `usage.contactListings` = tổng hôm nay (ngày lịch giờ VN, hàm `ngayVN` của PB15) của MỌI khoá của cùng khách,
  đọc mới từ `api_usage_daily` mỗi lời gọi — đúng đơn vị trần đang áp (PB15 trần theo khách; PB18 hạn mức tin có liên hệ theo
  khách). Khách khác không bao giờ cộng vào.
- `resetsAt` = 00:00 giờ VN kế tiếp (cùng phép tính `giayToiNuaDemVN` của PB15).
- `key.expiresAt` đọc từ `api_keys.expires_at` của chính khoá trong handler (một câu cùng câu đọc lượt dùng), không thêm vào
  ngữ cảnh khoá: thêm vào thì phải sửa câu tra của `auth` — middleware của mọi đường — cho một trường chỉ đường này đọc.
- Tên trường là siêu dữ liệu API, không phải trường dữ liệu BĐS: RESO DD 2.1 không có tài nguyên tương đương, không cần mục
  `api_extensions` (ADR-0011 áp cho phần tử Listing, Property).

## Không bao giờ trả

Theo điều kiện của lộ trình: khoá, băm khoá, mã khách khác, mọi thứ của khách khác. Theo Hỏi-4 (khuyến nghị không trả ở bản đầu,
thêm sau là đổi cộng thêm): tiền tố khoá (`key_prefix`), mã khoá (`api_keys.id`), mã khách của chính mình, tên tổ chức, người
liên hệ, mã thoả thuận, `document_ref`, lượt của từng khoá. Phản hồi có đúng 11 đường lá viết trước (AC-5); test quét đệ quy.

Hai số «còn lại» = trần − đã dùng, kẹp về 0 (trần bị hạ giữa ngày dưới số đã dùng không cho số âm); `null` khi không có trần.

## Lỗi

| Ca | Mã |
|---|---|
| Không khoá, khoá lạ, thu hồi, hết hạn, khách tắt | 401 `UNAUTHORIZED` (do `auth`, như mọi đường) |
| Chế độ mở (dev/test không khoá) — không có ngữ cảnh khoá | 401 `UNAUTHORIZED`: không có khoá thì không có gì để tả |
| Kho khoá hỏng | 503 `AUTH_UNAVAILABLE` / `AUTH_NOT_CONFIGURED` (do `auth`) |
| Đọc lượt dùng hay hạn khoá lỗi | 503 `USAGE_UNAVAILABLE` (cùng mã PB15) — không trả số 0 giả |

## Câu Cổng Phạm vi chốt (hai câu của ghi chú hàng, hai câu từ phản biện)

- **Hỏi-3 — PB28 không ô cơ hội.** Dựa lời Cổng Đáng «build» của cả gói PB27–PB31; khuyến nghị coi lời ấy phủ PB28.
- **Hỏi-4 — trường nhận diện của chính khách.** Khuyến nghị không trả tiền tố khoá, tên tổ chức ở bản đầu.

- **Hỏi-1 — `/v1/me` có tính vào hạn mức lượt gọi không.** Khuyến nghị: KHÔNG tính, và vẫn trả 200 khi khách đã chạm trần
  (`callsRemaining: 0`). Lý do: lúc khách cần xem nhất là lúc bị 429; tính vào trần thì đúng lúc ấy họ không xem được. Cách
  làm: `quota.ts` bỏ qua đúng khoá route `GET /v1/me`. Giá: khách gọi `/v1/me` không giới hạn; mỗi lời gọi một câu đọc nhẹ
  theo khoá chính (key_id, day). Lối khác: tính như mọi đường (không sửa `quota.ts`) — khách hết lượt nhận 429 ở cả `/v1/me`.
- **Hỏi-2 — lớp của `/v1/me` trong bảng đường → lớp.** Khuyến nghị: `none` (không mang dữ liệu BĐS; mọi khoá hợp lệ đều xem
  được, kể cả khoá chưa có thoả thuận). `auth` vẫn đòi khoá vì chỉ `/openapi.json` và `/health` được miễn. Lối khác: thêm lớp
  mới (vd `account`) — đổi kiểu `DataLayer`, `x-data-layers`, test bảng lớp; thêm khoảng 20′ và trang tài liệu phải giải thích
  một lớp thứ năm không nằm trong thoả thuận.

## Tài liệu

`/openapi.json` khai `/v1/me` với schema `Me`, `security` toàn cục (KHÔNG `security: []` dù lớp `none`), phản hồi 200, 401,
503; không khai 403 (không xét lớp) và không khai 429 khi Hỏi-1 chọn không tính. Bộ dựng tài liệu ở `data-api/src/contract/
openapi.ts` là vật của PB27 — PB28 viết mã SAU khi PB27 gộp, sửa đúng tệp ấy, không dựng lại tài liệu trong `app.ts`.
`docs/api/openapi.yaml` và bảng đường của `data-api/README.md` thêm `/v1/me` cùng lượt (luật `data-api/CLAUDE.md`).

## Vật chạm

`data-api/src/routes/me.ts` (mới) · `data-api/src/app.ts` (gắn route) · `data-api/src/contract/route-layers.ts` (một dòng) ·
`data-api/src/middleware/quota.ts` (bỏ qua `/v1/me`, theo Hỏi-1) · `data-api/src/contract/openapi.ts` (PB27) ·
`data-api/test/v1-me.test.ts` (mới) · `data-api/test/bang-duong-lop.test.ts`, `data-api/test/openapi-tai-lieu.test.ts`
(thêm dòng vào ma trận viết trước) · `data-api/README.md` · `docs/api/openapi.yaml`. Không đổi `auth.ts`, `layer-grant.ts`,
không migration, không DDL hay quyền role trên cloud.

## Dữ liệu thật

DB máy thu đếm lúc 2026-12-12T06:50:28Z: `api_clients` 0, `api_agreements` 0, `api_keys` 0, `api_usage_daily` 0 dòng. Khách
thật sống trên cloud (mục 65) — đọc cloud cần lời riêng. Mọi ca của bảng phủ vì thế dựng trên DB thử bằng bên viết thật
(`taoKhachVaKhoa`, câu chèn `api_keys` của PB15), không chép tay khuôn bên đọc.

## Bảng phủ ca

| Chiều | Giá trị | Số trên DB máy thu | Ai đọc đầu ra này phía sau | Phạm vi |
|---|---|---|---|---|
| Trạng thái khoá | còn dùng, không hạn · còn dùng, có hạn | 0 · 0 | lập trình viên khách; trang Xác thực (PB30) | AC-1 |
| | thu hồi · hết hạn · khách tắt · khoá lạ · không khoá | 0 · 0 · 0 · — · — | lập trình viên khách | AC-4 |
| Lối gửi khoá | Bearer · X-API-Key | — | thư viện gọi của khách | AC-1 |
| Thoả thuận | L0–L2, trần liên hệ 0 · L0–L3, trần liên hệ 10 · không thoả thuận đang hiệu lực | 0 · 0 · 0 | trang Lớp dữ liệu và hạn mức (PB29) | AC-1 · AC-2 · AC-6 |
| Lượt dùng | chưa gọi · dưới trần · chạm trần · vượt trần vì trần bị hạ | 0 · 0 · 0 · 0 | lập trình viên khách (canh 429) | AC-1, AC-3 |
| | nhiều khoá cùng khách · khách khác có lượt · lượt hôm qua | 0 · 0 · 0 | lập trình viên khách | AC-2 |
| Chế độ xác thực | db · mở (dev/test) | — | người chạy bản dev | AC-1, AC-4 |
| Kho hỏng | đọc lượt dùng lỗi | — | lập trình viên khách | AC-8 |
| Lộ dữ liệu | khoá, băm, tiền tố, mã khoá, mã khách, khách khác | — | mọi người cầm khoá | AC-5 |
| Tài liệu | bảng lớp, `/openapi.json` | — | trang Tra cứu API (PB29) | AC-7 |

Ngoài phạm vi: bảng điều khiển có đăng nhập (giai đoạn 2), liệt kê mọi khoá của khách, lượt từng giờ, lịch sử nhiều ngày,
trả tên tổ chức — xem Out of scope của hợp đồng.

## Đặc tả UX

Không chạm giao diện (`surfaces: [api]`) — bỏ, có dòng sổ.
