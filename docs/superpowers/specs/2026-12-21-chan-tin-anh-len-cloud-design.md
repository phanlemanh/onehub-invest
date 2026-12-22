# HT69 chặn tin ảnh lên cloud — thiết kế

Hạng T3 (`pipeline/sync-cloud.mjs` thuộc `t3_paths`). Hồ sơ: `_acceptance/chan-tin-anh-len-cloud/`. Không giao diện, không migration.

## 1. Chuyện gì xảy ra

Mạnh chốt 19/11 (ADR-0018 mục 6, Hỏi-1 của GT9): tin S03 mà máy đọc ra từ bài chỉ có ảnh ở lại máy thu, không lên cloud hay cổng
Invest. Bộ lọc của lượt đồng bộ (`IMAGE_ONLY_ROWS`) làm việc ấy cho sáu bảng có lúc đó. Hai bảng con thêm sau không có mục lọc:
`offer_area_band` (GC3, dải diện tích suy ra) và `media_public` (AC1, ảnh đầu công khai). Test canh việc này
(`VT1-AC-4/chot-tin-anh`) đang đỏ đúng trên main, nhưng nằm ở tệp không bộ chạy CI nào gọi, nên không ai thấy.

Số đo trên bản chép DB máy thu ở M5 (dữ liệu tới 20/12 18:48Z, chỉ đọc, `probes/do-pham-vi.sql`):

| Bảng lên cloud | Dòng của tin đang chào | Dòng của tin ảnh | Có lọc | Ai đọc phía sau |
|---|---:|---:|---|---|
| `sale_offers` | 234.836 | 1.016 | có | cổng Invest, data-api, Ops |
| `offer_price_rank` | 234.806 | 1.016 | có | cổng Invest, data-api, Ops |
| `offer_registry_link` | 36.973 | 951 | có | cổng Invest |
| `property_offers` | 217.859 | 0 | có | Ops |
| `sellers` | — | 26 người chỉ có tin ảnh | có | Ops, sự kiện người dùng |
| `media_public` | 7.823 | **199** | **không** | chỉ data-api (`soAnh`) |
| `offer_area_band` | 581 | **0** | **không** | cổng Invest (`offers-public.ts`) |
| `dq_check_results`, `project_public_profiles` | — | 0 dòng nhắc mã tin ảnh | không cần | Ops, cổng Invest |

199 dòng trỏ tới 199 tệp; 6 tệp dùng chung với tin thường, 193 tệp chỉ của tin ảnh. Còn 817 tin ảnh có ảnh mà chưa có dòng công khai:
672 tin đã xét ít nhất một ảnh, 145 tin chưa xét ảnh nào. Lượt dựng ảnh kế sẽ xét nhóm 145 này và mọi tin ảnh mới, rồi đẩy ảnh nào qua cổng.

## 2. Đo được và suy ra

- **Đo được** (bản chép máy thu): mọi số ở bảng trên.
- **Suy ra, chưa đọc cloud**: 199 dòng đang ở bảng `media_public` trên cloud và 199 tệp đang ở thùng `anh-tin`. Căn cứ: sổ PB40 bước 3b,
  4 ghi «cloud 7.823 = máy thu 7.823» sau lượt đồng bộ 18/12 16:41Z, và 199 dòng tạo trong lượt ấy.
- **Đọc từ mã và sổ, không thử trên cloud**: thùng `anh-tin` là thùng công khai — ai có đúng địa chỉ tệp thì mở được, không cần đăng
  nhập (PB40 bước 2). Không ai liệt kê được thùng bằng khoá ẩn danh (0 chính sách Storage), tên tệp là 22 ký tự ngẫu nhiên. Chỉ
  data-api dựng địa chỉ tệp, và nó hỏi ảnh theo mã các tin trong trang kết quả; tin ảnh không có trên cloud nên không trang nào của
  API hay cổng Invest dẫn tới 193 tệp ấy. Cổng Invest không đọc `media_public`.

## 3. Cách sửa

1. **`IMAGE_ONLY_ROWS`** thêm `offer_area_band` (lọc theo `offer_id`) và `media_public` (lọc theo `resource_record_key`).
2. **Phép soát thuần** trong `pipeline/sync-cloud.test.mjs` (đã nằm trong `npm test`, chạy ở CI, không cần DB): mọi bảng của `FILL` khai
   ở `CHILD_OF_LIVE` là con của `sale_offers` phải có mục lọc, và mục lọc phải so đúng cột con đã khai. Đối chứng cấy thiếu thì đỏ,
   nêu tên bảng. Kèm một phép quét lược đồ (`pipeline/scripts/tin-anh-luoc-do.test.mjs`, cũng trong `npm test`): tập bảng đồng bộ có cột
   mang mã tin, tìm theo tên cột và theo khoá ngoại, phải bằng đúng tập đã khai — lớp này bắt bảng quên khai, thứ phép soát thuần không thấy.
