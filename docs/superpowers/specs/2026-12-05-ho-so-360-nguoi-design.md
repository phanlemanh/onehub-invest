# NG2 ho-so-360-nguoi — thiết kế

Hàng NG2, đợt `danh-ba-moi-gioi-2811`, mốc MSB (15/12). Đường găng NG0 → NG1 → (**NG2** ∥ NG3) → NG7. Căn cứ: ô cơ hội
`_acceptance/ho-so-360-nguoi/opportunity.md` (Mạnh «build» 05/12), câu giao của hàng NG2 trong `docs/plan/lo-trinh.json`,
trang đợt `danh-ba-moi-gioi-2811` của kho tri thức, đề xuất `research-local/danh-ba-moi-gioi-2811/DE-XUAT.md` §4.2 và
`COMPONENT-PLAN.md` §3–4, thiết kế NG1 `docs/superpowers/specs/2026-12-01-tong-hop-theo-nguoi-design.md` (nhánh
`feat/tong-hop-theo-nguoi`, hợp đồng đã duyệt 01/12).

## Việc

Trang `/ops/people/[partyKey]` hôm nay chỉ có hai bảng: bí danh và «Tin đã đăng» mà mỗi dòng là một khoá tin (`S03:…`, băm).
Ops không biết người này rao gì, ở đâu, từ bao giờ. NG2 biến trang thành hồ sơ một người: thẻ liên hệ, hàng số, vùng hoạt
động, danh sách tin bấm được, lịch sử hoạt động, chân dung, bằng chứng. Vùng thiếu dữ liệu ghi «chưa biết». Không còn cột
khoá băm. Chỉ đọc, chỉ ở máy thu (cloud là NG5).

Thân trang tách thành `PersonBody` dùng chung (như `DealBody` của /ops/deals): NG3 đặt nó vào sheet xem nhanh của danh sách.
NG2 không dựng sheet.

## Số đếm (trước NG0)

Bảng phủ ca đầy đủ: `_acceptance/ho-so-360-nguoi/discovery/BANG-PHU-CA.md`. Đếm chỉ đọc trên DB máy thu lúc
`2026-12-04T21:13:08Z`, **trước khi NG0 (gộp người đăng và người mang số S06) vào main**. NG0 đổi mạnh các số «0 tin», «có
SĐT» của S06; phải đếm lại sau khi NG0 vào main, trước khi trình Cổng Phạm vi (phán GS 05/12).

Điều số đếm quyết định cho thiết kế:
- Vai sống nối được tin 100 % ở cả ba nguồn → danh sách tin không cần ca «không nối được».
- S03, S05: 0 tin có toạ độ; S06: 168.570 / 168.636 → bản đồ phải đi theo phường, không theo điểm (Hỏi-1).
- Người có tin mà 0 phường: S03 115 / 1.126, S06 1.060 / 39.972 → vùng hoạt động cần lời «chưa biết» thật.
- S05: 0 người từ 5 tin → câu «một môi giới bất kỳ của S05» không có ai (Hỏi-2).
- 6 người S03 đã gộp → khoá cũ cần một lối (Hỏi-3).
- Bảng NG1 (`party_activity_stats`, `party_activity_weeks`) chưa có trên máy thu → mọi ô đọc NG1 phải có trạng thái «chưa có
  số tổng hợp».

## Thiết kế

### Nguồn số (luật 10)

- **Đọc NG1:** hàng số, khoảng giá, khu chính, dự án chính, điểm tiềm năng cùng lời giải thích, biểu đồ tuần. Đọc nguyên văn
  hai bảng NG1, không tính lại. Bảng chưa có (`to_regclass` null) hay chưa có dòng của người → vùng ghi «Chưa có số tổng hợp
  — chờ lượt tổng hợp theo người (NG1)». NULL trong NG1 = «chưa biết», 0 = «không có» (luật của NG1).
- **Đọc thẳng bảng gốc, có trần:** danh sách tin của người (dòng tin, không phải chỉ số), phân rã theo phường và dự án của
  vùng hoạt động, phân rã loại nhà của chân dung, bí danh, phát biểu liên lạc, sự kiện danh bạ. Đây là danh sách và phân rã
  trên tin của MỘT người, giới hạn bởi số tin của người ấy (lớn nhất 3 người S06 quá 200 tin); không phải chỉ số toàn thị
  trường. Mọi câu đọc nằm ở `app/src/lib/ops/people-ho-so.ts`, chỉ `SELECT` (Hỏi-4 ghi đường lùi nếu Mạnh muốn đẩy phân rã
  vào NG1).

### Tám vùng của trang (bảy của đề xuất trừ «Người liên quan»)

