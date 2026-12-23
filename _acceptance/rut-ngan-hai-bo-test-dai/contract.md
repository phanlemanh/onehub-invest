---
schema_version: 1
feature: Hai bộ test dài chạy dưới một nửa giờ cũ mà vẫn bắt đủ các lỗi đang bắt
slug: rut-ngan-hai-bo-test-dai
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: draft
approved_by:
approved_at:
design_doc: docs/superpowers/specs/2026-12-24-rut-ngan-hai-bo-test-dai-design.md
---

# Acceptance Contract: rut-ngan-hai-bo-test-dai

## Context

Hàng HT83 (giám sát giao 24/12). Hai bộ test đọc lại cả kho hơn 500 nghìn bài S03 nhiều lần nên mọi lượt chấm trên M5 đều chờ chúng. Kho thêm khoảng 10 nghìn bài
mỗi ngày nên giờ chạy tăng theo. HT78 đã nới trần giờ; hàng này chữa gốc.

Source input: lời giao của phiên giám sát 24/12 và `docs/plan/lo-trinh.json` hàng HT83. Hàng nền, miễn số trên màn.

- «Lượt nạp» là một lần chạy đủ ba bước nạp S03, S05, S06 trong giao dịch sẽ được hoàn lại.
- «Lượt nền» là lượt nạp trên dữ liệu thật trước khi thả tin mồi. «Chiều» là một cách chạy của thước KDM: thường, không sửa, mở lọc.
- «Tập bài» là phần kho bài một ca đọc: mọi bài thử đang có trong kho, 2.000 bài thật, và bài mồi của ca.

## Criteria

- **AC-1** (một lượt nền cho ba chiều) When chạy KDM-AC-3, Then cả ca gọi một lượt con, lượt ấy chạy đúng một lượt nền; ba chiều ra đúng kết luận cũ: thường đạt; không sửa đỏ, nêu
  đủ sáu tin mồi và ba dòng «2 tin mồi → 0 về phường cũ»; mở lọc đỏ và nêu tên ít nhất một tin mồi.
- **AC-2** (ba chiều không lẫn nhau) Then ba chiều bắt đầu từ cùng trạng thái sau lượt nền: cùng sáu tin mồi, cùng số tin thật trỏ khu vực không hợp lệ, cùng băm khu vực và tin. Given
  bản sao bỏ bước hoàn lại giữa hai chiều, Then ca đỏ và nêu chiều bị lẫn. Sau lượt, sáu bảng băm bằng lúc đầu.
- **AC-3** (test-posts chỉ đọc tập bài cần) Then bảy ca chạm DB của test-posts đọc tập bài, không đọc cả kho; tập bài chứa mọi bài thử đang có trong kho (đếm bằng hai cách, bằng nhau);
  bảng bài thật của kho không bị ca nào ghi.
- **AC-4** (vẫn bắt được lỗi cũ) Given mười bản mã hỏng viết trước, mỗi nhóm ca ít nhất một, When chạy bản test cũ và bản test mới, Then bản nào cũ đỏ thì mới đỏ, ở đúng ca ấy, với cùng câu
  báo; mã lành thì cả hai xanh.
- **AC-5** (không mất ca, không mất điều kiểm) Then tập tên ca trước và sau của hai tệp bằng nhau; mỗi câu kiểm của bản cũ còn nguyên chữ ở bản mới, trừ các câu gọi tên trong bảng viết trước kèm
  câu thay thế; không ca nào thêm vào danh sách bỏ qua.
- **AC-6** (nhanh hơn) When đo bản cũ và bản mới trên M5, trên cùng một bản chép DB, Then KDM-AC-3 dưới một nửa giờ cũ, và AC-2, AC-4, AC-5, AC-6, AC-8, AC-9 của test-posts mỗi ca dưới một nửa giờ
  cũ; cả tệp KDM xong dưới 36 phút, bằng 80% trần 45 phút đang bọc nó ở hồ sơ `do-san-sl1-kdm`.
- **AC-7** (ca treo không giữ chỗ) Given một câu truy vấn của test-posts không bao giờ xong, When hết trần của ca, Then ca đỏ, câu ấy bị cắt ở máy chủ DB, giao dịch được hoàn lại, và ca kế lấy được
  khoá trong vòng 10 giây.
- **AC-8** (đường cũ giữ nguyên) Then `--thu`, `--thu --pha …`, `--phan-xu` và lệnh chỉ đọc của thước KDM cho cùng mã thoát và cùng dòng kết luận như bản cũ; phép kiểm «không ghi DB chung» của
  `do-san-sl1-kdm` vẫn xanh; trần giờ của HT78 không đổi.

## Out of scope

- HT5-AC-2 và HT5-AC-3 của tệp KDM: mỗi ca cần bộ phân xử khác nhau từ đầu lượt nên không dùng chung lượt nền được.
- Ca SLT-DC đối chiếu và hai ca DO1 (cũng dài): hồ sơ khác, chưa đo ở đây.
- Hạ các trần giờ mà HT78 vừa nới. Chờ có vài tuần số đo mới rồi mới hạ.
- Làm lượt nạp thật chạy nhanh hơn. Vòng này chỉ đổi cách test gọi nó.

## Coverage

- Trục ca: 7 ca chạm DB của test-posts và 3 ca chạm DB của tệp KDM [thước CE: bảng «ca cần bài nào» ở design §3] — AC-1, AC-3, AC-5.
- Trục lỗi: mười bản mã hỏng, mỗi nhóm ca ít nhất một [thước CE: bảng cấy ở design §5] — AC-2, AC-4.
- Trục kết cục: xanh · đỏ do mã · treo quá trần [CE chưa kiểm chứng] — AC-4, AC-7.

## Notes

- Bớt một điều có thật: sáu ca của test-posts trước đây vô tình chạy lượt nạp trên cả kho, nên một bài thật có chữ lạ làm lượt nạp chết thì chúng cũng đỏ. Sau vòng này điều ấy còn được bắt ở lượt
  nền và lượt đo của KDM-AC-3, ở SLT-DC, và ở chính job nạp chạy mỗi 15 phút.
