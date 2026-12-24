---
schema_version: 1
feature: "Người vận hành mở trang Thu thập trên Ops và thấy lượt chạy 7 ngày của từng nguồn S0x: giờ, thời lượng, kết quả; lượt hỏng chỉ ra bước hỏng"
slug: luot-chay-tren-ops
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [ui]
status: machine-cleared
design_doc: docs/superpowers/specs/2026-12-24-luot-chay-tren-ops-design.md
approved_by: Mạnh
approved_at: 2026-12-24
---

# Acceptance Contract: luot-chay-tren-ops

## Context

BT6 đã ghi mỗi bước của mỗi lượt chạy vào sổ ở DB máy thu, nhưng chưa màn nào đọc. Vòng này thêm vùng «Lượt chạy 7 ngày» vào trang Thu thập của Ops
trên máy thu. Bản máy chủ của Ops chưa có số này: sổ không rời máy thu trong vòng này.

Source input: docs/plan/lo-trinh.json, hàng BT6b; `_acceptance/luot-chay-tren-ops/opportunity.md`.

## Criteria

- AC-1: Given sổ lượt chạy có lượt của nhiều tác vụ, When người vận hành mở trang Thu thập ở máy thu, Then mỗi tác vụ một hàng, và số lượt, giờ bắt đầu, thời
  lượng, kết quả của từng lượt trong bảy ngày VN (hôm nay và sáu ngày trước) bằng câu đếm độc lập trên bảng bước; lượt ngay trước 00:00 giờ VN của ngày đầu
  không được tính, lượt đúng 00:00 được tính; hai lịch cùng một tên tác vụ là hai hàng. (cross-layer)
- AC-2: Given một lượt nạp có một bước thoát khác 0, When mở trang, Then hàng của tác vụ ấy đứng trong tab «Có lượt hỏng» và nêu giờ, số thứ tự bước, tên bước
  tiếng Việt; mở ngăn thì đúng lượt ấy có nhãn «Hỏng», cùng bước và mã thoát; lượt có hai bước hỏng thì nêu bước hỏng đầu tiên. Ở khổ 375 px và nền tối,
  tên tác vụ và dải bảy ngày nằm trong tầm nhìn, trang không cuộn ngang. (cross-layer)
- AC-3: Given lượt xong, dừng giữa chừng và đang chạy, When mở trang, Then mỗi loại có nhãn riêng; lượt dừng giữa chừng nêu bước cuối đã chạy; lượt đang chạy
  không bị tính là hỏng; màu của một ngày theo kết quả xấu nhất của ngày. (cross-layer)
- AC-4: Given lịch chưa ghi sổ, When mở trang, Then lịch ấy có một hàng «Chưa đo» kèm lý do, và chú thích nêu riêng hai nhóm: nguồn chưa đo tác vụ nào, nguồn mới đo một phần; ngày trước
  lượt đầu tiên có ghi giờ hiện «chưa ghi giờ», khác với ngày «không có lượt»; lịch khai chưa đo mà sổ đã có lượt thì hiện như đã đo. (cross-layer)
- AC-5: Given tên lịch, tên tác vụ hay tên bước trong sổ mang tên nguồn thật, hoặc chưa có trong danh mục, When trang gửi về trình duyệt, Then không chỗ nào trong HTML hay
  dữ liệu kèm theo chứa tên thô lấy từ sổ, kể cả tên đã có nhãn; bước chưa có nhãn hiện «bước n/N (chưa có nhãn)», tác vụ lạ vẫn có hàng «Tác vụ chưa có nhãn». (cross-layer)
- AC-6: Given danh mục của bên ghi sổ thêm, bớt hay đổi một lịch, một bước hoặc thứ tự bước, When bộ thử của app chạy, Then bộ thử đỏ và nêu mục lệch.
- AC-7: Given sổ trống, sổ không đọc được, câu đọc chậm, hoặc sổ quá 45 phút không có lần nạp mới, When mở trang, Then vùng hiện lần lượt trạng thái trống có nút
  tải lại, hộp lỗi có «Thử lại», khung chờ, cảnh báo «Sổ lượt chạy ngừng cập nhật» kèm giờ nạp cuối; trong cả bốn ca các vùng khác của trang vẫn hiện; sổ
  đọc lại được thì bấm «Thử lại» ra số. (cross-layer)
