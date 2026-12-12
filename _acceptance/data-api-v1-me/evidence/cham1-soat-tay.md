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
