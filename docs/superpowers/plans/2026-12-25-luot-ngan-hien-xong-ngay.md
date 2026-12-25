# BT33 lượt ngắn hiện «Xong» ngay: kế hoạch thi công

> **Cho tác tử thi công:** dùng superpowers:executing-plans, làm tuần tự trong phiên P4B. Các việc dùng chung giao diện hàm nên không việc nào độc lập.

**Goal:** lượt ngắn đã kết hiện «Xong» ở lần nạp sổ kế tiếp; bước chưa khai đứng đầu chuỗi thuộc đúng lượt của nó.

**Architecture:** bộ đọc nhật ký giữ lại các dòng «…, bỏ trong lượt này» đứng sau mỗi dòng bước. Bộ gom dùng chúng để biết lượt bốn bước đã kết hay chưa, và áp luật §4
của thiết kế cho bước chưa khai. View `job_runs` xét «đã kết» trước «đang chạy». Màn Ops bỏ câu nói vòng.

**Tech Stack:** Node `.mjs` + `pg` (pipeline), SQL PostgreSQL, TypeScript (app), `node:test`.

**Spec:** `docs/superpowers/specs/2026-12-25-luot-ngan-hien-xong-ngay-design.md` · hợp đồng và phép đo ở `_acceptance/luot-ngan-hien-xong-ngay/`.

## Global Constraints

- Viết mã sau khi ZC36 lịch thu trong kho in giờ từng bước (PR 877) vào `main`; lấy `main` một lần bằng merge khi giám sát gọi.
- BT7 hàng việc chạy bóng cho S06 gộp trước BT33. Vòng này không sửa `pipeline/so-luot-chay/chay.sh`; `pipeline/test-nua.json` chỉ thêm hai dòng.
- Migration số **186**, chỉ đổi định nghĩa view `job_runs`: không đổi cột, bảng, dòng nào.
- Không sửa `scripts/`, `collector/`, tệp lịch, `pipeline/sync-cloud.mjs`, `_acceptance/config.yaml`.
- Không sửa một tệp nào trong thư mục hồ sơ của BT5, BT6, BT6b, ZC36. Lưới trước gộp chỉ soi bằng chứng cũ với hồ sơ nằm trong diff của PR, nên bốn hồ sơ ấy
  **không phải ghim lại**. Câu «ghim lại cùng một làn» ở §6 của thiết kế hết hiệu lực. Bộ thử của chúng vẫn chạy trọn ở E5.
- Không sửa `so-luot-chay.test.mjs` và `so-luot-chay-thuan.test.mjs` (bộ thử BT5). Hai chuỗi mã mà ca phá của BT5, BT6 đi tìm phải còn đúng một chỗ:
  `docLog(readFileSync(log), job)` trong `nap.mjs`; `(conChuoiCu && trung(luot.day, oldSteps))` trong `gom.mjs`.
- Ca chạm DB chỉ chạy trên M5, dưới `db/db-thu.sh … --chay-trong` (cụm dùng một lần). Không chạm DB máy thu.
- Không in tên nguồn, chữ nhật ký, mật khẩu tài khoản thử.
- Hằng số: `NGHI_TOI_DA_MS` = 2 giờ (giữ nguyên), `NGHI_CUNG_LUOT_MS` = 60 giây.

## Review Focus

1. Nhật ký bị cắt hay thay giữa hai lần nạp, dòng cuối trong sổ không còn trong nhật ký: giữ nguyên ô «đã kết» trong sổ, không tính lại (Việc 2).
2. Dòng dấu đang ghi dở, chưa có xuống dòng: coi như chưa có, lần nạp sau mới nhận (Việc 1).
3. Lịch khác in chữ giống dấu, hay dòng dấu đứng sau một dòng ghim không đọc được: không làm lượt nào thành đã kết (Việc 1).
4. Giờ lùi (đồng hồ chỉnh lại, nghỉ âm): bước chưa khai ở lại lượt đang có, không ném lỗi (Việc 1).
5. Chạy thử `--thu` sau khi dấu đã tới: không ghi gì, kể cả ô «đã kết» (Việc 2).

---

### Việc 1: Bộ đọc giữ dòng dấu, bộ gom theo luật mới