1. **Thẻ liên hệ** — tên chính (bí danh `ten` sống mới nhất) và các tên khác; nhãn «Có thể là môi giới · suy luận»; mã nguồn
   S0x; các số đang dùng kèm căn cứ (`party_contacts.rule_id`: «trên tin», «trong bài»; số chỉ có ở bí danh: «trong danh bạ»),
   nút gọi `tel:` cho vai được xem số (luật hiện có `telHref`); tài khoản kênh chat (`chat_profile`) dạng chữ, không link;
   lần đầu, lần cuối thấy (NG1 `first_seen`, `last_seen`); điểm tiềm năng và lời giải thích dựng từ `potential_evidence`.
   Vai Người xem: giữ luật ẩn hiện có (`hienBiDanh` → «Ẩn với vai Người xem»).
2. **Hàng số** (`StatTiles`) — tin đang rao, tin mới 30 ngày, tin đã nghỉ, bán / thuê đang rao, số phường, số dự án, số tuần
   hoạt động / 13. Đọc NG1.
3. **Vùng hoạt động** — bản đồ tô phường theo số tin sống của người (Hỏi-1, khuyên) cùng bảng phường và bảng dự án xếp theo
   số tin. Tin sống không phường: một dòng «N tin chưa biết phường». Người 0 phường: vùng ghi «Chưa biết vùng hoạt động».
   Phường không có hình: bảng vẫn có dòng, bản đồ bỏ.
4. **Danh sách tin** (`reui/data-grid`) — mỗi dòng: loại (bán, thuê), loại nhà, giá, m², giá/m² (Hỏi-5), phường, dự án, trạng thái (đang
   rao, đã nghỉ), lần đầu, lần cuối thấy. Tin sống mở `/ops/deals/<offer_id>` (trang Ops đọc view `sale_offers` sống, nhận
   cả bán lẫn thuê); tin đã nghỉ không có liên kết (trang ấy trả «Không tìm thấy căn này»). Lọc trạng thái (tất cả, đang rao,
   đã nghỉ) và phân trang phía máy chủ 50 dòng qua tham số URL. Ô thiếu giá trị ghi «chưa biết». **Bỏ cột khoá tin.**
5. **Lịch sử hoạt động** — biểu đồ cột theo tuần (NG1 `party_activity_weeks`: tin mới, bán, thuê) và dòng sự kiện
   (`reui/timeline`): tin đầu tiên, gộp, tách, nghỉ (`registry_events`), bí danh mới hay nghỉ (`registry_aliases.first_seen`,
   `retired_at`).
6. **Chân dung** — bán hay thuê, khoảng giá p25–p75 theo loại (NG1), khu chính và dự án chính (NG1), phân bố loại nhà trên
   tin sống (đếm lúc đọc); loại nhà `unknown` gom thành «chưa biết». Gợi ý mở lời một câu dựng từ các số trên, ví dụ
   «Chủ yếu thuê căn hộ, 8–12 triệu, ở phường A».
7. **Bằng chứng** — bảng bí danh hiện có (giữ nguyên luật hiển thị), bảng phát biểu liên lạc (`party_contacts`: loại, căn cứ,
   lớp bằng chứng, ghi lúc, đã rút), số vai đã rút, sự kiện gộp/tách.
8. Người liên quan — ngoài phạm vi (sau gộp liên nguồn).

### Người đã gộp và khoá sai

- Khoá sai khuôn hay không có → 404 (như nay).
- Người `merged` (Hỏi-3, khuyên): trang hiện thẻ báo «Người này đã gộp vào <người cuối>» với liên kết sang người cuối, cùng
  vùng Bằng chứng của chính khoá cũ; các vùng số không dựng (số thuộc người cuối).

### Chỗ chạy

- Cloud (`VERCEL=1`) hay DB thiếu `parties`: giữ `LocalOnlyAlert`, 0 truy vấn (như nay).
- Mỗi vùng bọc `RegionError` riêng và có `Skeleton` riêng (`Suspense` từng vùng): một vùng lỗi không làm mất cả trang.

### Tệp chạm

- `app/src/app/ops/people/[partyKey]/page.tsx` — đọc `?trang`, `?tt` cho danh sách tin.
- `app/src/components/ops/people/person-*.tsx` — `person-body.tsx` (PersonBody) và một tệp mỗi vùng; `person-view.tsx` còn
  vỏ trang.
