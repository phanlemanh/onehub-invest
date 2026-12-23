---
schema_version: 1
feature: Mỗi lượt đồng bộ chỉ gửi lên cloud dòng đã đổi, tự chép trọn khi đổi quá nhiều hay khi lượt trước hỏng, bật tắt bằng một lệnh
slug: bat-lai-dong-bo-tang-dan
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [cli, pipeline]
status: draft
approved_by:
approved_at:
design_doc: docs/superpowers/specs/2026-12-23-bat-lai-dong-bo-tang-dan-design.md
---

# Acceptance Contract: bat-lai-dong-bo-tang-dan

## Context

Mỗi lượt đồng bộ chép lại trọn 32 bảng, 2,27 triệu dòng, trung vị 805 giây, dù trong gần tám giờ chỉ 130.747 dòng đổi. HT10 đã có đường chỉ gửi dòng đổi, đã ký, tắt từ 05/12 vì một lượt
vượt 70 giây. Hàng này sửa bốn chỗ còn thiếu rồi bật lại.

**Số nào đổi:** thời gian một lượt thường từ 805 giây xuống khoảng 80–150 giây (ước, đo thật ở lượt bật đầu). Lệnh đo: `node scripts/do-nhip-cloud-sync.mjs --gio 24 --khoang-giay 1200 --tran-giay 240`.

Gộp mã không đổi gì trên cloud. Bật thật và mức lùi mới là lời riêng của Mạnh (Hỏi-1, Hỏi-2).

Dòng đổi ở máy thu suốt cả ngày. Số «94% lượt có bảy bảng đứng yên» là suy từ lịch chạy; lần ghi tay ngoài lịch không thấy được ở đó và phải bắt được bằng băm (AC-2).

## Criteria

- AC-1 (cross-layer): Given sổ băm còn tốt, When số dòng sẽ gửi cộng khoá sẽ xoá, tính cả dòng con kéo theo, là N+1, hay thời gian đã chạy cộng thời gian ước cho các dòng ấy vượt trần, Then chính lượt ấy chép trọn bằng dòng vừa đọc,
  không đọc lại máy thu, chạy theo trần lượt trọn, in số dòng đổi và lý do, và «cloud» bằng máy thu; đúng N dòng và còn đủ thời gian thì vẫn gửi phần đổi. N mặc định 200.000.
- AC-2 (cross-layer): Given một lượt trọn đã xong, When máy thu có dòng đổi theo lịch, dòng ghi tay ngoài lịch, tin nghỉ, bảng hạng giá tính lại trọn, thêm một cột vào bảng tin rao ở cả hai phía, Then sau một lượt tăng dần mọi bảng của
  «cloud» bằng máy thu từng dòng; tính lại hạng giá mà không số nào đổi thì gửi 0 dòng; dòng bị sửa tay trên «cloud» được kéo về ở lượt trọn kế.
- AC-3 (cross-layer): Given một bảng có khoá mà số dòng trên «cloud» khác số dòng trong sổ (bảng bị bỏ qua ở lượt trọn trước, bảng mới, lượt trước bị giết trước khi ghi sổ, dòng thêm tay trên «cloud»), When tới lượt tăng dần, Then lượt ấy
  chép trọn, in tên bảng và hai số, và dòng thừa không còn trên «cloud»; lượt sau nữa lại gửi phần đổi. Bảng không có khoá không kích luật này.
- AC-4 (cross-layer): Given một lượt tăng dần hỏng khi mã còn chạy, ở bất kỳ pha nào sau khi chọn kiểu, When lượt kế chạy, Then lượt kế chép trọn và in pha đã hỏng; lượt kế xong thì lượt sau nữa lại gửi phần đổi. Riêng lượt bị
  chặn vì xoá quá nửa số dòng một bảng thì lượt kế soát lại và vẫn dừng, kể cả khi số dòng đổi quá N; bộ soát tên nguồn và quyền đọc công khai vẫn chặn trước khi gửi ở cả hai kiểu.
- AC-5: Given tệp cấu hình của máy thu, When chạy `bat`, `tat`, `xem`, `ep-tron`, Then `bat` và `tat` chỉ đổi hai dòng của hàng này, giữ quyền 600 và mọi dòng khác, có bản sao lưu; chạy hai lần cho cùng kết quả; `ep-tron` làm đúng
  một lượt kế chép trọn, kể cả khi gõ lúc một lượt đang chạy; `xem` in kiểu, trần, trạng thái sổ, lượt gần nhất, số lượt tăng dần hỏng trong 24 giờ; không lệnh nào in giá trị khoá.
- AC-6 (cross-layer): Given tệp cấu hình đã `bat`, When lượt chạy, Then trần lượt tăng dần là 240 giây, N đọc được từ cùng tệp; quá trần thì «cloud» giữ bản trước, lượt kế chép trọn; chưa `bat` thì mọi lượt chép trọn như hôm nay với
  trần cũ; giá trị sai khuôn thì lượt dừng trước mọi lời gọi, nêu tên biến, và `tat` đưa về chạy được.
