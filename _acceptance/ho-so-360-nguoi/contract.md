---
schema_version: 1
feature: Ops mở hồ sơ một môi giới bất kỳ và thấy thẻ liên hệ, vùng hoạt động, danh sách tin bấm được, lịch sử hoạt động, chân dung và bằng chứng
slug: ho-so-360-nguoi
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [ui]
status: draft
approved_by:
approved_at:
design_doc: docs/superpowers/specs/2026-12-05-ho-so-360-nguoi-design.md
---

# Acceptance Contract: ho-so-360-nguoi

## Context

Hàng NG2 (mốc MSB 15/12), sau NG1. Trang `/ops/people/[partyKey]` hôm nay chỉ có bảng bí danh và một bảng khoá tin băm. Vòng
này thay bằng hồ sơ một người, thân `PersonBody` dùng chung cho trang và sheet của NG3. Số tổng hợp đọc từ hai bảng NG1
(`party_activity_stats`, `party_activity_weeks`); danh sách tin và phân rã trên tin của một người đọc thẳng, có trần. Chỉ đọc,
chỉ ở máy thu. Ô đổi trên màn thật: trang một người từ 2 vùng (bí danh, khoá tin) lên 7 vùng; cột khoá tin từ có lên không.

## Criteria

### AC-1 — Thẻ liên hệ
Given một người có tên, số, tài khoản kênh chat và dòng NG1,
When vai Vận hành mở hồ sơ,
Then thẻ đầu có tên chính và tên khác, mã nguồn S0x, nhãn «Có thể là môi giới · suy luận» khi từ 5 tin sống, mỗi số đang
dùng kèm căn cứ («trên tin», «trong bài», «trong danh bạ») và liên kết gọi đúng số, tài khoản kênh chat dạng chữ không liên
kết, lần đầu và lần cuối thấy, điểm tiềm năng kèm lời giải thích dựng từ `potential_evidence`; thiếu thứ nào thì ô đó ghi
«chưa biết».

### AC-2 — Hàng số đọc NG1, thiếu thì nói ra
Given dòng NG1 của người có giá trị biết trước ở mọi cột đếm,
When mở hồ sơ,
Then mỗi ô của hàng số bằng đúng giá trị NG1 (tin đang rao, mới 30 ngày, đã nghỉ, bán, thuê, số phường, số dự án, tuần hoạt
động / 13); cột NULL ghi «chưa biết», cột 0 ghi 0; bảng NG1 vắng hay không có dòng của người thì hàng số, chân dung, biểu đồ
tuần ghi «Chưa có số tổng hợp» và trang vẫn dựng; mã của hồ sơ không tự đếm lại các số ấy.

### AC-3 — Vùng hoạt động
Given một người có tin sống ở nhiều phường, có tin không phường, có tin thuộc dự án,
When mở hồ sơ,
Then bảng phường và bảng dự án xếp theo số tin sống giảm dần, số từng dòng bằng phép đếm độc lập; tin sống không phường
thành một dòng «N tin chưa biết phường»; người 0 phường thấy «Chưa biết vùng hoạt động»; bản đồ tô đúng các phường có hình
của người, phường không hình chỉ có ở bảng; trên DB máy thu, câu phân rã của người nhiều tin nhất xong trong 1.000 ms.

### AC-4 — Danh sách tin bấm được, không khoá băm
Given một người có tin sống, tin nghỉ, một vai đã rút và hơn 50 tin,
When mở hồ sơ và đổi lọc trạng thái, đổi trang,
Then mỗi dòng có loại, loại nhà, giá, m², giá/m² (Hỏi-5), phường, dự án, trạng thái, lần đầu, lần cuối thấy (thiếu ghi «chưa
biết»; giá/m² chỉ khi có cả giá và m²); tin sống
liên kết `/ops/deals/<offer_id>`, tin nghỉ không liên kết; lọc «đang rao», «đã nghỉ» đúng tập; trang 50 dòng, trang ngoài
khoảng về 1; tin của vai đã rút không có; HTML không chứa khoá tin (`subject_key`) nào của người.

