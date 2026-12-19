# NG3 danh-sach-moi-gioi — thiết kế

Hàng NG3, đợt `danh-ba-moi-gioi-2811`, mốc MSB (15/12). Đường găng NG0 → NG1 → (NG2 ∥ **NG3**) → NG7. Căn cứ: ô cơ hội
`_acceptance/danh-sach-moi-gioi/opportunity.md` (Mạnh «build» 05/12), câu giao của hàng NG3 trong `docs/plan/lo-trinh.json`,
trang đợt `danh-ba-moi-gioi-2811` của kho tri thức, đề xuất `research-local/danh-ba-moi-gioi-2811/DE-XUAT.md` §4.1, §8 và
`COMPONENT-PLAN.md` §3–4, thiết kế NG1 `docs/superpowers/specs/2026-12-01-tong-hop-theo-nguoi-design.md` (nhánh
`feat/tong-hop-theo-nguoi`), thiết kế NG2 `docs/superpowers/specs/2026-12-05-ho-so-360-nguoi-design.md` (nhánh
`feat/ho-so-360-nguoi`).

## Việc

`/ops/people` hôm nay là một bảng người xếp theo số tin (vai Vận hành: người có số lên trước), lọc được nguồn và chữ tìm. Ops
chuẩn bị đợt mời không lọc được theo khu, dự án, hoạt động hay loại liên hệ, và không biết ai gọi được. NG3 thêm: hàng số với
ô «Sẵn sàng gọi» tách hai mức số (xác minh, suy ra), bộ lọc khu, dự án, hoạt động, liên hệ, «chỉ môi giới», ẩn người 0 tin,
thứ tự theo điểm tiềm năng, và sheet xem nhanh một người (thân `PersonBody` của NG2). Chỉ đọc, chỉ ở máy thu (cloud là NG5).

## Số đếm (trước NG0)

Bảng phủ ca đầy đủ: `_acceptance/danh-sach-moi-gioi/discovery/BANG-PHU-CA.md`. Đếm chỉ đọc trên DB máy thu sau mốc
`2026-12-04T21:13:08Z`, **trước khi NG0 vào main**. NG0 gộp người đăng với người mang số S06, nên ô «Sẵn sàng gọi · số xác
minh» (hôm nay 2, cả hai ở S03; S06 0) và số người 0 tin (14.477) đổi mạnh. Phải đếm lại sau khi NG0 vào main, trước khi trình
Cổng Phạm vi (phán GS 05/12).

Điều số đếm quyết định cho thiết kế:
- Mức số suy ra là lực chính: 5.737 môi giới (S03 340, S06 5.397); mức xác minh hôm nay 2 → ô phải tách hai mức, không gộp.
- 10.733 người S06 có tin ở nhiều phường → lọc theo khu chính và lọc theo mọi phường có tin cho hai danh sách khác nhau (Hỏi-1).
- Người có tin mà khu chính không phải phường: S03 123, S05 13, S06 1.060 → lọc khu cần lời «chưa biết khu» thật.
- S05: 0 môi giới, 0 người có tin mới 30 ngày (Hỏi-4).
- Bảng NG1 chưa có trên máy thu → mọi phần đọc NG1 phải có trạng thái «chưa có số tổng hợp».
- Câu lọc «mọi phường có tin sống» trên phường nhiều tin nhất (8.026 tin sống, 1.086 người): 108 ms lần đầu, 29 ms lần hai
  (đo chỉ đọc lúc `2026-12-05T04:06:52Z`).

## Thiết kế

### Định nghĩa (đọc NG1, không tính lại)

- **Tin sống** = `n_offers_active + n_offers_unknown` của NG1 (`retired_at IS NULL`, cùng nghĩa với NG2).
- **Môi giới** = người cuối có từ 5 tin sống (ngưỡng `NGUONG_MOI_GIOI` hiện có, Hỏi-1 của DBN 30/10). Nhãn vẫn là suy luận.
- **Sẵn sàng gọi** = môi giới có `contact_level` là `xac_minh` hoặc `suy_ra` (Hỏi-5). Hai ô: «Sẵn sàng gọi · số xác minh» và
  «Sẵn sàng gọi · số suy ra».
