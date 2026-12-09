# Review findings: kho-thuoc-tinh-du-an (round 3)

## Trong hợp đồng

- **Hồ sơ áp lên DB máy thu vẫn dùng số chạy thử của bản 162, chưa có số đo trên 171**
  AC: AC-9
  file: `_acceptance/kho-thuoc-tinh-du-an/ap-may-thu/ho-so-ap.md:19`
  severity: medium
  source: conventions
  detail: Mục §2 tự ghi «Số dưới đây đo trên bản 162 (05/12), chưa đo lại với 171 … chưa có số mới thì hồ sơ thiếu «số chạy thử» và chữ ký không phủ việc áp». Bảng số (băm phát biểu, 738 dòng view, ref_lookup giữ 182, nhánh 4bc153920) vẫn là số của lượt 05/12. Trong khi đó run-log.jsonl dòng 33 cho thấy E9 (`ap-thu-ban-chep.sh`) đã chạy trên 171 ở sha 9312bc12 lúc 2026-12-08T06:01:54Z và thoát 0, nhưng số của lượt đó chưa được chép vào hồ sơ. Theo AGENTS.md / ROADMAP §3 mục 50, chữ ký Cổng Bằng chứng chỉ phủ việc áp khi hồ sơ có đủ năm thứ: lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau. Hồ sơ hiện thiếu «số chạy thử» cho đúng migration sẽ áp (171), nên nếu ký ở trạng thái này thì chữ ký không phủ được việc áp 171 lên DB máy thu.

- **Hồ sơ áp vẫn mang số chạy thử của bản 162, chưa đo lại với 171, nên chữ ký không phủ việc áp**
  AC: AC-9
  file: `_acceptance/kho-thuoc-tinh-du-an/ap-may-thu/ho-so-ap.md:21`
  severity: low
  source: bugs
  detail: Mục 2 «Số chạy thử» tự ghi: «Số dưới đây đo trên bản 162 (05/12), chưa đo lại với 171 … chưa có số mới thì hồ sơ thiếu «số chạy thử» và chữ ký không phủ việc áp». Bảng số (phát biểu cũ 2898003:72bb…, 738 dòng view, ref_lookup giữ 182…) là của nhánh 4bc153920, trước khi làm lại trên nền 169. Bản 171 khác 162 ở CHECK trường, thân hàm 169 và số dòng sổ (48 so với 49). Luật năm thứ (AGENTS.md, ROADMAP §3 mục 50) bắt buộc có số chạy thử của đúng bản sẽ áp. Hồ sơ ở trạng thái này thì việc áp lên DB máy thu chưa đủ điều kiện. Cần chạy lại `probes/ap-thu-ban-chep.sh` với 171 và thay bảng bằng số mới.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Ca KTT-AC-8 đọc tệp gitignored theo đường cứng trong thư mục nhà, không skip, nên CI pipeline sẽ đỏ**
  Người dùng thấy gì: Một phép kiểm của tính năng này đòi một tệp chỉ có trên máy chính, nên trên máy chủ kiểm tự động nó luôn đỏ. Mọi PR sau đó có thể bị chặn dù tính năng không hỏng.
  Căn cứ: Không mất hay lộ dữ liệu người dùng, chỉ làm kiểm tự động đỏ giả và chặn gộp; sửa sau rẻ nhưng để lâu thì cản mọi PR.
  file: `pipeline/scripts/kho-thuoc-tinh-du-an.test.mjs`
  severity: high
  Đề xuất: new-contract

- **Ca KTT-AC-8 «bản trích DD 2.1» luôn đỏ trên CI: đòi tệp dd-2.1.json gitignored chỉ có ở máy Mac mini**
  Người dùng thấy gì: Phép kiểm đối chiếu với tệp chuẩn luôn đỏ trên máy chủ kiểm tự động và trên máy chưa chép dữ liệu nghiên cứu. Người làm tiếp sẽ thấy CI đỏ mà không phải do lỗi thật.
  Căn cứ: Không ảnh hưởng dữ liệu hay người dùng cuối, chỉ gây đỏ giả khi kiểm; sửa rẻ và tự gỡ được bằng cách bỏ qua có ghi lý do.
  file: `pipeline/scripts/kho-thuoc-tinh-du-an.test.mjs`
  severity: high
  Đề xuất: new-contract

- **Hình dạng 4 (khẳng định âm tính đứng một mình, không ghim lời): ca «KTT-AC-2 sai loại nút» chỉ kiểm lời lỗi có chứa khoá nút, không ghim lời «loại … không thuộc resource»**
  Người dùng thấy gì: Phép kiểm việc từ chối ghi sai loại nút hơi lỏng: một lỗi khác cũng có thể làm nó xanh. Hệ thống vẫn từ chối đúng, chỉ là bộ kiểm có thể bỏ sót nếu luật này hỏng.
  Căn cứ: Không ảnh hưởng người dùng hiện tại, chỉ giảm khả năng phát hiện lỗi sau này; ghi lại rồi siết khi có dịp là đủ.
  file: `pipeline/scripts/kho-thuoc-tinh-du-an.test.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
