---
schema_version: 1
feature: Test hợp đồng thu chạy ở hai phía và giữ luật chỉ thêm — khối thu chỉ ghi thứ hợp lệ, bước nạp đọc được mọi phiên bản hợp lệ, thay đổi sửa nghĩa trường cũ làm đỏ
slug: test-hop-dong-hai-phia
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-25
lo_trinh_ma: BT4
design_doc: docs/superpowers/specs/2026-12-25-test-hop-dong-hai-phia-design.md
---

# Acceptance Contract: test-hop-dong-hai-phia

## Context

Khối thu ghi bản thu, đường ống đọc. BT3 đã có bảng khuôn và lệnh kiểm một bản thu, nhưng chưa test nào chứng rằng bộ thu ghi đúng bảng, chưa test nào chứng rằng
bước nạp đọc được mọi phiên bản bảng còn nhận, và không gì chặn việc sửa khuôn của phiên bản đã phát hành. 19 trên 33 lượt thu vào main trong 30 ngày tới 15/12 vì thế
kéo theo đường ống.

Vòng này thêm một bộ mẫu dùng chung, test ở hai phía, luật chỉ thêm, và một job CI cho khối thu. Trước khi khoá bảng khuôn, vòng sửa những chỗ bảng đang báo hỏng oan
mà BT3 đã hẹn, và lỗi che tên còn lại của BT3 ở AC-10.

Hàng nền: không con số nào trên màn đổi. Không migration, không ghi DB máy thu, không đổi lịch chạy.

Source input: hàng BT4 của `docs/plan/lo-trinh.json`; ADR-0020 điều 3 và 4.

## Criteria

- AC-1: Given bảng khuôn nhận 21 cặp nguồn × phiên bản, When chạy test bộ mẫu, Then mỗi cặp có mẫu, cả 31 bộ nguồn × phiên bản × loại từng có bản ghi thật đều có bản
  ghi mẫu, mọi bản thu dựng từ mẫu qua lệnh kiểm với kết quả ĐẠT; thêm một phiên bản vào bảng mà chưa có mẫu thì đỏ và gọi tên cặp ấy.
- AC-2: Given kho này công khai, When soát bộ mẫu, Then 0 tên nguồn thật; mọi giá trị, cả chữ lẫn số ở mọi độ dài, thuộc bộ dạng giả hoặc thuộc tập giá trị đóng khai cho đúng đường ấy;
  ở máy thu, 19 cặp có bản thật được so với bản thật và 2 cặp chưa có bản thật được gọi tên, 0 giá trị trùng ngoài tập đóng; không bản mẫu nào lên kho công khai trước khi phép so ấy xanh.
- AC-3: Given mười hai bộ ghi bản thu còn trong kho, When mỗi bộ chạy thật với nguồn giả, Then bản thu qua lệnh kiểm với kết quả ĐẠT; bỏ một trường bắt buộc ở bộ ghi thì test đỏ
  và gọi tên trường.
- AC-4: Given bản thu do từng bộ ghi ấy viết ra, When so với mẫu cùng phiên bản, Then tập trường ở `meta`, tầng một của `payload` và `seller` bằng nhau, các ô bộ thu tự tính bằng giá trị
  vàng; thêm một trường mà giữ số phiên bản, hay đổi cách tính một ô, thì đỏ.
- AC-5: Given 21 cặp mẫu, When bộ nạp thật của từng nguồn chạy trên DB thử dựng từ migration, Then số dòng và các ô ghim bằng giá trị vàng cho cả 21 cặp và dạng tải bù ảnh S03, mỗi cặp ghim ít
  nhất một ô mang nghĩa (giá, diện tích, trạng thái, chữ bài); cặp nào bộ nạp đọc sai một trường hay đổi đơn vị một ô thì đỏ và gọi tên cặp ấy; bộ nạp có danh sách phiên bản mà thôi nhận
  một phiên bản thì cũng đỏ (S02 không có danh sách ấy: thay bằng bỏ đọc một loại bản ghi).
