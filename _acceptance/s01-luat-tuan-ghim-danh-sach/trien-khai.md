# Tờ triển khai — s01-luat-tuan-ghim-danh-sach (claudedp-2112-12)

Chỉ áp khi có `tin GIAO` triển khai riêng (cần lời Mạnh). Đích: xong trước Chủ nhật 27/12/2026 19:30 giờ VN — lượt tuần kế.
Gộp PR chưa đồng nghĩa đang chạy: lượt tuần đọc `collector/dist` (bản dựng) và script tuần ở checkout chính.

## Tệp đổi và có cần dựng lại không

| Tệp | Lượt tuần đọc lúc nào | Có cần build không |
|---|---|---|
| `collector/src/collectors/airbnb-listing.ts` | launchd gọi `npm run collect` → `node dist/cli.js`, tức đọc `collector/dist` | **CÓ** — phải dựng lại `collector/dist` ở checkout chính. Không dựng thì lượt tuần vẫn chạy mã cũ (đo 21/12: `dist` hiện tại không có mã ghim) |
| `pipeline/scripts/weekly-collect.sh` | launchd chạy thẳng bằng bash | KHÔNG — `git pull` xong thì có hiệu lực từ lượt kế |
| `collector/src/test/s01-ghim-danh-sach.test.ts` | chỉ khi chạy test | không |
| `_acceptance/s01-luat-tuan-ghim-danh-sach/**`, `_acceptance/config.yaml` | hồ sơ nghiệm thu | không |
| `docs/plan/lo-trinh.json`, `LO-TRINH.html`, `PRODUCT-MAP.md` | hàng nối hồ sơ với lộ trình và hai bản vẽ máy sinh | không |

Không migration, không đổi DATA-CONTRACT, không đổi plist, không cần khởi động lại dịch vụ nào.

## Lệnh áp (checkout chính `~/dev/onehub-invest`, sau khi PR đã gộp)

Thời điểm: ban ngày, ngoài 19:05–19:50 (lượt S02 đang chạy từ cùng thư mục `dist`), ngoài 20:00–20:05 (smoke), ngoài
Chủ nhật 19:30–20:30; theo luật bộ nặng (không có tệp khoá s4, tải một phút dưới 12, ngoài 05:30–06:30 và 14:00–14:45).

```bash
cd ~/dev/onehub-invest && git pull --ff-only origin main && git log --oneline -1
# sao lưu trước (theo lệ đặt tên sẵn có của thư mục collector)
cd ~/dev/onehub-invest/collector && cp -R dist "dist.bak-$(date +%Y%m%d%H%M)" && ls -d dist.bak-* | tail -1
# dựng lại
npm run build && echo "DỰNG XONG"
```

Kiểm hai phía ngay sau khi áp:

```bash
grep -c 'S01_DISCOVERY_SNAPSHOT' ~/dev/onehub-invest/collector/dist/collectors/airbnb-listing.js   # ≥ 1 (trước khi áp: 0)
grep -c 'ra 0 item' ~/dev/onehub-invest/pipeline/scripts/weekly-collect.sh                          # 1
launchctl list | grep -E 'com\.oneinvest\.(collector|smoke|collector-api)'                          # ba dịch vụ vẫn nằm trong lịch; collector-api giữ PID cũ
git -C ~/dev/onehub-invest status --short | grep -v 'dist.bak-'                                     # rỗng
```

Không gọi nguồn để thử: phép thử đã chạy trên worktree bằng trình duyệt giả và bản thu sẵn có.

## Số chạy thử (trên worktree, 21/12/2026)

- Tệp test mới 14/14; mã cũ cùng tệp test 10 đỏ / 4 xanh; chín bản phá đều bị bắt.
- Trọn bộ collector: check xong, 305/305.
- Dựng lại lượt 20/12 bằng bản thu thật: không ghim còn 7 căn (như lượt thật); ghim bản tuần còn 117 căn lúc 20:02
  (806 căn đã thu), trong đó 7 căn ấy; với checkpoint hiện nay còn đúng 110 căn.

## Cách lùi

Lượt tuần chỉ chạy Chủ nhật nên lùi không cần gấp; mọi lùi đều cần cùng một lời GIAO triển khai.

1. Lùi script tuần (có hiệu lực ngay ở lượt kế): từ một worktree, `git revert -m 1 <commit gộp>` rồi mở PR; sau khi gộp,
   `git -C ~/dev/onehub-invest pull --ff-only origin main`.
2. Lùi `dist`: trả về bản sao lưu ghi ở bước «sao lưu trước» — `cd ~/dev/onehub-invest/collector && rm -rf dist && cp -R dist.bak-<mốc đã ghi> dist`;
   hoặc dựng lại sau khi PR lùi đã gộp: `npm run build`.
3. Không cần khởi động lại gì: mỗi lượt tuần, mỗi lượt S02 và mỗi lượt smoke đều khởi `node dist/cli.js` mới.

## Lệnh kiểm sau (lượt 27/12, chỉ đọc)

```bash
grep -E 'ghim bản danh sách|discovery=|done: [0-9]+ items' ~/dev/onehub-invest/pipeline/logs/weekly-hanoi-20261227.log
```

Kỳ vọng so với 20/12: có dòng «ghim bản danh sách cho vòng lô»; dòng `discovery=… còn=` của đợt đầu có `còn` lớn hơn 18
(20/12: 7); số dòng `done: 0 items` là 0 (20/12: 19). Lệch thì dừng và báo, không tự sửa cho khớp.

## Hai lời tách nhau (LL soát 21/12)

- **Ký bằng chứng và gộp:** script tuần có hiệu lực ngay khi checkout chính kéo `main`. Khi `dist` chưa dựng lại, bộ thu bỏ qua tên bản được
  ghim và vẫn lấy bản mới nhất như hiện nay; phần dừng ở đợt 0 item thì đã chạy.
- **Dựng lại `collector/dist`:** cần lời riêng của Mạnh sau khi gộp. Bản `dist` đang chạy dựng lúc 09:13 giờ VN 11/12. Đọc lại trước khi dựng:
  `git log origin/main --first-parent --since=2026-12-11T09:13:00+07:00 --oneline -- collector/src`, để biết bản dựng mới mang theo thay đổi nào khác.
- Lượt thu S01 theo tệp ID vẫn bị chặn tới khi BT26 xong; ZC31 không gỡ chặn ấy.
