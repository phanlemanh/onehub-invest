---
schema_version: 1
feature: Người vận hành mở /ops/collections trên máy chủ và thấy kênh S03 đứt kèm «đứt từ <giờ>» theo bản tin máy thu, có mục trong «Cần chú ý»; bản tin cũ hay thiếu thì không bao giờ tô xanh hay ghi «Mọi thứ ổn»
slug: ops-cloud-hien-s03
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [ui]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-21
design_doc: docs/superpowers/specs/2026-12-21-ops-cloud-hien-s03-design.md
lo_trinh_ma: VH3
---

# Acceptance Contract: ops-cloud-hien-s03

## Context

Hàng VH3 (`docs/plan/lo-trinh.json`). Cổng Đáng: Mạnh duyệt «build» trong thẻ khởi tạo đợt `msd-nam-vong` (20/12, `opportunity.md`).
Sự cố 13–14/11: kênh S03 đứt 34 giờ, bản tin máy thu đã mang trạng thái kênh mà trang Thu thập trên máy chủ không hiện. Vòng này cho
trang ấy đọc khoá `health` có sẵn của bản tin. Không sửa bên ghi, không migration.

Hai vùng dùng trong tiêu chí: **khung ống** = khung «Ống S03»; **danh sách** = khung «Cần chú ý». «Xanh» = badge `success-light` hay
màu `bg-success`. Mọi bản tin do `push-ops-facts` thật dựng từ nhật ký cổng tạm rồi đi qua route ingest thật.

Source input: docs/plan/lo-trinh.json VH3; docs/ops/de-xuat-van-hanh-on-dinh-1411.md §5 D4

## Criteria

- AC-1 (cross-layer): Given nhật ký cổng có nhịp nối, rồi chuỗi nhịp đứt bắt đầu lúc T0 kéo dài 45 phút, và một chuỗi khác kéo dài 34 giờ, When
  máy thu đẩy bản tin rồi mở `/ops/collections` trên máy chủ, Then ở cả hai ca khung ống có nhãn «Kênh đứt» và Alert «Kênh S03 … đứt từ
  <T0 giờ VN>»; danh sách có mục kênh S03 nhãn «Đứt», ghi «đứt từ <T0>» và «đăng nhập lại ở cổng Ops trên máy thu», đứng trên mọi mục
  trễ; khung ống không có gì xanh.
- AC-2: Given nhật ký có một chuỗi đứt đã qua rồi nhịp cuối báo nối, 5 phút trước lúc đẩy, When mở trang, Then khung ống có nhãn «Kênh kết nối»
  xanh và giờ của nhịp cuối; không có chữ «đứt từ» ở đâu trên trang; danh sách không có mục nào về kênh S03.
- AC-3: Given nhịp cuối báo nối nhưng cách lúc đo 21 phút (và ca biên 20 phút), When mở trang, Then ca 21 phút: khung ống không xanh, có
  nhãn và Alert «Dò trễ», danh sách có mục «Dò kênh S03 trễ»; ca 20 phút: như AC-2. Bản tin 44 phút tuổi với nhịp cách lúc đo 5 phút
  không bị báo dò trễ.
- AC-4: Given bản tin của AC-1 và của AC-2 lùi 46 phút, When mở trang, Then đúng một Alert «Máy thu không đẩy số từ …»; khung ống giữ chữ
  «Kênh đứt» kèm giờ đứt, hoặc «Kênh kết nối», nhưng cả hai vùng không có gì xanh; danh sách không ghi «Mọi thứ ổn».
- AC-5: Given mười bản tin hỏng — (1) không có bản tin · (2) thiếu `health` · (3) `health` là chuỗi · (4) `connected` là null · (5) `connected`
  là chuỗi "true" · (6, 7, 8) nối mà tuổi nhịp vắng, null, là chuỗi "5" · (9, 10) đứt mà `downSince` vắng, không đọc được —, When mở trang,
  Then trang dựng được cả mười ca; ca 1–8 khung ống ghi «Chưa có tín hiệu sống» viền xám, không xanh, không ca nào ghi «Mọi thứ ổn»; ca
  9–10 ghi «Kênh đứt», không có «đứt từ», không có «Invalid».
- AC-6: Given bản tin tươi, When danh sách không có việc nào, Then «Mọi thứ ổn» chỉ hiện nếu mọi đầu vào đo được và còn tươi. Gỡ hay
  làm cũ từng đầu vào một — khối nguồn, khối khoá an toàn, một lớp «chưa kiểm được», khối nhóm S03, `health`, một trong hai cảnh báo 24
  giờ của ống S03 đang bật — thì danh sách ghi «Chưa kết luận được» và nêu đúng tên phần ấy. Khi có việc, danh sách gồm đủ nguồn trễ,
  lớp hỏng, lượt máy tự trả lời và nhóm im của cùng bản tin, nặng nhất trước, và đầu khung vẫn nêu đúng tên phần chưa đo được.
