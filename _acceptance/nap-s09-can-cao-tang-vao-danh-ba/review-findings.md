# Review findings: nap-s09-can-cao-tang-vao-danh-ba (round 2)

## Trong hợp đồng

- **Thẻ căn lệch không bao giờ hiện trên /ops/review khi đang chờ, nên AC-6 không đạt được**
  file: `pipeline/lib/s09-can-dung.mjs:233`
  severity: high
  source: conventions
  AC: AC-6
  detail: buocS09Can tạo thẻ qua theMuc(), tức chèn item_type = 'entity_match', trạng thái chờ duyệt. Kho đã đóng băng đúng loại này (V7): app/src/lib/ops/review-dong-bang.ts đặt THE_DONG_BANG_SQL = (item_type = 'entity_match' AND status = 'pending'). review-nap.ts, review-dau-trang.ts và review-content.tsx đều lọc bỏ nó. Vì vậy thẻ «một thẻ mỗi toà» được ghi vào DB nhưng người duyệt không thấy và không đếm được. AC-6 lại đòi «thẻ hiện trên /ops/review với tên toà và số lệch theo loại». Bằng chứng cùng hồ sơ: E12-step1 ghi «Ghép căn 0», E12-step2 ghi «0 thẻ», trong khi báo cáo nói DB đó có 40 thẻ S09 loại khác. Đổi E12 sang DB oneinvest_s09canui (commit a2a207eca) không gỡ được, vì bộ lọc nằm ở app. Cần một loại thẻ không bị đóng băng, hoặc ngoại lệ được duyệt cho thẻ S09.

- **Dựng lại có thể đúc căn trùng: căn S09 không trục không được nạp lại vào bảng khoá**
  file: `pipeline/lib/s09-can-dung.mjs:101`
  severity: medium
  source: bugs
  AC: AC-8
  detail: Trong lượt đúc, căn có tầng ngoài khuôn được ghi vào co.khongTruc (dòng 226). Ở lượt sau, docCoSan chỉ nạp khongTruc từ ma_khac, tức bí danh của nguồn khác S09. Căn chỉ có S09 có ma_khac = NULL nên bị bỏ sót. Ví dụ: một toà chỉ có S09 mang hai mã toà T1 và T2, mỗi mã có một căn «A.1+2.05». Lượt 1 đúc căn của T1, căn của T2 là trùng khoá. Lượt 2 không thấy căn của T1 trong bảng khoá nên đúc thêm căn của T2. Đã chạy docCoSan rồi xepCan với trạng thái sau lượt 1: kết quả là phan = 'duc_moi'. Trái AC-8 (dựng lại 0 khoá mới) và AC-5. Không có gì báo: ô can_hai_khoa chỉ xét căn có stack_key.

- **Số trên thẻ căn lệch không bao giờ được cập nhật, mà --dem lại lấy số đó làm phần «chờ thẻ»**
  file: `pipeline/lib/s09-can-dung.mjs:232`
  severity: medium
  source: bugs
  AC: AC-10
  detail: theMuc chỉ chèn khi chưa có thẻ cùng item_id (mọi trạng thái) và không sửa evidence. Thẻ này lại chứa số đếm thay đổi theo thời gian. Ví dụ 1: S16 về thêm căn khớp, một số căn S09 chuyển từ chờ thẻ sang bí danh, nhưng thẻ giữ số cũ. Ví dụ 2: bản thu mới thêm căn lệch ở toà đã có thẻ, kể cả thẻ đã duyệt; căn mới không hiện ở đâu. Hậu quả: /ops/review hiện số sai. Lệnh --dem cộng cho_the từ evidence (danh-ba-s09-can-that.mjs dòng 412), nên tổng bảy phần lệch tổng căn và báo đỏ sai.

- **Hình dạng 4 (âm tính một mình): phép đo «bước đêm không đọc bảng căn S09» không thấy chỗ bước đêm vẫn đọc**
  file: `pipeline/scripts/danh-ba-s09-can.itest.mjs:410`
  severity: high
  source: measurement
  AC: AC-8
  detail: AC-8 và E8 hứa: đêm không có bản thu mới thì không đọc bảng căn S09. Test (dòng 402-416) chỉ gọi riêng buocS09Can và chỉ đếm câu khớp «FROM v_s09_db_can_cao_tang». Bước đêm thật là dung(), và dung() chạy buocS16 trước. Ở đó dungMotDuAn gọi canChiS09TheoToa, gửi câu «JOIN v_s09_db_can_cao_tang» mỗi lượt, không có rào mốc (s09-can-dung.mjs:115-122). Câu này lọt phép đo vì hai lý do: buocS16 không nằm trong test, và chữ JOIN không khớp mẫu FROM. Kết quả n = 0 vẫn xanh dù bước đêm thật có đọc view.

