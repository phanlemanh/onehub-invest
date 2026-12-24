---
schema_version: 1
feature: "Kho và hai máy chạy kit Delivery Loop 3.11.0 thay 3.10.0, nâng trong một khoảng ngừng cấp lượt chấm giữa đợt MSD, lùi được về 3.10.0"
slug: nang-kit-3-11-0
owner: phanlemanh@gmail.com
risk_tier: T3      # .claude/settings.json nằm trong risk_tiers.t3_paths
surfaces: [cli, docs]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-22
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
- AC-5: Given máy có gói 3.10.0 và 3.11.0, When quét `scripts/`, `.claude/` và chạy các test đọc gói kit, Then không đường gói nào còn trỏ 3.10.0; `don-hex-tho`, `design-floor-vung`, `reuse-plan` đạt và không ca nào bị bỏ; `gen-registry` có cùng tập ca đỏ với hai bản gói; `check-lo-trinh.sh static` không đỏ dòng nào ngoài hai dòng răng phủ vốn đỏ sẵn.
- AC-6: Given một cấu hình Claude Code tạm đang ở 3.10.0, When chạy `may/kit-may.py` để nâng rồi lùi, Then nâng dừng khi chưa sao lưu, hỏng giữa chừng thì chạy lại nâng nốt, kho khác không bị nâng; lùi đưa bộ dò và sổ cài về 3.10.0 và dời 3.11.0 khỏi bộ đệm, kể cả khi lùi sau một lượt đứt giữa chừng; sau đó một phiên mở ở worktree còn ghim v3.11.0 đưa 3.11.0 về lại thì lệnh kiểm đỏ và nêu tên gói, chạy lại lệnh lùi là sạch.
- AC-7: Given `docs/plan/nang-kit-3-11-0.md`, When giám sát đọc để làm khoảng ngừng, Then có đủ, đúng thứ tự và có câu «đạt khi»: điều kiện trước, ngừng cấp và xác nhận khe trống, sao lưu, gộp, nâng từng máy, lõi của đợt, lượt thử trước khi mở lại, và cách lùi cho riêng từng máy.

## Coverage

Trục là bảy chỗ bản nâng chạm (bảng «Đổi gì» của design doc), mỗi chỗ một AC. Tệp chép CI đếm từ khối `INIT-CI-COPY-LIST` của chính
kit, không liệt kê bằng trí nhớ. Công cụ ở AC-6 đã chạy trên hai máy thật ngày
23/12: M5 đạt, Mac mini dừng rồi lùi vì hai lỗi mà lượt diễn chưa bắt; bản vá có ca E6 riêng cho cả hai lỗi và cho lỗi thứ ba mà lượt chấm lại tìm ra (chợ đổi theo thẻ của worktree mở phiên), chưa chạy lại trên máy thật.

## Đường đo

- Lượt thử đầu tiên sau nâng chạy tới hết, không VIOLATION lạ · bước 8 của `docs/plan/nang-kit-3-11-0.md` · AC-7 (đo sau gộp, ngoài lượt chấm).
- Không ghim lại hồ sơ của nhánh đang mở · đã đo 22/12 trên 12 nhánh: 0; đo lại bằng `rang/do-ho-so-cu.cjs`, là điều kiện 5 trước khoảng ngừng · AC-7.

## Out of scope

- Chạy các lệnh cài, nâng, sao lưu trên M5 và Mac mini: làm trong khoảng ngừng, theo tài liệu của AC-7.
- Bật thêm khoá cấu hình (`suite_paths`, `suites_from_ci`, `model_carry_cmd`): hai khoá đầu Mạnh đã loại, khoá thứ ba chưa quyết.
- Sửa hồ sơ HT65: E2 và E4 của nó hứa số 3.10.0 nên sẽ đỏ; khai thay thế khi có PR chạm nó.
- Dòng chú thích «3.10.0» ở đầu `.github/workflows/acceptance-gate.yml`: sửa nó thì PR phải do Mạnh bấm gộp.
- Hai dòng đỏ sẵn của `check-lo-trinh.sh static` và hai ca đỏ sẵn M2-AC-5 của `gen-registry.test.mjs`.

## Hỏi ở Cổng Phạm vi

- **Hỏi-1.** Nếu phải lùi, công cụ dời 3.11.0 khỏi bộ đệm của Mac mini, nên kho kit `delivery-loop` và cấp user trên máy ấy cũng về 3.10.0
  tới khi cài lại. Khuyến nghị: **đồng ý**, vì bộ dò lấy bản cao nhất nên để lại là chưa lùi. Lối khác: chỉ lùi M5, Mac mini tiếp tục lẫn
  hai bản như từ 16:58 ngày 22/12.

