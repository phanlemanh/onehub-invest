---
schema_version: 1
feature: Mỗi ngày máy tự chạy lệnh chuẩn đầu ra một lần và lưu số đo, mức, kết luận của từng nguồn đang thu; một lệnh đếm số ngày liền đạt chuẩn
slug: chuan-dau-ra-moi-dem
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli, ops]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-26
design_doc: docs/superpowers/specs/2026-12-26-chuan-dau-ra-moi-dem-design.md
---

# Acceptance Contract: chuan-dau-ra-moi-dem

## Context

Thước của mốc MSD1 là số nguồn đạt đủ bốn chuẩn 7 ngày liền. Lệnh BT21 in được bốn ô lúc gõ nhưng không lưu, nên hôm nay chưa đếm được
ngày liền nào. Biểu đồ số thu theo ngày trên Ops (BT34) cũng chưa có số để vẽ.

Vòng này để máy tự đo mỗi ngày một lần, lưu mỗi nguồn đang thu một dòng có cả số đo và mức, và thêm một lệnh đếm ngày liền.

Hàng nền, miễn số trên màn. Số đổi: số ngày có dòng chuẩn đầu ra từ 0 lên mỗi ngày; số nguồn đếm được ngày liền từ 0 lên 7 trên 7.

Source input: hàng C2 của `docs/plan/lo-trinh.json`; lời Mạnh 26/12/2026 07:53 «Mở C2 và soạn phạm vi NB2»; lời giao của giám sát cùng ngày.

## Criteria

- AC-1: Given sổ nguồn có nguồn đang thu, When bước đo của ngày chạy, Then `dq_check_results` có đúng một dòng `scorecard:chuan-dau-ra` cho
  mỗi nguồn đang thu, mang ngày giờ VN và giờ mốc; kết luận bốn ô của từng dòng trùng lệnh BT21 chạy với cùng giờ mốc.
- AC-2: Given một dòng đã ghi, When đọc `detail`, Then mỗi ô có từng phần đo với số đo, mức, chiều so, đơn vị và kết luận riêng ở dạng số;
  không có số thì số đo là `null`, chưa có mức thì mức là `null`, không bao giờ là 0; gộp kết luận các phần ra đúng kết luận của ô; dòng mang thêm
  số lượt, số mục, số bản thu được của ngày trọn gần nhất theo từng kênh. Đầu ra chữ, kết luận và mã thoát của lệnh BT21 không đổi.
- AC-3: Given hôm nay đã có dòng, When đo lại hay hai lượt chạy cùng lúc, Then vẫn đúng một dòng mỗi nguồn cho hôm nay; dòng của ngày khác
  và của mọi kiểm khác không đổi byte nào; ngày là ngày giờ VN của giờ mốc, kể cả khi ghi xong sau nửa đêm.
- AC-4: Given một nguồn có ô lệch, chưa khai chuẩn hay không đo được, When bước đo chạy, Then dòng của nguồn ấy ghi `fail`, bước vẫn xong,
  không có dòng `JOB WARN`, và báo cáo buổi sáng đếm nguồn ấy vào số dòng kiểm đỏ trừ khi nguồn nằm trong danh sách đã biết còn hạn (Hỏi-2); nguồn đạt
  cả bốn ô ghi `pass`.
- AC-5: Given lệnh BT21 thoát 2, bị giết, quá 120 giây, trả JSON hỏng hay thiếu ô, thiếu nguồn, When bước đo chạy, Then không dòng nào được ghi hay
  xoá; bước thử lại sau ít nhất một giờ, tối đa ba lần một ngày; cả ngày chỉ có đúng một dòng `JOB WARN [chuan-dau-ra]`. Hỏng cả ngày thì báo cáo
  buổi sáng hôm sau có dòng đỏ nói nguồn nào không có số.
- AC-6: Given chuỗi đo chạy mỗi 15 phút, When trước giờ mốc hay mọi nguồn đang thu đã có dòng từ giờ mốc, Then bước bỏ qua, không gọi lệnh BT21; từ
  giờ mốc (Hỏi-1) thì lượt đầu tiên đo. Các bước đo cũ giữ nguyên dòng ghi và mã thoát, kể cả khi bước mới hỏng; bước mới không bao giờ giữ
  chuỗi quá 180 giây, kể cả khi bảng đang bị khoá.