- **Hình dạng 3 (tuyên so hai nguồn độc lập nhưng thực ra so một giá trị với chính nó): vế số căn của «sai khớp» E10**
  file: `pipeline/scripts/danh-ba-s09-can-that.mjs:484`
  severity: high
  source: measurement
  AC: AC-10
  detail: AC-10 đòi đối chiếu bằng nguồn độc lập với khoá khớp. Dòng 483-486 so số S09 với soS16(ma16), mà soS16 trả tachMa(ma).truc. Cũng chính tachMa sinh số trục khi bước S16 đúc trục (s16-dung.mjs, biDanhTrucS16), và xepCan khớp S09 theo số trục đó. Vì vậy mọi cặp khớp qua trục S16 tự có so09 === so16. Nếu tachMa tách sai trục thì hai bên sai giống nhau và vẫn ra 0% sai. Chú thích dòng 30 nói bước căn không dùng bộ tách này, nhưng phần lõi tachMa là chung. Đột biến --lech-tang chỉ dời tầng nên không kiểm được vế số. Đây là lại lỗi P0 «phép đo tự đúng» mà gap-probe ghi đã sửa.

- **Hình dạng 4 (âm tính một mình): «sai khớp» E10 vẫn đạt khi không có gì để so**
  file: `pipeline/scripts/danh-ba-s09-can-that.mjs:603`
  severity: medium
  source: measurement
  AC: AC-10
  detail: Ô «mẫu năm khuôn đo được» chỉ đòi !mau.qua_tran, nên 0 cặp vẫn đạt. Khuôn dưới 20 cặp không được xét và cũng đạt (dòng 605-608). Không ô nào đòi ít nhất một khuôn được xét, nên cả năm khuôn 0 cặp vẫn ra ĐẠT. Thêm nữa, dòng 485 coi tầng là đúng khi r.tang16 == null, mà không đếm số cặp thiếu tầng S16. Nếu phép nối v_s16_can trượt hết thì vế tầng xanh mà không so cặp nào.

- **Hình dạng 5 (tuyên cả lớp nhưng chỉ có điểm-case): AC-8 hứa ba nguồn S08, S16, S09, test chỉ có S16 và S09**
  file: `pipeline/scripts/danh-ba-s09-can.itest.mjs:343`
  severity: medium
  source: measurement
  AC: AC-8
  detail: AC-8 ghi «cùng một bộ dòng S08, S16, S09» với hai thứ tự, trong đó có «S09 trước, S16 và S08 sau». Fixture E8 chỉ có napS09E8 và napS16E8; luotDung không chạy bước S08 và không có dòng stg_s08_inventory nào. Ca S08 đến sau toà chỉ có S09 không được đo. Bước S08 (keHoachDung) không nhận dữ liệu căn S09; bản vá canChiS09TheoToa chỉ có ở bước S16. Nếu S08 đúc căn thứ hai thì test vẫn xanh.

- **Hình dạng 3 (đo số đếm thay vì quan hệ giữa hai tập): AC-8 «dựng lại» chỉ so số dòng**
  file: `pipeline/scripts/danh-ba-s09-can.itest.mjs:387`
  severity: low
  source: measurement
  AC: AC-8
  detail: E8 hứa «dựng thêm hai lần… băm tập căn bằng nhau». Dòng 387 chỉ so b1.dem, b2.dem với a1.dem, a2.dem, tức bốn số count(*). Không có băm nào. can16 và the của lượt dựng lại đã được anhE8 tính nhưng không đem so. Bí danh chuyển sang căn khác mà số dòng giữ nguyên thì phép đo không thấy.

- **Hình dạng 4 (âm tính một mình): AC-4 «toà chưa nối 0 căn» đo một toà không gì nối tới**
  file: `pipeline/scripts/danh-ba-s09-can.itest.mjs:209`
  severity: medium
  source: measurement
  AC: AC-4
  detail: Toà chuaNoi được tạo tay với biDanh: false (dòng 105, 119-120), nên trong DB không có gì nối K.chuaNoi với mã «q43-t4-chua-noi». Vì thế K.chuaNoi có 0 căn gần như với mọi cài đặt. Nếu bước căn đúc nhầm một toà mới rồi đặt căn vào đó, dòng 209-212 vẫn xanh. E4 hứa «0 toà, 0 trục, 0 căn», nhưng test không đếm tổng buildings, stacks, units trước và sau, cũng không tìm bí danh danh-ba-can/q43-c4-b1.

