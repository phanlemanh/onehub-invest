---
schema_version: 1
feature: "Thước của GT5 gom tin hai tầng chạy lại được trọn trên mã hiện tại, để GT5 có thể bật"
slug: sua-thuoc-gt5-gom-tin
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
design_doc: docs/superpowers/specs/2026-12-24-sua-thuoc-gt5-gom-tin-design.md
lo_trinh_ma: HT89
approved_by: Mạnh
approved_at: 2026-12-24
---

# Acceptance Contract: sua-thuoc-gt5-gom-tin

## Context

GT5 gom tin hai tầng đã ký ngày 19/12 và đang tắt. Buổi áp GT17 bật đổi giá cùng căn cần bật GT5 trước, và hồ sơ áp GT17 đòi thước của GT5 chạy trọn và
xanh thì mới bật. Từ PR 842 (GT6) thước ấy không chạy hết: bước cấy lỗi thứ hai của `cong-tac.sh` đòi nguyên văn một dòng `import` mà GT6 đã thêm tên vào.
`duong-noi.sh` và `thuoc.sh` gọi `cong-tac.sh` nên dừng theo. Lỗi ở thước, không ở mã gom tin.

GT5 sẽ được bật cùng mã của GT17 (PR 855), nên hàng này đo trên cả hai bản mã. Xong hàng này là đủ điều kiện về thước; việc bật vẫn theo hồ sơ áp GT17, với chữ ký
và các lời riêng ghi ở đó. Nhánh GT17 đổi mã gom tin sau sha ấy thì phần đo trên GT17 phải chạy lại.

Đây là sửa phép đo của hồ sơ Mạnh đã ký, nên cần lời duyệt của Mạnh và không đi cửa veto.

Source input: lời giao HT89 của giám sát đợt `msd-nam-vong`, 24/12; `_acceptance/bat-doi-gia-cung-can/ho-so-ap.md` trên nhánh GT17.

## Criteria

- AC-1: Given mã GT5 đã ký (`ecd12e8d7f9c4236a97dfbd22773134bcb2fe01e`), mã main (`93fd5193bb612c34b0cc9c307893b97e782aa148`) và mã nhánh GT17
  (đầu PR 855 ở lượt chấm, ghi đủ 40 ký tự ở `rang/gt17.sha`), When cấy hai lỗi thử của `cong-tac.sh`, Then cả hai cấy được ở cả ba bản mã dù dòng `import` đổi; trên mã đã ký, bản
  làm hỏng thứ nhất bằng bản của thước cũ từng byte, bản thứ hai bằng nhau sau khi bỏ đúng một dòng `import` khai ở mỗi bên, và lệnh in hai dòng chênh; lỗi thử thứ
  nhất chỉ chạm công tắc của GT5; và Given chỗ neo mất hay khớp hai chỗ, Then lệnh thoát 2, nêu tên chỗ neo, không ghi tệp.
- AC-2: Given bản chép DB máy thu (giờ dựng và mốc dữ liệu in trong đầu ra), mã main và mã nhánh GT17, When chạy trọn bảy thước của GT5 (`cong-tac`, `ham-gom`,
  `phan-khu`, `duong-noi`, `thuoc`, `dang-bai`, `chay-thu`) trên từng bản mã, Then cả bảy in «XANH» và thoát 0 ở cả hai bản mã, trong đó `cong-tac` báo cả hai lỗi thử
  bị bắt kèm `offer_id`, và `phan-khu` đo được ít nhất 80% số tin đóng băng. Lượt chạy đặt locale `en_US.UTF-8`, nơi `duong-noi` từng gãy.
- AC-3: Given đường chuẩn và mã đang đo, When `cong-tac.sh` so «công tắc tắt thì như đường chuẩn», Then nó in sha của cả hai và tự nói vế ấy có giá trị chứng hay
  không: trùng hết mã thì in «KHÔNG CÓ GIÁ TRỊ CHỨNG», khác thì nêu tên tệp khác.
- AC-4: Given toàn bộ thay đổi của hàng, When so với điểm rẽ khỏi main, Then chỉ có tám tệp thước của GT5 đổi, trong đó `duong-noi`, `phan-khu` và `thuoc` chỉ thêm ngoặc nhọn quanh tên biến; mã sản phẩm, hợp đồng, tiêu chí và ngưỡng
  của GT5 không đổi dòng nào. Hồ sơ GT5 được ghim lại trên mã đã có GT17: báo cáo đã ký chỉ đổi mã ghim và thêm mục «Re-pin» ở cuối, sổ chạy chỉ thêm dòng của lượt
  ghim; chữ ký, phán quyết và kết quả cũ giữ từng byte.

