---
schema_version: 1
feature: Nạp lại bài S03 từ dữ liệu gốc, dù bị ngắt giữa chừng, không bài nào mất ảnh đang có
slug: nap-lai-raw-s03-chiu-ngat
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli, docs]
status: approved
approved_by: Mạnh
approved_at: 2027-01-02
design_doc: docs/superpowers/specs/2026-12-30-nap-lai-raw-s03-chiu-ngat-design.md
---

# Acceptance Contract: nap-lai-raw-s03-chiu-ngat

## Context

Hàng ZC25 «nạp lại raw S03 chịu ngắt», gánh luôn PL40 «nạp lại raw S03 giữ ảnh đã bù» theo phán của giám sát 30/12. Hồ sơ ZC20 «tải bù ảnh S03 bài cũ» ký 27/11 để
lại ba lỗi ngoài hợp đồng (Ngoài-1, 4, 5), Mạnh chọn mở hợp đồng mới. Cả hai hàng hỏng vì một chỗ: bộ nạp thay trọn danh sách ảnh của bài bằng bản nạp sau cùng.

Đếm thẳng trên raw máy thu sáng 30/12 (chỉ đọc tệp): 68.079 bản thu, 596.190 bài, 301.512 bài có ảnh tải được (bộ thu ghi thêm mỗi phút nên số bản thu tăng dần). Nạp lại từ đầu bằng mã hôm nay, mô phỏng thứ tự: theo thứ tự tên thì
695 bài mất ảnh; bị ngắt khi đã qua ngày 25/11 mà chưa tới các bản bù thì 14.453 bài mất ảnh, còn 287.059. Một lượt gần đây mất 0,17 giây mỗi bản thu, nên nạp hết cần khoảng 3,3 giờ;
trần mỗi lượt 30 phút, nên lượt nạp lại nào cũng bị ngắt. Dữ liệu máy thu hôm nay chưa mất ảnh nào vì rào «không nạp lại từ đầu» đang giữ.

Source input: hàng ZC25, PL40 ở `docs/plan/lo-trinh.json`; `_acceptance/s03-tai-bu-anh-bai-cu/review-findings.md` lượt 2; phán của giám sát 30/12.

## Criteria

- **AC-1** (thứ tự không đổi kết quả) (cross-layer) Given các bản thu của một bài có cùng bộ link ảnh, When nạp chúng theo thứ tự bất kỳ, nạp lại nhiều lần, hay bằng hai kết nối cùng lúc, Then danh sách ảnh trong DB
  giống hệt nhau: cùng link, cùng tệp, cùng mã băm, cùng thứ tự như trong bài. Mỗi link chọn một bản bằng dữ liệu của chính nó: tải được (có tệp, không có lỗi) > link chết (404) > lỗi khác; ngang nhau thì bản có mã băm, rồi tới mã bản thu lớn hơn.
- **AC-2** (chỗ khác ghi như cũ) (cross-layer) Given bài đã có trong DB, When nạp một bản không có danh sách ảnh, một bản thêm link mới, một bản thiếu ảnh mà link còn trong bài, và một bản mà bài đã bỏ link,
  Then lần lượt: danh sách cũ giữ nguyên; ảnh mới vào; ảnh tải được giữ nguyên; ảnh của link đã bỏ rời đi. Link nào thuộc bài thì theo cột `media` của bản nạp sau, như hôm nay. `snapshot_id` của bài là bản thu có giờ thu sớm nhất, bằng giờ thì mã nhỏ hơn;
  bài đang trống `captured_at` thì giữ `snapshot_id` cũ. Một lượt 15 phút bình thường không đổi `snapshot_id` của bài nào. Mọi cột khác ghi như trước.
