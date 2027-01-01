# HT107 bộ soát đồng bộ cloud xanh lại — kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 23 ca canh đường đẩy cloud chạy tới đúng phép đo và xanh trên mã đúng, đỏ khi cấy lỗi, và một test nhanh ở mỗi PR bắt năm kiểu lệch.

**Architecture:** Sửa thước tại chỗ, không đổi đường đẩy. Danh sách khai trước và các hàm thuần gom vào một tệp `pipeline/lib/check-cloud-sync-khai.mjs`; bộ 12 ca, test nhanh và lệnh gộp cùng đọc tệp ấy nên không lệch nhau.

**Tech Stack:** Node `.mjs`, `node --test`, Postgres/PostGIS qua Docker, `db/db-thu.sh`.

**Spec:** `docs/superpowers/specs/2026-12-27-soat-dong-bo-cloud-xanh-lai-design.md` (bảng «trước và sau» ở §3, đối chứng đỏ ở §5b) · hợp đồng và mục chấm ở `_acceptance/soat-dong-bo-cloud-xanh-lai/`.

## Global Constraints

- Không đổi `pipeline/sync-cloud.mjs`, `db/migrations/**`, `app/**`, `_acceptance/config.yaml`.
- Chỉ đổi cách đo ở những dòng có trong §3; dòng khác giữ nguyên tên ca, khẳng định, ngưỡng.
- Không ca chạm DB nào chạy trên Mac mini; mọi ca chạm DB chạy trên M5 khi giữ khe.
- Không in tên nguồn thật hay nội dung ô: chỉ số đếm, cờ, tên bảng, tên cột.
- Tối đa ba ca một lúc; tải một phút của M5 dưới 9 lúc mở mỗi ca; mỗi ca có container, DB và thư mục tạm riêng.
- Bản thử `pipeline/_thu-*`, `pipeline/scripts/_thu-*` là nguồn để chuyển sang; xoá hết trước commit mã đầu tiên, không commit tệp nào trong đó.

## Review Focus

- Bảng cloud không có khoá chính: phép chia lý do không ghép được dòng, phải tính mọi dòng lệch là «không rõ», không được bỏ qua (Task 3).
- Tên nguồn ngắn 2–3 chữ nằm lọt trong một từ khác: ô bị mất chữ vì lý do khác không được tính là «đã che» (Task 3).
- Ca bị ngắt giữa chừng: container của nó phải được dọn, container của phiên khác phải để nguyên (Task 9).
- Hai ca `anon` chạy tách nửa mà một nửa không chạy: tổng không được in là đạt (Task 9).
- HT85 đổi hình khối tráo hay thêm quan hệ đọc: test nhanh phải gọi tên chỗ lệch, không ném lỗi khó hiểu (Task 8).

---

### Task 0: Đo lại trên main có HT85

**Điều kiện mở:** HT85 đã vào main và giám sát gọi lấy main.

- [ ] Gộp main vào nhánh, chạy 12 ca và bốn nhóm còn lại bằng bản thử trên M5.
- [ ] So với bảng §2. Ca nào đỏ ở phép đo (không phải ở bước dựng) thì dừng, báo giám sát, hỏi Mạnh; không sửa thước cho xanh.
- [ ] Số lệch §3 (38 tệp, 16 bảng, 18 trigger, hai khoá ngoại): một dòng sổ `approach` mỗi số.

### Task 1: Danh sách khai trước và hàm thuần

**Files:** Create `pipeline/lib/check-cloud-sync-khai.mjs`, `pipeline/lib/check-cloud-sync-khai.test.mjs`

**Interfaces — Produces:**
- `TRIGGER_BO: string[]` («bang.ten»), `TRIGGER_059: string[]` (ba tên), `FK_BO: string[]`, `QUAN_HE_DOC_THEM: string[]`, `VANG_CO_CHU_Y: string[]`
- `khoaCloud(root): Record<string, string[]>` — khoá chính từng bảng đọc từ `docs/ops/cloud-schema-catchup-*.sql`, tệp sau thắng tệp trước
- `tepLenhBang(root): Record<string, string[]>` — bảng → các tệp lệnh tạo nó
- `moKhoiTrao(sql): string[]` — ném `khối tráo đổi hình: 0 câu chèn` khi không mở được
- `cayTepNap(root, goc: string[]): string[]` — mọi tệp mà các tệp gốc nạp, đường tương đối

