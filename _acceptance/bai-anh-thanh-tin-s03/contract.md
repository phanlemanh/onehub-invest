---
schema_version: 1
feature: Tin S03 đọc từ bài chỉ có ảnh tự vào kho, qua bộ luật xác định, có dấu vết và rút được hàng loạt
slug: bai-anh-thanh-tin-s03
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [db, pipeline]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-01
design_doc: docs/superpowers/specs/2026-11-19-bai-anh-thanh-tin-s03-design.md
---

# Acceptance Contract: bai-anh-thanh-tin-s03

## Context

Hàng GT9. Mạnh chốt «Tự vào kho» ngày 18/11 (22:23Z, phiên ĐT2), sau khi được báo phải sửa luật 7 và chấp nhận khoảng 4% tin sai trên mẫu 24 tin. Bài chỉ có ảnh
đã có nhãn đọc gộp trong `silver_labels`, hàng này đưa nhãn đó thành tin. Không gọi model thêm. Số đo nền ở `phu-ca.md`.

## Criteria

- AC-1: Given công tắc tắt hoặc chưa có bảng công tắc, When chạy transform S03 trên ma trận bài có nhãn, Then tập tin, giá trị từng cột và số phát biểu giống hệt bản transform không có móc, và không có dòng mới trong sổ dấu vết.
- AC-2: Given công tắc bật và một bài chỉ có ảnh đủ điều kiện, When chạy transform, Then có đúng một tin S03 sống mang loại tin, giá, số phòng, diện tích của nhãn, người đăng của bài, độ tin cậy `medium`; chạy lại lần hai không đổi mã tin, số tin và giá trị.
- AC-3: Given ma trận viết trước, mỗi ô một bài: nhãn lỗi JSON, không phải tin rao, Yêu cầu, thiếu loại tin, thiếu giá, giá phi lý bốn phía, khoảng giá rộng, bảng tính giá, số tiền giảm, nhiều căn, tệp mang hai nhãn khác nhau, When chạy transform, Then không ô nào thành tin và sổ dấu vết ghi đúng lý do của ô đó; bốn ca đối chứng «giá thu về», «giá TTC», «cắt lỗ 500 triệu, bán 3,2 tỷ» và «9,92 tỷ chưa gồm VAT» vẫn thành tin.
- AC-4: Given năm bài cùng một tệp ảnh do hai người đăng, chỉ một bài mang nhãn, When chạy transform, Then chỉ có một tin chứa cả năm bài, người đăng của tin là người đăng bài sớm nhất; bài có nhãn riêng thì dùng nhãn riêng.
- AC-5: Given tin chữ của cùng người đăng (người đăng thật của bài ảnh hoặc người đăng neo của bộ ảnh) hoặc cùng SĐT, When bài ảnh có cùng loại tin, giá lệch trong 2%, số phòng không mâu thuẫn, Then không sinh tin mới, tin chữ không đổi, sổ ghi `trung-tin-chu`; bài ảnh có cùng khoá gom hiện hành với một bài chữ cũng vậy, nên không tin chữ nào nhận giá trị từ nhãn; giá lệch trên 2%, khác loại tin, khác số phòng hoặc khác người thì vẫn sinh tin riêng.
- AC-6: Given một bài đã xét, When đọc sổ dấu vết, Then có đúng một dòng mang mã nhãn, model, phiên bản lời nhắc, băm tệp, phiên bản luật, kết quả, lý do; chạy lại không nhân dòng; sổ không chứa chữ bài, tên hay SĐT.
- AC-7: Given đang có tin đọc từ ảnh và tin chữ, When tắt công tắc rồi chạy transform, Then mọi tin đọc từ ảnh được cho nghỉ, từng cột của tin chữ giữ nguyên; When bật lại, Then các tin đó sống lại đúng mã cũ. `from_date` chỉ nhận bài từ ngày đó trở đi theo giờ Việt Nam. When đọc nhãn, đọc băm tệp hoặc ghi sổ dấu vết bị lỗi trong lượt công tắc bật, Then cả lượt dừng và hoàn lại, không tin nào đổi trạng thái, log nêu điểm lỗi.
- AC-8: Given có tin đọc từ ảnh và tin chữ, When dựng câu đọc thật của `sync-cloud` cho `sale_offers`, `sellers`, `property_offers`, `offer_price_rank`, Then không dòng nào của tin đọc từ ảnh rời máy, tin chữ vẫn lên đủ; hai bảng mới không nằm trong danh sách đồng bộ.
- AC-9 (judgment): Given `AGENTS.md`, ADR-0018 và ROADMAP §3 mục 57, When đọc phần sửa luật 7, Then ngoại lệ chỉ mở cho nhãn đọc gộp của bài chỉ có ảnh S03 đi qua bộ luật xác định, nêu lời của Mạnh và mức sai đã chấp nhận; mọi câu cũ của luật 7 trên `origin/main` còn nguyên từng chữ, phần thêm nằm trong một khối có dấu mở và đóng.
- AC-10: Given bản chép DB máy thu, When chạy transform với công tắc tắt rồi bật từ ngày 15/11, Then số tin mới của từng ngày 15–18/11 theo khoá gom hiện hành nằm trong 60–95, cho phép tối đa một ngày lệch không quá 10% ngoài biên khi báo cáo ghi lý do của ngày đó (tin mới = căn đăng lần đầu từ ngày bật; tin tồn — căn đăng lần đầu trước ngày bật rồi đăng lại sau — ghi riêng một dòng, không tính vào khoảng), số tin chữ sống không giảm, không tin chữ nào đổi loại tin, giá, diện tích, số phòng hay người đăng, lượt có móc chậm hơn tối đa 10 giây, và mô-đun không gọi mạng; báo cáo ghi số ô của từng bảng số giá tổng hợp đổi quá 2% so với lượt tắt công tắc; kết quả ghi vào `.acceptance-runs/bai-anh-thanh-tin-s03/do-may-thu.md`.
- AC-11: Given đầu ra của AC-10 trên bản chép, When lấy mẫu ngẫu nhiên 100 tin bằng hạt cố định khai trước và đối chiếu loại tin, giá, số phòng, diện tích với ảnh gốc, Then cận trên Wilson 95% của tỉ lệ tin sai không quá 10%, tức tối đa 4 tin sai trên 100; bảng đối chiếu từng tin nằm trong hồ sơ để Mạnh soát ở Cổng Bằng chứng.

