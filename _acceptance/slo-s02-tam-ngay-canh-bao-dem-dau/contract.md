---
schema_version: 1
feature: SLO độ tươi của S02 là 8 ngày trên thị trường cũ nhất, nhịp thu S02 là 24 giờ — lỡ một đêm thu là check-freshness và /ops đỏ ngay sáng hôm sau (HT48 gom HT49)
slug: slo-s02-tam-ngay-canh-bao-dem-dau
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [cli, db]
status: signed-off
design_doc: docs/superpowers/specs/2026-11-29-slo-s02-tam-ngay-canh-bao-dem-dau-design.md
lo_trinh_ma: HT48
veto_state:
approved_by: Mạnh
approved_at: 2026-11-29
---

# Acceptance Contract: slo-s02-tam-ngay-canh-bao-dem-dau

## Context

Hàng HT48 (gom HT49, cùng cột), GS cấp 29/11. Lượt thu S02 hỏng 30 đêm 29/10–27/11 mà phép đo vẫn «tươi»: SLO S02 =
`cadence_hours` = 840 giờ, và câu đo lấy thị trường MỚI NHẤT của vòng quay 43 thị trường (6 mỗi đêm). Vòng này tách nhịp
(`cadence_hours`, đo thị trường mới nhất, ân hạn 12 giờ) khỏi SLO (`slo_hours` mới, đo thị trường cũ nhất) qua migration 140,
đặt S02 nhịp 24 · SLO 192. Bảng phủ ca ở design doc §3. Đẩy cảnh báo tới người là việc của bên gọi phép đo theo lịch (VH1 hay
làn ZCode) — ngoài vòng này (Hỏi-1).

## Acceptance Criteria

- **AC-1** Given DB của riêng lượt đã áp mọi migration tới 139, When áp `db/migrations/140_source_registry_slo_hours.sql`
  hai lần, Then `source_registry` có cột `slo_hours integer` NULL được với ràng buộc `> 0`; dòng S02 mang `cadence_hours = 24`,
  `slo_hours = 192`; mọi dòng khác giữ `cadence_hours` cũ và `slo_hours` NULL (so từng dòng với ảnh chụp trước áp); lần áp
  thứ hai không đổi ô nào (băm bảng bằng nhau); chiều đỏ: chèn `slo_hours = 0` bị ràng buộc từ chối, thông điệp nêu tên ràng
  buộc.
- **AC-2** Given sổ giả S02 nhịp 24 · SLO 192 và `airdna_markets` giả có thị trường mới nhất ở các tuổi 35, 36, 37 giờ (thị
  trường cũ nhất 100 giờ), cộng một ô «mới nhất 37, cũ nhất 193», When `readFreshness` với `now` cố định, Then 35 và 36 giờ →
  S02/vn `fresh` với `ageHours` 100, `sloHours` 192; 37 giờ → `stale` với `ageHours` 37, `sloHours` 36, `reason` «lỡ nhịp …»;
  ô cả hai đỏ → `stale` với `ageHours` 37, `sloHours` 36, `reason` nêu «lỡ nhịp» trước «vòng quay» nối bằng «; » — ma trận
  viết trước, mỗi ô một assert; hàng mang `newestAgeHours`, `oldestAgeHours`, `cadenceHours` đúng; chiều đỏ: bỏ ân hạn
  (ngưỡng 24) thì ô 35 giờ đỏ, thông điệp nêu ô.
- **AC-3** Given sổ giả S02 nhịp 24 · SLO 192 và `airdna_markets` giả có thị trường mới nhất 2 giờ, thị trường cũ nhất ở các
  tuổi 191, 192, 193 giờ, When `readFreshness` rồi `describe`, Then 191 và 192 → `fresh`; 193 → `stale` với `ageHours` 193,
  `sloHours` 192, `reason` «vòng quay …», và `describe` in «S02/vn: quá hạn — 193 giờ (SLO 192 giờ)» — tức lưới `/ops` (đọc
  `ageHours`/`sloHours`) thấy đúng cặp số bị vượt; `newestAgeHours` 2; chiều đỏ: đổi câu đo về chỉ `max()` (thị trường mới
  nhất) thì ô 193 ra `fresh`, ca đỏ với thông điệp nêu `oldestAgeHours`.