- **Chưa có số** = `contact_level = 'khong'`. Không phải cờ «không liên hệ» của NG7 (người từ chối được gọi); hai nhãn khác nhau.
- **Đang hoạt động** = `n_offers_new_30d ≥ 1` (Hỏi-3).
- **Người 0 tin** = tin sống + tin nghỉ = 0 trong NG1.
- **Chưa biết khu** = người có tin sống mà không tin sống nào có phường (tin chỉ mang mã thị trường cũng tính là không phường).
  Số trong Coverage (S03 123, S05 13, S06 1.060) đếm theo khu chính; đếm lại theo định nghĩa này cùng lượt đếm sau NG0.
- **Người cuối chưa có dòng NG1** (nạp sau lượt tổng hợp): không bị ẩn như người 0 tin; hàng hiện với các ô NG1 «chưa biết»,
  không vào ô nào của hàng số, đứng cuối thứ tự điểm.

### Nguồn số (luật 10)

- **Đọc NG1:** hàng số, bộ lọc hoạt động và liên hệ, «chỉ môi giới», ẩn người 0 tin, khu chính, dự án chính, cột số tin, điểm
  tiềm năng và lời giải thích (`potential_evidence`). Đọc nguyên văn `party_activity_stats`.
- **Lọc khu, dự án theo mọi phường, mọi dự án có tin sống** (Hỏi-1, Hỏi-2): một câu `EXISTS` trên tin sống của người, trong
  `app/src/lib/ops/people-loc.ts`. Đây là bộ lọc, không phải chỉ số; câu đo được (E10 giữ trần).
- **Thứ tự khi lọc khu hay dự án** (Hỏi-6): điểm tiềm năng × tỉ lệ tin sống của người nằm trong khu (dự án) đã lọc, tính trong
  cùng câu đọc. Không lọc khu, dự án: xếp theo điểm tiềm năng.
- Bảng NG1 chưa có (`to_regclass` null): trang giữ danh sách như hôm nay (lọc nguồn, tìm, xếp như cũ) và hiện một Alert «Chưa có
  số tổng hợp — lọc khu, dự án, hoạt động, liên hệ và điểm chờ lượt tổng hợp theo người (NG1)»; bộ lọc mới và hàng số mới không
  dựng.

### Vùng của trang

1. **Đầu trang** (`PageHeader`) — giữ tiêu đề «Danh bạ người».
2. **Hàng số** (`StatTiles`), cả năm ô đếm trên **môi giới** của tập đang lọc (trừ chính lọc liên hệ và «hiện cả người 0 tin»,
   vì môi giới luôn có tin): môi giới · môi giới đang hoạt động · Sẵn sàng gọi · số xác minh · Sẵn sàng gọi · số suy ra · môi
   giới chưa có số. Ô «có Zalo» thuộc NG4.
3. **Bộ lọc** (`reui/filters`, khuôn chip của /ops/deals): nguồn S0x; khu (thị trường → phường, kèm mục «chưa biết khu»); dự án;
   hoạt động (đang hoạt động); liên hệ (số xác minh, số suy ra, chưa có số); «chỉ môi giới»; «hiện cả người 0 tin» (mặc định
   tắt, tức ẩn người 0 tin); ô tìm giữ như cũ (chỉ vai Vận hành trở lên). Lọc đi qua URL: `?source=`, `?q=`, `?area=`,
   `?project=`, `?activity=active`, `?contact=verified|inferred|none`, `?brokers=1`, `?empty=show`, `?page=`; giá trị lạ bỏ lọc.
4. **Bảng người** (`reui/data-grid`): tên chính (bấm mở sheet), số chính kèm nhãn «số xác minh» hay «số suy ra», nguồn, khu chính,
   dự án chính, tin sống, tin mới 30 ngày, lần cuối thấy, điểm tiềm năng (lời giải thích ở Tooltip). 100 người mỗi trang, phân
   trang phía máy chủ (như nay).
5. **Sheet xem nhanh** (`ui/sheet` + `PersonBody` của NG2), khuôn `DealSheet` của /ops/deals: đầu ghim tên, thân cuộn, chân có
   «Mở hồ sơ» sang `/ops/people/[partyKey]`; `j`/`k` sang người kế. Cần NG2 vào main trước S3 của NG3 (dưới, «Phụ thuộc»).

### Vai người xem

Giữ luật `uuTienSo` (người-xem không được suy ra ai có số từ thứ tự): vai Người xem không có lọc liên hệ, không thấy cột điểm
tiềm năng (điểm có thành phần liên hệ) và không thấy nhãn mức liên hệ ở hàng («số xác minh», «số suy ra», «chưa có số»); thứ tự
là tin sống giảm dần; ô tìm và `?q=` bị bỏ như nay, trên cả đường có NG1. Hàng số của vai Người xem đếm trên toàn danh bạ,
không theo lọc, để lọc hẹp tới một người không cho suy ra người ấy có số. Tên, số, tài khoản «Ẩn với vai Người xem» như nay.
Khách và user không thấy trang.

