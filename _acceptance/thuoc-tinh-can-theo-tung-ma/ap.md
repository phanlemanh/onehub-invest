# Tờ áp mẫu — DA80 thuộc tính căn lấy lần thu mới nhất của từng mã

Bản mẫu, soạn trước Cổng Phạm vi. Các chỗ «điền sau» được điền ở lượt chấm, trước Cổng Bằng chứng. Chỉ chạy khi hồ sơ đã ký, PR đã gộp, từ `main`, và giữ khoá máy.

## 1. Lệnh áp

Chạy xem trước, đọc, rồi mới ghi. Số dự kiến lấy ở mục 2 của tờ này:

```bash
node pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs
```

```bash
node pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs --ghi --db-that --du-kien-moi <điền sau> --du-kien-doi 0 --du-kien-mat 0
```

**Luật khai số dự kiến** (áp cho cả lệnh S16 và lệnh bù, mọi hồ sơ về sau):

1. Số khai lấy từ tờ áp của hồ sơ **đã ký**, không chép từ lượt xem trước vừa chạy. Chép từ lượt xem trước thì phép so luôn khớp và không chặn được gì.
2. Trước khi ghi, so bảng «dự án × trường» của lượt xem trước với bảng ở mục 2. Tổng khớp mà một dòng lệch quá 1% hay 5 ô thì dừng: lệnh chỉ so tổng, không tự thấy chỗ này.
3. Lệch thì không tự sửa số cho khớp. Báo giám sát kèm hai bảng.
4. Không khai thì lệnh chỉ cho tối đa 100 ô mới và 100 ô đổi hay mất.

## 2. Số chạy thử

| Dự án | Trường | Ô mới | Ô đổi | Ô mất |
|---|---|---:|---:|---:|
| điền sau | | | | |

Ngày lần thu S08 mới nhất lúc đo: điền sau. Máy thu có lần thu mới hơn thì số sẽ khác; vượt biên thì dừng theo luật 3.

## 3. Sao lưu trước

Điền sau: lệnh sao lưu bảng `field_assertions` và số dòng phải khớp.

## 4. Cách lùi

Lùi theo `run_id` mà lệnh in ra, không dùng `--rut S08`: lệnh ấy rút cả các dòng DA77 đã ghi. Câu lùi: điền sau, thử trên bản chép.

Câu lùi không dựng lại dòng mà lượt chạy đã rút. Vì vậy lượt áp đầu có ô đổi hay ô mất khác 0 thì không ghi, báo giám sát.

## 5. Lệnh kiểm sau

Điền sau. Tối thiểu: số ô mới trong DB đúng số lệnh in; chạy xem trước lần nữa ra 0 ô mới, 0 đổi, 0 mất; số bù không có trong bản chiếu lên cloud; ô «Chưa vào danh bạ» của Ocean Park 1 và 3 đúng mốc.

## 6. Khi nào được chạy lại

- Lời cấm `--ghi` lần hai của DA77 hết hiệu lực khi hàng này đã gộp.
- Mỗi lần chạy: xem trước, so bảng, rồi mới ghi. Có dòng rút mang `khong-con-can-cu` thì báo giám sát.
- S10: dự án đầu tiên được nối thì đo lại cách đọc theo từng mã trước khi ghi.
