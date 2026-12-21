---
schema_version: 1
feature: Bộ test nhịp sống của check-freshness không đặt tệp tạm nào trong cây làm việc của kho, nên ca BT1-AC-1 (trạng thái git trước và sau như nhau) không đỏ khi hai bộ test của scripts/ chạy chồng nhau
slug: nhip-song-db-khong-ghi-cay-kho
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
veto_state: mo
veto_opened_at: 2026-12-20T15:30:07Z
approved_by:
approved_at:
design_doc: docs/superpowers/specs/2026-12-20-nhip-song-db-khong-ghi-cay-kho-design.md
lo_trinh_ma: HT68
---

# Acceptance Contract: nhip-song-db-khong-ghi-cay-kho

## Context

`scripts/nhip-song-db.test.mjs` ghi bản đối chứng `scripts/.nhip-doi-chung-<pid>.mjs` vào cây kho trong lúc chạy. Ca
BT1-AC-1 của `scripts/ranh-gioi.test.mjs` so `git status` trước và sau, nên khi hai tệp chạy song song (bước `node --test
scripts/*.test.mjs` của CI và của lượt ghim) nó thấy tệp lạ và đỏ — lượt ghim lại ZC29 19/12 đỏ ở E8f vì thế. Sửa: bản đối
chứng sống trong thư mục tạm ngoài kho, nối về `scripts/lib` và `app` của kho bằng symlink. Căn cứ: design doc.

Thêm sau niêm (lượt chấm 1, 20/12): AC-3 đỏ 8/10 không do bản đối chứng mà do chập chờn có từ VH2 — ca VH2-AC-5 so hai lần
chụp `captureOpsFacts` cùng mốc `OPS_FACTS_NOW`, nhưng khối `aiCalls` lọc 30 ngày bằng `now()` của DB nên số trượt giữa hai
lần. Giám sát đợt MSD phán lối sửa tận gốc (20/12) và mở vùng thêm `pipeline/lib/ai-calls.mjs`, `pipeline/push-ops-facts.mjs`
— AC-4. Đường đẩy số liệu vận hành lên cloud đổi đúng một chỗ: khối `aiCalls` tính cửa sổ theo mốc của lượt.

Thêm sau lượt chấm 3 (21/12, Mạnh duyệt «Round 4, lối (a)»): E3 đỏ 9/10 vì cùng lớp lỗi ở khối `records24h` —
`readRecords24h` (`scripts/lib/ops-local.mjs`) đếm bản thu 24 giờ theo `now()` của DB. AC-4 mở rộng ra khối ấy, và thêm phép
đo trọn đường qua `push-ops-facts` thật (phản biện round 3: E4 chỉ kiểm chữ SQL, không bắt dây nối mốc). Vùng thêm
`scripts/lib/ops-local.mjs`, `pipeline/lib/ops-facts-moc.test.mjs` và hai chuỗi đột biến trong `app/tests/` trỏ dòng gọi cũ.

## Criteria

### AC-1 — Cây kho không đổi trong và sau lượt chạy
Given cây kho sạch và một DB lượt có dữ liệu S03 (để hook `before` của `scripts/nhip-song-db.test.mjs` thật sự dựng bản đối
chứng),
When chạy `node --test scripts/nhip-song-db.test.mjs` và chụp cây trước, nhiều lần trong lúc chạy, và sau khi chạy — chụp hai
lớp: `git status --porcelain --untracked-files=all` và phần `!!` của `git status --porcelain --ignored --untracked-files=all`
(trừ `.acceptance-runs/` của bộ chạy chấm),
Then mọi lần chụp bằng lần chụp trước; `.gitignore` không đổi so với `94f294878`; `app/node_modules/pg`, `app/.env` và
`scripts/lib` còn nguyên (cùng mtime) sau lượt; và cùng phép đo trên bản tệp test của `94f294878` (trước khi sửa) bắt được
dòng `scripts/.nhip-doi-chung-<pid>.mjs` và gọi tên nó.