### Chỗ chạy

- Cloud (`VERCEL=1`) hay DB thiếu `parties`: giữ `LocalOnlyAlert`, 0 truy vấn (như nay).
- Hàng số, bảng, sheet bọc `RegionError` riêng, `Skeleton` đúng lưới; `PersonBody` ném lỗi thì sheet hiện «Thử lại», bảng giữ.

### Tính lúc mở trang (GS phán 05/12: lối a)

Lọc khu, dự án, tỉ lệ tin trong khu để xếp, và năm ô đếm theo tập lọc tính bằng câu SQL phía máy chủ trong
`app/src/lib/ops/people-loc.ts` lúc mở trang, không tính sẵn ở pipeline. Lẽ (GS phán 05/12): tập lọc khu × dự án là tổ hợp tuỳ
ý, không tính sẵn hết được; số gốc đọc từ bảng NG1 tính sẵn ở pipeline nên giữ luật 10; cùng kiểu Hỏi-4 của NG2. Ba điều kiện:

1. Mọi phép tính nằm trong SQL ở máy chủ; component không cộng, chia hay xếp lại (E1, E5 có chiều đỏ cho component tự tính).
2. Công thức «Điểm theo khu» (điểm tiềm năng × tỉ lệ tin sống trong phạm vi đã lọc) viết đúng một chỗ, hằng SQL
   `XEP_DIEM_THEO_KHU` trong `people-loc.ts`; nhãn «Xếp theo điểm theo khu» cạnh tiêu đề bảng khi lọc khu hay dự án, thuật ngữ
   «Điểm theo khu» thêm vào `CONTEXT.md`; E9 đối chiếu năm ô và thứ tự bằng câu đếm độc lập trên bản chép trọn DB máy thu.
3. E14 giữ trần 1.000 ms trên bản chép trọn DB máy thu. Known limits: câu nào đo thật vượt 500 ms thì mở hàng tính sẵn bảng người
   × khu ở pipeline, không nâng trần.

### Phụ thuộc

- NG1 (`party_activity_stats`) phải vào main và lượt tổng hợp đã chạy trên máy thu thì AC-9 mới đo được.
- NG2 (`PersonBody`) phải vào main trước khi NG3 viết sheet. Nếu NG2 chưa vào main lúc NG3 tới S3, việc xếp thứ tự là của GS;
  thiết kế không dựng bản sheet tạm.

### Tệp chạm

- `app/src/app/ops/people/page.tsx` — đọc tham số lọc mới.
- `app/src/components/ops/people/people-*.tsx` — `people-stats.tsx` (hàng số), `people-filters.tsx` (thay `people-filter.tsx`),
  `people-sheet.tsx`; `people-table.tsx`, `people-view.tsx`, `people-content.tsx` sửa.
- `app/src/lib/ops/people-loc.ts` — câu đọc NG1, lọc, xếp; `people.ts` giữ `danhSachNguoi` cho đường «chưa có số tổng hợp».
- `app/tests/danh-sach-moi-gioi.test.tsx` — ca DSM-AC-n.
- `_acceptance/config.yaml` — khoá `executors.test.ds_moi_gioi`, `executors.script.dsm_that`, `executors.design.dsm_gate`.
- `CONTEXT.md` — nhãn mới «Sẵn sàng gọi», «Số xác minh», «Số suy ra», «Chưa có số», «Đang hoạt động», «Điểm theo khu». NG2 thêm «Điểm tiềm năng»;
  nhánh gộp sau lấy dòng của nhánh trước.

### Ca test cũ

Không đổi nghĩa ca nào: đường «chưa có số tổng hợp» giữ nguyên hành vi hôm nay, và lược đồ tạm của bộ `danh_ba_ops` không có
bảng NG1, nên DBN-AC-1…9, CTV-AC-1…3, SHS-AC-1…11 chạy nguyên văn (E13). `danhSachNguoi` giữ chữ ký, tham số mới là tuỳ chọn.

<!-- <<<UX-SPEC-TEMPLATE -->
## Đặc tả UX

### 1. Luồng

- Suôn sẻ: /ops/people → chọn khu (phường) và «Sẵn sàng gọi · số xác minh» → đọc danh sách xếp theo điểm → bấm một người →
  sheet hồ sơ → bấm số để gọi, hoặc «Mở hồ sơ» (điểm ra: /ops/people/[partyKey]).