- AC-7: Given các dòng đã lưu, When chạy lệnh đếm, Then mỗi nguồn đang thu một dòng: số ngày liền đạt cả bốn ô, ngày đứt gần nhất và lý do;
  ngày thiếu dòng hay có ô khác «đạt» là đứt; dòng cuối in số nguồn đạt từ 7 ngày liền trên số nguồn đang thu.
- AC-8: Given một nguồn tạm dừng, nháp hay đã xong, When bước đo và lệnh đếm chạy, Then nguồn ấy không có dòng mới, không vào mẫu số, không
  làm đứt chuỗi của nguồn khác; bật lại thì đếm từ ngày có dòng.
- AC-9: Given dòng mới, When đọc dòng ghi, nhật ký, lệnh đếm và bảng «Kiểm chất lượng» ở `/ops/quality`, Then chỉ thấy mã S0x, không tên nguồn
  thật; bảng hiện tên kiểm «Chuẩn đầu ra của nguồn», nhãn nguồn đúng cho cả S10, và một câu tiếng Việt nêu ô nào không đạt kèm số đo và mức.
- AC-10: Given máy thu thật, When chạy thử không ghi, Then bảy nguồn đang thu có đủ bốn ô trùng lệnh BT21 cùng giờ mốc, xong trong 120 giây,
  và DB, kho bản thu không đổi.

## Coverage

Quét bằng morphological-scan, preset ma trận kiểm (design doc mục «Không gian đã quét»). Số đếm từ sổ nguồn máy thu 26/12.

- Trục trạng thái nguồn, 17 dòng: đang thu 7 (S01, S02, S03, S06, S08, S09, S10) · tạm dừng 4 · nháp 5 · đã xong 1 · ngừng hẳn 0 → AC-1, AC-8.
- Trục kết luận ô: đạt · lệch · chưa khai chuẩn · không đo được, ở cả bốn ô. Trên máy thu sáng 26/12: 26 ô đạt, 2 lệch, hai loại kia 0 nên
  dựng bằng dữ liệu giả → AC-2, AC-4, AC-7.
- Trục kết cục lệnh BT21: 0 · 1 · 2 · bị giết · quá giờ · JSON hỏng · thiếu ô · thiếu nguồn → AC-4, AC-5.
- Trục lượt trong ngày: trước giờ mốc · lần đầu · đã có dòng · thử lại · hết ba lần · đo lại bằng tay · hai lượt cùng lúc · qua nửa đêm → AC-3, AC-5, AC-6.
- Trục người đọc phía sau: bảng Kiểm chất lượng · báo cáo buổi sáng · gửi cloud · BT34 → AC-2, AC-4, AC-9. Đường gửi cloud không sửa tệp nào;
  7 dòng mỗi ngày.
- Chân ngành: đo SLO theo cửa sổ ngày [NGÀNH: Google SRE].

## Đường đo

- Thước: ba ngày liền mỗi nguồn đang thu có đúng một dòng mỗi ngày · số từ: đếm dòng theo ngày trên DB máy thu, ba ngày sau khi gộp · bảo
  đảm bởi: AC-1, AC-3, AC-6.
- Thước: bốn ô trùng lệnh BT21 cùng giờ mốc · số từ: chạy lại lệnh BT21 với giờ mốc của dòng ngay sau lượt đo · bảo đảm bởi: AC-1, AC-10.
- Thước: bỏ dòng một ngày thì lệnh đếm báo đứt ở ngày ấy · số từ: DB của riêng lượt, không xoá trên máy thu · bảo đảm bởi: AC-7.

## Out of scope

- Biểu đồ theo ngày trên Ops: hàng BT34, đọc dòng của vòng này.
- Số của những ngày trước ngày đầu tiên bước này chạy.
- Sửa S02 và S09 cho đạt chuẩn: S09 chờ BT4, S02 chờ quay hết vòng thị trường.
- Tách số thu theo từng lịch của S01 và S09.
- Các chỉ số còn lại của câu C2 cũ (phủ từng thị trường, tỉ lệ trường, hiệu suất): hàng C2b, mở khi vòng này chạy đủ bảy ngày.
- Đổi mức chuẩn trong `muc-chuan.json`.
- Sửa `scripts/cloud-sync.sh`, đường gửi cloud, lịch launchd, migration.

## Notes

