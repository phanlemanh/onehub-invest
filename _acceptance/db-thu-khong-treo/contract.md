---
schema_version: 1
feature: Bài kiểm dựng DB thử không đỏ oan vì mở cùng lúc, và khi đỏ thì tự thoát, không treo máy
slug: db-thu-khong-treo
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
veto_state: mo
veto_opened_at: 2026-12-04T01:56:54Z
approved_by: Mạnh
approved_at: 2026-12-04
---

# Acceptance Contract: db-thu-khong-treo

## Context

Hàng nền, chỉ test. 03 và 04/12 hai lượt đỏ «connect ETIMEDOUT 127.0.0.1:5433 · ECONNREFUSED ::1:5433» ở before() rồi treo, làm Mac mini kẹt
(theo GS và P4). Dựng lại ở discovery/: mở nhiều DB cùng lúc trong khi bước dựng lược đồ chặn vòng sự kiện; kết nối mở muộn không ai đóng.
Mã viết trước hồ sơ này, theo lời giao của GS 04/12. Không sửa mã sản phẩm.

## Criteria

- AC-1: Given sáu DB thử mở cùng lúc trên máy chủ trả lời lệch nhịp, When dựng bằng bản cũ, Then treo (đối chứng); When dựng bằng bản mới, Then xanh cả ba lần, tự thoát.
- AC-2: Given một kho DB thử, When mở rồi đóng, Then mở lần lượt, mọi kết nối được đóng, mọi DB đã tạo được xoá.
- AC-3: Given lỗi giữa chừng hoặc bước dựng lược đồ đứng mãi, When chạy, Then bài đỏ đúng lỗi, lỗi trần giờ gọi tên DB, tự thoát dưới 8 giây, không sót DB hay kết nối.
- AC-4: Given before() hết giờ khi đang mở dở, When after() chạy, Then việc dở bị huỷ, kết nối mở muộn được đóng, DB được xoá; bản bỏ phần huỷ và nhớ kết nối phải bị bắt.
- AC-5: Given mọi tệp test của pipeline, app, scripts, When quét, Then không tệp nào dựng nhiều DB thử cùng lúc.
- AC-6: Given tám tệp test thật trên Postgres thật, When chạy thường, Then cả tám xanh với đủ ca như trước; When ép trần giờ 1 ms, Then cả tám đỏ vì trần giờ và tự thoát trong 120 giây; cả hai lượt không thêm DB thử sót.

## Coverage

- Cách hỏng: mở cùng lúc, lỗi giữa chừng, đứng mãi, before hết giờ (AC-1, AC-3, AC-4). Thứ phải dọn: kết nối, DB, tiến trình con (AC-2, AC-4).
- Tệp: năm tệp GS nêu và ba tệp cùng kiểu (AC-6); mọi tệp còn lại (AC-5). Máy chủ: giả (AC-1…AC-4), thật (AC-6).

## Out of scope

- MAY_CHU theo DATABASE_URL của lượt: hàng riêng (GS phán 04/12).
- Xoá DB thử đang sót; đổi nghĩa ca kiểm cũ; mã sản phẩm.

## Notes

- AC-5 đọc chữ mã nên chỉ thấy lối gọi viết bằng Promise.all; lối khác thì không thấy.
- apTep vẫn chặn vòng sự kiện; chưa soát hết chỗ gọi.
- Lỗi treo chưa tái hiện trên Postgres thật, chỉ ở máy chủ giả: lượt main 98ffa91bb trên M5 (tải 2,9–3,8) không treo. AC-6 chỉ chứng bản mới không hỏng gì và tự thoát.
- DBM-AC-5 đỏ sẵn ở main: chuỗi tìm cũ đi từ fa182946c. Nhánh này đổi đúng hai chỗ chuỗi thành «dungFn(» (GS phán lối A, 04/12), điều ca kiểm không đổi; mốc giữ 17 xanh, 1 đỏ.
- Số M5 ở 5cad4d72c (MSA báo, GS tính cả hai lượt, 04/12): xanh 8/8, 102 ca xanh, 0 đỏ, 0 bỏ qua, 197 giây, tải cao 12,3; cay-loi 8/8, 24 giây; danh sách DB trước và sau khớp.
  Nhật ký: M5 ~/.local/share/onehub/n1-moi-20261204T034921Z/.
- Lượt xanh chạy chung với bộ app của chấm-2. Tam-tep.sh (soi 2 giây) in «thấy 132 DB»; máy đếm riêng của MSA (soi 0,4 giây) thấy 139, gồm 131 của lượt và 8 lạ. Hai máy đếm khác nhau nên không trừ được; danh sách của tam-tep.sh đã mất. Không thước nào dựa vào các số này.
- cay-loi ở 5cad4d72c in «thấy 0 DB» vì soi mỗi 2 giây bị lỡ (MSA thấy ít nhất hai DB), nên vế không sót chỉ dựa vào danh sách trước và sau. Sau đó soi gần liên tục, 0 DB thì hỏng ở cả hai lượt.
- Số M5 ở 48aec8e6a (MSA báo 04/12, không phiên nào chạy chồng): cay-loi 8/8, 13 giây, «thấy 5 DB», không sót; xanh 8/8, 102 ca xanh, 0 đỏ,
  0 bỏ qua, 135 giây, tải cao 5,93, «thấy 131 DB» (máy đếm của MSA cũng 131), không sót. Soi dày không làm chậm: 135 giây, bằng lượt 4c2f2f323
  khi máy rảnh. Nhật ký: M5 ~/.local/share/onehub/n1-moi-20261204T035644Z/.
- Lượt trước ở 4c2f2f323 để lại 7 DB thử trên M5, chưa xoá (GS giữ nguyên).
- Hạn chế đã biết (GS phán 04/12, vòng 1): lỗi gốc là bước dựng lược đồ chặn vòng sự kiện, làm kết nối đỏ ETIMEDOUT. Hôm nay lỗi này
  không dựng lại được: M5 0/7 lần, Mac mini 0/3 lần, dù lúc dò từng được 8/8. Vì vậy ca đối chứng AC-1 tự cấy ETIMEDOUT vào một DB.
  Ca này chứng được hậu quả của kiểu cũ (kết nối mở muộn không ai đóng, tiến trình treo), không chứng được nguyên nhân gốc.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-04:
  - Ngoài-1: ca đối chứng AC-4 gỡ cùng lúc hai dòng bảo vệ kết nối, nên nếu sau này ai xoá chỉ một dòng thì phép thử có thể vẫn xanh.