- **Hình dạng 5 (tuyên quét cả lớp «tệp của hàng» nhưng danh sách viết tay bỏ sót): AC-9 soát tên nguồn thật**
  file: `pipeline/scripts/danh-ba-s09-can.itest.mjs:268`
  severity: medium
  source: measurement
  AC: AC-9
  detail: AC-9 hứa soát «tệp hàng này đổi». VUNG (dòng 268-269) là danh sách mẫu viết tay, không lấy từ diff. So với git diff 040ac57c1...HEAD, nó bỏ sót db/migrations/144, db/migrations/150, pipeline/danh-ba-vat-the.mjs, scripts/ops-local-dong-bang.test.mjs, _acceptance/config.yaml, LO-TRINH.html và PRODUCT-MAP.md. Chốt chặn duy nhất là tep.length >= 4 (dòng 294). Dòng 295 đổi lỗi đọc tệp thành chuỗi rỗng, nên tệp không đọc được cũng tính là sạch. Đối chứng cấy chỉ đặt ở thẻ, không đặt ở tệp hay log.

- **Hình dạng 5 (ô khai trong ma trận nhưng không được đo): AC-3 «code khác name… và được đếm»**
  file: `pipeline/lib/s09-can-cao-tang.test.mjs:40`
  severity: low
  source: measurement
  AC: AC-3
  detail: AC-3 đòi ô code khác name được tách theo code và được đếm. Test dòng 40-43 chỉ truyền thêm thuộc tính name mà tachMaCanS09 không đọc, nên luôn bằng. Chỗ thật sự chọn giữa hai trường là gomDauVaoCan (r.ma, r.ten và bộ đếm code_khac_name), nhưng không test nào đưa dữ liệu lệch vào đó. Fixture itest đặt name: ma (dòng 80) và name: code (dòng 331). Hai test và bàn đo của hàng này không có assert nào cho code_khac_name, kể cả bảng E2. Đổi r.ma thành r.ten hay bỏ bộ đếm thì các test fixture này vẫn xanh.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Đường lùi để lại bí danh S16 trỏ vào căn đã xoá; hồ sơ áp nói khoá ngoại sẽ chặn nhưng khoá ngoại đó không có**
  Người dùng thấy gì: Nếu phải lùi lượt nạp căn sau khi nguồn khác đã gắn vào căn mới, lùi vẫn báo thành công nhưng để lại các mã nguồn trỏ vào căn không còn, và căn đó sẽ không được dựng lại ở các lượt sau.
  Căn cứ: Chỉ xảy ra khi phải lùi và đúng ca đến sau; dữ liệu hỏng có thể dò ra nhưng sửa tay tốn công, còn sửa kịch bản lùi thì rẻ.
  file: `_acceptance/nap-s09-can-cao-tang-vao-danh-ba/ap-may-thu/lui-dung.sh`
  severity: high
  Đề xuất: known-limits

- **Bàn đo E10/E11 chỉ áp 144, không áp 150, nên không đo đúng lược đồ sẽ áp lên máy thu**
  Người dùng thấy gì: Lượt đo thử trên bản chép chưa chạy đúng lược đồ sẽ áp thật, nên một số rào của bước đêm mới chưa được kiểm trên dữ liệu thật trước khi áp.
  Căn cứ: Không mất dữ liệu nào, chỉ là bằng chứng đo thiếu một phần; chạy đo lại sau khi áp đủ là bù được.
  file: `pipeline/scripts/danh-ba-s09-can-that.mjs`
  severity: low
  Đề xuất: known-limits

- **Tên bảng và cột mới bằng tiếng Việt, trái quy ước đặt tên**
  Người dùng thấy gì: Người dùng không thấy khác biệt; chỉ làm tên bảng trong kho dữ liệu lệch quy ước chung của dự án.
  Căn cứ: Không ảnh hưởng người dùng hay dữ liệu, chỉ là nợ quy ước; đổi tên sau khi đã áp thì tốn hơn nhiều so với trước khi áp.
  file: `db/migrations/144_danh_ba_moc.sql`
  severity: low
  Đề xuất: known-limits

