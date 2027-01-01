---
schema_version: 1
feature: "Lượt đồng bộ cloud có đủ bộ nhớ khi bật danh bạ Người và ảnh cho tin mới, mỗi lượt tự in số bộ nhớ đã dùng, và cảnh báo mở trước khi hết chỗ"
slug: chua-bo-nho-cho-luot-dong-bo
owner: phanlemanh@gmail.com
lo_trinh_ma: HT130
risk_tier: T3      # scripts/cloud-sync.sh nằm trong t3_paths
surfaces: [cli]
status: approved
approved_by: Mạnh
approved_at: 2027-01-02
design_doc: docs/superpowers/specs/2027-01-02-chua-bo-nho-cho-luot-dong-bo-design.md
---

# Acceptance Contract: chua-bo-nho-cho-luot-dong-bo

## Context

Mỗi ngày một lượt đồng bộ chép trọn mọi dòng lên cloud. Đo ở M5, lượt ấy giữ khoảng 3,3 GB dữ liệu sống, trong khi Node chỉ cho phép khoảng 4,1 GB. Chưa đo ở Mac mini và chưa lần nào tràn.

Bật danh bạ Người (NG5) thêm khoảng 565 nghìn dòng. Mô hình cho thấy khi ấy lượt chép trọn cần khoảng 4,0 GB, tức gần như hết chỗ. Tràn thì lượt dừng ngang, lượt kế bị buộc chép trọn nên dễ tràn tiếp, và cloud đứng ở dữ liệu cũ tới khi có người đặt lại trần.

Hàng này đặt trần 8 GB cho riêng bước đồng bộ, in số bộ nhớ của mỗi lượt, và cảnh báo khi lượt dùng từ 70% trần. Không đổi dữ liệu nào gửi đi. Phải gộp và có số thật ở Mac mini trước lượt đẩy đầu của NG5 và trước khi bật AC7 «ảnh cho tin mới».

Source input: lời giao của giám sát 02/01/2027, hàng HT130 trong `docs/plan/lo-trinh.json`.

## Criteria

- AC-1: Given tác vụ đồng bộ chạy, When tới bước `sync-cloud`, Then chỉ bước ấy chạy với trần 8 GB; mọi bước khác giữ trần mặc định. Trần đổi được bằng một biến môi trường; biến vắng hay rỗng thì dùng 8 GB; không phải số, dưới 4.096 hay trên 16.384 MB thì cũng dùng 8 GB và in một dòng báo.
- AC-2: Given một lượt đồng bộ chép trọn, tăng dần hay đổi kiểu giữa chừng, When lượt kết thúc với mã 0 hay mã 1, Then nhật ký có đúng một dòng `BO NHO` nêu mã thoát, mức bộ nhớ đã giữ, trần, tỉ lệ và RSS; dòng không có tên bảng, dữ liệu hay khoá nào.
- AC-3 (cross-layer): Given cùng dữ liệu, When chạy có và không có trần mới cùng phép đo, Then các gói gửi giống nhau từng byte và cùng thứ tự, mã thoát như nhau, mọi dòng nhật ký khác như nhau trừ giờ và mã lượt. Tệp đo thiếu hay phép đo hỏng lúc chạy thì lượt vẫn chạy và vẫn giữ đúng mã thoát.
- AC-4: Given mô hình có mức bộ nhớ biết trước, When đo ở năm mức trần, Then số trong dòng `BO NHO` không thấp hơn mức thật quá 20% và không cao hơn quá 25%.
- AC-5 (cross-layer): Given bộ đẩy cảnh báo đọc nhật ký, When một lượt dùng từ 70% trần, hoặc bước đồng bộ tự huỷ (mã 134), Then cảnh báo «Bộ nhớ đồng bộ cloud» mở ngay từ lượt đó và nêu tỉ lệ; chỉ nói «đã tràn» khi nhật ký có chữ tràn bộ nhớ của Node. Nó chỉ đóng khi một lượt chép trọn xong dưới 70%; lượt tăng dần không đóng được. Hai lượt chép trọn liền xong mà không đo được bộ nhớ thì cảnh báo cũng mở, và lượt không đo được không đóng gì.
- AC-6 (cross-layer): Given bản chép DB máy thu và cloud giả ở M5, công tắc danh bạ Người bật, When chạy lượt chép trọn, lượt tăng dần, và lượt tăng dần phải đổi sang chép trọn vì sáu bảng Người mới có, Then cả ba xong với mã 0, tỉ lệ dưới 70%, hai phía bằng nhau từng dòng. Cùng ba lượt ở trần cũ thì ghi lại kết quả, xong hay tràn, không coi là điều kiện đạt.
- AC-7 (cross-layer): Given nhánh so với main, Then `pipeline/sync-cloud.mjs`, lõi so băm, thước «Đồng bộ cloud» và lịch không đổi; mọi bên khác đọc nhật ký đồng bộ cho kết quả như trước khi có dòng mới; các phép đo đã ký về tệp bọc `cloud-sync.sh` và về bộ đẩy cảnh báo vẫn xanh. Test đã ký chỉ được thêm ca, trừ hai chỗ nêu ở thiết kế §9 mà bộ đẩy buộc phải đổi khi có tên mới. Riêng phép đo của DO2 đòi tệp bọc không khác main: nó đỏ trên nhánh và xanh lại sau khi gộp.
- AC-8: Given vòng xong, When đọc `ap.md`, Then có lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau; nói rõ gộp vào main là có hiệu lực ở lượt kế của máy thu; lệnh đọc số đo của lượt chép trọn đầu tiên ở Mac mini; và hai điều kiện trước khi bật NG5, AC7: lượt ấy xong với tỉ lệ dưới 60%, và thời gian của nó được so với ngưỡng dừng mà NG5 đã ghi.