- AC-6: Given bảng khuôn, bộ mẫu, giá trị vàng của phía thu và của phía nạp ở nhánh gốc, When một nhánh đổi một cặp đã có, Then lệnh luật chỉ thêm đỏ và gọi tên cặp, loại, trường, cho bảy kiểu
  đổi: bỏ phiên bản, bỏ loại bản ghi, bỏ trường bắt buộc, thêm trường bắt buộc, đổi hay nới kiểu, đổi tập giá trị, đổi hoặc bỏ một ô của mẫu hay của giá trị vàng ở một trong hai phía; thêm
  nguồn, thêm phiên bản, ghim thêm ô thì xanh; sửa khai sai chỉ qua khi có dòng ghi đúng khoá, giá trị cũ, giá trị mới, lý do, bằng chứng, và dòng ấy không phủ khoá khác; không đọc được nhánh
  gốc thì không được xanh.
- AC-7: Given các chỗ bảng khuôn báo hỏng oan mà BT3 đã ghi và bản quỹ căn S09 ngày 23/12, When sửa bảng, Then trên trọn kho thật tới hết ngày 24/12 không bản thu nào bị báo hỏng, tin S03 thiếu người gửi
  và trang quỹ căn S09 lấy hỏng có ghi lỗi được ĐẠT, trang quỹ căn trống mà không ghi lỗi vẫn HỎNG; ở các cặp đã có trước vòng, bảng khác lúc trước vòng đúng ở các dòng của `sua-khai-sai.json`,
  không khoá nào khác; văn bản `DATA-CONTRACT.md` nói đúng như bảng ở ba loại bản ghi S09.
- AC-8: Given một bản thu mang tên dạng `sNN-…` không có trong bảng, When tệp mô tả của nó không đọc được, Then lệnh kiểm và lệnh kiểm kho không in tên ấy; tên các khoá hợp lệ như
  `s16-thuoc-tinh` vẫn hiện nguyên.
- AC-9: Given một PR, When CI chạy, Then job `collector` mới chạy kiểm kiểu, trọn bộ test khối thu và luật chỉ thêm, job `pipeline` chạy test phía nạp; trên CI thật, bộ ghi hỏng và khuôn cũ bị sửa làm
  đỏ job `collector`, bộ nạp hỏng làm đỏ job `pipeline`; sửa bảng khuôn thì suite pipeline chạy lại; bảng sáu số của nền ghi số 5 là «có».
- AC-10: Given vòng gộp vào main, When bộ thu và bộ nạp chạy theo lịch, Then hành vi như trước trừ hai ô đã khai: `source` trong bản ghi S16 và kiểu mã tin của bộ bù số S06; không lượt thu, lượt nạp
  hay lịch nào gọi lệnh kiểm; test không ghi gì vào kho bản thu thật hay DB máy thu.

## Coverage

- Trục, đếm từ bảng khuôn và kho bản thu ngày 25/12 (design §3):
  - Nguồn × phiên bản: 21 cặp (AC-1, AC-5). Thước đủ: `HOP_DONG.nguon[*].schemaVersions` của BT3.
  - Loại bản ghi: 31 bộ có bản ghi thật (AC-1). Thước đủ: đếm trên kho thật, nguồn trên 60 bản lấy mẫu 60 bản rải đều.
  - Bộ ghi: mười hai (AC-3, AC-4). Thước đủ: mọi chỗ tạo bản thu trong `collector/src` và `pipeline/`, trừ `s03-ho-so` và bộ tải bù một lần.
  - Kiểu đổi: cấu trúc, bộ thu lệch, bộ nạp lệch, mẫu lệch (AC-4, AC-5, AC-6). Thước đủ: ADR-0020 điều 3 và định nghĩa «thêm trường phải tăng phiên bản» của AGENTS.md.
