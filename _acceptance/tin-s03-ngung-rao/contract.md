---
schema_version: 1
feature: Tin S03 im quá 21 ngày thì ngừng rao và rời hạng giá, Căn giá tốt, Invest; đăng lại thì tự về
slug: tin-s03-ngung-rao
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [cli, api, ui]
status: approved
approved_by: Mạnh
approved_at: 2027-01-02
design_doc: docs/superpowers/specs/2026-12-30-tin-s03-ngung-rao-design.md
---

# Acceptance Contract: tin-s03-ngung-rao

## Context

Mạnh duyệt luật «không thấy lại quá 21 ngày thì ngừng rao» ngày 09/11 (V6, migration 085). Luật chưa áp, và các câu chấm hạng giá
cùng các trang không đọc trạng thái chào, nên tin S03 đăng từ nhiều tuần trước vẫn đứng trong Căn giá tốt và kéo trung vị giá.
Vòng này áp luật cho riêng S03, trừ những ngày kênh S03 đứt, rồi bỏ tin ngừng rao khỏi hạng giá, Căn giá tốt và danh sách tin.
S06 và S05 để ngoài: nhiều mục quét S06 còn dở nên không thấy lại chưa phải đã gỡ.

Số chạy thử trên bản chép kho lúc 13:27 ngày 30/12 (giờ VN), DB dùng một lần ở M5, `probes/do.mjs`:

- 23.847 tin S03 đang rao; 12.661 tin thành ngừng rao, còn 11.186. Không trừ kênh đứt thì có 13.331 tin im quá 21 ngày, trừ thì còn 12.748;
  87 tin trong số đó vẫn đang rao vì có bằng chứng mới hơn.
- Danh sách tin Invest, phần S03: thuê 3.073 → 2.413, bán 3.093 → 2.388. «Chỉ căn giá tốt» trên Invest, phần S03: thuê 534 → 426, bán 553 → 374.
- Căn giá tốt ở Ops, phần S03: thuê 1.801 → 992, bán 725 → 378.
- API tin rao không giới hạn ngày: 23.847 → 11.186 tin S03. Số tin theo toà ở API tra căn: 7.259 → 2.959 tin, 153 → 138 toà.
- Cả 12.661 tin ngừng rao có ngày thấy cuối bằng ngày bài mới nhất của chính nó.
- Lùi: 23.847 tin về đang rao, 0 tin ngừng rao. 5 tin trong số ấy vừa vào kho lúc chép, chưa qua bước trạng thái nên trước đó là «chưa rõ».
- Ẩn oan: 12.893 tin từng im quá 21 ngày kể từ 18/10, 162 tin đăng lại (1,3%). Chỉ tính lần im đã theo dõi thêm đủ
  21 ngày: 103 trên 6.522 lần (1,6%). Bài đăng lại mà máy tách thành tin mới không đếm được.

Source input: lời giao của giám sát sáng 30/12; luật gốc `_acceptance/tin-ngung-rao-khong-thay-lai/contract.md`.

## Criteria

«Tin ngừng rao» trong hồ sơ này là tin S03 còn trong kho mà trạng thái chào là `withdrawn`. Trước khi áp có 0 tin như vậy ở mọi nguồn, nên mọi
tin ngừng rao đều do luật 21 ngày.

- AC-1: Given DB đã áp 085 và 192, When chạy bước trạng thái chào, Then chỉ tin S03 im quá 21 ngày thành ngừng rao, đúng 21 ngày thì
  còn đang rao; không tin S05 hay S06 nào nhận phát biểu của luật hay đổi trạng thái.
- AC-2: Given kênh S03 đứt (hai bài liền nhau của cả nguồn cách nhau từ 6 giờ), When tính ngày im của một tin, Then thời gian đứt nằm
  trong quãng im bị trừ: tin im 25 ngày mà kênh đứt 5 ngày thì còn đang rao, tin im 27 ngày với cùng quãng đứt thì ngừng rao.