- Biên: lọc không khớp; khu không có môi giới; S05 (không ai đang hoạt động); bảng NG1 chưa có; vai Người xem; người không khu.
- Lỗi & quay lại: một vùng lỗi → vùng ấy hiện lỗi và «Thử lại», vùng khác vẫn dùng được; tham số lạ → bỏ lọc ấy.

### 2. Kiểm kê màn

| Màn | MỘT việc của màn | Vào từ / ra tới |
|---|---|---|
| Danh bạ người | Chọn ai để gọi trong đợt mời | thanh bên Ops / sheet một người, hồ sơ một người |

### 3. Bảng trạng thái

<!-- <<<UX-STATE-TABLE -->
| Trạng thái | Màn | Hiển thị gì | Người làm gì tiếp |
|---|---|---|---|
| ST-dsm-loading | Danh bạ người | Skeleton đúng lưới hàng số và bảng | chờ |
| ST-dsm-no-stats | Danh bạ người | Alert «Chưa có số tổng hợp …», danh sách như hôm nay | dùng lọc nguồn, tìm |
| ST-dsm-empty-book | Danh bạ người | «Danh bạ người chưa có ai» kèm lệnh dựng | chạy lệnh dựng |
| ST-dsm-filter-empty | Danh bạ người | «Không có người khớp bộ lọc» | «Xoá lọc» |
| ST-dsm-no-area | Danh bạ người | mục lọc «Chưa biết khu (N người)» | chọn mục ấy hay bỏ lọc khu |
| ST-dsm-viewer | Danh bạ người | không lọc liên hệ, không cột điểm, không nhãn mức liên hệ, hàng số toàn danh bạ, tên và số «Ẩn với vai Người xem» | — |
| ST-dsm-region-error | Danh bạ người | lỗi vùng + «Thử lại» | thử lại |
| ST-dsm-cloud | Danh bạ người | «Chỉ ở máy thu» | mở Ops trên máy thu |
| ST-dsm-sheet | Danh bạ người | sheet một người (PersonBody), `j`/`k` sang người kế | gọi, «Mở hồ sơ» |
| ST-dsm-sheet-error | Danh bạ người | sheet hiện lỗi + «Thử lại», bảng còn nguyên | thử lại, đóng sheet |
| ST-dsm-no-row | Danh bạ người | hàng người chưa có dòng NG1: ô NG1 «chưa biết», đứng cuối | mở hồ sơ |
<!-- UX-STATE-TABLE>>> -->

### 4. Hành vi

- Lọc và trang đi qua URL; đổi lọc về trang 1; trang ngoài khoảng về trang 1.
- Hàng số đếm trên tập đang lọc (trừ lọc liên hệ), để chọn khu thì thấy số gọi được của khu ấy.
- 390 px không cuộn ngang trang; bảng cuộn trong khung; sheet chiếm trọn chiều ngang dưới 640 px.

### 5. Xuất xứ component

| Component | Nấc (dùng / ghép / mở rộng / tạo) | Vì sao (1 dòng) |
|---|---|---|
| PageHeader, StatTiles | dùng | khuôn đầu trang Ops |
| reui/frame, reui/data-grid, reui/filters, reui/badge | dùng | họ Frame + data-grid + filters của /ops/deals, /ops/registry |
| sheet xem nhanh | ghép | ui/sheet + PersonBody theo khuôn DealSheet |
| PersonBody | dùng | NG2 tạo |

### 6. Khuôn IA đã chọn + căn cứ

Khuôn IA: danh-sách-chi-tiết (master-detail)
Căn cứ: `routes.md` ghi /ops/people là Table-backed management; bấm hàng mở sheet, ngoài danh sách thì sang trang, như /ops/deals
(`COMPONENT-PLAN.md` §1); một khuôn khả dĩ nên không tra mẫu.

### 7. Thẻ việc

| Trường | Giá trị |
|---|---|
| Ai dùng | Vận hành (Ops) chuẩn bị đợt mời môi giới |
| Việc chính | Lọc theo khu, dự án và chọn người gọi được trước |
| Tần suất | mỗi ngày |
| Số bản ghi | hàng chục nghìn người, 100 mỗi trang |
| Thiết bị | máy tính |
<!-- UX-SPEC-TEMPLATE>>> -->

## Hỏi (chỉ người có — trình ở Cổng Phạm vi)

