# Trần chung tiền model và giá model Gateway — kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mọi lời gọi model xin tiền trước khi gửi, cộng chung theo ngày và tháng, và dừng ở 20 USD một ngày hay 500 USD một tháng.

**Architecture:** Bảng `ai_spend` giữ mức cao nhất của lời gọi trước khi gửi, rồi thay bằng tiền thật. `tran-chung.ts` giữ luật và giao dịch; `goi-model.ts` là tệp duy nhất dựng bộ gọi nhà cung cấp, và bộ gọi nó trả ra đã bọc sẵn lớp trần. Trang, bản tin máy thu và cảnh báo cùng đọc một câu SQL.

**Tech Stack:** TypeScript, `ai` 7.0.105, `@anthropic-ai/sdk` 1.3.0, `pg`, PostgreSQL 17, Node `.mjs`, Next.js 16, `node:test`.

**Spec:** `docs/superpowers/specs/2026-12-23-tran-chung-tien-model-design.md` · hợp đồng `_acceptance/tran-chung-tien-model/contract.md` (Mạnh duyệt phạm vi 23/12) · phép đo `evals.yaml`

## Global Constraints

- Trần 20 USD một ngày, 500 USD một tháng. Phần chừa: 10 USD cho `doc_lan_mot`, 2 USD cho `viec_khac`. Ngày và tháng lịch, giờ `Asia/Ho_Chi_Minh`. Báo ở 80%.
- Tiền ghi bằng USD. Giá trên một triệu token (vào/ra): Haiku 5.5 0,1/0,5, trên 100.000 token vào thì 0,5/2,5 · GLM 0,15/0,5 · DeepSeek 0,3/1,2.
- Tên đã hứa với TT2, không đổi: `goiCoTran`, `docTranChung`, `LoiHetTranChung`, `LoiTranKhongDocDuoc`, bốn `lyDo`.
- Hết trần chung: mỗi lệnh thoát bằng mã «chạm trần» nó đang có (đọc gộp 3, gom tuần 3, các lệnh khác 4). Không đọc được trần: thoát 7 ở mọi lệnh.
- Không phép đo nào gọi nhà cung cấp thật. Test chạm DB chỉ chạy trên DB của riêng lượt, trên M5; trên Mac mini chỉ chạy ca thuần và `tsc`.
- Migration chỉ thêm tệp 183. Không DDL, không bảng mới trên cloud. Không sửa trần theo lượt hay theo việc đang có, ngoài trần 20 USD của bước đêm.
- Mỗi phép đo có chiều đỏ trên cùng dữ liệu với đúng thông điệp ghim ở `evals.yaml`.

## Review Focus

- Bộ gọi Gateway tự dựng mã 408 khi quá giờ và mã 500 khi đứt mạng, dù không nhận được trả lời nào. Đọc mã trên lỗi thì tính 0 USD cho lời có thể đã tốn tiền. Phải đọc từ trả lời HTTP thật. (Task 3)
- Test gọi máy chủ giả mà quên `DATABASE_URL` sẽ rơi về DB `oneinvest`: từ chối, không ghi tiền giả vào sổ thật. (Task 2)
- Tên model dạng chuỗi (`"anthropic/…"`) làm AI SDK tự gọi Gateway mặc định, vòng qua lớp trần: từ chối. (Task 3)
- Cổng Ops trên máy chủ chạy mã mới trước khi máy thu đẩy bản tin mới: thiếu số trần thì ẩn hai số, không vỡ trang, không ghi 0. (Task 7)
- Áp 183 lần hai sau khi đã có lời gọi mới: không nạp lại, tổng không gấp đôi. (Task 1)

## Bản đồ tệp

`rang/` trong kế hoạch này là `_acceptance/tran-chung-tien-model/rang/`.

