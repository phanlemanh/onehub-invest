---
schema_version: 1
feature: "Lượt đồng bộ không tới được cloud trước khi gửi gì thì không giữ cảnh báo đỏ thêm 24 giờ và không buộc lượt kế chép trọn; cổng soát sau khi ghi thử lại khi cloud lỗi nhất thời"
slug: mat-mang-khong-tinh-dong-bo-hong
owner: phanlemanh@gmail.com
risk_tier: T3      # pipeline/sync-cloud.mjs nằm trong t3_paths
surfaces: [cli]
status: draft
design_doc: docs/superpowers/specs/2026-12-29-mat-mang-khong-tinh-dong-bo-hong-design.md
lo_trinh_ma: HT115
---

# Acceptance Contract: mat-mang-khong-tinh-dong-bo-hong

## Context

Sáng 29/12, 14 lượt đồng bộ liền không tới được cloud, chưa gửi dòng nào. Mạng có lại lúc 11:43, từ đó mọi lượt đều đạt, nhưng cảnh báo «Đồng bộ cloud» còn đỏ tới khoảng 11:06 hôm sau, và lượt bù phải chép trọn 898 giây thay vì khoảng 80 giây.

Hàng này nhận cả phần thử lại của HT39 «cổng soát sau tráo thử lại»: 3 trên 3.462 lượt ghi xong rồi hỏng chỉ vì cổng soát không được trả lời, và chịu đúng hai hậu quả trên.

**Từ dùng trong hồ sơ.** «Không tới được cloud»: lời gọi không nhận được trọn câu trả lời nào (hết giờ kết nối, không phân giải được tên, chứng chỉ hỏng, đứt giữa chừng). «Lỗi nhất thời»: không tới được cloud, hoặc cloud trả 429 hay 5xx mà không kèm mã lỗi của cơ sở dữ liệu. «Để cờ»: lượt kế phải chép trọn. «Cổng soát không được trả lời kịp»: hết ba lần thử vì lỗi nhất thời, quá trần 45 giây, hoặc cơ sở dữ liệu cắt câu soát vì quá hạn.

Source input: docs/plan/lo-trinh.json, hàng HT115 và HT39; lời giám sát 29/12.

## Lời của HT85 đổi theo hàng này

HT85 `bat-lai-dong-bo-tang-dan` đã ký 27/12. Hai tiêu chí dưới đổi; mọi lời khác giữ nguyên. Duyệt hồ sơ này là duyệt cả hai câu mới.

| Tiêu chí HT85 | Câu cũ | Câu mới |
|---|---|---|
| AC-9 | thước đỏ khi có từ hai lượt tăng dần hỏng trong 24 giờ dù xen kẽ lượt trọn xanh, không tính lỗi mạng lúc gửi | thước đỏ khi có từ hai lượt tăng dần hỏng trong 24 giờ dù xen kẽ lượt trọn xanh, không tính lỗi mạng lúc gửi **và lượt không tới được cloud trước khi gửi** |
| AC-4 | hỏng ở pha khác thì chép trọn và in pha đã hỏng | hỏng ở pha khác thì chép trọn và in pha đã hỏng, **trừ hai ca không để thêm cờ, nên lượt kế vẫn tăng dần nếu không có lý do chép trọn nào khác: (1) không tới được cloud trước khi gửi; (2) đã ghi xong, chưa thấy vi phạm nào, mà cổng soát không được trả lời kịp** |

## Criteria

- AC-1 (cross-layer): Given tăng dần đang bật và nhiều lượt không tới được cloud trước khi gửi, xen với lượt đạt, When chạy thước «Đồng bộ cloud», Then thước không đỏ vì luật 24 giờ và dòng in nêu số lượt ấy; hai lượt liền hỏng thì vẫn đỏ, và hết đỏ ngay khi có một lượt đạt. Phát lại nhật ký thật 29/12: đỏ từ 07:40 tới 11:58 rồi hết; phát lại 05–07/12: các khoảng đỏ không đổi một phút.
- AC-2: Given lượt hỏng vì lý do khác ở cùng pha (câu lệnh quá hạn, cloud thiếu bảng, khoá hết hiệu lực, mã 429 hay 5xx, cột cấm, lỗi không rõ loại), When chạy thước, Then lượt ấy vẫn được đếm như hôm nay.
- AC-3 (cross-layer): Given lượt không tới được cloud ở pha đọc danh mục hay soát trước khi gửi, When lượt kế chạy, Then lượt kế tăng dần và cloud bằng máy thu từng dòng; lỗi khác ở cùng pha thì lượt kế vẫn chép trọn; cờ do một lỗi trước đó để lại thì còn nguyên sau lượt không tới được cloud.
- AC-4 (cross-layer): Given cloud đã ghi xong và cổng soát gặp lỗi nhất thời, When lượt chạy tiếp, Then cổng soát chạy lại trọn bộ câu soát, tối đa ba lần tính cả lần đầu, tổng cả thời gian chờ không quá 45 giây; được trả lời sạch thì lượt xong bình thường. Lượt không gặp lỗi thì số lời gọi như hôm nay.
- AC-5 (cross-layer): Given cloud có vi phạm thật, When cổng soát thấy nó ở bất kỳ câu nào của bất kỳ lần thử nào, kể cả khi câu sau của cùng lần không được trả lời, Then lượt hỏng ngay, nêu vi phạm, để cờ, được đếm, và không thử lại. Câu soát hỏng kèm mã lỗi của cơ sở dữ liệu, trừ quá hạn, cũng hỏng ngay và để cờ.
- AC-6 (cross-layer): Given cổng soát không được trả lời kịp và chưa thấy vi phạm nào, When lượt kết thúc, Then lượt vẫn hỏng với mã 1 và vẫn được đếm, dòng hỏng nói «đã ghi, chưa soát được»; không để thêm cờ, lượt kế tăng dần và soát lại toàn cloud; lượt kế cũng hỏng thì thước đỏ. Câu soát bị cơ sở dữ liệu cắt vì quá hạn thì không thử lại trong lượt.
- AC-7 (cross-layer): Given lượt đẩy riêng tin S03 (PL22) đã ghi xong, When cổng soát gặp lỗi nhất thời hay thấy vi phạm, Then cách thử lại và cách để cờ giống lượt thường, và lượt thường kế soát lại toàn cloud; ba lượt nhanh hỏng liền vẫn mở cảnh báo như PL22 đã ký; các bộ đọc nhật ký vẫn không đếm nhầm lượt riêng thành lượt thường.
- AC-8: Given một lượt không tới được cloud, When đọc nhật ký, Then dòng hỏng nêu mã lý do và «chưa gửi gì», không có địa chỉ máy chủ hay khoá; mọi bộ đọc nhật ký hiện có cho kết quả như trước.
- AC-9 (cross-layer): Given nhánh so với main, Then câu SQL tráo, cách chọn kiểu lượt, sổ băm, luật hai lượt liền, trần 45 giây và các câu của cổng soát không đổi; mọi phép đo đã ký của HT10, HT27, HT47, HT85, NG5, HT107 và PL22 về đường này vẫn xanh, không sửa chữ ca nào. Cổng soát chỉ đổi đúng một điều: giữ lại vi phạm đã thấy khi câu sau hỏng.
- AC-10: Given vòng xong, When đọc `ap.md`, Then có lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau; nói rõ gộp vào main là có hiệu lực ở lượt kế của máy thu, và việc xem ở ba lượt đầu.