Thiết kế viết theo khuyến nghị. Mỗi câu ghi phần đổi nếu Mạnh chọn khác. Số đếm trước NG0, đếm lại trước khi trình.

- **Hỏi-1** Lọc khu: **khuyên lọc theo mọi phường người đó có tin sống**; khu chính dùng để hiện và xếp. Căn cứ: mục 66 câu 2
  «khu và dự án là bộ lọc»; 10.733 người S06 có tin ở nhiều phường; câu lọc đo 29–108 ms. Lối khác: chỉ theo khu chính (một
  người một phường, đọc thẳng NG1). Nếu chọn lối khác: bỏ câu `EXISTS`, người rao ở phường X mà khu chính ở phường Y không hiện
  khi lọc X; AC-3 đổi vế.
- **Hỏi-2** Lọc dự án: cùng câu như Hỏi-1. Căn cứ: dự án có môi giới S06 281, S03 7. Lối khác và phần đổi như Hỏi-1.
- **Hỏi-3** «Đang hoạt động»: **khuyên có tin mới trong 30 ngày**, khớp thành phần điểm của NG1. Căn cứ: môi giới có tin mới 30
  ngày S03 400 / 410, S06 5.960 / 6.467. Lối khác: từ 4 tuần hoạt động trong 13 tuần (S03 293, S06 4.224 người). Nếu chọn lối
  khác: đọc `active_weeks_13 ≥ 4`, AC-4 đổi vế.
- **Hỏi-4** S05 hôm nay không có môi giới và không ai có tin mới 30 ngày: **khuyên giữ S05 trong lọc nguồn, danh sách rỗng có lời
  «S05 chưa có ai khớp»**. Lối khác: bỏ S05 khỏi lọc nguồn tới khi có tin mới. Nếu chọn lối khác: lọc nguồn đọc nguồn có người
  khớp, AC-7 đổi vế.
- **Hỏi-5** Định nghĩa «Sẵn sàng gọi»: **khuyên môi giới (từ 5 tin sống) có số xác minh hay số suy ra**, hai ô tách mức; thước
  của hàng («từ 2 lên số đo sau NG0») là ô mức xác minh. Hôm nay mức suy ra đã 5.737. Lối khác: thêm điều kiện «đang hoạt động»
  (chưa đếm tách; đếm cùng lượt đếm lại sau NG0). Nếu chọn lối khác: ô đọc thêm
  `n_offers_new_30d ≥ 1`, AC-2 đổi vế.
- **Hỏi-6** Thứ tự khi lọc khu hay dự án: **khuyên điểm tiềm năng × tỉ lệ tin sống của người nằm trong phạm vi đã lọc** — trọng
  số «độ trùng khu đội đang cần» mà NG1 để NG3 nhân lúc lọc. Phạm vi: lọc phường → tin sống ở phường ấy; lọc thị trường → tin
  sống ở các phường của thị trường; lọc dự án → tin sống thuộc dự án; lọc khu cùng dự án → tin sống thoả cả hai (một tỉ lệ, không
  nhân hai lần); «chưa biết khu» → chỉ theo điểm. Lối khác: chỉ theo điểm tiềm năng. Nếu chọn lối khác: bỏ thừa số, người rao
  1/50 tin ở khu lọc đứng ngang người rao trọn ở đó; AC-5 đổi vế.
- **Hỏi-7** Người 0 tin: **khuyên ẩn mặc định, bật lại bằng «hiện cả người 0 tin»**. Căn cứ: 14.477 người 0 tin (S03 727, S05 13,
  S06 13.737), hơn một phần ba danh bạ, không ai gọi được để mời. Câu giao chỉ đòi «ẩn được». Lối khác: hiện mặc định, có nút ẩn.
  Nếu chọn lối khác: mặc định đổi chiều, AC-2 đổi vế.

## Ngoài phạm vi

- Ô và lọc «có Zalo» (NG4); quy trình mời, cờ «không liên hệ», xuất danh sách, chọn hàng loạt (NG7, NG6); bản cloud (NG5).
- Lọc loại giao dịch, loại nhà, khoảng giá, số tin 20+ / 100+, hoạt động 7 / 14 ngày của đề xuất §4.1: câu giao NG3 chỉ nêu khu,
  dự án, hoạt động, loại liên hệ.
- Sparkline nhịp tin theo tuần trong hàng.
- Cài block `@reui/solution-crm-3` (MCP ReUI từ chối khoá lúc soạn, 05/12): ghép từ `reui/data-grid`, `reui/filters`, `ui/sheet`
  đã cài.
