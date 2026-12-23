---
schema_version: 1
feature: Bộ test pipeline_that trên máy phát triển chạy nhiều phần cùng lúc, mỗi phần một DB lượt riêng, đủ đúng tập ca; một ca đỏ thì cả lượt đỏ và nêu tên ca
slug: pipeline-that-chia-phan
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-22
design_doc: docs/superpowers/specs/2026-12-21-pipeline-that-chia-phan-design.md
---

# Acceptance Contract: pipeline-that-chia-phan

## Context

Hàng HT72 (giám sát giao 21/12). Bộ test `pipeline_that` mất trung vị 96 phút mỗi lượt trên M5; chín ca chiếm 99,7% giờ và chạy nối
tiếp. Mỗi hàng đổi khâu chuyển đổi dữ liệu đều đứng chờ lượt này, có khi hai ba lần. Hàng này thay cách của HT71 (dùng lại kết quả lượt trước): số đo cho
thấy cách ấy chỉ cứu 4 lượt trong 26 ngày. Giờ máy tổng không giảm, chỉ giảm giờ chờ.

Source input: lời giao của phiên giám sát 21/12 và `docs/plan/lo-trinh.json` hàng HT72. Hàng nền, miễn số trên màn.

«Thợ» là một DB lượt cùng các ca chạy trên nó. «Đơn vị» là một ca nặng, hoặc nhóm ca nhẹ của cùng một tệp.

## Criteria

- **AC-1** (đủ ca) Given danh sách pipeline của `scripts/ci-bo-qua.json`, When `chay-that.mjs` chạy với 1, 2, 3 hay 4 thợ, Then mỗi ca của tập chạy có đúng một dòng kết quả, không trùng, không sót, ở cả vai `may-thu` lẫn `may-phat-trien`. Ca nặng khai tên trong mã mà không còn trong danh sách thì thoát 2 và gọi tên. Ca không có dòng kết quả, hoặc tự bỏ qua lúc chạy, thì lượt đỏ và gọi tên ca, kể cả khi chỉ một thợ.
- **AC-2** (DB riêng, dọn sạch) Given lượt nhiều thợ, When các đơn vị chạy, Then hai thợ không bao giờ cùng một `DATABASE_URL`, không thợ nào nhận DB chung hay DB nguồn; khi lượt xanh, đỏ, bị SIGTERM, hay tiến trình mẹ bị SIGKILL thì mọi DB của thợ phụ không còn trên cụm sau 15 giây và không còn tiến trình test nào của lượt. Mẹ chết đúng lúc DB phụ đang dựng thì hạn là 90 giây.
- **AC-3** (đỏ không bị che) Given một ca đỏ ở thợ bất kỳ, Then lượt thoát khác 0, tên ca đỏ được liệt ở cuối theo khuôn mà lượt soát hằng ngày đang bóc, và cả đầu ra chỉ có một bộ dòng `ℹ tests`, `ℹ pass`, `ℹ fail` với số là tổng của mọi đơn vị. Đơn vị bị giết giữa chừng cũng là đỏ.
- **AC-4** (số thợ theo máy) Given vai `may-thu` hoặc không đọc được vai, Then một thợ, cùng lời gọi `node --test` như trước hồ sơ, sau đó vẫn đối chiếu tên ca. Given vai `may-phat-trien` và DB lượt của `pipeline_that`, Then tối đa ba thợ. Given `DATABASE_URL` không phải DB lượt ấy (CI, DB của hồ sơ khác), Then một thợ và không dựng thêm DB nào.
- **AC-5** (thiếu chỗ thì bớt thợ, không bớt ca) Given đĩa máy ảo không đủ chỗ thêm một bản mà vẫn còn 25 GB, hoặc số DB `pipeline_that` đang sống trên cụm đã tới trần 4, hoặc DB của thợ phụ dựng hỏng, Then lượt chạy tiếp với số thợ có được, in một dòng nêu lý do, và mọi ca vẫn chạy.
- **AC-6** (đo thật trên M5) Given M5 với ít nhất một khe khác đang chạy lượt chấm, When chạy `cd pipeline && npm run test:that`, Then lượt xanh đủ ca, không ca nào bị bỏ qua, dưới 45 phút, không DB lượt nào của nó còn lại; bằng chứng ghi giờ từng ca, RAM container, đĩa máy ảo trước và sau.
- **AC-7** (trần giờ hai ca) Given hai ca đang sát trần trên Mac mini, Then trần của SLT-DC-7/9 là 2.700 giây (đang 1.800) và của AC-8 là 1.350 giây (đang 900); lưới phía máy chủ của SLT-DC-7/9 vẫn bằng trần cộng 30 giây; không dòng kiểm nào khác của hai ca đổi.
- **AC-8** (không động bên ngoài) Then `_acceptance/config.yaml` và `pipeline/package.json` nguyên byte từ commit gốc tới commit chốt của hồ sơ này; các bộ kiểm đang canh bộ chạy này (`pipeline-that`, `vai-may`, `pipeline-that-hang-ngay`, `suite-neu-doi`, `db-thu`) xanh mà không sửa kỳ vọng.

## Out of scope

- Làm nhanh từng ca (transform S03, đo hằng ngày). Nghi vấn về SLT-DC-7/9 chỉ ghi ở design doc.
- Chia phần trên Mac mini. Máy thu chạy bộ thu cùng lúc; mở sau khi có số đo riêng.
- Chia các bộ test khác (`pipeline_a`, `pipeline_b`, `app_ui`).
- Dùng lại kết quả lượt trước (HT71).

## Coverage