- AC-3: Given tin đang ngừng rao, When người bán đăng lại, Then danh sách tin Invest và API hiện nó ngay
  khi bài vào kho; lượt trạng thái kế đưa nó
  về đang rao và lượt chấm hạng kế cho nó hạng trở lại, không ai phải bấm gì.
- AC-4: Given tin ngừng rao, When chấm hạng giá (cấp phường, dự án, phân khu, toà, khoảng giá suy ra), Then tin mang lý do
  `ngung-rao`, không có hạng, không có nhãn và không góp giá vào trung vị nhóm nào; tin còn rao có hạng đúng bằng hạng chấm trên một
  kho đã bỏ hẳn tin ngừng rao mà giữ nguyên bảng dải diện tích. Dải diện tích theo dự án không đổi, vì diện tích là của căn.
- AC-5: Given hạng đã chấm lại, When mở Căn giá tốt ở Ops, ở Invest và qua hai API, Then không nơi nào trả một tin ngừng rao, và tổng
  trên màn bằng số dòng đếm riêng từ kho. (cross-layer)
- AC-6: Given tin ngừng rao, When xem danh sách tin, trang một tin, tin tương tự, lấy số điện thoại trên Invest hoặc gọi API tin rao,
  Then tin không hiện và không trả số; DB chưa có bảng hạng thì mọi trang chạy như trước. (cross-layer)
- AC-7: Given một tin ngừng rao, When mở nó ở Ops, Then lý do không chấm hạng ghi «Ngừng rao — quá 21 ngày không thấy đăng lại»;
  `CONTEXT.md` mục «Trạng thái chào» và «Ngừng rao» nói luật chỉ áp S03 và trừ ngày kênh đứt. (cross-layer)
- AC-8: Given kho trước khi áp, When chạy bước trạng thái chào hai lần liền, Then không dòng tin nào mất, tên và số người bán không
  đổi, lần hai không ghi thêm và không thu hồi phát biểu nào.
- AC-9: Given số đã đổi ở máy thu, When lượt đẩy cloud chạy, Then không cần cột hay bảng mới trên Supabase, `offer_status` không rời
  máy, và không bảng nào mất quá nửa số dòng (mức khiến lượt đẩy tự dừng).
- AC-10: Given bản chép DB máy thu và hồ sơ áp, When diễn tập trọn chuỗi, Then 085 và 192 vào trong một giao dịch; số tin ngừng rao và số tin
  ở Căn giá tốt trước, sau bằng số đếm bằng câu SQL viết riêng; lệnh lùi đưa mọi tin về trạng thái và hạng như trước khi áp; lệnh kiểm sau
  so với số kỳ vọng đo tại chỗ ngay trước khi áp, lệch là đỏ, bản chép mới hơn hồ sơ mà áp đúng thì vẫn xanh. Hồ sơ có đủ lệnh áp, số chạy
  thử kèm giờ chụp, sao lưu, cách lùi, lệnh kiểm sau.
- AC-11: Given bản chép đủ cỡ vừa áp 085 và 192, chưa cập nhật thống kê bảng, When chạy trọn bước trạng thái chào bằng đúng lệnh của tác vụ mỗi
  giờ, Then cả bước, tính cả câu đếm cuối, xong dưới 60 giây trên M5 ở lượt ghi đầu, lượt hai và lượt lùi. Không sửa câu đếm cuối thì tác vụ
  mỗi giờ kẹt, nên việc sửa nằm trong vòng này.
- AC-12: Given DB đã áp 085 và 192, When chạy lại bộ kiểm của V6, PL19 và độ trễ ngừng rao, Then không ca nào đỏ; chỉ các ca đòi DB chưa có
  luật được bỏ qua, theo một danh sách ghi đích danh. DB chưa áp luật thì chính các ca ấy vẫn chạy, không ca nào bị bỏ qua.

## Coverage

- Trục A, diễn biến của tin: còn thấy | im tới 21 ngày | im quá 21 ngày | im qua quãng kênh đứt | đăng lại | đã cọc, đã bán.
  [CE: các chuyển của V6 và 059]
