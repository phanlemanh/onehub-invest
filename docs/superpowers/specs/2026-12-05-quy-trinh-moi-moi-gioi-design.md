# NG7 quy-trinh-moi-moi-gioi — thiết kế

Hàng NG7, đợt `danh-ba-moi-gioi-2811`, mốc MSB (15/12), hạng T3. Đường găng NG0 → NG1 → (NG2 ∥ NG3) → **NG7**. Căn cứ:
- ô cơ hội `_acceptance/quy-trinh-moi-moi-gioi/opportunity.md` (Mạnh «build» 05/12);
- câu giao của hàng NG7 trong `docs/plan/lo-trinh.json`;
- ROADMAP §3 mục 66, câu (1) và (4);
- trang đợt `danh-ba-moi-gioi-2811` của kho tri thức;
- đề xuất `research-local/danh-ba-moi-gioi-2811/DE-XUAT.md`: §4.3 và §8 câu 1, câu 4;
- bảng phủ ca `_acceptance/quy-trinh-moi-moi-gioi/discovery/BANG-PHU-CA.md`;
- thiết kế NG2 `docs/superpowers/specs/2026-12-05-ho-so-360-nguoi-design.md` (nhánh `feat/ho-so-360-nguoi`);
- thiết kế NG3 `docs/superpowers/specs/2026-12-05-danh-sach-moi-gioi-design.md` (nhánh `feat/danh-sach-moi-gioi`).

## Việc

NG3 cho Ops biết ai gọi được, NG2 cho xem hồ sơ một người. Nhưng hôm nay chưa có chỗ ghi ai đã được gọi, ai phụ trách, ai hẹn
gọi lại, ai từ chối. Bảng phủ ca ghi «Trạng thái tiếp cận: chưa có bảng · 0».

NG7 thêm năm thứ:
- **bảng tiếp cận**: trạng thái, người phụ trách, hẹn gọi lại, ghi chú, có migration;
- **giao người phụ trách hàng loạt** từ danh sách lọc của NG3;
- **bảng kéo thả** theo trạng thái;
- **nhật ký cuộc gọi** trên hồ sơ một người;
- **cờ «không liên hệ»**, loại người đó khỏi mọi danh sách xuất.

Mọi thao tác ghi đều ghi `ops_audit` trong cùng giao dịch. Người thật gọi từng người (mục 66 câu 4). Máy không gửi tin nào
(mục «An toàn gửi tin» dưới).

## Số đếm (sau NG0, 19/12)

Từ `discovery/BANG-PHU-CA.md` mục «Đếm lại sau NG0». Đếm chỉ đọc trên DB máy thu lúc `2026-12-19T13:12:20Z`, sau NG0, NG1,
NG2, NG3; định nghĩa theo NG1. Số 05/12 (trước NG0) giữ ở bảng ấy để so.

- **Cỡ bảng tiếp cận lúc đầu:** 7.272 môi giới gọi được (S03 411 · S06 6.861 · S05 0). Mức xác minh 6.858, mức suy ra 414.
  NG0 đưa mức xác minh từ 2 lên 6.858.
- **Nhóm theo phường:** 212 nhóm. Mỗi nhóm có trung vị 13 người, p90 103, lớn nhất 324. Có 33 người gọi được không có phường
  (31 không khu chính, 2 khu chính ở mã cấp thị trường).
- **Nhóm theo dự án:** 351 nhóm. Mỗi nhóm có trung vị 2 người, p90 8, lớn nhất 315. Có 5.626 / 7.272 người không thuộc dự án
  nào.
- **Tài khoản Ops trên máy thu:** admin 4 · ops 1 · viewer 1 · user 1. Danh sách người phụ trách vì vậy rất ngắn.
- **`ops_audit`:** 11.086 dòng, `env` toàn `local`; chưa có dòng tiếp cận nào.
- **Số dùng chung:** «số của người» là hợp bí danh `sdt` (xác minh) và phát biểu `sdt` (suy ra từ bài). 787 số dùng chung, mỗi
  số đúng 2 người, cả 787 ở S03: một môi giới mang số trên bài, một người khác giữ đúng số ấy làm bí danh. 297 môi giới gọi được
  nằm trong các cặp này; không cặp nào gồm hai môi giới gọi được. S06 không còn số dùng chung sau NG0.

