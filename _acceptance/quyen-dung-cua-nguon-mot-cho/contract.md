---
schema_version: 1
feature: "Quyền dùng của mỗi nguồn khai ở một chỗ, cổng, API và ảnh công khai làm theo"
slug: quyen-dung-cua-nguon-mot-cho
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [ui, api, config]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-25
design_doc: docs/superpowers/specs/2026-12-25-quyen-dung-cua-nguon-mot-cho-design.md
lo_trinh_ma: BT11
---

# Acceptance Contract: quyen-dung-cua-nguon-mot-cho

## Context

Nguồn nào được hiện ở đâu hôm nay nằm trong lời luật 5, luật 6, nhiều mục ROADMAP và mã của từng đường. Sổ từ vựng chỉ có một danh sách cấm hai
nguồn S02, S08, chỉ dùng cho tin rao; nguồn mới quên khai thì hiện ra công khai. Vòng này đưa quyền của 17 nguồn vào một sổ, theo năm loại dữ
liệu, rồi cho cổng, API, ảnh công khai và trang Thu thập đọc từ sổ. Bảng quyền từng nguồn: thiết kế §2.

Source input: lời giao BT11 của giám sát đợt `msd-nam-vong`, 25/12; hàng BT11 của `docs/plan/lo-trinh.json`.

## Criteria

- AC-1: Given sổ quyền trong kho, When bộ kiểm sổ chạy, Then mỗi nguồn S01–S17 có đúng một mục, mỗi ô công khai kèm lời làm căn cứ, giá trị khớp bảng §2 của thiết kế; sổ
  thiếu căn cứ, sai mã, trùng mã, sai loại dữ liệu, sai giá trị, hay ghi «chỉ hiệu chuẩn»/«chỉ nội bộ» chung với «cổng»/«API» thì bị từ chối, nêu tên nguồn.
- AC-2 (cross-layer): Given S03, S05, S06 đang có tin trên cổng, When lần lượt đổi tin rao từng nguồn thành «chỉ hiệu chuẩn» trong sổ và sinh lại,
  không sửa tệp mã nào, Then trang Bán, Cho thuê, chi tiết tin, «Xem số» và trang dự án không trả tin nào của nguồn ấy; tin nguồn khác giữ nguyên.
- AC-3 (cross-layer): Given S01, S03, S05, S06 đang có tin trên API, When lần lượt bỏ quyền ra API của tin từng nguồn trong sổ, Then `/v1/listings`
  ở danh sách, lọc giá tốt, thuê ngắn hạn và tra một tin không trả tin nào của nguồn ấy, nguồn khác giữ nguyên; sổ rỗng hay hỏng thì API trả 503
  với mã lỗi như hôm nay.
- AC-4: Given một tin mang mã nguồn chưa khai trong sổ, When đọc cổng và API, Then không bên nào trả tin ấy; cùng tin đó trên mã trước vòng thì có ra.
- AC-5: Given S03 và S06 đã có ảnh công khai, When lần lượt đổi ảnh tin từng nguồn thành «chỉ nội bộ» trong sổ, Then lượt dựng ảnh không nhận tin
  nào của nguồn ấy và API trả tin của nó không kèm ảnh; ảnh nguồn kia giữ nguyên.
- AC-6 (cross-layer): Given bản chép dữ liệu máy thu, When so trước và sau vòng này, Then tập tin trên cổng, tập tin trên API, tập tin có ảnh trên
  API, danh sách nguồn của lượt dựng ảnh, kết quả lệnh đếm tin có dải diện tích và các số trên trang Thu thập giống hệt nhau; mỗi tập có ít nhất
  một dòng ở mỗi nguồn đang hiện; trang Thu thập vẫn không có số nào của S02.
- AC-7 (cross-layer): Given quản trị viên mở trang Nguồn dữ liệu, Then bảng «Quyền dùng của nguồn» có đủ 17 nguồn, năm loại dữ liệu và căn cứ, đúng
  như sổ; nguồn có trong danh mục mà sổ chưa khai hiện «Chưa khai»; bảng cũng có trên máy chủ; trong bảng không có tên nguồn thật.
- AC-8: Given mã của app, API và đường ống, When bộ quét chạy, Then không còn chỗ nào tự ghi quyền theo nguồn ngoài sổ, trừ các chỗ của đường cloud
  đã kê tên cho BT11b; thêm một chỗ ghi cứng thì bộ quét đỏ, nêu tệp và dòng.
- AC-9: Given mọi ô công khai của sổ, When tắt lần lượt từng ô ở từng mặt, Then hoặc dữ liệu ngừng ra ở mặt ấy, hoặc bộ kiểm ở CI đỏ và nêu đường
  phải sửa, hoặc ô ấy đã khai là chưa có đường đọc; ô không thuộc nhóm nào thì bộ kiểm đỏ. Và trên bản chép dữ liệu thật, nguồn nào đang góp tên
  toà, căn hay tin vào phần danh bạ ra ngoài thì đều có quyền tương ứng trong sổ.
- AC-10: Given vòng đã xong, When chạy các bộ soát tên nguồn sẵn có của app, API và tài liệu, Then tất cả vẫn xanh; `AGENTS.md` luật 5 trỏ tới sổ,
  ROADMAP có mục ghi lời Mạnh ở cổng này, và không còn dòng ROADMAP nào nói khác sổ về S08, S10, S16.

## Coverage