- Bảng nguồn × phiên bản × người đọc phía sau ở design §3; ô bỏ ghi «ngoài phạm vi, vì».

## Đường đo

- Thước: hợp đồng thu có bản máy kiểm và test ở cả hai phía · số từ: `node scripts/ranh-gioi/sau-so.mjs`, dòng số 5, hôm nay «chưa có» · bảo đảm bởi: AC-9
- Thước: hai bộ test xanh trên CI với mẫu của từng phiên bản còn hợp lệ, từ 0 lên 21 trên 21 cặp · số từ: dòng cuối của test bộ mẫu và test phía nạp trên CI · bảo đảm bởi: AC-1, AC-5
- Thước: ca sửa nghĩa trường cũ và ca bỏ trường bắt buộc đều đỏ · số từ: ba lượt CI thử có lỗi cấy sẵn · bảo đảm bởi: AC-6, AC-9
- Thước theo dõi, không phải điều kiện: lượt thu kéo theo đường ống, 19 trên 33 trong 30 ngày tới 15/12 · số từ: đếm lại trên lịch sử main sau 30 ngày · bảo đảm bởi: đã có sẵn, cách đếm của khảo sát 15/12

## Out of scope

- Gắn lệnh kiểm vào lượt thu, lượt nạp hay một lịch: bản thu thô không được mất vì một phép kiểm.
- Kiểm bản thu thật mới về mỗi ngày: BT21 làm (PR 871).
- Gom 62 chỗ so số phiên bản về một nơi: BT17. Dời bốn bộ ghi S06 sang khối thu: BT13.
- Đòi thêm trường ở S10 phiên bản 8 và S09 phiên bản 15 (Ngoài-8 của BT3): bảng cũ đã khoá, trường mới đi cùng phiên bản mới.
- Nguồn ngoài bảng khuôn: S04, S05, S07, S11, S17, thư mục đời trước của S09 và S16, hồ sơ người bán S03.
- Bộ thu danh bạ S09 phiên bản 15 và căn cao tầng: mã thu không nằm trong kho này, chỉ phủ phía nạp.

## Notes

- Phần `collector/**`, bốn bộ ghi S06 trong `pipeline/` và `DATA-CONTRACT.md` thuộc làn thu, giao qua LL. Phần còn lại phiên này làm. Bảng phân làn ở design §5.
- Bảng khuôn không thấy việc đổi nghĩa mà giữ kiểu (vd đồng thành triệu đồng); việc ấy do giá trị vàng ở hai phía bắt, nên chỉ bắt được ở ô đã ghim.
- Bộ mẫu là một hai bản ghi mỗi loại, dựng từ cấu trúc bản thật; không thay được bản thu thật.
- Giá trị vàng phía thu ở `collector/contract/mau/`, phía nạp ở `pipeline/lib/hop-dong-thu/vang/`. Luật chỉ thêm so cả hai.
- Chính PR này là lần đầu có bộ mẫu, nên luật chỉ thêm ở PR này chỉ so bảng khuôn. Mẫu và giá trị vàng được khoá từ PR sau.
- Bốn bản thu S02 phiên bản 1 ngày 18/10 nằm ngoài khuôn đã khai ở BT3: lệnh kiểm trả BỎ QUA, không phải HỎNG. Dòng này trước 27/12 ghi «hai bản», và lời khai
  của E10 còn chữ ấy; số E10 in ở cả ba lượt chấm là bốn. Cùng kiểu có tám bản bài thử S03 phiên bản 1 ngày 18–19/10.