## Coverage

- Công tắc: tắt, thiếu bảng, bật, bật từ ngày, tắt lại, bật lại: AC-1, AC-7.
- Chất lượng nhãn: lỗi, ý định, thiếu ô, giá xấu, nhiều căn, xung đột: AC-3.
- Quan hệ bài và tệp: bài đại diện, bài cùng băm, nhiều người đăng: AC-4.
- Quan hệ với tin chữ: trùng và bốn ca không trùng: AC-5.
- Dấu vết: đủ trường, chạy lại, không mang PII: AC-6.
- Đường dữ liệu phía sau: gom, đối soát, đồng bộ cloud, số giá tổng hợp: AC-2, AC-7, AC-8, AC-10.
- Lỗi giữa lượt: đọc nhãn, đọc băm, ghi sổ: AC-7.
- Dữ liệu thật: số tin, tin chữ, thời gian chạy: AC-10. Độ đúng: AC-11.
- Số trong ô là số đếm từ DB máy thu ở `phu-ca.md`.

## Đường đo

- Số tin mới S03 mỗi ngày trên `/ops/data-flow`: khoảng 60–95 theo khoá gom hiện hành (tối đa một ngày lệch ≤10% ngoài biên, có lý do), chỉ đếm căn đăng lần đầu từ ngày bật (tin tồn ghi riêng), đo sau khi bật công tắc, lệnh đo nằm trong `ap-may-thu.md`. AC-10 bảo đảm khoảng số trên bản chép. ĐT2 đo 72–96, U2 đo 71–83 (15–18/11); phép đo của U2 dùng đúng `repostKey` và có bộ chặn giá.

## Out of scope

- Tách bài rổ hàng nhiều căn thành từng tin (28 đơn vị): hàng khác giám sát đang cắt.
- Sửa khoá gom thêm toà, khu, mã tin: hàng GT10.
- Bộ đọc sót giá viết che và giá sau nhãn thanh toán: hàng GT11.
- Đổi lời nhắc hay model đọc gộp, gọi model thêm.
- Bài chỉ có ảnh chưa có nhãn, gồm bài trước 08/11.
- Tự bật công tắc trên máy thu: bước áp riêng sau khi hàng PL20 đo xong.

## Câu hỏi cho Cổng Phạm vi

Mạnh trả lời ngày 19/11 bằng câu «Đồng ý 3 khuyến nghị trên»:

- Hỏi-1: Dòng tin đọc từ ảnh ở máy thu, không hiện trên Invest, nhưng vẫn tính vào số giá và hạng giá. Số giá công khai có thể lệch nhẹ, mức lệch đo ở AC-10.
- Hỏi-2: Có nạp bù tin đã bỏ lỡ, khoảng 800 tin theo khoá gom hiện hành, bằng một bước áp riêng có số chạy thử.
- Hỏi-3: Trần là cận trên Wilson 95% không quá 10% trên mẫu 100 tin, tức tối đa 4 tin sai. Đo định kỳ vượt 10% thì tắt công tắc.

## Notes