| Tệp | Trách nhiệm |
|---|---|
| `db/migrations/183_tran_chung_tien_model.sql`, `db/migrations/lui/lui-183.sql` | bảng `ai_spend`, giá USD, nạp lại tiền tháng; đường lùi |
| `agent/config/tran-chung.json` | trần, phần chừa, việc thuộc nhóm nào |
| `agent/src/runtime/tran-chung.ts` | luật xét trần, giữ chỗ, chốt, gửi lại, hai lớp lỗi |
| `agent/src/runtime/goi-model.ts` | nơi duy nhất dựng bộ gọi nhà cung cấp; ước cận trên; đọc tiền thật |
| `agent/scripts/dong-bo-gia.ts` | chép giá từ tệp cấu hình sang bảng |
| `pipeline/lib/ai-calls.mjs` | thêm `AI_SPEND_SQL`, một câu cho màn, bản tin và cảnh báo |
| `_acceptance/tran-chung-tien-model/rang/` | `chay.sh` mười chế độ, `duong-goi.json` |

---

### Task 1: bảng tiền và bảng giá

**Files:** Create `db/migrations/183_tran_chung_tien_model.sql`, `db/migrations/lui/lui-183.sql`, `pipeline/lib/ap-183-neu-thieu.mjs` · Test `rang/ap.test.mjs`, `rang/chay.sh` (chế độ `ap`)

**Phục vụ:** E11 · **independent:** false (mọi task sau cần bảng này) · **Verify:** `bash _acceptance/tran-chung-tien-model/rang/chay.sh ap` trên M5

**Interfaces — Produces:**
- `ai_spend(id, luc timestamptz, ngay date, viec text, nhom text, model text, trang_thai text, ky text, giu_usd numeric, chi_usd numeric, cach_tinh text, chot_luc timestamptz)`; `nhom` ∈ `doc_lan_mot|viec_khac|doc_lan_hai`; `trang_thai` ∈ `giu|chot|tu-choi|nap-lai`; `ky` chỉ có ở `tu-choi`. Tiền của một dòng là `coalesce(chi_usd, giu_usd)`; dòng `tu-choi` mang 0.
- `ai_model_prices`: `don_vi` thành `USD/1M token`, thêm `nguong_token`, `gia_vao_tren`, `gia_ra_tren` (rỗng nếu không có bậc).
- `apNeuThieu183(databaseUrl)`: chỉ nhận DB tên `oneinvest_suite_*`; test của agent gọi trước khi dùng bộ gọi thật.

- [ ] Viết `rang/ap.test.mjs`: chụp lược đồ hai bảng cũ và băm nội dung `ai_calls`; áp 183 hai lần; so tổng `nap-lai` với tổng tính tay; thêm một dòng `giu` rồi áp lần ba, tổng không đổi; chạy lùi rồi so lược đồ. Chạy: đỏ vì thiếu tệp 183.
- [ ] Viết 183. Nạp lại chỉ khi `ai_spend` trống hoàn toàn, gom theo ngày, việc, model của tháng hiện tại giờ Việt Nam; `doc-gop-s03` vào `doc_lan_mot`, còn lại vào `viec_khac`; giá tính theo từng lời trước khi gom để đúng bậc 100.000 token.
- [ ] Dòng giá cho mọi cách viết khoá đang có trong `ai_calls.model`: `anthropic:<mã>`, `gateway:<mã>`, `<mã>` trần của ba model, và hai khoá `qwen3.8-27b-local`, `mtplx:qwen3.8-27b-local` giá 0. Hai model thử `gpt-6-luna*` không có giá.
- [ ] Viết tệp lùi: bỏ `ai_spend`, xoá các dòng giá 183 thêm, trả cột và ràng buộc `VND/1M token`. Phép đo xanh; bản sao bỏ điều kiện nạp một lần đỏ «tổng gấp đôi».
- [ ] Commit `feat(db): 183 bảng tiền model và giá USD (tran-chung-tien-model)`

### Task 2: lớp trần

