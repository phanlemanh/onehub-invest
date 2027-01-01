# NB16 thứ tự nhãn khi đối chiếu: kết quả chứng nguyên nhân (N1, 01/01 21:53–22:02, M5, mức bộ nhớ 1, tải 7,0–8,8, commit 09b2d25ae)
Ca: `app/tests/xuat-xu-nhan.test.tsx`, NB2-AC-2 «lô chờ không đổi chỗ đọc nhãn nào trong 16 tệp». Mọi lượt trên DB riêng, bản sao tệp test tạm.
| Lượt | Cách ép | Mã nguyên bản | Thêm ORDER BY ở cả hai chỗ |
|---|---|---|---|
| Trọn tệp | không ép | xanh 13/13 | xanh 13/13 |
| Trọn tệp | ANALYZE giữa hai lần đọc | xanh 13/13 | xanh 13/13 |
| Trọn tệp | VACUUM ANALYZE giữa hai lần đọc | xanh 13/13 | xanh 13/13 |
| Trọn tệp | ANALYZE ngay trước lần đọc đầu + CLUSTER giữa | xanh 13/13 | xanh 13/13 |
| Trọn tệp | ANALYZE lúc bảng 240 dòng, không ép giữa | xanh 13/13 | không chạy |
| Trọn tệp | ANALYZE lúc 240 dòng, rồi ANALYZE giữa (291 dòng) | ĐỎ, chỉ `labels-luot-hai.ts`, chỉ khác thứ tự | xanh 13/13 |
| Trọn tệp | như trên, lần giữa là VACUUM ANALYZE | ĐỎ, như trên | không chạy |
| Trọn tệp | tắt dùng chỉ mục giữa hai lần đọc | ĐỎ, như trên | xanh 13/13 |
| Lẻ một ca | ANALYZE giữa | ĐỎ, `labels-queries.ts`, chỉ khác thứ tự | (chỉ sửa luot-hai: vẫn đỏ ở queries) |
| Lẻ một ca | CLUSTER giữa | ĐỎ, cả hai tệp, chỉ khác thứ tự | (chỉ sửa luot-hai: luot-hai hết, queries còn) |
Cơ chế: kế hoạch đọc `eval_labels` đổi từ `eval_labels_labeler_idx` sang `eval_labels_item_id_labeler_id_field_key` khi thống kê đổi, nên thứ tự dòng đổi.
Hai chỗ cần thứ tự: `app/src/lib/labels-luot-hai.ts:49` (bản thử: ORDER BY id) và `dongThuan` ở `app/src/lib/labels-queries.ts:267` (bản thử: ORDER BY field).
Chưa chứng: ngày 30/12 autovacuum có cập nhật thống kê đúng hai lúc ấy hay không. Không còn nhật ký. DB thử bật autovacuum, nhịp 1 phút; bộ chạy lúc ấy hơn 17 phút.

# Lượt chứng của dãy LT4, 01/01 23:52 và 02/01/2027 00:25–00:34, M5, commit c911bc1c3
Mọi lượt trên DB riêng, chạy trọn tệp ca đã ký của NB2; chỗ sửa chỉ ở bản chép tạm.
| Bản | Cập nhật thống kê | Tắt chỉ mục | Tắt quét cả bảng |
|---|---|---|---|
| Mã cũ, 00:25 | đỏ 3/3 (`labels-luot-hai.ts`) | đỏ 1/3 (`labels-luot-hai.ts`) | đỏ 0/3 |
| Bản thử thêm thứ tự, 00:25 | xanh 3/3 | xanh 3/3 | xanh 3/3 |
| Chỉ sửa hai câu đầu, 23:52 | xanh 2/2 | **đỏ 1/1, `pipeline/do-hang-ngay.mjs`**, chỉ khác thứ tự thẻ | không chạy |
Tắt quét cả bảng không ra đỏ vì ở dữ liệu thử Postgres vốn đã đọc bằng chỉ mục, tắt đi không đổi gì.
Quét mười một kiểu đọc trong cùng lượt 00:25: mã cũ lệch ở `labels-luot-hai.ts` và `labels-queries.ts`, chỉ khác thứ tự; sửa hai câu thì 0 tệp lệch. Lượt quét này không dựng lại được chỗ lệch ở `do-hang-ngay.mjs`.
Bản thử 00:25 có thêm thứ tự ở năm câu; câu thứ năm (`pipeline/lib/do-lam-giau-db.mjs`) đã rút khỏi phạm vi vì phần trong của nó vốn đã xếp.
Nhật ký: `~/.local/share/onehub/cham/nb16-chung-0101.log`, `nb16-gop-0201.log` trên Mac mini.