- **Cách tắt bước đêm ở mục 3a hồ sơ áp không còn tác dụng sau migration 150**
  Người dùng thấy gì: Người vận hành chạy lệnh tắt bước nạp căn ban đêm và tưởng đã tắt, nhưng bước vẫn chạy và tiếp tục ghi căn vào danh bạ.
  Căn cứ: Không mất dữ liệu ngay nhưng gây ghi ngoài ý muốn đúng lúc cần dừng; sửa hướng dẫn hoặc lệnh rất rẻ.
  file: `pipeline/lib/s09-can-dung.mjs`
  severity: high
  Đề xuất: known-limits

- **Dấu vân tay bước đêm bỏ sót danh sách tầng gói 1, nên toà vừa thành trọn vẫn bị bỏ qua**
  Người dùng thấy gì: Khi danh sách tầng của một toà được bù sau, các căn của toà đó có thể chưa vào danh bạ cho đến khi có dữ liệu căn mới ở đâu đó.
  Căn cứ: Chỉ chậm trễ, không mất dữ liệu, và tự hết khi có thay đổi đầu vào khác hoặc chạy ép một lượt.
  file: `pipeline/lib/s09-can-dung.mjs`
  severity: medium
  Đề xuất: known-limits

- **Đường lùi bỏ project_links, nhưng lượt dựng vẫn có thể ghi bảng này trong cùng giao dịch**
  Người dùng thấy gì: Khi phải lùi lượt nạp, việc lùi có thể bị chặn hoặc để lại trạng thái nối dự án đã đổi.
  Căn cứ: Chỉ ảnh hưởng ca lùi hiếm; lùi bị chặn thì không mất dữ liệu, ca để lại trạng thái là sai lệch nhỏ nhưng sửa tay được.
  file: `_acceptance/nap-s09-can-cao-tang-vao-danh-ba/ap-may-thu/lui-dung.sh`
  severity: medium
  Đề xuất: known-limits

- **Một căn S09 có thể nhận hai bí danh S16 vì mục tra đã dùng không được xoá hết**
  Người dùng thấy gì: Trong một số ca hiếm, hai căn từ nguồn S16 có thể bị gộp thành một căn trong danh bạ mà không có thẻ báo, làm số căn thấp hơn thực tế.
  Căn cứ: Gộp nhầm âm thầm khó phát hiện và người dùng không tự gỡ được, nhưng chỉ xảy ra ở ca hiếm; sửa riêng một hàng là hợp lý.
  file: `pipeline/lib/s16-dung.mjs`
  severity: low
  Đề xuất: new-contract

- **Hình dạng 4 (đối chứng đỏ đã chết): đột biến «bo-moc» và «bo-toa-moi» của AC-8 không còn tác dụng sau migration 150**
  Người dùng thấy gì: Hai ca kiểm của bước nạp ban đêm chưa chứng minh được là sẽ báo đỏ khi mã bị hỏng, nên độ tin cậy của phép kiểm yếu hơn tuyên bố.
  Căn cứ: Không ảnh hưởng người dùng trực tiếp; chỉ giảm độ tin của bằng chứng, và bù được bằng cập nhật bài thử.
  file: `pipeline/scripts/danh-ba-s09-can.itest.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (thiếu đối chứng đỏ): E4 hứa đột biến «bỏ kiểm tầng lỗi» nhưng không có đột biến nào như vậy**
  Người dùng thấy gì: Một ca kiểm về toà có tầng lỗi chưa có phép thử ngược, nên chưa chứng minh được là sẽ báo đỏ khi luật bị bỏ.
  Căn cứ: Không ảnh hưởng người dùng; chỉ làm bằng chứng yếu hơn tuyên bố, bù bằng thêm bài thử.
  file: `pipeline/scripts/danh-ba-s09-can.itest.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): AC-6 soát thẻ không mang mã căn, tên toà mà không có đối chứng dương**
  Người dùng thấy gì: Phép soát thẻ không lộ mã căn chưa được thử bằng ca cấy thật nên chưa chứng minh được là bắt được khi có lộ.
  Căn cứ: Hiện thẻ không chứa các trường đó nên chưa có rò rỉ; chỉ là bằng chứng yếu, bù rẻ.
  file: `pipeline/scripts/danh-ba-s09-can.itest.mjs`
  severity: medium
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 2/21 lỗi rơi vào file không bộ đo nào phủ (_acceptance/nap-s09-can-cao-tang-vao-danh-ba/ap-may-thu/lui-dung.sh) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