- AC-8: Given trang Thu thập trên máy chủ, When mở trang, Then không câu nào đọc bảng sổ lượt chạy, «lượt chạy 7 ngày» có tên trong hộp «Phần còn lại của trang
  chưa có số trên máy chủ»; vòng này không sửa đường đẩy dữ liệu lên máy chủ, không migration, và không đổi nội dung API Thu thập.
- AC-9: Given bản chép DB máy thu có sổ của mọi tác vụ, When đọc bằng đúng đường của trang, Then số lượt từng tác vụ và tập nguồn có lượt bằng câu đếm độc lập trên bản chép; số
  nguồn ấy từ 0 lên 3 theo số ngày 24/12 (S03 phần nạp, S05 thu và nạp, S06 phần chế biến); và trên bảng cỡ 90 ngày, câu đọc xong trong 2 giây.

## Coverage

Quét không gian ca trong bước thiết kế (preset entity-feature):

| Trục | Giá trị | AC phủ |
|---|---|---|
| Kết quả lượt | xong · hỏng · dừng giữa chừng · đang chạy | AC-2, AC-3 |
| Số bước hỏng | 0 · 1 · 2 | AC-2 |
| Giờ của lượt | trong 7 ngày · đúng mép · ngoài · không có giờ · vắt nửa đêm | AC-1, AC-4 |
| Tác vụ | có nhãn · hai lịch một tên · lạ · khai chưa đo · khai chưa đo mà có sổ | AC-1, AC-4, AC-5 |
| Tên trong sổ | thường · mang tên nguồn thật · bước lạ | AC-5 |
| Danh mục hai bên | khớp · thêm · bớt · đổi thứ tự bước | AC-6 |
| Trạng thái đọc | đủ · trống · lỗi · chậm · sổ cũ | AC-7 |
| Nơi xem | máy thu · máy chủ | AC-1, AC-8 |
| Khổ và nền | 1280 · 375 · sáng · tối | AC-2 |
| Cỡ sổ | cỡ hiện tại · cỡ 90 ngày | AC-9 |

Thước CE: mỗi giá trị của trục có ít nhất một ca mang tên `LCO-AC-n`. Phần cắt ở Out of scope.

## Đường đo

- Thước: số lượt trên màn khớp sổ · số từ: câu đếm độc lập trên bảng bước · bảo đảm bởi: AC-1, AC-9
- Thước: cấy một lượt hỏng ở bước nạp thì màn hiện đúng bước đó · số từ: ca cấy qua bên ghi thật của sổ · bảo đảm bởi: AC-2
- Thước: có trạng thái trống, đang tải và lỗi · số từ: ca dựng vùng · bảo đảm bởi: AC-7
- Thước: số nguồn có lượt chạy 7 ngày trên màn, từ 0 · số từ: đếm mã nguồn khác nhau trong kết quả đọc · bảo đảm bởi: AC-9. Vòng này lên 3 nguồn, 7 trên 25 tác vụ; lịch thu của S06 chưa đo.
  Mười hai lịch chờ ZC36, ZC37; sáu lịch không chờ hàng nào. Đủ bảy ngày có giờ từ khoảng 29/12
- Thước: số trên màn máy thu thật · số từ: hai cột số ghi cạnh nhau sau khi gộp (thiết kế §9) · bảo đảm bởi: bước kiểm sau gộp, ghi vào `ap-may-thu.md`

## Out of scope

- Đưa lượt chạy lên Ops trên máy chủ: cần lời riêng của Mạnh, đi hàng riêng (thiết kế §3).
- Làm cho S01, S02, S08, S09, S10 và hai lịch thu của S06 ghi giờ từng bước: ZC36, ZC37.
- Lịch thu, bật tắt, lần chạy kế, báo trễ lịch: hàng TV18, đọc từ lịch của máy chứ không từ sổ.
- Chạy lại một lượt từ màn, xem nhật ký thô, gửi cảnh báo khi hỏng.
- Lượt trước 22/12: nhật ký không ghi giờ nên không biết thuộc ngày nào.

## Notes

- S05 mang nhãn «Tạm dừng» nhưng lịch vẫn chạy bốn lần mỗi ngày. 6 trên 8 lượt dừng sau bước thu vì chờ khoá nạp quá 5 phút (hàng ZC33). Màn nói đúng sự thật ấy; không phải lỗi của vòng này.
- Không ghi DB, không migration, không lịch mới. App Ops trên máy thu mở từ checkout chính khi cần xem, nên gộp và kéo `main` là đủ; lùi bằng hoàn lại PR.
- Đường nền của vòng ghi bộ test app là đỏ (`duong-nen.md`), do một từ chính vòng thêm vào CONTEXT.md, đã sửa. Vì vậy không dùng nền ấy để coi ca đỏ nào là «có từ trước»:
  mọi ca đỏ của bộ test app ở lượt chấm đều tính là của vòng này, tới khi có số nền xanh trên 93fd5193b.