### AC-5 — Lịch sử hoạt động
Given dòng tuần NG1 và sự kiện danh bạ (gộp, tách, nghỉ, bí danh mới, bí danh nghỉ) của người,
When mở hồ sơ,
Then biểu đồ tuần có đúng các tuần và số của NG1; dòng sự kiện có tin đầu tiên và mọi sự kiện kể trên, xếp mới nhất trước,
mỗi sự kiện một dòng có ngày giờ Việt Nam.

### AC-6 — Chân dung
Given dòng NG1 có khoảng giá bán, thuê và tin sống nhiều loại nhà kể cả `unknown`,
When mở hồ sơ,
Then chân dung có tỉ lệ bán/thuê, khoảng giá p25–p75 theo loại (từ NG1), khu chính và dự án chính, phân bố loại nhà bằng phép
đếm độc lập với `unknown` gom thành «chưa biết», và một câu gợi ý mở lời dựng từ các số ấy; người chỉ bán thì không có dòng
khoảng giá thuê.

### AC-7 — Bằng chứng, người đã gộp, vai, chỗ chạy
Given người có bí danh nghỉ, phát biểu liên lạc đã rút, một người `merged`, và năm vai người dùng,
When mở hồ sơ,
Then vùng Bằng chứng có bảng bí danh (luật hiển thị cũ) và bảng phát biểu liên lạc (căn cứ, lớp bằng chứng, đã rút); khoá
người đã gộp hiện thẻ «Đã gộp vào …» có liên kết sang người cuối, chỉ kèm vùng Bằng chứng; vai Người xem không thấy giá trị
bí danh, số, tài khoản ở mọi vùng; khách và user không thấy trang; cloud và DB thiếu bảng hiện «Chỉ ở máy thu» với 0 truy
vấn; khoá sai trả 404.

### AC-8 — Trạng thái từng vùng, thân dùng chung
Given một vùng ném lỗi khi đọc, một người 0 tin, lọc không khớp,
When dựng trang và dựng riêng `PersonBody` ngoài trang,
Then vùng lỗi hiện «Thử lại» mà các vùng khác vẫn có nội dung; mỗi vùng có khung chờ riêng; người 0 tin thấy «Người này chưa có
tin nào»; lọc không khớp thấy «Không có tin ở trạng thái này» kèm «Xem tất cả»; `PersonBody` dựng ngoài trang cho cùng HTML
các vùng như trong trang.

### AC-9 — Mở người thật của ba nguồn (cross-layer)
Given bản chép DB máy thu sau NG0 và NG1,
When mở hồ sơ môi giới nhiều tin nhất của S03, của S06, người S05 theo lời ngưỡng Mạnh chốt ở Hỏi-2, và một người S06 có tin
mà 0 phường,
Then mỗi hồ sơ có đủ bảy vùng; vùng nào cột NG1 tương ứng khác NULL thì không ghi «chưa biết» hay «Chưa có số tổng hợp»; số
đang rao trên hàng số (NG1 active + unknown) bằng số dòng của danh sách lọc «đang rao»; mọi tin đang rao ở trang 1 mở được
qua bên đọc của `/ops/deals`; không khoá tin nào trong HTML; giao diện đọc được ở sáng, tối và 390 px không cuộn ngang.

## Coverage

Số đếm chỉ đọc trên DB máy thu lúc `2026-12-04T21:13:08Z`, **trước NG0**; số S05 của Hỏi-2 đếm lại lúc
`2026-12-05T03:58:40Z`, cũng trước NG0. Trước khi trình Cổng Phạm vi phải đếm lại toàn bảng sau khi NG0 vào main, ghi mốc đếm
và sha NG0 ở đây; mốc đếm sớm hơn lúc NG0 vào main thì không trình. Bảng đầy đủ: `discovery/BANG-PHU-CA.md`. Ai đọc phía sau: Ops trên trang này; NG3 đặt `PersonBody` vào sheet;
NG7 thêm nhật ký cuộc gọi vào hồ sơ.