**Files:** Create `agent/config/tran-chung.json`, `agent/src/runtime/tran-chung.ts` · Modify `pipeline/lib/ai-calls.mjs` (`AI_SPEND_SQL`) · Test `agent/tests/tran-chung.test.ts` (thuần), `agent/tests/tran-chung-db.test.ts`

**Phục vụ:** E2, E3, E5 · **independent:** false · **Verify:** `rang/chay.sh tran`, `rang/chay.sh thu-tu`; ca thuần chạy được trên Mac mini

**Interfaces — Produces:**
- `AI_SPEND_SQL` (tham số `$1` là mốc giờ): mỗi nhóm một dòng `nhom, ngay_usd, thang_usd, tu_choi_ngay, tu_choi_thang`.
- `xetTran(tong, cauHinh, {nhom, uocUsd, conNgay}): null | {ky, daChiUsd, tranUsd}` — hàm thuần, `conNgay` là số ngày còn lại của tháng gồm hôm nay.
- `goiCoTran<T>({viec, model, uocUsd, soLanGui}, goi: (lan: LanGui) => Promise<T>): Promise<T>`; `soLanGui` là số lần gửi LẠI tối đa. `LanGui = {baoHttp(ma: number): void; baoTien(t: {usd?: number; vao?: number; ra?: number}): void}`: lần gửi nào không báo gì thì chốt ở mức giữ.
- `docTranChung(client, luc?)`, `LoiHetTranChung`, `LoiTranKhongDocDuoc` đúng như thiết kế; `laLoiTran(e): boolean`; `maThoatTran(e, maChamTran): number`.
- `taoLopTran({url, cauHinh, bayGio, tepVai})` cho test truyền đồng hồ và cấu hình; không biến môi trường nào đổi được giờ hay trần.

Luật xét, `T` là tổng, `L`, `K` là tiền của đọc lần một và việc khác trong ngày:

```
chừa(đọc lần một) = 0
chừa(việc khác)   = max(0, 10 − L)
chừa(đọc lần hai) = max(0, 10 − L) + max(0, 2 − K)
ngày : T_ngày  + ước ≤ 20  − chừa(nhóm)
tháng: T_tháng + ước ≤ 500 − chừa(nhóm) − (conNgay − 1) × (0 | 10 | 12)
```

- [ ] Ca thuần của `xetTran`: E3 trọn bảng (lần hai dừng ở 8, việc khác cộng lần hai dừng ở 10, đọc lần một tới 20; đọc lần một mới 5,7 thì hai nhóm kia vẫn dừng ở 8 và 10; ngày 1, 16 và ngày cuối tháng). Chạy: đỏ.
- [ ] Viết `xetTran` và cấu hình; việc không khai thuộc `viec_khac`. Xanh; phần chừa 0 thì đỏ «lần hai chưa dừng khi lần một dừng».
- [ ] Ca DB: hai tiến trình, mỗi tiến trình bốn lời, tổng đặt sẵn 19,98 và 499,98; đồng hồ 16:59Z và 17:00Z, cuối tháng. Chạy: đỏ.
- [ ] Viết giữ chỗ: một giao dịch, `pg_advisory_xact_lock(7303, 87)`, đọc tổng, xét, ghi `giu` hay `tu-choi`. Kết nối riêng (`pg.Pool`, tối đa 4, `allowExitOnIdle`, nối và câu lệnh tối đa 10 giây), không dùng kết nối của việc đang chạy. Địa chỉ: `AI_SPEND_DATABASE_URL`, rồi `DATABASE_URL`, rồi mặc định.
- [ ] Viết chốt và gửi lại: mỗi lần gửi một dòng; gửi lại khi không có trả lời, 408, 409, 429 hay từ 500, chờ 0,5 rồi 1 giây hoặc theo `retry-after` tối đa 60 giây; người gọi tự huỷ thì không gửi lại. Chốt hỏng: in `JOB WARN [tran-chung] chot-hong`, giữ mức giữ, vẫn trả kết quả.
- [ ] Viết điều kiện nơi chạy: địa chỉ thật chỉ gọi được khi `VAI=may-thu` và `current_database()` là `oneinvest`; địa chỉ nội bộ gọi được ở mọi DB trừ `oneinvest`. Bốn `lyDo` mỗi lý do một ca, cộng ca máy chủ giả với DB `oneinvest`.
- [ ] Bỏ khoá giao dịch thì đỏ «tổng vượt trần»; ngày theo UTC thì đỏ ở ca 17:00Z. Commit `feat(agent): lớp trần chung tiền model (tran-chung-tien-model)`