## Coverage

- Bản mã × lỗi thử: đã ký, main, nhánh GT17 × A, B (AC-1).
- Bản mã × thước trên DB: main, nhánh GT17 × bảy thước, tức đủ mười phép đo E1 tới E10 của GT5 (AC-2). Bốn bộ test chung E11a tới E11d của GT5 ngoài phạm vi: hàng này
  không đổi mã sản phẩm.
- Dòng `import`: trước GT6 · thêm tên · tách hai dòng (AC-1). Chỗ neo: khớp một · mất · khớp hai (AC-1).
- Hai phía của phép so: trùng hết mã · khác ở tệp nhập gián tiếp · tệp vắng (AC-3).

## Out of scope

- Thước GT9 `luat-7.mjs`: tách thành HT92.
- Sửa mã gom tin, bật công tắc GT5 hay GT6, ghi DB máy thu.
- Sửa chữ ký, phán quyết hay kết quả cũ trong báo cáo đã ký của GT5. Ghim lại GT5 thì thuộc hàng này (AC-4), vì lưới trước gộp đòi.

## Notes

- **Đổi so với bản Mạnh duyệt sáng 24/12**, Mạnh duyệt lại chiều 24/12:
  - Bản cũ, ngoài phạm vi: «Ghim lại hồ sơ GT5: lưới trước gộp không đòi, và hàng này không sửa báo cáo đã ký.» Vế đầu sai: PR sửa các thước nằm trong hồ sơ GT5 nên CI soát
    cả hồ sơ ấy, và mã ghim `ecd12e8d7` từ 19/12 đã cũ so với main.
  - Bản cũ, AC-4: «…và báo cáo đã ký của GT5 không đổi dòng nào». Bản mới cho đúng phần ghi của một lượt ghim lại, không gì khác; `rang/ghim-lai.mjs` canh.
  - Vì sao sót: phiên P1 chỉ chạy lưới cho hồ sơ của mình (`--slug sua-thuoc-gt5-gom-tin`), không chạy cho hồ sơ khác có tệp trong PR.
  - Ghim lại sau khi GT17 vào main. GT17 đổi mã gom tin, nên bằng chứng của chính hàng này cũng phải đo lại ở lượt ấy.
- **Vì sao kết luận cũ của GT5 còn đứng:** lúc ký, thước cũ chạy trên mã trước GT6, cả hai lỗi thử cấy được và bị bắt. Trên đúng mã ấy, bước cấy mới tạo ra cùng
  bản làm hỏng (AC-1). Hàng này không đổi tiêu chí hay ngưỡng nào.
- **Vế «tắt công tắc thì như cũ»:** thước GT5 lấy mã ở `origin/main` làm đường chuẩn. Lúc ký, đó là mã chưa có GT5; nay main đã có, nên trên main phép so ấy là một mã với
  chính nó. Hai lỗi thử chỉ chứng thước còn nhạy, không chứng vế này. Vì vậy hàng này chạy `cong-tac` với đường chuẩn là main ngay trước khi gộp GT5
  (`89f0329246ab27ab812dc93074770194aad45461`). Phép đo ấy chỉ dùng ở hàng này: về sau, các PR khác gộp vào sẽ hiện thành lệch.
- **Chạy thử 24/12 trước khi trình thẻ**, trên M5, bản chép DB dựng 2026-12-23T07:00:32Z, bài S03 mới nhất 2026-12-23T06:44:40Z, mã main `93fd5193b` và GT17 `20cc6a892`:
  - Bảy thước xanh trên cả hai bản mã. `chay-thu`: lượt hai không đổi tin nào, phát lại theo ngày ra cùng thành phần tin, tám lát đều 0 vi phạm.
  - `phan-khu` đo được 117 trên 117 tin đóng băng. `thuoc` khớp báo cáo đã ký, gộp nhầm 2/85. `duong-noi` xanh sau khi sửa lỗi thứ hai dưới đây: 0 `offer_id` mất đường nối.
  - `cong-tac` so với mã trước GT5: tắt công tắc cho 17.377 tin, 0 lệch, ở cả hai; hai lỗi thử đều bị bắt.
  - Bật công tắc: main ra 33.755 tin, GT17 ra 21.698 tin (khớp số trong hồ sơ áp GT17). Chênh vì main tách mỗi bài chỉ có ảnh thành một tin; GT17 AC-10 đã chữa. Không
    thước nào của GT5 đỏ vì chỗ này, nên bảy thước xanh trên main không có nghĩa là bật GT5 được với riêng mã main.
