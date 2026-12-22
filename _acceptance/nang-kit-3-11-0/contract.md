---
schema_version: 1
feature: "Kho và hai máy chạy kit Delivery Loop 3.11.0 thay 3.10.0, nâng trong một khoảng ngừng cấp lượt chấm giữa đợt MSD, lùi được về 3.10.0"
slug: nang-kit-3-11-0
owner: phanlemanh@gmail.com
risk_tier: T3      # .claude/settings.json nằm trong risk_tiers.t3_paths
surfaces: [cli, docs]
status: draft
approved_by:
approved_at:
design_doc: docs/superpowers/specs/2026-12-22-nang-kit-3-11-0-design.md
---

# Acceptance Contract: nang-kit-3-11-0

## Context

Hàng HT79, đợt `msd-nam-vong`. Mạnh 22/12: «Chuyển kế hoạch» (chuẩn bị ngay, nâng trong khoảng ngừng sau khi HT72 gộp). PR này chỉ đổi
kho; cài gói trên hai máy làm trong khoảng ngừng theo `docs/plan/nang-kit-3-11-0.md`.

## Criteria

- AC-1: Given `.claude/settings.json` ở đầu nhánh, When so với bản ở `main` 619e2029c, Then `ref` của chợ `delivery-loop` là `v3.11.0` và không khoá nào khác đổi (quyền, hook, danh sách gói).
- AC-2: Given danh sách chép CI của gói acceptance-gate ở thẻ `v3.11.0`, bỏ nhãn `tin_hieu` mà kho không khai, When so từng tệp trong kho với băm git của thẻ, Then cả 34 tệp trùng, gồm tệp mới `lib/khoa-mac-dinh.cjs`.
- AC-3: Given cùng một cây kho, When chạy lưới trước-gộp bản 3.10.0 và bản của nhánh với cùng `--base`, Then hai bản cùng mã thoát và in cùng tập dòng; bản chép thiếu `lib/khoa-mac-dinh.cjs` thì lưới nói ra tệp thiếu.
- AC-4: Given diff của nhánh so với `main`, When liệt kê tệp đổi, Then không tệp nào là `_acceptance/config.yaml`, workflow CI hay hồ sơ khác.
- AC-5: Given máy đã có gói 3.11.0, When quét `scripts/`, `.claude/` và chạy các test đọc gói kit, Then không đường gói nào còn trỏ 3.10.0, các test ấy đạt và không ca nào bị bỏ, và `check-lo-trinh.sh static` không có dòng đỏ nào ngoài hai dòng răng phủ vốn đỏ sẵn.
- AC-6: Given `docs/plan/nang-kit-3-11-0.md`, When giám sát đọc để làm khoảng ngừng, Then có đủ theo thứ tự: điều kiện trước, xác nhận khe trống, sao lưu, gộp, lệnh nâng và lệnh kiểm cho từng máy, nâng lõi của đợt, lượt thử trước khi mở lại; và cách lùi nói rõ phải đưa 3.11.0 ra khỏi bộ đệm.

## Coverage

Trục là sáu chỗ bản nâng chạm (bảng «Đổi gì» của design doc), mỗi chỗ một AC. Tệp chép CI đếm từ khối `INIT-CI-COPY-LIST` của chính
kit, không liệt kê bằng trí nhớ. `[GIẢ ĐỊNH]` Lệnh nâng ở AC-6 chưa diễn thử trên máy nào, vì diễn thử là đổi bản của lượt đang chạy.

## Đường đo

- Lượt thử đầu tiên sau nâng chạy tới hết, không VIOLATION lạ · bước 9 của `docs/plan/nang-kit-3-11-0.md` · AC-6 (đo sau gộp, ngoài lượt chấm).
- Không ghim lại hồ sơ của nhánh đang mở · đã đo 22/12 trên 12 nhánh: 0; đo lại bằng cùng lệnh trước khi gộp · AC-3, AC-4.

## Out of scope

- Chạy các lệnh cài, nâng, sao lưu trên M5 và Mac mini: làm trong khoảng ngừng, theo tài liệu của AC-6.
- Bật thêm khoá cấu hình (`suite_paths`, `suites_from_ci`, `model_carry_cmd`): hai khoá đầu Mạnh đã loại, khoá thứ ba chưa quyết.
- Sửa hồ sơ HT65: E2 và E4 của nó hứa số 3.10.0 nên sẽ đỏ; khai thay thế khi có PR chạm nó.
- Dòng chú thích «3.10.0» ở đầu `.github/workflows/acceptance-gate.yml`: sửa nó thì PR phải do Mạnh bấm gộp.
- Hai dòng đỏ sẵn của `check-lo-trinh.sh static` và hai ca đỏ sẵn M2-AC-5 của `gen-registry.test.mjs`.

## Known limits

## Notes