## Thiết kế

### Bảng (migration mới, số do GS cấp ở S2)

Bảng chỉ ở máy thu trong vòng này (Hỏi-1). Câu đọc và câu ghi viết theo một luật cho cả hai nơi, không riêng chỗ nào. Bảng vắng
(`to_regclass` null) thì trang hiện lời, không lỗi.

- **`party_outreach`** — một dòng mỗi người đang ở quy trình mời.
  - Các cột: `party_key` (khoá, tham chiếu `parties` kiểu `ON DELETE RESTRICT`), `stage`, `owner_user` (tham chiếu
    `users.id`, NULL = chưa giao), `callback_on` (ngày hẹn gọi lại theo giờ Việt Nam, kiểu `date`, tránh lệch múi giờ),
    `note` (ghi chú gần nhất), `version`, `updated_at`, `updated_by`.
  - `stage` nhận năm giá trị: `chua_lien_he`, `da_goi`, `hen_goi_lai`, `quan_tam`, `da_tham_gia`.
  - Không có trạng thái «từ chối»: ai từ chối thì ghi cờ «không liên hệ» (mục 66 câu 4).
- **`party_outreach_log`** — nhật ký, chỉ thêm dòng mới.
  - Các cột: `id`, `party_key`, `at`, `actor`, `kind`, `outcome`, `from_stage`, `to_stage`, `note`, `callback_on`.
  - Trigger chặn UPDATE, DELETE và TRUNCATE.
  - Một lần «Lưu» cuộc gọi ghi một dòng `goi`, thêm một dòng `doi_trang_thai` chỉ khi trạng thái đổi.
  - `kind` nhận: `goi`, `ghi_chu`, `doi_trang_thai`, `giao`, `khong_lien_he`, `bo_khong_lien_he`.
  - `outcome` (chỉ khi `kind = goi`) nhận: `nghe_may`, `khong_nghe`, `sai_so`, `tu_choi`.
- **`party_do_not_contact`** — cờ «không liên hệ».
  - Các cột: `id`, `party_key`, `phone_e164` (NULL được), `reason` (bắt buộc), `set_by`, `set_at`, `cleared_by`,
    `cleared_at`, `clear_reason`.
  - Cờ đang hiệu lực là dòng có `cleared_at IS NULL`.
- **View `party_contactable`** — người không có cờ hiệu lực trên chính mình hay trên số họ đang dùng (Hỏi-3). Cờ đi theo
  `merged_into`: cờ trên người đã gộp áp cho người cuối, và ngược lại.
  - Đây là đường đọc duy nhất cho «danh sách xuất»: bảng kéo thả, giao hàng loạt, ô «Sẵn sàng gọi» của NG3 (Hỏi-6), và sau
    này NG6, NG8.
- Mọi lệnh ghi, gồm cả ghi `ops_audit`, chạy trong một giao dịch. Lệnh đổi trạng thái và lệnh ghi cuộc gọi đều mang
  `version`; `version` lệch thì trả 409. Ghi lỗi thì không còn gì được ghi.
- Migration không nạp dòng nào vào ba bảng: dòng chỉ sinh khi giao. Dòng đầu tệp ghi «KHÔNG sync cloud» cùng lệnh lùi
  (DROP view, ba bảng và trigger theo thứ tự). `sync-cloud` không có ba bảng trong danh sách đẩy.
- `ops_audit.detail` chỉ mang mã người (`pty_` + ULID, không chứa số điện thoại), số người và tên trạng thái. Không mang số
  điện thoại, ghi chú, lý do hay email.

### Quyền

