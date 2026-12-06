---
schema_version: 1
feature: Bộ thu số S06 chạy hết lượt (thoát 0, có dòng nấc), ghi và nạp mỗi batch đúng một lần, state và bản thu ở một gốc cố định ngoài mọi checkout, kèm công cụ ghép hai tệp state cũ không đổi nguồn
slug: s06-thu-so-goc-co-dinh
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-05
---

# Acceptance Contract: s06-thu-so-goc-co-dinh

## Context

Bốn vòng zt trên nhánh `zcode/zt-s06-goc-co-dinh` (gốc main 1d0c61b07, đỉnh 12e3f80c5); hồ sơ này bọc cả bốn (GS phán 05/12,
theo lệ `s06-duoi-test-chap-chon`), không sửa mã làn ZCode.

- **0512-2 (4c604cdd2).** Sau #667 mọi lượt lịch sập sau khi nạp (`ReferenceError`: kết quả của lượt khai `const` trong khối try,
  đọc ngoài khối) → thoát 1, mất dòng `[nấc]`. Số vẫn vào stg. Sửa: khai ngoài try; `main()` nhận cổng giả để test chạy hết main.
- **0512-4 (5c7a2056b).** Khối «flush cuối» ghi snapshot mà không rút batch → lệnh nạp cuối lượt ghi lại cùng batch (raw ghi hai
  lần, cùng giây thì ghi đè thư mục vừa ghi) rồi nạp hai lần. Có từ 02/11. Sửa một dòng rút batch sau khi ghi.
- **0512-10 (4dc689299, 3a128b5d1).** State và kho bản thu suy theo checkout gọi: lượt tay từ worktree ZV (02/11–06/11, 01/12)
  và lượt lịch từ checkout chính (từ 03/12) dùng hai state. Sửa: `gocThuSo()` — mặc định `~/.oneinvest/thu-so-s06`, `S06_GOC`
  đè cả gốc, `S06_STATE_DIR`/`S06_SNAP_ROOT` đè từng đường, đường tương đối bị từ chối.
- **0512-11 (12e3f80c5).** Công cụ `pipeline/gom-state-thu-so-s06.mjs` ghép hai tệp state (khoá một bên → lấy bên đó; hai bên →
  mục có giờ mới hơn), mặc định chạy thử, `--ghi` mới ghi, đích đã có thì dừng; runbook `collector/docs/runbook-thu-so-s06.md`.

Đo trên máy thu 05/12 13:26 (chạy thử, chỉ đọc): state cũ 15.194 mục, mới 94, trùng 0, sau ghép 15.288, có số 13.884 = số có số
trong stg. Không lượt thu nào trong 07/11–30/11 (zt đối chiếu sổ lượt, seenAt, log tay).

## Criteria

- AC-1: Given tệp test bộ thu ở HEAD chép ra thư mục tạm, không DATABASE_URL, When chạy, Then đúng 64 ca qua, 0 đỏ, có đủ năm ca có
  tên: lượt lành chạy hết main thoát 0 với dòng `[nấc]`; batch cuối lượt ghi raw đúng một lần và nạp đúng một lần; ca đỏ
  ReferenceError của #667; `gocThuSo`; tiến trình thật gọi từ hai chỗ đặt script cùng đọc state ở gốc cố định. Và Given cùng bản
  chép mà bỏ dòng rút batch của 0512-4, Then đúng một ca đỏ là ca «ghi một lần»; Given gốc trả về ROOT của checkout, Then ca tĩnh
  0512-10 đỏ.
- AC-2: Given hai tệp state giả (cũ ba mục, mới hai mục, một khoá trùng với bên mới có giờ mới hơn), When chạy công cụ ghép thật,
  Then chạy thử thoát 0 và không tạo đích (cả thư mục đích); `--ghi` thoát 0 và đích có bốn mục, khoá trùng lấy mục bên mới;
  `--ghi` lần hai thoát 3, đích không đổi byte nào; sha256 hai nguồn trước bằng sau; không sót tệp tạm; và tệp test của công cụ
  10/10.