## Coverage

- Trục A — pha của lượt: đọc danh mục | soát trước khi gửi | gửi | tráo | soát sau tráo [thước CE: mọi pha in ở dòng hỏng của 3.462 lượt; gửi và tráo do HT85, HT113 giữ]
- Trục B — cloud trả gì: không trả lời | 429 hay 5xx không mã cơ sở dữ liệu | lỗi có mã | trả lời sạch | trả lời có vi phạm [thước CE: mọi lỗi của 27 lượt hỏng ở danh mục và 6 lượt ở cổng soát, bảng phủ ca ở design doc §4]
- Trục C — hậu quả: đếm 24 giờ | hai lượt liền | cờ chép trọn | cờ cũ còn lại [thước CE: mọi chỗ đọc kết cục một lượt]
- Trục D — đường ghi: lượt chép trọn | lượt tăng dần | lượt đẩy riêng S03 [thước CE: ba lối gọi cổng soát sau tráo trên nhánh PL22]

## Đường đo

- Thước: thời gian cảnh báo «Đồng bộ cloud» còn đỏ sau khi cloud nhận lại lượt đầu, từ khoảng 23 giờ xuống 0 · số từ: phát lại nhật ký 29/12, rồi nhật ký máy thu ở lần mất mạng kế · bảo đảm bởi: AC-1
- Thước: lượt đầu sau khi có mạng lại, từ chép trọn 898 giây xuống tăng dần · số từ: dòng «kiểu lượt» trong nhật ký · bảo đảm bởi: AC-3. Đổi quá 200.000 dòng thì lượt ấy vẫn chép trọn theo luật của HT85.

Hàng nền, miễn số trên màn.

## Out of scope

- Mất mạng đúng lúc tráo và lượt không kết thúc: HT113 đồng bộ cloud không chờ vô hạn.
- Tìm nguyên nhân 14 lượt sáng 29/12: hàng này chỉ làm dòng hỏng nói được lý do cho lần sau.
- Miễn mã 429, 5xx trước khi gửi: hai tháng có 4 lượt; giữ như lời HT85.
- Thử lại ở các pha trước khi gửi: lượt kế cách khoảng 20 phút đã là lần thử lại.
- Nâng trần 45 giây: hai lượt quá 45 giây ngày 07/12 và 18/12 sẽ vẫn hỏng nếu lặp lại.
- Dấu `gate_ok` của HT39: bỏ, vì thước của HT27 và HT85 đã đỏ khi lượt kế cũng hỏng.

## Notes

- Cái giá của AC-1: mạng chập chờn cả ngày, cứ một lượt hỏng lại một lượt đạt, thì thước không đỏ nữa; dữ liệu trên cloud trễ thêm khoảng 20 phút mỗi lần và dòng thước nêu số lượt.
- Cái giá của AC-6: dữ liệu đã lên cloud mà chưa soát lại được tới lượt kế, khoảng 20 phút. Hôm nay cũng vậy; điều đổi là lượt kế không chép trọn nữa. Các lớp soát trước khi gửi không đổi.
- Cloud trả 5xx hay 429 trước khi gửi thì vẫn đếm và vẫn chép trọn: hai lượt như thế trong một ngày vẫn giữ thước đỏ tới 24 giờ.
- Hồ sơ PL22 không có câu nào về cờ sau cổng soát, nên không phải đổi lời đã ký của PL22; ca `PL22-AC-6/soat-sau-ghi` cấy lỗi không rõ loại nên vẫn xanh nguyên văn.
- Viết mã sau PL22, NB2, HT107 và lượt đẩy đầu của NG5; không làm song song với HT113 vì cùng sửa một tệp.
- Mọi ca chạm cơ sở dữ liệu chạy trên M5; không ca nào gọi cloud thật.
