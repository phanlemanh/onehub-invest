# BT31 lịch đo và sao lưu vào sổ: kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** bốn lịch chạy từ hai tệp bọc trong kho, in giờ từng bước, vào sổ lượt chạy và trang Thu thập.

**Architecture:** thân hai tệp cũ giữ nguyên lệnh và thứ tự, gói mỗi đoạn thành một hàm rồi gọi qua `job_step`/`job_run` của `scripts/lib/job-step.sh`.
Ba lệnh sao lưu `exec 2>&1` ngay đầu để dòng giờ tới tệp sổ đọc. Sổ và Ops chỉ thêm khai báo.

**Tech Stack:** bash 3.2, node:test, PostGIS dùng một lần ở M5.

**Spec:** `docs/superpowers/specs/2026-12-29-lich-do-va-sao-luu-vao-so-design.md`, hợp đồng và `probes/canh.tsv` của hồ sơ `lich-do-va-sao-luu-vao-so`.

## Global Constraints

- Không đổi `scripts/lib/job-step.sh`, `scripts/lib/sao-luu-ngoai-may.mjs`, `pipeline/so-luot-chay/nap.mjs`, plist, migration.
- Phép đo ở Mac mini chỉ dùng lệnh giả: không chạm ổ SSD, Keychain, kênh tin, DB :5433. Phép đo cần DB chạy ở M5 qua khe phụ.
- Không đẩy hai tệp bọc hay `probes/cu/` trước khi giám sát phán về các tên phụ (hỏi 29/12).
- Việc 4 và 5 chạm tệp trùng PL22 (PR 908): chỉ viết sau khi PL22 gộp và nhánh lấy `main` một lần.

## Review Focus

- Vắng `job-step.sh`: lượt vẫn chạy đủ bước, cùng mã thoát (E1 chạy lại cả bộ).
- `kiem-db` tự bỏ vì tải cao sau khi chờ khoá: không dòng giờ nào (E1, E5).
- Thước trễ chết lúc nạp cũng thoát 1 như «có ô đỏ»: phân biệt bằng dòng kết quả (E2).
- Bản phụ hỏng rồi bản chính cũng hỏng: mã thoát là mã bản chính, sổ gọi tên bản phụ (E1, E5).
- `--dang` hỏng: bản cũ chạy lại bộ hậu xử lý không cờ; giữ nguyên (E1).

---

### Task 1: `scripts/do-chi-tieu-thu.sh`

**Files:** Create `scripts/do-chi-tieu-thu.sh`, Test `scripts/do-chi-tieu-thu.test.mjs`

**Interfaces:** Produces tác vụ `do-chi-tieu-thu`, bước `do-tuoi`, `do-so-luong`, `do-tre`, `dang`; dòng giờ ra stderr, không vào tệp ngày.

- [x] Step 1: viết tám ca của E2 (tên ca và mã đúng như `expected` của E2), chạy `node --test scripts/do-chi-tieu-thu.test.mjs`, đợi đỏ vì chưa có tệp bọc.
- [x] Step 2: viết tệp bọc. `do_tuoi` trả mã của bước đọc JSON; `do_so_luong` thêm `-v ON_ERROR_STOP=1`; `do_tre` trả 0 khi thước thoát 0 hoặc 1 kèm ít nhất
  một dòng ngày trọn, không thì mã của thước (0 mà không có dòng nào cũng là 1); `dang` trả mã của lần chạy đầu. Cuối tệp `exit "$JOB_RC"`.
- [x] Step 3: chạy lại, đợi 8 ca đạt; thêm ba bản phá của E2, đợi đỏ đúng ca.
- [x] Step 4: commit.

### Task 2: `scripts/sao-luu-ssd.sh`

**Files:** Create `scripts/sao-luu-ssd.sh`

**Interfaces:** Produces ba tác vụ `sao-luu-ssd`, `sao-luu-ssd-kiem`, `sao-luu-ssd-kiem-db` với dãy bước ở bảng «Chuỗi bước» của thiết kế.

- [x] Step 1: viết tệp bọc; `init`, `trang-thai`, lệnh lạ giữ nguyên chữ. `kiem-db` hỏi ổ đúng một lần, xét giờ và tải, rồi mới in `kiem-o`.
- [x] Step 2: `bash -n`, rồi việc 3 là phép thử của tệp này.

### Task 3: `probes/truoc-sau.mjs` (E1)

**Files:** Create `_acceptance/lich-do-va-sao-luu-vao-so/probes/truoc-sau.mjs`, `probes/cu/{do-chi-tieu-thu,sao-luu-ssd}.sh.txt`

**Interfaces:** Consumes `probes/canh.tsv`. Produces `canh-gia.mjs` (nhà giả, lệnh giả, danh sách cảnh) để việc 6 dùng lại.

- [x] Step 1: chép nguyên văn hai tệp cũ; viết nhà giả và 34 cảnh; chạy bản cũ, đợi mã bằng cột `ma_cu`.
- [x] Step 2: so bản mới với bản cũ, có và vắng thư viện; đợi 0 lệch.
- [x] Step 3: sáu bản phá của E1, đợi mỗi bản bị gọi tên đúng cảnh.
- [x] Step 4: commit.

### Task 4: khai sổ và Ops (sau PL22)

**Files:** Modify `pipeline/so-luot-chay/job-theo-lich.mjs`, `app/src/lib/luot-chay-danh-muc.ts`, `docs/ops/canh-bao-day.md`, `pipeline/scripts/so-luot-chay-*`, `app/tests/luot-chay*`

- [x] Step 1: thêm bốn mục vào `THEO_LICH`, bỏ bốn hàng `CHUA_IN` và hằng `NGOAI_KHO`; sửa số trong test 15→19 mục, 14→18 lịch, 10→6 chưa đo; thêm bốn nhãn lịch vào `NHAN_NGOAI_KHO`.
- [x] Step 2: nhãn Ops theo bảng «Chuỗi bước»; chạy E3, E6, E7 (thuần) tại máy; E4, E8 ở M5.
- [x] Step 3: `canh-bao-day.md` chỉ tệp đầu ra trước, `.err.log` sau; commit.

### Task 5: ảnh màn (sau việc 4)

**Files:** Create `probes/man-chup.sh`, `man-chup.mjs`, `man-them.sh`, `man-them.mjs` theo mẫu ZC37. Chạy ở M5, bốn ảnh E9.

### Task 6: `probes/vao-so.sh` (E5) và `probes/pham-vi.sh` (E10)

- [x] Step 1: `vao-so.mjs` chạy 29 cảnh do lịch gọi bằng `canh-gia.mjs`, ghi hai luồng theo `noi-ghi.json`, nạp bằng `nap.mjs`, so cột cuối `canh.tsv`; bản phá bỏ `exec 2>&1`. M5.
- [x] Step 2: `pham-vi.sh` theo mẫu ZC37, thêm dò tên nguồn bằng `scripts/lib/tier-a-source-names.mjs`; ghi hai sha sau commit mã cuối.
- [x] Step 3: `soat-chu.mjs` là phần soát chữ của E10, `pham-vi.sh` gọi nó; trước mỗi lần đẩy chạy thêm `--tung-commit`. Thẻ Cổng Bằng chứng nêu hai chỗ miễn ở mục
  sửa phép kiểm (giám sát phán 30/12).
