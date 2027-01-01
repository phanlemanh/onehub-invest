---
schema_version: 1
feature: "Kho và hai máy chạy kit Delivery Loop 3.12.0 thay 3.10.0, nâng thẳng trong một khoảng ngừng của đợt MSD, lùi được về 3.10.0"
slug: nang-kit-3-12-0
owner: phanlemanh@gmail.com
risk_tier: T3      # .claude/settings.json nằm trong risk_tiers.t3_paths
surfaces: [cli, docs]
status: signed-off
approved_by: Mạnh
approved_at: 2027-01-01
design_doc: docs/superpowers/specs/2027-01-01-nang-kit-3-12-0-design.md
---

# Acceptance Contract: nang-kit-3-12-0

## Context

Hàng HT128, đợt `msd-nam-vong`, thay cho HT79 nâng kit 3.11.0. Mạnh 01/01/2027: «Đồng ý nâng thẳng kit 3.12.0, hỏng thì lùi 3.10.0». PR này chỉ đổi kho; cài gói
trên hai máy làm trong khoảng ngừng do giám sát báo, theo `docs/plan/nang-kit-3-12-0.md`. Công cụ, phép đo và tài liệu lấy từ nhánh `fix/va-cong-cu-nang-kit` của
HT79 (PR 848, đóng không gộp).

## Criteria

- AC-1: Given `.claude/settings.json` ở đầu nhánh, When so với bản ở `main`, Then `ref` của chợ `delivery-loop` là `v3.12.0` và không khoá nào khác đổi (quyền, hook, danh sách gói).
- AC-2: Given danh sách chép CI của gói acceptance-gate ở thẻ `v3.12.0`, bỏ nhãn `tin_hieu` mà kho không khai, When so từng tệp trong kho với băm git của thẻ, Then cả 34 tệp trùng, không tệp nào phải chép lại.
- AC-3: Given cùng một cây kho, When chạy lưới trước-gộp bản 3.10.0 và bản của nhánh với cùng `--base`, Then hai bản cùng mã thoát và in cùng tập dòng; bản chép thiếu `lib/khoa-mac-dinh.cjs` thì lưới nói ra tệp thiếu.
- AC-4: Given diff của nhánh so với `main`, When liệt kê tệp đổi, Then không tệp nào là `_acceptance/config.yaml`, workflow CI hay hồ sơ khác.
- AC-5: Given một máy chỉ có gói 3.12.0, When quét `scripts/`, `.claude/` và chạy các test đọc gói kit, Then không đường gói nào còn trỏ 3.10.0 hay 3.11.0; `don-hex-tho`, `design-floor-vung`, `reuse-plan` đạt và không ca nào bị bỏ; `gen-registry` có cùng tập ca đỏ với cây trước nhánh; `check-lo-trinh.sh static` không đỏ dòng nào ngoài hai dòng răng phủ vốn đỏ sẵn.
- AC-6: Given một cấu hình Claude Code tạm có bản ghi ở 3.10.0, chợ ở v3.10.0, v3.11.0, bản cao hơn 3.12.0 hay mã chưa phát hành mà vẫn ghi 3.12.0, bộ đệm có hoặc không có sẵn 3.11.0, When chạy `may/kit-may.py` để nâng rồi lùi, Then nâng luôn ra đúng 3.12.0, dừng khi chưa sao lưu hay mất mạng mà chưa đổi gì, tự làm lại khi chợ bị kéo về bản cũ, hỏng giữa chừng thì chạy lại nâng nốt, kho khác không bị nâng; lùi đưa bộ dò và sổ cài về 3.10.0 và dời cả 3.11.0 lẫn 3.12.0 khỏi bộ đệm, kể cả sau một lượt đứt giữa chừng; sau đó một phiên mở ở worktree còn ghim v3.11.0 hay v3.12.0 đưa bản ấy về lại thì lệnh kiểm đỏ và nêu tên gói, chạy lại lệnh lùi là sạch.
- AC-7: Given `docs/plan/nang-kit-3-12-0.md`, When giám sát đọc để làm khoảng ngừng, Then có đủ, đúng thứ tự và có câu «đạt khi»: điều kiện trước, tắt tự gộp và ngừng cấp, xác nhận khe trống, sao lưu, gộp, nâng từng máy, lõi của đợt, lượt thử trước khi mở lại và bật lại tự gộp, và cách lùi cho riêng từng máy.
- AC-8: Given một đợt giả đang chạy, tự gộp bật, có hàng đã ký chưa gộp và một mục chờ bấm gộp, When chạy đúng các lệnh dừng và khởi lại bộ phát lịch ghi trong tài liệu, ở phần nâng (3.10.0 sang 3.12.0) và ở phần lùi (3.12.0 về 3.10.0), Then bộ phát lịch sống ở đúng bản đích, tự gộp được bật lại và mục chờ còn nguyên; bỏ bước tắt tự gộp hay bước cất mục chờ thì nó chết ngay nhịp đầu.

## Coverage

Trục là tám chỗ bản nâng chạm (bảng «Đổi gì» của design doc), mỗi chỗ một AC. Tệp chép CI đếm từ khối `INIT-CI-COPY-LIST` của chính kit, không liệt kê bằng trí nhớ.
Hình máy ở AC-6 lấy từ lệnh `xem` chạy trên Mac mini ngày 01/01/2027 (bản ghi 3.10.0, chợ v3.11.0, bộ đệm có cả năm gói 3.11.0). Tính tự kéo chợ của lệnh `claude` lấy từ lượt diễn thật cùng ngày. Hai điều kiện làm bộ phát lịch chết ở
AC-8 đọc từ mã của kit và đã dựng lại bằng danh sách hàng thật của đợt.

