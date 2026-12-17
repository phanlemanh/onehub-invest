---
schema_version: 1
feature: Sửa đồng bộ danh bạ lên cloud — bốn bảng chiếu tính sẵn trên máy thu, làm tươi theo tuổi, sync không đọc view chậm, soát số tầng đúng, đo một lượt sync trên bản chép M5 dưới trần 1.500 s
slug: danh-ba-len-cloud-sua-dong-bo
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [cli, db]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-17
design_doc: docs/superpowers/specs/2026-12-17-danh-ba-len-cloud-sua-dong-bo-design.md
---

# Acceptance Contract: danh-ba-len-cloud-sua-dong-bo

## Context

Áp DN4 (`_acceptance/danh-ba-len-cloud/ap.md`) ngày 16/12 dừng ở hai chỗ: lượt sync launchd quá trần 1.500 s hai lần ở pha đọc vì
năm view chiếu tính lúc đọc (riêng số tin theo toà hơn 5 phút; thuộc tính 310 nghìn căn tính hai lần), và phép đếm mã dự án viết
trần ra 107.180 ở cột tầng vì 805/814 mã dự án là chuỗi số. Máy thu đã lùi (lượt 17:24Z xanh 618,6 s); cloud giữ bốn bảng rỗng và
quyền `sync_swap`. Vòng này sửa đường máy thu và bộ soát; áp lại là lời riêng của Mạnh theo `ap.md` của hồ sơ này. Thiết kế:
`design_doc`.

## Bảng phủ ca (số từ lượt áp 16/12 trên DB máy thu; ô «đo ở S4» chấm trên bản chép M5)

| Ô | Số | Ai đọc đầu ra này phía sau | AC |
|---|---|---|---|
| Toà trong bản chiếu (`registry_buildings`, view sống) | 913 | sync, data-api | AC-3 |
| Căn trong bản chiếu | 310.390 + 2 gộp | sync → `/v1/properties` | AC-1, AC-6 |
| Dòng số tin theo toà | 1.023 | sync → `activeListingCount` | AC-1 |
| Dòng mã băm | đo ở S4 | sync → chặn mã ở data-api | AC-1, AC-6 |
| Lượt sync thật gần nhất (8 lượt 16/12 18:06Z–21:33Z) | 580,8–624,5 s; stage 291–325 s; tráo 115–132 s; 1,439 triệu dòng | trần 1.500 s | AC-6 |
| Mã dự án nguồn toàn chữ số (bỏ `du_an/`) | 805/814 | bộ soát chữ rõ | AC-5 |
| Giá trị tầng trùng một mã số trơn | 107.180 (15 mã) | bộ soát chữ rõ | AC-5 |
| Máy thu đã áp 173 mà chưa áp 175 | ca lỗi 16/12 | sync | AC-3 |

## Criteria

- AC-1 (bảng tính sẵn): Given DB thử sau 173, 174, 175 và một lần `lam_tuoi_ban_chieu()`, When so bốn bảng `registry_building_names`,
  `registry_units`, `registry_code_hashes`, `registry_building_listing_counts` với view tính tương ứng, Then mỗi cặp khớp từng dòng
  (hiệu hai chiều 0), cột đúng danh sách cho phép của bản chiếu, khoá chính như bảng cloud; `registry_buildings` vẫn là view; áp
  175 lần hai không lỗi và không đổi số dòng.
- AC-2 (làm tươi bằng bảng tạm rồi đổi tên): Given bốn bảng đã có dòng, When gọi `lam_tuoi_ban_chieu()` mà máy thiếu khoá
  `onehub.danh_ba_khoa`, Then hàm báo lỗi gọi tên khoá và bốn bảng cùng dòng phiên không đổi; When một phiên đọc đang mở giao dịch
  trên `registry_units` suốt lúc làm tươi, Then phiên ấy đọc trọn bản cũ không bị chặn, còn làm tươi dừng ở lỗi `lock_timeout` trong
  ≤ 5 s cộng thời gian dựng, bốn bảng giữ bản cũ; không phiên nào giữ bảng thì làm tươi xong, lần đọc sau thấy trọn bản mới, không
  còn bảng `_moi` hay `_cu` nào.
- AC-3 (sync không đọc view chậm): Given `sync-cloud` với cloud giả, When bảng chiếu mới ở máy thu là view (đã áp 173, chưa áp 175)
  hoặc là bảng nhưng chưa làm tươi, Then lượt bỏ qua đúng bốn bảng ấy với một dòng nêu lý do, không tráo bảng rỗng, các bảng khác
  chép như cũ; đã làm tươi thì bốn bảng chép trọn; bản chiếu cũ hơn 48 giờ thì có thêm một dòng cảnh báo.
- AC-4 (làm tươi theo tuổi trong tác vụ cloud-sync): Given `pipeline/lam-tuoi-ban-chieu.mjs --neu-cu <giây>`, When máy chưa áp 175, bản chiếu còn
  non, hay bản chiếu đã cũ, Then lần lượt: in dòng bỏ qua và thoát 0 · in dòng bỏ qua và thoát 0 · làm tươi rồi in số dòng mỗi bảng
  và số giây; và `scripts/cloud-sync.sh` gọi bước này SAU bước `sync-cloud` với ngưỡng `CLOUD_SYNC_CHIEU_TUOI_GIAY` mặc định 72.000,
  không qua `job_run`: làm tươi lỗi hay quá giờ thì tác vụ in một dòng `JOB WARN [cloud-sync] bước lam-tuoi-ban-chieu` và mã thoát
  của tác vụ vẫn bằng mã của lượt sync.
