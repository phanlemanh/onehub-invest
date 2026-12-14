---
schema_version: 1
feature: công cụ sao lưu và lùi tập gắn toà của tin S03, có sẵn ở main để lời áp DA75 gọi được trước khi gộp và sau khi hoàn lại
slug: sao-luu-lui-gan-toa
owner: Mạnh
risk_tier: T2
surfaces: [cli]
status: signed-off
approved_by:
veto_state: mo
veto_opened_at: 2026-12-03T19:36:26Z
approved_at:
---

# Acceptance Contract: sao-luu-lui-gan-toa

## Context

Hồ sơ áp của DA75 (`bi-danh-toa-con-thieu`) gọi `sao-luu-lui.mjs` trước khi gộp (sao lưu) và sau khi hoàn lại (lùi). Công cụ nằm
trong chính PR DA75, nên cả hai lúc ấy checkout chính không có tệp: lệnh báo «Cannot find module» (vòng chấm 2 của DA75, hai mục
high). GS phán 03/12: tách công cụ thành PR riêng gộp trước, DA75 gọi nó từ main. Hàng nền, không đổi số trên màn. Gộp PR này không
chạy gì: không bước tự động nào gọi công cụ, không migration, không cloud.

## Criteria

- AC-1: Given bản sao lưu và tập đang sống, When so hai tập, Then đếm đủ dòng chỉ có ở một trong hai bên; thứ tự khoá trong căn cứ
  không làm hai dòng khác nhau.
- AC-2: Given lệnh `--sao-luu`, `--so` hoặc `--lui`, When chạy, Then mã thoát phân biệt được các ca: 0 xong, 1 tập lệch, 2 sai đối
  số, 3 lượt gắn khác giữ khoá, 4 tệp không dùng được (DB khác, rỗng, thiếu hay lạ `rule_id`), 5 lỗi khác. `--sao-luu` không ghi đè
  tệp có sẵn; `--sao-luu` và `--so` chạy trong phiên chỉ đọc.
- AC-3: Given DB của riêng lượt chép từ dữ liệu thật, When sao lưu, rồi cấy một dòng lạ trong tập, rút hai dòng và thêm hai dòng ngoài
  tập (một không `rule_id`, một `rule_id` khác), rồi `--lui`, Then `--so` báo lệch 3 trước khi lùi; `--lui` chèn 2 và rút 1; tập về đúng
  từng dòng ở mọi cột nghiệp vụ; hai dòng ngoài tập còn nguyên. Khoá đang bị giữ, tệp của DB khác, hay câu chèn vỡ giữa chừng thì không
  dòng nào đổi. `--sao-luu` và `--so` chạy trong phiên mà DB từ chối ghi.
- AC-4: Given cây không có mã DA75, When chạy đúng dòng lệnh của hồ sơ áp ở gốc cây cho cả ba lệnh, Then cả ba chạy được, kể cả khi tập
  sống có dòng do luật mới ghi; công cụ chỉ nhập hai mô-đun đã có ở main trước DA75.

**Tập gắn toà** là các dòng `field_assertions` chưa rút (`retracted_at` trống) của đúng bốn `rule_id`: `ghep-toa-cot`,
`ghep-toa-cot-chuan`, `ghep-toa-chu-model`, `ghep-toa-model`. Cột được phép khác sau khi lùi: `id`, `created_at`, `observed_at`,
`changed_by`, `run_id`. Dòng do lượt gắn khác ghi SAU lúc sao lưu thuộc tập, nên `--lui` cũng rút; hồ sơ áp DA75 nói rõ điều này.

## Coverage

- Trục: so tập (AC-1), mã thoát và tệp hỏng (AC-2), ghi thật trên DB lượt, ngoài tập và bốn ca không được đổi dòng nào (AC-3), chạy
  trên cây không có DA75 (AC-4).

## Out of scope

- Lượt sao lưu và lượt lùi trên DB máy thu: ngoài phạm vi, thuộc lời áp của DA75.
- Luật gắn toà: ngoài phạm vi, không đổi dòng nào.

## Đường đo

- Hàng nền, miễn số trên màn.

## Notes

- Known limits — GS phán 04/12, sau vòng chấm 1:
  - Hiếm khi hai dòng chỉ khác mức bằng chứng (`evidence_tier`) hoặc phiên bản cách làm (`method_version`): công cụ báo lệch và dừng
    (thoát 1), không tự sửa dòng ấy. Bước ghi `ghiGan` nhận dòng theo sáu cột còn lại và hàng này không sửa `ghiGan`.
- Vì có giới hạn trên, hàng không đi tiếp bằng làn máy thông: Mạnh ký ở Cổng Bằng chứng.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-04:
  - Ngoài-1: các ca kiểm của công cụ sao lưu và lùi không nằm trong lệnh test của CI, nên sửa công cụ sau này có thể làm hỏng mà CI vẫn xanh.
  - Ngoài-2: ca «có dòng lạ sẵn lúc sao lưu rồi lùi» mà bản mô tả kiểm hứa chưa được thử thật.
  - Ngoài-3: chốt «tệp của DB khác» chỉ so tên DB, không so máy chủ; hai máy có DB trùng tên thì công cụ coi là một.
  - Ngoài-4: ca kiểm «tệp không có thì thoát 5» thực ra chỉ thử lỗi kết nối DB, chưa chứng được ca thiếu tệp.
  - Ngoài-5: ca kiểm cấy dòng lạ sau lúc sao lưu, chưa có ca cấy trước lúc sao lưu như đã hứa.
  - AC-2: lệnh `--so` không từ chối tệp sao lưu của DB khác (trả 0 hoặc 1 thay vì 4); chỉ `--lui` từ chối, nên không ghi nhầm dữ liệu.
