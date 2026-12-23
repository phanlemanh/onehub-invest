# GT17 bật đổi giá cùng căn: kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Chứng minh trên bản chép DB máy thu rằng hai công tắc gom tin S03 bật được, tắt được và đếm đúng, rồi viết hồ sơ áp để một buổi có thể bật thật.

**Architecture:** Mã sửa đã có trên nhánh và bộ test pipeline trọn đã xanh trên M5 (23/12, c92058bcf). Việc còn lại là phép đo: một khung dùng chung dựng DB thử, cây mã và bộ so
theo tập bài; bảy lệnh đo đứng trên khung ấy, mỗi lệnh có chiều đỏ; hai ca DB còn thiếu; hồ sơ áp hai chặng. Mã sản phẩm chỉ đổi khi một phép đo đỏ.

**Tech Stack:** bash, Node ESM `.mjs`, `node:test`, PostgreSQL (container `one-invest-db`), launchd (chỉ đọc).

**Spec:** `docs/superpowers/specs/2026-12-23-bat-doi-gia-cung-can-design.md` · hợp đồng và bộ đo ở `_acceptance/bat-doi-gia-cung-can/{contract.md,evals.yaml}`

## Global Constraints

- Không áp migration 176, không bật công tắc, không tạm dừng `cloud-sync` trên máy thu. Lời duyệt 23/12 chỉ phủ viết mã và chấm.
- Lệnh chạm DB chỉ chạy ở khe M5 hoặc khi giữ khoá `s4`. Xem khe được cấp (`khe`, `may` trong `chu.json`) TRƯỚC khi khởi lệnh. Mac mini không khoá thì chỉ `node --check` và test thuần nêu tên.
- DB thử chỉ mang tên `oneinvest_gt6_*` (khung của GT6) hay `oneinvest_suite_*`; xoá trong trap EXIT; không chạm `oneinvest`, `oneinvest_may_thu`, `oneinvest_suite_mau`.
- Không sửa `db/migrations/**`, không sửa thước của GT5, GT6, GT9 (`ham-gom.sh`, `gt6-db.mjs`); chỉ gọi lại.
- Kho công khai: phép đo chỉ in số đếm và `offer_id`; không chữ bài, tên, SĐT, tên nguồn thật.
- Mọi phép đo mới có cặp hai chiều trên cùng bản chép: vật lành thì xanh, phá vật trong bản sao thì đỏ với thông điệp ghim số hoặc `offer_id`. Đỏ vì lỗi nhập mã không tính.
- Bản chép DB máy thu trên M5 thay ngày 23/12 khoảng 14:20. Mọi phép đo so hai chiều trên cùng một bản chép; không phép đo nào ghim số của bản 20/12. Một lượt đo không vắt qua lúc thay bản chép.
- Mốc mã: trước GT6 là `1c389fe40`; mã PR 842 là `49cb0508f`. Mốc 45 ngày của Căn giá tốt cố định bằng `MOC` cho cả lượt.
- Một lượt nạp S03 trên M5 mất 330–504 giây (đo 23/12). Phép đo nhiều lượt chạy tối đa hai DB thử song song.

## Review Focus

1. Lượt nạp bị ngắt giữa chừng khi công tắc vừa bật: kho phải y như trước lượt, lượt sau chạy lại được (Task 6).
2. Tắt công tắc khi chưa từng có vết, và giá thật đổi đúng lượt ấy: trigger 059 vẫn ghi đúng một dòng (Task 2).
3. Dòng 059 trùng giá cũ, giá mới với một lần đổi trong chuỗi: không bị nhận nhầm là dòng theo bài rồi xoá khi tắt (Task 2, Task 4).
4. Lượt nạp theo lịch 15 phút chen vào buổi áp: số kiểm không được lấy khi một lượt đang chạy (Task 7).
5. Lùi trọn bằng bảng phát biểu đã sao lưu: phải diễn tập trên bản chép, không chỉ viết trong hồ sơ (Task 6, Task 7).

---

### Task 1: Khung đo chung

