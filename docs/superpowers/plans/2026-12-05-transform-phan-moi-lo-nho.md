# TT3 transform-phan-moi-lo-nho — kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

Hợp đồng duyệt 05/12 (Mạnh): hạng T2, Hỏi-1 cho cài `com.oneinvest.transform-lo-nho` SAU gộp và đo, Hỏi-2 ngưỡng 10 phút đo 07–22h. T2 nên
không có Cổng 1.5; bước cài plist hỏi GS trước (launchd là của ZV, lời riêng của Mạnh).

**Goal:** bài S03 vào bảng nạp thành tin p90 ≤ 10 phút (07–22h) bằng cách chạy NGUYÊN ba bước transform hiện có theo lịch riêng (lối A).

**Architecture:** tệp lô `pipeline/lib/transform-lo-nho.mjs` (hàm quyết thuần + phần chạy) do dịch vụ nền gọi mỗi 60 giây; lô tự quyết chạy
hay không, giữ một khoá phiên DB suốt ba bước, gọi ba bước như tiến trình con. `transform-zalo.mjs` xin cùng khoá ở đầu `main()`;
`zalo-import-daily.sh` (phần dưới ranh giới làn) nhận mã 76 của lượt nhanh.

**Tech Stack:** Node `.mjs`, `pg`, bash 3.2, PostGIS :5433, `db/db-thu.sh` cho DB của riêng lượt.

**Spec:** `docs/superpowers/specs/2026-12-03-transform-phan-moi-lo-nho-design.md` · hợp đồng `_acceptance/transform-phan-moi-lo-nho/contract.md`
· evals `_acceptance/transform-phan-moi-lo-nho/evals.yaml`.

## Global Constraints

- Không đổi byte: `pipeline/lib/write-offers*`, `pipeline/lib/offer-key*`, `pipeline/lib/assert*`, `pipeline/transform-chotot.mjs`, phần trên dòng
  «Từ đây trở xuống là làn Claude» (dòng 402) của `scripts/zalo-import-daily.sh` (AC-9). `matchPhuong` như cũ.
- Không thêm hay cài plist trong nhánh. Văn bản plist chỉ nằm trong `ap.md`; cài sau gộp, hỏi GS trước.
- Nghỉ 3 phút tính từ lúc lượt trước **kết thúc**. Trần ngày giờ VN (`Asia/Ho_Chi_Minh`): 200 lượt, 6 giờ CPU node. Lỗi 3 lần liền → nhịp 30
  phút và thoát ≠ 0.
- Mã thoát 76 = «khoá transform do bên khác giữ». Lô và ba bước con chạy với `PGOPTIONS=-c lock_timeout=10s` như lượt nhanh.
- Khoá: `pg_advisory_lock(hashtext('transform-s03-mot-luot'))` (khoá phiên; kiểu `hashtext('<tên>')` như `ghep-toa`, `xep-hang-gia`; không
  đụng số 33033, 56083, 56086).
- Sổ của lô ở `pipeline/logs/` (gitignored): `transform-lo-nho-ngay.json` (sổ ngày), `transform-lo-nho-moc.jsonl` (sổ mốc cho thước),
  `transform-lo-nho.log` (một dòng mỗi lần gọi có ghi).
- Mọi test chạm DB chạy qua `db/db-thu.sh` (DB `oneinvest_suite_tt3*`), không trên :5433 chung. Trên Mac mini chỉ khi giữ s4; không thì
  soát M5. Đọc DB máy thu để lấy fixture: chỉ `default_transaction_read_only=on` + `statement_timeout`.
- Không viết đường ghi tin mới (lối B đã bỏ). Fixture không chở chữ bài, tên nhóm, tên nguồn thật: chỉ giờ và số.

## Review Focus

