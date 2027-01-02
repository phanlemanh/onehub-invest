---
schema_version: 1
feature: Người vận hành soát mẫu 75 dòng rồi chấp thuận cả lô số WC hay số phòng ngủ một lần ở Hàng duyệt, rút được cả lô
slug: chap-thuan-lo-bo-sung-tin
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [ui, api, cli]
status: approved
approved_by: Mạnh
approved_at: 2027-01-02
design_doc: docs/superpowers/specs/2026-12-30-chap-thuan-lo-bo-sung-tin-design.md
---

# Acceptance Contract: chap-thuan-lo-bo-sung-tin

## Context

Máy đề xuất điền ô trống cho tin rao, người duyệt từng thẻ. Hàng này chỉ dài thêm: 651 thẻ ngày 07/11, 1.078 thẻ ngày 14/12. Mạnh đã chốt cho duyệt
theo lô với ba điều kiện (ROADMAP §3 mục 61): tách ca biên, soát mẫu 75 thẻ, rút được cả lô. Hàng này dựng đường ấy cho hai ô số, và gánh NB12 để lượt
đóng thẻ trùng của NB9 chạy được mà không bỏ mất đối chiếu chưa xét. NB3 (máy tự điền số phòng ngủ) đứng chờ hàng này.

Mục 63 (24/11) viết «Ô đầu tiên xin lên nấc là số phòng ngủ; số WC chờ sửa lời nhắc», vì model điền số WC ở 36 bài mà người ghi «không nêu». Lượt chấm bóng dùng
lời nhắc khác, đòi bài nói thẳng mới điền, nhưng chưa ai đo nó trên 36 bài ấy. Hợp đồng này vì thế chỉ mở lô số WC sau khi đo đạt (AC-2, tờ áp bước 3).

Chữ ký Cổng Bằng chứng của hồ sơ này phủ luôn việc áp lên máy thu theo `ap-may-thu.md`, đúng thứ tự: migration 195, một lượt đọc hai lần gọi model
(ước 0,3–0,4 USD, trần 1 USD, trong trần chung 20 USD mỗi ngày), nạp kết quả, rồi mới tới lượt đóng thẻ trùng của NB9.

Source input: hàng NB5, NB12 trong `docs/plan/lo-trinh.json`; ROADMAP §3 mục 61, 63.

## Criteria

