# NB16 thứ tự nhãn khi đối chiếu — thiết kế

Hồ sơ: `_acceptance/thu-tu-nhan-khi-doi-chieu/` · hạng T2 · dựng trên NB2 xuất xứ nhãn, lớp chờ.

## 1. Vì sao

Ca đã ký NB2-AC-2 đọc nhãn hai lần, trước và sau khi có một lô chờ, rồi so nguyên văn. Hai câu đọc không ghi thứ tự, nên khi Postgres cập nhật thống kê giữa hai lần và
đổi chỉ mục dùng để đọc, cùng những dòng ấy trả về theo thứ tự khác và ca đỏ dù dữ liệu đúng. Bộ app vì thế thỉnh thoảng đỏ.

Chứng 01/01/2027 trên M5, commit `09b2d25ae`, DB riêng: cập nhật thống kê giữa hai lần đọc, hoặc tắt dùng chỉ mục, thì ca đỏ và chỉ khác thứ tự dòng; thêm thứ tự ở cả hai
câu thì xanh 13/13. Sửa một câu thì vẫn đỏ ở câu kia. Chưa chứng được lượt đỏ 30/12 có đúng nguyên nhân này hay không, vì không còn nhật ký.

## 2. Sửa gì

| Chỗ | Câu đọc | Thêm |
|---|---|---|
| `app/src/lib/labels-luot-hai.ts`, `doiChieu` | nhãn của một người trên một thẻ | `ORDER BY id` |
| `app/src/lib/labels-queries.ts`, `dongThuan` | số khớp theo trường của một lát | `ORDER BY field` |

- `id` là khoá chính tăng dần, nên thứ tự là thứ tự lưu. Câu đọc trường hợp ngay bên cạnh cũng dùng `id`.
- `field` là khoá duy nhất của một lát trong view, và `pipeline/label-agreement.mjs` đọc cùng view cũng xếp theo `field`.

Màn không đổi: bảng so và bảng đồng thuận tra dòng theo tên trường, số thấp nhất lấy bằng phép nhỏ nhất.

## 3. Lối đã bỏ

- Sửa ca NB2-AC-2 cho nó bỏ qua thứ tự: ca đã ký, không sửa; và API vẫn trả thứ tự thất thường.
- Tắt cập nhật thống kê tự động trong DB thử: che triệu chứng, hai câu đọc vẫn vậy.

## 4. Các câu cùng kiểu khác

Đã đọc mọi câu `SELECT` trên các bảng `eval_label*` ở `app`, `agent`, `pipeline`, `scripts`, trừ tệp kiểm.

- `app/src/lib`: các câu còn lại trả một dòng, trả số gộp, hoặc đã có thứ tự.
- Bốn câu ở `agent` và `pipeline` trả nhiều dòng không ghi thứ tự: `cham-lenh.ts:30`, `eval-classify.mjs:59`, `do-mot-can-nha.mjs:214`, `label-agreement.mjs:17`. Mã đọc chúng gom theo khoá rồi
  mới đếm. Ghi lại, không sửa ở vòng này.

## 5. Phép đo

- Ca mới `app/tests/thu-tu-nhan.test.tsx` truyền một kết nối riêng vào hai hàm và đổi cách đọc bằng công tắc của Postgres trên chính kết nối ấy. Mỗi lượt chạy đều chạy kèm bản chép bỏ
  thứ tự: bản chép phải cho hai dãy khác nhau thì lượt so của bản đang có mới được tính.
- `rang/chung-thu-tu.sh` chạy trọn tệp ca đã ký của NB2, chỉ chèn lệnh ép vào bản chép tạm: bản bỏ thứ tự đỏ, bản đang có xanh. Kịch bản rút từ kịch bản của lượt chứng 01/01, chỉ
  chạy trên DB lượt ở M5. Kết quả lượt chứng ấy chép vào `rang/chung-nguyen-nhan.md`.