1. **Bảng nạp có ở 22 schema** (05/12: 22 dòng `stg_zalo_posts` trong `pg_stat_user_tables`, chỉ `public` có dữ liệu). Câu dò bài mới lọc
   `schemaname = 'public'`; thiếu lọc thì lô chạy theo hoạt động của lượt chấm. Ca (a') ở Task 4.
2. **Bộ đếm thống kê bị đặt lại** (05/12: `n_tup_ins` 9.907, bảng 336.114 dòng). Số hiện tại khác số đã lưu, kể cả NHỎ hơn, là «có bài mới»
   (chạy thừa một lượt), không bao giờ là «không». Ca (g) ở Task 4.
3. **Độ trễ đẩy thống kê**: đọc trước lượt, lưu sau lượt; số đổi muộn thì lượt kế thấy. Ca (d) có commit SAU khi lô đọc mốc.
4. **Lượt 00:00 chờ khoá**: vòng `pg_try_advisory_lock` mỗi 5 giây tới 600 giây rồi ném; không dùng `pg_advisory_lock` trần (chặn vô hạn). Ca
   ở Task 3.
5. **Con chạy dưới lô dùng kết nối khác**: lô truyền `TT3_KHOA_CHA_PID=<pg_backend_pid() của lô>`; con chỉ bỏ xin khoá khi `pg_locks` cho thấy
   khoá thuộc đúng backend đó và `granted`. Biến giả → con vẫn xin khoá. Ca ở Task 3.

## Bảng phủ ca (đếm từ DB máy thu và log, 05/12, chỉ đọc)

| Chiều | Giá trị (số đo) | Ai đọc phía sau | AC · Task |
|---|---|---|---|
| Bài S03 vào bảng nạp mỗi ngày (giờ VN) | 01/12 8.773 · 02/12 10.261 · 03/12 10.827 · 04/12 9.221; 91–96% trong 07–22h | thước AC-6, mô phỏng AC-7 | AC-6, AC-7 · T1 |
| Bảng nạp | 336.114 dòng `public`; 58 nhóm trong 24 giờ | transform-zalo | AC-5 · T4 |
| Thời gian bước, lượt nhanh (log, mã 0) | transform-zalo n=939 p50 132 s, p90 209 s, max 1.101 s · phường n=682 p50 3 s, p90 4 s · ảnh n=957 p50 15 s, p90 24 s | mô phỏng AC-7, trần AC-8 | AC-7, AC-8 · T1, T2 |
| Ba bước cộng (R) | p50 ≈ 150 s, p90 ≈ 237 s (cộng p90 từng bước, chặn trên) → p90 chờ ≈ 10,4 phút theo công thức §6 | AC-7 chạy trên phân bố thật | AC-7 · T1 |
| Lượt nhanh bỏ lượt vì khoá | 77 «BỎ LƯỢT»; sổ 8 lượt hiện 0 | `zalo-import-bo-luot.state` | AC-4 · T3 |
| transform-zalo thoát ≠ 0, lượt nhanh | 18 | sổ lỗi liền AC-8 | AC-8 · T2 |
| Schema có `stg_zalo_posts` | 22 (1 có dữ liệu) | câu dò bài mới | AC-3 · T4 |
| Bộ đếm thống kê | đã đặt lại | câu dò bài mới | AC-3 · T4 |
| Khoá s4 | vắng · còn hạn · hết hạn · hỏng | lô | AC-1 · T2 |

Ô bỏ: S05 trong `transform-media S03 S05` — ngoài phạm vi, lô gọi đúng dòng lệnh cũ. R p90 sát ngưỡng là cờ cho AC-7, chưa phải kết luận:
AC-7 chạy trên phân bố thật.

## File Structure

| Tệp | Việc | Task |
|---|---|---|
| `scripts/do-nap-thanh-tin.mjs` (mới) | thước chỉ đọc + hàm mô phỏng lịch | T1 |
| `scripts/do-nap-thanh-tin.test.mjs` (mới) | AC-6, AC-7 (thuần, fixture số) | T1 |
| `scripts/fixtures/tt3-mot-ngay.json` (mới) | giờ vào bài S03 một ngày (02/12) + 213 thời lượng lượt thật; chỉ số | T1 |
| `pipeline/lib/transform-lo-nho.mjs` (mới) | hàm quyết thuần, sổ ngày (T2); phần chạy, CLI (T4) | T2, T4 |
| `pipeline/scripts/transform-lo-nho.test.mjs` (mới) | AC-1, AC-2, AC-8 (không DB) | T2 |
| `pipeline/lib/khoa-transform.mjs` (mới) | xin/nhả khoá phiên, nhận khoá cha, CLI `--dang-giu` | T3 |
| `pipeline/transform-zalo.mjs` | `main()` dòng 1328–1360: xin khoá trước BEGIN, nhả sau gắn căn; 76 | T3 |
| `scripts/zalo-import-daily.sh` (dưới dòng 402) | `buoc_nhanh` dòng 422–441 + ba dòng gọi 446–448 | T3 |
| `pipeline/tests/transform-lo-nho.itest.mjs` (mới) | AC-3, AC-4, AC-5, AC-9 trên DB của lượt | T3, T4, T5 |
| `_acceptance/config.yaml` | khoá `executors.test.tt3_thuan`, `tt3_db`, `tt3_do` | T5 |
| `_acceptance/transform-phan-moi-lo-nho/ap.md` (mới) | năm phần áp | T5 |

## Thứ tự và độc lập

- **T1 trước, `independent: true`.** AC-7 đỏ (lịch mới p90 > 10 phút trên số đo thật) → dừng ở cổng, không viết T2–T5, không nới ngưỡng.
- T2 `independent: true`, T3 `independent: true` (không chung tệp). T4 `independent: false` (cần T2, T3). T5 cuối.
- Chạy tuần tự trong main loop (T1 là chốt chặn; T2, T3 nhỏ).
- Task 3, 4, 5 phần itest cần DB bản chép: chạy dưới s4 hay soát M5, không chạy trần trên Mac mini.

---

### Task 1: Thước và mô phỏng (AC-6, AC-7) — phục vụ E6, E7 — independent: true

**Files:** Create `scripts/do-nap-thanh-tin.mjs`, `scripts/do-nap-thanh-tin.test.mjs`, `scripts/fixtures/tt3-mot-ngay.json`.

**Interfaces — Produces:**
- `tinhCho(bai: {id: string, vao: Date, uoc: boolean, suaSauKhiThanhTin: boolean}[], thanhTin: Map<string, Date>, opts: {tu?: 7, den?: 22, s4Chan?: (vao: Date) => boolean}) → {ngay: string, n: number, p50: number|null, p90: number|null, p90KhongS4: number|null, loaiSua: number, uoc: boolean}[]`
  — phút; theo ngày giờ VN; `p50/p90 = null` → in «không có số»; mọi `uoc` → cờ ngày `uoc: true`.
- `vaoTheoMoc(xminBai: bigint, moc: {luc: Date, xid: bigint}[]) → {vao: Date, uoc: false} | null` — mốc ĐẦU TIÊN có `xid > xminBai`, lấy giờ
  của mốc TRƯỚC nó (số báo không ngắn hơn thật).
- `moPhong({gioVao: Date[], thoiGianLuot: number[], lich: "hom-nay"|"moi", nhipGoi?: 60, nghi?: 180, chuKyNhanh?: 900, heSo?: 1, hat?: number}) → {p50: number, p90: number}`
  — một hàm cho cả hai lịch: «hom-nay» = lượt nhanh mỗi 15 phút (nạp + transform, thời lượng rút từ mảng); «moi» = lô gọi mỗi `nhipGoi`,
  chạy khi đã nghỉ `nghi` từ lúc lượt trước KẾT THÚC, lượt nhanh vẫn chạy và giữ khoá lúc nó transform. Thời lượng rút ngẫu nhiên có hạt
  giống `hat` (tất định).
- CLI `node scripts/do-nap-thanh-tin.mjs [--ngay YYYY-MM-DD]`: giao dịch `READ ONLY`; giờ vào theo sổ mốc `pipeline/logs/transform-lo-nho-moc.jsonl`,
  vắng sổ thì ước theo mã giao dịch như 02/12 và in «ước»; thành tin = giờ phát biểu đầu của bài; in chỉ mã nguồn `S03` và số.

- [ ] **Bước 1 — fixture:** một lượt đọc chỉ-đọc :5433 (`default_transaction_read_only=on`, `statement_timeout=20s`) lấy giờ vào ước của bài
  S03 ngày 02/12 (chỉ mảng giờ ISO), cộng 213 thời lượng transform của lượt nhanh từ `pipeline/logs/s03-nap-15phut.log*` và thời lượng nạp
  tương ứng. Ghi `scripts/fixtures/tt3-mot-ngay.json` `{nguon:"S03", ngay, gioVao[], luot:[{nap, transform}]}`; không chữ bài.
- [ ] **Bước 2 — test đỏ** trong `scripts/do-nap-thanh-tin.test.mjs`, tên ca đúng như evals:
  - `TT3-AC-6 bằng đáp án tính tay`: 6 bài, 3 mốc; đáp án p50/p90 viết tay.
  - `TT3-AC-6 không ngắn hơn thật, bài sửa thì loại và đếm`: bài sửa sau khi thành tin → `loaiSua` +1, không số âm; `vaoTheoMoc` cho số ≥ thật.
  - `TT3-AC-6 chưa có sổ thì «ước», không bài thì «không có số»`; đầu ra CLI dựng từ hàm in chỉ `S03` và số (assert không chứa chữ ngoài nhãn cố định).
  - `TT3-AC-7 lịch hôm nay khớp 19 và 32 phút ±20%, lịch mới p90 ≤ 10 phút`: chạy `moPhong` trên fixture; hôm nay p50 ∈ [15,2; 22,8],
    p90 ∈ [25,6; 38,4]; mới p90 ≤ 10; in thêm số `heSo: 1.5` (không chấm).
  - Cặp hai chiều (luật đo mới): `chiều đỏ TT3-AC-6`: `vaoTheoMoc` lấy mốc SAU → ca bắt «ngắn hơn thật»; `chiều đỏ TT3-AC-7`: `nghi` tính từ
    lúc bắt đầu → mô phỏng lịch hôm nay vẫn khớp nhưng ca kiểm hàm nghỉ đỏ (ghim thông điệp «nghỉ tính từ lúc kết thúc»).
- [ ] **Bước 3:** `node --test scripts/do-nap-thanh-tin.test.mjs` → đỏ vì chưa có hàm.
- [ ] **Bước 4:** viết hàm. Mô phỏng lịch hôm nay phải khớp ±20% TRƯỚC khi đọc số lịch mới; lệch thì sửa mô hình (khớp thực tế), không sửa ngưỡng.
- [ ] **Bước 5:** test xanh; nếu `lịch mới p90 > 10` → DỪNG, báo GS bằng số, không đi T2.
- [ ] **Bước 6:** commit `feat(scripts): TT3 thước vào bảng nạp → thành tin và mô phỏng lịch (transform-phan-moi-lo-nho)`.

### Task 2: Hàm quyết thuần và sổ ngày (AC-1, AC-2, AC-8) — phục vụ E1, E2, E8 — independent: true

**Files:** Create `pipeline/lib/transform-lo-nho.mjs` (phần thuần), `pipeline/scripts/transform-lo-nho.test.mjs`.

**Interfaces — Produces:**
- `SoNgay = {ngayVN: string, soLuot: number, cpuGiay: number, loiLien: number, ketThucLuotTruoc: string|null, lanLoiCuoi: string|null}`
- `docTrangS4(duong: string, bayGio: Date) → {trang: "vang"|"con-han"|"het-han"|"hong", canhBao?: string}` — đọc `chu.json` của khoá s4 đợt.
- `quyetDinh({bayGio: Date, so: SoNgay, s4: {trang}, coBaiMoi: boolean}) → {lam: "chay"|"chua-du-nghi"|"khong-bai-moi"|"nhuong-s4"|"cham-tran"|"gian-nhip", ghiSo: boolean, canhBao?: string}`
  — thứ tự xét: nghỉ (từ `ketThucLuotTruoc`) → giãn nhịp (`loiLien ≥ 3` và chưa đủ 30 phút từ `lanLoiCuoi`) → trần → s4 → bài mới.
  `ghiSo = false` cho «chưa đủ nghỉ» và «không bài mới».
- `docSoNgay(tep: string, bayGio: Date) → SoNgay` — vắng tệp → sổ mới; sang ngày VN → đặt lại `soLuot`, `cpuGiay` (giữ `ketThucLuotTruoc`,
  `loiLien`); JSON hỏng hay thiếu khoá → ném `Error("so ngay hong")`.
- `ghiSoNgay(tep: string, so: SoNgay) → void` — ghi tệp tạm rồi `rename`.
- Hằng: `NGHI_GIAY = 180`, `TRAN_LUOT = 200`, `TRAN_CPU_GIAY = 21600`, `LOI_LIEN_GIAN = 3`, `NHIP_GIAN_GIAY = 1800`.

- [ ] **Bước 1 — test đỏ** (tên đúng evals):
  - `TT3-AC-1 ma trận`: bảng 2 (nghỉ) × 2 (bài mới) × 4 (s4) × 2 (trần) = 32 ô viết trước thành mảng hằng `{vao, ra}`, mỗi ô một assert; tệp s4
    hỏng → `nhuong-s4` kèm `canhBao`.
  - `TT3-AC-2 179 giây không chạy, 180 giây chạy` và `chiều đỏ TT3-AC-2: tính từ lúc bắt đầu thì ca đỏ` (hàm giả tính từ lúc bắt đầu, chạy 280
    giây → ca đỏ ghim thông điệp).
  - `TT3-AC-8 trần 200 lượt, 6 giờ CPU, sang ngày đặt lại, sổ hỏng thì dừng, lỗi 3 lần giãn nhịp`: 199/200 lượt, 21599/21600 giây; 23:59 →
    00:00 giờ VN đặt lại; JSON hỏng → ném; `loiLien: 3` → `gian-nhip` trong 30 phút, chạy lại sau 30 phút.
- [ ] **Bước 2:** `node --test pipeline/scripts/transform-lo-nho.test.mjs` → đỏ.
- [ ] **Bước 3:** viết hàm; giờ VN bằng `Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Ho_Chi_Minh"})`. Phần thuần không import `pg`.
- [ ] **Bước 4:** test xanh. Commit `feat(pipeline): TT3 hàm quyết của lô và sổ ngày (transform-phan-moi-lo-nho)`.

### Task 3: Khoá một-lượt-transform (AC-4) — phục vụ E4 — independent: true

**Files:** Create `pipeline/lib/khoa-transform.mjs`; Modify `pipeline/transform-zalo.mjs:1328-1360`, `scripts/zalo-import-daily.sh:422-448`;
Test `pipeline/tests/transform-lo-nho.itest.mjs` (ca AC-4).

**Interfaces — Produces:**
- `KHOA_TRANSFORM_SQL = "hashtext('transform-s03-mot-luot')"`.
- `cheDoTuMoiTruong(env) → "lo"|"nhanh"|"dem"` — `TT3_CHE=lo` → lo; `S03_LUOT_NHANH=1` → nhanh; còn lại (lượt 00:00, chạy tay) → dem.
- `xinKhoa(client, che, {choToiDaGiay = 600, nhipGiay = 5} = {}) → Promise<"co"|"ban"|"cua-cha">` — `khoaCuaCha` đúng → "cua-cha" (không xin);
  `lo`/`nhanh`: `pg_try_advisory_lock` một lần; `dem`: thử mỗi `nhipGiay` tới `choToiDaGiay` rồi ném `Error("cho khoa transform qua 600 giay")`.
- `khoaCuaCha(client, env) → Promise<boolean>` — `TT3_KHOA_CHA_PID` có, và `pg_locks` có dòng `locktype='advisory'`, đúng khoá, `pid` bằng biến,
  `granted`.
- `nhaKhoa(client, ket) → Promise<void>` — chỉ nhả khi `ket === "co"`.
- CLI `node pipeline/lib/khoa-transform.mjs --dang-giu` → thoát 0 khi khoá đang bị một backend khác giữ, 1 khi trống.
- `transform-zalo.mjs` `main()`: sau `connect`, trước BEGIN: `ket = await xinKhoa(...)`; `ket === "ban"` → in `bỏ lượt: khoá transform đang có
  người giữ` rồi `process.exitCode = 76` và return (không BEGIN). Nhả trong `finally` sau gắn căn. Hàm khác của tệp không đổi.
- `zalo-import-daily.sh` (dưới dòng 402): `buoc_nhanh` gặp `rc = 76` ở bước `transform-zalo` → in `bỏ lượt: lô đang chạy`, đặt `NHUONG_LO=1`,
  không đặt `BO_LUOT`; ba dòng gọi `transform-zalo`, `phuong-tu-du-an`, `transform-media` bỏ khi `NHUONG_LO=1`; bước phường hay ảnh đụng
  `lock timeout|55P03` mà `khoa-transform.mjs --dang-giu` thoát 0 → coi như nhường lô (không `BO_LUOT`). `refresh-bait-gap`, `xep-hang-gia` vẫn chạy.

- [ ] **Bước 1 — ca itest** `TT3-AC-4 lô, lượt nhanh, lượt 00:00, tiến trình chết, chạy chồng bước phường` (một ca, nhiều `t.test` con):
  tiến trình giữ khoá → `transform-zalo` với `S03_LUOT_NHANH=1` thoát 76, không ghi dòng tin; `buoc_nhanh` và ba dòng gọi được cắt đúng từ tệp
  thật (`sed -n '/^buoc_nhanh()/,/^}/p'` và các dòng `buoc zalo-import-daily …`) vào một shim có `job_step_ghi` giả, để test đúng mã đã gộp
  mà không chạy phần nạp phía trên; sổ `zalo-import-bo-luot.state` (đường do biến môi trường) không tăng; lượt
  `dem` chờ rồi chạy khi khoá nhả (giảm `choToiDaGiay` qua biến `TT3_CHO_KHOA_GIAY` cho ca «quá hạn thì ném»); giết tiến trình giữ khoá
  (`SIGKILL`) → bên sau xin được ngay; bước phường đụng khoá khi lô giữ → không tăng sổ 8 lượt.
- [ ] **Bước 2 — cặp hai chiều:** `chiều đỏ TT3-AC-4: bỏ câu xin khoá thì ca đỏ gọi «hai lượt cùng lúc»` (bản sao `xinKhoa` luôn trả "co"
  → ca phát hiện hai tiến trình cùng trong vùng găng, thông điệp ghim «hai lượt cùng lúc»). Ca Review Focus 5: `TT3_KHOA_CHA_PID` = PID
  không giữ khoá → con vẫn xin khoá.
- [ ] **Bước 3:** viết `khoa-transform.mjs`, sửa `main()`, sửa `buoc_nhanh` + ba dòng gọi. `node --check` các tệp `.mjs`, `bash -n` tệp sh.
- [ ] **Bước 4:** itest chạy bằng `bash db/db-thu.sh oneinvest_suite_tt3 --chay node --test --test-concurrency=1 pipeline/tests/transform-lo-nho.itest.mjs`
  — CHỈ dưới s4 hay soát M5. Commit `feat(pipeline): TT3 khoá một lượt transform, lượt nhanh nhường lô (transform-phan-moi-lo-nho)`.

### Task 4: Phần chạy của lô (AC-3, AC-5) — phục vụ E3, E5 — independent: false (cần T2, T3)

**Files:** Modify `pipeline/lib/transform-lo-nho.mjs` (thêm phần chạy + CLI); Test `pipeline/tests/transform-lo-nho.itest.mjs` (ca AC-3, AC-5).

**Interfaces — Consumes:** `quyetDinh`, `docSoNgay`, `ghiSoNgay`, `docTrangS4` (T2); `xinKhoa`, `nhaKhoa`, `KHOA_TRANSFORM_SQL` (T3).
**Produces:**
- `demThayDoi(client) → Promise<bigint>` — `n_tup_ins + n_tup_upd + n_tup_del` của `pg_stat_user_tables` WHERE `schemaname='public' AND relname='stg_zalo_posts'`.
- `BA_BUOC` — mảng ba dòng lệnh đúng như `zalo-import-daily.sh` dòng 446–448 (`transform-zalo.mjs`; `scripts/phuong-tu-du-an.mjs --ghi --noi-tiep`;
  `transform-media.mjs S03 S05`).
- `chayBaBuoc({env, chayLenh}) → Promise<{ma: number, buoc: string|null}>` — dừng ở bước đầu tiên thoát ≠ 0 (76 cũng dừng); `chayLenh` tiêm được để test.
- `motLan({bayGio, client, duongSo, duongS4, duongMoc, chayLenh}) → Promise<{lam, ma}>` — ghi một dòng mốc `{luc, xid: txid_current_snapshot xmax}`
  MỖI lần gọi; đọc số đếm TRƯỚC; quyết; chạy: xin khoá `lo` (bận → «bỏ lượt», thoát 0), chạy ba bước với `TT3_CHE=lo`,
  `TT3_KHOA_CHA_PID`, `PGOPTIONS` lock_timeout 10s; lưu số đếm vào sổ CHỈ khi cả ba mã 0; cộng `soLuot`, `cpuGiay` (`process.cpuUsage` + con
  qua `resourceUsage` của `spawnSync`); lỗi → `loiLien++`, thoát ≠ 0.
- CLI `node pipeline/lib/transform-lo-nho.mjs` (rào `main()` theo `argv[1]`).

- [ ] **Bước 1 — ca itest** `TT3-AC-3 sáu ca biết bài mới, bận hay hỏng thì mốc không tiến`: (a) không đổi → không chạy; (b) chèn bài; (c) sửa
  chữ tại chỗ; (d) giao dịch chèn mở trước, commit SAU khi lô đọc mốc → chạy ở lượt này hay lượt kế; (e) từng bước trong ba bước hỏng (bằng
  `chayLenh` tiêm mã) → dừng, không chạy bước sau, mốc không tiến, lượt sau chạy lại; (f) con thoát 76 → như (e); cộng (a') chèn vào bảng
  `stg_zalo_posts` của schema khác → vẫn «không bài mới»; (g) số hiện tại < số đã lưu → chạy.
- [ ] **Bước 2 — ca itest** `TT3-AC-5 kết quả lô bằng ba bước lượt nhanh, chạy lại không đổi`: hai DB cùng bản chép (`oneinvest_suite_tt3a`,
  `…b`), cùng thêm bài mới (đơn, đăng lại, tìm mua, rổ); một bên chạy lô, một bên ba bước của lượt nhanh; băm mọi cột của tin, phát biểu sống,
  gắn toà, gắn căn, phường, ảnh bằng nhau, trừ danh sách cột giờ và mã lượt liệt cứng trong test; chạy lô lần hai không đổi cột nào. Cặp
  `chiều đỏ TT3-AC-5: đổi một cột thì băm đỏ`.
- [ ] **Bước 3:** viết phần chạy; `node --check`; test thuần T2 vẫn xanh.
- [ ] **Bước 4:** itest dưới s4 hay soát M5. Commit `feat(pipeline): TT3 lô chạy ba bước theo bài mới (transform-phan-moi-lo-nho)`.

### Task 5: Ranh giới, khoá executor, hồ sơ áp (AC-9) — phục vụ E9 và mọi eval — independent: false

**Files:** `pipeline/tests/transform-lo-nho.itest.mjs` (ca AC-9), `_acceptance/config.yaml`, `_acceptance/transform-phan-moi-lo-nho/ap.md`.

- [ ] Ca `TT3-AC-9 matchPhuong 5.000 bài như cũ; tệp bên khác không đổi byte so merge-base`: các tệp ở Global Constraints so `git merge-base
  HEAD origin/main` không đổi byte (phần trên dòng 402 của tệp sh so theo khối dòng); `matchPhuong` trên 5.000 bài của bản chép cho kết quả
  bằng bản ở merge-base (nạp bằng `git show <base>:pipeline/…` vào tệp tạm); `git diff --name-only` không có `*.plist`.
- [ ] Khoá vào `executors.test` của `_acceptance/config.yaml`:
  - `tt3_thuan: "node --test pipeline/scripts/transform-lo-nho.test.mjs"` (E1, E2, E8)
  - `tt3_db: "bash db/db-thu.sh oneinvest_suite_tt3 --chay node --test --test-concurrency=1 pipeline/tests/transform-lo-nho.itest.mjs"` (E3, E4, E5, E9)
  - `tt3_do: "node --test scripts/do-nap-thanh-tin.test.mjs"` (E6, E7)
  Kiểm từng khoá bằng `resolveConfigKey` của kit trước S4 (bài học HT58 vòng 1).
- [ ] `ap.md` năm phần: lệnh áp (văn bản plist `com.oneinvest.transform-lo-nho`, `StartInterval` 60, gọi `node pipeline/lib/transform-lo-nho.mjs`;
  cài do ZV theo lời riêng của Mạnh, hỏi GS trước) · số chạy thử (AC-7 + một giờ chạy tay trên bản chép) · sao lưu trước (sổ
  `zalo-import-bo-luot.state`; không bảng mới) · cách lùi (`launchctl bootout`, gỡ plist; khoá phiên tự nhả) · lệnh kiểm sau
  (`node scripts/do-nap-thanh-tin.mjs` một ngày trọn; p90 phần không bị s4 chặn > 10 phút → CHẾT, gỡ dịch vụ).
- [ ] `bash scripts/pre-merge-check.sh . --base origin/main`; commit `docs(acceptance): TT3 khoá executor và hồ sơ áp (transform-phan-moi-lo-nho)`.

## Lựa chọn load-bearing của kế hoạch

- Khoá dùng `hashtext('transform-s03-mot-luot')` thay vì xin số: kho đã có lối `hashtext` cho khoá mới, nên không chung dãy số với khoá cũ.
- Test `buoc_nhanh` bằng cách cắt đúng hàm từ tệp thật thay vì chạy cả tệp sh: phần trên ranh giới là làn ZCode (nạp thật), không chạy được
  trong test; cắt hàm vẫn đo đúng mã gộp.