### Task 3: một nơi dựng bộ gọi, nối mọi đường

**Files:** Create `agent/src/runtime/goi-model.ts`, `rang/duong-goi.json`, `rang/soat-ma.mjs` · Modify `runtime/{models,loop}.ts`, `agents/{cong-anh,nhan-bac-s03,vlm-anh-s03}.ts`, `enrich/doc-toan-bo.ts`, `enrich/doc-gop-s03/doc.ts`, `enrich/cham-bong/doc.ts`, `enrich/gom-mu-s03/gom.ts` (dưới `agent/src/`), `agent/scripts/doc-gop-3-model-s03.ts` · Test `agent/tests/goi-model.test.ts`

**Phục vụ:** E1, E4(a) · **independent:** false (cần Task 2) · **Verify:** `rang/chay.sh mot-lop`, `rang/chay.sh khong-biet-tien`; `node rang/soat-ma.mjs` và `tsc` chạy được trên Mac mini

**Interfaces — Consumes** `goiCoTran`. **Produces:**
- `taoModelGateway(ma, {viec, soLanGui, hetGioMs?})`: model của AI SDK đã bọc bằng `wrapLanguageModel`, nên mỗi bước của một lời nhiều bước là một lần giữ chỗ.
- `taoAnthropic({viec, soLanGui, hetGioMs?})`: chỉ có `messages.create`; SDK bên trong đặt `maxRetries: 0`.
- `sinhChu(thamSo)`: `generateText` với `maxRetries: 0`, từ chối model dạng chuỗi. `nhanTin(client, thamSo)` thay mọi `messages.create`. `danhGia(viec, thamSo)` thay `evaluate`.
- `uocCanTren({khoa, chu, soAnh, maxRa}): number` — một byte một token, 2.000 token một ảnh, cộng 200; giá theo bậc; tệp cấu hình và bảng lệch nhau thì lấy giá cao hơn.

- [ ] Ca E4(a) qua máy chủ giả, cả hai đường, tiền chờ viết sẵn trong bảng ca. Chạy: đỏ.
- [ ] Viết `goi-model.ts`. `fetch` truyền vào SDK ghi lại có trả lời HTTP hay không và mã nào. Không có trả lời: mức giữ. Mã lỗi: 0. Trả lời được: tiền Gateway báo, rồi token × giá, thiếu token thì mức giữ. Không đọc mã trên đối tượng lỗi. Yêu cầu chưa rời máy (lỗi tham số): 0.
- [ ] Nối từng tệp, giữ số lần gửi lại đang có: Anthropic 2, đọc gộp và ảnh qua Gateway 0, vòng agent, nhãn bạc và đọc toàn bộ 2, thử ba model 1. `gom.ts` bỏ phép nhân ba ở `tienMatToken`, vì số lần gửi nay đã cộng riêng.
- [ ] Model và client do test tiêm vào giữ nguyên, không qua trần; test nào dùng bộ gọi thật với máy chủ giả thì gọi `apNeuThieu183` trước.
- [ ] Viết `soat-ma.mjs`: các tên ở E1 chỉ được đứng trong `goi-model.ts`; tập tệp quét được phải khớp `duong-goi.json`. Bản sao cây có một tệp gọi thẳng thì đỏ «gọi ngoài lớp trần: <tệp>:<dòng>».
- [ ] E1: mười đường, trần 0 thì 0 yêu cầu, trần 20 thì ít nhất 1. Commit `feat(agent): mọi đường gọi model qua lớp trần (tran-chung-tien-model)`