- AC-1: Given lượt đọc hai lần của NB1 chạy riêng cho các thẻ có ô số WC hay số phòng ngủ, When chạy lệnh nạp kết quả, Then mỗi đề xuất có đủ hai lần đọc thành một dòng trong DB với kết cục, câu trích, căn cứ, model, phiên bản lời nhắc và băm chữ bài; bài đã đổi chữ, đề xuất đã quyết hay chưa đủ hai lần đọc thì không nạp và được đếm riêng; nạp lại không thêm dòng; cùng lượt ấy đọc các bài người ghi «không nêu» số WC và in số đo: trên bao nhiêu bài đọc đủ hai lần, bao nhiêu bài hai lần đọc cùng ra một số.
- AC-2: Given các đề xuất đang chờ, When tính lô, Then một đề xuất vào lô khi và chỉ khi: ô ấy đã có chữ ký nấc 2 và chưa bị đóng vì một lần rút lô do sai (số WC còn cần số đo ở AC-1 đạt: từ 30 bài, sai không quá 1 trên 12); tin và mọi tin chung bài đang trống ô; hai lần đọc cùng ra đúng giá trị đề xuất; bài chưa đổi chữ; không có giá trị khác cho cùng ô trên thẻ hay trên tin chung bài; bài ấy chưa từng bị người đánh sai cùng ô và cùng giá trị; chưa từng ở lô bị trả hay bị rút, và chưa từng lên màn soát của một lô mà không được ghi, với cùng phiên bản đọc. Mọi đề xuất còn lại nằm ở đúng một dòng «Ngoài lô» kèm lý do, và tổng hai phần bằng số đề xuất đang chờ.
- AC-3: Given một lô, When người duyệt mở soát, Then máy chủ rút ngẫu nhiên 75 đề xuất (lô nhỏ hơn thì lấy hết) và ghi lại trước khi trả về; mở lại, tải lại hay người khác mở đều thấy đúng mẫu ấy cùng các dấu Sai và trang đã soát; màn hiện đủ mọi dòng của mẫu, mỗi dòng có giá trị đề xuất, đoạn bài tô câu trích, căn cứ và lối mở bài gốc.
- AC-4: Given mẫu đang mở, When máy chủ trộn thẻ cài lỗi, Then mẫu 75 có 7 thẻ cài (8,5%), mẫu nhỏ hơn theo cùng tỉ lệ làm tròn và ít nhất một, sinh bằng luật xác định (đổi số, giữ câu trích); trước khi chốt không gì lộ dòng nào là cài: phản hồi máy chủ, căn cứ, bài gốc mở ra, câu trích lặp hay so với vòng soát trước; không có nguồn sinh thẻ cài thì lô không mở và màn nói lý do; thẻ cài không bao giờ ghi vào tin và không tính vào số dòng sai của lô.
- AC-5: Given người duyệt đã soát hết các trang, When chốt soát, Then lô 75 dòng mẫu chấp thuận được khi có 0–1 dòng sai và bắt ít nhất 5 trên 7 thẻ cài, hoặc 2 dòng sai và bắt ít nhất 6 trên 7; từ 3 dòng sai thì lô bị trả; bắt thiếu thì vòng ấy không tính là đã soát, và soát lại một vòng bằng mẫu mới và thẻ cài mới, không lấy lại dòng nào của vòng một; lô còn dưới 75 dòng mới (lô 76 tới 149) thì vòng hai soát hết phần còn lại và chỉ xét thẻ cài; vòng hai vẫn thiếu thì lô bị trả; lô nhỏ đã soát hết mọi dòng thì chỉ xét thẻ cài (ít nhất 70%), thiếu thì các dòng về duyệt từng thẻ; màn không lộ dòng đã sót; máy chủ tự đếm từ dấu đã lưu, và từ chối khi chưa chốt, thiếu trang, đã trả hay người khác vừa chốt.
- AC-6: Given lô đạt, When người duyệt chấp thuận, Then trong một giao dịch máy chủ xét lại mọi điều kiện ở AC-2 rồi ghi các đề xuất còn đạt: dòng đã soát ở vòng đạt ghi bậc người xác nhận, dòng ngoài mẫu ghi bậc model; lô phải soát lại thì dòng của vòng một ghi bậc model khi vòng hai đủ 75 dòng mới, còn vòng hai dưới 75 dòng thì chỉ ghi dòng vừa soát ở vòng hai; dòng bị đánh sai ở vòng nào cũng không ghi, và cùng các dòng đã soát mà không được ghi ở lại chờ duyệt từng thẻ; đề xuất không còn đạt thì bỏ qua kèm lý do và không để lại dấu vết nào trên tin; tin ngoài lô và ô khác trên cùng thẻ không đổi; thẻ chỉ đóng khi không còn gì chờ và nằm đúng hạng mục của phần còn lại.
- AC-7: Given mọi lần mở, soát lại, chốt, chấp thuận, trả và rút, When xem lại, Then mỗi lần có người, giờ, mã lô, cỡ mẫu, số dòng sai, số thẻ cài bắt được, model và nấc 2 trong nhật ký Ops cùng giao dịch; số «Đã quyết hôm nay» chỉ cộng các thẻ có dòng người đã soát, chỉ khi thẻ ấy đã đóng, không cộng thẻ ngoài mẫu.
- AC-8: Given một lô đã chấp thuận, When người có quyền rút lô, Then ô trên tin, trên tin chung bài và trên căn, cùng trọn dòng đề xuất và thẻ, trở lại đúng như ảnh chụp trước khi chấp thuận; căn vốn có sẵn số ấy, hay có tin sống khác mang số ấy, thì giữ số; rút với lý do sai thì ô ấy đóng, không mở lô mới tới khi ký lại; dòng đã có người sửa, đã gộp hay chuyển sang tin khác sau đó thì không đè và được liệt ra; rút lần hai không đổi gì; nhật ký giữ cả hai lần.
- AC-9: Given lượt đóng thẻ trùng của NB9, When chạy, Then thẻ mang đối chiếu chưa xét ở lại hàng chờ, các thẻ trùng khác vẫn đóng, và câu đếm độc lập ra cùng số.
- AC-10 (cross-layer): Given người vai Vận hành ở máy thu, When dùng màn trên máy tính và điện thoại, Then làm trọn được từ chọn lô tới chấp thuận và rút bằng chuột, chạm và bàn phím, có trạng thái chờ, hết lô, lỗi kèm Thử lại; vai Xem và phiên chưa đăng nhập không đọc được dòng nào và không gọi được đường nào; bảng từng thẻ đang có không đổi.

## Coverage

Số lấy từ hồ sơ có ngày, chưa đếm lại trên DB hôm nay (giám sát giao «chỉ đọc mã»). Vòng chấm đếm lại trên bản chép mới và ghi cạnh số này.

