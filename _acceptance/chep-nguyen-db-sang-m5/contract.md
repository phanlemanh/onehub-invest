---
schema_version: 1
feature: Một lệnh trên máy thu chép nguyên DB máy thu sang M5 qua cầu Thunderbolt bằng khoá đẩy sẵn có — băm khớp hai đầu, nạp vào DB riêng tên cố định có giờ chép, không đè DB đang dùng (HT32)
slug: chep-nguyen-db-sang-m5
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [cli]
status: signed-off
design_doc: docs/superpowers/specs/2026-11-30-chep-nguyen-db-sang-m5-design.md
approved_by: Mạnh
approved_at: 2026-11-30
---

# Acceptance Contract: chep-nguyen-db-sang-m5

## Context

Hàng HT32 (dãy P4). Cổng Đáng: Mạnh «Theo khuyến nghị» 30/11 08:21Z. Luật nền: PR #618 — DB máy thu, kể cả tầng A, được
chép NGUYÊN sang M5 qua đường nội bộ Mac mini → M5; mọi chỗ khác tầng A giữ nguyên. Đường đẩy HT25 không có trong `main`
(nhánh đã cắt), bước nhận HT25 đang cài trên M5 soát tầng A nên một bản chép nguyên sẽ đỏ. Hàng dựng mới trong vùng
`scripts/chep-db-sang-m5*`, chép lại phần cơ học dùng được của HT25, dùng lại khoá đẩy và dòng `authorized_keys` sẵn có.

## Acceptance Criteria

- **AC-1** Given `~/.config/onehub/hai-may.env` của lượt, When chạy lệnh đẩy với cấu hình thiếu một khoá hay `VAI` khác
  `may-thu`, hoặc với địa chỉ M5 không nằm trên giao diện cầu, Then lệnh thoát 2 nêu tên khoá thiếu (hay «VAI»), hoặc thoát 3
  nêu «cầu Thunderbolt», trước khi dump và không gọi ssh; và lời gọi ssh lệnh dựng (cấu hình đủ) có `-F /dev/null`,
  `IdentitiesOnly=yes`, `IdentityAgent=none`, `-i <KHOA_DAY>`, không bao giờ chứa `KHOA_DUNG`.
- **AC-2** Given DB nguồn của lượt, When lệnh đẩy dump, Then `pg_dump` chạy với `--snapshot` của chính giao dịch
  `REPEATABLE READ READ ONLY` đã đếm, `ke.json` mang sha256 của dump, `chep_luc`, DB nguồn và đếm từng bảng thường của
  `public`; một dòng ghi chen giữa lúc đếm và lúc dump không làm đếm lệch dump; sửa một byte dump sau khi ghim → lệnh thoát
  khác 0 nêu «sha256» trước khi mở kết nối.
- **AC-3** Given bước nhận chạy với vai `may-thu` trên DB lượt `oneinvest_suite_*`, When nhận một bản chép đúng, Then sha
  khớp, `pg_restore` vào `<đích>_moi`, `ANALYZE` chạy (`last_analyze` của `sale_offers` có giá trị), đếm từng bảng bằng
  `ke.json`, `COMMENT ON DATABASE` của đích là JSON có `chep_luc` và `sha256` đúng lượt, đích cũ thành `<đích>_cu` (đúng một
  bản cũ); bước nhận từ chối mọi đầu vào không do lệnh đẩy tạo — luồng tar có tệp thứ ba, tên tệp khác
  `oneinvest.dump`/`ke.json`, `ke.json` sai khuôn, sha256 đối số khác sha256 trong `ke.json` hay khác sha256 tệp — trước
  `pg_restore`; và một tên đích không mang tiền tố `oneinvest_suite_` trên vai `may-thu` (gồm `oneinvest`) bị từ chối trước mọi
  lệnh DB.
- **AC-4** Given ma trận viết trước sáu chặng lỗi của bước nhận — sha lệch, `pg_restore` hỏng, đếm lệch, giữa hai lần đổi tên,
  đổi tên bị từ chối vì còn kết nối, luồng vào bị cắt — When mỗi ca chạy, Then DB đích đúng tên còn nguyên (vân tay số dòng
  trước = sau), `<đích>_moi` không còn, thông điệp ghim tên chặng; `lui` sau đó đổi bản cũ thành đích và gọi lại thì đổi về.
- **AC-5** Given một lượt đẩy xanh và một lượt đỏ ở chặng nhận, When lượt kết thúc, Then thư mục tạm của lượt trên máy thu và
  thư mục đến của lượt bên nhận không còn; tệp và thư mục khác cùng cha (cấy trước lượt) còn nguyên.
