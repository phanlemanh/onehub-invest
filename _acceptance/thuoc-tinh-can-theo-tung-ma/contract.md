---
schema_version: 1
feature: Ô «Chưa vào danh bạ» và hai lệnh ghi thuộc tính căn đọc lần thu mới nhất của từng mã căn; căn rời bảng hàng không mất số, lượt ghi bất ngờ bị chặn
slug: thuoc-tinh-can-theo-tung-ma
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli, ui]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-24
design_doc: docs/superpowers/specs/2026-12-24-thuoc-tinh-can-theo-tung-ma-design.md
---

# Acceptance Contract: thuoc-tinh-can-theo-tung-ma

## Context

Mỗi lần thu chỉ có một phần số mã căn, nhưng ba chỗ đang đọc «lần thu mới nhất» của cả nguồn hay cả dự án. Hệ quả: trang Danh bạ báo thiếu mã, lệnh ghi S16 không gặp lại căn của lần thu cũ, và lệnh
bù của DA77 chạy lại sẽ rút số của căn đã rời bảng hàng S08. Vì vậy DA77 đang bị cấm chạy `--ghi` lần hai.

**Ô nào đổi trên màn:** ô «Chưa vào danh bạ» ở trang dự án của Danh bạ (`/ops/registry/[nodeId]`, máy thu): Ocean Park 1 4 → 821, Ocean Park 3 470 → 1.262, ba dự án kia giữ 0; tổng 474 → 2.083. Lệnh đo:
`probes/dem-doc-lap.sql`.

**Thứ tự:** viết mã sau khi DA81 vào `main`, vì hai hàng sửa chung tệp lệnh S16 và lớp đọc của trang. Không phải chờ DA81 áp trên máy thu: DA80 gộp trước thì lượt áp của DA81 khai số dự kiến lấy từ hồ sơ DA81 đã ký.

**Ô** là một thuộc tính của một căn. Ô mới: trống thành có số. Ô đổi: số khác. Ô mất: có số thành trống.

## Criteria

- AC-1: Given bản chép DB máy thu, When mở trang của từng dự án có bí danh S16, Then số «Chưa vào danh bạ» bằng câu đếm SQL độc lập đọc lần thu mới nhất của từng mã (mốc: 821 · 1.262 · 0 · 0 · 0); mã ở
  hai toà, mã mơ hồ, mã đã có căn không tính; nhãn «Chưa chốt loại hình» của DA81 cũng xét lần thu mới nhất của từng mã; các số khác của ô phủ và mọi dòng của lưới giữ nguyên như trước.
- AC-2: Given hai dự án lớn nhất (Ocean Park 1, Grand Park) trên cùng bản chép, When đọc bằng câu mới và câu cũ xen kẽ, Then trung vị của câu mới không chậm hơn câu cũ quá 0,5 giây.
- AC-3: Given nhiều lần thu S16 mà mỗi lần thiếu một phần mã, When chạy lệnh S16, Then mỗi căn được ghi theo lần thu mới nhất có mã của nó, mang giờ của lần thu ấy; căn không có lần thu mới hơn không bị
  rút hay chèn lại; ô mà lần thu mới bỏ trống thì số cũ rút với `nguon-bo-trong`; căn mang hai mã theo mã có giờ thu mới hơn; mã chỉ có ở lần thu không giờ thì không ghi, có đếm, và `--snapshot` trỏ
  lần thu không giờ kèm `--ghi` thì từ chối. Trên bản chép đã qua lượt ghi của DA81: 0 ô mới, 0 ô đổi, 0 ô mất.
- AC-4: Given lệnh S16 giữ ô loại nhà theo luật DA81, When in kết quả, Then «giữ trống» và «giữ giá trị cũ» là hai số riêng theo dự án, lý do; «giữ trống» bằng số của DA81 (mốc 2.258) và giá trị cũ
  của 3.845 shophouse còn nguyên.
- AC-5: Given S08, S10 có nhiều lần thu, When chạy lệnh bù, Then mỗi mã lấy dòng của lần thu mới nhất có mã đó, xét theo dự án S16 và mã đã chuẩn hoá, nên mã viết khác dấu hay đổi mã dự án nguồn vẫn là một
  mã; gộp dòng trùng chỉ trong lần thu ấy; căn rời bảng hàng giữ số; căn còn trong bảng mà nguồn sửa số thì số cũ rút với `gia-tri-nguon-doi` và số mới được ghi, nguồn bỏ trống ô thì rút với
  `nguon-bo-trong`; dòng rút nào khác thì in kèm nguyên nhân (mã trùng khác số, chữ lạ, mã mơ hồ, mất liên kết). Căn rời là căn không có ở lần thu mới nhất của dự án (S08) hay của dự án và loại khối (S10);
  đầu ra và `--json` có số căn, số ô giữ vì đã rời, theo ngày thấy lần cuối, không có mã căn hay tên nguồn.