Thêm bốn quyền vào `lib/ops-access.ts`, không có bearer: một người thật bấm.

| Quyền | Vai thấp nhất | Dùng cho |
|---|---|---|
| `outreach.read` | ops | xem bảng tiếp cận, vùng «Tiếp cận», ô chọn, nhãn cờ |
| `outreach.write` | ops | đổi trạng thái, ghi cuộc gọi, ghi chú, hẹn gọi lại |
| `outreach.assign` | ops | giao người phụ trách |
| `outreach.dnc_set` | ops | đặt cờ «không liên hệ» |
| `outreach.dnc_clear` | admin | gỡ cờ, bắt buộc có lý do (owner cũng được, theo bậc vai) |

Tài khoản trên màn (ô chọn người phụ trách, thẻ, hộp xác nhận) hiện bằng tên hiển thị, không bằng email. Email tài khoản app là
hồ sơ người dùng (tầng A).

Vai Người xem (viewer) không thấy bảng tiếp cận, nhật ký hay cờ: ghi chú có thể chứa lời của người bán. Khách và vai user bị
chặn như mọi trang Ops.

### Màn

1. **Danh bạ người (`/ops/people`, của NG3) — thêm chọn hàng và giao.**
   - Cột chọn (`ui/checkbox`) ở bảng của NG3, có ô «Chọn cả N người khớp lọc».
   - Thanh thao tác hiện khi có người được chọn: «Giao cho…» (`ui/select` các tài khoản vai ops trở lên) và nút «Giao».
   - Giao cả tập lọc thì phải xác nhận qua `ui/alert-dialog`, ghi rõ số người.
   - Người có cờ «không liên hệ», và người dùng chung số với họ, không chọn được. Hàng của họ có nhãn «Không liên hệ».
   - Số trong hộp xác nhận lấy từ cùng câu máy chủ dùng để giao, nên bằng số người được giao thật.
   - Giao tạo dòng `party_outreach` (`chua_lien_he`) cho người chưa có dòng, đổi người phụ trách cho người đã có. Mỗi lần
     giao ghi một dòng `ops_audit`: `action = 'outreach.assign'`, `detail` gồm số người, người phụ trách và mảng
     `party_key`.
2. **Bảng tiếp cận (`/ops/people/outreach`) — màn mới.**
   - Đầu trang (`PageHeader`) và hàng số (`StatTiles`): «Đã liên hệ tuần này», «Đã gọi tuần này», «Hẹn gọi lại hôm nay»,
     «Đang phụ trách».
   - Lọc: người phụ trách (mặc định «Của tôi»), khu, dự án (`reui/filters`, qua URL).
   - Bảng kéo thả năm cột theo `stage`. Mỗi cột hiện tối đa 50 thẻ, xếp theo hẹn gọi lại sớm nhất rồi điểm tiềm năng, có
     «Xem thêm» (máy chủ).
   - Thẻ gồm tên, số (vai ops trở lên), khu chính, hẹn gọi lại, người phụ trách.
   - Kéo thẻ sang cột khác là đổi trạng thái. Mỗi thẻ có menu «Chuyển sang…» thay cho kéo, dùng được bằng bàn phím.
   - Bấm thẻ mở sheet `PersonBody` (của NG2) có vùng «Tiếp cận».
   - Người có cờ, và người dùng chung số với họ, không có trên bảng. Một dòng ghi «N người không liên hệ» (N đếm cả hai) kèm
     liên kết sang danh sách lọc. Ô «Đang phụ trách» không đếm họ.
