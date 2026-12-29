# HT91 thư mục tạm riêng cho ca mốc S06 — thiết kế

## Vấn đề

`pipeline/scripts/thu-duoi-moc-symlink.test.mjs` kiểm lệnh cắt mốc của lịch thu đuôi S06. Ba ca đặt tên thư mục làm việc theo giờ hệ thống
(`mocsym-goc-/<mili giây>`). Hai lượt chấm chạy cùng lúc trên một máy mà trùng mili giây thì dùng chung thư mục: lượt xong trước xoá thư
mục của lượt kia. HT90 mất một vòng chấm vì lỗi này. Đo trên Mac mini 24/12: một luồng 0/40 lượt đỏ, bốn luồng 17/100 lượt đỏ.

## Cách sửa

Ba chỗ gọi `mkdtempSync`: hệ điều hành cấp tên chưa ai dùng, nên hai lượt không thể trùng. Thư mục đã có sẵn khi trả về, nên bỏ lệnh
`mkdirSync` thừa trong hàm `dung`. Mọi câu kiểm giữ nguyên. Mã thật `pipeline/lib/thu-duoi-moc.mjs` không đổi.

Lối khác đã bỏ: ghép thêm số ngẫu nhiên vào tên vẫn có thể trùng; chạy tệp này một mình thì không chặn được lượt chấm khác trên cùng máy.

## Phép đo

`_acceptance/thu-muc-tam-rieng-ca-moc-s06/rang/do.mjs`. Lỗi chỉ hiện khi trùng giờ, nên phép đo cho đồng hồ đứng yên: mọi lượt trùng giờ.
Khi ấy bản cũ đỏ 76/100 lượt, bản mới 0/100. Có thêm một loạt 100 lượt với đồng hồ thật.

## Ngoài phạm vi

Ba bộ thu S07, S10, S16 trong `collector/src/collectors/` đặt tên tệp tạm cùng kiểu. Đó là mã chạy thật thuộc làn ZCode, để hàng riêng.
Test trong `collector/src/test/` ghép giờ với số ngẫu nhiên: vẫn có thể trùng nhưng rất hiếm, cũng thuộc làn ZCode.