### AC-2 — Bản đối chứng vẫn chạy và vẫn đỏ đúng chỗ
Given cùng DB lượt,
When chạy `node --test scripts/nhip-song-db.test.mjs`,
Then sáu ca VH2-AC-4/5/7 của tệp xanh, không ca nào bị bỏ qua (các ca so với bản đối chứng `2de2ce5e` đều chạy, kể cả ca
«mốc 80 giờ phải có hàng S03 quá hạn ở bản trước»); và bản phá — thư mục tạm thiếu liên kết `scripts/lib` — làm hook
`before` đỏ với thông điệp «bản đối chứng (trước VH2, 2de2ce5e8) không in gì ra stdout».

### AC-3 — Chạy chồng với BT1-AC-1 mười lượt liền vẫn xanh
Given cùng DB lượt,
When chạy song song `node --test scripts/nhip-song-db.test.mjs` và `bash _acceptance/bang-sau-so-cua-nen/probes/ca.sh 1 3`,
khởi cùng lúc, 10 lượt liền,
Then cả 10 lượt cả hai lệnh đều thoát 0 (10 / 10 xanh), hai khoảng chạy của mỗi lượt giao nhau, hai lệnh cùng một gốc kho,
và mỗi lượt in mã thoát cùng mốc giờ đầu/cuối của cả hai lệnh; `ca.sh 1 3` chạy riêng một lần trước đó làm đối chứng nền —
đối chứng nền đỏ là lỗi hạ tầng, không tính là HT68 đỏ.

### AC-4 — Hai khối có cửa sổ thời gian (aiCalls, records24h) tính theo mốc của lượt, các lời gọi khác giữ như cũ
Given `readAiCalls` trong `pipeline/lib/ai-calls.mjs`, `readRecords24h` trong `scripts/lib/ops-local.mjs` và một client ghi
lại câu SQL cùng tham số,
When gọi mỗi hàm có mốc rồi không mốc,
Then lời gọi có mốc gửi câu không còn `now()`: `readAiCalls` cửa sổ (mốc − 30 ngày, mốc] với tham số `[30, <mốc ISO>]`,
`readRecords24h` cửa sổ (mốc − 24 giờ, mốc] với tham số `[<mốc ISO>]` — cả hai chặn đầu dưới lẫn đầu trên; lời gọi không mốc
gửi đúng câu cũ (`AI_CALLS_SQL` với `[30]`, `RECORDS_24H_SQL` không tham số; chữ `AI_CALLS_SQL` không đổi, bản chép trong app
vẫn khớp; `readRecords24h` không mốc vẫn bằng `getSourceFeedHealth().items24h` của app); và đột biến bỏ qua mốc hoặc bỏ đầu
trên làm ca đỏ với đúng thông điệp ghim.
Given lược đồ tạm có bản thu S03 và cuộc gọi AI cấy hai bên biên cửa sổ quanh mốc M1 (năm 2001) và M2 = M1 + 2 giờ,
When chạy `pipeline/push-ops-facts.mjs` thật với `OPS_FACTS_NOW` = M1, M2, rồi M1 lần nữa,
Then bản tin mang `records24h` S03 = 2 và cuộc của việc cấy = 1 ở M1, 3 và 2 ở M2, lần chụp lại M1 ra đúng số cũ; bản sao
`push-ops-facts` bỏ mốc ở một khối thì số khối ấy lệch còn khối kia giữ nguyên.

## Coverage

Bỏ quét không gian AC (morphological-scan): bài toán một chiều, phạm vi do `bat_khi` của hàng HT68 chốt sẵn thành ba vế —
xem dòng sổ `descope` d-20261220T152819Z-6 «bỏ coverage-scan» (phán đoán của máy rằng ba vế đủ phủ).

## Đường đo

| Thước (từ `opportunity.md`) | Số từ đâu | AC bảo đảm |
|---|---|---|
| git status trước, trong, sau lượt như nhau | `rang/khong-ghi-cay.sh` (E1) | AC-1 |
| bản đối chứng vẫn chạy và vẫn đỏ đúng chỗ | `rang/doi-chung.sh` (E2) | AC-2 |
| chạy song song với BT1-AC-1 10 lượt: 10 / 10 xanh | `rang/song-song.sh` (E3) | AC-3 |

## Out of scope