- Ai thêm một dòng vào `sua-khai-sai.json` thì qua được luật chỉ thêm. Dòng ấy hiện trên PR, người soát là lớp chặn cuối.
- Hồ sơ BT3 không nằm trong PR của vòng này nên không bị coi là cũ; lần ghim lại kế tiếp của nó sẽ đo trên bảng khuôn mới.
- Đường nền hạ tầng chưa chạy: nó chạm DB dùng chung, còn vòng này chưa giữ khoá máy.
- Known limits, giám sát phán 26/12: năm tệp của hồ sơ này (hợp đồng và bốn script đo, 15 phiên bản đã đẩy) có định danh kỹ thuật mang tên nguồn: tên tệp mã,
  tên bảng, một mã nội bộ. Mọi chữ ấy đã có sẵn ở `main`; để chung đợt dọn tên nguồn của kho, không viết lại lịch sử. Bộ mẫu và khuôn: 0 chỗ.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-27:
  - Ngoài-1: Tài liệu giao ước dữ liệu tả nhầm kênh số người bán của S06; người viết bộ thu hay bộ nạp theo nó có thể làm sai.
  - Ngoài-2: Trang quỹ căn S09 phiên bản 16 ghi sai kiểu hai trường phụ (đường gọi, mã trả lời) vẫn được lệnh kiểm báo đạt.
  - Ngoài-3: Tên nhánh hay tên tệp mẫu có dấu nháy đơn làm hỏng lệnh khoá phiên bản cũ, xấu nhất là chạy lệnh ngoài ý muốn trên máy kiểm.
  - Ngoài-4: Bản thu có trang lấy hỏng thì dòng tổng kết của lệnh kiểm in tỉ số vô lý như «đạt 2/1»; kết luận vẫn đúng.
  - Ngoài-5: Cùng điểm với Ngoài-2, do một bước soát khác báo.
  - Ngoài-6: Cùng điểm với Ngoài-1, do một bước soát khác báo.
  - Ngoài-7: Cùng điểm với Ngoài-4; thêm: bản ghi hỏng có thể không được tính vào tổng.
  - Ngoài-8: Cùng điểm với Ngoài-3, do một bước soát khác báo.
  - Ngoài-9: Phép đo CI đọc bốn lượt chạy cũ và không so với mã đang chấm, nên không chứng gì cho mã sửa sau này.
  - Ngoài-10: Phép dò chỗ ghi bản thu có thể sót vài kiểu viết; đang sót một công cụ tải bù S03 chạy một lần.
  - Ngoài-11: Test của sáu bộ thu tự gõ số phiên bản, nên bộ thu khai sai phiên bản thì lỗi chỉ lộ khi chạy thật.
  - Ngoài-12: Phép đọc kho bản thu thật coi bản bị bỏ qua là không lỗi; cả một loại bị bỏ qua vẫn xanh.
  - Ngoài-13: Phép đo CI nhận ra lỗi cấy bằng chữ vốn có cả khi chạy tốt, nên lỗi khác làm đỏ cũng được tính là bắt đúng.
  - Ngoài-14: Cùng điểm với Ngoài-9, do một bước soát khác báo.
  - Ngoài-15: Cùng điểm với Ngoài-11; thêm: thống kê lượt thu cũng do test tự điền.
  - Ngoài-16: Cùng điểm với Ngoài-10, do một bước soát khác báo.
  - Ngoài-17: Hai ô mẫu (S09 phiên bản 15 và tải bù ảnh S03) không test nào đọc, nên cách tính chúng đổi cũng không ai báo.
  - Ngoài-18: Phép soát «test không đụng dữ liệu thật» chưa được chứng là bắt được vi phạm.
  - Ngoài-19: Phần che tên ở lệnh kiểm một bản thu chưa có phép thử làm nó đỏ; phần ấy bị gỡ thì có thể không ai báo.
- Các số «Ngoài-1» tới «Ngoài-11» có nhãn «máy định tuyến 2026-12-26» dưới đây là số của lượt chấm 2. Lượt chấm 3 (27/12) đánh số lại từ 1 tới 19 trong
  `review-findings.md`; thẻ ký và câu ký dùng số của lượt 3. Ngoài-7 của lượt 2 (E11 vẫn xanh trên mã che cũ) đã sửa trước lượt 3.
