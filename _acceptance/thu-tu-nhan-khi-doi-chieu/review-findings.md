# Review findings: thu-tu-nhan-khi-doi-chieu (round 2)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Thẻ cho người ký mô tả sai cách E3 canh tệp ca đã ký (còn ghi cách cũ)**
  Người dùng thấy gì: Bản tóm tắt để người ký đọc còn tả cách cũ khi nói làm sao biết bộ ca đã ký không bị sửa. Người ký có thể hiểu sai mức chắc chắn của phép kiểm, còn người dùng sản phẩm không bị ảnh hưởng.
  Căn cứ: Không mất hay lộ dữ liệu và người dùng không thấy gì, chỉ một câu mô tả sai mà người ký cần biết khi đọc; sửa sau rất rẻ.
  file: `_acceptance/thu-tu-nhan-khi-doi-chieu/card-plain.json`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 1 (kèm 4): E6 đếm chữ trong mã nguồn kịch bản, so hai số đếm không có sàn dương nên 0 = 0 vẫn «đạt»**
  Người dùng thấy gì: Phép kiểm bảo đảm việc chấm chỉ chạy trên cơ sở dữ liệu dùng riêng có thể vẫn báo đạt khi một bước đã quay về cơ sở dữ liệu dùng chung. Người dùng không thấy gì khác, nhưng lời bảo đảm này yếu hơn vẻ ngoài.
  Căn cứ: Người dùng sản phẩm không bị ảnh hưởng và rủi ro chỉ xuất hiện khi có người sửa kịch bản chấm về sau, nên ghi lại thành hạn chế đã biết là đủ, sửa sau rẻ.
  file: `_acceptance/thu-tu-nhan-khi-doi-chieu/rang/canh-cum-do.sh`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5: AC-4 «số đo đêm» tuyên cả nhóm số nhưng chỉ có điểm-case (DO2 một trên ba mức, chiều đỏ của DO1 thiếu bỏ sót)**
  Người dùng thấy gì: Lời hứa số đo hằng đêm không đổi mới được kiểm trên một phần các nhóm số. Nếu một nhóm chưa được kiểm bị lệch thì phép chấm có thể không phát hiện.
  Căn cứ: Chưa thấy số nào sai và không có dữ liệu bị mất hay lộ, chỉ là bằng chứng mỏng hơn lời hứa; có thể bổ sung dữ liệu thử về sau với chi phí thấp.
  file: `app/tests/thu-tu-nhan.test.tsx`
  severity: low
  Đề xuất: known-limits

## Chi tiết kỹ thuật của các mục trên

### 1. Thẻ trình ký (`_acceptance/thu-tu-nhan-khi-doi-chieu/card-plain.json:60`, low, nguồn: conventions)

Dòng gap_probe_plain i=2 ghi «Đã đổi sang ghi dấu tệp lúc chấm». Sau vòng chấm 1, phép đo không còn làm vậy. `rang/chung-thu-tu.sh` ghim cứng GOCCA=d2c2a3ec77739cf0b406ccf2e54eb1afe35a83f1 (bản ở commit b0d44ab52) và đỏ khi tệp khác mã ấy. `evals.yaml` E3 và bảng «Vòng chấm 1» trong `rang/chung-nguyen-nhan.md` đều ghi theo cách mới. Thẻ là bản chữ thường để Mạnh đọc trước khi ký, nên câu này nói sai cơ chế đang chạy: ghi dấu lúc chấm không phát hiện được tệp đã bị sửa trước lượt chấm, còn ghim mã băm thì có. Nên sửa thành ý «so với dấu của bản đã ký lần cuối», rồi dựng lại thẻ. Chỉ là lệch chữ, không ảnh hưởng mã sản phẩm. Đã đối chiếu: mã băm ghim khớp với tệp ở b0d44ab52, HEAD và origin/main.

### 2. E6 đếm chữ (`_acceptance/thu-tu-nhan-khi-doi-chieu/rang/canh-cum-do.sh:20`, medium, nguồn: measurement)

Dòng 20 canh lời hứa «mọi lệnh dựng DB của hai kịch bản chấm đi qua canh-cum.sh» bằng cách grep số dòng có `--chay-trong` rồi so với số dòng có `--chay-trong bash "$X/canh-cum.sh"`. Phép này đo chữ của kịch bản, không đo hành vi, và không đòi số đếm >= 1. Lệnh dựng DB viết bằng chế độ khác, như `--chay` (chạy trên cụm chung), không bị đếm ở vế nào.

Đã thử trên bản chép trong scratchpad: ở `chung-thu-tu.sh` dòng 95, đổi `--chay-trong bash "$R/canh-cum.sh" env` thành `--chay env`, tức bỏ hẳn canh-cum.sh và quay về cụm chung. `canh-cum-do.sh` vẫn in «đạt · chung-thu-tu.sh: mọi lệnh dựng DB đi qua canh-cum.sh» và thoát 0. Đây đúng là lỗi E6 sinh ra để bắt.

Với `ca.sh` còn năm ca hành vi ở dòng 15–19 đỡ. Với `chung-thu-tu.sh` thì dòng grep này là phép đo duy nhất của E6. Giới hạn tác hại: khi E3 chạy thật, câu so cổng với NB16_CUM được chèn vào tệp ca vẫn có thể chặn; riêng E6 thì xanh nhầm.

### 3. AC-4 số đo đêm (`app/tests/thu-tu-nhan.test.tsx:308`, low, nguồn: measurement)

AC-4 hứa số đo hằng đêm giống hệt khi thẻ về khác thứ tự; E4 kể giữ nháp, bỏ sót, lát của DO1 và số gắn đúng của DO2.

(a) DO2: `ganDung` trả một dòng cho mỗi mức trong MUC_DO2 = [can, truc, toa]. Dữ liệu thử (dòng 176) đặt `muc: "toa"` cho cả 12 thẻ, nên hai dòng `can` và `truc` ở cả hai bên luôn là skip «chua-soat», so bằng nhau là đương nhiên. `offer_id` của các thẻ là `offer_nb16_<i>`, trong khi tin được chèn vào sale_offer_records là `offer_nb16_cuon_<i>` (dòng 175). Vì vậy `viTriTin` không trả dòng nào và mọi lát của DO2 dồn hết vào ô «chua-gan». Dòng 309 chỉ đòi `some(... k > 0)`, nên một mức có số là đủ xanh.

(b) DO1: vòng chiều đỏ ở dòng 318 chỉ lặp `["giu", "lat"]`, bỏ `bo`. Dữ liệu bị đổi là `building` và `project`, còn `boSot` chỉ đọc `listing_intent` và `trang_thai`. Số bỏ sót vì thế không bao giờ được chứng là làm phép so đỏ, dù chú thích dòng 311 nói cả hai nhóm số phải lệch.

Số phần tử được kiểm ít hơn số phần tử được tuyên, và không có ma trận khai trước ô nào bỏ.

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
