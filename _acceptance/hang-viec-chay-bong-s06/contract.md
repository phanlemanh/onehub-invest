---
schema_version: 1
feature: "Hàng việc chạy bóng cho S06: thấy đợt snapshot mới thì ghi «sẽ chạy bước nào, theo thứ tự nào», rồi tự so với lệnh hằng ngày; không chạy bước nào"
slug: hang-viec-chay-bong-s06
owner: phanlemanh@gmail.com
risk_tier: T3      # máy suy: migration 185 chạm db/migrations/** (lộ trình ghi T2)
surfaces: [cli]
status: signed-off
design_doc: docs/superpowers/specs/2026-12-24-hang-viec-chay-bong-s06-design.md
approved_by: Mạnh
approved_at: 2026-12-24
---

# Acceptance Contract: hang-viec-chay-bong-s06

## Context

Trước khi để hàng việc khởi bước chế biến thật (BT8), cần bằng chứng nó quyết đúng như lệnh hằng ngày của S06 đang chạy. Vòng này dựng phần quyết và phần
tự so, rồi để chạy bóng 7 ngày trên máy thu. Kết quả của 7 ngày ấy chỉ biết sau khi áp; hợp đồng này bảo đảm con số đọc được là thật.

Source input: docs/plan/lo-trinh.json, hàng BT7; `_acceptance/hang-viec-chay-bong-s06/opportunity.md`.

## Criteria

- AC-1: Given một lượt thu ghi snapshot từng vùng, cách nhau tới 25 phút, When nhịp bóng chạy 15 phút một lần, Then quyết định chỉ được ghi khi đã đủ các vùng
  thường có dữ liệu; nhịp kế ghi đúng một quyết định «chạy» gồm nạp từng vùng theo thứ tự danh sách vùng rồi năm bước chế biến theo thứ tự khai của sổ
  lượt chạy; vùng luôn rỗng trong danh sách chỉ làm chờ thêm 5 phút; chạy lại nhịp ấy không thêm dòng nào.
- AC-2: Given thư mục snapshot có đợt thu thử hay đợt lọc không bắt đầu từ vùng đầu danh sách, đợt chỉ thu số người bán, thư mục chưa có manifest và manifest hỏng, When
  nhịp bóng chạy, Then không đợt nào trong số ấy thành quyết định «chạy»; đợt bỏ qua được ghi kèm lý do; thư mục chưa có manifest không được ghi gì và được xét lại.
- AC-3: Given một lượt thu thiếu vùng vì vùng ấy lỗi lúc thu, ở giữa hay ở cuối danh sách, When quá 60 phút không có thêm snapshot (hoặc vùng cuối đã xong), Then quyết định
  «chạy» gồm đúng các vùng có snapshot mới, ghi tên vùng thiếu; trước đó thì chưa quyết; vùng bị tắt giữa lượt thu không làm cả đợt bị bỏ qua.
- AC-4: Given bản chép 746 manifest và log thật từ 21/10 tới 23/12, When phát lại theo nhịp 15 phút, mỗi nhịp chỉ thấy snapshot đã xong ở giờ ấy, Then trên 116 lượt
  có 115 lượt khớp thứ tự nạp và 1 lượt nạp hỏng (đêm 22/10), không bỏ sót; 73 lượt có sổ khớp cả năm bước chế biến; 4 đợt thu tay là ngoài lịch, 234 đợt là bỏ qua;
  các số ấy bằng số của một bộ đếm viết riêng. Danh sách vùng từng lúc lấy từ dòng bộ thu in ra, vì DB không giữ lịch sử; phép này không chứng phần đọc danh sách từ DB.
- AC-5: Given một quyết định đã ghi và lượt của lệnh cũ đã đóng, When nhịp sau đối chiếu với log và sổ, Then kết quả là khớp chỉ khi mọi vùng, mọi bước và thứ tự đều giống;
  lệch thì mang một lý do trong danh sách đóng kèm dấu vết; ca không rơi vào lý do nào là «không rõ»; bước chế biến có mã khác 0 vẫn được so theo thứ tự; lượt chưa đóng
  thì để trống, chạy tiếp rồi mới so; ba dạng chưa có ca thật (thiếu bước, lỗi giữa, hai lượt chồng nhau) đều có ca cấy.
- AC-6: Given bóng đã bật, When chạy `--bao-cao`, Then lệnh in số lượt của lệnh cũ, khớp, lệch theo lý do, bỏ sót, không rõ, muộn, lượt lệnh cũ hỏng và độ trễ; thoát 0 chỉ khi
  đủ 7 ngày từ mốc, có ít nhất 14 lượt chạy trọn đúng hạn và mọi lượt chạy trọn đều khớp; lượt lệnh cũ hỏng không được tính vào 14; đợt có trước mốc không được
  đếm; chưa đủ thì nói «chưa đủ» và không in kết luận; đặt mốc mới thì số của mốc cũ vẫn in.