- **AC-4** Given sổ giả có mọi mã active hôm nay (S01, S03, S06, S08, S09, S10, S16, đọc nhịp từ migration 122) với
  `slo_hours` NULL và dữ liệu giả ở cả hai phía ngưỡng, When `readFreshness` của bản mới và của bản trước vòng (rút từ
  `git show <merge-base>:scripts/lib/freshness.mjs`), Then hai đầu ra bằng nhau từng hàng (mã, thành phố, tuổi, SLO, trạng thái)
  và không hàng nào của các mã này có khoá `cadenceHours`/`oldestAgeHours`; chiều đỏ: đặt `slo_hours = 1` cho S06 thì hàng S06
  khác bản cũ, ca nêu S06.
- **AC-5** Given cùng sổ giả và dữ liệu giả của AC-2, AC-3, AC-4, When `readFreshness` của `scripts/lib/freshness.mjs` và của
  `app/src/lib/freshness.ts` chạy trên cùng client giả, Then hai bản trả cùng một mảng hàng (so sâu, kể cả `reason`,
  `cadenceHours`, `oldestAgeHours`) và cùng hằng câu SQL của S02 cùng `REGISTRY_SQL`; chiều đỏ: sửa ân hạn ở một bản thì ca
  parity đỏ, thông điệp nêu tên hằng lệch.
- **AC-6** Given client giả mà `source_registry` thiếu cột `slo_hours` (cả lỗi Postgres 42703 lẫn dòng trả về thiếu khoá),
  When `readFreshness` ở hai bản, Then ném lỗi đúng chuỗi «source_registry chưa có cột slo_hours — áp migration 140», không
  trả hàng nào; lỗi 122 cũ vẫn được ném khi thiếu `cadence_hours` (hai ca tách nhau).
- **AC-7** Given schema tạm của lượt dựng `LIKE` cấu trúc bảng thật (không chép dữ liệu; sổ tạm chỉ có S02) với S02 thị trường mới nhất 37 giờ, `real_name` và `source_ids` mang
  chuỗi canh, và máy chủ HTTP local làm `WEBHOOK_URL`, When chạy CLI thật `node scripts/check-freshness.mjs --schema <tạm>
  --now <cố định>` (bản chữ và `--json`), Then thoát 1; stderr có dòng «S02/vn: quá hạn — lỡ nhịp …» nêu 37 và 24 + 12; `--json`
  có hàng S02/vn `stale` với `reason` cùng câu; webhook nhận đúng một body chứa dòng ấy; chuỗi canh có trong sổ trước khi chạy
  và vắng trong stdout, stderr, `--json`, body; chiều đỏ: S02 36 giờ thì thoát 0 và webhook không nhận gì.
- **AC-8** Given bản chép DB máy thu hiện tại vào DB của riêng lượt rồi áp 140, When chạy `check-freshness --json` trên bản
  chép, Then lệnh đo tính độc lập trong cùng lần chạy hai tuổi `max()` và `min()` của `airdna_markets.captured_at` rồi suy
  trạng thái, `ageHours`, `sloHours`, lý do kỳ vọng theo đúng luật AC-2/AC-3 (36 và 192), và hàng S02/vn của CLI bằng đúng
  kỳ vọng ấy (29/11: `min` ≈ 929 giờ > 192 → `stale`, `ageHours` ≈ 929, `sloHours` 192, «vòng quay»); trước áp, cùng bản chép
  cho S02/vn `fresh` với SLO 840 — lệnh đo in hai dòng cạnh nhau; mọi hàng mã khác bằng nhau trước và sau áp. Lệnh không ghi
  DB chung của máy thu.
- **AC-9** Given `scripts/check-freshness.mjs` (chú thích đầu), `CONTEXT.md` mục «Độ tươi» và `.claude/skills/ops-check/SKILL.md`,
  When người vận hành đọc, Then biết S02 có hai ngưỡng (nhịp 24 giờ đo thị trường mới nhất + ân hạn 12 giờ, SLO 8 ngày đo thị
  trường cũ nhất), `slo_hours` NULL nghĩa là SLO = nhịp, và lời «S02 ≤ 35 ngày» không còn ở chỗ nào trong ba tệp. (judgment)