3. **Hồ sơ một người (`PersonBody` của NG2) — thêm vùng «Tiếp cận».**
   - Vùng hiện trạng thái, người phụ trách và hẹn gọi lại.
   - Form «Ghi cuộc gọi» gồm:
     - kết quả (`ui/select`: nghe máy, không nghe, sai số, từ chối);
     - ghi chú (`ui/textarea`);
     - hẹn gọi lại (`ui/input type=date`);
     - trạng thái mới (`ui/select`, điền sẵn trạng thái hiện tại).
   - Dòng thời gian nhật ký (`reui/timeline`).
   - Nút «Đánh dấu không liên hệ» (`ui/alert-dialog`, lý do bắt buộc).
   - Chọn kết quả «từ chối» thì hộp này mở sẵn. Cuộc gọi «từ chối» chỉ lưu được cùng cờ, trong một giao dịch; đóng hộp thì
     không ghi gì.
   - Vai admin trở lên có thêm «Gỡ cờ», cũng bắt buộc lý do.
   - Người có cờ, và người dùng chung số với họ: hồ sơ ẩn nút gọi `tel:` của NG2, thay bằng nhãn «Không liên hệ» kèm lý do.

### Thước «Đã liên hệ tuần này»

Số người có ít nhất một dòng nhật ký `kind = goi`, `outcome = nghe_may` trong tuần hiện tại. Tuần tính từ thứ Hai 00:00 giờ
Việt Nam (UTC+7). Thước đếm người, không đếm cuộc gọi (Hỏi-5).

«Đã gọi tuần này» đếm mọi kết quả. «Hẹn gọi lại hôm nay» so `callback_on` với ngày hôm nay theo giờ Việt Nam.

Bốn ô tính bằng SQL ở máy chủ, trên `party_outreach_log` và `party_outreach`, lúc mở trang.
- Mốc giờ truyền vào câu làm tham số, không dùng `now()` theo múi giờ phiên.
- Test chạy với phiên DB `TimeZone = 'UTC'`.
- Căn cứ tính lúc mở trang là phán của GS cho NG3 (lối a, 05/12): «tập lọc khu × dự án là tổ hợp tuỳ ý nên không tính sẵn
  hết được; số gốc vẫn đọc từ bảng NG1 đã tính ở pipeline». Ở đây số gốc là nhật ký do người ghi, không có bản tính sẵn nào.
  Tính sẵn ở pipeline thì ô chỉ tăng sau lượt chạy đêm.

### An toàn gửi tin (luật 8)

- **Không có đường nào để máy gửi tin**, kể cả tin riêng: không Zalo, SMS, email hay thông báo đẩy. «Mời» là người của đội
  gọi điện; màn chỉ ghi lại việc đã làm.
- Mã của vòng không import hay gọi:
  - gateway, OpenClaw, mô-đun `zalo`;
  - dịch vụ gửi thư hay SMS;
  - `child_process`;
  - bảng của đường lệnh kéo.
- Không có `fetch` nào trừ đường tương đối viết sẵn. Không có liên kết `sms:`, `mailto:` hay `zalo.me`.
- Mọi câu ghi SQL chỉ nhắm ba bảng của vòng và `ops_audit`.
- Nút gọi `tel:` là của NG2 và chỉ mở trình quay số trên máy của người bấm. NG7 không thêm nút gọi, và ẩn nút ấy với người
  có cờ.
- Eval quét tĩnh (E10) phủ mọi tệp vòng chạm (lib, route, server action, component) cùng đồ thị import của chúng. Có chiều đỏ
  cho bốn trường hợp: import `zalo`, chèn vào bảng lệnh, `fetch` qua biến môi trường, `child_process`.
- Chỗ nào ở S2, S3 thấy cần chạm gateway hay gửi tin thì dừng ở hồ sơ và hỏi GS, không viết mã.
- Rà pháp lý (Nghị định 13/2023, 91/2020) trước chiến dịch có kịch bản là việc vận hành, ngoài vòng (mục 66 câu 4).

### Chỗ chạy

- **Máy thu:** đủ chức năng khi bảng đã có. Bảng chưa áp thì hiện «Chưa có bảng tiếp cận» kèm lệnh áp migration.
- **Cloud** (`VERCEL=1`): giữ «Chỉ ở máy thu» như `/ops/people` hôm nay. Bản cloud theo NG5 và Hỏi-1.
- **Mỗi vùng** (hàng số, bảng kéo thả, vùng «Tiếp cận», nhật ký) bọc `RegionError` riêng, có `Skeleton` đúng lưới.

