# GT2 lop-bai-dang-chung — một lớp lần đăng S03 cho ba nơi đọc

Hàng GT2 (T3) của mốc MS4 «Một căn là một dòng» (hạn 10/12). Cổng Đáng: Mạnh «Làm GT2» (05/12, 10:59:50Z, phiên U1).

## Bài toán

S03 về thành từng sự kiện rời: tin chữ và tin ảnh (mỗi ảnh một sự kiện, chữ chỉ là URL). Một lần đăng của môi giới gồm một tin chữ và
các tin ảnh quanh nó. Kho chưa có đơn vị «lần đăng»: mỗi nơi tự gọi luật ghép rồi dùng kết quả theo cách riêng.

Đọc mã ngày 05/12 (nhánh từ `main` c2ce19cee):

| Nơi đọc | Hàm | Tập bài chữ nhận ảnh | Lúc tính | Ghi ra |
|---|---|---|---|---|
| transform-media | `baiAnhCuaTin` (`pipeline/transform-media.mjs:59`) | chỉ bài chữ nằm trong `sale_offers.post_ids` S03 | mỗi lượt nạp | bảng `media` |
| đọc ảnh bằng model | `chonTapDoc` (`pipeline/lib/vlm-anh.mjs:123`) | mọi bài chữ, rồi lọc | mỗi lượt đọc | `silver_labels.probabilities.anh[]` |
| màn gắn nhãn | `ghepChoMau` (`pipeline/lib/ghep-mau.mjs:13`) | bài chữ của lát mẫu | một lần mỗi lát, đóng băng | `eval_label_items.ghep` |

Cả ba gọi cùng `ganBaiAnh` (`pipeline/lib/gop-anh.mjs:26`): cùng nhóm, cùng người gửi, dưới 120 giây, gần nhất, hoà thì bài chữ đứng sau
thắng rồi `post_id` nhỏ hơn. Luật ghép vì thế đã chung. Ba thứ chưa chung:

- Không có đơn vị lần đăng nào để gọi tên: mỗi nơi dựng lại bản đồ ảnh → chữ và tự giữ.
- Mã album của nguồn (GT0 `ma-album-s03`, cột `stg_zalo_posts.album_meta`, chưa gộp) chưa nơi nào dùng.
- Dấu «suy ra» chỉ có ở màn gắn nhãn (nhãn «Ghép suy ra» trên thẻ). Bảng `media` và `silver_labels` không phân biệt ảnh ghép theo giờ với ảnh
  của chính bài.

## Số đếm (DB máy thu `localhost:5433/oneinvest`, chỉ SELECT, 05/12)

| Ô | Số |
|---|---|
| Bài S03 (mới nhất mỗi `post_id`, bỏ bài thử) | 341.130 |
| Bài chữ / bài chỉ-ảnh | 210.059 / 131.071 |
| Bài ảnh ghép được vào một bài chữ | 96.022 (73,3%) |
| Bài ảnh không có bài chữ trong 2 phút (không có lần đăng) | 35.049 |
| Bài ảnh ghép được mà có từ 2 bài chữ trong cửa sổ (máy chọn gần nhất) | 23.481 |
| Bài ảnh ghép vào bài chữ đang nằm trong tin S03 | 76.834 |
| Bài chữ có ảnh ghép | 51.014 |
| Thẻ gắn nhãn có cột `ghep` / có bài chữ | 451 / 369 |
| Thẻ có bài chữ mà ghép đóng băng khác ghép tính lại hôm nay | 0 / 369 |
| Thẻ đã gắn nhãn có ảnh ghép | 17 |
| Nhãn người «Ghép sai» | 0 |
| Dòng `silver_labels` S03 đọc ảnh | 100 |
| Cột `album_meta` trên DB máy thu | chưa có (GT0 chưa áp) |

Nghĩa của số: hôm nay ba nơi KHÔNG lệch nhau về kết quả ghép, vì cùng một hàm. Ngưỡng «ba nơi đọc ra cùng một kết quả» vì thế là một
bất biến phải giữ khi thêm mã album, không phải một lỗi đang có. Tỉ lệ «Ghép sai» chưa đo được: 17 thẻ, 0 nhãn.

## Thiết kế

### Lớp `pipeline/lib/lan-dang.mjs` (hàm thuần, không import pg)

