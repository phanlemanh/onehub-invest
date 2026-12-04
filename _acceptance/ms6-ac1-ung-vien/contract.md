---
schema_version: 1
feature: Ca kiểm MS6-AC-1 chấp nhận nút dự án ứng viên có ghi nguồn, vẫn bắt nút sai tier
slug: ms6-ac1-ung-vien
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
veto_state: mo
veto_opened_at: 2026-12-04T04:57:41Z
approved_by: Mạnh
approved_at: 2026-12-04
---

# Acceptance Contract: ms6-ac1-ung-vien

## Context

Hàng nền, chỉ sửa một ca test. Ca MS6-AC-1 trong `pipeline/tests/noi-du-an-s06.itest.mjs` đòi mọi nút danh bạ mang
`xac_minh`. Ca này đỏ ở main (798a7c734, 98ffa91bb) trên bản chép DB máy thu: 640 nút mang `mot_loi_khai`.

MSA tra bằng SELECT trên `oneinvest_may_thu` của M5 (bản chép 04/12 03:45Z). Cả 640 nút là nút dự án ứng viên, ghi nguồn
đúc trong `meta`: S06 324 nút (15/11), S08 146 nút (27/11), S09 170 nút (27/11). Ba lệnh đúc cố ý ghi `mot_loi_khai`
(`noi-du-an-s06.mjs`, `noi-du-an-s08-luat.mjs`, `lib/s09-dung.mjs`), đúng lời đầu migration 100. Ca test viết 14/11, trước
khi lệnh đúc chạy trên dữ liệu thật. Vậy ca test cũ, dữ liệu đúng luật (GS nhận kết luận 04/12).

## Criteria

- AC-1: Given bản chép DB máy thu có nút ứng viên S06, S08, S09, When chạy MS6-AC-1, Then ca xanh, và in số nút ứng viên theo nguồn (hôm nay 324/146/170).
- AC-2: Given một nút khác `xac_minh` không ghi nguồn, hay ghi nguồn mà tier không phải `mot_loi_khai`, When cấy trong giao dịch rồi đếm, Then câu đếm thấy đúng từng nút cấy (1 rồi 2), và giao dịch lùi trọn.
- AC-3: Given phần còn lại của MS6-AC-1 (áp 100 hai lần, CHECK, rào chỉ-thêm), When chạy, Then giữ nguyên như trước.
- AC-4: Given bản chép DB máy thu đã có bí danh `node:<id>` do lệnh đúc ghi, When chạy đối chứng bản phá 100 (CHECK trả về khuôn 082, áp `NOT VALID` để không xét dòng cũ), Then câu INSERT `node:<id>` mới vẫn bị từ chối đúng tên `registry_aliases_object_key_check`, và số dòng `registry_aliases` trước và sau bằng nhau (hôm nay 208270/208270).

## Coverage

- Nút: có sẵn (`xac_minh`), ứng viên ba nguồn (`mot_loi_khai` + nguồn), ứng viên không nguồn, có nguồn mà sai tier.
- Dữ liệu: bản chép DB máy thu ở M5 qua `db/db-thu.sh --chay` (suite `ms6_db`).

## Out of scope

- Sửa dữ liệu danh bạ: giữ nguyên.
- Lời `expected` của E1 trong hồ sơ đã ký `ma-du-an-s06-thanh-nut` vẫn ghi «= 0»; không sửa hồ sơ đã ký.
- Bỏ lệ «chấp nhận MS6-AC-1» của DA15: P3 làm sau khi hàng này gộp.

## Notes

- Câu đếm nhận nguồn S06, S08, S09 theo tên. Lệnh đúc nguồn mới thì ca đỏ cho tới khi thêm nguồn vào danh sách.
- Ca đọc `meta.nguon` trước, `meta.nguon_ung_vien` sau.
- Đối chứng bản phá cũ đỏ trên dữ liệu thật vì ALTER kiểu 082 xét cả dòng `node:<id>` có sẵn, nên lỗi rơi ở ALTER, không ở
  câu INSERT cần kiểm. `NOT VALID` chỉ bỏ xét dòng cũ; dòng mới vẫn bị xét (GS phán 04/12, cách ưu tiên).