## Coverage

- Trục A — kiểu lượt: chép trọn | tăng dần | đổi kiểu giữa lượt | đẩy riêng tin S03 (ngoài phạm vi) [thước CE: ba chữ kiểu lượt in trong nhật ký, và hai lệnh duy nhất gọi lõi đồng bộ]
- Trục B — kết cục: mã 0 | mã 1 | tràn 134 | bị ngắt từ ngoài (ngoài phạm vi) [thước CE: mọi mã thoát của bước `sync-cloud` trong nhật ký, cộng mã tràn thử ở mô hình]
- Trục C — tải: hôm nay | thêm NG5 | thêm AC7 [CE chưa kiểm chứng: số dòng của NG5 đo 21/12, số ảnh của AC7 là trần trên]
- Trục D — bên đọc nhật ký: bộ đẩy cảnh báo | thước «Đồng bộ cloud» | lệnh `xem` | sổ lượt chạy | thước đăng đến Invest | bước đẩy số liệu vận hành | lệnh đo nhịp [thước CE: tìm mọi tệp đọc `cloud-sync.log`, thiết kế §8]

## Đường đo

- Thước: tỉ lệ bộ nhớ của lượt chép trọn hằng ngày, từ chưa đo lên có số mỗi lượt · số từ: dòng `BO NHO` trong nhật ký máy thu · bảo đảm bởi: AC-2, AC-4
- Thước: tỉ lệ ấy sau khi bật NG5, ước 47% trên trần mới so với 92% trên trần cũ · số từ: AC-6 ở M5, rồi lượt đẩy đầu ở Mac mini · bảo đảm bởi: AC-1, AC-6

Hàng nền, miễn số trên màn.

## Out of scope

- Dựng từng gói ngay lúc gửi thay vì dựng sẵn hết (thiết kế §6, lối 2a): hàng riêng sau HT115 và HT113, mở chậm nhất khi tỉ lệ đo được vượt 60%.
- Đọc và so theo từng mẻ (lối 2b): phải đổi thứ tự soát tên nguồn và gửi.
- Lượt đẩy riêng tin S03 và các bước khác trong cùng tác vụ.
- Bật công tắc danh bạ Người hay ảnh cho tin mới: việc của NG5 và AC7, mỗi việc cần lời riêng của Mạnh.
- Trần thời gian 1.500 giây của lượt chép trọn, và vì sao bước gửi ngày 02/01 chậm gấp đôi (thiết kế §10).
- Giảm RAM mà máy ảo chứa DB đang dùng ở Mac mini.

## Notes

- Cái giá: bước đồng bộ được phép dùng tới khoảng 8,4 GB RAM. Ước thật sau NG5 khoảng 6 GB, trên máy 64 GB.
- Trần rộng hơn không làm lượt nhẹ đi. Sau NG5, không kể phần danh bạ Người tự tăng, còn khoảng 47 tới 160 ngày thì chạm 70%. Nhịp tăng của danh bạ Người chưa biết, nên có thể sớm hơn. Cảnh báo là để làm lối 2a kịp trước lúc ấy.
- Dòng đo có thể thấp hơn thật: mô hình thấy tới 16%, AC-4 cho phép tới 20%. Vì vậy cảnh báo ở 70%: lúc mở vẫn còn ít nhất khoảng 850 MB.
- Số mô hình là dữ liệu giả cỡ một phần mười, đã chỉnh cho khớp số đo ở M5. Nó chỉ để chọn lối; AC-6 mới là số quyết.
- Chưa lần nào tràn. Nếu hôm nay tràn hai lượt liền thì cảnh báo sẵn có mở sau khoảng 40 phút và chỉ nói «mã 134». AC-5 mở từ lượt đầu và nói lý do.
- Tệp đo sai cú pháp thì lượt đồng bộ hỏng; test và CI giữ ca ấy, tệp bọc không bắt được.
- Đường nền hạ tầng chưa chạy: bộ test chạm DB nên phải chờ lượt ở M5.
- Mọi ca chạm DB chạy ở M5; không ca nào gọi cloud thật.