- **Lỗi thứ hai của thước, lộ ra khi chạy thử:** `duong-noi.sh` gãy ở dòng 39 khi máy đặt locale UTF-8, vì bash 3.2 của macOS nuốt byte đầu của dấu «»» vào tên biến. Ở locale C
  thì chạy được, có lẽ vì vậy lượt ký 19/12 xanh. Hai thước khác có cùng kiểu viết ở câu báo lỗi. Cả ba chỉ thêm ngoặc nhọn quanh tên biến.
- Từ GT6, lỗi thử thứ nhất của thước cũ sửa cả công tắc đổi giá. Thước mới chỉ sửa công tắc GT5.
- Thước nào đỏ vì dữ liệu hay mã mới, không vì chỗ neo, thì dừng và báo giám sát; không chỉnh ngưỡng hay số đã ký cho khớp.
- Hai thước `phan-khu` và `chay-thu` đặt tên DB thử cứng, nên lệnh chạy thêm một chữ vào tên ấy để hai bản mã không xoá DB của nhau. Ngoài chỗ đó là đúng lệnh của GT5.
- Không ghi DB máy thu, không chạm cloud, không migration. Gộp là xong, không có bước áp.
- Giới hạn đã biết, rào ổ đĩa: `rang/ca-bo.sh` hạ mức trống tối thiểu để bắt đầu đo từ 110 xuống 75 GB. Căn cứ là một lượt đo ngày 24/12, ổ từ 157 xuống 91 GB trống, tức
  đỉnh 66 GB. Lượt ghim sau GT17 chạy cùng lúc với GT5 (tối đa bốn bản chép, ước 36 tới 40 GB), nên lúc trùng đỉnh ổ có thể chỉ còn khoảng 33 GB trống. Trước mỗi lần chép DB,
  thước tự dừng khi trống dưới 19,8 GB. Rào này chỉ quyết việc bắt đầu, không đổi ngưỡng đạt hay không đạt.
- **Đo lại rạng sáng 25/12, sau khi GT17 vào main**, trên M5, cùng bản chép DB dựng 2026-12-23T07:00:32Z, mã main `1f4b312d6fcaba338af1e375039ce4980f9e51b4` và GT17
  `82b47d664e368e7f46ff7d373eaa2f1fe6755382`; phiên thợ đọc nhật ký `main-20261224T154910Z` và `gt17-20261224T170748Z`:
  - Bảy thước xanh trên cả hai bản mã, hai dòng «đột biến A bị bắt» và «đột biến B bị bắt» có đủ ở cả hai. `phan-khu` 117/117, gộp nhầm 2/85.
  - Tắt công tắc so với mã trước GT5: 17.377 tin, 0 lệch. Bật công tắc: 21.698 tin ở cả hai. Số 33.755 của main ở mục chạy thử hết hiệu lực, vì main nay đã có GT17.
  - GT5 ghim lại cùng mã `db4fb00ec9c9cca1561fba3611858896fbd7dfe6`: 14/14 phép đo máy và 9 bộ test đạt, xong 02:20 25/12 (`repin-20261224T153055Z-86481`). Sau khi đưa phần ghim ấy vào nhánh,
    phiên thợ chạy lại phép kiểm phạm vi E6: «GT5 ghim lại đúng khuôn», 0 tệp sản phẩm, chữ ký và kết quả cũ không đổi.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-25:
  - Ngoài-1: ba thước `duong-noi`, `phan-khu`, `thuoc` đổi về sau thì E3, E4 không tự đo lại, bằng chứng cũ vẫn được coi là còn hiệu lực.
  - Ngoài-2: ngắt `ca-bo.sh` không dừng các thước đang chạy; chạy lại ngay có thể ra đỏ giả.
  - Ngoài-4: lượt đo quá giờ hay bị ngắt vẫn giữ DB thử; phải tắt tiến trình thừa rồi mới chạy lại.
  - Ngoài-5: không đọc được bản chép DB thì lượt đo báo đỏ hay in giờ trống, không nói rõ là không đo được.
  - Ngoài-6: `cong-tac` vẫn in XANH khi bước đo lỗi thử bị trục trặc; phải tìm đủ hai dòng «đột biến … bị bắt».
  - Ngoài-7: `duong-noi` và `thuoc` so với main đang đổi, nên đo lại về sau có thể đỏ dù mã đang đo không đổi.
  - Ngoài-8: `cong-tac` coi lỗi thử là đã bị bắt cả khi phép so chết vì lỗi khác; phải đọc hai dòng báo bắt, không chỉ chữ đạt.
  - Ngoài-9: bản chép DB dựng lại giữa lượt đo thì máy không báo; phải tự so hai dòng giờ dựng.
  - Ngoài-11: ca chỗ cấy lỗi thử thứ nhất khớp hai nơi chưa được kiểm riêng.
