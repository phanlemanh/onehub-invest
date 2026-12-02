# Kế hoạch thi công — ro-quang-cao-ngoai-so-tin (GT8, T2)

Hồ sơ `_acceptance/ro-quang-cao-ngoai-so-tin/` (Cổng Phạm vi duyệt 01/12, `d8cf04550`). Thiết kế:
`docs/superpowers/specs/2026-12-01-ro-quang-cao-ngoai-so-tin-design.md`. Worktree `.claude/worktrees/ro-quang-cao`, nhánh
`fix/ro-quang-cao-ngoai-so-tin`, gốc cắt `2fedfce9e`.

**Ràng buộc chạy:** S3 chỉ bắt đầu sau khi U1 nhả khoá s4 của va-nhap-ghep và ghi danh sang worktree này (phán GS (1)). Trên
Mac mini chỉ chạy test thuần, đích danh; E4/E5 (db-thu --chay) và E6 (--chay-trong) chạy qua lượt s4 hoặc soát M5 do GS xếp.
TDD: mỗi task viết test đỏ trước, rồi mã, rồi xanh. Mọi task tuần tự (cùng chạm `transform-zalo.mjs` hoặc phụ thuộc hàm nhãn) —
không fan-out.

## Task 1 — Ghim tập audit và tập quảng cáo (AC-2, trước khi viết luật)

- Rút tập quảng cáo theo Hỏi-1 (d-11): mẫu ngẫu nhiên có hạt giống cố định các bản chữ S03 trên máy thu có từ hai giá (khuôn số +
  tỷ/triệu), kể cả không có «từ … tỷ»; không dùng hàm nhãn để chọn. Gắn nháp nhãn `quang-cao | ro | mot_can | tim` (trợ lý
  điền nháp, người duyệt ở Cổng Bằng chứng). Tập nằm ở `research-local/` của máy thu (tầng A: chữ bài không vào kho).
- `pipeline/scripts/do-nhan-bai-audit.mjs --ghim` ghi `_acceptance/ro-quang-cao-ngoai-so-tin/evidence/audit-bam.json`: sha256
  của `mau-gom.json`, ba tệp `gom-*.json`, tệp tập quảng cáo; chỉ băm + số dòng, không chữ.
- Commit riêng TRƯỚC Task 2 (thứ tự commit là bằng chứng «ghim trước luật»).

## Task 2 — Hàm `nhanBaiS03(chu)` + ma trận (AC-1)

- Test trước: `pipeline/scripts/nhan-bai-s03.test.mjs` — ma trận hằng (mỗi nhãn + bốn ca ưu tiên: bài tìm có chữ «bán»; một căn hai
  giá cũ → mới; một căn có giá/m² cạnh tổng giá; bảng giá có dòng liệt kê), assert số ca = số phần tử; ca đột biến tiêm thứ tự
  đảo / bỏ luật quảng cáo phải đỏ gọi tên ca.
- Mã ở `pipeline/transform-zalo.mjs`, cạnh `laRoHang`: đếm cụm giá khác nhau (khuôn số + tỷ/triệu, chuẩn hoá về tỷ), tín hiệu giá
  khoảng/sàn và tín hiệu bảng giá cho `quang-cao`; `ro` = ≥3 cụm giá hoặc `laRoHang`, trừ ca một căn nhiều giá; `tim` =
  `laYeuCau(chu, LUAT_PL44)`. Thứ tự quảng cáo → rổ → tìm. Nhận chữ đã NFKC (`chuDocS03`). Tham số tiêm `{ _thuTu, _boLuat }`
  chỉ cho test đột biến.

## Task 3 — Thước audit (AC-2)

- `pipeline/scripts/do-nhan-bai-audit.mjs --kiem`: kiểm băm với `audit-bam.json` (lệch/vắng → thoát 2 gọi tên tệp); chạy hàm trên
  198 bản đồng thuận (ro ∪ quang-cao một lớp), ngưỡng khớp ≥ 95% và `mot_can` nhầm ≤ 3% (thoát 1 «DUOI NGUONG»); báo riêng tỉ lệ
  trên tập quảng cáo; in bảng nhầm lẫn chỉ số đếm. Thêm ca chiều đỏ vào `nhan-bai-s03.test.mjs`: hàm trả null → thước thoát 1.
- Chỉnh luật Task 2 trên tập này tới qua ngưỡng; mỗi lần chỉnh không đụng tệp đã ghim.

## Task 4 — Transform (AC-3)

- Test trước (cùng tệp test, client giả): lô năm bài → chỉ bài một căn thành tin; `bai_ro = 1`, `bai_quang_cao = 1`; bài tìm có
  «bán» vào `bai_yeu_cau`; log «rổ 1 · quảng cáo 1»; tiêm `nhanBai: () => null` → ca đỏ «rổ thành tin».