- **AC-6** Given M5 thật qua cầu và bước nhận của kho chép vào một đường TẠM trên M5 bằng `chep-db-sang-m5-kiem.mjs thu-nhan`
  (bản đang cài ở đường `command=` không bị đè), When chạy `chep-db-sang-m5-kiem.mjs khoa`, Then sha256 bước nhận ở đường
  `command=` và sha256 `authorized_keys` M5 trước = sau lệnh; bước nhận ở đường tạm, gọi với `SSH_ORIGINAL_COMMAND` là từng lệnh
  ngoài đúng `nhan <sha256>`, `trang-thai`, `lui` (shell, `ls`, lệnh con có `;` hay `$(…)`, không lệnh, lệnh con kèm đối số thừa như tên DB) và khi không đi qua
  `command=`, đều từ chối, không có `uid=` trong đầu ra; dùng khoá đẩy, shell, `scp`, chuyển cổng `-L` bị từ chối (dòng
  `restrict` sẵn có).
- **AC-7** Given DB máy thu thật và khoá s4 của đợt do lượt giữ, When chạy một lượt đẩy thật tới bước nhận ở đường tạm trên M5
  (`chep-db-sang-m5-kiem.mjs that`) với đích thử `oneinvest_may_thu_thu`, Then sha256 bước nhận tự tính trên byte nhận được bằng
  sha256 máy thu tính trên tệp dump (hai phép tính độc lập, in cả hai), đếm từng bảng khớp, `chep_luc` đọc được bằng
  `shobj_description`; một luồng sửa một byte gửi tới cùng bước nhận bị từ chối nêu «sha256» và đích thử giữ oid; DB `oneinvest` của
  M5 giữ nguyên oid và tập DB khác của M5 không đổi ngoài đích thử; trong chặng dump không phiên nào khác trên DB máy thu chờ khoá
  quá 30 giây (lấy mẫu `pg_stat_activity`); lệnh in giây từng chặng, giây chặng dump và số phiên chờ khoá được ghi vào ADR-0019;
  cuối lượt lệnh xoá đích thử và đường tạm do chính lượt tạo.
- **AC-8** Given kho tại HEAD, When chạy `chep-db-sang-m5-kiem.mjs tai-lieu`, Then `docs/adr/0019-chep-nguyen-db-sang-m5.md`
  và `docs/ops/hai-may.md` có lệnh đẩy, lệnh kiểm, lệnh lùi, tên đích cố định, cách đọc giờ chép, số đo dump; không tệp được
  theo dõi nào trong kho chứa địa chỉ cầu, người dùng hay tên máy M5, hay đường khoá đọc từ `hai-may.env` của máy (chiều đỏ:
  cấy một giá trị vào bản sao tạm thì nêu tệp).

- **AC-9** Given hồ sơ áp `_acceptance/chep-nguyen-db-sang-m5/ap.md`, When đọc trước chữ ký Cổng Bằng chứng, Then hồ sơ có đủ năm
  thứ: lệnh áp (`chep-db-sang-m5-kiem.mjs cai` — cài bước nhận vào đường `command=` đọc từ dòng `authorized_keys` sẵn có, rồi
  một lượt đẩy thật vào `oneinvest_may_thu`), số chạy thử (của AC-7), sao lưu bản nhận cũ trên M5 (`cai` tự sao lưu, in đường),
  cách lùi về bản cũ (`chep-db-sang-m5-kiem.mjs lui-nhan`), lệnh kiểm sau (`khoa` + `trang-thai`); `cai` thoát khác 0 nêu
  «authorized_keys» khi dòng khoá đẩy không có hay có hai dòng, không sửa tệp ấy; và `cai` chạy trước khi `ap.md` ghi chữ ký thì
  thoát khác 0 nêu «chưa ký».

## Coverage

Trục (bảng phủ ca trong design doc): chặng đẩy (6: cấu hình · cầu · dump · ghim · gửi · dọn) × chặng nhận (8: vai · sha · nạp ·
ANALYZE · đếm · ghi giờ · đổi tên · dọn) × khoá (đẩy · quản trị · soát) × DB đích M5 (`oneinvest_may_thu` · `_moi` · `_cu` ·
`oneinvest` không chạm).
- Cấu hình, cầu, khoá trong lệnh đẩy → AC-1; dump + ghim → AC-2; nạp, ANALYZE, đếm, ghi giờ, đổi tên → AC-3; sáu chặng lỗi
  → AC-4; dọn → AC-5; khoá trên M5 → AC-6; lượt thật và `oneinvest` không chạm → AC-7; tài liệu và giá trị riêng máy → AC-8; cài lên
  đường `command=` (bước áp) → AC-9.
- Khoá soát (`soat.sh`) không bị đụng: AC-6 so sha256 `authorized_keys` trước = sau.

## Đường đo

