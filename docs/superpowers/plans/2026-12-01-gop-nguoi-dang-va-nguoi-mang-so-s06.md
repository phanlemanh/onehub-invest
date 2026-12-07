# NG0 — gộp người đăng và người mang số S06: kế hoạch

**Spec:** `docs/superpowers/specs/2026-12-01-gop-nguoi-dang-va-nguoi-mang-so-s06-design.md` · hợp đồng
`_acceptance/gop-nguoi-dang-va-nguoi-mang-so-s06/contract.md`

Không migration, cloud không đổi. Ca DB không chạy trên Mac mini (giám sát cấm): chấm trên M5 bằng `probes/doc.sh` và
`probes/do-may-thu.sh`. Trên máy viết chỉ chạy `node --check` và test thuần.

| Task | Files | Verify | Phục vụ | independent |
|---|---|---|---|---|
| 1. S06 vào `NGUON_GOP`; công tắc theo nguồn (`docCongTac(rows, nguon)`, `congTacGop` trả theo nguồn, `ghiCongTac({nguon})`); `dungNguoi` gộp cặp nguồn bật, cặp nguồn tắt vào `gop_cho`; thẻ S06 chỉ sinh/đóng khi công tắc S06 bật; `luiGopNguon` (lùi hàng loạt) | `pipeline/lib/danh-ba-nguoi.mjs`, `pipeline/lib/the-duyet-nguoi.mjs` | `node --check`; `node --test pipeline/scripts/danh-ba-nguoi.test.mjs pipeline/scripts/the-duyet-nguoi.test.mjs` (tệp test đã ký HD13 không sửa — TN-AC-9) | E1–E6, E9 | false |
| 2. CLI `--nguon`, `--lui-gop-nguon` (kiểm cờ trước khi nối DB, thoát 2) | `pipeline/dung-nguoi.mjs` | `node --check`; chạy cờ sai với `DATABASE_URL` cổng 1 → thoát 2 | E2, E9 | false |
| 3. Thước: N1 phủ S06 (tài khoản từ `seller_ref`, số chỉ khi dấu trực tiếp; S06 chỉ in, không thêm dòng dq — giữ 11 dòng mà test SD5 ghim); `nap-lai-nguoi` đếm và kiểm đích cả S06 | `pipeline/do-danh-ba-sdt.mjs`, `pipeline/scripts/nap-lai-nguoi.mjs` | `node --test pipeline/do-danh-ba-sdt.test.mjs` | E7 | false |
| 4. Đếm độc lập SQL viết riêng | `_acceptance/…/probes/dem-doc-lap.sql` | chấm trong E7, E8 | E7, E8 | true |
| 5. Ca `NG0-AC-1..7, 9` trên DB của riêng lượt, mỗi phép đo một đối chứng dương + một đột biến (bản chép lib trong thư mục tạm) | `pipeline/scripts/gop-nguoi-s06.test.mjs` | `bash _acceptance/…/probes/doc.sh` (M5) | E1–E7, E9 | false |
| 6. Probe máy thu + hồ sơ áp | `_acceptance/…/probes/do-may-thu.sh`, `do-may-thu.mjs`, `_acceptance/…/ap-may-thu.md` | `bash _acceptance/…/probes/do-may-thu.sh` và `--khong-s06` (M5, bản chép DB máy thu) | E8 | false |

Ghi chú thiết kế:

- Lùi hàng loạt tách cả lô trong một giao dịch rồi dựng lại một lần (cùng câu `tach` và sự kiện `tach` như `tachNguoi`); gọi
  `tachNguoi` từng người sẽ dựng lại 13.697 lần.
- Câu đọc sự kiện gộp của lùi hàng loạt nằm ở `SQL_LUI`, không ở `SQL`: ca HD13 E10 (tệp đã ký) ghim mọi câu của `SQL` chạm
  `registry_events` phải là INSERT.
- Probe E8 dựng đuổi kịp một lượt với công tắc hiện hành (S06 tắt) trước khi bật, để «người 0 tin giảm đúng bằng số gộp» không lẫn
  người mới của tin chưa dựng; số cặp đủ điều kiện đếm theo tin nên đếm trước giao dịch không đổi qua lượt đuổi kịp.