### Task 4: lệnh dừng trọn lượt

**Files:** Modify `runtime/{loop,cua,cua-dong}.ts`, `enrich/run.ts`, `enrich/doc-gop-s03/{doc,chay,hang-ngay,cham-lenh}.ts`, `enrich/gom-mu-s03/{gom,luot}.ts`, `enrich/cham-bong/{doc,chay}.ts`, `enrich/doc-toan-bo.ts`, `agents/{nhan-bac-s03,vlm-anh-s03}.ts`, các lệnh ở `agent/scripts/` gọi chúng, `pipeline/doc-gop-hang-ngay.sh`, `pipeline/anh-cong-khai.mjs` · Test `agent/tests/tran-chung-lenh.test.ts`, các test có sẵn của bước đêm, `scripts/zalo-import-job.test.mjs`, `scripts/canh-bao-job.test.mjs`

**Phục vụ:** E5, E7(b) · **independent:** false (cần Task 3) · **Verify:** `rang/chay.sh dong-khi-ngo`, `rang/chay.sh dem`

- [ ] Ca E5: sáu nguyên nhân, lượt ba bài, 0 yêu cầu, thoát 7, một dòng lỗi, 0 dòng `ai_calls` mới. Chạy: đỏ (hôm nay `hoiGop` nuốt lỗi và ghi sổ).
- [ ] Mọi `catch` quanh lời gọi ném lại khi `laLoiTran(e)`, trước khi ghi sổ và trước khi xét đổi đường. `LopCua` thêm `het-tran-chung` và `tran-khong-doc-duoc`; `cua-dong.ts` in thông điệp của cả hai.
- [ ] `chayLuot`: gặp `LoiHetTranChung` thì ngừng phát, chờ các lời đang bay ghi xong, đặt `dungTran`, `conLai` tính cả bài bị từ chối. Bước đêm bỏ `TRAN_NGAY_MAC_DINH`; `--tran-ngay-usd` còn là cờ tuỳ chọn, vắng thì chỉ có trần chung.
- [ ] `doc-gop-hang-ngay.sh`: chỉ truyền cờ trần khi có `DOC_GOP_TRAN_NGAY_USD`; hôm qua thoát 7 thì bỏ hôm kia như mã 4 và 5. Thêm ca ở `canh-bao-job.test.mjs`: mã 7 là hỏng thật, không phải lỗi model thoáng qua (mã hiện tại đã xử đúng, ca này giữ nó).
- [ ] `anh-cong-khai.mjs`: lượt mẫu truyền `AI_SPEND_DATABASE_URL` là DB máy thu; gặp lỗi trần thì dừng lượt, ảnh đã xét giữ kết quả.
- [ ] E7(b): tổng đặt sẵn sát trần, thoát 3 kèm số bài còn lại; dời tiền sang ngày trước rồi chạy lại thì đọc đúng số bài ấy, không bài nào hai lần. Commit `feat(agent): lệnh dừng đúng khi hết trần chung (tran-chung-tien-model)`

### Task 5: giá và chi phí bằng USD

**Files:** Create `agent/scripts/dong-bo-gia.ts` · Modify `pipeline/lib/ai-calls.mjs`, `app/src/lib/ai-calls-queries.ts` · Test `pipeline/scripts/ai-calls.test.mjs`, `agent/tests/dong-bo-gia.test.ts`

**Phục vụ:** E6 · **independent:** true với Task 6 (cần Task 1, 3) · **Verify:** `rang/chay.sh gia`