**Files:** sửa `pipeline/so-luot-chay/doc.mjs`, `gom.mjs`, `job-theo-lich.mjs`; tạo `pipeline/scripts/so-luot-chay-ket-luot-thuan.test.mjs`; sửa `pipeline/scripts/so-luot-chay-moi-job-thuan.test.mjs`, `pipeline/test-nua.json`.
**Phục vụ:** E3, E5 · `independent: false`

**Interfaces (Produces):**
- `docLog(buf, job) → { rows, rejects }` như cũ; dòng nào có dòng kết bằng «, bỏ trong lượt này» đứng giữa nó và dòng ghim kế tiếp của cùng tác vụ thì mang thêm `boQua: string[]` (chữ các
  dòng ấy). Không có thì không có khoá. Dòng ghim không đọc được cũng chặn: dấu đứng sau nó không gắn cho ai.
- `coDauKet(row, dauKet) → boolean`: `dauKet` là chữ mở đầu; trống thì luôn `false`.
- `hetDay(luot, { steps, oldSteps, shortForms, conChuoiCu }, coDau) → boolean`: dãy bước ĐÃ KHAI `luot.day` là một dạng hợp lệ, và (không là đoạn đầu của dạng dài hơn, hoặc `coDau`).
- `ganLuot(moi, { cuoi, steps, daCo, oldSteps, shortForms, daCoBuocMoi, dauKet = null })`: `cuoi` thêm `ket: boolean` (vắng là `false`). Đầu ra như cũ.
- Khai báo `cloud-sync` thêm `dauKet: "bước đo: "`.

- [ ] Ca đỏ, bảng viết trước đúng 12 dòng của §5, hai cách nạp, 24 ô: `BT33-AC-3 bảng bước chưa khai: 24 ô`. Mỗi ô ghi thẳng mong đợi là dãy (các bước của từng lượt), và khẳng định
  `soKhangDinh === 24`. Thông điệp: `BT33 lượt trước bị hỏng oan` khi bước lạ nằm ở lượt trước mà bảng nói lượt sau; ô khác thì in tên ô.
- [ ] Ca đỏ `BT33-AC-2 dấu kết`: bốn bước có `boQua: ["bước đo: …, bỏ trong lượt này"]` → `[false, false, false, true]`; không dấu → cả bốn `false`; `boQua: ["bước phụ: …, bỏ trong lượt này"]`
  → `false`; đủ 11 bước → chỉ dòng 11 `true`; đủ 11 bước cộng một bước lạ giữa chuỗi → dòng cuối `true`; `["sync-cloud"]` → `[true]`.
- [ ] Ca đỏ cho `docLog`: dấu dở dang không có `\n` → không `boQua`; dấu sau dòng ghim lệch khuôn → không dòng nào nhận; hai dòng kết kiểu «bước đo» rồi «bước phụ» sau cùng một bước → cả hai
  trong `boQua`, đúng thứ tự; lịch không khai `dauKet` → `coDauKet` là `false`.
- [ ] Ca đỏ nghỉ âm: bước lạ bắt đầu trước giờ kết của bước đứng trước 5 giây → cùng lượt.
- [ ] Chạy `node --test pipeline/scripts/so-luot-chay-ket-luot-thuan.test.mjs` → đỏ đúng thông điệp.
- [ ] Viết `docLog`: giữ dòng vừa đẩy vào `rows`; gặp dòng kết bằng chữ dấu thì nối vào `boQua` của nó. Giữ nguyên câu `if (tach) rows.push({ ...tach, ...vi });`.
- [ ] Viết `ganLuot` theo `moiLuat` ở `_acceptance/luot-ngan-hien-xong-ngay/probes/thu-luat.mjs`, thứ tự xét năm luật §4:

```js
let mo = luot === null || nghiLau || quayLai;                                         // luật 1
if (!mo && luot.stepNo === null) mo = luot.moi.includes(r.step) || nghi > CUNG_LUOT;  // luật 2: lượt chỉ có bước lạ
else if (!mo && stepNo === null && nghi !== null) {
  const ke = soKeTiep(i);                                                             // số của bước đã khai kế tiếp trong lần nạp, hoặc null
  const keMo = ke !== null && ke <= luot.stepNo;
  mo = nghi > CUNG_LUOT ? luot.ket || keMo : keMo && nghiSau(i) !== null && nghiSau(i) < nghi;   // luật 3, 4
}
```

  `luot.moi` là mọi bước của lượt, `luot.day` chỉ gồm bước có trong `steps`, `oldSteps` hay `shortForms`. `cuoi.steps` nạp vào cả hai.