- Sửa `scripts/ranh-gioi.test.mjs` (BT1-AC-1 giữ nguyên thước; chỉ là vật đo chéo của AC-3).
- Soát các bộ test khác của `scripts/` có ghi tệp tạm vào cây hay không — việc riêng nếu lượt CI sau gọi tên.
- Đổi `scripts/ci-bo-qua.json`: sáu ca VH2 vẫn bỏ qua trong CI như Mạnh chọn 16/12.
- Đổi bản chép `AI_CALLS_SQL` trong `app/src/lib/ai-calls-queries.ts` hay trang `/ops/ai-calls` (vẫn đọc theo giờ hiện tại).

## Notes

- Known limits — chọn ở Cổng Bằng chứng 2026-12-21:
  - Ngoài-2: chạy tay `do-truoc-sua.sh` khi hai tệp đẩy số liệu đang có sửa chưa commit thì mất phần sửa đó mà không được báo.
  - Ngoài-3: chỗ khai vẫn nói số bản thu 24 giờ trên cloud và trên app tính cùng cách; bản có mốc nay chặn thêm đầu trên.
  - Ngoài-4: chú thích nới trần SLT-DC-10 còn ghi «chờ Mạnh duyệt», dù Mạnh đã duyệt 21/12.
  - Ngoài-5: cùng điểm với Ngoài-2, bản nêu ở mức nhẹ.
  - Ngoài-6: chấm lại hồ sơ `slt-dc-cham-va-giu-khoa-33033` sẽ báo lệch chữ về trần 240 giây dù phép đo xanh.
  - Ngoài-7: số bài 7 ngày của S03 trên bản tin vận hành vẫn tính theo giờ hiện tại, hai lần chụp cùng mốc có thể lệch nhẹ.
  - Ngoài-8: `do-truoc-sua.sh` có thể in «đạt» khi bản cũ đỏ vì khối khác, không đúng vì số bản thu S03 lệch.
- Ngoài-2 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Người chạy script đo này lúc đang có sửa chưa lưu ở hai tệp đẩy số liệu sẽ mất phần sửa đó mà không được báo. Chỉ ảnh hưởng người chạy tay script này. — `_acceptance/nhip-song-db-khong-ghi-cay-kho/rang/do-truoc-sua.sh`
- Ngoài-3 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Tài liệu vận hành vẫn nói số bản thu 24 giờ trên cloud và trên app tính cùng cách, trong khi bản có mốc nay thêm đầu trên. Người đọc có thể hiểu sai nếu thấy hai số lệch nhau chút ít. — `scripts/lib/ops-local.mjs`
- Ngoài-4 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Người đọc mã sẽ tưởng việc nới thời hạn đo chưa được duyệt và không tìm ra căn cứ, dù lời duyệt đã có trong sổ của hàng này. — `pipeline/scripts/transform-zalo-loai-tin-doi-chieu.test.mjs`
- Ngoài-5 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Chạy script đo trước-sửa khi hai tệp đẩy số liệu đang có sửa dở sẽ làm mất phần sửa dở đó mà không cảnh báo. — `_acceptance/nhip-song-db-khong-ghi-cay-kho/rang/do-truoc-sua.sh`
- Ngoài-6 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Lần chấm lại hồ sơ cũ về khoá lưới sẽ báo lệch chữ dù phép đo vẫn xanh, gây một lượt chấm đỏ giả. — `pipeline/scripts/transform-zalo-loai-tin-doi-chieu.test.mjs`
- Ngoài-7 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Số bài 7 ngày của nhóm S03 trên bản tin vận hành vẫn tính theo giờ hiện tại nên hai lần chụp cùng mốc có thể lệch nhau chút ít. Việc này chỉ làm phép đo chập chờn, không ảnh hưởng người dùng cuối. — `pipeline/lib/ops-facts-moc.test.mjs`
- Ngoài-8 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Script đo có thể in «đạt» dù bản cũ đỏ vì khối khác chứ không đúng vì số bản thu S03 lệch. Chỉ làm người đọc tin chắc hơn mức nó chứng minh. — `_acceptance/nhip-song-db-khong-ghi-cay-kho/rang/do-truoc-sua.sh`
