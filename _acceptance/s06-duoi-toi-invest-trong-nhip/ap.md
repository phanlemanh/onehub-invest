# Tờ áp — PL38 (lượt nhỏ S06)

Áp sau khi PR gộp, từ `main`. Không migration, không cloud, không plist. Gộp mà chưa có dòng gọi thì máy thu không đổi gì.

## Lệnh áp

1. `git -C ~/dev/onehub-invest pull --ff-only origin main` (điều phối làn merge).
2. Chạy tay một lượt, ngoài giờ lượt 05:30 và 14:00 (`pgrep -f 'chotot-daily.sh'` rỗng):
   `node ~/dev/onehub-invest/pipeline/transform-chotot.mjs --phan-moi`. Ghi giờ bắt đầu: đó là mốc áp.
3. LL giao làn thu thêm một dòng ở cuối `scripts/thu-duoi-s06.sh`, trước `exit "$RC"`, gọi lệnh ở bước 2; lệnh hỏng thì giữ mã
   thoát cũ khác 0, không thì đặt `RC=1`.

## Số chạy thử

E8 trên M5, 03/12, sha `9b44c6d77`, bản chép `oneinvest_may_thu` lúc 2026-12-02T12:41:05Z (`cham-m5-0312.md`): 558 tin chờ thật,
không cấy, một lượt, 8,5 s; so với lượt đầy đủ: 0 lệch. Lượt lẻ cùng sha: 3,2 s. Số nền máy thu 02/12 23:02Z: 859 tin chờ (trần một lượt 2.000).
Ngưỡng dừng ở bước 2, người xem đồng hồ: lượt quá 60 giây. Lệnh KHÔNG tự dừng khi cả lượt quá 60 giây; nó chỉ tự dừng khi một câu
SQL quá 60 giây hay chờ khoá quá 10 giây, và khi ấy không ghi dòng nào. Dừng nữa khi số tin ghi lệch số chờ đọc ngay trước quá 5 %.

## Sao lưu trước

`docker exec -i -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -d oneinvest -t sale_offer_records -t field_assertions -Fc`
ghi vào `~/backup/pl38-truoc-ap.dump` trước bước 2. Số người bán của tin cũ cùng tài khoản có thể đổi, nên sao lưu cả hai bảng.

## Cách lùi

- Bỏ dòng gọi ở `thu-duoi-s06.sh` (làn thu): tin lại chờ lượt 05:30 và 14:00 như trước.
- Tin lượt nhỏ đã ghi để nguyên: lượt đầy đủ kế ghi đè đúng giá trị của nó.

## Lệnh kiểm sau

Ngoài một giờ sau lượt đầy đủ, khi có ít nhất 20 tin đuôi thu sau mốc áp:
`node ~/dev/onehub-invest/pipeline/scripts/do-s06-cho-thanh-tin.mjs [--tu <mốc áp>]` (bỏ `--tu` thì mốc là lượt nhỏ đầu tiên trong `pipeline/logs/s06-luot.jsonl`) — thoát 0: tin kẹt 0, p90 ≤ 10′; thoát 3: chưa đủ mẫu,
đo lại sau, không coi là đạt. Lệch thì bỏ dòng gọi, báo GS, không tự sửa cho khớp.

## Số trước hàng (máy thu, chỉ đọc, lượt nhỏ chưa chạy)

| Lúc đo (UTC) | Mã đo | Tin kẹt | So với lượt đầy đủ 05:30 VN (22:30Z) |
|---|---|---:|---|
| 03/12 22:18Z | 4b2326894 | 959 | trước lượt |
| 04/12 00:13:25Z | 7bc942d5c | 12 | sau lượt (transform-chotot mã 0, 344 giây) |

Cả hai lượt thoát 3. Lần sau: 0 tin bộ nạp bỏ, 0 bản thu hỏng, «nhật ký chưa có lượt nhỏ nào». 12 không phải mốc và không phải kết quả của
hàng: nhiều khả năng lượt đầy đủ vừa dọn tin chờ (chưa đối chiếu từng tin). Số nền của AC-10 vẫn là 859.