- AC-7: Given mọi đường chạy của bóng, Then bóng không khởi tiến trình nào, không nhập mã của bước nạp hay bước chế biến nào, chỉ ghi vào hai bảng của nó; tệp bọc
  của lệnh hằng ngày và mọi tệp trong `scripts/`, `collector/` không đổi; không dòng nào vòng này thêm mang tên thật của nguồn.
- AC-8: Given lịch nạp sổ 15 phút, When bóng hỏng, treo quá 20 giây, chậm, bị tắt bằng công tắc, hay DB chưa áp 185, Then bước nạp sổ vẫn chạy xong trước và ghi như cũ; bóng hỏng hay
  quá trần thì lịch thoát mã riêng (20, 21) và gọi tên bóng; đang tắt hay chưa áp 185 thì in một dòng và lịch thoát 0; gọi kèm đối số thì bóng không chạy; mọi ca thử của BT5 và BT6 giữ nguyên và xanh.
- AC-9: Given DB đã có migration tới 182, When áp 185 rồi áp lại, Then hai bảng mới có mặt, không bảng cũ nào đổi; tệp lùi bỏ đúng hai bảng ấy; quyết định và mốc đã ghi
  thì DB từ chối sửa hay xoá, chỉ phần đối chiếu được điền một lần; đường cloud không đọc hai bảng này; lệnh trong hồ sơ áp chạy được nguyên văn trên DB dùng một lần.

## Coverage

Số trong từng ô đếm từ log và manifest thật (design doc §2). Sổ lượt chạy khớp log này 365 trên 365 dòng, nên không hỏi DB.

- Trục A — đợt snapshot: đủ vùng | đủ trừ vùng luôn rỗng | thiếu vùng giữa | thiếu vùng cuối | một vùng, thu thử | lọc vùng | thu số người bán | chưa có manifest | manifest hỏng [thước CE: 354
  đợt của 746 snapshot trên máy thu, cộng mọi nhánh ghi snapshot trong ba bộ thu của S06]
- Trục B — lệnh cũ đã làm gì với đợt: nạp đủ đúng thứ tự | nạp hỏng | nạp lại bản cũ | chưa đóng | không chạy | thứ tự khác | bước chế biến lỗi | thiếu bước [thước CE: 116 lượt trong
  log, cộng mọi lối thoát trong tệp bọc]
- Trục C — lúc nhịp bóng rơi vào: giữa lượt thu | sau vùng cuối, lệnh cũ đang chạy | sau khi lệnh cũ xong | hai đợt cùng chờ, hai lượt chồng nhau | lúc mới bật | sau khi bóng nghỉ vài ngày [thước CE: nhịp 15 phút, lượt thu
  dài khoảng 47 phút, chế biến tới 16 phút]
- Trục D — máy: đã áp 185 | chưa áp | DB chết | bóng treo | bóng chậm | công tắc tắt | danh sách vùng đổi | log bị cắt [thước CE: mọi đầu vào của một nhịp: thư mục snapshot, log, DB]

## Đường đo

- Thước: 7 ngày chạy bóng, quyết định khớp thứ tự lệnh cũ đã chạy, ca lệch có lý do · số từ: `node pipeline/hang-viec/bong.mjs --bao-cao` trên máy thu, từ ngày thứ 8 sau
  khi áp · bảo đảm bởi: AC-5, AC-6
- Thước: luật đúng trên lịch sử thật trước khi bật · số từ: phép đo E4 trên bản chép · bảo đảm bởi: AC-4

Hàng nền, miễn số trên màn. «Khớp 100%» tính trên lượt lệnh cũ chạy trọn, đòi ít nhất 14 lượt. Lượt lệnh cũ hỏng ở bước nạp không có thứ tự nào để so, nên đếm riêng và in ra
(Hỏi-1 trên thẻ). Phát lại lịch sử là bằng chứng thêm, không thay 7 ngày (Hỏi-2). Có lượt không khớp thì sửa luật, đặt mốc mới và đo lại; hạn 10 ngày của ô cơ hội có sẵn 3 ngày cho việc đó.

## Out of scope