- [ ] Ca mới xanh. Sửa `so-luot-chay-moi-job-thuan.test.mjs`, đúng hai khẳng định câu cũ: dấu kết `i === 3 || i === 10` → `i === 10`; ca nối tiếp «push-ops-facts» gắn `boQua` cho dòng thử thì `["cu", true]`,
  thêm một khẳng định không dấu thì `["cu", false]`.
- [ ] Chạy ba tệp thuần `so-luot-chay-thuan`, `so-luot-chay-moi-job-thuan`, `so-luot-chay-ket-luot-thuan` song song → xanh. Thêm hai tệp mới vào `pipeline/test-nua.json`.
- [ ] Script tạm ngoài kho: so `ganLuot` của cây với bản ở `main` trên nhật ký máy này, chỉ đọc, không DB → 0 ranh giới lượt đổi.
- [ ] Commit `fix(pipeline): BT33 bộ gom biết lượt ngắn đã kết và bước chưa khai đứng đầu lượt nào`.

### Việc 2: Bộ nạp nhận dấu tới muộn

**Files:** sửa `pipeline/so-luot-chay/nap.mjs`; tạo `pipeline/scripts/so-luot-chay-ket-luot.test.mjs`, `pipeline/scripts/so-luot-chay-cloud-sync-gia.mjs`.
**Phục vụ:** E2 · `independent: false`

**Interfaces:**
- Consumes: `docLog`, `coDauKet`, `hetDay`, `ganLuot` của Việc 1.
- Produces: `sinhLogDongBo(loi, { lui = 0 }) → string` với `loi` là một trong `"mot-buoc" | "vua-do" | "khoa-do" | "du"`. Hàm chép nguyên `scripts/cloud-sync.sh` và `scripts/lib/job-step.sh` vào cây tạm,
  đặt `node` giả đứng đầu PATH, đặt dấu và khoá để đi đúng lối, rồi lùi mọi `luc` đi `lui` mili giây. Bộ thử có DB, `man-them.mjs` và E7 cùng dùng.

- [ ] Ca đỏ `BT33-AC-2`: hai lối bốn bước → `ok`; cắt nhật ký ngay sau dòng bước bốn rồi nạp → `open`; nạp lại với dòng dấu → thêm 0 dòng, `ok`; bỏ dòng dấu → `open`, lùi ba giờ →
  `incomplete`; lượt 11 bước nạp từng dòng → mười lần `open` rồi `ok`; bốn bước chết rồi tới lượt một bước → `incomplete`, `ok`. Thông điệp `BT33 ra ok rồi rút lại`, `BT33 dấu của lượt sau`.
- [ ] Ca đỏ: `ends_run` bật sẵn ở bước bốn (dòng do mã cũ ghi), nhật ký không có dấu → sau một lần nạp ô ấy tắt; dòng cuối không còn trong nhật ký → ô giữ nguyên; `--thu` → ô giữ nguyên; ô trống (dòng thời migration 178) →
  giữ trống.
- [ ] `nap.mjs`: `LUOT_CUOI` lấy thêm `id`, `ends_run`, `line_hash`, `repeat_no`. Tìm dòng ấy trong `rows`; thấy và ô không trống thì tính lại bằng `hetDay`; khác thì `UPDATE job_step_runs SET ends_run = $2 WHERE id = $1` trong cùng
  giao dịch, TRƯỚC khi gọi `ganLuot`, và đưa giá trị mới vào `cuoi.ket`.
- [ ] Hai bản phá đỏ đúng câu: `hetDay` luôn coi `coDau` là có → `BT33 ra ok rồi rút lại`; `coDauKet` nhận mọi dòng «bỏ trong lượt này» → `BT33 dấu của lượt sau`.
- [ ] Ca `BT33-AC-3` có DB, tiến trình thật: bốn chuỗi của ca chính trong E3, mỗi chuỗi nạp gộp và nạp từng dòng; lượt `failed` nêu đúng bước lạ, bộ nạp thoát 3. Ba chiều đỏ: `gom.mjs` của commit gốc
  → `BT33 lượt trước bị hỏng oan`; bản phá bỏ vế `luot.ket` ở luật 3 → đỏ ở chuỗi hai lần hỏng dừng; bản phá so dạng trên mọi bước thay vì `luot.day` → đỏ ở lượt thứ ba.