- **AC-3** (ngắt rồi chạy tiếp) (cross-layer) Given con trỏ về mốc 0 và bộ bản thu gồm bản gốc, bản bù tên ngày đăng, bản bù tên giờ chạy, When lượt nạp bị ngắt ở năm chỗ (giữa nhóm gốc, ngay trước bản bù, sau bản bù,
  bị giết giữa một lần nạp, bị giết sau khi nạp xong mà chưa ghi con trỏ) rồi chạy tới hết, Then mọi cột của mọi bài bằng lượt không ngắt, và bằng kết quả của cách nạp hôm nay khi không bị ngắt.
- **AC-4** (không bỏ bản nào) Given như AC-3, When chạy tới hết sau mỗi lần ngắt, Then mọi bản thu có manifest đều đã nạp ít nhất một lần, không bản nào bị con trỏ bỏ qua, và con trỏ đứng ở mốc lớn nhất.
- **AC-5** (lệnh nạp Hà Nội) (cross-layer) Given DB trống và cùng bộ bản thu, When chạy `finalize-hanoi.sh`, bị ngắt một lần rồi chạy lại, Then mọi bản thu vào DB và không bài nào mất ảnh; chạy thêm lần nữa không đổi gì.
- **AC-6** (tải bù báo lỗi thật) Given lượt tải bù ghi xong bản thu mà bước nạp hỏng, When lệnh gặp lỗi ấy, Then nó dừng ngay, không gọi nguồn cho ngày kế, thoát 4 (không dùng 2 và 3 đang có nghĩa khác), gọi tên bản thu và in lệnh nạp lại,
  không hứa hàng đợi sẽ tự nạp. Bản thu đã ghi giữ nguyên.
- **AC-7** (lượt thường không đổi) Given con trỏ có mốc thật, When chạy lượt 15 phút và lượt 00:00 bằng tệp trước và sau vòng này trên cùng dữ liệu, Then cùng danh sách bản thu theo cùng thứ tự, cùng con trỏ, cùng mã thoát.
  Trung vị giây nạp một bản thu không tăng quá 10%.
- **AC-8** (raw thật) (cross-layer) Given 1.073 bản thu gốc ngày 22/11 và 35 bản bù thật, nạp vào một DB dùng một lần, When chạy bằng chính tệp bọc với trần nạp ngắn để nó bị ngắt thật rồi chạy tiếp tới hết,
  Then số bài và số bài có ảnh bằng số đếm thẳng từ raw trong cùng lượt (đếm 30/12: 17.497 trên 24.850 bài). Bộ nạp cũ trên cùng dữ liệu ra ít hơn (17.179 theo mô phỏng). Raw giữ nguyên băm; đĩa có đúng số bản bù mà hợp đồng dữ liệu ghi.
- **AC-9** (hợp đồng dữ liệu nói đúng) Given `collector/docs/DATA-CONTRACT.md`, When đọc điều 7 của «Quy tắc tiêu thụ», Then điều ấy ghi luật mới (ảnh tải được không bị bản lỗi thay, thứ tự nạp không quan trọng),
  35 bản bù tính tới 30/12, và không còn đòi xếp bản bù xuống cuối; `schemaVersion` không đổi. Vế đếm trên đĩa đo ở AC-8.
- **AC-10** (phần còn lại của ZC20 vẫn đúng) Given bảy phép đo cũ của ZC20 được khai thay thế, When chạy phép đo mới, Then mọi điều chúng canh mà vòng này không đổi vẫn đúng: tải bù không sửa raw, gặp 403 thì dừng hẳn, không vượt trần lời gọi,
  không ghi ảnh trống, khối liệt kê bản thu giống hệt giữa hai tệp bọc. Bộ đo hợp đồng thu chạy lại đạt mà bản vàng S03 không đổi chữ nào. Cách khai ở `## Notes`.