- `app/src/lib/ops/people-ho-so.ts` — câu đọc của hồ sơ; `people.ts` không đổi trừ phần `motNguoi` mà trang thôi dùng.
- `app/tests/ho-so-360-nguoi.test.tsx` — ca HS-AC-n; `app/tests/danh-ba-nguoi-tren-ops.test.tsx` — sửa ca DBN-AC-4 (dưới).
- `_acceptance/config.yaml` — khoá `executors.test.ho_so_360`, `executors.design.hs360_gate`.
- `CONTEXT.md` — nhãn mới: «Vùng hoạt động», «Chân dung», «Điểm tiềm năng».
- `.claude/skills/onehub-ui/catalog.md` — dòng `PersonBody`; chạy lại `gen-registry.mjs`.

### Ca test cũ đổi

DBN-AC-4 của hồ sơ `danh-ba-nguoi-tren-ops` (đã ký) kiểm khoá tin `S03:e1…e4` có trên trang. Câu giao NG2 đòi bỏ cột khoá
băm, nên vế đó đổi thành: bốn tin sống hiện bằng dòng tin (giá, loại) và liên kết `/ops/deals/<offer_id>`, tin của vai rút
không có. Vế «vai rút không lọt» và chiều đỏ giữ nguyên nghĩa. Ghi trong sổ (dòng S1) và Notes của hợp đồng.

<!-- <<<UX-SPEC-TEMPLATE -->
## Đặc tả UX

### 1. Luồng

- Suôn sẻ: /ops/people (bấm mã người) → hồ sơ một người → đọc thẻ liên hệ, bấm gọi → cuộn vùng hoạt động, danh sách tin →
  bấm một tin đang rao (điểm ra: /ops/deals/<offer_id>).
- Biên: người 0 tin; người 0 phường; người S05 ít tin; bảng NG1 chưa có; người đã gộp; vai Người xem.
- Lỗi & quay lại: một vùng lỗi → vùng ấy hiện lỗi và «Thử lại», các vùng khác vẫn đọc được; khoá sai → 404 có liên kết về
  Danh bạ người.

### 2. Kiểm kê màn

| Màn | MỘT việc của màn | Vào từ / ra tới |
|---|---|---|
| Hồ sơ một người | Biết người này là ai, rao gì, ở đâu, để gọi | Danh bạ người / một tin trên /ops/deals, người cuối |

### 3. Bảng trạng thái

<!-- <<<UX-STATE-TABLE -->
| Trạng thái | Màn | Hiển thị gì | Người làm gì tiếp |
|---|---|---|---|
| ST-hoso-loading | Hồ sơ | Skeleton đúng lưới từng vùng | chờ |
| ST-hoso-no-stats | Hồ sơ | Hàng số, chân dung, lịch sử ghi «Chưa có số tổng hợp — chờ lượt tổng hợp theo người (NG1)» | đọc danh sách tin, bằng chứng |
| ST-hoso-no-area | Hồ sơ | «Chưa biết vùng hoạt động» kèm số tin chưa biết phường | xem danh sách tin |
| ST-hoso-no-offers | Hồ sơ | Danh sách tin trống «Người này chưa có tin nào» | về Danh bạ người |
| ST-hoso-filter-empty | Hồ sơ | «Không có tin ở trạng thái này» | «Xem tất cả» |
| ST-hoso-merged | Hồ sơ | Thẻ «Đã gộp vào …» + liên kết người cuối, chỉ vùng Bằng chứng | sang người cuối |
| ST-hoso-viewer | Hồ sơ | Tên, số, tài khoản «Ẩn với vai Người xem»; số đếm vẫn hiện | — |
| ST-hoso-region-error | Hồ sơ | Lỗi vùng + «Thử lại» | thử lại |
| ST-hoso-cloud | Hồ sơ | «Chỉ ở máy thu» | mở Ops trên máy thu |
<!-- UX-STATE-TABLE>>> -->

### 4. Hành vi

- Hai cột từ 1024 px (chính: vùng hoạt động, danh sách tin, lịch sử; phụ: liên hệ, chân dung, bằng chứng); dưới 1024 px một
  cột theo thứ tự liên hệ trước.
- Lọc trạng thái và trang của danh sách tin đi qua URL (`?tt=`, `?trang=`); trang ngoài khoảng về trang 1.
- 390 px không cuộn ngang trang; bảng cuộn trong khung của nó.

### 5. Xuất xứ component

| Component | Nấc (dùng / ghép / mở rộng / tạo) | Vì sao (1 dòng) |
|---|---|---|
| PageHeader, StatTiles | dùng | khuôn đầu trang Ops |
| reui/frame, reui/data-grid, reui/timeline, reui/badge | dùng | họ Frame của Ops, đã cài |
| bản đồ tô phường | ghép | ChoroplethMap của finder với dữ liệu một người |
| biểu đồ tuần | ghép | khuôn chart của /ops/data-flow (palette chung) |
| PersonBody | tạo | thân dùng chung cho trang và sheet NG3, như DealBody |

