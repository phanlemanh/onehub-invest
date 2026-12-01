# PB20 — `/v1/listings` kiểm tham số ở biên

Hàng PB20 (nạp bù 29/11 — Ngoài-5 + Ngoài-8 của PB7 `data-api-tin-hien-thi`, GS cấp 28/11 07:51Z). T2, hàng nền API: không
ô nào trên màn Invest đổi. Vùng: `data-api/src/routes/listings.ts` + test.

## 1. Hiện trạng (đo trên `main` 8ea4a9a78, DB thử chép từ máy thu, `kind=sale`)

| Đầu vào | Hôm nay | Đúng ra |
|---|---|---|
| `bedroomsTotal=2` | 200 | 200 |
| `bedroomsTotal=abc` · `2.5` · `99999999999` · `Infinity` | **500** `INTERNAL_ERROR` (lỗi kiểu của Postgres; PB6 đã giấu chữ SQL) | 400 |
| `bedroomsTotal=-1` | 200 rỗng | 400 |
| `bedroomsTotal=` · `%20` | **200, lọc căn 0 phòng ngủ** (`Number("") = 0`) | 400 |
| `bedroomsTotal=1e1` · `0x2` | 200 (đọc thành 10, 2) | 400 |
| `minBelowMedianPct=10` | 200 | 200 |
| `minBelowMedianPct=abc` · `Infinity` | 400 `minBelowMedianPct phải là số` | 400 |
| `minBelowMedianPct=` · `%20` | **200, ngưỡng 0** | 400 |
| `minBelowMedianPct=1e1` · `0x10` | 200 (10, 16) | 400 |
| `minBelowMedianPct=-5` · `60` | 200, kẹp về 0 · 50 | 200, kẹp giữ nguyên |
| `limit=` · `limit=abc` · `offset=` · `offset=abc` | 200, lặng lẽ về mặc định 50 · 0 | Hỏi-1 |

## 2. Phương án

Kiểm ở đầu handler `GET /v1/listings`, TRƯỚC mọi truy vấn và trước khi tách đường thường / căn giá tốt:

- `bedroomsTotal` có mặt → phải khớp `^[0-9]{1,9}$` (số nguyên không âm, ≤ 9 chữ số — vừa kiểu `integer` của Postgres);
  sai → 400 `BAD_REQUEST` «bedroomsTotal phải là số nguyên không âm».
- `minBelowMedianPct` có mặt → phải khớp `^-?[0-9]+(\.[0-9]+)?$` (số thập phân viết thường); sai → 400 `BAD_REQUEST`
  «minBelowMedianPct phải là số» (giữ thông điệp sẵn có).
- **Hỏi-2** kẹp: máy khuyên giữ kẹp `minBelowMedianPct` 0–50 và `limit` 1–200 như hôm nay (hành vi PB2 đã chạy, chỉ đổi
  chỗ thật sự sai: chữ, rỗng, ký pháp lạ). Lối khác: giá trị ngoài khoảng cũng trả 400 («minBelowMedianPct phải trong
  0–50», «limit phải trong 1–200») — giá: khách gửi `60` hay `limit=500` hôm nay nhận tập của 50 hay 200, nay nhận 400.
- **Hỏi-1** `limit`, `offset`: có mặt mà không khớp `^[0-9]{1,9}$` → 400 «limit phải là số nguyên không âm» / «offset
  phải là số nguyên không âm»; `limit` hợp lệ vẫn kẹp 1–200 như hôm nay (`limit=0` → 50 như hôm nay). Máy khuyên gồm hai
  tham số này: câu giao «tham số rỗng không âm thầm thành 0» đúng nguyên văn với `offset=`. Lối khác: chỉ sửa hai tham số
  câu bắt khi nêu, `limit`/`offset` để hàng sau — giá: khách gõ `offset=abc` vẫn nhận trang đầu mà không biết.

Tham số có mặt = `c.req.query(k) !== undefined` (kể cả chuỗi rỗng). Vắng → hành vi như hôm nay.

## 3. Bảng phủ ca

| Chiều | Giá trị | Ai đọc đầu ra |
|---|---|---|
| `bedroomsTotal` | `2` · `0` · `abc` · `2.5` · `-1` · rỗng · `%20` · `1e1` · `0x2` · `99999999999` · `Infinity` | khách API |
| `minBelowMedianPct` | `10` · `-5` · `60` · rỗng · `%20` · `abc` · `1e1` · `0x10` · `Infinity` | khách API |
| `limit` / `offset` | `10` · `500` (kẹp) · rỗng · `abc` · `-1` · `1.5` | khách API |
| Đường | thường (`kind=sale`) · căn giá tốt (`minBelowMedianPct=10`, chỉ với `bedroomsTotal`) | khách API |
| Chiều đỏ | bỏ kiểm `bedroomsTotal` · kiểm rỗng của `minBelowMedianPct` về `Number.isFinite` · bỏ kiểm `limit`/`offset` | probe `pha.mjs` |

Ngoài phạm vi, vì: `market`, `area` (giải mã khu vực, mã lạ ra rỗng — hành vi đã ký PB2); `kind`, `project` (đã kiểm);
kẹp `minBelowMedianPct` ngoài 0–50 (hành vi PB2 đã ký); các đường khác của data-api.

## 4. Bỏ đặc tả UX

Không chạm giao diện.
