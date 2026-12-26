# HT97 phép đo cũ theo sổ tiền mới — thiết kế

Hồ sơ: `_acceptance/phep-do-cu-theo-so-tien-moi/`. Hàng HT97 của `docs/plan/lo-trinh.json`. Nguồn: Mạnh chọn «Ngoài-1: mở hợp đồng mới» khi ký Cổng
Bằng chứng HT87 trần chung tiền model (24/12, dòng sổ `d-20261224T151411Z-33`).

## Vấn đề

HT87 đổi sổ cuộc gọi AI: hàm đọc sổ nay cần bảng `ai_spend` và các cột bậc giá của migration 183. Bốn phép đo của hai hồ sơ đã ký không chạy được trên
mã mới. Sản phẩm không sai; phép đo dựng dữ liệu theo khuôn cũ.

| Phép đo | Canh điều gì | Đỏ vì | Có từ |
|---|---|---|---|
| E5 của `nhip-song-db-khong-ghi-cay-kho` (HT68) | bản tin vận hành đếm theo mốc của lượt, không theo giờ DB | lược đồ tạm chỉ áp migration 052 | HT87 |
| E7 của `so-cuoc-goi-ai` (PL29) | trang Cuộc gọi AI ra đúng số của hàm tổng hợp | DB thử chỉ áp 052 | HT87 |
| E8 của `so-cuoc-goi-ai` | khối số gửi cloud sạch, bảng trên cloud khớp | thiếu 183; và bộ dựng trang thoát trước khi in hết nên đầu ra trên 64 KB bị cắt | cắt có trước HT87, thiếu 183 từ HT87 |
| E12 của `so-cuoc-goi-ai` | nhánh PL29 chỉ đổi tệp trong danh sách | so tệp của nhánh ĐANG ĐỨNG với danh sách của PL29, nên đỏ ở mọi nhánh khác | trước HT87 |

Số đo trên M5 ngày 24/12, trong đợt quét của HT87: E5 đỏ, thêm một dòng áp 183 thì 3/3 xanh; E7 đỏ do HT87; E8 đỏ cả ở mã gốc. Đợt quét chạy lại 97 lệnh
của 29 hồ sơ và 69 phép đo còn lại, không thấy phép đo nào khác đỏ do HT87. Ngày 26/12 đo E12 trên khoảng commit của nhánh gốc: 57 tệp, 0 tệp ngoài
danh sách; cùng hàm ấy trên nhánh HT87 ra 109 tệp ngoài.

## Cách làm

1. **E5 (HT68):** `pipeline/lib/ops-facts-moc.test.mjs` áp 183 ngay sau 052 trong lược đồ tạm. Ba ca và các số mong giữ nguyên.
2. **E7, E8 (PL29):** thêm một hàm chung ở `probes/_db.mjs` áp 183, chỉ nhận DB thử `oneinvest_p4_sca_*`, gỡ dòng giá mồi còn đơn vị đồng trước khi áp.
   Bốn tệp dùng nó: `_db.mjs`, `trang.mjs`, `facts.mjs`, `seed.mjs` (tệp mồi cho phép đo giao diện E6). Bản này đã viết ở nhánh HT87 (commit `d4805b7dc`,
   `e3140689b`) rồi hoàn lại để làm ở đây.
3. **E8, phần bị cắt:** `_render.mts` in xong hẳn rồi mới thoát. Phép đo tự mồi thêm dòng cho đầu ra vượt 64 KB, không trông vào lượng dữ liệu của DB nguồn.
   DB nguồn đã có 183 hay chưa thì kết quả như nhau: 183 áp lại được, còn chiều đỏ gỡ hẳn bảng `ai_spend` khỏi DB thử.
4. **E12:** ghim vào nhánh gốc của PL29, từ `48cfb8473` tới `a30e4bc52` (nhánh gộp ở PR 181). Hai commit đã ở `main`. Thiếu commit thì thoát 2, không xanh.
   Sau khi ghim, phép đo này là bằng chứng của lúc ký: nó không đỏ vì thay đổi mới nữa, chỉ đỏ khi danh sách hay khoảng commit bị sửa.
5. Ghim lại bằng chứng của `so-cuoc-goi-ai` vì nhánh này sửa tệp trong thư mục hồ sơ ấy. Chạy trên M5.

## Lối đã loại

- **Khai E12 «không chạy nữa»:** rẻ hơn. Cả hai lối đều thôi canh thay đổi mới; ghim thì AC-10 của PL29 còn bằng chứng chạy lại được, khai không chạy thì chỉ còn lời khai.
- **Cho hàm đọc sổ chạy được khi thiếu 183:** sửa sản phẩm để vừa lòng phép đo, và trần tiền sẽ có một đường bỏ qua bảng tiền.
- **Áp mọi migration vào DB thử:** hai phép đo cần một DB nhỏ, dựng trong vài giây.

## Bảng phủ

| Phép đo | Xanh trên mã mới | Đỏ khi cấy lại lỗi nó canh | Đỏ khi thiếu 183 |
|---|---|---|---|
| E5 HT68 | AC-1 | AC-1: bỏ mốc ở từng khối (ca ba của tệp) | AC-1 |
| E7 | AC-2 | AC-2: thêm một cuộc gọi | AC-2 |
| E8 | AC-3 | AC-3: chèn chữ tự do, đổi tên khoá, đầu ra bị cắt | AC-3 |
| E12 | AC-4 | AC-4: một tệp ngoài danh sách, thiếu commit | không liên quan |

## Phép đo của chính hàng này

Để không mắc lại lỗi của E12, mọi vế «so với bản gốc» đọc hai commit cố định trong `rang/moc.json`: gốc là `39f0e333a`, chốt là commit cuối của nhánh trước lượt ghim.
Trước khi gộp, máy còn xét từ gốc tới đầu nhánh, bỏ phần đến từ `main`, nên sửa thêm sau khi chốt cũng bị bắt.

## Giới hạn

- E6 (phép đo giao diện của PL29) chạy bằng tác tử, không nằm trong làn máy. Trang Cuộc gọi AI đổi ở HT87 và đã được chấm giao diện ở hồ sơ HT87.
- Khoảng 85 tệp đo của các hồ sơ khác cũng so theo nhánh đang đứng như E12. Chúng chỉ đỏ khi có ai chạy lại ở nhánh khác. Không sửa ở đây.