- Tên việc nói «mỗi đêm», giờ khuyên là 11:00 sáng (Hỏi-1). Lượt đo làm chuỗi đồng bộ của đúng lượt ấy dài thêm tối đa 180 giây.
- Known limits đã biết trước: nguồn vừa tạm dừng còn hiện dòng cũ trên bảng «Kiểm chất lượng» tới bảy ngày, như mọi kiểm khác của bảng ấy.
- Câu «chạy dưới khoá s4 của đợt» ở đầu lệnh BT21 được sửa: khoá ấy chỉ dành cho người gõ tay trong một đợt, bước hằng ngày không xin.
- Gộp chính là áp: máy thu kéo main là bước chạy ở giờ mốc kế tiếp. Hồ sơ áp máy thu đủ năm mục viết trước Cổng Bằng chứng. Lùi bằng cách gỡ
  bước khỏi `do-lam-giau.mjs`; dòng đã ghi để lại, vì xoá dữ liệu cần lời riêng.
- Vòng này sửa tệp trong `paths` của hồ sơ BT21 đã ký, nên BT21 phải ghim lại trước khi gộp; phép đo E10 của BT21 cần khoá máy thu. `do-lam-giau.mjs`,
  `dq-labels.ts` và báo cáo buổi sáng cũng nằm trong `paths` của hồ sơ khác; danh sách thật và giờ máy chốt bằng lưới trước gộp ở bước kế hoạch.
- Mốc `1f98ef2bb` trong phép đo chỉ dùng cho lượt chấm của hàng này.
- Ngoài-1 (máy định tuyến 2026-12-27, đề xuất S4 known-limits): Người vận hành gõ tay lệnh ghi lại kèm một bộ mức chuẩn chưa duyệt thì kết quả hôm nay bị thay bằng số đo theo mức lạ. Bảng kiểm chất lượng và số ngày đạt liền không cho biết điều đó. — `scripts/chuan-dau-ra/moi-dem.mjs`
- Ngoài-2 (máy định tuyến 2026-12-27, đề xuất S4 known-limits): Người dùng không thấy gì khác. Sau khi tính năng chạy thật, lượt kiểm lại hồ sơ này sẽ báo hỏng dù sản phẩm vẫn đúng. — `_acceptance/chuan-dau-ra-moi-dem/rang/chuoi-15-phut.mjs`
- Ngoài-3 (máy định tuyến 2026-12-27, đề xuất S4 known-limits): Hiện số lượt thu được ghi đúng. Nếu sau này ai sửa làm số lượt bị đếm thành số bản thu thì bộ kiểm không phát hiện, và biểu đồ số thu sẽ hiện sai. — `scripts/chuan-dau-ra-moi-dem.test.mjs`
- Ngoài-4 (máy định tuyến 2026-12-27, đề xuất S4 known-limits): Chưa thấy số nào sai. Một vài số đo chi tiết của vài nguồn chưa được bộ kiểm canh, nên nếu sau này bị gán nhầm mà kết luận đạt hay không đạt giữ nguyên thì không ai được báo. — `scripts/chuan-dau-ra-moi-dem.test.mjs`
- Ngoài-5 (máy định tuyến 2026-12-27, đề xuất S4 known-limits): Hiện các bước đo cũ vẫn chạy. Nếu một lần sửa sau làm mất một bước đo cũ thì phép kiểm của hồ sơ này vẫn báo đạt, và số của bước đó ngừng cập nhật mà không ai được báo từ phép kiểm này. — `_acceptance/chuan-dau-ra-moi-dem/rang/chuoi-15-phut.mjs`
- Known limits — chọn ở Cổng Bằng chứng 2026-12-27:
  - Ngoài-1: gõ tay lệnh ghi lại kèm bộ mức chuẩn chưa duyệt thì số hôm nay bị thay theo mức lạ mà không để dấu.
  - Ngoài-2: phép đo E11 tự đỏ ở mọi lượt chấm lại sau khi C2 chạy thật; sửa ở BT36 ngay sau khi gộp.
  - Ngoài-3: số lượt thu bị đếm nhầm thành số bản thu thì phép kiểm không báo.
  - Ngoài-4: vài số đo chi tiết của vài nguồn chưa có phép kiểm canh giá trị.
  - Ngoài-5: một bước đo cũ thôi chạy ở điểm nghỉ thì phép kiểm của hồ sơ này không báo.