### Phụ thuộc

- NG2 (`PersonBody`) và NG3 (bảng lọc, `people-loc.ts`) phải vào main, rồi gộp vào nhánh NG7, trước S3 của NG7.
- NG0 vào main trước khi trình Cổng Phạm vi, để đếm lại cỡ bảng tiếp cận.
- Số migration: hỏi LL ở S2, đúng lúc viết tệp (GS phán 05/12); trước đó để `NNN`.

### Tệp chạm

- `db/migrations/NNN_quy_trinh_moi.sql` — ba bảng, view, chỉ mục.
- `app/src/lib/ops/outreach.ts` — câu đọc và câu ghi, kèm `ops_audit` trong cùng giao dịch.
- `app/src/lib/ops-access.ts` — bốn quyền mới.
- `app/src/app/api/v1/ops/outreach/**/route.ts` — giao, đổi trạng thái, ghi cuộc gọi, đặt và gỡ cờ.
  - GS phán 05/12 (lối a): route đặt ở đây, cùng nếp các route dưới `api/v1/ops`; GS đã thêm thư mục vào vùng của NG7.
  - Mọi route qua cổng đăng nhập ops (`kiemQuyen`) như route cạnh nó, ghi người bấm vào `ops_audit`.
  - Commit thêm route mang luôn thuật ngữ slug `outreach` trong `CONTEXT.md`, kẻo test `route-slugs` đỏ.
- `app/src/app/ops/people/outreach/page.tsx` — bảng kéo thả.
- `app/src/components/ops/people/outreach-*.tsx` — bảng, thẻ, hàng số, thanh giao, vùng «Tiếp cận».
- `app/src/components/ops/people/person-body.tsx` (của NG2) — thêm một dòng đặt vùng «Tiếp cận».
- `app/src/lib/ops/people-loc.ts` (của NG3) — đọc qua `party_contactable` (Hỏi-6).
- `app/tests/quy-trinh-moi-moi-gioi.test.tsx`, `app/tests/quy-trinh-moi-that.ts`, `app/tests/quy-trinh-moi-khong-gui.mjs`.
- `CONTEXT.md` — thuật ngữ mới:
  - «Bảng tiếp cận», «Người phụ trách», «Không liên hệ», «Đã liên hệ tuần này»;
  - năm nhãn trạng thái;
  - slug `outreach`.
- `.claude/skills/onehub-ui/routes.md` — dòng `/ops/people/outreach`.
- `app/src/components/ops/people/person-*.tsx` (của NG2) — ẩn nút gọi với người có cờ.
- `_acceptance/config.yaml` — khoá `executors.test.qtm_moi` (E1–E8, gồm migration), `executors.test.qtm_ca_cu` (E15),
  `executors.script.qtm_that` (E11, E14), `executors.script.qtm_khong_gui` (E10), `executors.design.qtm_gate` (E9).

### Ca test cũ

Không đổi nghĩa. Bộ `danh_ba_ops` (vòng trước), `ho_so_360` (NG2) và `ds_moi_gioi` (NG3) chạy nguyên văn (E15):
- fixture cũ không có cờ, nên ô «Sẵn sàng gọi» của NG3 giữ đúng số đã ghim;
- ca trừ người có cờ là ca mới của NG7.

<!-- <<<UX-SPEC-TEMPLATE -->
## Đặc tả UX

### 1. Luồng

- **Suôn sẻ:**
  1. /ops/people: lọc khu, chọn «Sẵn sàng gọi», chọn cả tập lọc, giao cho một người phụ trách.
  2. Mở /ops/people/outreach, chọn «Của tôi», bấm một thẻ ở «Chưa liên hệ»: sheet hồ sơ mở ra, gọi bằng điện thoại.
  3. Ghi cuộc gọi: nghe máy, ghi chú, hẹn gọi lại, chuyển sang «Hẹn gọi lại» (điểm ra: thẻ sang cột mới, ô «Đã liên hệ tuần
     này» tăng 1).
