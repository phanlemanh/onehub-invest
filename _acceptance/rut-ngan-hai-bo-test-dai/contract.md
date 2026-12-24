---
schema_version: 1
feature: Hai bộ test dài chạy dưới một nửa giờ cũ mà vẫn bắt đủ các lỗi đang bắt
slug: rut-ngan-hai-bo-test-dai
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: approved
approved_by: Mạnh
approved_at: 2026-12-24
design_doc: docs/superpowers/specs/2026-12-24-rut-ngan-hai-bo-test-dai-design.md
---

# Acceptance Contract: rut-ngan-hai-bo-test-dai

## Context

Hàng HT83 (giám sát giao 24/12). Hai bộ test đọc lại cả kho hơn 500 nghìn bài S03 nhiều lần nên mọi lượt chấm trên M5 đều chờ chúng. Kho thêm khoảng 10 nghìn bài
mỗi ngày nên giờ chạy tăng theo. HT78 đã nới trần giờ; hàng này chữa gốc.

Source input: lời giao của phiên giám sát 24/12 và `docs/plan/lo-trinh.json` hàng HT83. Hàng nền, miễn số trên màn.

- «Lượt nạp» là một lần chạy đủ ba bước nạp S03, S05, S06 trong giao dịch sẽ được hoàn lại.
- «Lượt nền» là lượt nạp trên dữ liệu thật trước khi thả tin mồi. «Chiều» là một cách chạy của thước KDM: thường, không sửa, mở lọc.
- «Tập bài» là phần kho bài một ca đọc: mọi bài thử đang có trong kho, 2.000 bài thật của mỗi kênh, và bài mồi của ca.
- «Tập S06» là phần tin S06 mà lượt đo nạp lại: mọi tin ở khu vực trùng tên với một phường mồi, cùng 5.000 tin rải đều.

## Criteria

- **AC-1** (một lượt nền cho ba chiều) When chạy KDM-AC-3, Then cả ca gọi một lượt con; lượt ấy nạp đủ cả kho đúng một lần ở lượt nền; chiều thường nạp lại cả kho S03, S05 và tập S06. Ba
  chiều ra đúng kết luận cũ: thường đạt; không sửa đỏ, nêu đủ sáu tin mồi và ba dòng «2 tin mồi → 0 về phường cũ»; mở lọc đỏ và nêu đúng các tin mồi mà bản cũ nêu.
- **AC-2** (ba chiều không lẫn nhau) Then ba chiều bắt đầu từ cùng trạng thái sau lượt nền: cùng sáu tin mồi, cùng số tin thật trỏ khu vực không hợp lệ, cùng băm khu vực và tin. Given
  bản sao bỏ bước lùi về mốc giữa hai chiều, Then ca đỏ và nêu chiều bị lẫn. Sau lượt, sáu bảng băm bằng lúc đầu.
- **AC-3** (test-posts chỉ đọc tập bài) Then sáu ca AC-2, AC-4, AC-5, AC-6, AC-8, AC-9 đọc tập bài và không đọc bảng bài thật sau khi dựng xong tập; tập bài chứa mọi bài thử đang có trong
  kho, so theo mã bài giữa bộ nhận dấu và câu SQL trên cả kho; bảng bài thật không bị ca nào ghi. Tin ngoài tập nghỉ trước lượt nạp để lại cùng trạng thái như khi bộ nạp tự cho nghỉ.
- **AC-4** (vẫn bắt được lỗi cũ) Given mười một bản mã hỏng viết trước ở `rang/ma-tran.json`, When chạy test cũ và test mới, Then đủ 16 ô phải đỏ thì đỏ ở cả hai bản, đúng ca, cùng câu báo; mã
  lành thì cả hai xanh.
- **AC-5** (không mất ca, không mất điều kiểm) Then tập tên ca trước và sau của hai tệp bằng nhau; mọi câu kiểm của bản cũ còn nguyên chữ ở đúng ca ấy, không trừ câu nào; mỗi ca chạy thật ít nhất
  bằng số câu kiểm bản cũ chạy; không ca nào thêm vào danh sách bỏ qua.
- **AC-6** (nhanh hơn) When đo bản cũ và bản mới trên M5, trên cùng một bản chép DB, Then KDM-AC-3 dưới một nửa giờ cũ, và AC-2, AC-4, AC-5, AC-6, AC-8, AC-9 của test-posts mỗi ca dưới một nửa giờ
  cũ; cả tệp KDM bản mới xong dưới 45 phút, là trần đang bọc nó ở hồ sơ `do-san-sl1-kdm`.
