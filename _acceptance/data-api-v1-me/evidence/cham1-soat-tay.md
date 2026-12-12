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

---

# Vòng 3 tại 7d8645ed — soát tay bốn điểm (i)–(iv)

Đọc mã độc lập, không dựa vào lời đối chiếu của GS/P3; không import probe.

Ghi chú sha: đầu nhánh 7d8645ed KHÔNG chứa main 312947c1 (PR #761); merge-base với origin/main là db0600da.

## (i) Khoá được phục vụ dữ liệu mà không sinh dòng lượt?

Không có, ngoài chế độ mở `DATA_API_AUTH=off` (không khoá, dev). Căn cứ: migration 141 `daily_call_quota integer NOT NULL` +
`CHECK (daily_call_quota > 0)`, nên `dailyCallQuota` null chỉ khi không có thoả thuận hiệu lực; khi đó `layers = []` và
`layerGrant` trả 403 cho mọi đường L0/L1/L2 trước `quota`. Có thoả thuận thì `quota` gọi `demLuot` cho mọi đường có khoá, trừ
`ACCOUNT_ROUTES` (`GET /v1/me`).

## (ii) Câu mới README/OpenAPI so với từng mã — hai chỗ chưa khớp

1. Danh sách «không đếm» chỉ nêu `503 USAGE_UNAVAILABLE`. Ba mã 503 khác xảy ra TRƯỚC `quota` nên cũng không đếm mà không được nêu:
   `AUTH_UNAVAILABLE`, `AUTH_NOT_CONFIGURED` (auth.ts) và `ROUTE_LAYER_NOT_DECLARED` (route-layer.ts).
2. README nói lời gọi lúc có thoả thuận hiệu lực «counts once whatever its result»; nhưng `/health`, `/openapi.json` (auth.ts dòng
   146, 154 cho qua không đọc khoá) và `/docs*` (đăng ký trước auth) không bao giờ được đếm, và không có trong danh sách «không đếm».

Khớp: 401 (auth), 403 (layerGrant), 429 (`demLuot` trả null, không cộng) không đếm; 404 (routeLayer cho qua đường không khớp),
410 và `503 HIDDEN_SOURCES_NOT_CONFIGURED` (sau `quota`) được đếm; khoá không thoả thuận gọi `/v1/deals/x` → 410, không đếm.

## (iii) AC-6 qua middleware thật

Đạt. Khách có thoả thuận gọi 2 lượt `/v1/markets` qua app có quota thật, rồi đóng thoả thuận (ô a) hoặc đóng + mở thoả thuận
từ mai (ô b); kiểm `/v1/deals/x` 410 và `/v1/markets` 403 không cộng lượt; chiều đỏ 1 thay quota bằng bản không đếm → «usage.calls 0 ≠ 2»;
chiều đỏ 2 handler điền 0 thay null.

## (iv) resetsAt so mốc viết tay

Đạt. Ba mốc cố định 17:20:30, 23:59:59.999, 00:00 giờ VN với `resetsAt` viết tay (vd `2026-03-14T17:00:00.000Z`); chiều đỏ bản
tính nửa đêm theo UTC.

---

# Vòng 4 tại a4904da1 — soát tay ba điểm (a)–(c)

Đọc mã độc lập, không import probe. Sha: a4904da1 CHỨA main 312947c1 (merge-base với origin/main = 312947c1).

## (a) «null chỉ khi khoá không có thoả thuận hiệu lực… thoả thuận nào cũng đặt cả hai trần» — khớp

Migration 141: `daily_call_quota integer NOT NULL` + `CHECK (daily_call_quota > 0)`, `daily_contact_quota integer NOT NULL` +
`CHECK (daily_contact_quota >= 0)`. auth.ts (dòng 96–100): `layers` = `[]` khi cột null, hai trần = null khi cột null; cột chỉ
null khi LEFT JOIN LATERAL không tìm được thoả thuận hiệu lực. Khi đó `layerGrant` trả 403 cho mọi đường L0/L1/L2 → «data
requests are refused» đúng. Trần liên hệ 0 là hợp lệ và hiện 0, không null — câu không nói ngược.

## (b) Luật đếm mới so từng nhánh mã — MỘT ca sai chữ

Thứ tự: `ganTrangDocs` → `auth` → `routeLayer` → `layerGrant` → `quota` → handler / `notFound`.

| Nhánh | Mã | Đếm? | Câu chữ nói |
|---|---|---|---|
| `/docs*` (trước auth), `/openapi.json`, `/health` (auth cho qua) | 200 | không | «endpoints that never read a key» — đúng |
| không khoá / khoá lạ, thu hồi, hết hạn, khách tắt | 401 | không | «refused before that point» — đúng |
| `AUTH_NOT_CONFIGURED`, `AUTH_UNAVAILABLE` (auth) | 503 | không | «refused before that point» — đúng |
| `ROUTE_LAYER_NOT_DECLARED` (routeLayer) | 503 | không | «refused before that point» — đúng (không thuộc bốn bước kể tên nhưng vế chung phủ) |
| lớp không trong thoả thuận | 403 | không | đúng |
| khoá không thoả thuận (mọi đường) | 403 / 410 | không | đúng — `quota` bỏ qua khi `dailyCallQuota == null` |
| hết trần (`demLuot` trả null) | 429 | không | «calls still below your daily cap» — đúng |
| `USAGE_UNAVAILABLE` (quota đếm hỏng) | 503 | không | «refused before that point» — đúng |
| `GET /v1/me` | 200 | không | đúng |
| đường dữ liệu có lớp trong thoả thuận, mọi kết quả sau đó (200, 400, 404 theo mã, `HIDDEN_SOURCES_NOT_CONFIGURED`) | * | có | đúng |
| **đường lạ (không có trong bảng lớp)** | 404 `NOT_FOUND` | **có** | **sai chữ** — xem dưới |
| **đường lớp `none` đã gỡ** (`/v1/deals/*`, `/v1/asset-stats/*`, `/v1/markets/:id/insights`) | 410 | **có** | **sai chữ** — xem dưới |
| chế độ mở `DATA_API_AUTH=off` | * | không | không sai — xem dưới |

**Ca sai (đúng chỗ GS ngờ).** Đường lạ: `routeLayer` không có route xử lý khớp → `next()` không đặt `dataLayer`/`routeKey`;
`layerGrant` gặp `lop === undefined` → cho qua; `quota` thấy `routeKey` không thuộc `ACCOUNT_ROUTES` → đếm, rồi `notFound` trả 404.
PB15-N3 ghim đúng điều này (`/v1/khong-co-duong-nay` → 404, calls 1). Đường lớp `none` đã gỡ: `layerGrant` bỏ qua lớp `none`
→ đếm rồi 410 (PB15-N3: `/v1/deals/x` → 410, calls 2). Cả hai ca không có «route's data layer in that agreement» — một khoá có
thoả thuận chỉ gồm L1 gọi `/v1/deals/x` vẫn bị đếm. Vế đó chỉ đúng cho đường mang lớp L0/L1/L2; câu tự kèm «404 and 410
included» nên người đọc đoán được, nhưng điều kiện liệt kê nói sai hai ca.

Câu sửa đề xuất (README và mô tả `usage.calls` trong openapi.ts):
> A request counts once it has passed every check — a valid key, an active agreement, **for a route that carries a data
> layer, that layer in your agreement**, and calls still below your daily cap — whatever its result after that (`404` and
> `410` included, **also for unknown or retired paths**).

**Chế độ mở.** Không có khoá → `quota` bỏ qua (`!k`), không đếm. Câu đặt «a valid key» là bước đầu nên lời gọi chế độ mở
không bao giờ thoả → không đếm: không sai. Chế độ mở là cấu hình dev, khách không gặp; `/v1/me` ở đó trả 401 (AC-4).

## (c) Hai chỗ nêu ở vòng 3 mục (ii)

1. Ba mã 503 trước quota (`AUTH_UNAVAILABLE`, `AUTH_NOT_CONFIGURED`, `ROUTE_LAYER_NOT_DECLARED`): **hết** — câu mới không liệt
   mã mà nói «any request refused before that point», phủ cả ba.
2. `/health`, `/openapi.json`, `/docs` không đếm mà không được nêu: **hết** — nay nêu tường minh «the endpoints that never read
   a key (/health, /openapi.json, /docs)».

Khẳng định mới ở AC-7: soát bốn ô null của schema Me không chứa «no cap» và có «no active agreement», cùng mục `/v1/me` của README;
có chiều đỏ (cấy «null = no cap» vào `usage.callsRemaining` → thông điệp ghim). Câu đếm `usage.calls` không có khẳng định máy nào.