- **Biên:**
  - người từ chối: chọn «từ chối» thì hộp «Đánh dấu không liên hệ» mở, người đó rời bảng;
  - số dùng chung với người có cờ;
  - cột có hơn 50 thẻ;
  - chưa giao ai;
  - chỉ có một tài khoản vai ops;
  - vai Người xem;
  - bảng chưa áp.
- **Lỗi & quay lại:**
  - hai người cùng sửa một thẻ: 409, có thông báo «Thẻ vừa đổi, đã tải lại», thẻ về trạng thái thật;
  - ghi lỗi: không có gì ghi, form giữ chữ đã gõ, có «Thử lại»;
  - một vùng lỗi chỉ hỏng vùng ấy.

### 2. Kiểm kê màn

| Màn | MỘT việc của màn | Vào từ / ra tới |
|---|---|---|
| Danh bạ người (NG3, thêm) | Chọn và giao người cho người phụ trách | thanh bên Ops / bảng tiếp cận |
| Bảng tiếp cận | Biết hôm nay gọi ai, ghi lại kết quả | thanh bên Ops, sau khi giao / sheet một người, hồ sơ một người |
| Hồ sơ một người (NG2, thêm vùng) | Ghi cuộc gọi, đánh dấu không liên hệ | bảng tiếp cận, danh bạ / quay lại bảng |

### 3. Bảng trạng thái

<!-- <<<UX-STATE-TABLE -->
| Trạng thái | Màn | Hiển thị gì | Người làm gì tiếp |
|---|---|---|---|
| ST-qtm-loading | Bảng tiếp cận | Skeleton đúng lưới hàng số và năm cột | chờ |
| ST-qtm-no-table | Bảng tiếp cận | «Chưa có bảng tiếp cận» kèm lệnh áp migration | áp migration |
| ST-qtm-empty | Bảng tiếp cận | «Chưa giao ai cho bạn» | «Mở danh bạ để giao» |
| ST-qtm-column-more | Bảng tiếp cận | cột có 50 thẻ đầu + «Xem thêm (N)» | xem thêm |
| ST-qtm-conflict | Bảng tiếp cận | «Thẻ vừa đổi, đã tải lại» (sonner), thẻ về trạng thái thật | làm lại thao tác |
| ST-qtm-write-error | Hồ sơ một người | lỗi trong form, chữ đã gõ còn nguyên, «Thử lại» | thử lại |
| ST-qtm-dnc | Danh bạ người | hàng có nhãn «Không liên hệ», ô chọn tắt | — |
| ST-qtm-dnc-hidden | Bảng tiếp cận | «N người không liên hệ» + liên kết | xem danh sách |
| ST-qtm-viewer | cả ba màn | không có bảng tiếp cận, vùng «Tiếp cận», ô chọn, cờ | — |
| ST-qtm-cloud | Bảng tiếp cận | «Chỉ ở máy thu» | mở Ops trên máy thu |
| ST-qtm-region-error | cả ba màn | lỗi vùng + «Thử lại» | thử lại |
| ST-qtm-assign-confirm | Danh bạ người | AlertDialog «Giao N người cho X?» | giao, huỷ |
<!-- UX-STATE-TABLE>>> -->

### 4. Hành vi

- Kéo thẻ: thẻ sang cột mới ngay, gửi lệnh ghi kèm `version`. 409 hay lỗi thì thẻ về chỗ cũ và có thông báo.
- Menu «Chuyển sang…» trên thẻ làm đúng việc của kéo, dùng được bằng bàn phím. Kéo không phải đường duy nhất.
- Lọc và «Xem thêm» đi qua URL. Đổi người phụ trách thì về đầu cột.
- 390 px: năm cột xếp dọc, thành từng khung gập được. Trang không cuộn ngang.
- Kéo dùng thời lượng sẵn có của component. Không thêm hiệu ứng vào.

