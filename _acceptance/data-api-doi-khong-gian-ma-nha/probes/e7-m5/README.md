# E7 chạy thử trên M5 — bằng chứng máy khác cho S4

E7 có rào vai máy: chỉ chạy được trên M5 (`VAI=may-phat-trien`), trên Mac mini thoát 2 «PB37 chạy thử: DATABASE_URL trỏ DB máy
thu». Kit chưa có đường nhận kết quả máy khác, nên giám sát phán 14/12: chạy lại E7 trên M5 tại đúng cây mà S4 chấm, đặt nhật ký ở
đây cho tác tử chấm đọc, rồi chấm S4 trên Mac mini. Mọi giờ và mã thoát dưới đây chép từ `chay.log` của từng lượt.

| Lượt | Sha40 (dòng `sha` trong nhật ký) | Bắt đầu | Kết thúc | --ban-chep-m5 | --pha-lui | --soat-ho-so |
|---|---|---|---|---|---|---|
| r1 (thư mục này) | 5037223a2f590fc5983a8fce65759d075db4015f (SHA của tệp chạy) | 2026-12-14T05:20:03Z | 2026-12-14T05:21:53Z | 0 | 1 | 0 |
| r2 (`r2/`) | 90f41875eb64c960219f8e0357074883e41db729 | 2026-12-14T05:49:52Z | 2026-12-14T05:51:41Z | 0 | 1 | 0 |

Kỳ vọng của E7: 0 · 1 (thông điệp «PB37 lùi lệch băm: sale_offer_records.field_provenance») · 0. Cả hai lượt khớp. Số của r2 khớp r1
ở mọi ô trừ sha, giờ và giây giao dịch; `probes/chay-thu.json` và bảng số của `ap-may-thu.md` là của r2.

Cây S4 chấm: commit chứa tệp này, cha là 90f41875. Hai cây chỉ khác trong `_acceptance/` (lệnh kiểm:
`git diff --name-only 90f41875eb64c960219f8e0357074883e41db729 HEAD | grep -v '^_acceptance/'` in rỗng).

## Round 2 của S4

Từ 90f41875 tới cây round 2, ngoài `_acceptance/` chỉ đổi `data-api/test/khong-gian-upi.test.ts` và `data-api/test/pb37-con.ts`
(nhát sửa E4 của round 1). `paths` của E7 — `db/migrations/**`, `pipeline/scripts/doi-khong-gian-upi-thu.mjs`, tệp lùi — không
đổi, nên lượt r2 ở trên vẫn là bằng chứng M5 của đúng cây mà E7 đo. Lệnh kiểm:
`git diff --name-only 90f41875eb64c960219f8e0357074883e41db729 HEAD -- db/migrations pipeline/scripts/doi-khong-gian-upi-thu.mjs _acceptance/data-api-doi-khong-gian-ma-nha/lui`
in rỗng.