- Trục B, nguồn: S03 | S05 | S06. [CE: hàm `ngung_rao_sau_ngay` của 085]
- Trục C, nơi tin còn hiện hay còn góp số: hạng phường | dự án | phân khu, toà | khoảng giá suy ra | dải diện tích | Căn giá tốt Ops,
  Invest, API | danh sách tin, trang một tin | số tin theo toà | số tin của người bán. [CE: mọi câu đọc `sale_offers` trong
  `pipeline/sql` và mọi nơi đọc `offer_price_rank` ở `app`, `data-api`, quét 30/12]
- Trục D, vận hành: áp | chạy lại | lùi | đẩy cloud | DB chưa áp. [CE: năm thứ của hồ sơ áp, AGENTS.md]
- Core: im quá 21 ngày (AC-1) · kênh đứt (AC-2) · đăng lại (AC-3) · mọi cấp hạng (AC-4) · Căn giá tốt (AC-5) · danh sách tin (AC-6) ·
  chữ trên màn (AC-7) · không mất dữ liệu (AC-8) · đẩy cloud (AC-9) · số thật, áp, lùi (AC-10) · thời gian chạy (AC-11) · bộ kiểm cũ (AC-12).
- Tự đổi theo, không viết mã: số tin theo toà, vì số này vốn chỉ đếm tin đang rao; hồ sơ áp ghi trước, sau.
- Later: số tin đang rao của môi giới (GT24); một nhóm S03 đứt riêng khi kênh vẫn sống; tin S06; trung vị giá theo phường ở trang khu vực.
- Never: xoá tin hay che người bán vì ngừng rao.

## Out of scope

- S06 và S05: giữ nguyên trạng thái cho tới khi việc quét S06 đủ mục. Vì vậy tin S06 cũ vẫn góp giá vào trung vị và vẫn có thể ở Căn giá tốt;
  vòng này chỉ làm sạch phần S03.
- Trung vị giá theo phường và tỉ suất ở trang khu vực (`500_asset_stats.sql`): vẫn tính trên mọi tin trong kho, đổi ở việc riêng.
- Đưa `offer_status` lên Supabase: không cần, vì màn đọc lý do trong bảng hạng đã có trên cloud.
- Tin đã cọc, đã bán: vòng này không đổi cách hiện.
- Ô «Tin đang rao» ở hồ sơ người bán trên Ops: vẫn cộng cả tin ngừng rao, vì luật đếm ấy còn quyết ai là môi giới. Để ở hàng riêng
  GT24 số tin đang rao của môi giới.
- Sửa migration 085. Mọi điều chỉnh nằm ở 192.

## Notes

- Hỏi-1 (người): ẩn luôn tin ngừng rao khỏi danh sách tin Invest và API tin rao, hay chỉ bỏ khỏi Căn giá tốt? Khuyên ẩn luôn.
  Mạnh trả lời 02/01/2027 (gõ ở phiên giám sát lúc 14:37:24Z): «Hỏi-1: ẩn luôn; duyệt». Lời này chỉ duyệt phạm vi, chưa phủ việc áp 085 hay 192.
- Áp luật kéo theo số tin theo toà đổi mà không viết mã, vì số này vốn chỉ đếm tin đang rao. Số ấy có ở API tra căn trên cloud.
- Mọi số trên Invest và API đổi theo lượt đồng bộ thường, không đổi ngay lúc áp.
- Hàng GT21 gom tin thuê cùng căn sửa cùng `pipeline/xep-hang-gia.mjs` và vào main trước; vòng này viết mã sau khi GT21 có sha cuối.
- Kho công khai: hồ sơ, test và phép đếm không chứa chữ bài, tên hay SĐT. Mẫu 20 tin gửi Mạnh bằng tệp riêng ngoài kho.
- Đường nền chưa chạy: xin một khe M5 trước khi viết mã.