Phục vụ E1, E4, E6, E8, E9, E11, E13 · independent: false (Task 3–6 cần nó) · verify: `node --test _acceptance/bat-doi-gia-cung-can/probes/so-tin.test.mjs`

**Files:** Create `_acceptance/bat-doi-gia-cung-can/probes/khung.sh`, `so-tin.mjs`, `so-tin.test.mjs`, `dem-bo-anh.mjs`

**Interfaces — Produces:**
- `khung.sh` (source): đọc `dung-thu.sh` của GT6; `cay_ma <biến> <sha|HEAD>` dựng cây mã riêng, `HEAD` kèm sửa dở và hồ sơ GT17 dựng `signed-off` trong cây ấy; `bat <db> <cây> <hai-tang|doi-gia> <bat|tat>` gọi
  `cong-tac-gom-tin.mjs`, thoát khác 0 thì dừng; `chuoi <db> <cây> <nhãn>` chạy transform → `phuong-tu-du-an --ghi --noi-tiep` → `refresh-bait-gap` → `xep-hang-gia` rồi chụp; `nhan_db <từ> <tới>`; dọn ở trap EXIT.
- `so-tin.mjs chup <tệp>`: tin S03 sống theo tập bài (loại, giá, giá/m², diện tích, khu, tin cậy, số phòng ngủ, dự án, ba cột tín hiệu, có trên Căn giá tốt), tập dòng `price_change` (tin, bài, giá cũ, giá mới, giờ), dòng 059 kèm id.
- `so-tin.mjs so <a> <b> --khong <trường,…> --toi-da <trường>=<n> --man <phần trăm> --lich-su bang`: thoát 1 khi vượt, thông điệp `ĐỎ: khác <trường> <n> tin: <offer_id…>`; hàm thuần `soSanh(A, B, luat)` xuất ra để test.
- `dem-bo-anh.mjs <chụp> [--kiem]`: đếm theo tập băm tệp, không dùng khoá gom.

- [ ] Viết `so-tin.test.mjs` cho `soSanh`: bằng nhau thì 0 lỗi · một tin khác giá thì lỗi ghim `offer_id` · 10 tin khác phường đạt, 11 tin đỏ với `phường=10` · Căn giá tốt 100 → 98 đạt, 100 → 97 đỏ với 2% · hai tập dòng lịch sử cùng số lượng khác nội dung thì đỏ.
- [ ] Chạy test, chờ đỏ vì chưa có `soSanh`; viết `so-tin.mjs`; chạy lại xanh.
- [ ] Chuyển `dem-bo-anh.mjs` và khung bash từ bản đo tạm 23/12; `bash -n`, `node --check`; commit.

### Task 2: Hai ca DB còn thiếu, và lệnh ba lỗi

Phục vụ E3 (AC-3), AC-4 · independent: true · verify: `ba-loi.sh` ở khe M5

**Files:** Modify `pipeline/tests/doi-gia-transform.itest.mjs`; Create `probes/ba-loi.sh`

- [ ] Ca «GT17-AC-4 dòng 059 trùng giá cũ, giá mới với một lần đổi»: nạp A, B khi bật; chèn dòng không khoá bài A→B giờ `now()`; nạp bật, nạp tắt; dòng ấy còn nguyên `id` và mọi cột sau mỗi lượt, số dòng có khoá bài là 1 rồi 0.
- [ ] Ca «GT17-AC-4 tắt không vết, giá thật đổi»: chưa từng bật; tin một bài, sửa `price_vnd` của tin rồi nạp khi tắt; đúng một dòng 059, không dòng có khoá bài.
- [ ] `ba-loi.sh`: chạy itest trên DB lượt, chờ thoát 0; chạy hai ca bài muộn trên trọn cây `49cb0508f` với tệp test của nhánh, chờ cả hai `✖` ở phép so dòng lịch sử. Nếu tệp test nhập hàm mà cây cũ không có thì lệnh thoát 2, không tính là đỏ.
- [ ] Chạy ở M5; commit.

### Task 3: Giá trên mét vuông