- [ ] **Test trước:** khoá khai trong cột và khoá khai cuối bảng đều đọc ra; `registry_buildings` → `["building_key"]`; `offer_registry_link` → `["offer_id"]`; khối tráo mẫu ba câu mở ra đúng ba; khối không câu chèn thì ném đúng câu trên; cây tệp gồm lệnh nạp tĩnh và động, đứt vòng khi hai tệp nạp nhau.
- [ ] Chạy `node --test pipeline/lib/check-cloud-sync-khai.test.mjs`: đỏ vì thiếu mô-đun. Viết. Chạy lại: xanh. Commit.

### Task 2: Bước dựng của 12 ca

**Files:** Modify `pipeline/scripts/check-cloud-sync.mjs`

**Consumes:** Task 1.

- [ ] Chuyển từ bản thử: view thành bảng, khoá chính cloud từ `khoaCloud`, lọc trigger và khoá ngoại kèm danh sách đã bỏ, dữ liệu chảy thẳng qua `pg_dump | psql`, tắt fsync ở container tạm, bốn quan hệ đọc thêm, bật sáu bảng Người và in số dòng đã đẩy, 0 dòng là đỏ.
- [ ] Ca `atomic` chờ hết một lần đọc bắt đầu sau lượt đẩy, trần 180 giây; ca `fail` vế (d) chờ tới khi thấy dòng đã gửi, trần 900 giây, tiến trình con tự thoát trước thì ca đỏ.
- [ ] Ca `sellers-view` so tập trigger và khoá ngoại của DB nguồn với danh sách khai, gọi tên phần thừa và phần thiếu.
- [ ] Ca `anon` nhận `--nua 1|2`: nửa 1 tới hết «bảng phân vùng», nửa 2 phần còn lại; mỗi nửa in số ô đỏ và số ô gỡ được để lệnh gộp cộng, kỳ vọng tổng 9/9 như đã ký.
- [ ] Trên M5: `stage`, `sellers-view`, `anon` hai nửa xanh. Commit.

### Task 3: Phép chia lý do cho `fidelity` và `overlap`

**Files:** Create `pipeline/lib/check-cloud-sync-chia.mjs`, `pipeline/lib/check-cloud-sync-chia.test.mjs`; Modify `pipeline/scripts/check-cloud-sync.mjs`

**Interfaces — Produces:** `dungTen(ten: string[])`, `dungTuDau(dong: {ten, ca}[])`, `xetO(may, cloud, luat, json): "giong" | "che" | "che-tu-dau" | "khac"`. Không nạp hàm che nào của đường đẩy.

- [ ] **Test trước:** 20 ca của bản thử, thêm: tên ba chữ chỉ tính khi đứng riêng một từ (`"abcx"` mất chữ, tên `"abc"` → `"khac"`); hai vế JSON khác thứ tự khoá.
- [ ] Phép so bảng: dòng thiếu đếm bằng câu luật viết riêng cho `party_aliases`, `party_contacts`, `dq_check_results`; bảng không khoá chính thì mọi dòng lệch là không rõ; đỏ khi còn một chỗ không rõ, chỉ in tên bảng, cột, số đếm.
- [ ] Đối chứng trong ca: xoá một dòng, sửa một ô → thêm đúng hai chỗ không rõ; số jsonb bị cắt → gọi tên cột `payload`.
- [ ] `overlap` chạy với trần bộ nhớ khai theo số đo (Task 0). Trên M5 cả hai ca xanh. Commit.

### Task 4: Đối chứng đỏ còn thiếu

**Files:** Modify `pipeline/scripts/check-cloud-sync.mjs`

**Interfaces — Produces:** `DOI_CHUNG: Record<tên ca, { loai: "co-san" | "them", cau: string }>` đủ 12 ca; cờ `--rang <ca>`.

- [ ] `fail`: bản sao tráo từng câu rời gãy giữa chừng → ca đỏ vì dữ liệu cloud đổi. `overlap`: bản sao bỏ phép từ chối lượt cũ hơn → ca đỏ vì dữ liệu cũ đè. `so-ghep`: chữ cấm cấy ở gói đầu, giữa, cuối → đỏ cả ba. `sellers-view`: trigger và khoá ngoại lạ → đỏ, gọi tên.
- [ ] Gỡ một mục khỏi `DOI_CHUNG` → lệnh đỏ và gọi tên ca. Commit.

