# ZC25 nạp lại raw S03 chịu ngắt: kế hoạch thi công

**Mục tiêu:** nạp lại bài S03 từ bản thu theo thứ tự nào, bị ngắt ở đâu, cũng ra cùng một kết quả và không mất ảnh đã bù.

**Thiết kế:** `docs/superpowers/specs/2026-12-30-nap-lai-raw-s03-chiu-ngat-design.md` · **Hợp đồng:** `_acceptance/nap-lai-raw-s03-chiu-ngat/contract.md` (Mạnh duyệt 02/01/2027).

## Ràng buộc chung

- Năm tệp làn thu chỉ sửa đúng phần điều phối liên làn đã cho (30/12, nới 02/01/2027); ZV soát trước khi gộp.
- Không nạp thật, không chạm DB máy thu, gateway, launchd. Ca chạm DB chỉ chạy trong `db/db-thu.sh --chay-trong`, trên M5; riêng AC-8 một lượt ở Mac mini dưới khoá `s4`.
- Khối lọc bản thu từ `TS_RE` tới `DANH_SACH` giống hệt ở hai tệp bọc. Không đổi bản vàng của hợp đồng thu.

## Việc

1. **Luật gộp** (AC-1, AC-2): `pipeline/lib/gop-anh-bai.mjs` (`SQL_GOP_MEDIA_FILES`, `SQL_SNAPSHOT_ID_SOM_NHAT`), dùng ở câu ghi `stg_zalo_posts` của `import-airbnb.mjs`.
2. **Tệp bọc** (AC-3, 4, 7, 11): bỏ khối xếp bản bù xuống cuối của `zalo-import-daily.sh`; khối `CON-TRO-NAP` đọc có kiểm, ghi tệp tạm rồi đổi tên, giống hệt ở `apify-facebook-daily.sh`.
3. **Lệnh tải bù** (AC-6): nạp hỏng thì dừng, thoát 4, in dòng lệnh nạp lại; truyền `--kho` cho bộ nạp; bỏ `sapXepReplay`.
4. **Hợp đồng dữ liệu** (AC-9): điều 7 theo chữ liên làn đã nhận.
5. **Ca thử:** `scripts/zalo-import-con-tro.test.mjs`, `scripts/zalo-import-replay.test.mjs` (không DB) · `pipeline/tests/nap-lai-raw-s03.itest.mjs` với giàn `gian-nap-lai-raw.mjs` (DB dùng một lần) · `_acceptance/nap-lai-raw-s03-chiu-ngat/probes/*`.
6. **Khai thay ZC20** (AC-10): bảy ô E1 tới E7 thêm `status: not-run`, `superseded_by`.

## Thứ tự sau khi có mã

Ca không DB xanh → gửi liên làn sha và danh sách tệp để ZV soát → chấm trên M5 → AC-8 ở Mac mini → thẻ Cổng Bằng chứng → gộp lúc không có lượt 00:00, ZV xem hai lượt 15 phút đầu.