- AC-7 (cross-layer): Given bản chép DB máy thu trên M5 và một DB đóng vai cloud, đủ mọi bảng của lượt thật, When chạy lượt trọn, lượt không có gì đổi, lượt đổi khoảng 10.000 dòng, 130.000 dòng và 200.000 dòng, Then in thời gian từng
  pha tới lúc ghi xong; phần ở máy thu của lượt không có gì đổi không quá 75 giây; hai phía bằng nhau sau mỗi lượt. Độ trễ mạng và tốc độ cloud ghi rõ là chưa đo.
- AC-8: Given lệnh đo số dòng của NG5, When nạp nó, Then không nạp tệp đồng bộ; mẫu tên cột cấm chỉ khai ở một chỗ và bộ soát cột cấm vẫn đỏ khi cấy một cột.
- AC-9: Given `cloud-sync.log` có cả hai kiểu lượt, When chạy lệnh đo nhịp với ngưỡng của hàng này và thước «Đồng bộ cloud», Then lệnh đo kết luận theo ngưỡng đã khai, không khai thì giữ đúng ngưỡng của HT10; thước đỏ khi có từ hai lượt tăng
  dần hỏng trong 24 giờ dù xen kẽ lượt trọn xanh, không tính lỗi mạng lúc gửi; dòng mới của hàng này không làm hỏng bộ đọc nào của tệp ấy.
- AC-10: Given vòng xong, When đọc `ap.md`, Then có lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau; nói rõ bước bật cần lời riêng của Mạnh, việc phải xem ở ba lượt đầu, và điều kiện dừng.

## Lời của HT10 đổi theo hàng này

HT10 (`cloud-sync-tang-dan-va-tran`) đã ký. Bốn lời dưới đổi; các lời khác giữ nguyên.

| Tiêu chí HT10 | Lời cũ | Lời mới |
|---|---|---|
| AC-4 | tráo lỗi hay lùi thì sổ không đổi một dòng | sổ băm vẫn không đổi, nhưng có cờ hỏng nên lượt kế chép trọn |
| AC-6 | quá trần thì sổ không đổi | như trên; trần trên máy thu là 240 giây, mặc định trong mã vẫn 100 |
| AC-10 | đọc, che, so băm trong 60 giây | đọc, nạp sổ, so băm trong 75 giây, vì số dòng đã từ 1,2 lên 2,27 triệu |
| AC-3, AC-5 | sổ tốt thì lượt tăng dần chạy theo khoá | thêm hai lý do chép trọn: đổi quá nhiều, số dòng cloud khác sổ |

## Coverage

- Trục số dòng đổi: không | vài chục (đêm) | khoảng mười nghìn (mỗi lượt nạp S03) | hơn trăm nghìn (sau S06) | đúng N | N+1 [thước CE: sáu cặp chụp băm ngày 22–23/12, bảng phủ ca §1]
- Trục lý do dòng đổi: theo lịch | ghi tay | tính lại trọn | đổi cấu trúc | sửa trên cloud | tin nghỉ [thước CE: bảng phủ ca §2]
- Trục trạng thái sổ: tốt | rỗng | hỏng | lệch số dòng với cloud | bị ép chép trọn | từ điển tên nguồn đổi [thước CE: `docSo`, `chonKieu`, `ghiSo`]
- Trục pha hỏng: đọc | soát | chặn xoá quá nửa | gửi | ghi có mã lỗi | ghi không rõ kết quả | quá trần | soát sau khi ghi [thước CE: 49 lượt hỏng từ 07/12, bảng phủ ca §3]
- Trục công tắc: chưa bật | bật | tắt giữa ngày | ép một lượt trọn [thước CE: vòng đời lệnh]
- Trục bên đọc nhật ký và tệp trạng thái: thước 24 giờ | thước nhịp | kho cảnh báo | trang vận hành [thước CE: tìm mọi chỗ đọc `cloud-sync.log` và `cloud-sync-swap.json`, bảng phủ ca §4]

## Out of scope

- Đổi hẹn giờ 15 phút xuống 2 phút: lời Hỏi-2 của HT10, chưa cho.
- Làm lượt chép trọn nhẹ hơn, và ba lời cloud của NG5 (xin sau khi hàng này chạy ổn ít nhất hai ngày).
- Giảm số dòng hạng giá đổi, hay tính hạng giá thưa hơn.
- Đổi đường gửi dòng (cổng quản trị của cloud), thêm bảng hay cấu trúc trên cloud.
- Tự động tắt tăng dần: người trực tắt bằng một lệnh.
- Phát hiện trong ngày dòng cloud đủ số mà sai nội dung: lượt trọn 03:00 chép đè.

## Notes

- Áp sau khi gộp, từ `main`, theo `ap.md`. Bước bật chờ lời riêng của Mạnh.
- Nguyên nhân lượt 96 giây ngày 05/12 chưa tách được giữa số dòng đổi và cloud bận.
