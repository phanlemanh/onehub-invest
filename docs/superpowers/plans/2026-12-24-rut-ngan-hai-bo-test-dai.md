# HT83 rút ngắn hai bộ test dài — kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Làm tuần tự trong một phiên; mỗi bước một ô.

**Goal:** KDM-AC-3 và sáu ca nặng của test-posts chạy dưới một nửa giờ cũ, vẫn bắt đủ 16 ô lỗi mà bản cũ bắt.

**Architecture:** Thước KDM có thêm chế độ `--ba-chieu`: một lượt nền cả kho, rồi ba chiều cách nhau bằng SAVEPOINT. test-posts đọc tập bài nhỏ trong lược đồ riêng, dựng bằng một hàm
chung. Bằng chứng nặng chạy một lần trên M5, ghi ra tệp kèm băm; phép đo đọc lại tệp ấy.

**Tech Stack:** Node 24 `node:test`, `pg`, PostgreSQL 17 (`transaction_timeout`), `db/db-thu.sh`.

**Spec:** `docs/superpowers/specs/2026-12-24-rut-ngan-hai-bo-test-dai-design.md`; hợp đồng `_acceptance/rut-ngan-hai-bo-test-dai/contract.md`.

## Global Constraints

- Không sửa mã bộ nạp (`pipeline/transform-*.mjs`, `write-offers.mjs`, `test-posts.mjs`), không migration.
- Không đổi tên ca, không bỏ hay sửa chữ một câu `assert` nào của hai tệp test; chỉ được thêm.
- Ca chạm DB chỉ chạy trên M5 (`may-phu.mjs`), không chạy trên Mac mini. Mọi ghi nằm trong giao dịch hoàn lại.
- Trong `scripts/kiem-tin-rao-gan-khu-vuc.mjs` mọi câu ghi phải đứng giữa `query("BEGIN")` và `query("ROLLBACK")` theo thứ tự dòng (`khong-db-chung.sh`), nên các hàm có câu ghi
  viết lồng trong `main`, sau BEGIN.
- Trần: `TRAN_LUOT` 2.700.000 ms giữ nguyên; trần KDM-AC-3 còn 2.700.000; trần bảy ca test-posts giữ nguyên.
- Bằng chứng không mang chữ bài, tên người bán, mã tin thật hay mã bài thật: dòng `broker:` bị lọc, mã đổi thành ký hiệu băm.

## Review Focus

- Tập bài rỗng một kênh → hàm dựng tập phải ném lỗi nêu kênh, không để bộ nạp dừng vì «lượt nạp rỗng» rồi ca đỏ khó hiểu.
- Máy chủ đóng kết nối vì hết hạn giao dịch → client phát sự kiện `error`; không có chỗ nghe thì cả tệp test sập, ca kế không chạy.
- Lỗi giữa một chiều (SQL hỏng) → giao dịch ở trạng thái aborted; phải lùi về mốc rồi mới chạy chiều kế, và lỗi phải làm lượt đỏ.
- Chiều thường đỏ vì lượt nền đỏ → khối thường phải mang cả dòng FAIL của lượt nền.
- `--ba-chieu` gõ kèm `--pha`, hay thiếu `--thu` → thoát 2, không mở kết nối.

---

### Task 1: hàm dựng tập bài

**Files:** Create `pipeline/lib/tap-bai-nho.mjs`; Test trong `_acceptance/rut-ngan-hai-bo-test-dai/rang/` (Task 4) và chính sáu ca test-posts.

**Interfaces — Produces:**
- `dungTapBai(c, { chon, thamSo = [], tienTo = "tb" }) → { sc, bai: { S03, S05 }, nghi, dem }` — trong giao dịch đang mở: `luocDoRieng(c, ["stg_zalo_posts"])`, đổ các dòng `public.stg_zalo_posts t`
  thoả `chon`, `ANALYZE`, cho nghỉ các tin S03, S05 không có bài nào trong tập (lý do theo biểu thức migration 101), trả `dem` là mốc bộ đếm sau khi dựng.
- `CHON_TEST_POSTS` — mọi bài thử (`TEST_POST_SQL_T`) hoặc 2.000 bài mỗi kênh theo `md5(post_id)`.
- `CHON_CUNG_NHOM` — bài có mã ở `$1`, hoặc cùng `conversation_id` với chúng.
- `demBangThat(c) → { doc, them, sua, xoa }` — từ `pg_stat_xact_all_tables` của `public.stg_zalo_posts`. `soDongThat(c)` — `count(*)` của bảng ấy.
- `kiemBangThat(c, dem, soDong)` — ném `AssertionError` «bảng bài thật bị đọc n dòng» hay «bị ghi (thêm, sửa, xoá, hay đổi số dòng)».

- [ ] Viết tệp; kênh nào ra 0 bài thật thì ném `tap-bai-nho: tập không có bài kênh S0x`.
- [ ] `node --check`; commit cùng Task 2.

### Task 2: test-posts đọc tập bài

**Files:** Modify `pipeline/scripts/test-posts.test.mjs`.

- `withTx(fn, { tap = false, tran = null } = {})`. `tap`: dựng tập trước khi đăng ký snapshot fixture; sau `fn`, trước ROLLBACK, gọi `kiemBangThat`. `tran`: ngay sau `BEGIN` chạy
  `SET LOCAL transaction_timeout = <tran>`; `c.on("error", () => {})` đặt trước `connect`.