### 5. Xuất xứ component

| Component | Nấc (dùng / ghép / mở rộng / tạo) | Vì sao (1 dòng) |
|---|---|---|
| PageHeader, StatTiles | dùng | khuôn đầu trang Ops |
| reui/frame, reui/filters, reui/badge, reui/timeline | dùng | họ Frame, lọc, nhãn, dòng thời gian đã cài |
| bảng kéo thả | dùng | `@reui/kanban` (luật chủ: boards → kanban); chưa cài, cài ở S3 rồi sinh lại registry |
| thanh giao | ghép | ui/checkbox + ui/select + ui/button + ui/alert-dialog |
| vùng «Tiếp cận» | ghép | reui/frame + ui/field + ui/select + ui/textarea + ui/input + reui/timeline |
| sheet một người | dùng | khuôn sheet của NG3 + PersonBody của NG2 |

### 6. Khuôn IA đã chọn + căn cứ

Khuôn IA: bảng-quy-trình (board) cho màn mới; danh-sách-chi-tiết giữ ở /ops/people.
Căn cứ:
- bản phạm vi `docs/plan/pham-vi-danh-ba-moi-gioi-2811.md` nêu block `solution-crm-2` (bảng quy trình mời), `solution-crm-5`
  (dòng hoạt động);
- câu giao «kéo thẻ qua các trạng thái tiếp cận»;
- năm trạng thái là một quy trình tuần tự nên khuôn board hợp. Chỉ một khuôn khả dĩ, nên không tra mẫu.

### 7. Thẻ việc

| Trường | Giá trị |
|---|---|
| Ai dùng | Vận hành (Ops) gọi mời môi giới |
| Việc chính | Biết hôm nay gọi ai và ghi lại kết quả từng cuộc gọi |
| Tần suất | nhiều lần mỗi ngày |
| Số bản ghi | vài nghìn người trong bảng, vài chục mỗi người phụ trách mỗi ngày |
| Thiết bị | máy tính, điện thoại để gọi |
<!-- UX-SPEC-TEMPLATE>>> -->

## Hỏi (chỉ người có — trình ở Cổng Phạm vi)

- **Hỏi-1. Bảng tiếp cận ghi ở đâu.** **Khuyên: ở máy thu trong vòng này. Mã viết không riêng nơi nào. Bản cloud đi sau NG5,
  kèm lời riêng về DDL.**
  - Căn cứ:
    - mục 66 «ghi lên cloud cần lời riêng về DDL»;
    - `ops_audit` hôm nay chỉ ở máy thu (`env` toàn `local`, 11.086 dòng);
    - `/ops/people` trên cloud đang «Chỉ ở máy thu».
  - Hệ quả phải biết khi chọn máy thu: đội vận hành từ xa (vào qua cloud) không ghi được cuộc gọi hay cờ tới khi bản cloud
    xong. Mốc 15/12 ghi «Đội … bắt đầu đợt mời»; nếu đội gọi từ xa thì Cổng Giá trị trước 15/12 có thể không đạt.
  - Nếu chọn cloud: vòng này cần lời riêng về DDL và lượt ghi Supabase. Ghi chú cuộc gọi và cờ phải được xét theo luật tầng
    A, C. Thêm một hàng DDL cloud trước S3.
- **Hỏi-2. Đơn vị giao việc.** **Khuyên: theo danh sách lọc của NG3.** Chọn từng hàng, hoặc chọn cả tập lọc.
  - Căn cứ: một lần lọc đã gồm khu lẫn dự án. Nhóm theo dự án lệch (trung vị 2 người, 5.626 / 7.272 người không thuộc dự án
    nào).
  - Nếu chọn lối khác (giao theo phường hay dự án cố định): thêm màn chọn nhóm, và người không có phường (33) cần nhóm riêng.