- [ ] Ca: 100.000 token giá thường, 100.001 giá gấp năm; hai lời 60.000 trong cùng nhóm vẫn giá thường. Chạy: đỏ, vì câu hiện tại nhân giá sau khi gom.
- [ ] `AI_CALLS_SQL` tính tiền từng lời rồi mới gom, giữ bốn số lẻ; lời lỗi không token tính 0; sửa cùng lúc bản thuần `tongHopDong` và bản chép của app.
- [ ] `dong-bo-gia.ts` in chênh lệch giữa tệp cấu hình và bảng; chỉ ghi khi có `--ghi`. Lớp trần gặp lệch thì in một lần mỗi tiến trình `JOB WARN [tran-chung] gia-lech`.
- [ ] Commit `feat(ops): chi phí model bằng USD, lệnh đồng bộ giá (tran-chung-tien-model)`

### Task 6: cảnh báo

**Files:** Modify `scripts/lib/canh-bao/{doc-nguon,dieu-kien,so-viec,soan}.mjs`, `scripts/canh-bao-day.mjs` · Test `scripts/canh-bao-day.test.mjs`

**Phục vụ:** E8 · **independent:** true với Task 5, 7 (cần Task 2) · **Verify:** `rang/chay.sh bao`

**Interfaces — Consumes** `AI_SPEND_SQL`. Khoá mới: `tran-tien-80-ngay`, `tran-tien-80-thang`, `tran-tien-dung-ngay`, `tran-tien-dung-thang`.

- [ ] Ca: 15,99 không mở; 16,00 mở một; chạy lại không mở thêm; tháng 400 mở; có dòng `tu-choi` thì mở việc «chạm trần»; sang ngày mới thì đóng; không đọc được bảng thì giữ nguyên. Chạy: đỏ.
- [ ] Viết điều kiện. Khi đã có việc «chạm trần» của kỳ ấy thì không mở thêm việc 80%; việc 80% đang mở thì giữ. Khuôn đóng thêm hai dòng `Đã chi: <số> / <trần> USD` và `Nhóm đã dừng: <tên nhóm>`, tên nhóm lấy từ danh sách ba tên.
- [ ] Ngưỡng 90% thì ca 16,00 đỏ. Commit `feat(canh-bao): báo khi tiền model tới 80% hay chạm trần (tran-chung-tien-model)`

### Task 7: trang và bản tin máy thu

**Files:** Modify `pipeline/lib/ai-calls.mjs`, `pipeline/push-ops-facts.mjs`, `app/src/lib/ai-calls-queries.ts`, `app/src/components/ops/ai-calls/{ai-calls-view,ai-calls-skeleton}.tsx`, `CONTEXT.md` · Test `app/tests/ai-calls.test.tsx`, `pipeline/scripts/ops-facts-so-tong-hop.test.mjs`

**Phục vụ:** E9, E10 · **independent:** false (cùng tệp với Task 5) · **Verify:** `rang/chay.sh man`; rồi mở trang ở khổ 1280 và 390

**Interfaces — Produces:** `AiCalls.tran?: {ngayUsd, ngayTran, thangUsd, thangTran}`, cùng tên trong khối `aiCalls` của bản tin.

- [ ] Nạp skill `reui` rồi `onehub-ui` trước khi sửa trang.
- [ ] Ca E9: cấy tiền đã chốt, mức giữ, ngày trước, tháng trước; chế độ máy thu và chế độ máy chủ ra cùng hai số. Ca bản tin cũ không có `tran`: trang dựng được, không có hai số. Chạy: đỏ.
- [ ] Thêm «Hôm nay 3,21 / 20 USD» và «Tháng này 129,40 / 500 USD» vào dải số có sẵn của đầu trang; cột chi phí ghi USD. Trần trong app là bản chép, test so với `agent/config/tran-chung.json`. Thêm thuật ngữ «Trần chi model» vào `CONTEXT.md`.
- [ ] Bỏ mức giữ khỏi tổng thì đỏ. `tsc`, `eslint` sạch. Commit `feat(ops): trang Cuộc gọi AI hiện tiền hôm nay và tháng này (tran-chung-tien-model)`

### Task 8: đo trên dữ liệu thật và hồ sơ áp

