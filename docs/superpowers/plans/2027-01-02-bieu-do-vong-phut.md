# BT37 biểu đồ vòng phút: kế hoạch thi công

> Dùng superpowers:executing-plans, làm từng việc trong phiên này. Mọi giá trị chốt ở thiết kế; kế hoạch chỉ ghi tệp, giao diện giữa các phần, ca kiểm và điều thiết kế chưa nói.

**Đích:** trang Dòng chảy dữ liệu có khối vòng phút theo ngày, đọc dòng `s03-vong-phut` do bước đo hằng ngày ghi.
**Cách làm:** câu đo của TT1 đổi phần gộp cuối → lệnh ghi một dòng mỗi ngày đăng → hàm đọc ở app gộp và phán → React vẽ.
**Thiết kế:** `docs/superpowers/specs/2027-01-01-bieu-do-vong-phut-design.md` · **Hợp đồng:** `_acceptance/bieu-do-vong-phut/contract.md`

## Ràng buộc chung

- Không migration, không lịch launchd mới, không sửa `460_thuoc-do-tre.sql`, `thuoc-dang-den-invest.mjs`, `cloud-sync*.sh`.
- Gộp mã vào `main` không được làm DB máy thu đổi: chưa có dòng nào thì bước hằng ngày không đo, không ghi.
- Trần 90 giây cho câu đo, 120 giây cho cả lệnh. Lỗi ở bước này không đổi mã thoát của `do-lam-giau.mjs`.
- Dòng lưu chỉ mang số, ngày và tên công tắc. Nguồn gọi là S03.
- Ca chạm DB chỉ chạy trên DB dùng một lần ở khe M5; Mac mini chỉ chạy ca thuần với DATABASE_URL hỏng và docker bị chặn.

## Điều thiết kế chưa nói, chốt ở đây

1. **Giờ đo: từ 05:00 giờ VN**, sau lượt nạp 00:00 và trước buổi sáng. Sai thì tốn: đổi một hằng số.
2. **Tin cổng hiện được mà chưa rõ lúc đủ trường** (`thieu_moc` của TT1) vào nhóm `cho`: không giấu tin nào. Sai thì tốn: ngày ấy đọc chậm hơn thật vài tin.
3. **Ngày đã chốt**: `muon = max(số cũ, tin hiện tới giờ − n đã chốt)`. Tin thiếu trường rồi mới hiện sau khi chốt mang giờ đủ trường cũ nên câu đo xếp nó vào «kịp»; phép trừ đưa nó
   về «muộn». Sai thì tốn: khi vừa có tin bị gỡ vừa có tin mới hiện, số muộn thấp hơn thật, nhưng không bao giờ giảm.
4. **Ngày trước đầu nhật ký đồng bộ** không đo được: bỏ qua có báo, không ghi thành «mọi tin đều muộn».
5. **Đủ ảnh chưa tới**: `p50` hay `p90` là `null` trong khi `n > 0`.
6. **Khối đứng ngoài điều kiện «có số dòng chảy»** của trang: bảng số dòng chảy hỏng thì khối này vẫn hiện.

## Cần soi khi chấm

- Nửa đêm giờ VN, không phải UTC, ở mốc cắt, ở ngày đăng và ở ngày đổi công tắc.
- Hai lượt chạy chồng nhau: khoá giao dịch, không nhân dòng.
- Dòng hỏng nằm giữa các dòng lành: chỉ ngày ấy trống.
- Ngày có 0 tin: không chia cho 0, không «đạt».
- Hai công tắc đổi sát ngày: nhãn không đè nhau ở 375 px.

## Việc 1. Câu đo và khuôn dòng

Tệp mới `scripts/vong-phut/dong.mjs`, ca thuần `scripts/vong-phut/dong.test.mjs`.

- `TEN_KIEM = "s03-vong-phut"`, `PHIEN_BAN = 1`, `SO_NGAY_DO = 28`, `GIO_DO = 5`.
- `cauNgay(sql460, { cat = true })` → câu SQL: phần CTE của 460 giữ nguyên, câu gộp cuối thay bằng `ngay, tong, n, p50, p90, kip10, kip30, muon, cho, chua_hien`, chỉ S03. Mốc không còn đúng một chỗ thì ném.
- `gopDong({ ngay, moi, cu, bai, trungVi, doi, luc, dungLai })` → `detail` đúng khuôn thiết kế.
- `doiCongTac(dong)` → `[{ ngay, ten, tu, toi, luc }]`, bỏ lần ghi cùng giá trị.
- Ca: chốt đúng lúc 00:00 ngày D+2; ngày chốt giữ `n, p50, p90, kip10, kip30`; `muon` không giảm; 49% và 50% trung vị; đổi công tắc 23:30.

## Việc 2. Lệnh đo và chỗ cắm

Tệp mới `scripts/vong-phut/do-ngay.mjs`, `scripts/vong-phut/do-ngay.db.test.mjs`; sửa `pipeline/do-lam-giau.mjs` (`vongPhutAnToan`, ngay sau `chuanDauRaAnToan`).

- Không tham số · `--dung-lai <1..28>` · `--thu`. Thoát 0 ghi hay chưa tới lượt, 1 hỏng, 2 tham số sai. Tệp dừng: `pipeline/logs/vong-phut.dung`.
- Ca DB đặt tên `BT37-AC-1/…`, `BT37-AC-4/…`, `BT37-AC-5/…`, `BT37-AC-6/…`, `BT37-AC-8/…`, `BT37-AC-11/…` theo E1, E4, E5, E6, E8, E11, mỗi chiều đỏ là một bản sao sửa đúng một chỗ.

## Việc 3. Hàm đọc ở app

Tệp mới `app/src/lib/vong-phut-theo-ngay.ts`; sửa `dq-checks.ts`, `dq-labels.ts`.

- `docVongPhutAnToan(db, nowMs): Promise<VongPhutKetQua>`; `gomVongPhut(rows, nowMs): VongPhut`.
- `ketLuan(d, "p50" | "p90")` → `{ dat: boolean | null, chu: string }`, tính trên mọi tin.

## Việc 4. Khối và hình

Tệp mới `app/src/components/ops/data-flow/vong-phut.tsx` (khối, dải tin muộn, bốn số, bảng ẩn) và `vong-phut-hinh.tsx` (hình); sửa `data-flow-view.tsx`, `data-flow-content.tsx`,
`data-flow-skeleton.tsx`, `charts/palette.ts`, `CONTEXT.md`.

- Ca jsdom `app/tests/vong-phut-theo-ngay.test.tsx`, dữ liệu giả `app/tests/fixtures/vong-phut-dong.mjs`; ca trang thật `app/tests/vong-phut-theo-ngay-db.test.tsx`.

## Việc 5. Lệnh của hồ sơ

`_acceptance/bieu-do-vong-phut/rang/`: `chay.sh <E1..E11|sau-ap>`, `chay-ca.mjs`, `man-hinh.mts` (E9), `do-that.mts` (E10, sau-ap). Rồi một lượt soát nhánh bằng người đọc mới, sửa một lần,
và xin khe M5.