- **Hỏi-3. Cờ «không liên hệ».** **Khuyên:**
  - vai ops đặt, lý do bắt buộc;
  - chỉ admin gỡ, cũng bắt buộc lý do;
  - cờ lan theo số: người khác dùng chung số với người có cờ cũng bị loại khỏi danh sách xuất.
  - Căn cứ (đếm 19/12, sau NG0): 787 số S03 dùng chung, mỗi số nối một môi giới mang số trên bài (mức suy ra) với một người
    khác giữ đúng số ấy làm bí danh (mức xác minh). 297 môi giới gọi được nằm trong các cặp ấy. Gọi theo số thì vẫn gọi trúng
    người đã từ chối.
  - Hôm nay cờ lan theo số loại thêm 0 người khỏi bảng kéo thả, tập giao và «Sẵn sàng gọi» (không cặp nào gồm hai môi giới
    gọi được); nó chỉ ẩn nút gọi trên hồ sơ người cùng số. Khi người giữ bí danh từ chối, lan theo số là đường duy nhất loại
    môi giới mang số ấy trên bài.
  - Lối khác 1, chỉ lan qua số đã xác minh: số máy suy ra không lan cờ. Với dữ liệu hôm nay, cờ trên người giữ bí danh không
    loại môi giới mang số ấy trên bài (297 môi giới có thể bị gọi lại); ít người bị loại oan hơn khi số suy sai.
  - Lối khác 2, không lan: cờ chỉ gắn người, và E5 bỏ vế số dùng chung.
- **Hỏi-4. Tên năm trạng thái.** **Khuyên: «Chưa liên hệ», «Đã gọi», «Hẹn gọi lại», «Quan tâm», «Đã tham gia».** «Từ chối»
  không là trạng thái mà là cờ «Không liên hệ».
  - Căn cứ: DE-XUAT §4.3 và mục 66 câu 4.
  - Tên chốt vào `CONTEXT.md` cùng commit.
- **Hỏi-5. Thước «Đã liên hệ tuần này».** **Khuyên: đếm người có ít nhất một cuộc gọi «nghe máy» trong tuần.** Tuần từ thứ
  Hai 00:00 giờ Việt Nam. Thêm ô «Đã gọi tuần này» đếm mọi kết quả.
  - Căn cứ: «liên hệ» nghĩa là nói chuyện được. Đếm cả cuộc gọi không nghe thì ô tăng mà chưa ai được mời.
  - Nếu chọn đếm mọi cuộc gọi: bỏ ô thứ hai, AC-6 đổi định nghĩa.
- **Hỏi-6. «Sẵn sàng gọi» của NG3 có trừ người không liên hệ không.** **Khuyên: có. Bên đọc của NG3 đọc qua
  `party_contactable`.**
  - Căn cứ: «Sẵn sàng gọi» mà gồm người đã từ chối thì sai nghĩa của từ. Fixture cũ của NG3 không có cờ nên số đã ghim
    không đổi.
  - Nếu chọn không trừ: ô NG3 giữ nguyên, chỉ thêm nhãn «Không liên hệ» trên hàng.

## Đã phán (không trình)

- Không đường gửi tin tự động (luật 8, mục 66 câu 4; GS nhắc 05/12): mục «An toàn gửi tin».
- Mọi thao tác ghi `ops_audit` cùng giao dịch: câu «bật khi» của hàng.

## Ngoài phạm vi

- Bản cloud và DDL Supabase (Hỏi-1, NG5).
- API nội bộ cho quy trình mời (NG8).
- Trao danh sách qua API (NG6).
- Xuất tệp (CSV): NG7 không có đường xuất tệp. Đường xuất sau này phải đọc `party_contactable`.
- Trường Zalo (NG4).
- Kịch bản gọi và chiến dịch có kịch bản. Rà pháp lý là việc vận hành.
- Gọi điện thật trên DB máy thu là việc của đội, đo ở Cổng Giá trị.
- Nhắc hẹn gọi lại bằng thông báo: không có đường gửi tin nào.