### Task 5: Soát ảnh riêng tư

**Files:** Modify `pipeline/scripts/sync-pii-mutation.mjs`

- [ ] Thay ba tệp viết tay bằng `cayTepNap`; `--rang` bỏ một tệp khỏi cây → FAIL gọi tên tệp; thêm một tệp nạp mới → vẫn PASS. Chạy lệnh của E4 trên M5. Commit.

### Task 6: Danh sách bảng gửi cloud

**Files:** Modify `pipeline/sync-cloud-trang-du-an.test.mjs`, `pipeline/sync-cloud-swap-pg.test.mjs`

- [ ] DA13-E14: rút danh sách hiểu phần trải mảng; bảng thêm phải có trong `tepLenhBang`; rút dưới số bảng của main → «phép so mù».
- [ ] E12: 24 bảng ghim so như cũ; bảng thêm sau chạy tệp lệnh theo thứ tự rồi hỏi quyền của hai vai công khai; ba bản cấy lỗi (thu quyền nhầm bảng, cấp lại, tệp không tạo bảng). Chạy lệnh của E5, E5b trên M5. Commit.

### Task 7: Sổ nhóm và che tên nguồn

**Files:** Modify `pipeline/scripts/so-nhom.itest.mjs`, `pipeline/scripts/source-name-entries.itest.mjs`

- [ ] Sổ nhóm: câu đọc theo bộ thu hôm nay, danh sách 38 tệp «đúng bằng», soát tên qua `docSourceNameEntries`; ba bản cấy ở §5b.
- [ ] Che tên: bỏ cột rồi trả cờ thật, tự tắt cờ S16, giữ cấu hình docker; hai bản cấy ở §5b. Chạy lệnh của E6, E7 trên M5. Commit.

### Task 8: Test nhanh ở mỗi PR

**Files:** Create `pipeline/scripts/check-cloud-sync-khop.test.mjs`; Modify `pipeline/test-nua.json`, `pipeline/CLAUDE.md`

- [ ] Năm phép của §5, mỗi phép một bản phá phải đỏ và gọi tên tệp phải sửa; thời gian không kể dựng cụm dưới 60 giây.
- [ ] Tệp có mặt đúng một lần trong `test-nua.json`; chạy bộ canh `test-nua` của kho. Commit.

### Task 9: Lệnh gộp

**Files:** Create `pipeline/scripts/check-cloud-sync-gop.mjs`, `pipeline/scripts/check-cloud-sync-gop.test.mjs`

**Interfaces — Produces:** `--nhom tat-ca|ccs|…`, `--rang dung|atomic|ca`, `--mot-luc 1|2|3` (mặc định 3); thoát 0 đạt · 1 có ca đỏ · 2 từ chối chạy.

- [ ] **Test trước, không DB (E9b):** lệnh con thoát 0 mà 0 phép, quá giờ, tệp vắng, thiếu dòng kết quả, một nửa `anon` không chạy, ca khai lỗi thật mà xanh → đều đỏ; vai máy thu không giữ khoá → thoát 2 trước khi mở kết nối.
- [ ] Trần giờ từng ca = số đo cộng 25%, ghi cạnh số đo; số phép tối thiểu mỗi ca ghim kèm tên hồ sơ đã ký; dọn đúng container do lượt này mở.
- [ ] Trên M5: chạy `--mot-luc 1` rồi `--mot-luc 3`, so từng dòng PASS; khác một dòng thì giữ `--mot-luc 1`. Commit.

### Task 10: Phép phạm vi

**Files:** Create `_acceptance/soat-dong-bo-cloud-xanh-lai/probes/pham-vi.mjs`, `probes/bang-truoc-sau.json`

- [ ] JSON mang đúng các dòng §3; phép đếm chỗ đổi khẳng định trong diff bằng số dòng khai, tên ca ở merge-base còn đủ, 0 tên nguồn thật (chỉ in số). Bản cấy lỗi theo E10. Commit.
- [ ] `/verify` cho `pipeline`, bốn bộ quét kèm `CI=true`, rồi `status: implemented` và xin lượt chấm.
