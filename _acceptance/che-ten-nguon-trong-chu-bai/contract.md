---
schema_version: 1
feature: Ở máy thu, chữ bài gốc, tên nhóm và chữ địa chỉ theo tin trên bốn trang Ops hiện mã S0x thay cho tên nguồn thật
slug: che-ten-nguon-trong-chu-bai
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [ui]
status: implemented
approved_by: Mạnh
approved_at: 2026-12-26
design_doc: docs/superpowers/specs/2026-12-25-che-ten-nguon-trong-chu-bai-design.md
---

# Acceptance Contract: che-ten-nguon-trong-chu-bai

## Context

Hàng HT95 che tên nguồn trong chữ bài (dãy LT), đứng trên HT94 giấu tên thô khi chạy dev. Người dùng Ops ở máy thu đọc chữ bài, tên nhóm và địa chỉ do
người đăng viết; chỗ nào có tên nguồn thật thì tên ấy hiện trên màn, trái luật 6 của `AGENTS.md`. Hàng nền, miễn số trên màn.

Source input: dòng HT95 trong `docs/plan/lo-trinh.json`.

Đếm trên bản chép DB máy thu ở M5, 25/12: xem mục «Số đo trước vòng» của tài liệu thiết kế.

Trong hợp đồng này, «tên giả» là tên nguồn bịa nạp vào sổ tên của cụm DB thử; không phép đo nào dùng hay in tên thật.

## Criteria

- AC-1: Given máy thu có bài và nhóm mang tên giả, When vai Vận hành mở Dòng chảy dữ liệu và hồ sơ của tin ấy, Then chữ bài, tên nhóm trong hồ sơ và tên ở bảng
  «Theo nhóm thu» hiện mã S0x thay tên giả, mọi chữ khác giống hệt khi không che (riêng đoạn cuối bài dài theo AC-2), dữ liệu gửi xuống trình duyệt không còn tên giả,
  và hai nhóm che ra cùng một tên vẫn là hai dòng.
- AC-2: Given một bài dài hơn 600 ký tự, When mở hồ sơ tin, Then đoạn hiện ra đúng bằng 600 ký tự đầu của bài đã che, nên không còn mẩu nào của tên giả nằm vắt qua mốc cắt;
  bài không mang tên giả hiện đúng 600 ký tự đầu như trước.
- AC-3: Given lát nhãn có bài, nhóm, thẻ nhóm, nháp máy và giá trị máy đọc mang tên giả, When người gắn mở Gắn nhãn ở lượt một, chọn nhóm, xem bảng trường hợp và mở lượt hai,
  Then mọi chỗ ấy hiện mã S0x, ở cả trang lẫn lời đáp API; ô nháp có tên giả để trống, các ô nháp khác giữ nguyên; bảng so ở lượt hai giữ đúng ô khớp, ô lệch như trước. (cross-layer)
- AC-4: Given người gắn đang xem bài đã che, When họ bấm Lưu, Then giá trị ghi vào DB đúng từng chữ họ gõ, phép kiểm «có trong chữ bài» vẫn so với bài gốc,
  và lưu nháp máy không sửa không ghi mã S0x nào vào nhãn. (cross-layer)
- AC-5: Given tin có toà, tầng, đường hoặc khu vực mang tên giả, When mở danh sách Căn giá tốt, thẻ một căn và mục căn cùng tiêu chí ở máy thu,
  Then bốn ô ấy hiện mã S0x; số nhà và mã căn giữ nguyên từng chữ; danh sách căn cùng tiêu chí, thứ tự và câu «Chỉ biết phường, chưa có toà hay đường» không đổi.
- AC-6: Given một nhóm S03 có tên mang tên giả, có bài, có dòng nhật ký cổng và có tài khoản phụ trách, When mở Thu thập ở máy thu, Then tên nhóm hiện mã S0x còn số bài, số qua cổng
  và tài khoản của nhóm ấy đúng như trước; hai nhóm che ra cùng một tên vẫn là hai dòng.
- AC-7: Given sổ tên nguồn rỗng, vắng bảng hoặc đọc lỗi, When mở bốn trang ở máy thu, Then không trang nào hiện chữ chưa che: Dòng chảy dữ liệu và Gắn nhãn hiện khối lỗi có nút
  Thử lại; Căn giá tốt và Thu thập để trống ô chữ hoặc hiện khối lỗi; API nhãn trả lỗi, thân không có chữ bài. (cross-layer)
- AC-8: Given app chạy ở chế độ cloud, When mở Dòng chảy dữ liệu, Căn giá tốt và Thu thập, Then nội dung giống hệt khi không che, không ô chữ nào bị xoá.
- AC-9: Given dữ liệu cỡ máy thu, When so có che và không che, Then bốn trang không chậm hơn quá mức lớn hơn giữa 10% và 50 ms, và tệp giao diện vòng chạm không thêm màu viết tay.

