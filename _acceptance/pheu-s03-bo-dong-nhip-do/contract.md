---
schema_version: 1
feature: "Số tin S03 trên Ops không cộng nhầm lời báo hỏng của nhịp dò máy thu"
slug: pheu-s03-bo-dong-nhip-do
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [api]
status: machine-cleared
design_doc: docs/superpowers/specs/2026-12-25-pheu-s03-bo-dong-nhip-do-design.md
lo_trinh_ma: HT102
approved_by: Mạnh
approved_at: 2026-12-26
---

# Acceptance Contract: pheu-s03-bo-dong-nhip-do

## Context

Sau khi ZC7 chạy, nhật ký hook S03 có thêm dòng `<mốc giờ> beat lan-thu <mã>` mỗi lần nhịp dò gọi hỏng, nhiều nhất 96 dòng một ngày. Hai bộ
đọc nhật ký (bản tin gửi cloud và trang Thu thập ở máy thu) đang đếm dòng ấy thành tin và lấy giờ của nó làm giờ tin cuối. Đo ngày 25/12:
1 tin thành 5 tin khi thêm 4 dòng nhịp dò, ở cả hai bộ đọc.

Source input: lời giao HT102 của giám sát đợt `msd-nam-vong`, 25/12; ca thử của phiên điều phối liên làn, 25/12.

## Criteria

- AC-1: Given nhật ký có tin, dòng nhịp tim và dòng nhịp dò với các mã 400, 401, 500, 503, 000, When bản tin gửi cloud tính phễu, Then mọi số (tin
  hôm nay, tin 7 ngày, giờ tin cuối, số theo nhóm, tình trạng kết nối) bằng đúng số của nhật ký ấy khi bỏ các dòng nhịp dò.
- AC-2: Given cùng nhật ký ấy, When trang Thu thập ở máy thu tính phễu, Then mọi số cũng bằng đúng số khi bỏ các dòng nhịp dò.
- AC-3: Given một nhật ký có mười bốn loại dòng đã biết với mốc giờ hợp lệ, cộng dòng nhịp dò, When cả hai bộ đọc cùng tính, Then tin hôm nay, tin 7 ngày,
  giờ tin cuối và số tin theo nhóm giống nhau.
- AC-4: Given tin thật của một nhóm có từ «beat» đứng riêng trong tên, như «Hội beat Hà Nội», When hai bộ đọc tính phễu, Then tin ấy vẫn được đếm.

## Coverage

- Trục loại dòng trong nhật ký thật ngày 25/12 (659.761 dòng): `post 202` 566.910 · `kev null` 82.263 · `heartbeat` 6.251 · `skip` 3.686 ·
  `dbg-pregate` 241 · `alert` 196 · `spool` 94 · `gate-error` 69 · `dbg-media` 49 · `post-error` 1 · `post 400` 1 · `beat` 0. Thêm ba loại mã hook
  có ghi mà nhật ký chưa gặp: `media-only` · `spool-held` · `spool-rejected`. AC-3 có đủ mười bốn loại cộng `beat`; chỉ `beat` đổi cách đếm.
- Trục mã của dòng nhịp dò: 400 · 401 · 500 · 000 · 503. Thước: ZC7 ghi mọi mã khác 202 bằng cùng một khuôn; 503 nằm ngoài các mã đã nêu
  để bắt bản sửa chỉ khớp vài mã.
- Trục bộ đọc: hai bộ phải sửa là bản tin gửi cloud và trang Thu thập ở máy thu. Đã kiểm, không đếm nhầm vì chỉ khớp loại dòng của mình: số theo
  nhóm và tình trạng kết nối của trang Thu thập · phép đo ảnh rời S03 · bộ kiểm toàn hệ thống · bộ đẩy cảnh báo · script nhịp tim.
- Trục đọc nhầm: chữ «beat» nằm trong tên nhóm (AC-4).

## Out of scope

- Hiện lỗi của nhịp dò lên màn Ops hay cảnh báo khi nó hỏng.
- Các dòng `dbg-*`, `spool`, `gate-error`, `post-error` đang được đếm là tin: giữ nguyên như hôm nay.
- Ba khác biệt có sẵn giữa hai bộ đọc, giữ nguyên: dòng không có mốc giờ (nhật ký thật có 0 dòng); dòng có mốc giờ hỏng; tin có từ «alert»
  hay «heartbeat» trong tên nhóm hoặc nội dung, phễu bỏ còn số theo nhóm của trang Thu thập vẫn đếm.
- Script nhịp tim của ZC7.

## Notes

- Hàng nền: nhật ký thật chưa có dòng nhịp dò, nên số trên màn hôm nay không đổi. Vòng này giữ cho số không sai khi ZC7 chạy.
- Khuôn dòng nhịp dò lấy từ nhánh ZC7 chưa gộp (`32946a18b`). ZC7 đổi khuôn dòng trước khi gộp thì phải sửa lại.
- Không chạm DB, không cloud, không migration. Gộp là xong ở mã; máy thu và cloud nhận khi kéo mã và triển khai như mọi PR.
- Ngoài-1 (máy định tuyến 2026-12-26, đề xuất S4 known-limits): Người dùng Ops không thấy gì khác. Đội phát triển thỉnh thoảng có thể gặp một lượt kiểm thử báo đỏ giả và phải chạy lại. — `app/tests/pheu-s03-nhip-do.test.tsx`
- Ngoài-2 (máy định tuyến 2026-12-26, đề xuất S4 known-limits): Hiện số tin vẫn đúng. Nếu phần nhịp dò đổi cách ghi nhật ký trước khi được đưa vào dùng, số tin S03 trên Ops có thể lại bị cộng nhầm mà không kiểm thử nào báo. — `pipeline/scripts/pheu-s03-nhip-do.test.mjs`
- Ngoài-3 (máy định tuyến 2026-12-26, đề xuất S4 known-limits): Người dùng không thấy gì khác hôm nay. Nếu sau này cách ghi nhật ký tin đổi, kiểm thử này sẽ không báo việc hai màn đếm tin lệch nhau. — `app/tests/pheu-s03-nhip-do.test.tsx`