3. **`pipeline/anh-cong-khai.mjs`** bỏ qua tin ảnh, dùng chính `locTinAnh` và mệnh đề `IMAGE_ONLY_ROWS.sale_offers` của
   `sync-cloud.mjs`; không viết lại luật. Có sổ bài ảnh mà thiếu view thì dừng trước khi gọi model hay đẩy tệp. Đếm riêng `tin_anh`.
   Thước `do-anh-cong-khai.mjs` và lô mẫu cũng bỏ tin ảnh khỏi mẫu số, không thì tỉ lệ «tin có ảnh» tụt giả.
4. **Dọn thùng** (chỉ khi Mạnh chọn ở Hỏi-2): xem mục 5.

`sync-cloud.mjs` không đổi gì ngoài hai mục trên: bộ chặn co bảng dừng ở dưới 50%, đây là co 2,5%.

## 4. Điều xảy ra trên cloud sau khi gộp (Hỏi-1)

Lượt đồng bộ kế (tự chạy mỗi 15 phút) loại 199 dòng khỏi `media_public` trên cloud. Đây là xoá dữ liệu trên cloud, nên cần lời Mạnh.

- **Lệnh áp**: gộp PR; không lệnh riêng.
- **Số chạy thử**: E8 trên bản chép; đo lại trên DB máy thu thật trước khi gộp.
- **Sao lưu trước**: dòng gốc còn nguyên ở máy thu.
- **Cách lùi**: gỡ mục lọc `media_public`; lượt đồng bộ kế đưa dòng lên lại. Không lùi được theo cách này nếu Hỏi-2 đã xoá.
- **Kiểm sau**: một lượt đếm chỉ đọc `media_public` trên cloud, phải bằng số dòng máy thu trừ số dòng tin ảnh. Lời cho lượt đếm xin luôn ở Hỏi-1.

Nếu chọn giữ nguyên: mục lọc `media_public` không vào mã, 199 dòng ở lại cloud; ba phần kia vẫn làm, và ADR-0018 mục 6 phải ghi thêm
ngoại lệ này.

## 5. Dọn 193 tệp trên thùng (Hỏi-2)

Không lùi được, trừ khi dựng và tải lên lại từ ảnh gốc ở máy thu. Tệp tải lại có tên mới.

Chỉ chọn được khi Hỏi-1 là «loại». Trình tự đề xuất, chỉ viết mã khi có lời: đợi lượt đồng bộ đã loại dòng → ghi tệp sao lưu (khoá tệp, băm ảnh gốc, mã ảnh) → xoá dòng ánh
xạ của tin ảnh ở máy thu và gỡ `public_media_key` → xoá các tệp không còn dòng nào trỏ tới. Tệp dùng chung giữ nguyên.

**Vì sao phải xoá cả dòng ánh xạ ở máy thu**: bộ dựng ảnh tái dùng tệp theo băm. Xoá tệp mà giữ dòng thì tin thường đăng sau với đúng ảnh
ấy sẽ trỏ vào tệp không còn, ảnh hỏng im lặng.

Địa chỉ đã mở có thể còn trong bộ đệm khoảng một phút ở CDN và lâu hơn ở trình duyệt đã tải (PB40 bước 2).

### Hai câu hỏi và ba đường đi

```mermaid
graph LR
  A{Hỏi-1: gỡ 199 dòng ảnh<br/>khỏi cloud?} -->|loại| B{Hỏi-2: xoá 193 tệp<br/>trên thùng công khai?}
  A -->|giữ nguyên| C[Dòng và tệp ở lại<br/>ADR-0018 ghi ngoại lệ cho ảnh]
  B -->|xoá| D[Sao lưu danh sách, chờ một lời riêng,<br/>rồi xoá — không lùi được]
  B -->|giữ nguyên| E[Không trang nào dẫn tới tệp<br/>nhưng có địa chỉ thì vẫn mở được]
```

## 6. Đã loại

- **Tự suy mục lọc từ `CHILD_OF_LIVE`** thay vì khai tay: bớt được phép soát, nhưng giám sát phán khai tay kèm phép soát, và các đột biến
  của GT9, VT1 đang thay chuỗi trên khai báo hiện có.
- **Dời `locTinAnh` sang `pipeline/lib/`**: đột biến đã ký của GT9 thay chuỗi trong `sync-cloud.mjs`; dời là làm chúng thôi đo.
- **Bỏ qua tin ảnh ở data-api**: data-api không có view của máy thu, và dòng vẫn nằm trên cloud.

## 7. Giáp ranh

NG5 (`feat/danh-ba-nguoi-len-cloud`) sửa cùng tệp, ngay sau `locTinAnh`. HT69 gộp sau NG5; lấy main vào rồi chạy lại phép soát, vì NG5
thêm bảng vào `FILL`. Tới khi HT69 xong không ai chạy lệnh dựng ảnh công khai (giám sát phán 21/12).