- Trục số thợ: 1 · 2 · 3 · 4 [thước CE: bảng «Số thợ» của design doc] — AC-1, AC-4.
- Trục máy và DB: máy thu · máy phát triển · không đọc được vai · CI hay DB của hồ sơ khác [thước CE: `scripts/lib/vai-may.mjs`, nhánh giữ URL của
  `db/db-thu.sh --chay`] — AC-4.
- Trục kết cục: xanh · ca đỏ · ca không chạy · ca tự bỏ qua · đơn vị bị giết · SIGTERM · SIGKILL mẹ · DB phụ dựng hỏng · thiếu đĩa · quá trần bản sống
  [CE chưa kiểm chứng] — AC-1, AC-2, AC-3, AC-5.
- Trục bên đọc đầu ra: lượt chấm của kit (mã thoát) · lượt soát hằng ngày (dòng `✖`) · `kiem-m5.sh` của HT33 (`ℹ tests`, `ℹ fail`) · người đọc
  [thước CE: `git grep` tên lệnh trong kho] — AC-3, AC-8.

## Notes

- Căn cứ của các số: một lượt đo ba phần trên M5 ngày 21/12 mất 38,3 phút, 37 dòng đạt, 0 bỏ qua (trung vị một phần 96 phút). Lượt đo chia cứng ba
  danh sách, chưa phải mã sản phẩm; hai phần và hai lượt ba phần cùng lúc chưa đo; chưa biết khe khác chậm đi bao nhiêu.
- Hồ sơ đang chờ gộp nào khai `pipeline/**` trong `paths` thì cũ đi khi hàng này vào `main` và phải ghim lại: xếp gộp lúc ít việc chờ.
- Trần 4 DB bằng đúng mức đã đo: mỗi lúc một lượt chia ba phần, cạnh một lượt một phần. Nâng lên 6 cần một phép đo riêng.
- Commit gốc và commit chốt nằm ở `rang/moc.json`: phép so của E4, E7, E8 đọc hai commit ấy, không đọc `main`, để hồ sơ không đỏ vì việc của
  hàng sau. Khi nhánh chưa vào `main` mà tệp ở HEAD khác bản ở commit chốt thì E7, E8 đỏ.
- Làn chấm có bộ này phải đặt trần làn ít nhất bằng số đo cả làn cộng 25%; riêng bộ này trên Mac mini đo được 117,5 phút, làn trọn cần trần từ 195 phút (chi tiết ở design doc).
- Ngoài-1 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Nếu cửa sổ hoặc công cụ chạy bộ kiểm đang bật chế độ ép in màu, một lượt đạt thật có thể bị báo hỏng toàn bộ. Người chạy mất cả lượt dài và phải chạy lại. — `pipeline/chay-that.mjs`
- Ngoài-2 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Nếu việc khác sửa hai bộ kiểm này và vào nhánh chính trước, hồ sơ này có thể bị báo hỏng dù chính nó không đổi gì. Người gộp phải xem lại và chấm thêm một lượt. — `_acceptance/pipeline-that-chia-phan/rang/e7-e8.mjs`
- Ngoài-3 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Lời ghi cạnh giới hạn thời gian nêu sai hệ số, nên người nới giới hạn lần sau có thể tính theo con số sai. — `pipeline/scripts/test-posts.test.mjs`
- Ngoài-4 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Nếu việc xoá bản dữ liệu tạm bị lỗi, lượt chạy vẫn báo đạt và không ai được cho biết còn bản sót. Bản sót chiếm đĩa và làm các lượt sau chạy chậm hơn cho tới khi được dọn. — `pipeline/chay-that.mjs`
- Ngoài-5 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Bộ kiểm không phát hiện được nếu sau này bộ chạy mở quá số bản dữ liệu tạm cho phép hoặc mở khi đĩa không đủ. Lỗi loại đó chỉ lộ khi chạy thật. — `scripts/pipeline-that-chia.test.mjs`
- Ngoài-6 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Phép soát bằng chứng đo thật vẫn báo đạt nếu bản ghi bị thiếu một nhóm bài kiểm. Người ký không thể chỉ dựa vào nó để tin là đã chạy đủ. — `_acceptance/pipeline-that-chia-phan/rang/e6.mjs`
- Ngoài-7 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Phép soát có thể kết luận không còn bản dữ liệu tạm nào sót lại ngay cả khi nó không nhận ra được bản nào của lượt đo. — `_acceptance/pipeline-that-chia-phan/rang/e6.mjs`
- Ngoài-8 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Một số cách ghép loại máy với nơi chứa dữ liệu thử chưa được kiểm đầy đủ, nên nếu bộ chạy mở thêm bản dữ liệu ở chỗ không được phép thì có thể không ai bắt được. — `scripts/pipeline-that-chia.test.mjs`
- Ngoài-9 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Nếu sau này bộ chạy giảm số phần chạy song song vì một nguyên nhân khác, bộ kiểm vẫn báo đạt và người đọc có thể không được cảnh báo đúng. — `scripts/pipeline-that-chia.test.mjs`
- Ngoài-10 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Phép soát không chứng minh được rằng lúc đo thời gian máy thật sự đang có việc khác chạy cùng. Con số thời gian có thể lạc quan hơn thực tế. — `_acceptance/pipeline-that-chia-phan/rang/e6.mjs`
- Ngoài-11 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Hai trong ba tình huống mà phép kiểm giới hạn thời gian hứa sẽ bắt được chưa từng được thử, nên chưa chắc nó báo hỏng khi cần. — `_acceptance/pipeline-that-chia-phan/rang/e7-e8.mjs`