- Ngoài-1 (máy định tuyến 2026-12-26, đề xuất S4 known-limits): Tài liệu giao ước dữ liệu mô tả nhầm kênh số người bán của một nguồn: nói kênh này bắt buộc các thông tin vốn thuộc kênh tin rao. Người làm bộ thu hay bộ nạp đọc theo có thể làm sai. — `collector/docs/DATA-CONTRACT.md`
- Ngoài-2 (máy định tuyến 2026-12-26, đề xuất S4 known-limits): Nếu tên nhánh gốc hoặc tên tệp mẫu có dấu nháy đơn, phép kiểm chống sửa khuôn cũ sẽ đọc sai tên và trong trường hợp xấu có thể chạy lệnh ngoài ý muốn trên máy chạy kiểm. — `collector/contract/luat/chi-them.mjs`
- Ngoài-3 (máy định tuyến 2026-12-26, đề xuất S4 known-limits): Khi bản thu có trang lấy hỏng, dòng tổng kết của lệnh kiểm in tỉ số vô lý, ví dụ đạt 2 trên 1, khiến người vận hành khó tin hoặc hiểu nhầm số bản ghi hỏng. — `collector/contract/kiem.mjs`
- Ngoài-4 (máy định tuyến 2026-12-26, đề xuất S4 known-limits): Với trang quỹ căn của một nguồn, nếu bộ thu ghi sai dạng hai thông tin phụ về đường gọi và mã trả lời, lệnh kiểm vẫn báo đạt, dù tài liệu nói dạng của chúng được giữ. — `collector/contract/kiem.mjs`
- Ngoài-5 (máy định tuyến 2026-12-26, đề xuất S4 known-limits): Số bản ghi đạt trên tổng mà lệnh kiểm in ra bị sai khi có trang lấy hỏng, và bản ghi hỏng có thể không được tính vào tổng. — `collector/contract/kiem.mjs`
- Ngoài-6 (máy định tuyến 2026-12-26, đề xuất S4 known-limits): Sau này nếu quy trình kiểm tự động hay bộ thu thay đổi, phép nghiệm thu vẫn báo xanh nhờ kết quả chạy thử cũ, nên không còn chứng được gì cho mã mới. — `_acceptance/test-hop-dong-hai-phia/rang/ci-that.mjs`
- Ngoài-8 (máy định tuyến 2026-12-26, đề xuất S4 known-limits): Phép nghiệm thu cho lượt chạy thử cấy lỗi bộ thu chỉ tìm vài chữ vốn có cả khi chạy tốt, nên một lỗi khác làm đỏ cũng được tính là đã bắt đúng lỗi. — `_acceptance/test-hop-dong-hai-phia/rang/ci-that.mjs`
- Ngoài-9 (máy định tuyến 2026-12-26, đề xuất S4 known-limits): Với sáu bộ thu, phép thử tự điền số phiên bản và thống kê lượt thu, nên nếu bộ thu ghi sai hai thứ này thì phép thử vẫn đạt và lỗi chỉ lộ khi chạy thật. — `collector/src/test/hop-dong-ben-thu.test.ts`
- Ngoài-10 (máy định tuyến 2026-12-26, đề xuất S4 known-limits): Phép dò tìm bộ thu chưa có thử nghiệm có thể bỏ sót bộ thu mới viết theo một số kiểu, khiến bộ thu đó chạy mà không ai kiểm bản ghi của nó. — `_acceptance/test-hop-dong-hai-phia/rang/bo-ghi.mjs`
- Ngoài-11 (máy định tuyến 2026-12-26, đề xuất S4 known-limits): Phép nghiệm thu đọc lại bốn lượt chạy thử cố định, nên nếu quy trình kiểm tự động bị sửa hỏng sau này thì chạy lại vẫn báo xanh. — `_acceptance/test-hop-dong-hai-phia/rang/ci-that.mjs`