- Khởi bước chế biến thật, cắt đôi lệnh hằng ngày, chế biến lại một snapshot: BT8.
- Thu đuôi S06: ghi snapshot ở thư mục riêng và tự chế biến, không thuộc lệnh hằng ngày.
- Chuỗi của nguồn khác (S02, S05, S03): BT15.
- Sửa lệnh hằng ngày để in `JOB STEP` cho bước nạp từng vùng: tệp của ZCode, và BT7 không được đổi lệnh ấy. Bóng đọc dòng nạp có sẵn trong log.
- Đợt thu bị nguồn chặn giữa chừng: lệnh cũ dừng trước bước nạp. Bóng quyết như ca thiếu vùng và đối chiếu ra «nạp hỏng»; có nên chế biến phần đã thu hay không là
  quyết định của BT8.
- Màn hiện kết quả chạy bóng. Vòng này chỉ có lệnh.
- Áp migration lên máy thu: bước triển khai sau gộp, dưới khoá do giám sát cấp.

## Notes

- Trong phát lại lịch sử (AC-4), danh sách vùng từng lúc lấy từ dòng liệt vùng trong log của lệnh cũ, vì `source_groups` không giữ lịch sử. Phần đọc danh sách vùng từ DB được chứng ở ca có DB
  (AC-1, AC-3), không ở AC-4.
- Công tắc là tệp `~/.config/onehub/hang-viec-bong.on`, mặc định tắt: gộp mã và áp 185 không tự bật bóng (kế hoạch bản 3).
- Một ô của ma trận đối chiếu (snapshot tới sau quyết định, ở vùng thường có dữ liệu) chỉ có ca thuần: nhịp thật không tạo ra được, vì bóng đã chờ vùng ấy.
- Hai điều kiện chặn đi kèm chữ ký 2026-12-26: (1) chưa sửa AC-1 thì không bật số vùng làm hơn nửa danh sách luôn rỗng; (2) migration 187 vá kẽ hở AC-9 xong trước khi
  BT8 cắt đôi lệnh chạy S06 chạy thật. Hai chỗ sửa đi cùng một hàng.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-26:
  - AC-9 (trong hợp đồng, ba mục): Trong đúng giao dịch điền kết quả đối chiếu, DB còn cho thêm bước vào quyết định cũ; mã hiện tại không làm việc đó, và bộ thử chưa có ca này.
  - AC-1 (trong hợp đồng): Khi hơn nửa danh sách vùng luôn rỗng, mọi lượt chờ 60 phút thay vì 5 phút, vùng rỗng bị ghi là vùng thiếu, và báo cáo không đỏ.
  - AC-6 (nêu trên thẻ): Hai lượt chồng nhau có thể bị đếm thừa một.
  - AC-5 (nêu trên thẻ): Thu tay bị chặn trước mốc đo rồi lượt theo lịch cũng bị chặn thì lượt theo lịch bị xếp ngoài lịch thay vì nạp hỏng.
  - Ngoài-1: Bên thu đổi cách viết ghi chú hay đổi phiên bản dữ liệu thì bóng có thể lặng lẽ bỏ qua lượt hằng ngày, và dòng đã ghi không sửa lại được.
  - Ngoài-2: Sau này bớt ca trong tệp mẫu thử thì hệ nghiệm thu không báo bằng chứng đã cũ.
  - Ngoài-3: Hồ sơ áp còn gọi vài việc khác bằng mã không kèm tên ngắn.
  - Ngoài-4: Sổ giới hạn chung ghi năm mục trùng và một mục đã sửa, nên con số giới hạn còn mở cao hơn thực tế.
  - Ngoài-5: Thư mục snapshot bị dời hay cấu hình sai thì bóng không quyết gì mà cũng không báo lỗi; mở báo cáo mới thấy.
  - Ngoài-6: Chưa có bằng chứng chắc rằng bóng đã chạy cùng lúc với bước nạp trong ca thử «nạp có và không có bóng».
  - Ngoài-7: Con số «không quyết định nào ra sớm» trong phát lại lịch sử lúc nào cũng đạt, nên không chứng được điều đó.
  - Ngoài-8: Vài dòng nhật ký mẫu của bộ thử là gõ tay; bên thu hay bước nạp đổi câu chữ thì bộ thử vẫn đạt mà báo cáo thật xếp sai lượt.
  - Ngoài-9: Phép kiểm phạm vi và tên nguồn chỉ đo hai bản mã cố định; thay đổi sau đó không được nó bắt.
  - Ngoài-10: Sau này bớt một tình huống thử đối chiếu thì bộ thử vẫn báo đạt.
  - Ngoài-11: Đặt mốc đo mới sau một lần không đạt mới thử ở mức tính toán, chưa thử qua lệnh báo cáo thật.
  - Ngoài-12: Chưa ai thử trường hợp mất kết nối cơ sở dữ liệu.
