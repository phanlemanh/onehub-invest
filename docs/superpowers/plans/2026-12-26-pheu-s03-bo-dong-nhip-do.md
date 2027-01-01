# HT102 phễu S03 bỏ qua dòng nhịp dò: kế hoạch thi công

**Mục tiêu:** dòng `<mốc giờ> beat lan-thu <mã>` không được đếm thành tin S03, ở cả bản tin gửi cloud lẫn trang Thu thập.
**Thiết kế:** `docs/superpowers/specs/2026-12-25-pheu-s03-bo-dong-nhip-do-design.md` · **Hợp đồng:** `_acceptance/pheu-s03-bo-dong-nhip-do/contract.md` (duyệt 26/12). Hạng T2, không có Cổng 1.5.
**Cách làm:** hai việc nhỏ, viết tuần tự trong phiên này; ca thử đỏ trước, sửa mã sau.

## Ràng buộc chung

- Không DB, không mạng, không migration. Test app trỏ `DATABASE_URL` vào cổng chết.
- Không thêm `beat` vào mẫu `/ (heartbeat|alert) /`; không sửa `gateByGroup`.
- Giờ trong ca thử cố định `2026-12-25T10:00Z`; số mong đợi viết trước, không tính từ mã.

## Việc 1. Bản tin gửi cloud

`pipeline/lib/ops-flow.mjs`: hằng `NHIP_DO = /^\S+ beat /` và một dòng `if (NHIP_DO.test(line)) continue;` ngay sau phép bỏ `kev null` trong `parseLog`.

Test mới `pipeline/scripts/pheu-s03-nhip-do.test.mjs`, khai vào nửa `a` của `pipeline/test-nua.json`:

- «HT102-AC-1»: có và không có năm dòng nhịp dò (400, 401, 500, 503, 000) cho cùng `funnel`, `health`, `groups`; `last7` 1, `today` 1, giờ tin cuối 05:00Z. Bản sao gỡ phép bỏ: 6 và 10:00Z.
- «HT102-AC-4 bản tin»: nhóm «Hội beat Hà Nội» vẫn đủ 2 tin. Bản sao dùng mẫu khớp ở bất kỳ đâu: 0 tin.

## Việc 2. Trang Thu thập ở máy thu

`app/src/lib/collections-queries.ts`: cùng hằng `NHIP_DO`, cùng dòng bỏ, ngay sau `KEV_NULL` trong `readGateFunnel`.

Test mới `app/tests/pheu-s03-nhip-do.test.tsx` với `HOME` giả:

- «HT102-AC-2»: như AC-1 cho `readGateFunnel` và `gateByGroup`.
- «HT102-AC-3»: mười bốn loại dòng cộng nhịp dò, hai bộ đọc cùng bằng số viết trước. Gỡ phép bỏ ở một bên thì lệch.
- «HT102-AC-4 trang Thu thập».

## Trọng tâm soát

- Tên nhóm có từ «beat», kể cả đứng đầu tên (`group=beat …`): vẫn đếm, vì phép bỏ neo vào từ ngay sau mốc giờ.
- Dòng `heartbeat`: không khớp mẫu mới, sức khoẻ kết nối không đổi.
- Mã lạ sau `lan-thu`: vẫn bỏ, vì mẫu không khớp theo mã.