## Đường đo

- Bộ phát lịch của đợt sống sau khi khởi lại · bước 6 của `docs/plan/nang-kit-3-12-0.md` · AC-8 chứng trước trong đợt giả.
- Lượt thử đầu tiên sau nâng chạy tới hết, không VIOLATION lạ · bước 8 của tài liệu · AC-7 (đo sau gộp, ngoài lượt chấm).
- Không ghim lại hồ sơ của nhánh đang mở · `rang/do-ho-so-cu.cjs`, là điều kiện 5 trước khoảng ngừng · AC-7.

## Out of scope

- Chạy các lệnh cài, nâng, sao lưu trên M5 và Mac mini: làm trong khoảng ngừng do giám sát báo. Mạnh 01/01/2027: «Nâng kit xong mới nối lại đợt», nên không chờ ZC43, ZC40, AC7.
- Sửa lỗi vòng nạp của bộ phát lịch: là mã của kit, báo về kho kit. Ở đây chỉ có đường tránh (AC-8).
- Bật thêm khoá cấu hình (`suite_paths`, `suites_from_ci`, `model_carry_cmd`, `suc_khoe.dot_dung_phut`): giữ mặc định của kit.
- Sửa hồ sơ HT79 và HT65: các eval của chúng hứa số 3.11.0 và 3.10.0 nên sẽ đỏ; khai thay thế khi có PR chạm chúng.
- Dòng chú thích «3.10.0» ở đầu `.github/workflows/acceptance-gate.yml`: sửa nó thì PR phải do Mạnh bấm gộp.
- Hai dòng đỏ sẵn của `check-lo-trinh.sh static` và hai ca đỏ sẵn M2-AC-5 của `gen-registry.test.mjs`.

## Known limits

- Bộ phát lịch của cả 3.10.0 lẫn 3.12.0 chết ở nhịp đầu nếu khởi lại lúc tự gộp đang bật và có hàng đã ký chưa gộp, hoặc còn mục chờ bấm gộp. Chưa có bản kit nào sửa.
  Khoảng ngừng có đường tránh (AC-8); máy khởi động lại ngoài khoảng ngừng thì giám sát vẫn phải làm tay đúng trình tự ấy.
- Từ lúc tắt tới lúc bật lại tự gộp, đợt không tự gộp PR nào.
- Từ 3.12.0, chấm lại cùng lượt giữ các lỗi lượt trước đã tìm ra, và tệp chưa commit được tính là đã đổi, nên vài lượt sẽ chạy lại nhiều eval hơn 3.11.0.
- Nâng và lùi đã diễn bằng lệnh `claude` thật ngày 01/01/2027, trong thư mục cấu hình tạm trên Mac mini, 70 bản ghi. Chưa diễn trên M5. E6 chạy lại được mọi lúc nhưng dùng lệnh giả
  giữ các tính đã thấy của lệnh thật.
- `rang/do-ho-so-cu.cjs` (điều kiện 5 trước khoảng ngừng) không có phép đo riêng; nó gọi đúng hàm của lưới kho.
- E1 và E4 so nhánh với chỗ tách khỏi `main`, nên chỉ có nghĩa trước khi gộp. Ai chấm lại hồ sơ này sau khi gộp thì E4 đỏ vì không còn tệp nào đổi.
- Công cụ mới thử với tám phiên Claude mở cùng lúc ở bản HT79; Mac mini có nhiều hơn.
- Lùi và nâng đều cần mạng để tải thẻ từ GitHub; mất mạng thì dừng khi chưa đổi gì. Chợ kit dùng chung, nên lùi thì các kho khác trên máy cũng thấy 3.10.0.
- Lệnh lùi không tự giữ được máy ở 3.10.0 khi còn worktree ghim bản khác hay kho không ghim bản; lùi hẳn theo phần B của tài liệu.

## Notes

- Known limits — chọn ở Cổng Bằng chứng 2027-01-01:
  - Điều kiện 5 (AC-7): lúc chấm, lệnh kiểm trước khoảng ngừng in thừa một dòng tổng nên làm đúng chữ thì không bao giờ đạt. Dòng lệnh đã sửa ngay sau chữ ký và chạy thử đạt; không phép đo nào chạy riêng lệnh này.
  - Ngoài-1: Giao diện đổi sau này thì kết quả của phép đo E5 vẫn được coi là còn mới, dù có thể không còn đúng.
  - Ngoài-2: Trang thẻ Cổng Phạm vi cũ trong lịch sử hồ sơ còn nói việc nâng phải chờ ZC43, ZC40, AC7; điều kiện đó đã bỏ.
  - Ngoài-4: Phép đo E8 chỉ soát tài liệu có câu «đã dừng hẳn», không đo việc chờ bộ phát lịch cũ tắt.
  - Ngoài-5: Phép đối chứng của E5 gộp chung ba tệp test, trong đó một tệp cho cùng kết quả ở cả hai bản kit.
  - Ngoài-6: Ở chiều nâng, phép đo E6 không nhận ra khi bản ghi cài đặt của kho khác bị mất; chiều lùi thì có.