- **AC-11** (con trỏ hỏng thì dừng, không nạp lại từ đầu) Given con trỏ tin của hai tệp bọc và con trỏ hồ sơ người bán, When tệp con trỏ có mặt mà rỗng, sai khuôn hay không đọc được, hoặc lượt bị giết đúng lúc ghi con trỏ,
  Then ca đầu: thoát 3, gọi tên tệp, chỉ cách tìm mốc đúng (bản thu S03 mới nhất đã nạp trong DB), cảnh báo không xoá tệp và không đặt về mốc 0, không nạp bản nào theo con trỏ ấy, không ghi đè nó; ca sau: tệp còn trọn mốc cũ hoặc mốc mới. Tệp vắng hẳn vẫn là lần đầu, mốc 0 `00000000T000000` vẫn hợp lệ. Con trỏ hồ sơ hỏng không chặn chuỗi tin, mã thoát cuối là 3.

## Coverage

Bảng ca của một bài, đếm từ raw máy thu 30/12 (596.190 bài):

| Bản gốc \ bản bù | không có | tải được | link chết | vẫn lỗi |
|---|---|---|---|---|
| không ảnh | 278.249 | 0 | 0 | 0 |
| tải được | 287.059 | 0 | 0 | 0 |
| lỗi | 13.220 | 14.453 (AC-1, 3, 5, 8) | 915 (AC-1) | 1.852 (AC-1) |
| link chết | 442 | 0 | 0 | 0 |

- **Trục nội dung bài**: bảng trên; ô 0 «gốc tải được, bù lỗi» vẫn thử ở AC-1 vì bộ thu có thể gửi lại bài. Bài nhiều ảnh 45, bài ở nhiều bản bù 3: đều có ca.
  17.220 bài nằm ở hai bản thu trở lên, tất cả là gốc và bù; không bài nào ở hai bản gốc, không bài nào đổi bộ link. 6.047 ảnh bù tải được mà thiếu mã băm: có ca riêng. [CE: đếm mọi bài của 68.084 bản thu]
- **Trục chỗ ngắt**: giữa nhóm gốc · ngay trước bản bù · sau bản bù · giữa một lần nạp · sau khi nạp, trước khi ghi con trỏ · đang ghi con trỏ (AC-3, AC-4, AC-11). [CE: phân hoạch của một vòng nạp tuần tự có con trỏ ghi sau mỗi bản]
- **Trục đường nạp**: tệp bọc 00:00 · lượt 15 phút · `finalize-hanoi.sh` · tải bù gọi thẳng (AC-3, 5, 6, 7) · `apify-facebook-daily.sh` · `backfill-zalo-media.mjs` (hai đường này gọi cùng bộ nạp nên hưởng AC-1, không có ca riêng). [CE: mọi nơi gọi `import-airbnb.mjs` với bản thu S03]
- **Trục tệp con trỏ**: vắng · rỗng · sai khuôn · không đọc được · mốc 0 · mốc giây · mốc mili-giây, cho ba chỗ: con trỏ tin ở hai tệp bọc, con trỏ hồ sơ (AC-11). Con trỏ hồ sơ trên máy thu 30/12 đang là mốc 0, nên bản chặn nhầm mốc 0 sẽ dừng mọi lượt. [CE: mọi chỗ đọc, ghi con trỏ, tìm bằng grep]
- **Trục tên bản bù**: theo ngày đăng (5) · theo giờ chạy (30) (AC-3). [CE: 35 bản trên đĩa]
- **Ai đọc phía sau**: `media-rows.mjs` lấy thứ tự ảnh trên tin từ thứ tự danh sách (AC-1 giữ thứ tự); bước đọc ảnh bằng model, màn Ops, nhãn đọc từng phần tử và `snapshot_id` (AC-2, AC-3). Khuôn phần tử không đổi.
  Mô phỏng luật mới trên toàn bộ raw, nạp xuôi hay ngược: 0 bài khác kết quả của cách nạp hôm nay khi không bị ngắt.

## Out of scope