- Trục nguồn: S01 | S02 | S03 | S04 | S05 | S06 | S07 | S08 | S09 | S10 | S11 | S12–S15 | S16 | S17 | nguồn chưa khai [thước CE: danh mục nguồn sau
  migration 122 có 17 mã] → AC-1, AC-4, AC-7.
- Trục loại dữ liệu: tin rao | ảnh tin | thông tin dự án | giá, quỹ căn chủ đầu tư | chỉ số tổng hợp [thước CE: mọi lời theo nguồn ở luật 5, luật 6
  và ROADMAP §3 mục 15, 22, 27, 38, 48, 65, 75 rơi vào một trong năm] → AC-1; chỉ số tổng hợp chưa có đường nào đọc nên chỉ khai và hiện ở Ops.
- Trục giá trị: cổng và API | chỉ cổng | chỉ API | chỉ hiệu chuẩn | chỉ nội bộ | chưa khai → AC-1, AC-7.
- Trục mặt đọc: danh sách cổng | chi tiết | «Xem số» | trang dự án | API danh sách | API giá tốt | API một tin | API thuê ngắn hạn | ảnh ở API |
  lượt dựng ảnh | lệnh đếm dải diện tích | trang Thu thập | trang Nguồn → AC-2, AC-3, AC-5, AC-6, AC-7.
- Trục cặp ô × mặt công khai: lọc theo sổ 9 | chưa lọc 20 | chưa có đường đọc 4 [thước CE: suy từ sổ, tổng 33; bộ kiểm đỏ khi thiếu] → AC-9.
- Trục chỗ ghi cứng: 12 nhóm chỗ Q1–Q12 ở thiết kế §4 [thước CE: quét `S0x` có phép so hay danh sách trong app, data-api, pipeline, scripts, agent] → AC-8, AC-9.
- Trục sổ hỏng: rỗng | thiếu | sai khuôn | trùng → AC-1, AC-3.

## Out of scope

- Đường lên cloud và các view chiếu danh bạ (tên toà, hồ sơ dự án, số bù): hàng BT11b. Ở vòng này, đổi quyền thông tin dự án và giá chủ đầu tư mới
  dừng ở mức báo đỏ.
- Đổi hành vi hôm nay: không nguồn nào được mở thêm hay đóng bớt ở vòng này.
- Nút sửa quyền trên Ops: đổi quyền đi qua PR.
- Trang thuê ngắn hạn của cổng tự tắt khi S01 mất quyền: bộ kiểm báo đỏ thay vì ẩn trang.
- Số người bán, hồ sơ S03, ngày sinh: theo luật 6, không phải quyền theo nguồn.
- Cột quyền trên cloud, migration, DDL, ghi DB: không có.
- Tên nguồn thật trên Ops máy chủ (TV19).

## Lối khác → AC đổi

| Câu | Khuyến nghị | Nếu Mạnh chọn khác |
|---|---|---|
| Hỏi-1 S16 | thông tin dự án ra cổng (tên toà) và API (tra từng căn); tin rao, giá, quỹ căn chỉ nội bộ | «Chỉ nội bộ»: phải mở hàng gỡ dữ liệu S16 trước. Theo số đo của hồ sơ DN4 (16/12), API mất 31.210 căn và toàn bộ thuộc tính của 70.073 căn; AC-6 và AC-9 đổi |
| Hỏi-2 S10 | chỉ nội bộ | «Công khai»: hai ô ở AC-1 đổi; số S10 chỉ ra ngoài sau BT11b |
| Hỏi-3 S04, S05, S07 (tin rao), S12–S15, S17 | S04, tin S05 như đang chạy; ảnh S05 chưa; còn lại chỉ nội bộ | ô tương ứng ở AC-1 đổi; tắt tin S05 thì AC-6 đo thêm số tin S05 biến mất |
| Hỏi-4 S08 | theo lời 08/11, sửa dòng cũ | «Chỉ nội bộ» như lời 24/10: phải gỡ giá, quỹ căn S08 khỏi trang dự án; mở hàng riêng |

## Notes

- Đo «một chỗ»: hôm nay 12 nhóm chỗ (thiết kế §4). Sau vòng này còn sổ và các chỗ của đường cloud; về đúng 1 khi BT11b xong.
- Hàng nền, miễn số trên màn. Không migration, không DDL cloud. Gộp là app và API dựng lại; lùi bằng cách hoàn lại PR.
- Hồ sơ chỉ dùng mã `S0x`. Lệnh đo in mã, cờ và số đếm.
- Chưa chạy đường nền: giám sát giao phần này không dùng khe máy. Chạy trước khi viết mã.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-27:
  - Ngoài-1: ba phép đo E4, E6, E8 khai thiếu tệp liên quan, nên sửa các tệp ấy thì máy có thể giữ kết quả cũ.
  - Ngoài-2: phép cấy lỗi canh lộ liên hệ người bán của việc liên hệ người bán trong tin chưa chạy được tới khi xong HT106; bảy ca kiểm vẫn chạy ở mỗi PR.
  - Ngoài-3: lệnh dựng màn chụp ảnh có thể xoá mật khẩu tài khoản thử trên máy khi cổng đang bận.
  - Ngoài-4: ngưỡng đếm ca của E7 và E10 thấp hơn số ca thật, nên mất một hai ca vẫn báo đạt.
  - Ngoài-5: phép tìm số tổng hợp so nguồn từng view với bảng chép tay, không đọc điều kiện nguồn trong view.
  - Ngoài-6: phía cổng Invest phép ấy chỉ quét ba tệp chọn tay, nên trang công khai thêm sau này có thể lọt.