- Ngoài-1 (máy định tuyến 2026-12-24, đề xuất S4 known-limits): Nếu sau này có người sửa một trong ba phép đo này, hệ thống không tự đo lại, và bằng chứng cũ vẫn được coi là còn hiệu lực. — `_acceptance/sua-thuoc-gt5-gom-tin/evals.yaml:27`
- Ngoài-2 (máy định tuyến 2026-12-24, đề xuất S4 known-limits): Khi người vận hành ngắt lượt đo, các phần đo vẫn chạy ngầm; chạy lại ngay có thể ra kết quả đỏ giả hoặc số lẫn nhau, và máy bị chiếm thêm. — `_acceptance/sua-thuoc-gt5-gom-tin/rang/ca-bo.sh:13`
- Ngoài-4 (máy định tuyến 2026-12-24, đề xuất S4 known-limits): Ngắt hoặc quá giờ lượt đo không dừng hẳn được nó; lượt chạy lại có thể bị lượt cũ phá và báo đỏ giả. — `_acceptance/sua-thuoc-gt5-gom-tin/rang/ca-bo.sh:13`
- Ngoài-5 (máy định tuyến 2026-12-24, đề xuất S4 known-limits): Khi không đọc được bản chép dữ liệu, lượt đo không nói rõ là không đo được mà có thể báo đỏ, hoặc in ngày giờ để trống. — `_acceptance/sua-thuoc-gt5-gom-tin/rang/chay-bo.sh:17`
- Ngoài-6 (máy định tuyến 2026-12-24, đề xuất S4 known-limits): Nếu bước thử lỗi cố ý bị trục trặc, phép đo vẫn báo đạt dù chưa chứng minh được là nó bắt được lỗi; người xem phải tự tìm đủ hai dòng báo đã bắt lỗi. — `_acceptance/khoa-gom-hai-tang/probes/cong-tac.sh:52`
- Ngoài-7 (máy định tuyến 2026-12-24, đề xuất S4 known-limits): Sau này khi mã chung thay đổi, lượt đo lại có thể báo đỏ dù bản mã đang đo không đổi. — `_acceptance/sua-thuoc-gt5-gom-tin/rang/chay-bo.sh:27`
- Ngoài-8 (máy định tuyến 2026-12-24, đề xuất S4 known-limits): Phép đo có thể báo đạt cả khi phần thử lỗi cố ý bị hỏng giữa chừng, nên người ký không thể chỉ nhìn chữ đạt. — `_acceptance/khoa-gom-hai-tang/probes/cong-tac.sh:51`
- Ngoài-9 (máy định tuyến 2026-12-24, đề xuất S4 known-limits): Nếu bản chép dữ liệu bị dựng lại giữa lượt đo, hệ thống vẫn báo đạt; người đọc phải tự so hai dòng ngày giờ. — `_acceptance/sua-thuoc-gt5-gom-tin/rang/chay-bo.sh:17`
- Ngoài-11 (máy định tuyến 2026-12-24, đề xuất S4 known-limits): Một trường hợp chỗ cấy lỗi thử bị trùng hai nơi chưa được kiểm riêng, nên nếu công cụ xử lý sai ở đó thì chưa ai biết. — `_acceptance/sua-thuoc-gt5-gom-tin/rang/neo.mjs:61`
