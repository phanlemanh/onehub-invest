---
schema_version: 1
feature: Người vận hành mở /ops/collections trên máy chủ và thấy kênh S03 đứt kèm «đứt từ <giờ>» theo bản tin máy thu, có mục trong «Cần chú ý»; bản tin cũ hay thiếu thì không bao giờ tô xanh hay ghi «Mọi thứ ổn»
slug: ops-cloud-hien-s03
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [ui]
status: implemented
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
