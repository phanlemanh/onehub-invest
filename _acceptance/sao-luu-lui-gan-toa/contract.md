---
schema_version: 1
feature: công cụ sao lưu và lùi tập gắn toà của tin S03, có sẵn ở main để lời áp DA75 gọi được trước khi gộp và sau khi hoàn lại
slug: sao-luu-lui-gan-toa
owner: Mạnh
risk_tier: T2
surfaces: [cli]
status: draft
approved_by:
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
- AC-3: Given DB của riêng lượt chép từ dữ liệu thật, When sao lưu, rồi cấy một dòng lạ và rút hai dòng, rồi `--lui`, Then `--so`
  báo lệch 3 trước khi lùi, `--lui` chèn 2 và rút 1, sau đó lệch 0. Khoá đang bị giữ hoặc tệp của DB khác thì không dòng nào đổi.

## Coverage

- Trục: so tập (AC-1), mã thoát và tệp hỏng (AC-2), ghi thật trên DB lượt và hai ca từ chối (AC-3).

## Out of scope

- Lượt sao lưu và lượt lùi trên DB máy thu: ngoài phạm vi, thuộc lời áp của DA75.
- Luật gắn toà: ngoài phạm vi, không đổi dòng nào.

## Đường đo

- Hàng nền, miễn số trên màn.
