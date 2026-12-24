# HT89 sửa thước GT5 gom tin hai tầng — thiết kế

Hồ sơ: `_acceptance/sua-thuoc-gt5-gom-tin/`. Chỉ đổi thước của GT5; không đổi mã sản phẩm.

## Nguyên nhân

`cong-tac.sh` cấy hai lỗi thử vào một cây mã riêng để chứng thước không mù. Lỗi thử B thay hai chỗ của `pipeline/transform-zalo.mjs`: lời gọi `repostKey`, và nguyên dòng
`import { congTacGom } from "./lib/gom-tin.mjs";`. PR 842 thêm `congTacDoiGia` vào dòng ấy, nên chỗ neo thứ hai khớp 0 lần và lệnh thoát 2. Chỗ neo của lỗi thử A là
`ORDER BY id DESC LIMIT 1`; từ PR 842 chuỗi ấy có hai lần trong `gom-tin.mjs`, và lệnh thay cả hai mà không báo.

## Cách sửa

- Hai lỗi thử tách ra `gt5-cay-dot-bien.mjs`. Dòng `import` thêm vào được nối cuối tệp, vì `import` của ES module có hiệu lực ở mọi chỗ cấp mô-đun. Nhờ vậy không còn neo
  vào dòng `import` nào.
- Chỗ neo của A mang theo tên hằng `CONG_TAC_GOM`, nên chỉ khớp câu đọc công tắc GT5.
- Mỗi chỗ neo phải khớp đúng một lần. Khác một thì thoát 2, in chỗ neo và số lần khớp, không ghi tệp.
- `cong-tac.sh` in sha đường chuẩn và sha mã đang đo. `gt5-trung-ma.mjs` đi theo mọi `import` từ `transform-zalo.mjs` ở hai phía; trùng hết mã thì thước tự nói vế «công tắc
  tắt» không có giá trị chứng. `GT5_CHUAN=<sha>` cho đo vế ấy với mã main trước khi gộp GT5.

## Cách chạy

`rang/ca-bo.sh main|gt17` chạy bảy thước trên một bản mã, ba luồng song song. `rang/chay-bo.sh` dựng cây tạm ở đúng sha, chép ba tệp thước đã sửa vào, in giờ dựng và mốc dữ
liệu của bản chép trước và sau lượt chạy.

## Lối đã loại

| Lối | Vì sao loại |
|---|---|
| Sửa chỗ neo cho khớp dòng `import` mới | Hàng sau thêm tên thứ ba là gãy lại |
| Khớp dòng `import` bằng biểu thức lỏng | Khớp 0 chỗ khi tên công tắc bị tách hay chuyển sang tệp khác, tức gãy lại đúng kiểu này |
| Ghim đường chuẩn về mã trước GT5 | Mọi thay đổi gộp sau GT5 cũng hiện thành lệch, không tách được lỗi của công tắc |