- Kết quả một lượt đọc thẳng từ sổ (view của BT6). Vì vậy: lượt mới nhất ở dạng ngắn (Đồng bộ máy chủ, 1 hoặc 4 bước) hiện «Đang chạy» tới khi có lượt sau hoặc quá hai giờ, màn nói thêm
  «đã chạy 1/11 bước, có thể đã xong»; lượt dừng giữa chừng mới nhất cũng hiện «Đang chạy» trong hai giờ ấy; lượt đã có một bước hỏng mà còn chạy tiếp hiện «Hỏng», thời lượng tính tới bước cuối đã ghi.
- Bước tệp bọc mới thêm ở ĐẦU chuỗi mà bên ghi sổ chưa khai thì sổ gán nó vào lượt trước, nên bước hỏng hiện ở lượt trước. Gốc ở `pipeline/so-luot-chay/gom.mjs`, ngoài vòng này; ca SLM-AC-7 của BT6 đỏ khi
  danh sách bước hai bên lệch nên khó lọt vào `main`.
- Ghi nhầm vào DB chung của máy thu, 24/12: hai lần trong khoảng 03:31:25Z tới 03:31:43Z, script chụp màn tạm thiếu biến trỏ DB nên `scripts/dev-ops-account.mjs` chạy vào DB `oneinvest` lúc phiên không giữ khoá s4. Đổi mật khẩu
  và xoá phiên đăng nhập của tài khoản thử `ops-test@local.test`, không dữ liệu nào khác. Script tạm nay dừng khi địa chỉ không phải cụm dùng một lần.
- Lượt chấm 2 thấy AC-5 hỏng khi app chạy `next dev` (cách máy thu mở Ops): tên thô của sổ xuống trình duyệt qua kênh gỡ lỗi. Đã sửa ở nguồn: DB chỉ trả băm, câu lỗi ở lại nhật ký máy chủ; E14 đo trên trang thật.
  Bản sản xuất không có kênh này: đo cả mã trước lẫn sau khi sửa đều 0. Trang khác của cổng Ops, có từ trước vòng (đo thấy ở Con người và Chất lượng), cũng đẩy tên nguồn qua kênh ấy ở `next dev`;
  ngoài vòng này, đã báo giám sát 24/12.
- Ngoài-1 (máy định tuyến 2026-12-24, đề xuất S4 known-limits): Người ký duyệt đọc thấy bảy hạn chế còn treo dù theo phát hiện này chúng đã được sửa. Người dùng trang Thu thập không bị ảnh hưởng. — `_acceptance/so-gioi-han.tsv`
- Ngoài-2 (máy định tuyến 2026-12-24, đề xuất S4 known-limits): Người phát triển chạy công cụ chụp màn khi cổng đang bận có thể mất tệp mật khẩu tài khoản thử trên máy mình mà không được báo. Người dùng trang Ops không bị ảnh hưởng. — `_acceptance/luot-chay-tren-ops/probes/man.sh`
- Ngoài-3 (máy định tuyến 2026-12-24, đề xuất S4 known-limits): Phép kiểm tên nguồn có thể báo sạch dù một phần nội dung trang gửi về chưa được soát. Chưa thấy lượt nào thật sự bị hụt. — `_acceptance/luot-chay-tren-ops/probes/luong-dev.mjs`
- Ngoài-4 (máy định tuyến 2026-12-24, đề xuất S4 known-limits): Hiện chưa thấy trang trên máy chủ làm sai. Nhưng nếu sau này nó lỡ đọc sổ lượt chạy, một phần bộ thử sẽ không phát hiện ra. — `app/tests/luot-chay-may-chu.test.tsx`
- Ngoài-5 (máy định tuyến 2026-12-24, đề xuất S4 known-limits): Kết luận không lộ tên nguồn được chứng minh chắc ở một kênh, còn các kênh khác có thể được tính là sạch dù chưa thu được gì. Chưa có bằng chứng tên nguồn bị lộ. — `_acceptance/luot-chay-tren-ops/probes/luong-dev.mjs`