- **AC-7** (ca treo không giữ chỗ) Given một trong sáu ca treo, dù ở một câu dài hay ở nghìn câu ngắn, When hết trần của ca, Then ca đỏ, giao dịch bị cắt ở máy chủ DB và hoàn lại, và ca kế lấy được khoá
  trong vòng 10 giây.
- **AC-8** (đường cũ giữ nguyên) Then `--thu`, `--thu --pha bo-099`, ba dạng `--phan-xu` và lệnh chỉ đọc của thước KDM cho cùng mã thoát, cùng dòng kết luận và cùng số đếm như bản cũ; `--pha khong-sua`
  và `--pha mo-loc` gọi lẻ thì thoát 2, chỉ sang `--ba-chieu`; phép kiểm «không ghi DB chung» của `do-san-sl1-kdm` vẫn xanh; trần giờ theo đúng luật của HT78.

## Đường đo

- Ngưỡng của ô: «KDM-AC-3 dưới một nửa giờ cũ, mỗi ca nặng của test-posts dưới một nửa giờ cũ» — số giây trước, sau do E6 in, đo trong một lượt trên cùng bản chép DB (AC-6).
- Ngưỡng của ô: «mỗi điều ca đang kiểm vẫn còn và chiều đỏ cũ vẫn đỏ» — E5 so câu kiểm (AC-5), E4 cấy mười một bản mã hỏng (AC-4).
- Timebox của ô: hai ngày tính từ giờ ghi ở `approved_at`; giám sát xét khi hết hạn.
- Sau khi gộp: giờ của hai bộ đọc ở nhật ký lượt `pipeline_that` và lượt chấm kế trên M5. Hôm nay sáu ca của test-posts cộng lại khoảng 67 phút, cả tệp KDM khoảng 90 phút.

## Out of scope

- HT5-AC-3 của tệp KDM (khoảng 15 phút): ca này cần một bộ phân xử khác ngay từ lượt nền nên không dùng chung được. HT5-AC-2 chỉ mất một phút.
- Ca SLT-DC đối chiếu và hai ca DO1 (cũng dài): hồ sơ khác, chưa đo ở đây.
- Hạ các trần giờ mà HT78 vừa nới. Chờ có vài tuần số đo mới rồi mới hạ.
- Làm lượt nạp thật chạy nhanh hơn. Vòng này chỉ đổi cách test gọi nó.

## Coverage

- Trục ca: 7 ca chạm DB của test-posts và 4 ca chạm DB của tệp KDM (KDM-AC-3 đổi; HT5-AC-2, HT5-AC-3, KDM-PX1 giữ nguyên) [thước CE: bảng «ca cần bài nào» ở design §3] — AC-1, AC-3, AC-5, AC-8.
- Trục lỗi: mười một bản mã hỏng, mỗi ca chạm DB ít nhất một [thước CE: `rang/ma-tran.json`; danh sách do máy chọn, không phải mọi lỗi có thể có] — AC-2, AC-4.
- Trục kết cục: xanh · đỏ do mã · treo ở một câu · treo ở nhiều câu ngắn [thước CE: bốn kết cục của `node:test` với một giao dịch] — AC-4, AC-7.

## Notes

- **Ba điều mất đi.** (1) Sáu ca của test-posts trước đây vô tình nạp cả kho, nên một bài có chữ lạ làm bộ nạp chết, hay một lỗi chỉ lộ khi dữ liệu lớn, thì chúng cũng đỏ. (2) Chiều thường và chiều
  mở lọc của KDM không còn nạp lại toàn bộ 225 nghìn tin S06 sau khi thả mồi. (3) Lưới 5.000 tin rải đều là 2,2% của S06: lỗi chạm 30 tin thì có khoảng 49% cơ hội lộ, chạm 135 tin thì khoảng 95%.
- Phần còn canh trên cả kho: lượt nền của KDM-AC-3 (S03, S05, S06), chiều thường (S03, S05), SLT-DC (S03), và job nạp chạy mỗi 15 phút sau khi mã đã gộp.
- Vòng này đổi cách chạy hai phép đo đã ký nên cần Mạnh duyệt, như HT78 (23/12) và HT72 (22/12).
- Lượt đo lấy bằng chứng chạy một lần, khoảng sáu giờ trên một khe M5: ba giờ đo giờ chạy lần lượt, ba giờ cho phép cấy chạy ba làn. Bảng giờ ở design §9.
- Bằng chứng ấy ghim băm hai tệp test, thước, hàm dựng tập, lược đồ riêng, bốn bộ nạp và chấm giá, mọi tệp bị cấy hỏng. Tệp khác mà bộ nạp gọi tới, và SQL trong DB, đổi thì phép đo không tự đỏ; bản mới của test vẫn
  chạy thật ở mỗi lượt `pipeline_that`, nên lỗi thật vẫn lộ ở đó.