- Sáu ca AC-2, AC-4, AC-5, AC-6, AC-8, AC-9 gọi `withTx(fn, { tap: true, tran: <đúng trần của ca> })`; AC-3 S05 giữ nguyên lời gọi.
- In một dòng cho phép đo: `tập bài: S03 n · S05 n · cho nghỉ n · đọc bảng thật 0`.

- [ ] Sửa `withTx` và sáu lời gọi; không đụng thân ca.
- [ ] Chạy trên M5: `bash db/db-thu.sh oneinvest_suite_ht83 --chay node --test pipeline/scripts/test-posts.test.mjs`. Expected: mọi ca xanh, mỗi ca nặng dưới 60 giây.
- [ ] Commit.

### Task 3: thước KDM ba chiều trên một lượt nền

**Files:** Modify `scripts/kiem-tin-rao-gan-khu-vuc.mjs`, `scripts/kiem-tin-rao-gan-khu-vuc.test.mjs`.

- Đối số: `PHA` còn `bo-099`, `bo-tra-du-an`. `--pha khong-sua`, `--pha mo-loc`: thoát 2, câu báo có «--ba-chieu», trước khi nối DB. `--ba-chieu` đòi `--thu` và không đi với `--pha`.
- `--thu --ba-chieu` in: khối nền; dòng `mồi …` sáu dòng; rồi ba khối mở bằng `── chiều <thường|không sửa|mở lọc>`, đóng bằng `kiem-tin-rao-gan: PASS|FAIL (n)` và `── hết chiều <tên>: mã <0|1>`.
  Mỗi khối in lại sáu dòng mồi, dòng «trạng thái trước …», và `băm trạng thái trước: <md5> · <n> tin thật trỏ khu vực không hợp lệ` (md5 của `areas` và `sale_offer_records`).
- Lượt đo: thường = S03, S05 cả kho + S06 `listIds: tập S06`; không sửa = không nạp; mở lọc = tập bài `CHON_CUNG_NHOM` + S06 theo tập. Tập S06 như design §2.
- Sau mỗi chiều `ROLLBACK TO SAVEPOINT`, băm lại; lệch thì `FAIL chiều «<kế>» bắt đầu từ trạng thái lệch (sau chiều «<vừa xong>»)` và dừng.
- Dòng đếm: `lời gọi nạp: nền 3 · thường 3 · không sửa 0 · mở lọc 3` cùng số bài, số tin từng lần từ kết quả bộ nạp trả về.
- Mã chung: 0 khi thường 0, không sửa 1, mở lọc 1, không chiều nào lẫn, và dòng ROLLBACK đạt; ngược lại 1.
- Test KDM-AC-3: một `chayLenh("--thu", "--ba-chieu")`; hàm `khoi(out, ten) → { code, out }`; ba biến `xanh`, `khongSua`, `moLoc` lấy từ đó; mọi câu `assert` cũ giữ nguyên chữ; thêm câu
  cuối đòi mã chung 0. Trần ca `2_700_000`.

- [ ] Sửa thước, giữ đường `--thu` cũ in y nguyên từng dòng.
- [ ] Sửa test.
- [ ] Chạy trên M5 cả tệp test KDM. Expected: xanh, dưới 2.700 giây; `khong-db-chung.sh` xanh.
- [ ] Commit.

### Task 4: phép đo bằng chứng

**Files:** Create `_acceptance/rut-ngan-hai-bo-test-dai/rang/{moc.json,chay.sh,doc.mjs,m5-luot.sh,cay-hong.mjs,duong-cu.mjs,ca-treo.mjs,cho-nghi.mjs,dem-assert.mjs}`; Create `evidence/m5-*.json`.

- `moc.json`: commit gốc `59682201f` của hai tệp test và thước, để lấy bản cũ bằng `git show`.
- `m5-luot.sh <phần>`: mỗi phần ghi một tệp `evidence/m5-<phần>.json` gồm vai máy, dấu bản chép DB, băm mọi tệp trong `paths`, kết quả từng ca. Phần: `gio` (bản cũ rồi bản mới, lần lượt),
  `cay-cu`, `cay-moi`, `duong-cu`, `nghi`, `treo`, `mo-loc-ca-kho`. Mỗi phần chạy lại được riêng.
- `cay-hong.mjs`: bản sao cây mã, thay đúng một chỗ, không khớp đúng một chỗ thì dừng nêu mã.
- `doc.mjs E1..E8`: đọc evidence, đỏ khi băm khác cây, chạy các ô chiều đỏ trên bản sao đầu ra. `chay.sh` gọi `doc.mjs`.

- [ ] Viết, thử `doc.mjs` bằng evidence dựng tay hai chiều.
- [ ] Chạy khô từng phần ngắn trên M5 (`treo`, `nghi`), rồi hỏi giám sát khe đêm cho `gio`, `cay-cu`, `cay-moi`, `duong-cu`, `mo-loc-ca-kho`.
- [ ] Commit bằng chứng; contract sang `implemented`; S4.

### Task 5: tài liệu

- [ ] `pipeline/CLAUDE.md` một dòng về `lib/tap-bai-nho.mjs`; ROADMAP §2 một dòng as-built; chú thích đầu hai tệp test nói vì sao đọc tập nhỏ.
