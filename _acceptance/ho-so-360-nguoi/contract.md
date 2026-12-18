---
schema_version: 1
feature: Ops mở hồ sơ một môi giới bất kỳ và thấy thẻ liên hệ, vùng hoạt động, danh sách tin bấm được, lịch sử hoạt động, chân dung và bằng chứng
slug: ho-so-360-nguoi
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [ui]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-18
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
Given một người có tên, số, tài khoản kênh chat và dòng NG1, và một người khác chỉ có số ở bí danh của khoá người mang số đã
gộp vào mình (khuôn NG0),
When vai Vận hành mở hồ sơ,
Then thẻ đầu có tên chính và tên khác, mã nguồn S0x, nhãn «Có thể là môi giới · suy luận» khi từ 5 tin sống, mỗi số đang
dùng kèm căn cứ («trên tin», «trong bài», «trong danh bạ») và liên kết gọi đúng số — số, tên, tài khoản đọc theo chuỗi gộp như
NG1 (người cuối cùng mọi khoá gộp vào người, mọi bậc), nên người thứ hai thấy số của mình với căn cứ «trong danh bạ», tài khoản kênh chat dạng chữ không liên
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
Then vùng Bằng chứng có bảng bí danh (luật hiển thị cũ, gồm cả bí danh của khoá đã gộp vào người, mỗi dòng ấy ghi khoá gộp
từ đâu) và bảng phát biểu liên lạc (căn cứ, lớp bằng chứng, đã rút); khoá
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
When mở hồ sơ môi giới nhiều tin nhất của S03, của S06, người S05 theo lời ngưỡng Mạnh chốt ở Hỏi-2, một người S06 có tin
mà 0 phường, và môi giới S06 nhiều tin nhất có NG1 `contact_level = xac_minh`,
Then mỗi hồ sơ có đủ bảy vùng; người có NG1 `xac_minh` thấy ít nhất một số trên thẻ liên hệ, không ghi «chưa biết» ở ô số; vùng nào cột NG1 tương ứng khác NULL thì không ghi «chưa biết» hay «Chưa có số tổng hợp»; số
đang rao trên hàng số (NG1 active + unknown) bằng số dòng của danh sách lọc «đang rao»; mọi tin đang rao ở trang 1 mở được
qua bên đọc của `/ops/deals`; không khoá tin nào trong HTML; giao diện đọc được ở sáng, tối và 390 px không cuộn ngang.

## Coverage

Số đếm chỉ đọc trên DB máy thu lúc `2026-12-17T22:18:46Z`, **sau NG0** (`b721caaeea4a6fd83b9a7c5a08cfa5ff8c30db0c`, PR 706, vào
main `2026-12-05T17:53:15Z`) và sau khi NG1 chạy trên máy thu (`as_of` 18/12). Bản trước NG0 (04/12) giữ ở
`discovery/BANG-PHU-CA.md` để so. Ai đọc phía sau: Ops trên trang này; NG3 đặt `PersonBody` vào sheet; NG7 thêm nhật ký cuộc
gọi vào hồ sơ.

| Trục | Giá trị (S03 · S05 · S06) | Phủ ở |
|---|---|---|
| Trạng thái người | cuối 2.191 · 37 · 47.167 · đã gộp 6 · 0 · 17.687; chuỗi nhiều bậc 0 | AC-7 |
| Số tin | 0 tin 883 · 13 · 2 · môi giới 459 · 0 · 7.370 · trên 200 tin 11 · 0 · 9 | AC-4, AC-8, AC-9 |
| S05 riêng | người có tin sống 24 · nhiều nhất 3 tin · từ 3 tin 2 người | AC-9 (Hỏi-2) |
| Cỡ phân rã | người nhiều vai nhất 12.504 vai, câu phân rã 108–113 ms | AC-3 |
| Liên hệ (theo chuỗi gộp) | có tên 1.485 · 32 · 47.164 · có số 893 · 21 · 17.689 · môi giới có số 5 · 0 · 6.752 · không bí danh 1 · 0 · 0 | AC-1, AC-9 |
| Số chỉ ở khoá đã gộp | S06 17.687 người (đọc bí danh của chính người thì còn 2) | AC-1, AC-7 |
| Số tổng hợp NG1 | có đủ dòng cho mọi người cuối · vắng (DB thiếu bảng) | AC-2, AC-6 |
| Phường | người có tin sống 0 phường 125 · 13 · 1.253 · một phường 996 · 10 · 33.488 · nhiều 63 · 1 · 12.424 | AC-3 |
| Toạ độ tin | 0 · 0 · 208.633 | AC-3 (bản đồ theo phường, Hỏi-1) |
| Trạng thái tin | sống 15.508 · 30 · 208.714 · nghỉ 1.861 · 28 · 0 · vai rút 6 · 0 · 0 | AC-4 |
| Loại nhà, giá | `unknown` trên vai 2.866 · 57 · 0 · thiếu giá 31 · 2 · 0 | AC-4, AC-6 |
| Lớp bằng chứng vai | fact 16.869 · 22 · 208.714 · observed 68 · 8 · 0 | AC-7 |
| Vai người xem | khách · user · viewer · ops · admin | AC-7 |
| Chỗ chạy | máy thu · cloud · DB thiếu bảng | AC-7 |
| Khổ, sắc | 1280 sáng · 1280 tối · 390 sáng | AC-9 |