## Coverage

Bỏ bộ quét hình thái (dòng `descope` trong sổ): không gian là trang × ô chữ, liệt từ đọc mã mọi đường trả chữ của bốn trang.

- Trục: 24 ô chữ: Dòng chảy dữ liệu 3 | Gắn nhãn lượt một 3 (chữ bài, tên nhóm, nháp) | chọn nhóm và bảng trường hợp 2 | lượt hai 9 (chữ bài, tên nhóm, thẻ nhóm, toà, tầng, người bán máy đọc, nhãn đã lưu, lý do, ghi chép) | Căn giá tốt 6 (toà, tầng, đường, khu vực ở thẻ căn, toà ở danh sách, toà ở căn cùng tiêu chí) | Thu thập 1. [thước CE: mỗi ô một tên giả riêng, cây không che phải lọt đủ 24; cấy thêm tên giả vào mọi cột chữ khác của tin thử rồi soát cả trang]
- Trục: vị trí tên: giữa chữ (AC-1) | vắt qua mốc cắt (AC-2) | trong ô nháp sẽ được lưu (AC-3, AC-4)
- Trục: sổ tên: có tên (AC-1 tới AC-6) | rỗng, vắng bảng, đọc lỗi (AC-7)
- Trục: nơi chạy: máy thu (AC-1 tới AC-7) | cloud (AC-8)
- Trục: vai: Vận hành trở lên thấy chữ đã che | vai dưới vẫn không nhận chữ bài, quyền không đổi (AC-1)

## Out of scope

- Hàng duyệt và Thẻ địa chỉ nhóm: cũng in nguyên chữ bài và tên nhóm; chuyển hàng HT104 che tên nguồn ở nốt trang Ops.
- Tên nhóm S03 trong bản tin gửi cloud (`pipeline/push-ops-facts.mjs`, hạng T3): được miễn soát tên nguồn; chuyển HT104. Số đo 25/12: 0 trong 92 tên nhóm mang tên nguồn.
- Số nhà và mã căn ở Căn giá tốt: không che, vì 391 ô số nhà đang khớp đều là một từ ngắn nằm trong địa chỉ, không phải tên nguồn; che là làm hỏng số nhà thật.
- Chạy phép đo chữ trên cloud: tài liệu thiết kế chỉ ghi cách đo; chạy khi giám sát xếp giờ.
- Trang Nguồn dữ liệu `/ops/sources`: nơi luật cho hiện tên thật.
- Chữ gốc trong DB, dữ liệu gửi model đọc tin, nhãn đã lưu từ trước: không sửa.

## Known limits

- Tên nguồn viết sai chính tả, chèn ký tự lạ hay nằm trong ảnh thì bộ che không nhận ra, như ở Căn giá tốt hiện nay.
- Từ thường trùng một tên nguồn cũng bị đổi thành mã, theo luật khớp đang có của bộ che. Ở các lát gắn nhãn: 62 trong 2.171 bài có chỗ khớp, tối đa 44 bài có thể mất một từ địa chỉ thật.
- Người gắn có thể chép mã S0x từ bài vào nhãn. Căn cứ «Chữ bài» thì trang báo bài không có giá trị ấy; căn cứ khác thì vẫn lưu được.
- Ở lượt hai, hai cách viết khác nhau của cùng một nguồn ra cùng một mã nên hiện là khớp.
- Căn giá tốt thiếu bảng sổ tên thì toà và đường trống, nên câu «Chỉ biết phường» có thể hiện sai.

## Notes

- Mạnh chọn giữ nguyên ở Gắn nhãn thì rút AC-3, AC-4, E5, E6, E12 và phần Gắn nhãn của AC-7, E9, E10; số ô của E1 còn 10 thay 24; luật 6 cần một ngoại lệ ở PR riêng.
- AC-6 chạm `app/src/lib/collections-queries.ts`, tệp của hàng HT102 (`pheu-s03-bo-dong-nhip-do`): viết phần này sau khi hàng ấy vào main. Ba trang kia xong mà HT102 chưa vào main
  thì hỏi giám sát để chuyển AC-6 sang HT104; số ô của E1 khi ấy còn 23.
- «Không che» trong mọi phép so là chính cây đang chấm, chỉ thay hàm che bằng hàm trả nguyên chữ. So với một commit cũ thì thay đổi của hàng khác trên cùng trang làm phép đo đỏ oan.
- Không chạm tệp hạng T3 nào: route `app/src/app/api/v1/ops/**`, `pipeline/sync-cloud.mjs`, `pipeline/push-ops-facts.mjs`, `db/migrations/**`.
