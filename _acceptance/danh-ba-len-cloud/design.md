# DN4 — Bản chiếu Danh bạ lên cloud (danh-ba-len-cloud) — thiết kế

Hàng DN4 (`docs/plan/lo-trinh.json`), hạng T3, mốc MS5b (14/12). Ô Cổng Đáng `decision: build` (Mạnh chốt gói danh bạ 09/11, PR #389).
Ranh giới S1 chỉ `_acceptance/danh-ba-len-cloud/**` (thiết kế nằm trong hồ sơ vì thế); chưa viết mã.

## 1. Vấn đề và thước

Đội vận hành làm việc từ xa qua cloud (ADR-0015). Trang Danh bạ `/ops/registry` trên cloud hôm nay KHÔNG truy vấn gì: cả hai trang
(`registry-content.tsx`, `du-an-content.tsx`) thấy `VERCEL=1` thì vẽ màn «chỉ ở máy thu», vì cloud thiếu `buildings`, `stacks`, `units`,
bí danh và bảng nối dự án (migration 082 để chúng ở máy thu theo ADR-0016 §9 bản cũ; mục 38 ngày 08/11 đã mở thông tin dự án ra công khai).

Thước trên màn (đếm 04/12 21:0xZ, DB máy thu, chỉ đọc):

| Ô | Hôm nay trên cloud | Sau DN4 (đếm 04/12) | Lệnh đo |
|---|---|---|---|
| Dự án đọc được trên `/ops/registry` cloud | 0 (màn «chỉ ở máy thu») | 660 dự án, 82 phân khu (trừ 7 nút nghỉ khi hiện) | E7, E11 |
| Toà · trục · căn trên cloud | 0 · 0 · 0 | 912 · 3.471 · 96.510 | E10, E11 |
| Toà vi phạm L4 trên cloud | 25 (qua `registry_buildings`, có từ VT1) | 0 | E1, E10, E11 |
| Bảng `stg_*` có dòng trên cloud | 0 | 0 | E3 |

## 2. Bảng phủ ca (DB máy thu, chỉ đọc, 04/12)

Số trong ô đếm bằng SELECT ngắn trên `:5433` (`default_transaction_read_only=on`, `statement_timeout=20s`). Tên nguồn thật không in ra:
cột «tên nguồn trong giá trị» đếm số dòng có `lower(real_name)` của `source_registry` nằm trong chữ; chỉ số đếm rời máy.

| Bảng máy thu | Dòng | Lên cloud | Cột mang tên nguồn / tầng A | Tên nguồn trong giá trị | Ai đọc đầu ra |
|---|---:|---|---|---:|---|
| `asset_nodes` | 745 (660 dự án · 82 phân khu · 3 nút `building` cũ) | đã có (FILL) | `meta` jsonb (che sẵn HT26) | 0 | Cây danh bạ, Invest |
| `buildings` | 937 | 912 (trừ 25 toà L4) | không | — | Cây toà, trang dự án Ops |
| `stacks` | 3.471 | 3.471 (toà L4 không có trục) | không | — | Lưới quỹ căn |
| `units` | 111.697 (111.695 active) | 96.510 (trừ 15.187 căn trong toà L4) | không | — | Lưới quỹ căn, số căn |
| `registry_aliases` khoá `bld`/`stk`/`unt`/`node` | 119.450 | 104.213 (trừ 15.237 bí danh của vật L4) | `source` = mã S0x (S16, S06, S03, S08, S09, S05); `value` là tên/mã nguồn | 0 | Tên toà, mã trục, mã căn, cột «nguồn» |
| `registry_aliases` khoá `pty_` (người) | 97.580 (`ten`, `sdt`, `sdt_bam`, `tai_khoan_nguon`) | KHÔNG — thuộc danh bạ người (hàng NG riêng) | SĐT, tài khoản nguồn | — | Không ai ở DN4 |
| `project_links` | 747 (S06 349 · S09 221 · S08 177; `noi` 686, `chua_noi` 61) | 747 | `source` mã; `can_cu`, `ly_do` chữ | 0 | Bảng nối, «chưa nối» |
| `s08_project_links` | 150 | 150 | `ly_do` chữ | 0 | Bảng nối |
| `s10_project_links` | 0 | 0 (bảng rỗng vẫn tạo) | — | — | Bảng nối |
| `project_link_rules` | 6 | 6 | `mau_bam`, `can_cu` chữ; `decided_by` tên người duyệt nội bộ | 0 | Thẻ luật nối |
| `v_toa_nut_vung` (view, đọc `stg_s16_*`, `v_s09_toa`) | 937 | bảng chiếu `toa_nut_vung`, trừ L4 → 912 | không | — | Nút vùng hiệu lực của toà (L9) |
| `registry_buildings` (view → bảng cloud, VT1) | 937 | 912 (lọc L4) | `building_name` (che sẵn) | — | Tin trên Invest, data-api |
| `v_project_attributes` (DA15, chưa gộp) | 735 dòng trống sau áp DA15 | bảng chiếu `project_attributes` | giá trị phát biểu đã phân xử, không evidence | — | Khối thuộc tính dự án trên Ops |
| `field_assertions` | 2.543.085 (Property, Unit, Building; 0 Complex/Subdivision hôm nay) | KHÔNG — thô ở lại máy (VT1 đã chốt) | `evidence` jsonb có URL | — | Không ai trên cloud |
| `stg_s08_project` · `v_s09_du_an_moi` · `v_s09_db_quy_can` | 732 · view · view | KHÔNG nguyên bảng; Hỏi-3: số đếm theo nút | dòng thô nguồn | — | Ô «danh mục đã nạp», «dự án mới S09», «quỹ S09» |
| `offer_project` (view, đọc `field_assertions`) | view | KHÔNG; trên cloud đọc `offer_registry_link` (VT1, đã có) | — | — | Ô «tin đang rao» |

Toà L4 = toà active có căn `property_sub_type = house` và không căn `apartment` (`v_unit_thuoc_tinh`): 25 toà, 15.187 căn, 0 trục,
0 tin gắn (`offer_registry_link.building_key`). Toà có cả căn hộ lẫn nhà riêng: 0 (nên định nghĩa rộng và hẹp cùng ra 25 — Hỏi-6). Khớp bảng B9 của `docs/research/audit-cap-du-an-phan-khu-0212.md`.

## 3. Ranh giới với hàng khác

- **DA13 (P1, `feat/trang-du-an-invest`, Hỏi-1 của DA13)**: DA13 giữ `project_public_profiles` (view máy thu + bảng cloud cùng tên) cho
  trang dự án Invest. DN4 giữ cấu trúc danh bạ cho Ops: `buildings`, `stacks`, `units`, `registry_aliases` (lọc), ba bảng nối,
  `project_link_rules`, ba bảng chiếu `toa_nut_vung`, `project_attributes`, `registry_catalog_counts`. Không vật nào trên cloud do cả hai
  tạo. AC-10 và E14 của DA13 từng đo «`project_links`, `s08_project_links` vắng trên cloud»; P1 đồng ý đổi (04/12, sổ DA13
  `d-20261204T210729Z-10`, `feat/trang-du-an-invest` @b439f4c7e): nay chỉ đo «DA13 không thêm các bảng ấy hay `stg_*` vào FILL» so
  với `main`. DN4 không sửa eval nào của DA13.
- **HT10 (P2, `feat/cloud-sync-tang-dan-va-tran`, chưa gộp)**: đổi `pipeline/sync-cloud.mjs` sang đẩy theo `updated_at` có trần. DN4 viết
  mã SAU khi HT10 vào `main`; ba bảng lớn mới (units 96.510, aliases 104.213) phải đi theo khuôn tăng dần của HT10, không chép lại cả bảng
  mỗi lượt.
- **DA15 (P3, `feat/kho-thuoc-tinh-du-an`, `approved`)**: tạo `v_project_attributes` và ghi rõ «Không DDL cloud, không sync: DN4 lo».
  DN4 đứng trên DA15: AC-5 chỉ chạy khi view ấy có ở `main`.
- **DA6 (`khoa-gop-can-khong-gia`, signed-off)**: bảo đảm mỗi tin một căn; DN4 không đọc thêm gì từ nó ngoài bảng đã có.
- **VT1 (`gan-tin-len-cloud`, signed-off)**: đã đưa `registry_buildings`, `offer_registry_link` lên cloud. DN4 lọc L4 khỏi
  `registry_buildings` ở cửa ra (Hỏi-4) — 0 tin gắn vào 25 toà ấy nên `offer_registry_link` không mồ côi.
- **DA12 (`thap-tang-moi-nha-mot-toa`)**: khi DA12 tách 25 «toà» khu, định nghĩa L4 về 0 và bộ lọc thành rỗng tự nhiên; DN4 không tách.
- **DN2/DN3/DA17/DA20**: màn đối chiếu trường × nguồn (DN2), lưới căn (DN3), tin sơ cấp (DA17), độ đủ hồ sơ (DA20) ngoài phạm vi.

## 4. Cách làm (chọn)

1. **Một định nghĩa L4** ở máy thu: view `v_toa_l4` (migration mới `167`, theo sổ LL chốt 05/12: 166 thuộc HT59). Bộ lọc của sync và lệnh đếm
   đọc cùng view; DA12 xong thì view rỗng.
2. **sync-cloud** (sau HT10): thêm `buildings`, `stacks`, `units`, `registry_aliases`, `project_links`, `s08_project_links`,
   `s10_project_links`, `project_link_rules` vào `FILL`, mỗi bảng có câu đọc lọc (`object_key !~ '^pty_'`, trừ vật trong `v_toa_l4`);
   `registry_buildings` thêm lọc L4. Dòng L4 đang có trên cloud (25 toà từ VT1) và toà thành L4 giữa hai lượt tăng dần được gỡ bằng
   câu xoá theo khoá của `v_toa_l4` trong cùng lượt (upsert của HT10 không tự xoá). Ba bảng chiếu đọc từ view máy thu, đích là bảng thường trên cloud (khuôn `KIEU_DICH_CHO_QUA`):
   `toa_nut_vung` ← `v_toa_nut_vung` (trừ L4), `project_attributes` ← `v_project_attributes`, `registry_catalog_counts` ← số đếm theo nút
   của ba nguồn danh mục (Hỏi-3; chỉ `node_id`, mã nguồn, số đếm, ngày — không dòng thô).
3. **Che và soát**: mọi bảng FILL đã đi qua bộ che HT26 (`che-ten-nguon-gia-tri.mjs`) và bộ soát cửa ra; `leakGate` giữ nguyên, không nới.
   Thêm danh sách bảng cấm lên cloud có tên (`field_assertions`, `source_registry`, `stg_*`, `v_*`, `offer_project`) mà bộ soát đỏ khi gặp.
4. **App**: hai trang `/ops/registry` thôi rẽ sang màn «chỉ máy thu» khi bảng chiếu có mặt; lib `app/src/lib/ops/registry/*` đọc
   `toa_nut_vung` thay `v_toa_nut_vung`, `registry_catalog_counts` thay `stg_s08_project`/`v_s09_*`, `offer_registry_link` thay
   `offer_project` khi chạy trên cloud (một chỗ rẽ, cùng khuôn bộ đổi tên của `db.ts`). Nút mở trang gốc chỉ ở máy thu (giữ luật DN2).
5. **DDL cloud**: tệp `docs/ops/cloud-schema-catchup-<ngày>-danh-ba.sql` (11 bảng, không FK, `REVOKE` cho `anon`, `authenticated`) và
   `_acceptance/danh-ba-len-cloud/ap.md` đủ năm thứ: lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau. DDL và lượt ghi đầu
   trên cloud chỉ chạy sau gộp và có lời riêng của Mạnh.

Lối bỏ: (a) chép nguyên `field_assertions` để cloud tự phân xử — chết vì VT1 đã chốt không phát biểu thô lên cloud và bảng 2,5 triệu dòng
mang URL nguồn; (b) đẩy view máy thu nguyên văn — chết vì `v_toa_nut_vung` đọc `stg_s16_*`; (c) để trang cloud đọc data-api — chết vì
data-api không có route danh bạ Ops và là hàng khác.

## 5. Câu hỏi chỉ người có (lên thẻ thành Hỏi-n)

- Hỏi-1 (khó đảo): tạo 11 bảng mới trên cloud và ghi danh bạ lên đó (sau gộp, lời riêng lúc áp). Khuyến nghị: duyệt phạm vi.
- Hỏi-2: tin sơ cấp (DA17) ra ngoài DN4 như lộ trình đặt lại 15/11. Khuyến nghị: cắt.
- Hỏi-3: ô đếm từ danh mục thô trên cloud — chiếu số đếm theo nút hay để «chỉ ở máy thu». Khuyến nghị: chiếu số đếm.
- Hỏi-4: lọc 25 toà L4 khỏi `registry_buildings` đang có trên cloud. Khuyến nghị: lọc.
- Hỏi-5 (khó đảo, chi tiết của Hỏi-1): nhóm nội dung ngoài mục 38 (bên dưới) lên cloud, chỉ hiện ở `/ops/**`. Khuyến nghị: duyệt.
- Hỏi-6 (khó đảo): định nghĩa L4 rộng (≥ 1 căn nhà riêng) hay hẹp (nhà riêng, không căn hộ); hôm nay cùng 25. Khuyến nghị: rộng.

Nhóm nội dung theo nguồn (đếm 04/12, bí danh vật thể): danh mục S08 2.497 · S09 1.874 · S16 114.709; tin rao S03 29 (tên toà) · S06 341
(mã dự án). `project_links`: S06 349 · S08 177 · S09 221. `project_link_rules.decided_by`: 1 người. Phần tin rao và tên người duyệt
nằm ngoài mục 38, đi theo luật 6 (nội dung bài gốc lên cloud cho vai ops) — Hỏi-5.

## 6. Đặc tả UX

Bỏ (dòng `descope` trong sổ): DN4 không thêm màn hay khối mới — hai trang Ops có sẵn chạy y nguyên trên dữ liệu cloud; ô chỉ máy thu
giữ nhãn có sẵn. Bằng chứng nhìn: E6 chụp trang trên lược đồ giống cloud.