- [ ] Commit `fix(pipeline): BT33 nạp sổ nhận dấu kết lượt tới muộn`.

Ca của Việc 2 đọc trạng thái qua view của Việc 3 nên hai việc xanh cùng lúc; viết tệp SQL của Việc 3 trước khi chạy DB lần đầu.

### Việc 3: Migration 186 và hồ sơ áp

**Files:** tạo `db/migrations/186_luot_ngan_hien_xong_ngay.sql`, `db/migrations/lui/lui-186.sql`, `_acceptance/luot-ngan-hien-xong-ngay/ap-may-thu.md`, `rang/ho-so-ap.mjs`; thêm ca vào `so-luot-chay-ket-luot.test.mjs`.
**Phục vụ:** E1, E6 · `independent: false`

- [ ] Ca đỏ `BT33-AC-1` và `BT33-AC-5` đúng lời E1, E6. Thông điệp `BT33 lượt ngắn còn open`, `BT33 view đổi cột`, `BT33 đang chạy mà ok`.
- [ ] 186: `BEGIN; CREATE OR REPLACE VIEW job_runs AS …; COMMIT;`, chép nguyên view của 182, chỉ đổi thứ tự CASE:

```sql
CASE WHEN failed_step IS NOT NULL THEN 'failed'
     WHEN steps_seen >= steps_expected THEN 'ok'
     WHEN ends_run THEN 'ok'
     WHEN moi_nhat AND (ended_at IS NULL OR ended_at >= now() - interval '2 hours') THEN 'open'
     ELSE 'incomplete' END AS status
```

- [ ] `lui-186.sql`: `CREATE OR REPLACE VIEW` với nguyên văn view của 182. Ca so `pg_get_viewdef` trước và sau lùi.
- [ ] `ap-may-thu.md` có bốn khối lệnh rút được bằng máy (`SAO-LUU`, `AP`, `KIEM`, `LUI`) và số chạy thử. Thứ tự trong `AP`: `nap.mjs` bản mới, rồi 186. Thứ tự trong `LUI`: view trước, mã sau. `KIEM` so số lượt
  theo lịch × trạng thái với ảnh chụp trước, và đếm lượt cuối mang `ends_run` ở bước bốn mà nhật ký thiếu dấu (phải là 0).
- [ ] `ap-may-thu.md` ghi hai điều kiện: áp từ `main` dưới khoá do giám sát cấp; chạy tay lịch Đồng bộ máy chủ một lần sau `KIEM` (Mạnh đã duyệt ở Cổng Phạm vi), ngoài khung 22:00–23:50.
- [ ] `ho-so-ap.mjs` theo khuôn của BT6: chạy bốn khối nguyên văn trên cụm dùng một lần, thiếu khối nào thì gọi tên khối ấy.
- [ ] Commit `feat(db): BT33 view lượt chạy xét lượt đã kết trước lượt đang chạy (186)`.

### Việc 4: Màn Ops bỏ câu «có thể đã xong»

**Files:** sửa `app/src/lib/luot-chay.ts`, `app/src/lib/luot-chay-doc.ts`, `app/tests/luot-chay.test.tsx`, `app/tests/luot-chay-thuan.test.tsx`.
**Phục vụ:** E7, E8 · `independent: false`

- [ ] Sửa ca LCO-AC-3 (dòng 339–346) theo câu mới: hàng Đồng bộ máy chủ đọc «Xong» và «chạy 1/11 bước»; hàng Nạp đêm đọc «Đang chạy» và «đã chạy 2/8 bước». `VIEW` lấy từ 186, `SQL_182` vẫn dựng bảng. Chạy → đỏ.
- [ ] Bỏ `coTheXong` khỏi kiểu `LuotChay.chay`, khỏi `doiLuot`; bỏ `b.ends_run` khỏi `LUOT_SQL` nếu không còn ai đọc; `chuChay` trả «đã chạy …» khi `open`, «chạy …» khi `ok`.
- [ ] Ca thuần (dòng ~154): thay «có thể đã xong» bằng khẳng định câu ấy KHÔNG còn trong `app/src`. `cd app && npx tsc --noEmit` xanh, lint tệp đổi xanh.
- [ ] Chiều đỏ: cùng sổ trên view 182 → hàng Đồng bộ máy chủ đọc «Đang chạy».
- [ ] Commit `fix(app): BT33 lượt ngắn đã kết hiện «Xong», bỏ câu có thể đã xong`.