- «M5 nhận bản chép, băm khớp» — số từ `trang-thai` của bước nhận trên M5 (sha256 của DB đích = sha256 `ke.json` của lượt) ·
  AC-7 bảo đảm.
- «lệnh đẩy chỉ chạy được bằng khoá đẩy» — số từ `chep-db-sang-m5-kiem.mjs khoa` (mọi lệnh ngoài ba lệnh con bị từ chối) và
  lời gọi ssh của lệnh đẩy (AC-1) · AC-6, AC-1 bảo đảm.

## Out of scope

- Cài bước nhận vào đường `command=` và lượt đẩy thật vào `oneinvest_may_thu` trong S3/S4 — đó là bước ÁP sau chữ ký (AC-9).

- Chạy định kỳ (plist, cron) — cần lời riêng của Mạnh.
- Đổi eval của hàng khác (`pipeline_that`, probe `*_ban_chep`) sang đọc `oneinvest_may_thu` trên M5 — hàng sau.
- Xoá `oneinvest_m5_cu_2611`, `oneinvest` chép tay 26/11 hay DB lượt cũ trên M5 — xoá dữ liệu, cần lời riêng.
- Bản chép đã lọc và bộ soát tầng A (HT18), gộp nhánh HT25.
- Thêm khoá mới hay sửa `authorized_keys` trên M5.

## Notes

- Ràng buộc GS 30/11: cài bước nhận lên M5 bằng khoá quản trị là bước ÁP, chỉ sau chữ ký Cổng Bằng chứng, theo `ap.md`; trong
  S3/S4 bước nhận chỉ thử ở đường tạm. Không thêm khoá, không sửa dòng `authorized_keys`; nếu buộc phải đổi dòng `command=` thì
  dừng và nêu thành một câu riêng cho Mạnh ở thẻ.
- AC-6, AC-7 chạy trên M5 thật qua cầu (lệnh kiểm ngoài CI, `long_running`); AC-1..AC-5, AC-8 chạy trên máy thu, itest dùng DB
  lượt `oneinvest_suite_*`, không ghi DB `oneinvest`.
- Mọi giá trị riêng máy chỉ ở `~/.config/onehub/hai-may.env` và `CLAUDE.local.md`; kho dùng chỗ giữ `<địa chỉ cầu M5>`,
  `<khoá đẩy>`, `<khoá quản trị>`.
- Known limits — chọn ở Cổng Bằng chứng 2026-11-30:
  - Ngoài-1: Một phiên khác không giữ khoá vẫn có thể chạy lượt chép DB thật trên máy thu nếu không đặt biến tên dãy. Khi hàng chuyển sang dãy khác, lệnh kiểm cũng báo đỏ oan.
  - Ngoài-2: Khi M5 chưa có bản nhận cũ, lệnh cài vẫn báo đã sao lưu một tệp không tồn tại. Về sau lệnh lùi sẽ báo không có bản sao lưu.
  - Ngoài-3: Nếu đĩa máy thu đầy lúc dump, lệnh sập và để lại tệp dump dở có dữ liệu nhạy cảm trên đĩa máy thu. Phải xoá tay thư mục lượt đó.
  - Ngoài-4: Phép kiểm có thể báo đạt dù khoá đẩy hỏng hẳn, nên chưa chứng minh được rằng chính dòng giới hạn khoá mới là thứ chặn. Việc chặn lệnh lạ vẫn có tác dụng.
  - Ngoài-5: Nếu hai lệnh tới M5 trùng một khoảnh khắc, chúng có thể chạy song song và lệnh lùi có thể đổi tên DB giữa lúc đang nhận. Hiếm khi xảy ra vì chỉ một người vận hành.
  - Ngoài-6: Lệnh cài báo đã sao lưu bản cũ dù không có bản nào, nên lời báo sai và lệnh lùi sau đó báo thiếu bản sao lưu.
  - Ngoài-7: Các phép kiểm khẳng định không có lệnh nguy hiểm nào được chạy có thể xanh dù bộ đếm hỏng. Hành vi thật của sản phẩm không đổi.
  - Ngoài-8: Ba phép thử từ chối của khoá đẩy báo đạt cả khi chỉ vì không kết nối được M5, nên chưa phân biệt được bị chặn đúng hay mất kết nối.
  - Ngoài-9: Tài liệu vận hành có thể thiếu con số giây chặng dump thật mà phép kiểm vẫn báo đạt. Người vận hành chưa biết lệnh chép mất bao lâu.
  - Ngoài-10: Một phép kiểm chứng minh lệnh cài không sửa tệp khoá của M5 luôn xanh, nên không bắt được lỗi nếu có.
  - Ngoài-11: Phép thử dùng đầu ra giả của lệnh cài trên M5, nên lệch định dạng thật có thể không bị bắt. Lần cài thật trên M5 sẽ lộ ra.