`lanDang(posts, { cuaSoGiay })` nhận bài S03 (có thể kèm `album_meta`) và trả:

- `lan`: Map `lan_id → { chu_ref, anh_refs, album_keys, so_chu_gan, cach }`. `lan_id` là `post_id` của bài chữ; lần đăng không có bài chữ
  (album không nối được chữ) lấy `post_id` nhỏ nhất của album.
- `theoBai`: Map `post_id → { lan_id, vai: "chu" | "anh", cach }` cho mọi bài có lần đăng.

Luật:

1. Bài ảnh không có khoá album: ghép đúng như `ganBaiAnh` hôm nay. Nối chữ ↔ ảnh ghi `cach: "suy-ra"`.
2. Bài ảnh có khoá album (`[conversation_id, sender_id, group_layout_id]`, cùng `khoaGom` của GT0): mọi ảnh cùng khoá vào CÙNG một lần
   đăng. Bài chữ của album là bài chữ gần nhất với BẤT KỲ ảnh nào của album theo luật 1. Nối ảnh ↔ ảnh ghi `cach: "album"`, nối album ↔
   chữ vẫn `suy-ra`, vì nguồn không cho biết chú thích nào thuộc album. Album không có bài chữ trong cửa sổ thành một lần đăng không chữ.
3. Album và luật thời gian bất đồng (luật 1 cho một ảnh của album vào bài chữ khác): album thắng, lệnh đo đếm ca này.
4. Không có `album_meta` ở đâu cả thì đầu ra trùng từng cặp với `ganBaiAnh`.

`docAlbum(client)` đọc `album_meta` khi cột có mặt, trả Map rỗng khi chưa có cột (DB chưa áp migration của GT0).

### Ba nơi đọc từ lớp

- `baiAnhCuaTin` thay `ganBaiAnh` bằng `lanDang`. Dòng `media` không thêm cột: ảnh ghép nhận ra được vì `post_id` của nó không nằm trong
  `post_ids` của tin. Kết quả không đổi khi chưa có album.
- `chonTapDoc` đọc ảnh theo lần đăng. Mỗi ảnh trong `anh[]` thêm `cach` (`rieng` | `suy-ra` | `album`), cạnh `lo_nguon` sẵn có.
- `ghepChoMau` lấy cụm từ lớp. Cột `ghep` thêm `cach` và `luat: "lan-dang@1"`. Lát đã đóng băng giữ nguyên (không ghi lại khi không có
  `--lam-lai`). App đọc thêm `cach` và hiện nhãn «N ảnh cùng album» cạnh nhãn «Ghép suy ra» khi lần đăng có album.

Hàm thứ tư `pipeline/scripts/do-gop-anh.mjs` (SQL viết lại độc lập để kiểm) giữ nguyên: nó là thước, không phải nơi đọc.

### Lệnh đo `pipeline/do-lan-dang.mjs` (chỉ đọc)

Một giao dịch READ ONLY, `statement_timeout`. In:

- Số bài ảnh: ghép theo album, ghép suy ra, không có lần đăng, có từ 2 bài chữ trong cửa sổ; số ca album thắng luật thời gian.
- Ba nơi đồng nhất: tính kết quả của từng nơi trên cùng dữ liệu, so với lớp. Transform: tập ảnh mỗi tin. Đọc ảnh: tập ảnh mỗi bài chữ.
  Gắn nhãn: cụm của từng thẻ. In số lệch từng nơi. Lệch khác 0 thì thoát 1 và ghim `post_id` đầu tiên lệch.
- Nhãn «Ghép sai»: số thẻ có ảnh ghép đã gắn nhãn, số nhãn «Ghép sai», tỉ lệ kèm cận Wilson 95%. Dưới 30 thẻ thì in «chưa đủ mẫu», không
  in tỉ lệ.
- Không in chữ bài, tên nhóm, tên người.

## Lựa chọn

- **Lưu bảng riêng hay tính lại mỗi lần**: câu ROADMAP để dành cho Cổng Phạm vi. Khuyên: tính lại, không migration. Lý do: hôm nay 0/369 thẻ
  lệch; luật 11 «đo trước khi build»; dữ liệu album còn 0 dòng. Lối khác: bảng `s03_lan_dang` ghi ở bước transform. Giá: một migration, thứ
  tự chạy, lát gắn nhãn vẫn phải tự đóng băng. Hỏi-1 trên thẻ.
