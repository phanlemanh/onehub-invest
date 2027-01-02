# LC3 tám kiểm luật danh bạ: kế hoạch thi công

> **Người thi công:** REQUIRED SUB-SKILL: superpowers:executing-plans, một phiên làm lần lượt, một phiên mới đọc soát trọn nhánh ở Việc 6. Bước đánh dấu `- [ ]`.

Mạnh duyệt phạm vi 02/01/2027, Hỏi-1 theo khuyến nghị: chỉ còn vi phạm cũ thì vàng, có vi phạm mới thì đỏ. Hạng T2, không có cổng kế hoạch.

**Mục tiêu:** mỗi sáng trang Chất lượng cho biết tám luật cấu trúc danh bạ đang sai ở đâu, có sai thêm không.

**Cách làm:** một lệnh đo đọc danh bạ trong giao dịch chỉ đọc, ghi tám dòng mỗi ngày vào `dq_check_results`. Bảng ấy đã được gửi lên cloud, nên trang đọc cùng một câu ở cả hai nơi.

**Công cụ:** Node .mjs, `pg`, `node --test`, cụm PostGIS dùng một lần ở M5, Next.js với ReUI và recharts sẵn có.

**Thiết kế:** `docs/superpowers/specs/2026-12-30-kiem-luat-cau-truc-hang-dem-design.md` · **Hợp đồng:** `_acceptance/kiem-luat-cau-truc-hang-dem/contract.md` (10 tiêu chí).

## Ràng buộc chung

- Chỉ đọc danh bạ, phát biểu, tin, thẻ. Chỉ ghi `dq_check_results`, và chỉ tám tên kiểm của hàng này.
- Không migration. Không sửa `sync-cloud.mjs`, `push-ops-facts.mjs`, `450_dq_checks.sql`, `cloud-sync.sh`, `cloud-sync-do.sh`, lịch launchd, `_acceptance/config.yaml`.
- Trên Mac mini chỉ chạy ca thuần. Ca chạm DB chạy ở M5.
- Không in mã tin, mã dự án của nguồn, SĐT hay tên nguồn. Ca cấy dùng tên giả.
- Ca mang tên `LC3-AC-<n>/<tên>`. Probe có danh sách ca viết trước: thiếu hay bỏ qua một ca là đỏ.
- Phần đếm và lệnh đo không cần main mới. Phần màn sửa cùng tệp với BT34 nên viết sau khi nhánh lấy main.

## Chỗ dễ sai

| Tình huống | Phải ra | Việc |
|---|---|---|
| Đêm đầu của một luật lại là đêm không đo được | chưa lập mốc; đêm đo được kế tiếp mới là đêm đầu | 1 |
| Một nút từ sai loại chuyển thành đã nghỉ | khoá khác nhau nên là vi phạm mới | 1 |
| Một câu hỏng giữa giao dịch | các luật sau vẫn đếm được | 2 |
| Đo lại bằng tay trong ngày | so với đêm trước, không so với chính hôm nay | 2 |
| Tên dự án trùng tên nguồn thật | không ghi dòng nào, báo một dòng | 2 |
| Dòng của một luật hỏng JSON | chỉ ô ấy báo, bảy ô kia vẫn hiện | 4 |

### Việc 1: phần đếm thuần và phần xét cũ, mới (AC-4, một phần AC-2, AC-3)

**Tệp:** tạo `pipeline/lib/luat-danh-ba.mjs`, `pipeline/tests/luat-danh-ba.test.mjs`, `probes/thuan.sh`.

**Giao diện:**
- `LUAT`: tám mục theo thứ tự chạy L1, L5, L3, L2, L6, L4, L7, L8; mỗi mục `{ ma, ban }`, `ban` là số bản của cách đếm, bắt đầu 1.
- `demCay(nut) → { L1, L2, L3, L5 }`: thuần, nhận mọi nút của cây. Mỗi luật ra `{ khoa: [{ k, ten, rong? }], daXet, phu }`.
- `bamKhoa(k) → string`: 8 ký tự hex đầu của sha256.
- `xetDem({ ma, ban, khoa, truoc, theoChu }) → { status, moi, daBiet, vang, lapLai }`. `truoc` là chi tiết của đêm đo trước, hoặc null. `khoa` null nghĩa là không đo được. `theoChu` là lối kia của Hỏi-1.
- Khoá mang `rong: true` không bao giờ thành «đã biết»: mọi khoá của L8, và khoá «trỏ nút nghỉ» của L7.

- [ ] **Bước 1:** viết ca cho chuỗi đêm của E4, cả hai lối, và ca thuần của L1, L2, L3, L5 theo bảng phủ ca. Chạy: đỏ vì chưa có tệp.
- [ ] **Bước 2:** viết `demCay`, `bamKhoa`, `xetDem`. Cách chuẩn hoá tên theo thiết kế §3. Ca xanh.
- [ ] **Bước 3:** chiều đỏ: bản mã so tổng số thay vì so tập thì ca bớt một thêm một đỏ. Commit.

### Việc 2: lệnh đo và dòng mỗi ngày (AC-2, AC-3, AC-5, AC-6, AC-9)

**Tệp:** tạo `pipeline/do-luat-danh-ba.mjs`, `pipeline/tests/luat-danh-ba.itest.mjs`, `probes/db.sh`; sửa `pipeline/lib/luat-danh-ba.mjs` (câu SQL của L4, L6, L7, L8), `pipeline/do-lam-giau.mjs`.

