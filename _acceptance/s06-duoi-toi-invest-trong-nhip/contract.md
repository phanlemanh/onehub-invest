---
schema_version: 1
feature: Tin S06 vừa thu đuôi thành tin trong vài phút, đúng như lượt đầy đủ, không chờ hai lượt mỗi ngày
slug: s06-duoi-toi-invest-trong-nhip
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-03T03:28:30Z
design_doc: docs/superpowers/specs/2026-12-03-s06-duoi-toi-invest-trong-nhip-design.md
---

# Acceptance Contract: s06-duoi-toi-invest-trong-nhip

## Context

Bộ thu đuôi S06 lấy tin về khoảng 15 phút sau khi đăng, nhưng tin chỉ thành tin ở hai lượt mỗi ngày. 02/12 22:29Z có 859 tin nằm chờ, lâu
nhất 875 phút. Hàng này thêm «lượt nhỏ»: chỉ xử tin mới, bằng đúng thân mã của lượt đầy đủ.

## Criteria

- AC-1: Given tin thô đủ loại ca (mới bán, mới thuê, đã có tin, đã có tin mà đổi giá, thiếu giá, thiếu m², loại khác bán và thuê),
  When chạy lượt nhỏ, Then đúng hai ca đầu được ghi, các ca còn lại không đổi dòng nào.
- AC-2: Given cùng một bộ tin, When chạy lượt nhỏ ở một nhánh và lượt đầy đủ ở nhánh kia, Then tin trong tập bằng nhau từng cột của
  `sale_offer_records` và từng phát biểu sống của `field_assertions` (trừ cột thời điểm ghi và khoá tự tăng). Bộ tin gồm: có phường, không
  phường, mã vùng lạ, đường mang số, đường trống sau khi từng có, tên nguồn trong ô chữ, tin có số, tin ẩn số, tin ghép số theo tài
  khoản, tài khoản vừa có số thứ hai, tin không mã tài khoản mà có số riêng.
- AC-3: Given tin ngoài tập và khác tài khoản, When chạy lượt nhỏ, Then bản ghi tin và phát biểu của chúng không đổi một cột nào; tin ngoài
  tập cùng tài khoản chỉ đổi số người bán và xuất xứ của số, đúng như lượt đầy đủ.
- AC-4: Given lượt nhỏ vừa chạy xong, When chạy lại, Then không ghi dòng nào, in «0 tin», thoát 0.
- AC-5: Given 2.001 tin chờ, When chạy hai lượt nhỏ, Then lượt một ghi 2.000 tin cũ nhất, lượt hai ghi nốt một tin.
- AC-6: Given một lượt đầy đủ đang giữ khoá, When chạy lượt nhỏ, Then lượt nhỏ in một dòng «nhường lượt đầy đủ», thoát 0, không ghi; ngược lại
  lượt đầy đủ chờ lượt nhỏ xong rồi chạy trọn. Khoá tự nhả khi tiến trình chết.
- AC-7: Given lỗi giữa chừng (cấy: phân xử ném, khoá dòng quá 10 giây, quá trần 50 ô mang tên nguồn), When chạy lượt nhỏ, Then không dòng nào
  được ghi, thoát khác 0, và lượt kế sau khi gỡ lỗi ghi đủ tin ấy.
- AC-8: Given bản chép DB máy thu trên M5 có tin thô chờ, When chạy lượt nhỏ, Then số tin chờ về 0 sau số lượt bằng (số tin chờ chia 2.000,
  làm tròn lên), mỗi lượt không quá 60 giây, và tập tin ngoài tập giữ nguyên vân tay (trừ phần số theo AC-3).
- AC-9: Given `transform-chotot.mjs` không cờ, When chạy, Then câu lệnh, kết quả trả về và thứ tự bước như trước; bộ test hiện có xanh.
- AC-10: Given dòng gọi đã chạy trên máy thu, When chạy lệnh đo `pipeline/scripts/do-s06-cho-thanh-tin.mjs`, Then số tin của lượt thu đuôi
  đã thu quá 15 phút, đủ giá và m², mà chưa thành tin là 0 (02/12: 859); và số này đến từ
  lượt nhỏ chứ không từ lượt đầy đủ: ít nhất 20 tin đuôi thu sau mốc áp đã thành tin, thu → thành tin p90 ≤ 10 phút, đo cách lượt đầy đủ gần
  nhất hơn 1 giờ. Không đủ 20 tin thì lệnh thoát khác 0 và nói «chưa đủ mẫu».