- AC-3: Given máy thu với bốn chỗ dữ liệu cũ (state và bản thu của worktree ZV, bản thu của checkout chính), When chụp danh sách tệp
  + sha256, chạy công cụ ghép ở chế độ chạy thử trên hai tệp state thật, rồi chụp lại, Then không tệp nào có trước bị mất hay đổi
  sha256, mỗi chỗ có ít nhất một tệp, công cụ in «KHỚP» cho sha256 cả hai nguồn. Phép đo chỉ in số tệp và băm gộp, không in đường.
  Cùng lệnh là «lệnh kiểm sau» của tờ áp.
- AC-4: Given cụm PostGIS dùng một lần, When chạy tệp test có DB của danh sách việc (`thu-so-s06-viec.test.mjs`, nay trỏ state sang
  thư mục tạm), Then 8/8 qua.
- AC-5: Given máy thu và khoá s4, When chạy itest đầu-cuối (Chrome thật ngoài màn hình, máy chủ giả local, lược đồ tạm), Then ba
  kịch bản qua: lượt lành thoát 0, 429 thoát 2, SIGTERM thoát 130.
- AC-6: Given tờ áp `ap.md` của hồ sơ, When soát, Then có đủ năm mục (lệnh áp, số chạy thử 15.194 + 94 → 15.288, sao lưu trước, cách
  lùi, lệnh kiểm sau) và thứ tự bốn bước «PR vào main → zt chép state → báo GS → GS kéo main».

## Coverage

- Trục đường ra của main: lượt lành · chặn (captcha) · lối ra sớm · tín hiệu × có/không ghi lại batch. AC-1 qua năm ca có tên; tệp
  test còn các ca 429, CDP chết, lối ra sớm (chạy trong 64 ca, không ghim tên). Lượt thật trên nguồn: ngoài phạm vi — sau triển
  khai, đọc dòng `[nấc]` của lượt lịch kế (tờ áp, Lệnh kiểm sau).
- Trục gốc: mặc định HOME · S06_GOC · S06_STATE_DIR/S06_SNAP_ROOT · đường tương đối (từ chối): ca `gocThuSo` của AC-1.
- Trục ghép: khoá một bên cũ · một bên mới · hai bên (cũ mới hơn · mới mới hơn · hoà) × chạy thử · ghi · ghi lần hai · nguồn đổi
  giữa chừng · nguồn hỏng. AC-2 chạy công cụ thật trên ba ô chính; các ô còn lại trong 10 ca của tệp test.
- Dữ liệu cũ: AC-3 trên dữ liệu thật của máy thu, có đối chứng trước/sau. Chép thật (`--ghi`) không chạy trong S4 — là bước áp.
- DB: AC-4 trên cụm dùng một lần; AC-5 dùng DB :5433 qua lược đồ tạm (mã itest cố định cổng) nên chỉ chạy khi giữ s4.

## Out of scope

- Khoá lượt của wrapper (`scripts/thu-so-s06-run.sh`) và bước bù `pipeline/bu-seller-v5.mjs` chưa theo gốc mới: không gây chạy
  chồng hay gọi lại số đã có (LL soát mã 05/12: mọi lượt lịch qua cùng một wrapper; hàng việc loại tài khoản có số theo stg); mở
  việc sau.
- Chép hay dời bản thu thô cũ: không làm — đã nạp đủ vào stg (phán GS 05/12).
- Wrapper, plist, nhịp launchd, ExitTimeOut: không đổi.

## Notes

- Mọi phép đo trừ AC-3, AC-5 chạy trên bản chép `git archive HEAD pipeline collector/docs` dưới thư mục tạm, không DB, không mạng.
- AC-3 và AC-5 chỉ chạy trên máy thu (Mac mini); trên M5 AC-3 thoát 2 «RAW-KHONG-DO-DUOC».
- Chữ ký Cổng Bằng chứng phủ luôn bước áp ở `ap.md` (ghép state lên gốc mới), theo đúng thứ tự trong đó.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-05:
  - Ngoài-2: Lệnh kiểm sau 1 của tờ áp không đọc tệp đích sau lượt ghép thật; lúc áp phải đếm tay số mục trong đích và đặt cạnh 15.288.
  - Ngoài-3: Gốc mới dùng Chrome profile trống, nên lượt lịch đầu sau khi kéo main có thể gặp thử thách của nguồn và thoát 2.
