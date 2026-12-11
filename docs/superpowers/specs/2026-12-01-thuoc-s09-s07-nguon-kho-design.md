# NK5 — sổ nguồn S09/S07/S16 khớp bản thu (thuoc-s09-s07-nguon-kho)

Ngày 2026-12-01 · dãy P4 · GS giao (đợt dot0-cam-mau) · migration **149** (sổ số của GS) · T3 (`db/migrations/**`).

## Vì sao

Đo trên DB máy thu 01/12 khoảng 08:30Z (chỉ đọc, chỉ mã S0x và số đếm):

| Mã | Trạng thái sổ | Bảng nạp khai | Bản thu mới nhất theo bảng | Khớp `source_ids` (nguồn trên snapshot / id trong sổ / trùng) |
|---|---|---|---|---|
| S09 | active, nhịp 192 | `stg_s09_item` | item 428 giờ · `stg_s09_danh_ba` **103 giờ** (34.236 dòng, 10 snapshot) — không khai | 2 / 2 / **0** |
| S07 | **draft**, nhịp trống | ba bảng `stg_s07_*` | 471–472 giờ | 1 / 1 / 1 |
| S16 | active, nhịp 192 | năm bảng `stg_s16_*` | 411 giờ | 1 / 2 / **0** |

- `check-freshness` báo S09 quá hạn 423+ giờ trong khi bản thu thật của S09 là 103 giờ: bộ đo hợp các bảng khai trong
  `stg_tables` (`probeStg`), nhưng sổ chưa khai `stg_s09_danh_ba`. Không sửa thì đúng 192 giờ sau bản thu thật (khoảng
  05/12 01:00Z) S09 quá hạn THẬT mà người vận hành đã quen thấy nó đỏ — hàng phải vào main trước mốc đó.
- `source_ids` của S09, S16 không trùng nguồn nào mà bộ thu ghi lên snapshot: mọi chỗ đọc sổ theo `source_ids` (đếm theo nguồn,
  che tên) nhìn lệch.
- S07 đang thu hằng ngày (nghỉ 24 giờ mỗi lần bị chặn 403) mà sổ để `draft`: Ops hiện S07 «chưa thu», `check-freshness` bỏ qua.

## Chọn cách

1. **Chỉ đổi DỮ LIỆU sổ, bằng migration 149 — không đổi mã đo.** `probeStg` đã hợp mọi bảng trong `stg_tables`; nhịp đã sống ở
   sổ (NK1). Sửa sổ là đủ cho cả CLI lẫn Ops (hai bản `freshness` cùng đọc sổ).
2. **`source_ids` suy từ dữ liệu, không literal.** Tầng A (tên nguồn thật, `source_ids`) không vào kho công khai (AGENTS luật 6), nên
   149 không ghi giá trị nào: khối `DO` lấy `DISTINCT airbnb_snapshots.source` của snapshot có dòng ở một bảng trong `stg_tables`
   của chính mã (S07, S09, S16) và **cộng thêm** vào `source_ids` — id cũ giữ nguyên (có thể đang làm khoá che tên), không
   có bản thu thì không đổi. Tên bảng đi qua `format('%I')` và kiểm `to_regclass`; bảng vắng thì bỏ qua.
3. **S07 → `active`, `cadence_hours` 48** chỉ khi dòng đang `draft` (S07 `paused` có lý do, hay đã `active`, giữ nguyên). 48 giờ = lịch
   hằng ngày + một ngày nghỉ sau 403. Hệ quả có chủ đích: ngay sau áp S07 hiện **đỏ** (472 giờ > 48) tới khi làn ZCode (zk) nạp 34
   snapshot S07 đang chờ và gắn bước nạp vào lượt hằng ngày — đỏ trung thực thay cho «chưa thu».
4. **Thứ tự trong 149:** S09 `stg_tables` trước, rồi `source_ids` (để nguồn của bảng danh bạ được tính), rồi S07.
5. **Không áp được ở nơi không có sổ:** `to_regclass('source_registry') IS NULL` → 149 không làm gì (cùng nếp 047).

## Ngoài phạm vi

- Nạp 34 snapshot S07 và gắn bước nạp S07 vào lượt hằng ngày — làn ZCode (zk), LL giao.
- S16 quá hạn thật (411 giờ > 192) — không đổi nhịp S16; đỏ là đúng.
- Đổi mã đo (`scripts/lib/freshness.mjs`, `app/src/lib/freshness.ts`) và giao diện Ops.

## Đo

Ca test trong `scripts/check-freshness.test.mjs` (khối «NK5-AC-n»), chạy trên DB của riêng lượt (`db/db-thu.sh --chay`) — lược đồ cấy
(seed sổ trước 149, áp chính tệp 149, đọc bằng CLI và bản app) và một ca trên bản chép dữ liệu thật trong cùng DB lượt (sổ chép vào
lược đồ tạm, snapshot thật của `public`). Không ghi DB máy thu; áp thật theo `ho-so-ap.md` sau khi gộp.