- AC-7: Given bản tin mang cảnh báo im lặng hay lệch danh sách của ống S03 trong 24 giờ qua, When mở trang, Then khung ống có dòng chữ thường
  nói trong 24 giờ qua có cảnh báo ấy và trạng thái hiện tại xem ở máy thu; cảnh báo không thành mục «Cần chú ý» hay nhãn màu. Alert «Phần
  còn lại của trang chưa có số trên máy chủ» không còn liệt «Cần chú ý» và «ống S03» khi có bản tin; không có bản tin thì danh sách không
  dựng và Alert liệt «Cần chú ý».
- AC-8: Given trang máy thu với năm trạng thái kênh (nối, đứt, dò trễ, chưa có nhịp, có cảnh báo im lặng và lệch), When dựng bằng mã
  trước vòng và mã của vòng trên cùng dữ liệu, Then HTML của trang giống hệt từng ký tự.
- AC-9: Given trang trên máy chủ ở năm trạng thái ST-vh3-dut, -noi, -do-tre, -cu, -thieu, When nhìn ở 1280 px sáng, tối và 390 px, Then chữ
  khớp bảng trạng thái của đặc tả, mục kênh đứt nhìn thấy trong «Cần chú ý» ngay dưới hàng ô số, không chữ đè, không cuộn ngang trang.

## Coverage

- Trục trạng thái kênh: nối (AC-2) · đứt (AC-1) · không đọc được (AC-5) [thước CE: khoá `connected` của `parseLog`, `pipeline/lib/ops-flow.mjs`; nhật ký thật 20/10–21/12 có 5.533 nhịp nối, 336 nhịp đứt]
- Trục tuổi bản tin: không có (AC-5, AC-7) · tươi (AC-1, AC-2, AC-6) · 44 phút (AC-3) · quá 45 phút (AC-4) [thước CE: ADR-0014 §Ngưỡng trễ]
- Trục tuổi nhịp lúc đo: tới 20 phút (AC-2, AC-3) · quá 20 phút (AC-3) · vắng, null, sai kiểu (AC-5) [thước CE: ngưỡng «Dò trễ» của trang máy thu; nhật ký thật có 3 trong 5.868 khoảng quá 20 phút]
- Trục giờ đứt: chuỗi ngắn, chuỗi quá 24 giờ (AC-1) · vắng hay hỏng (AC-5) · còn sót của chuỗi cũ (AC-2) [thước CE: khoá `downSince`, thêm ở VH4]
- Trục đầu vào danh sách: nguồn · khoá an toàn · lượt tự trả lời · nhóm S03 · kênh S03 · hai cảnh báo 24 giờ (AC-6, AC-7), nhân với danh sách rỗng hay có việc (AC-6) [thước CE: tham số của `issuesOf`]
- Trục cổng: máy chủ (AC-1–AC-7, AC-9) · máy thu (AC-8)
- Bỏ: trạng thái kênh trên trang tổng quan `/ops`, API `/api/v1/ops/collections` — xem Out of scope.

## Đường đo

Ngưỡng SỐNG của `opportunity.md`, từng vế:
- «connected=false → «Đứt» và mục attention «Kênh S03 đứt»» → AC-1.
- «connected=true → «Đang nối»» → AC-2, nhãn là «Kênh kết nối» theo Hỏi-1. Ngoại lệ so với ngưỡng gốc: tín hiệu cuối
  quá 20 phút lúc đo thì ghi «Dò trễ», không xanh (AC-3, Hỏi-2).
- «facts cũ 46′ → Alert facts cũ, 0 badge xanh cho S03» → AC-4.
- «thiếu facts → «Chưa có tín hiệu sống»» → AC-5.
- «trang máy thu không đổi» → AC-8.
- Trên dữ liệu thật, sau khi gộp: mở `/ops/collections` trên máy chủ bằng phiên đăng nhập có sẵn, chỉ xem — khung «Ống S03» từ không có
  thành có nhãn trạng thái và giờ nhịp cuối, khớp trang máy thu cùng lúc. Bước này cần lời cho đọc máy chủ; chưa làm trong vòng.

## Out of scope

- Trang máy thu: nhãn vẫn xanh khi bộ dò chết, chưa có «đứt từ» — hàng yêu cầu «trang máy thu không đổi».
- Sửa bên ghi để hai cảnh báo của ống S03 tự hạ khi đã hồi phục, như trang máy thu (`pipeline/lib/ops-flow.mjs`): tách việc riêng.
- Trang tổng quan `/ops` và API `/api/v1/ops/collections` (thuộc vùng luôn hỏi người) không đổi.
- Đẩy cảnh báo ra ngoài (VH1), dead-man (VH4): đã có hàng riêng.