- Known limits — chọn ở Cổng Bằng chứng 2026-12-08:
  - Ngoài-2: ROADMAP §2 as-built và §5 chỉ mục ADR chưa ghi migration 119, bộ lọc sync-cloud mới và ADR-0018.
  - Ngoài-3: Bộ kiểm đột biến chạy trên mã đã commit, nên chạy trên cây chưa commit có thể báo xanh nhầm.
  - Ngoài-4: Bộ lọc tin ảnh của bảng offer_registry_link chỉ được kiểm bằng chuỗi có mặt, phép quét lớp và đột biến bỏ sót bảng này.
  - Ngoài-5: Bảng mẫu 100 tin chỉ được kiểm nhất quán bên trong, không đối chiếu lại với tổng thể theo hạt cố định.
  - Ngoài-6: Ca so bằng tin chữ có thể xanh rỗng vì không có đối chứng dương cho tin chữ.
- Known limits — thu phạm vi sau vòng chấm 2 (Mạnh chọn «Thu phạm vi (Khuyến nghị)» 30/11; luật dừng-vá: vòng 2 vẫn ra lỗi đo cùng lớp với vòng 1). Sáu chỗ phép đo yếu hơn lời hứa ban đầu, ship như hiện tại:
  - AC-1: ca itest đo trên một bài chữ và một bài ảnh nhãn mặc định, chưa phải ma trận bài có nhãn; so với lượt bỏ móc vẫn giữ.
  - AC-7: phần «tin chữ giữ từng cột» không đòi tin chữ có thật trong kho của ca; đối chứng dương chỉ phủ tin đọc từ ảnh.
  - AC-9: `probes/luat-7.mjs` không tự chạy đối chứng «xoá một câu cũ», thông điệp đỏ không nêu câu nào.
  - AC-11: `probes/do-dung.mjs` soát khuôn của `mau-do-dung.csv`, không đối chiếu lại với mẫu do `do-may-thu` sinh.
  - AC-10: `probes/do-may-thu.mjs` đếm tin chữ mất nhưng ngưỡng chỉ so số lượng tin chữ sống, chưa so từng tin.
  - Bằng chứng đột biến `probes/dot-bien-ket-qua.txt` ghi ở sha cũ (519d735), trước lượt viết lại itest và lib vòng 2; các đột biến mới của vòng 2 nằm trong itest và chạy trong lượt chấm.
- Bật công tắc là một bước áp riêng trong `ap-may-thu.md`, giám sát chạy sau khi hàng PL20 của P4 chấm xong và đo xong độ phủ gắn toà.
- Migration 119 tạo hai bảng chỉ ở máy thu. Hồ sơ áp có đủ lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau, và tránh 17:00–18:00Z cùng lúc lượt đọc gộp đêm đang chạy.
- Nạp bù là bước áp riêng sau lượt bật thường: lùi `from_date` về đầu kỳ có nhãn, kèm số chạy thử.
- Tệp ngoài vùng ban đầu: `pipeline/transform-zalo.mjs` (móc một khối, giám sát đã duyệt), `pipeline/sync-cloud.mjs` (bộ lọc dòng tin đọc từ ảnh), `docs/ROADMAP.md`.
- **Đổi lời eval SAU khi đã duyệt (vòng 2, 30/11) — Mạnh nhận ở Cổng Bằng chứng:**
  - E5 bỏ vế «đột biến bỏ so khoá gom đỏ». Lý do: đột biến tương đương với lib hiện tại — bài ảnh không có phường, nên khoá gom
    của nó luôn mang người đăng, giá và số phòng; mọi bài trùng khoá gom đều đã bị luật trùng tin chữ (`trungTinChu`) chặn trước,
    nên bỏ so khoá gom không đổi kết quả ô nào. Bằng chứng: chạy đột biến đó trên ma trận 7 ô của AC-5 ở lõi thuần, 0 ô đổi;
    `probes/dot-bien.mjs` khai nó là tương đương và đỏ nếu nó lại làm ca đỏ (lời khai sai). Bốn đột biến còn lại (nới 2%, bỏ so
    số phòng, bỏ so loại tin, bỏ so SĐT) vẫn đỏ.
  - E7 thêm đối chứng dương: mỗi điểm tiêm lỗi có lượt không lỗi trên cùng kho sinh tin và ghi sổ, rồi lượt lỗi hoàn lại đúng.
    Thông điệp đỏ nêu số tin bị cho nghỉ và số tin mới (trước chỉ nêu số tin bị cho nghỉ).
- **Sửa đường ra cloud (`pipeline/sync-cloud.mjs`, vòng 2) chỉ THU HẸP cái được đẩy:** không thêm bảng hay cột nào vào
  `CLOUD_ALLOW`; bộ lọc `properties` nay giữ ở máy thu căn gắn ít nhất một tin đọc từ ảnh mà không gắn tin sống nào khác (trước
  đó căn có tin ảnh cộng một tin đã nghỉ vẫn lên). Cặp ca trong AC-8: căn tin ảnh + tin nghỉ ở lại máy thu, căn chỉ còn tin nghỉ
  vẫn lên như cũ; đột biến «đếm tin nghỉ» và «giữ nhà tin nghỉ» đều đỏ. Không chạy sync-cloud thật.