Phục vụ E1 (AC-1, AC-2) · independent: true sau Task 1 · verify: `gia-m2.sh`

**Files:** Create `probes/gia-m2.sh`

- [ ] Một DB, hai tầng bật, đổi giá tắt; nhân thành hai DB chạy song song: `1c389fe40` ở DB một, HEAD ở DB hai; sau đó `49cb0508f` ở DB một.
- [ ] HEAD so `1c389fe40` trên tin có chữ: giá, tập bài, tin cậy, tập dòng lịch sử 0 khác; mọi tin khác `price_perm2` đều khác `area_m2`, và số ấy lớn hơn 0; 0 tin quá 1 tỷ/m²; in số tin để trống vì trần.
- [ ] Chiều đỏ: cùng phép so với `49cb0508f` thoát 1, in số tin lệch, lớn hơn 0 (bản chép 20/12 là 228; số ấy không phải ngưỡng). Chạy ở M5; commit.

### Task 4: Bật, tắt, bật lại, lùi 176

Phục vụ E4, E6 (AC-4, AC-6) · independent: true sau Task 1 · verify: `bat-tat-lui.sh`

**Files:** Create `probes/bat-tat-lui.sh`

- [ ] Chưa từng bật → cấy một dòng 059 trùng giá với một lần đổi → bật → nhân DB cho chiều đỏ → tắt → bật lại → lùi 176, áp 176, nạp.
- [ ] Tắt so chưa từng bật; bật lại so lần bật đầu; sau lùi so trước lùi: 0 tin khác ở tập bài, giá, giá/m², ba cột tín hiệu; tập dòng lịch sử bằng nhau hai chiều; dòng 059 còn nguyên id và mọi cột.
- [ ] Chiều đỏ trên DB nhân, chạy song song: tắt bằng `49cb0508f` thì thoát 1 ghim số tin còn tín hiệu; lùi, áp lại rồi nạp bằng `49cb0508f` thì thoát 1 ghim hai số dòng. Chạy ở M5; commit.

### Task 5: Lệnh bật có kiểm, và GT6 không lùi

Phục vụ E8 (AC-7), E9 (AC-8) · independent: true sau Task 1 · verify: `lenh-bat.sh`, `khong-lui.sh`

**Files:** Create `probes/lenh-bat.sh`, `probes/khong-lui.sh`

- [ ] `lenh-bat.sh`: bảng bảy ô của E8 theo thứ tự (hồ sơ `approved` như hiện nay · hai tầng tắt · chưa có 176 · đổi giá đang bật mà bật hai tầng · lượt nạp giữ khoá · `--thu` · đủ), mỗi ô in mã thoát và số dòng `ops_audit` tăng, chờ 3/+0 năm lần, 0/+0, 0/+1.
- [ ] `khong-lui.sh`: đếm nền cặp chỉ khác giá (lớn hơn 0) → bật bằng lệnh → nạp hai lần → `dem-cap --kiem`, `kiem-lich-su`, `treo` đạt, lượt hai bằng lượt một. Chiều đỏ: `kiem-lich-su --pha them` thoát 1 ghim `offer_id`.
- [ ] Chạy ở M5; commit.

### Task 6: Hai chặng, đường lùi, bài chỉ có ảnh

Phục vụ E11 (AC-9), E13 (AC-10) · independent: true sau Task 1 · verify: `hai-chang.sh`, `bai-anh.sh`

**Files:** Create `probes/hai-chang.sh`, `probes/bai-anh.sh`