**Files:** Create `rang/uoc-that.test.ts`, `rang/phat-lai.test.ts`, `rang/gia-that.test.mjs` · Modify `rang/chay.sh`, `evals.yaml` (chỉ thêm `paths` cho tệp mới), `ho-so-ap.md`, `docs/ROADMAP.md`, `docs/ops/runtime-map.md`

**Phục vụ:** E4(b), E6, E7(a) · **independent:** false · **Verify:** mười chế độ của `rang/chay.sh` trên M5

- [ ] Ước token của 2.000 lời thật, hai nhóm có ảnh và không ảnh, mỗi nhóm ít nhất 500: 0 lời thấp hơn thật. Có lời thấp hơn thì sửa hằng ảnh theo số đo, không sửa phép đo.
- [ ] Phát lại tháng 12 qua `xetTran`: 0 lời bị từ chối, hơn 90.000 lời. Tiền tháng 12 so `silver_labels.cost_usd`: lệch tối đa 1%.
- [ ] Điền năm mục của hồ sơ áp bằng số chạy thử; ghi hai tài liệu; đặt `status: implemented`; commit.

## Gộp và áp lên máy thu

Bước làm mọi lời gọi model bị từ chối là **kéo mã mới về checkout chính khi bảng 183 chưa có**, không phải bước gộp trên GitHub: việc nền của máy thu chạy mã từ checkout chính. Áp bảng trước rồi mới kéo mã thì không có quãng bị từ chối.

| Giờ Việt Nam | Bước | Lời gọi model |
|---|---|---|
| 09:00 | Gộp PR. Giữ lượt kéo main ở checkout chính | mã cũ, chạy như thường |
| ngay sau | Sao lưu `ai_calls`, `ai_model_prices`; áp 183 từ đúng commit vừa gộp | mã cũ, chạy như thường |
| ngay sau | Kéo main về checkout chính | **từ đây mã mới; bị từ chối nếu bước trên chưa xong** |
| ngay sau | Lệnh kiểm sau; so tiền tháng với số chạy thử; so `ai_calls` với `ai_spend` từ lúc áp | mã mới, có trần |
| 11:00 | Hết khung sáng | |

- Khung chính 09:00–11:00: 14 ngày tới 23/12 không có lời gọi model nào từ 05:00 tới 12:59 (`evidence/do-nen.json`, mục `gio`). Khung dự phòng cùng ngày: 19:00–21:00, cũng 0 lời.
- Trễ quá 21:00 thì không gộp trong ngày, dời sang 09:00 hôm sau. Không bao giờ để lượt đọc 00:00 gặp mã mới mà thiếu bảng.
- Kéo mã rồi mà áp hỏng: trả checkout chính về commit trước lượt kéo, việc nền chạy lại bằng mã cũ. Lùi cả hai thì trả mã trước, chạy `lui-183.sql` sau.
- Lời gọi rơi vào giữa lúc áp và lúc kéo mã thì có ở `ai_calls` mà thiếu ở `ai_spend`; bước kiểm so hai sổ, lệch thì dừng và báo.
- Cổng Ops trên máy chủ lên bản mới ngay khi gộp; tới lượt đẩy bản tin kế của máy thu, trang chưa hiện hai số tiền.

## Thứ tự

1 → 2 → 3 → 4, rồi 5 → 7 và 6, cuối cùng 8. Làm tuần tự trong một phiên: các task nối nhau qua `tran-chung.ts` và `goi-model.ts`.

## Ngoài hợp đồng, không làm ở vòng này

- Bộ cảnh báo còn tên lịch `s16-thuoc-tinh`, giám sát báo lịch này đã gỡ khỏi máy thu 00:13 ngày 24/12. Không tiêu chí nào của hợp đồng nói tới
  nó, nên vòng này không sửa. Muốn dọn thì cần ba chỗ cùng lúc: `scripts/lib/canh-bao/job.mjs:42`, `docs/ops/canh-bao-day.md:186`, và hai ca ở
  `scripts/canh-bao-job.test.mjs` (dòng 300, 357–358). Nên là một PR nhỏ riêng.