## Known limits

- 3.11.0 tự bật chấm lại cùng lượt khi sản phẩm không đổi. Bản sửa chỉ thêm tệp mã mới chưa commit có thể bị coi là «không đổi», nên kết quả
  cũ được mang sang. Tắt nó phải sửa `_acceptance/config.yaml`, mà vòng này không chạm. Chỗ chặn duy nhất là lời dặn commit trước khi chấm.
- Từ 16:58 ngày 22/12, các lượt `s4` trên Mac mini (GT6, HT69, HT11, BT3) có thể đã ghép feature-loop 3.10.0 với acceptance-gate 3.11.0. Không
  chấm lại: theo diff, phần acceptance-gate không đổi phán quyết với cấu hình của kho; chưa đối chứng từng lượt.

## Notes

- Known limits — chọn ở Cổng Bằng chứng 2026-12-23:
  - Ngoài-1: ROADMAP còn ghi kho chạy kit 3.10.0 và luật không nâng giữa đợt; cập nhật sau lượt nâng thật.
  - Ngoài-2: trang lộ trình không cho thấy HT79 phải chờ HT72; HT72 đã vào `main` ngày 22/12.
  - Ngoài-3: phép đo E6 chưa có ca riêng cho câu báo «thiếu thư mục» của lệnh kiểm. Hết từ 23/12: đã bỏ câu ấy, vì thiếu thư mục thì bộ dò chọn bản khác và lệnh kiểm đã đỏ.
  - Ngoài-4: đối chứng «máy chỉ có 3.10.0» của E5 chỉ phân biệt được hai trong ba bộ test; `design-floor-vung` xanh với cả hai bản.
  - Ngoài-5: một ca thử lùi của E6 không kiểm lượt nâng đứng ngay trước nó.
  - AC-6: việc nâng bị ngắt đúng lúc chép lại một gói thì sót thư mục `3.11.0.tam-…` trong bộ đệm và lệnh lùi dừng. Hết từ 23/12: `lui` và `nang` tự dời thư mục ấy sang `~/.claude/sao-luu-ht79/`; có ca E6.
- Known limits — Mạnh nhận khi duyệt sửa công cụ 2026-12-23:
  - AC-6: mới thử với tám phiên Claude mở cùng lúc; Mac mini có 19.
  - AC-6: từ bản vá, lùi cần tải được thẻ v3.10.0 từ GitHub; mất mạng thì lệnh lùi dừng khi chưa đổi gì.
  - AC-6: chợ kit dùng chung cho mọi kho trên máy, nên lùi thì các kho khác cũng thấy 3.10.0.
- Known limits — thêm khi Mạnh đồng ý sửa AC-6 và chấm thêm một vòng, 2026-12-23, Mạnh nhận khi ký 2026-12-24:
  - AC-6: lệnh lùi không tự giữ được máy ở 3.10.0 khi còn nơi chưa ghim v3.10.0: các worktree lấy `main` (đang ghim v3.11.0), và trên Mac mini hai kho không ghim bản là `delivery-loop` và `zalo-lookup`. Lùi hẳn cần một PR đổi ghim (Mạnh ký), mọi worktree lấy `main`, và ghim tạm ở kho khác, theo phần B mục lùi của `docs/plan/nang-kit-3-11-0.md`. Trước lúc ấy lệnh kit gọi bằng đường `/3.10.0/` viết đủ, lệnh nào nhận `--ag-root` thì kèm cờ ấy.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-24:
  - Ngoài-2: ca «ngắt lúc chép» của E6 tự tạo thư mục chép dở, không lấy từ chỗ công cụ ghi thật; đổi cách chép thì phải đổi cả ca này.
  - Ngoài-3: ca «cả hai bản cùng hỏng» của E6 so sổ cài và bộ đệm, không so chợ kit dùng chung.
  - Ngoài-4: hai nơi mở phiên của E6 («worktree ghim v3.11.0» và «kho chưa ghim bản») là cùng một commit của chợ giả, nên kho chưa ghim chưa được thử riêng.
  - Ngoài-13: ROADMAP còn ghi kho chạy kit 3.10.0 và luật không nâng giữa đợt; cập nhật sau lượt nâng thật.
  - Ngoài-14: trang lộ trình không cho thấy HT79 phải chờ HT72; HT72 đã vào `main` ngày 22/12.
  - Ngoài-16: đối chứng «máy chỉ có 3.10.0» của E5 chỉ phân biệt được hai trong ba bộ test; `design-floor-vung` xanh với cả hai bản.
  - Ngoài-17: một ca thử lùi của E6 không kiểm lượt nâng đứng ngay trước nó.