**Giao diện:**
- `demLuat(client, { nganSachMs }) → Map<ma, { khoa | null, daXet, phu, lyDo }>`. Mỗi luật một điểm lưu. Trần mỗi câu là số nhỏ hơn giữa 60 giây và phần còn lại của ngân sách 100 giây.
- Lý do không đo được là một trong năm câu viết sẵn: thiếu bảng, không có vật nào để xét, nguồn không khai, câu đếm hỏng, hết giờ.
- Chi tiết của dòng: `ngay`, `ban`, `so`, `da_xet`, `phu`, `moi`, `da_biet`, `vang`, `lap_lai`, `vi_du`, `ly_do`. `da_biet` null khi chưa lập mốc.
- Cờ: không cờ là như chuỗi gọi; `--thu` in, không ghi; `--ghi-lai` đo lại ngày hôm nay. Khuôn một lần mỗi ngày, ba lần thử, cách một giờ: theo `scripts/chuan-dau-ra/moi-dem.mjs`.

- [ ] **Bước 1:** dựng danh bạ sạch, rồi viết ca cấy của E2, ca giống vi phạm của E3, ca đồng hồ của E5, ca không đo được của E6, ca băm trước sau của E9.
- [ ] **Bước 2:** viết bốn câu SQL và lệnh đo. Soát tên nguồn trước khi ghi; sổ nguồn rỗng thì dừng.
- [ ] **Bước 3:** `do-lam-giau.mjs` gọi lệnh sau bước C2, tiến trình riêng, trần 120 giây, hỏng thì một dòng `JOB WARN [luat-danh-ba]`.
- [ ] **Bước 4:** chạy ở M5. Chiều đỏ: tám bản bỏ điều kiện của E2, bản trả 0 khi thiếu bảng của E6, bản có câu `UPDATE` của E9. Commit.

### Việc 3: so với câu đếm độc lập (AC-1)

**Tệp:** tạo `probes/that.sh`, `probes/that.mjs`.

- [ ] Chạy `--thu` và `dem-so.sql` trên cùng bản chép DB máy thu ở M5, lệch phải bằng 0. In bảng bốn cột. Bản chép quá 7 ngày thì dừng, không báo đạt. Lệch thì tìm bên nào sai theo thiết kế §3, không sửa cho khớp. Commit.

### Việc 4: khối trên trang Chất lượng (AC-7, AC-8)

**Tệp:** tạo `app/src/lib/ops/quality-luat-danh-ba.ts`, `app/src/components/ops/quality/luat-danh-ba.tsx`, `luat-danh-ba-o.tsx`, `app/tests/luat-danh-ba.test.tsx`, `probes/app.sh`; sửa `app/src/app/ops/quality/page.tsx`, `app/src/lib/dq-checks.ts`, `CONTEXT.md` khi có nhãn chưa có trong đó.

**Giao diện:** `loadLuatDanhBa(db, nowMs) → { ok: true, data } | { ok: false }`; `data` có `ngayDo`, `chuaDoTu`, và tám ô theo thứ tự đỏ, vàng, không đo được, đạt.

- [ ] **Bước 1:** nạp skill `reui` và `onehub-ui`, viết kế hoạch giao diện theo luật ReUI.
- [ ] **Bước 2:** viết ca của E7, E8 trên dòng do chính lệnh đo ghi ra. Chạy: đỏ.
- [ ] **Bước 3:** viết phần đọc, khối, ô, khung đang tải; thêm tám tên vào câu loại của bảng chung. Dùng lại Frame, Badge, ChartContainer.
- [ ] **Bước 4:** `tsc`, `lint`, ca xanh; nhìn ở 375 và 1280 px, sáng và tối. Commit.

### Việc 5: tờ áp và ranh giới (AC-9, AC-10)

**Tệp:** tạo `ap.md`, `probes/ap.sh`, `probes/may-thu.sh`, `probes/pham-vi.sh`; sửa `docs/ops/runtime-map.md`, `pipeline/CLAUDE.md`, `docs/ROADMAP.md`.

- [ ] `ap.md` đủ năm mục và bảng chỗ tăng so với số ngày 30/12. Áp là gộp vào main; lùi là hoàn commit gộp và xoá dòng của tám tên kiểm.
- [ ] `pham-vi.sh` đỏ khi nhánh chạm sáu đường của E9b. Commit.

### Việc 6: đọc soát, PR nháp, chấm

- [ ] Một phiên mới đọc soát trọn nhánh, chú ý: kiểm có thể ra «đạt» mà chưa xét gì không, bước đo có thể làm chậm đường gửi cloud không, số trên màn có lệch dòng đã lưu không.
- [ ] Soát tên nguồn, đẩy, PR nháp `feat(ops): LC3 kiểm luật cấu trúc hằng đêm (kiem-luat-cau-truc-hang-dem)`, chờ CI, đặt `status: implemented`, xin khoá chấm, thẻ Cổng Bằng chứng gửi Mạnh.

## Chỗ cần xem lại khi làm

- Câu đếm độc lập đọc tên theo cách của Postgres, mã đọc theo cách của JavaScript. Tên viết bằng dấu rời có thể ra khác; E1 sẽ bắt.
- Bước đo nằm trong chuỗi trước bước gửi cloud kế. Trần 120 giây một ngày là giá đã khai ở thiết kế §5.