- **Album thắng luật thời gian**: theo câu giao «dùng mã album nếu nguồn có».
- **Không thêm cột vào `media`**: dấu suy ra suy được từ `post_ids`; thêm cột vào bảng RESO cần tra DD và không có người đọc.
- **Mã chạm album viết sau khi GT0 gộp**: fixture album phải rút từ bộ nạp thật của GT0, không viết tay khuôn `album_meta`.

<!-- <<<UX-SPEC-TEMPLATE -->
## Đặc tả UX

### 1. Luồng

- Suôn sẻ: `/ops/labels` → mở thẻ có ảnh ghép → thấy «Ghép suy ra · N ảnh» và, khi có album, «M ảnh cùng album» → gắn nhãn như cũ (điểm ra: lưu nhãn).
- Biên: lần đăng chỉ có album, không chữ → dòng «Không có tin chữ trong 2 phút» như hôm nay, kèm nhãn album.
- Lỗi & quay lại: không đổi so với hôm nay (ảnh hỏng → «Ảnh không tải được» + Thử lại).

### 2. Kiểm kê màn

| Màn | MỘT việc của màn | Vào từ / ra tới |
|---|---|---|
| Thẻ gắn nhãn `/ops/labels` | gắn nhãn một tin | danh sách lát / thẻ kế |

### 3. Bảng trạng thái

<!-- <<<UX-STATE-TABLE -->
| Trạng thái | Màn | Hiển thị gì | Người làm gì tiếp |
|---|---|---|---|
| ST-the-suy-ra | thẻ gắn nhãn | «Ghép suy ra · N ảnh» (như hôm nay) | gắn nhãn; ghép sai thì chọn «Ghép sai» |
| ST-the-album | thẻ gắn nhãn | thêm «M ảnh cùng album» | như trên |
| ST-the-khong-chu | thẻ gắn nhãn | «Không có tin chữ trong 2 phút» (+ nhãn album nếu có) | như trên |
<!-- UX-STATE-TABLE>>> -->

### 4. Hành vi

- Lát đã đóng băng trước GT2 không có `cach`: thẻ hiện như hôm nay, không có nhãn album.

### 5. Xuất xứ component

| Component | Nấc (dùng / ghép / mở rộng / tạo) | Vì sao (1 dòng) |
|---|---|---|
| `Badge` `@/components/reui/badge` | dùng | cùng kiểu nhãn «Ghép suy ra» đang có trên thẻ |

### 6. Khuôn IA đã chọn + căn cứ

Khuôn IA: danh-sách-chi-tiết (master-detail)
Căn cứ: màn có sẵn, GT2 chỉ thêm một nhãn chữ trên thẻ chi tiết; không đổi khuôn.

### 7. Thẻ việc

| Trường | Giá trị |
|---|---|
| Ai dùng | người gắn nhãn của đội vận hành |
| Việc chính | gắn nhãn một tin S03 và báo khi ảnh ghép sai |
| Tần suất | mỗi ngày |
| Số bản ghi | hàng trăm trở lên |
| Thiết bị | máy tính |
<!-- UX-SPEC-TEMPLATE>>> -->

## Hình: lớp lần đăng

```mermaid
flowchart LR
  stg["stg_zalo_posts S03<br/>(+ album_meta khi GT0 áp)"] --> L["lanDang<br/>pipeline/lib/lan-dang.mjs"]
  L -->|"Hỏi-1 khuyên: tính lại mỗi lần"| T["transform-media → bảng media"]
  L --> V["chonTapDoc → silver_labels anh[].cach"]
  L --> G["label-ghep → eval_label_items.ghep (cach, luat)"]
  L -.->|"Hỏi-1 lối khác: bảng s03_lan_dang"| B[("bảng riêng<br/>+ migration")]
  T & V & G --> D["do-lan-dang.mjs<br/>số lệch từng nơi = 0"]
  G --> N["nhãn Ghép sai: nhóm trước / nhóm sau<br/>Hỏi-2: n ≥ 30 → tỉ lệ, dưới 30 → chưa đủ mẫu"]
```