- AC-5 (soát cột tầng của căn): Given bản chiếu có giá trị tầng bằng một mã dự án toàn chữ số dài không quá N chữ số (N = số chữ số của tầng
  số lớn nhất trên DB lúc soát), When soát chữ rõ trước khi gửi, Then không chặn; cấy một mã số dài hơn N chữ số vào cột tầng → chặn
  nêu `registry_units.floor`; cấy một mã có chữ cái vào cột tầng → chặn; cấy một mã dự án viết trần (bỏ `du_an/`) vào tên toà hay tên
  bí danh → chặn nêu bảng.cột; thông điệp không in giá trị.
- AC-6 (đo trên bản chép M5): Given DB lượt chép từ bản DB máy thu trên M5, áp 173, 174, 175 với khoá thử, When chạy
  `pipeline/scripts/do-sync-ban-chieu.mjs`, Then làm tươi xong và in số phút (ghi vào bằng chứng; quá 10 phút thì ghi Known limits), lượt kho trên trọn FILL (có bốn bảng
  chiếu) qua soát với 0 chặn, in số dòng mỗi bảng và số giây từng pha; tổng ước một lượt sync trọn = pha máy thu đo × hệ số máy (max của 1,25 và tỉ số pha đọc
  tám lượt thật trên pha đọc cùng bảng đo ở M5) + phía cloud ước từ tám lượt thật ≤ 1.500 s; đầu ra ghi vào tệp bằng chứng mà
  `ap.md` chép số chạy thử; chiều đỏ trần 1 s → thoát 1 gọi tên «quá trần».
- AC-7 (không hồi quy DN4): Given bộ test DN4 đã ký (view, sync cloud giả, route trên bảng chiếu, DDL cloud) và test tên nguồn
  data-api, When chạy sau đổi, Then xanh — test đọc bản chiếu gọi `lam_tuoi_ban_chieu()` sau khi áp migration thay vì đọc view.
- AC-8 (hồ sơ áp, judgment): Given `ap.md` của hồ sơ này, When người ký đọc, Then mỗi bước (áp 175 và làm tươi đầu trên máy thu,
  đếm chặn trước lượt sync thật bằng `sync-cloud.mjs --kho`, lượt sync thật, khoá Vercel, deploy) có đủ năm thứ: lệnh áp, số chạy thử
  từ M5, sao lưu trước, cách lùi, lệnh kiểm sau; và nêu rõ phần nào lời 16/12 của Mạnh còn phủ, phần nào cần lời mới.

## Coverage

Trục (liệt kê tay từ hai chỗ hỏng lúc áp — sổ `bỏ coverage-scan`):
- Trạng thái máy thu: chưa áp 173 · áp 173 chưa 175 · áp 175 chưa làm tươi · đã làm tươi · làm tươi cũ hơn 48 giờ → AC-3, AC-4.
- Chặng: view tính → bảng tính sẵn → làm tươi → sync đọc → soát → (phía cloud ước) → AC-1, AC-2, AC-3, AC-5, AC-6.
- Ca lỗi: khoá HMAC vắng · đọc trong lúc làm tươi (lock_timeout) · làm tươi lỗi trong job · số tầng trùng mã số · mã chữ trong tầng · mã dự án trần trong tên → AC-2, AC-5.
- Thời gian: làm tươi trên dữ liệu thật · lượt sync trọn trên dữ liệu thật → AC-6.

## Đường đo

| Thước | Số từ đâu | AC |
|---|---|---|
| Một lượt sync trọn có năm bảng chiếu ≤ 1.500 s (trước: quá trần 1.521 s) | `do-sync-ban-chieu.mjs` trên bản chép M5; sau áp: `pipeline/logs/cloud-sync.log` | AC-6 |
| Đếm chặn trước lượt sync thật = 0 (trước: 107.180 ở cột tầng) | `sync-cloud.mjs --kho` | AC-5, AC-8 |
| `/v1/properties` trên vnre.io 503 → 200 | `pipeline/scripts/do-danh-ba-cloud.mjs` sau áp (thước của hồ sơ DN4) | AC-8 |

## Out of scope

- Gửi bốn bảng chiếu chỉ khi phiên làm tươi đổi (lượt tăng dần cho bản chiếu); viết lại thân view cho nhanh.
- Đổi `registry_buildings` (VT1) sang bảng tính sẵn; làm tươi theo sự kiện nạp danh bạ; plist launchd mới.
- DDL cloud mới (bốn bảng và quyền `sync_swap` đã có từ 16/12, không đổi).
- Áp lên máy thu, lượt sync thật, khoá Vercel, deploy trong vòng này — theo `ap.md`, mỗi việc lời riêng của Mạnh.

## Notes

- Hồ sơ DN4 (`danh-ba-len-cloud`) đã ký và gộp; `ap.md` cũ không sửa. Vòng này không chồng lên #784, #786.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-18:
  - Ngoài-1: Nếu bước làm tươi bản chiếu cứ hỏng, mỗi lượt đồng bộ danh bạ lại tốn thêm 14 đến 30 phút làm lại từ đầu cho tới khi lỗi được gỡ.
  - Ngoài-2: Bài thử ma trận số đếm và luật thắng chạy trên bảng chiếu dựng bằng hàm phụ của test, không qua đường làm tươi thật, nên lỗi ca hiếm của đường thật có thể lọt.
  - Ngoài-3: Số tám lượt đồng bộ thật dùng để ước thời gian được chép tay từ nhật ký, chưa có bước đối chiếu tự động.
  - Ngoài-5: Bài thử làm tươi hỏng giữa chừng chỉ soát một trong bốn bảng chiếu còn giữ bản cũ.
  - Ngoài-6: Chú thích mô tả của bốn bảng chiếu trong cơ sở dữ liệu mất sau lần làm tươi đầu tiên; người dùng cuối không thấy khác.