- **AC-10** Given `DATABASE_URL` trỏ một cổng không ai nghe trên 127.0.0.1 (lỗi kết nối gộp, `message` rỗng), When chạy CLI
  thật `node scripts/check-freshness.mjs`, Then thoát 1 và stderr có dòng «check-freshness: không chạy được — <mã lỗi>» cùng
  từng lỗi con trên một dòng riêng, không dòng trống; chiều đỏ: bỏ phần in lỗi con thì ca đỏ, thông điệp nêu «lỗi con». (Gom ý
  phần `check-freshness.mjs` của PR #528 `fix/mac-mini-script-kiem`, để khi hồ sơ này gộp thì #528 không còn gì ở tệp này.)

## Coverage

Quét hình thái preset `test-matrix` (sổ: dòng approach S1). Trục và thước:

- Trục A — mã trong sổ: S02 hai ngưỡng (AC-2, AC-3, AC-7, AC-8) | mã active một ngưỡng S01, S03, S06, S08, S09, S10, S16
  (AC-4) | paused/completed/draft không đo (giữ hành vi, AC-4 dùng sổ thật của 122) [thước CE: 17 dòng `source_registry`
  29/11, design doc §3].
- Trục B — vị trí tuổi so với ngưỡng: dưới · đúng biên · trên, cho cả nhịp (35/36/37, AC-2) và SLO (191/192/193, AC-3).
- Trục C — lớp bị phá: cột mới thiếu (AC-6) | ràng buộc cột (AC-1) | câu đo sai cực (AC-3 chiều đỏ) | ân hạn sai (AC-2 chiều
  đỏ) | hai bản lệch (AC-5) | mã khác bị kéo theo (AC-4).
- Trục D — bề mặt: migration (AC-1) | hàm (AC-2..AC-6) | CLI + webhook + SPL (AC-7) | dữ liệu thật (AC-8) | tài liệu (AC-9) | không tới DB (AC-10).
- Trục E — người đọc phía sau: CF và BC qua `isBad` (AC-7) | OPS qua bản app (AC-5) | facts lên cloud qua bản CLI
  (`push-ops-facts` gọi `readFreshness`, AC-2..AC-4) [CE chưa kiểm chứng: khối `freshness` trên cloud chỉ đọc lại sau áp].

## Đường đo

- «S02 lỡ một đêm thì sáng hôm sau đỏ» · ngưỡng 24 + 12 giờ, số từ ca AC-2 và CLI thật AC-7 · AC-2, AC-7.
- «S02 vòng quay cũ quá 8 ngày thì đỏ, lưới /ops in đúng tuổi cũ nhất và SLO 192» · số từ AC-8 trên bản chép máy thu (29/11 ≈ 929 giờ > 192) · AC-3, AC-8.
- Sau áp lên máy thu (hồ sơ áp `ho-so-ap.md`, không phải AC): `check-freshness --json` trên DB chung và khối `freshness` của lượt `push-ops-facts` kế tiếp mang cùng hàng S02/vn.

## Out of scope

- Đẩy cảnh báo tới người theo lịch (chạy `check-freshness` mỗi sáng, issue riêng tư) — VH1 `canh-bao-day-toi-nguoi` hay một
  bước cuối `scripts/airdna-daily.sh` (làn ZCode, plist mới cần lời Mạnh). Đề nghị cho LL ở Hỏi-1.
- S09, S10 đang đỏ 16–18 ngày (design doc §3) — đỏ thật, ngoài vòng; ghi vào mô tả PR.
- Hai ngưỡng cho mã khác S02. Cột `slo_hours` mở cho mọi mã nhưng vòng này chỉ đặt S02.
- Sửa bộ thu S02 hay `pipeline/airdna-rotate.mjs` (làn ZCode).

## Notes

- PR #528 (`fix/mac-mini-script-kiem`, chưa gộp) sửa cùng chỗ in lỗi của `scripts/check-freshness.mjs`: ý ấy vào AC-10; phần `scripts/check-db-autostart.sh` của #528 không thuộc hồ sơ này.
- Áp lên máy thu: `ho-so-ap.md` (lệnh áp, số chạy thử = AC-8, sao lưu trước, cách lùi, lệnh kiểm sau). Thứ tự: áp 140 trước khi checkout chính kéo main.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-01:
  - Ngoài-1: Bước chụp dữ liệu công khai trong bộ test tự bổ sung cột trước khi chụp, nên phép kiểm «test không đụng dữ liệu công khai» bớt nhạy.
  - Ngoài-2: Từ lúc gộp tới lúc áp 140 lên máy thu, vài bộ test chạy thẳng trên DB chung báo đỏ vì lý do không liên quan; áp 140 ngay sau gộp.
  - Ngoài-3: Một ca test lỡ làm mất cột nhịp hay SLO ở bảng công khai sẽ không bị phép so cuối bắt (cùng gốc Ngoài-1).
  - Ngoài-4: Phép kiểm phụ E11 chỉ đo «không ca nào đỏ», không có đối chứng cho thấy bản chép đã mang 140.
  - Ngoài-5: Khi phép đo độ tươi hỏng vì lỗi SQL, dòng báo chỉ in mã lỗi, không in câu giải thích.