Ô bỏ: người liên quan và số dùng chung — ngoài phạm vi, vì cần gộp liên nguồn. Zalo — NG4.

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

- Known limits — chọn ở Cổng Bằng chứng 2026-12-18:
  - Ngoài-1: Phép kiểm tự động về giờ Việt Nam trong Ops chưa quét tệp mới của hồ sơ người.
  - Ngoài-2: Một số chữ hiện trên trang hồ sơ người (như dòng «Chưa có số tổng hợp») không được bộ kiểm tra chữ cấm và chữ tiếng Anh quét tới.
  - Ngoài-3: Trang hồ sơ người dùng cách đặt tên tham số lọc và chia trang khác trang danh sách bên cạnh.
  - Ngoài-4: Nếu phần số tổng hợp bị lỗi khi đọc, thẻ liên hệ ghi «chưa biết» cho ngày thấy đầu, thấy cuối và điểm tiềm năng thay vì báo lỗi.
  - Ngoài-5: Lượt kiểm trên dữ liệu thật có thể báo đạt dù một vùng của hồ sơ đang hiện lỗi.
  - Ngoài-6: Dữ liệu thử dựng tay làm hai loại mã tin trùng nhau nên không bắt được lỗi nếu hồ sơ nối nhầm tin của người.
  - Ngoài-7: Lượt kiểm có thể vẫn đạt khi một vùng lỗi làm các vùng khác biến mất hẳn khỏi hồ sơ.
  - Ngoài-8: Việc mỗi vùng có khung chờ riêng được kiểm bằng cách đọc chữ trong mã, không bằng trang dựng thật.
  - Ngoài-9: Một số ô của hàng số (như mới 30 ngày, số dự án) chưa được kiểm đầy đủ, và hai ô có cùng giá trị nên đảo nhầm sẽ không bị bắt.
  - Ngoài-10: Lượt kiểm chưa chứng minh vai vận hành thấy đủ tên và số, nên việc ẩn số với vai Người xem có thể chưa được thử chặt.
  - Ngoài-11: Phép thử kiểm lỗi một vùng làm mất vùng khác chưa đo đúng điều đó, nên một thay đổi sau này gộp các vùng lại có thể lọt.
  - Ngoài-12: Lượt kiểm trên dữ liệu thật lấy danh sách vùng từ chính mã giao diện nên nếu một vùng bị gỡ đi, lượt kiểm vẫn báo đủ bảy vùng.
- Ca DBN-AC-4 của hồ sơ đã ký `danh-ba-nguoi-tren-ops` kiểm khoá tin `S03:e1…e4` có trên trang. Câu giao NG2 bỏ cột khoá băm,
  nên vế ấy đổi thành dòng tin và liên kết `/ops/deals/<offer_id>`; vế vai rút và chiều đỏ giữ nghĩa (E13 chạy lại cả bộ cũ).
- Hỏi-1, Hỏi-2, Hỏi-3, Hỏi-5 trình ở Cổng Phạm vi (design doc mục «Hỏi»); thiết kế viết theo khuyến nghị. Hỏi-2 là lời ngưỡng
  của ô cơ hội: hợp đồng không tự đổi lời trước cổng. Hỏi-4 GS phán 05/12 (sổ, E14).
- «Đang rao» trên trang = tin `retired_at IS NULL` (NG1 `n_offers_active` + `n_offers_unknown`), cùng nghĩa với lọc của danh sách.
- Bảng NG1 đã có trên máy thu từ lượt 18/12; AC-9 đo trên bản chép DB máy thu có cả NG0 và NG1.
- Sau NG0, số của người S06 nằm ở bí danh của khoá người mang số đã gộp vào họ. Thẻ liên hệ và bảng bí danh đọc theo chuỗi
  gộp như NG1 (`pipeline/sql/430_party_activity_stats.sql`), không chỉ bí danh của chính người.