Màn không thêm thành phần, màu hay bố cục nào; chỉ bớt một câu chữ.

### Việc 5: Bộ thử cũ, nhật ký thật, một cửa lệnh

**Files:** sửa `pipeline/scripts/so-luot-chay-moi-job.test.mjs`; tạo trong `_acceptance/luot-ngan-hien-xong-ngay/rang/`: `chay.sh`, `bo-thu-cu.mjs`, `log-that.mjs`, `dem-rieng.py`, `man-them.sh`, `man-them.mjs`, `goc.json`, `chay-thu.sh`.
**Phục vụ:** E4, E5, E8 · `independent: false`

- [ ] `goc.json` ghi sha đỉnh `main` lúc nhánh lấy về (sau ZC36). Mọi phép so «mã cũ» đọc sha này, không tự tính điểm rẽ nhánh.
- [ ] `so-luot-chay-moi-job.test.mjs`: `schemaRieng` áp thêm 186; ô ma trận «đủ chuỗi cũ», «dạng ngắn một» → `["ok", "ok"]`; «dạng ngắn hai» → `["open", "incomplete"]`; ca dùng `job_step` thật và ca «lượt có lượt mới hơn» theo
  câu mới. Không đổi khẳng định nào khác.
- [ ] `bo-thu-cu.mjs`: so bảy tệp thử với `goc.json`: số ca và số khẳng định không giảm; dòng bị bớt phải nằm trong danh sách ghi sẵn. Ba bản phá đỏ và gọi tên dòng. Rồi chạy bảy tệp, hai tệp có DB của pipeline và phần app song song, mỗi ô một cụm.
- [ ] `log-that.mjs`: bảy mục có trong bản chép nhật ký đã che của BT6. Hai cụm: mã ở `goc.json` với view 182, mã cây với view 186. So mã lượt từng dòng, trạng thái từng lượt; so số lượt với `dem-rieng.py`, viết lại luật từ
  thiết kế, không nhập `gom.mjs`; nạp lại dưới 5 giây. Thiếu bản chép thoát 3. Bản phá «mọi bước lạ mở lượt mới» đỏ `BT33 khác mã lượt`.
- [ ] `chay.sh`: chín lối của evals. `man-dung` gọi `man.sh dung` của BT6b (không sửa nó) rồi `man-them.sh` nạp thêm lượt đủ và lượt một bước do `sinhLogDongBo` sinh; `man-xoa` gọi `man.sh xoa`.
- [ ] Commit `test(pipeline): BT33 bộ thử cũ theo câu mới, đo trên nhật ký thật`.

### Việc 6: Tài liệu, chạy thử trọn, bàn giao

**Files:** sửa `pipeline/CLAUDE.md` (hàng `so-luot-chay/nap.mjs`), `docs/ROADMAP.md` §2.4 (một dòng as-built), `PRODUCT-MAP.md`, `LO-TRINH.html` (máy sinh).
**Phục vụ:** mọi eval · `independent: false`

- [ ] `chay-thu.sh`: chạy trên M5 bảy ô chạm DB, tối đa bốn ô cùng lúc, mỗi ô một cụm; in mã thoát và số giây từng ô. Lượt này không phải lượt chấm.
- [ ] Mỗi eval đã đỏ đúng câu rồi mới xanh; kiểm lệnh dài: ô nào quá 25 phút thì khai `long_running`.
- [ ] `node --test` trọn pipeline và `npm test` app chạy ở lượt chấm, không chạy riêng thêm.
- [ ] `status: implemented`; xin lượt chấm; thẻ Cổng Bằng chứng; ký xong mới mở PR.

## Sau khi gộp

1. Giám sát cấp khoá. Chạy `SAO-LUU`, `AP`, `KIEM` từ `main`. Số lệch với chạy thử thì dừng và báo.
2. Chạy tay lịch Đồng bộ máy chủ một lần ngay sau một lượt định kỳ, chờ một nhịp nạp, chụp màn Ops: lượt mới nhất «Xong», «chạy 1/11 bước».