- Mã: trong vòng `for (const { p, pr, chu } of docBai)` (`runTransformZalo`), gọi `nhanBai(chu)` ĐẦU vòng: `tim` → đẩy
  `baiYeuCau`, `continue`; `ro`/`quang-cao` → đếm, `continue`. Thêm tham số tiêm `nhanBai = nhanBaiS03`, trả `bai_ro`,
  `bai_quang_cao`, in một dòng log. Không đổi `write-offers.mjs`: tin cũ nghỉ `het_trong_luot` (PL14).

## Task 5 — Thước DB hai bản chép (AC-4, AC-5)

- `pipeline/scripts/do-ro-quang-cao-db.mjs --kiem [--ghi-evidence] [--doi-chung]`: chỉ nhận DB `oneinvest_*` (DB chung → thoát 2);
  dựng bản chép thứ hai từ bản db-thu đang chạy (`CREATE DATABASE … TEMPLATE`); nền chạy transform-zalo + `420_price_rank.sql` của
  `2fedfce9e` (git show vào thư mục tạm, mượn node_modules), nhánh chạy của HEAD. Đếm theo nhãn của bài nguồn (gọi chính
  `nhanBaiS03`): tin sống, qua `VISIBLE` (đọc điều kiện từ `offers-public.ts`, không chép tay), trong `offer_price_rank`.
- Rào: đối chứng nền ro/qc > 0 và tim > 0; nhánh = 0 ở cả ba đường (thoát 1 «CON TIN RO»); tin rời không nhãn = 0 (thoát 1 «ROI KHONG
  NHAN»); ghi `evidence/chay-thu.md` (số đếm) và 20 mẫu ra `.acceptance-runs/ro-quang-cao-ngoai-so-tin/mau-roi-kho.md` (gạt SĐT).
- Chạy thật qua lượt s4 (E4/E5 long_running 120); trên Mac mini chỉ `node --check`.

## Task 6 — Nhánh data-flow + 600 (AC-6)

- `pipeline/lib/nhanh-bai-s03.mjs`: `NHANH` thêm `ro`, `quang-cao`; `nhanhCuaBai` dùng `nhanBaiS03` cho ba nhãn (bài tìm có loại
  nay cũng vào `yeu-cau`, khớp transform mới), bài chỉ-ảnh giữ trước.
- `pipeline/sql/600_data_flow.sql`: thêm hai cột `basket`, `ad` (AC-6: hai khoá đếm riêng; màn gộp một nút) ở `posts_daily`, tổng ngày, khối nhóm, mốc ngày — cùng chỗ `inquiry`. Cờ nhánh tắt → không khoá.
  Báo chồng vùng N1 trên 600 trước khi sửa.
- `pipeline/scripts/nhanh-ro-quang-cao.itest.mjs` (cụm trống): bài giả mỗi nhánh → `napNhanhBai` + 600 cùng phiên → khoá đúng số;
  ghi/so fixture `app/tests/fixtures/data-flow-ro-quang-cao.json` (lệch → «FIXTURE LECH 600»; cờ `--ghi-fixture` sinh lại); ca
  đột biến «NHANH LECH NHAN».

## Task 7 — App Ops (AC-6, AC-7)

- ReUI: viết plan theo `.agents/skills/reui/SKILL.md` trong trả lời trước khi sửa UI; dùng lại khuôn nút Sankey của Yêu cầu.
- `app/src/lib/data-flow-queries.ts`: thêm khoá vào `BRANCH_KEYS` và kiểu ngày; `flow-sankey-data.ts`: nút «Rổ hàng, quảng cáo» rẽ từ
  «Bài cần đọc» cạnh «Đọc thành Yêu cầu», có cả khi 0, gợi ý theo Đặc tả UX; số theo ngày cạnh số Yêu cầu (`stage-face.tsx`,
  `flow-branches.ts`). «Đọc được» không đổi. Nhãn mới thêm vào `CONTEXT.md` cùng commit.
- `app/tests/data-flow-ro-quang-cao.test.tsx` nạp fixture Task 6; ca đỏ bỏ khoá khỏi `BRANCH_KEYS`.
- E8 ui-check do tác tử chấm làm trên dev :3456 (tài khoản ops thử).

## Task 8 — Hồi quy + lời áp (AC-8, AC-9)

- `pipeline/scripts/gt8-hoi-quy.sh`: liệt tệp test S03 cũ (RM1, PL42, PL43, PL44, PL46), `git diff 2fedfce9e` không mất dòng assert
  (thoát 1 in dòng), rồi `node --test` các tệp ấy.
- `_acceptance/ro-quang-cao-ngoai-so-tin/ap.md`: lệnh áp (lượt transform đêm từ main, không lượt tay), số chạy thử dẫn
  `evidence/chay-thu.md`, sao lưu trước (`pg_dump` bảng `sale_offer_records`), cách lùi (revert + chạy lại transform), lệnh kiểm sau
  với bốn ô màn.

## Sau Task 8

`/verify` (test đích danh trên Mac mini) → contract `implemented` → xin s4 (`--uoc-phut` theo số đo E4) → S4 → Gate 2.