- AC-6: Given một lượt `--ghi` của lệnh S16 hay lệnh bù, When không khai số dự kiến mà có hơn 100 ô mới, hoặc ô đổi cộng ô mất hơn 100, Then không dòng nào đổi, thoát 3, in số ô theo từng loại, lý do. When
  người chạy khai số dự kiến cho ô mới, ô đổi, ô mất, Then loại đã khai chỉ được ghi khi số thật lệch không quá 1% hay 5 ô (lấy số lớn hơn), cả thiếu lẫn thừa; loại không khai vẫn theo mức 100; lệch thì
  không ghi gì, thoát 3. Ô được xác nhận lại cùng giá trị in riêng, không tính.
- AC-7: Given dự án S10 đã nối có căn thấp tầng nhãn Shophouse hay TMDV, When `--ghi`, Then ô loại nhà ấy không được ghi, được đếm «giữ, chờ DA12» và vẫn tính vào nhóm so; các ô khác của căn vẫn ghi;
  căn hộ, nhà thấp tầng nhãn khác không bị giữ.
- AC-8: Given bản chép đã qua lượt ghi của DA77 và DA81, When chạy lệnh bù bản mới, Then số ô mới bằng câu đếm SQL độc lập trên cùng bản chép (mốc 24/12: 67 ô của 42 căn), không dòng nào rút với `khong-con-can-cu`;
  lượt hai 0 ô mới, 0 ô đổi, 0 ô mất; bản chiếu lên cloud trùng từng dòng trước và sau; nhóm lệch của phần soát diện tích danh mục tăng không quá 30 (hôm nay 32); `ap.md` có đủ lệnh áp, số chạy thử, sao lưu
  trước, cách lùi đã thử, lệnh kiểm sau và điều kiện chạy lại.

## Coverage

- Trục nguồn: S16 | S08 | S10 [thước CE: ba bảng nạp mà hai lệnh đọc]
- Trục mã qua các lần thu: có ở lần mới nhất | chỉ ở lần cũ | rời rồi quay lại | chỉ ở lần thu không giờ [thước CE: bảng phủ ca §2]
- Trục giá trị giữa hai lần thu: như cũ | nguồn sửa | thành trống | trống thành có [thước CE: bảng phủ ca §3]
- Trục nhóm so: đạt | dưới ngưỡng | thiếu mẫu | đổi phán giữa hai tuần [thước CE: bảng phủ ca §4]
- Trục chế độ chạy: đối chiếu | ghi trong mức | vượt mức không khai | khai số khớp | khai số lệch | ghi lần hai | lùi [thước CE: vòng đời lệnh]
- Trục cách viết mã: như nhau | khác dấu phân cách | khác mã dự án nguồn, cùng dự án S16 | hai mã một căn [thước CE: bảng phủ ca §2]
- Trục bên đọc: ô phủ, lưới và nhãn loại hình của trang | bản chiếu lên cloud | giá chủ đầu tư | soát diện tích danh mục [thước CE: tìm mọi chỗ đọc bảng nạp S16 và phát biểu căn]

## Out of scope

- Ghi thuộc tính cho 3.046 căn S16: hàng DA81, đi trước.
- Tạo căn cho 2.083 mã mà ô này đếm: hàng này chỉ đếm cho đúng.
- Ghi nốt 2.258 ô loại nhà, đổi mã shophouse: sau DA12.
- Nối dự án S10 vào danh bạ: hàng DA79. Khi dự án S10 đầu tiên được nối thì phải đo lại cách đọc theo từng mã trước khi `--ghi` cho S10.
- Đổi ngưỡng 90%, 30 căn, 0,5 m² của DA77.
- Đưa số bù lên cloud; migration mới; sửa đường đồng bộ.

## Notes

- Áp lên DB máy thu sau khi gộp, từ `main`, theo `ap.md`. Chỉ có số bù ở máy thu đổi, cloud không đổi.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-26:
  - Ngoài-1: Một mã căn từng bị ghi ở hai toà trong lần thu cũ, nay đã rõ một toà, vẫn bị phần bù số coi là chưa rõ. Căn đó không được bù, và số bù đang có của nó có thể bị rút. (`pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs`)
  - Ngoài-2: Nếu có mã căn chỉ xuất hiện ở lần thu không rõ giờ, thuộc tính của căn đó có thể để trống ở cả hai đường ghi, và số bù đang có bị rút với lý do trông bình thường. (`pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs`)
  - Ngoài-3: Mã căn chỉ có ở lần thu không rõ giờ có thể không bao giờ có số trên màn, và lượt xem trước không cảnh báo là mất số. (`pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs`)
  - Ngoài-4: Căn từng bị ghi ở hai toà trong một lần thu cũ có thể không bao giờ được bù số, và số bù đang có của nó bị rút dù mã đã rõ. (`pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs`)
  - Ngoài-5: Bảng số chia theo dự án trong tờ hướng dẫn áp không được máy đối chiếu từng dòng, nên người áp phải tự so bằng mắt và dừng nếu lệch. (`_acceptance/thuoc-tinh-can-theo-tung-ma/probes/tai-lieu.mjs`)
  - Ngoài-6: Phép kiểm việc số bù có làm lệch thêm diện tích danh mục vẫn báo đạt ngay cả khi phần soát không trả ra gì, nên có thể không phát hiện được sự lệch. (`_acceptance/thuoc-tinh-can-theo-tung-ma/probes/may-thu.mjs`)