- [ ] `hai-chang.sh`, nhánh gốc: `1c389fe40` rồi HEAD, chưa 176, tắt cả hai → 0 khác theo tập bài và tập dòng lịch sử. Áp 176, bật hai tầng, nạp (chặng một), nhân DB.
- [ ] DB một: tắt hai tầng, nạp, so với lúc chưa bật. DB hai, song song: bật đổi giá, nạp (chặng hai) → tắt đổi giá, nạp, so chặng một → bật lại, nạp → tắt thẳng hai tầng, nạp, so lúc chưa bật. Luật so: loại, giá, giá/m², diện tích, tin cậy 0 khác; phường, dự án, số phòng ngủ tối đa 10 tin mỗi trường; Căn giá tốt lệch tối đa 2%; `treo` đạt ở cả hai chặng.
- [ ] Ngắt giữa chừng: `SIGKILL` lượt nạp chặng một khi nó đang giữ khoá nạp; ảnh chụp sau bằng ảnh chụp trước, lượt chạy lại thoát 0.
- [ ] Lùi trọn: chép bảng phát biểu trước chặng một, tắt, trả bảng, nạp; in số tin còn khác. Số này vào hồ sơ áp, không phải tiêu chí.
- [ ] Chiều đỏ: `treo-do` ghim `offer_id`; đổi giá một tin ở bản sao thì `so-tin.mjs so` thoát 1 ghim `offer_id`.
- [ ] `bai-anh.sh`: bật hai tầng, nạp, `dem-bo-anh.mjs --kiem` (0 bộ cùng nhãn ở hai tin, 0 tin mang hai bộ, 0 người đăng mất, các số nền lớn hơn 0). Chiều đỏ: mã `49cb0508f` trên DB nhân thoát 1 in số tin dư; dời một bài sang tin khác thì vế «hai bộ ảnh» đỏ.
- [ ] Chạy ở M5; commit.

### Task 7: Hồ sơ áp hai chặng

Phục vụ AC-9, phần «Số đổi trên màn» · independent: false (cần số của Task 3–6) · verify: diễn tập trọn chuỗi lệnh của hồ sơ trên một DB thử ở M5

**Files:** Create `_acceptance/bat-doi-gia-cung-can/ho-so-ap.md`, `kiem-sau.sql`

- [ ] Mỗi chặng đủ năm thứ: lệnh áp, số chạy thử, sao lưu trước (DB và bảng phát biểu riêng), cách lùi, lệnh kiểm sau. Bất biến lệch một là lùi; số trôi so với lượt chạy thử trong 24 giờ, quá 2% thì dừng và báo.
- [ ] Giờ áp 22:15–23:50 giờ VN: lịch nạp nhanh chạy 07:00–22:00 mỗi 15 phút, lượt trọn chạy 00:00 (đọc launchd 23/12). Quá 23:50 mà chặng nào chưa kiểm xong thì lùi chặng ấy. Ghi cách biết không lượt nào đang chạy trước mỗi lần kiểm. Lượt nạp trong buổi áp dùng chính `scripts/zalo-import-daily.sh --luot-nhanh`.
- [ ] Mục tạm dừng `cloud-sync` bằng lời thường: bao lâu, ai dừng, ai bật lại, kiểm đã bật lại bằng gì. Ghi rõ: không có lời đích danh của Mạnh thì không áp.
- [ ] Đo lại bảng «Số đổi trên màn» của hợp đồng và ca Hỏi-3 trên bản chép mới, ghi cạnh số bản 20/12 mà Mạnh đã duyệt. Ngưỡng của AC-9 (10 tin mỗi trường, 2% Căn giá tốt) giữ nguyên: vượt thì báo đỏ và trình Mạnh, không nới.
- [ ] Diễn tập chuỗi lệnh trên DB thử; chép số thật vào hồ sơ; commit.

### Task 8: Khoá sổ trước khi chấm

Phục vụ mọi tiêu chí · independent: false · verify: `/verify` và bốn bộ quét CI

- [ ] Test thuần nêu tên ở Mac mini; bộ test pipeline trọn ở M5 trên commit cuối; bốn bộ quét CI với `CI=true`.
- [ ] Đẩy nhánh, mở PR nháp `fix(pipeline): GT17 bật đổi giá cùng căn (bat-doi-gia-cung-can)`; hợp đồng sang `implemented`; lượt chấm S4 bằng tác tử tươi.
- [ ] Đo lại ba hồ sơ GT5, GT6, GT9 cùng một làn sau khi S4 đạt, trước thẻ Cổng Bằng chứng.