| Trục | Giá trị (số, ngày) | AC hoặc ngoài phạm vi | Ai đọc đầu ra phía sau |
|---|---|---|---|
| Ô | số WC 237 · số phòng ngủ 67 · loại hình 618 · toà 181 · đường 18 (24/11) | AC-2; ba ô sau ngoài phạm vi | Tin trên Invest, căn, NB3 |
| Giá trị trên căn | trống · đã có sẵn từ tin khác (chưa đếm) | AC-8 | Trang căn, `properties` |
| Ô tin đang có | trống · trùng (PN 47) · lệch (PN 12) (24/11) | AC-2, AC-6; lệch sang NB14 | `resolve_offer_fields` |
| Kết cục hai lần đọc | khớp · bỏ trống · lệch hai lần · bác đồng thuận · chưa đủ hai lần (lượt thử 22/11: số WC khớp 23/28) | AC-1, AC-2 | Bảng Ngoài lô |
| Cỡ lô | trên 75 (WC, ước 150–220) · dưới 75 (PN, khoảng 8) · bằng 0 | AC-3, AC-4, AC-10 | Người duyệt |
| Số dòng sai trong mẫu | 0–1 · 2 · từ 3 | AC-5 | NB3 |
| Số thẻ cài bắt được | dưới 5 · 5 · 6–7 trên 7 (màn gắn nhãn: 0/35 tới 23/11, 6/10 ngày 25/11) | AC-4, AC-5 | NB3, NB7 |
| Đổi giữa lúc soát | thẻ bị quyết · tin có giá trị · bài đổi chữ · đề xuất khác chen vào · hai người cùng chốt | AC-5, AC-6 | Route quyết từng thẻ |
| Lượt đêm chạm lô | gộp tin xoá đề xuất · chuyển đề xuất sang tin khác · dựng lại thẻ | AC-6, AC-8 | `reconcile_stale_offers`, `syncReview` |
| Lịch sử đề xuất | mới · từng bị đánh sai · từng ở lô trả · từng ở lô rút | AC-2 | Lô kế |
| Thẻ nhiều ô, thẻ có đối chiếu | có · không (9/232 thẻ nhóm hai, 27/11) | AC-6, AC-9 | Hàng duyệt |
| Bậc căn cứ | người xác nhận · model | AC-6, AC-8 | `bac-du-lieu.mjs`, `resolve_offer_fields` |
| Tin chung bài đăng | một tin · nhiều tin cùng giá trị · nhiều tin khác giá trị (chưa đếm) | AC-2, AC-6, AC-8 | `offers_chung_chu_the` |
| Vai | chưa đăng nhập · Xem · Vận hành | AC-10 | `ops-access` |
| Nơi chạy | máy thu · cloud (không có `review_queue`) | AC-10; cloud ngoài phạm vi | Thông báo có sẵn |

## Đường đo

- Đề xuất số WC và số phòng ngủ khớp hai lần đọc còn chờ trên Hàng duyệt máy thu: từ khoảng 150–220 (ước từ 28 thẻ cũ nhất, không phải mẫu ngẫu nhiên) xuống đúng số dòng bị đánh sai cộng số dòng bỏ qua sau lô đầu. Số thật in ở màn «Theo lô» trước và sau.
- Đề xuất chờ của «Bổ sung tin»: từ số hôm áp xuống còn đúng tổng cột «Đề xuất» của bảng «Ngoài lô»; câu đếm ở AC-2.
- Phút người cho một lô: giờ chốt trừ giờ mở, nằm trong nhật ký (AC-7).

## Out of scope

- Quyết theo nhóm cho 230 đề xuất lệch giá trị đang có và 230 thẻ đối chiếu: hàng NB14, làm ngay sau.
- Lô cho loại hình, toà, đường: loại hình khớp 0/7 ở lượt thử; toà chờ gắn vào danh bạ (PL20).
- Máy tự ghi không cần người (nấc 3): NB3.
- Thẻ cài loại «trích thiếu» (mục 61 đòi hai loại; hoãn loại này là câu Mạnh quyết ở thẻ) và hệ số bắt lỗi gộp nhiều lát: NB7.
- Duyệt theo lô từ xa trên cloud: TV13.
- Sửa lời nhắc chấm bóng hay đổi model. Số đo WC không đạt thì lô số WC đóng, việc sửa lời nhắc là hàng khác.

## Notes

- Mục 61 ghi «dòng nào cũng mở được thẻ gốc»: ở đây mở được bài gốc, còn giá trị của thẻ được giấu tới khi chốt, nếu không thẻ cài tự lộ. Thẻ Cổng Phạm vi nêu câu này.
- Số WC và số phòng ngủ xét theo mức 90% (nhóm B của bảng F3); chữ ký ở thẻ này nhận luôn việc xếp nhóm ấy cho số WC.

- Lượt đọc hai lần dùng hai trong ba model đã duyệt (Haiku, DeepSeek V4.1 Flash), như cấu hình NB1; không đổi model.