### 6. Khuôn IA đã chọn + căn cứ

Khuôn IA: danh-sách-chi-tiết (master-detail)
Căn cứ: trang chi tiết của danh sách Danh bạ người, cùng khuôn Record detail của /ops/deals/[offerId] (routes.md); một khuôn
khả dĩ nên không tra mẫu.

### 7. Thẻ việc

| Trường | Giá trị |
|---|---|
| Ai dùng | Vận hành (Ops) chuẩn bị gọi mời môi giới |
| Việc chính | Biết người này rao gì, ở đâu, liên hệ bằng gì trước khi gọi |
| Tần suất | mỗi ngày nhiều lần |
| Số bản ghi | một |
| Thiết bị | máy tính |
<!-- UX-SPEC-TEMPLATE>>> -->

## Hỏi (chỉ người có — trình ở Cổng Phạm vi)

Thiết kế viết theo khuyến nghị. Mỗi câu ghi phần đổi nếu Mạnh chọn khác. Số đếm trước NG0, đếm lại trước khi trình.

- **Hỏi-1** Bản đồ vùng hoạt động: **khuyên tô phường theo số tin cho cả ba nguồn**. Căn cứ: S03 0 / 10.994 tin sống có toạ độ,
  S05 0 / 30, S06 168.570 / 168.636; 335 / 339 phường đang dùng có hình. Lối khác: điểm tin cho S06, S03 và S05 chỉ có bảng
  phường — S03 là nguồn lõi mà không có bản đồ. Nếu chọn lối khác: vùng hoạt động dùng `ListingsMap` cho S06 (thêm một khuôn
  bản đồ), AC-3 thêm vế điểm tin, S03 và S05 bỏ bản đồ.
- **Hỏi-2** Lời ngưỡng «một môi giới bất kỳ của S03, S05, S06» của ô cơ hội: S05 có 24 người có tin sống, người nhiều nhất 3
  tin, 0 người từ 5 tin (đếm `2026-12-05T03:58:40Z`). **Đề nghị thay lời cho S05: «người nhiều tin nhất của S05»**; S03, S06
  giữ «môi giới». Lối khác: giữ lời — S05 không có ai để mở, ngưỡng ấy thành chưa đạt ở Cổng Giá trị. Hợp đồng không tự đổi lời
  trước cổng; AC-9 đo S05 theo lời Mạnh chốt.
- **Hỏi-3** Người đã gộp (6 người S03 hôm nay; khoảng 13,7 nghìn sau NG0): **khuyên hiện thẻ «Đã gộp vào …» + liên kết, giữ
  vùng Bằng chứng của khoá cũ** để xem vết gộp khi cần tách lại (HD13). Lối khác: chuyển thẳng sang người cuối. Nếu chọn lối
  khác: trang trả chuyển hướng 308, vùng Bằng chứng của khoá cũ không còn chỗ xem, AC-7 đổi vế người đã gộp.
- **Hỏi-5** Cột thêm: **khuyên thêm giá/m² vào danh sách tin** (tính từ giá và m² của dòng), hoãn hạng giá, ảnh, số lần đăng
  lại, tỉ lệ đăng lại, số phòng ngủ. Lối khác: thêm đủ các cột của đề xuất §4.2 — nối `offer_price_rank`, `media`, thêm khoảng
  hai ngày máy.

## Đã phán (không trình)

- Hỏi-4 (GS phán 05/12): phân rã phường, dự án, loại nhà đếm bằng một câu SQL phía máy chủ trong `app/src/lib/ops`, chỉ trên tin
  của người đang mở; không mở lại NG1. Đo S1: 133 ms trên người nhiều vai nhất (9.161 vai), câu quét song song
  `sale_offer_records` vì nối theo biểu thức `source || ':' || originating_system_key`. E14 giữ ngưỡng 1.000 ms; vượt thì dừng,
  báo GS xét bảng ở NG1.

## Ngoài phạm vi

- Zalo trên hồ sơ (NG4); người liên quan, gộp liên nguồn; sheet xem nhanh trên danh sách (NG3); quy trình mời, nhật ký cuộc
  gọi (NG7); bản cloud (NG5).
- Cột hạng giá, ảnh, số lần đăng lại trong danh sách tin; tỉ lệ đăng lại trên hàng số; số phòng ngủ trong chân dung (Hỏi-5).
- Cài block mới `@reui/solution-crm-5` (MCP ReUI từ chối khoá lúc soạn, 05/12): dòng sự kiện dùng `reui/timeline` đã cài.