- Nạp lại thật từ đầu trên DB máy thu. Rào «không nạp lại từ đầu» giữ nguyên cả sau khi gộp, tới khi có khung giờ riêng: lượt ấy làm tin S03 mới đợi khoảng 3,3 giờ máy.
- Tải thêm ảnh cho 13.220 bài lỗi chưa bù và 1.852 bài bù vẫn lỗi.
- Sửa raw, thêm migration, đổi lịch chạy.
- Làm `finalize-hanoi.sh` nhanh hơn: nó hỏi DB một lần cho mỗi bản thu.
- Lượt nạp lại nạp tin mới trước tin cũ.
- Bài có bộ link ảnh khác nhau giữa các bản thu: raw chưa có bài nào; cột `media` vẫn theo bản nạp sau.
- Lệnh tải bù bị giết giữa lúc ghi xong bản thu và lúc nạp: lệnh nạp Hà Nội chạy hằng tuần vớt bản ấy, vì nó nạp mọi bản thu chưa có trong DB.

## Notes

- Hàng nền, miễn số trên màn.
- 11 tiêu chí, trên mục tiêu 8–10: AC-11 do liên làn phán gộp vào 30/12 vì cùng tệp, cùng chủ đề chịu ngắt; tách hàng riêng thì hai nhánh sửa cùng dòng ghi con trỏ.
- Con trỏ hỏng thì tin S03 mới dừng vào kho tới khi có người đặt lại con trỏ; thông báo lỗi chỉ cách đặt lại, vì xoá tệp hay đặt về mốc 0 đều làm nạp lại từ đầu khoảng 3,3 giờ (liên làn phán 30/12). Hôm nay cùng ca ấy lặng lẽ nạp lại từ đầu.
- Bảy phép đo của ZC20 khai thay ở `evals.yaml` của nó, mỗi ô hai dòng `status: not-run`, `superseded_by`; hợp đồng, báo cáo và chữ ký của ZC20 không đổi. E1 tới E6 chạy chung lệnh `kiem.sh`: vòng này bỏ đúng nhánh nó đo,
  và chiều đỏ 5d của nó tìm một câu không còn trong tệp từ 05/12 (0412-6). Chạy riêng khối 5d nguyên văn trên bản chép main 40ac6d3e4 ngày 30/12: hai dòng FAIL, mã 1, nên trọn lệnh thoát 1;
  `nap-argmax` nguyên bản vẫn 10/10. Trọn lệnh chưa chạy lại (nó dựng cụm DB dùng một lần). E7 là bộ test dài chạy theo đúng tệp vòng này sửa; bộ ấy chạy trong lượt chấm của chính hồ sơ này.
  - s03-tai-bu-anh-bai-cu/E1 → AC-1; s03-tai-bu-anh-bai-cu/E2 → AC-9; s03-tai-bu-anh-bai-cu/E3 → AC-3;
  - s03-tai-bu-anh-bai-cu/E4, s03-tai-bu-anh-bai-cu/E5, s03-tai-bu-anh-bai-cu/E6, s03-tai-bu-anh-bai-cu/E7 → AC-10.
- Năm tệp thuộc làn thu: `import-airbnb.mjs`, `zalo-import-daily.sh`, `backfill-s03-media-2511.mjs`, `DATA-CONTRACT.md`, và `apify-facebook-daily.sh` (chỉ các dòng đọc, ghi con trỏ). Điều phối liên làn đồng ý 30/12 cho làm thay trong nhánh này, đúng phạm vi ghi ở `zc25-phan-lam-thay-3012.md`; chưa có lời ZV soát thì không gộp. Chữ mới của điều 7 gửi liên làn trước khi commit.
- Không chạy lệnh tải bù thiếu `--check` với nguồn thật; bộ thử truyền `--kho` và máy chủ ảnh giả.
- AC-8 cần raw thật nên chạy trên Mac mini, giữ khoá máy, đúng một lượt, tối đa 25 phút, DB dùng một lần không phải DB máy thu. Bài thật không chép sang M5. Mọi phép khác chấm trên M5.
- Gộp lúc không có lượt 00:00 đang chạy. Gộp xong là lượt 15 phút kế chạy luật mới; ZV xem hai lượt đầu; không bước áp nào khác. Lùi bằng một commit hoàn lại, DB không cần sửa.