| Trục | Giá trị (S03 · S05 · S06) | Phủ ở |
|---|---|---|
| Trạng thái người | cuối 1.853 · 37 · 53.709 · đã gộp 6 · 0 · 0 | AC-7 |
| Số tin | 0 tin 727 · 13 · 13.737 · môi giới 410 · 0 · 6.467 · trên 200 tin 5 · 0 · 3 | AC-4, AC-8, AC-9 |
| S05 riêng | người có tin sống 24 · nhiều nhất 3 tin · từ 3 tin 2 người | AC-9 (Hỏi-2) |
| Cỡ phân rã | người nhiều vai nhất 9.161 vai, câu phân rã 133 ms | AC-3 |
| Liên hệ | có tên 1.303 · 32 · 39.971 · có số 734 · 21 · 13.737 · không bí danh 1 · 0 · 0 | AC-1 |
| Số tổng hợp NG1 | có · vắng (hôm nay vắng cả ba) | AC-2, AC-6 |
| Phường | người có tin 0 phường 115 · 13 · 1.060 · một phường 946 · 10 · 28.179 · nhiều 65 · 1 · 10.733 | AC-3 |
| Toạ độ tin | 0 · 0 · 168.570 | AC-3 (bản đồ theo phường, Hỏi-1) |
| Trạng thái tin | sống 10.994 · 30 · 168.636 · nghỉ 1.837 · 28 · 0 · vai rút 6 · 0 · 0 | AC-4 |
| Loại nhà, giá | `unknown` trên vai 1.274 · 28 · 0 · thiếu giá 26 · 2 · 0 | AC-4, AC-6 |
| Lớp bằng chứng vai | fact 12.331 · 22 · 168.636 · observed 68 · 8 · 0 | AC-7 |
| Vai người xem | khách · user · viewer · ops · admin | AC-7 |
| Chỗ chạy | máy thu · cloud · DB thiếu bảng | AC-7 |
| Khổ, sắc | 1280 sáng · 1280 tối · 390 sáng | AC-9 |

Ô bỏ: người liên quan và số dùng chung (15 số, 30 người) — ngoài phạm vi, vì cần gộp liên nguồn. Zalo — NG4.

## Đường đo

- «Mở một môi giới bất kỳ của S03, S05, S06 đều thấy đủ vùng»: AC-9 (E9 trên bản chép DB máy thu, E10 nhìn thấy).
- «Vùng thiếu dữ liệu ghi “chưa biết”»: AC-2, AC-3, AC-6 (E2, E3, E6) và AC-9.
- «Không còn cột khoá băm»: AC-4 (E4, E13) và AC-9 (E9).

## Out of scope

- Zalo trên hồ sơ (NG4); người liên quan và gộp liên nguồn; sheet xem nhanh trên danh sách (NG3); quy trình mời, nhật ký cuộc
  gọi (NG7); bản cloud (NG5).
- Cột hạng giá, ảnh, số lần đăng lại trong danh sách tin; tỉ lệ đăng lại; số phòng ngủ trong chân dung (Hỏi-5).
- Thêm cột hay bảng vào NG1; đổi số của NG1.

## Notes

- Ca DBN-AC-4 của hồ sơ đã ký `danh-ba-nguoi-tren-ops` kiểm khoá tin `S03:e1…e4` có trên trang. Câu giao NG2 bỏ cột khoá băm,
  nên vế ấy đổi thành dòng tin và liên kết `/ops/deals/<offer_id>`; vế vai rút và chiều đỏ giữ nghĩa (E13 chạy lại cả bộ cũ).
- Hỏi-1, Hỏi-2, Hỏi-3, Hỏi-5 trình ở Cổng Phạm vi (design doc mục «Hỏi»); thiết kế viết theo khuyến nghị. Hỏi-2 là lời ngưỡng
  của ô cơ hội: hợp đồng không tự đổi lời trước cổng. Hỏi-4 GS phán 05/12 (sổ, E14).
- «Đang rao» trên trang = tin `retired_at IS NULL` (NG1 `n_offers_active` + `n_offers_unknown`), cùng nghĩa với lọc của danh sách.
- Bảng NG1 chưa có trên máy thu ở lúc soạn; AC-9 chỉ đo được sau khi NG0, NG1 vào main và lượt tổng hợp chạy.