## Coverage

Trục (một tin thô × một lượt nhỏ):
- Loại tin thô: mới bán · mới thuê · đã có · đổi giá · thiếu giá · thiếu m² · loại khác → AC-1.
- Ô dữ liệu: phường · đường · tên nguồn · mã vùng lạ → AC-2.
- Số người bán: trên tin · ẩn · ghép · hai số → AC-2, AC-3.
- Thời điểm: chạy lại · tồn nhiều · chồng lượt đầy đủ · hỏng giữa chừng → AC-4, AC-5, AC-6, AC-7.
- Dữ liệu thật: bản chép · máy thu sau áp → AC-8, AC-10.
- Thước CE: mỗi bước của thân (năm bước ở design §2) có ít nhất một ca so với lượt đầy đủ ở AC-2; [CE chưa kiểm chứng] va với
  `resolve-properties` và lượt nạp S03 chỉ có trần chờ khoá ở AC-7, không dựng ca đủ ba tiến trình.

## Đường đo

- «tin đã thu quá 15 phút, đủ giá và m², chưa thành tin = 0» → AC-10, lệnh `do-s06-cho-thanh-tin.mjs`, số nền 859.
- «tin do lượt nhỏ ghi bằng tin do lượt đầy đủ ghi, từng cột» → AC-2 (ca cấy) và AC-8 (dữ liệu thật).
- «đăng → Invest trung vị ≤ 30 phút, p90 ≤ 2 giờ» → lệnh của TT1, chỉ xét khi HT10 đã bật; PL38 không kết luận.

## Out of scope

- Sửa `scripts/thu-duoi-s06.sh`: một dòng gọi, làn thu làm sau khi PL38 gộp, giao qua LL.
- Tin BÁN và mọi vùng ngoài TP.HCM: bộ thu đuôi chỉ lấy tin THUÊ TP.HCM (883 tin, 0 tin bán, tới 02/12). Thu thêm là việc làn thu, cần lời riêng.
- Đồng bộ cloud nhanh hơn (HT10); tin S03 (TT3).
- Tin cũ đổi giá: bộ thu đuôi bỏ tin đã có, giá mới về ở lượt thu đủ.
- Căn, ảnh, hạng giá, giá ảo của tin mới (Hỏi-2): vẫn do lượt 05:30 và 14:00.
- Đổi hai lượt đầy đủ mỗi ngày, ngoài việc chờ khoá.

## Notes

- Hỏi-1 (Mạnh): gọi lượt nhỏ ở cuối bộ thu đuôi, hay dựng một dịch vụ nền riêng? Khuyến nghị: cuối bộ thu đuôi.
- Hỏi-2 (Mạnh): tin mới hiện ngay, còn ảnh, căn, hạng giá chờ lượt 05:30 hay 14:00 (tối đa 15,5 giờ: lịch cộng giờ chạy chưa tính)?
  Khuyến nghị: hiện ngay. Lối khác: chạy thêm bước ảnh mỗi lượt nhỏ, thêm việc và thêm giờ máy.
- Đường nền hạ tầng (`duong-nen.mjs`) chưa chạy: chạm DB :5433, trên Mac mini chỉ chạy khi giữ s4. Chạy trên M5 trước S2.
- Ngưỡng p90 thu → thành tin ≤ 10 phút (AC-10): P2 đề xuất, GS nhận 03/12.
- Không migration, không ghi cloud, không plist mới. Áp = kéo main rồi làn thu thêm dòng gọi; lượt ghi đầu vào DB máy thu theo `ap.md`
  (viết ở S3, đủ năm thứ, trình ở Cổng Bằng chứng).
- Known limits — chọn ở Cổng Bằng chứng 2026-12-04:
  - Ngoài-1: Trong báo cáo đo trên bản chép dữ liệu thật, dòng kiểm «khoá chép không trùng khoá có sẵn» luôn đạt nên không chứng minh thêm gì; tin vẫn ghi đúng.
  - Ngoài-2: Test lệnh đo độ trễ dùng dữ liệu mẫu tự viết; nếu bộ thu đổi khuôn tệp, test vẫn xanh trong khi lệnh đo có thể đọc sai.