## Notes

- Ca «ON3-AC-4 ba trạng thái» của `app/tests/o-kpi-chi-do-local.test.tsx` khoá danh sách tiêu đề vùng trên máy chủ; vòng này thêm hai
  tiêu đề vào danh sách ấy, như ON5 đã làm. Lời của tiêu chí và bài đo đã ký của ON3 không đổi.
- NK2 nguồn kho (PR 816) sửa cùng ba tệp mã của trang Thu thập; khuyến nghị gộp trước, VH3 viết mã sau.
- HT68 (PR 818) sửa bên ghi của cùng bản tin, không đổi `health`. PR ấy và VH3 không chung tệp mã; `LO-TRINH.html`, `PRODUCT-MAP.md` là tệp sinh.
- Ngoài-1 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Tên các phần «chưa đo được» trên khung «Cần chú ý» không được tự động soát từ ngữ. Sau này có chữ sai từ vựng hay tiếng Anh lọt vào đó thì người vận hành sẽ thấy mà không có gì báo trước. — `app/tests/ops-nhan/visible-strings.ts`
- Ngoài-3 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Phần chứng minh rằng kênh đang nối không bị ghi «đứt từ» yếu hơn lời mô tả. Người dùng hiện không thấy khác gì. — `app/tests/kenh-s03-tren-cloud.test.tsx`
- Ngoài-4 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Bài thử chưa thật sự chứng minh rằng bản tin hỏng tín hiệu kênh thì trang không ghi «Mọi thứ ổn». Nếu sau này lỗi ấy xuất hiện, người vận hành có thể tưởng mọi thứ ổn trong khi không biết kênh ra sao. — `app/tests/kenh-s03-tren-cloud.test.tsx`
- Ngoài-5 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Bài thử không phát hiện được nếu trang kể thừa các phần «chưa đo được» khi chỉ một phần bị thiếu. Người vận hành khi đó có thể đi kiểm nhầm chỗ. — `app/tests/kenh-s03-tren-cloud.test.tsx`
- Ngoài-6 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Trường hợp chỉ có một trong hai cảnh báo (im lặng hoặc lệch danh sách) chưa được thử ở khung «Ống S03». Nếu trang bỏ sót dòng cảnh báo lúc đó, người vận hành sẽ không biết đã có cảnh báo trong 24 giờ qua. — `app/tests/kenh-s03-tren-cloud.test.tsx`
- Ngoài-7 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Tên các phần «chưa đo được» in đầu khung «Cần chú ý» không được tự động soát từ ngữ, dù hồ sơ ghi là đã soát. Chữ sai từ vựng thêm vào sau này sẽ đến thẳng người vận hành. — `app/tests/ops-nhan/visible-strings.ts`
- Ngoài-10 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Bài thử dùng dòng nhật ký tự viết, không giống hẳn dòng máy thu thật ghi ra. Nếu cách ghi nhật ký đổi, trang có thể ngừng báo đúng trạng thái kênh mà bài thử vẫn báo đạt. — `app/tests/kenh-s03-tren-cloud.test.tsx`
- Ngoài-12 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Người vận hành thấy chữ «Dò trễ» và «Chưa kết luận được» mà bảng từ vựng chung chưa giải nghĩa. Bảng ấy còn nói tín hiệu quá hạn nghĩa là kênh đứt, khác với điều trang đang hiện. — `app/src/components/ops/collections/cloud-attention.ts`
- Ngoài-13 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Người dùng không bị ảnh hưởng. Khi máy chạy chậm, bài kiểm tự động có thể báo hỏng oan và phải chạy lại. — `app/tests/kenh-s03-tren-cloud.test.tsx`
- Ngoài-14 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Hiện kênh đang nối không bị hiện giờ đứt cũ. Nhưng bài kiểm không chứng minh được sẽ bắt lỗi đó nếu sau này nó quay lại, dù hồ sơ ghi là bắt được. — `app/tests/kenh-s03-tren-cloud.test.tsx`
- Ngoài-15 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Bài kiểm cho bản tin 44 phút tuổi dùng giờ không giống thật nên khó bắt lỗi báo trễ oan. Một ảnh chụp mẫu cũng hiện giờ tín hiệu cuối muộn hơn giờ máy thu ngừng đẩy số. — `app/tests/kenh-s03-tren-cloud.test.tsx`
- Ngoài-16 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Nếu có nguồn đang chạy mà chưa đặt hạn cập nhật, trang vẫn có thể ghi «Mọi thứ ổn» và «Nguồn trong hạn» dù không ai theo dõi nguồn đó trễ hay không. — `app/src/components/ops/collections/cloud-attention.ts`
- Ngoài-17 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Khi việc đọc số trên máy chủ lỗi thoáng qua, khung Ống S03 có thể ghi 0 tin trong 7 ngày như số thật, khiến người vận hành tưởng ống không nhận được gì. — `app/src/components/ops/collections/pipe-panels.tsx`
- Ngoài-19 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Bài kiểm không chứng minh được rằng bản tin hỏng sẽ không bao giờ khiến trang ghi «Mọi thứ ổn». — `app/tests/kenh-s03-tren-cloud.test.tsx`
- Ngoài-20 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Nếu sau này trang kể thừa các phần chưa đo được và chỉ người vận hành đi kiểm sai chỗ, bài kiểm vẫn báo đạt. — `app/tests/kenh-s03-tren-cloud.test.tsx`
- Ngoài-21 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Trường hợp chỉ có một trong hai cảnh báo 24 giờ chưa được kiểm trên khung Ống S03, nên nếu dòng cảnh báo bị mất hay sai thì không ai được báo. — `app/tests/kenh-s03-tren-cloud.test.tsx`
- Ngoài-22 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Hồ sơ nói bài kiểm bắt được lỗi hiện giờ đứt cũ trên kênh đang nối, nhưng phép kiểm ở mức trang thực ra không bắt đúng lỗi đó. — `app/tests/kenh-s03-tren-cloud.test.tsx`
- Ngoài-24 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Nếu hộp ghi chú «Phần còn lại của trang chưa có số» biến mất, bài kiểm vẫn báo đạt và người xem không còn biết phần nào chưa có số. — `app/tests/kenh-s03-tren-cloud.test.tsx`
- Ngoài-25 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Hiện trang đọc đúng nhật ký thật. Nếu bên ghi đổi cách viết, bài kiểm có thể vẫn báo đạt trong khi trang không còn thấy cảnh báo. — `app/tests/kenh-s03-tren-cloud.test.tsx`
- Known limits — chọn ở Cổng Bằng chứng 2026-12-23:
  - Ngoài-1: tên các phần «chưa đo được» trên khung «Cần chú ý» không nằm trong lượt soát từ ngữ tự động.
  - Ngoài-2: ca thử bản tin 44 phút không bắt được lỗi tính tuổi tín hiệu theo giờ xem; ai sửa sai chỗ ấy thì trang có thể báo «Dò trễ» oan.
  - Ngoài-3: ca thử chưa chứng minh được sẽ bắt lỗi ghi «đứt từ» cho kênh đang nối; còn một phép kiểm khác giữ điều này.
  - Ngoài-4: ca thử chưa chứng minh được bản tin hỏng tín hiệu kênh thì trang không ghi «Mọi thứ ổn».
  - Ngoài-5: ca thử không phát hiện khi trang kể thừa các phần chưa đo được.
  - Ngoài-6: trường hợp chỉ một trong hai cảnh báo 24 giờ bật chưa có ca thử ở khung Ống S03.
  - Ngoài-7: cùng lỗi với Ngoài-1.
  - Ngoài-10: ca thử dùng dòng nhật ký tự viết; bên ghi đổi cách viết thì ca vẫn có thể đạt.
  - Ngoài-12: «Dò trễ» và «Chưa kết luận được» chưa có trong bảng từ vựng, và định nghĩa «Tín hiệu sống» ở đó khác điều trang đang hiện.
  - Ngoài-13: ca thử AC-3 từng có thể đỏ oan khi máy chạy chậm; đã sửa ở `cb120c636`.
  - Ngoài-14: cùng lỗi với Ngoài-3.
  - Ngoài-15: cùng gốc với Ngoài-2: bản tin lùi giờ trong ca thử không lùi giờ của tín hiệu, nên ảnh mẫu có giờ không khớp nhau.
  - Ngoài-16: nguồn đang chạy mà chưa khai nhịp thu không bị tính là chưa đo, nên trang vẫn có thể ghi «Mọi thứ ổn».
  - Ngoài-17: lần đọc số của ống S03 bị lỗi thì khung ống hiện 0 như số thật.
  - Ngoài-18: cùng lỗi với Ngoài-2.
  - Ngoài-19: cùng lỗi với Ngoài-4.
  - Ngoài-20: cùng lỗi với Ngoài-5.
  - Ngoài-21: cùng lỗi với Ngoài-6.
  - Ngoài-22: cùng lỗi với Ngoài-3.
  - Ngoài-24: hộp «Phần còn lại của trang chưa có số» biến mất thì ca thử vẫn đạt.
  - Ngoài-25: cùng lỗi với Ngoài-10.
