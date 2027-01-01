# NB16 thứ tự nhãn khi đối chiếu — thiết kế

Hồ sơ: `_acceptance/thu-tu-nhan-khi-doi-chieu/` · hạng T2 · dựng trên NB2 xuất xứ nhãn, lớp chờ.

## 1. Vì sao

Ca đã ký NB2-AC-2 đọc nhãn ở 16 tệp hai lần, trước và sau khi có một lô chờ, rồi so nguyên văn. Bốn câu đọc không ghi thứ tự, nên khi Postgres đổi cách đọc giữa hai lần thì cùng
những dòng ấy trả về theo thứ tự khác và ca đỏ dù dữ liệu đúng. Bộ app vì thế thỉnh thoảng đỏ.

Chứng 01/01 và 02/01/2027 trên M5, DB riêng, số ở `rang/chung-nguyen-nhan.md`: mã cũ đỏ 4 trên 9 lượt ép, bản thử xanh 9 trên 9. Chưa chứng được lượt đỏ 30/12 có đúng nguyên nhân này
hay không, vì không còn nhật ký.

## 2. Sửa gì

| Chỗ | Câu đọc | Thêm | Đã thấy lệch |
|---|---|---|---|
| `app/src/lib/labels-luot-hai.ts`, `doiChieu` | nhãn của một người trên một thẻ | `ORDER BY id` | có, nhiều lượt |
| `app/src/lib/labels-queries.ts`, `dongThuan` | số khớp theo trường của một lát | `ORDER BY field` | có, nhiều lượt |
| `pipeline/do-hang-ngay.mjs`, `docThe` | thẻ mẫu soát hai tuần | `ORDER BY i.item_id` | có, một lượt |
| `pipeline/do-mot-can-nha.mjs`, `docTheSoat` | thẻ soát căn đã có nhãn | `ORDER BY i.item_id` | chưa; cùng kiểu, trả thẳng dãy thẻ |

- `id`, `item_id` là khoá chính; `field` là khoá duy nhất của một lát trong view. Bốn thứ tự đều không có hai dòng ngang nhau.
- Câu đọc trường hợp cạnh `doiChieu` cũng xếp theo `id`; `pipeline/label-agreement.mjs` đọc cùng view cũng xếp theo `field`.

Màn không đổi: bảng so và bảng đồng thuận tra dòng theo tên trường, số thấp nhất lấy bằng phép nhỏ nhất. Số đo hằng đêm không đổi: các hàm dùng hai dãy thẻ chỉ đếm theo nhóm rồi tự xếp
kết quả.

## 3. Lối đã bỏ

- Sửa ca NB2-AC-2 cho nó bỏ qua thứ tự: ca đã ký, không sửa; và API vẫn trả thứ tự thất thường.
- Tắt cập nhật thống kê tự động trong DB thử: che triệu chứng, các câu đọc vẫn vậy.
- Chỉ sửa hai câu đầu: lượt 23:52 ngày 01/01 vẫn đỏ ở `do-hang-ngay.mjs`.

## 4. Các câu khác không ghi thứ tự ở câu ngoài cùng, không sửa

Phép so NB2-AC-2 có đọc tới, mã tự xếp hoặc gom theo khoá trước khi trả ra:

- `pipeline/lib/eval-classify.mjs:173`, `agent/src/enrich/doc-gop-s03/cham-lenh.ts:30`, `pipeline/label-agreement.mjs:18`, `pipeline/label-ghep.mjs:129`, `pipeline/so-sanh-cach-doc.mjs:40`: gom vào bảng tra
  theo khoá rồi mới đếm.
- `pipeline/lib/label-cases.mjs:57, 65, 66, 67`: kết quả được xếp lại theo mọi cột.
- `pipeline/lib/do-lam-giau-db.mjs:127`: phần trong đã xếp theo thẻ, người gắn, ô; mỗi dòng chỉ nối thêm một dòng.

Phép so không đọc tới, để thành hàng sau nếu cần: `pipeline/eval-classify.mjs:60`, `pipeline/do-mot-can-nha.mjs:172, 468`, `pipeline/do-hang-ngay.mjs:396`, `pipeline/mau-soat-cuon-chieu.mjs:122`, và sáu câu ở
`pipeline/scripts` (`do-quy-uoc-nhom`, `ghep-tin-danh-muc-cham`, hai câu `ghep-tin-danh-muc-lat-nhan`, `ghep-tin-truc-can-lat`, `ghep-tin-truc-can-soat-nhan`).

## 5. Phép đo

- Ca mới `app/tests/thu-tu-nhan.test.tsx` truyền một kết nối riêng vào bốn hàm và đổi cách đọc bằng công tắc của Postgres trên chính kết nối ấy. Mỗi lượt chạy đều chạy kèm bản chép bỏ
  thứ tự: bản chép phải cho hai dãy khác nhau thì lượt so của bản đang có mới được tính.
- `rang/chung-thu-tu.sh` chạy trọn tệp ca đã ký của NB2, chỉ chèn lệnh ép vào bản chép tạm, ba cách ép, mỗi cách ba lượt vì lỗi lúc có lúc không. Kịch bản chỉ chạy trên DB lượt ở M5.

## 6. Ghim lại

Chạy lưới trước-gộp trên bản clone tạm mang các chỗ sửa: 0 hồ sơ đã vào main bị chặn. Chín hồ sơ đã ký trỏ đích danh `pipeline/do-hang-ngay.mjs`: `bac-b1-chi-khu-cap-phuong`, `che-ten-nguon-khong-lay-tu-dau`,
`chi-so-muc-gan`, `do-hieu-qua-hang-ngay`, `do-lam-giau`, `do-mot-can-nha`, `do1-giu-dau-doi-thang`, `thang-bac-moi-b0-b5`, `xuat-xu-nhan-lop-cho`.
