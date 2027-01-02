# NB5 duyệt bổ sung tin theo lô — thiết kế (nháp 30/12)

Hàng NB5 của mốc MSD4, gánh NB12. Hợp đồng: `_acceptance/chap-thuan-lo-bo-sung-tin/contract.md`. Bản mẫu bấm được:
`_acceptance/chap-thuan-lo-bo-sung-tin/ban-mau/` (dựng bằng `node …/dung.mjs`, không DB). Chưa viết mã sản phẩm.

## 1. Việc này ra cái gì

Hàng duyệt có thêm cách nhìn «Theo lô» cho hạng mục «Bổ sung tin». Người duyệt soát 75 dòng của một lô số WC hay số phòng ngủ, đánh dấu
dòng sai, rồi chấp thuận cả lô một lần. Sai từ 3 dòng thì lô bị trả. Đã chấp thuận vẫn rút được cả lô.

## 2. Điều đo được hôm nay (không chạm DB, đọc tệp và hồ sơ có ngày)

| Điều | Số | Nguồn |
|---|---|---|
| Thẻ chờ duyệt mọi loại | 1.078 | báo cáo ngày 14/12 (chưa có số sau đó) |
| Đề xuất chờ theo ô | loại hình 618 · số WC 237 · toà 181 · số phòng ngủ 67 · đường 18 | bảng phủ ca NB9, 24/11 |
| Số phòng ngủ chia ra | trùng giá trị đang có 47 · lệch 12 · tin đang trống 8 | như trên |
| Thẻ chỉ có đối chiếu | 230 (ý định 124 · giá 103 · diện tích 5) | như trên |
| Thẻ nhóm hai của NB9 mang đối chiếu chưa xét | 9 trong 232 | hàng NB12, 27/11 |
| Lượt chấm bóng NB1 đã chạy | 30 thẻ thử, 28 thẻ đủ hai lần đọc, 0,03 USD, ngày 22/11 | `state/cham-bong-bo-sung-tin/` |
| Kết cục lượt thử, số WC | khớp 23 trong 28 (82%, khoảng tin cậy 64–92%) | như trên |
| Kết cục lượt thử, loại hình · toà · phòng ngủ | khớp 0/7 · 4/10 · 5/8 | như trên |

**Lượt chấm bóng đủ của NB1 chưa từng chạy** trên máy thu: kho kết quả có 57 dòng, đều của lượt thử 22/11. Bảng lô không có dữ liệu nếu thiếu
lượt ấy. NB5 thêm vào lệnh của NB1 cờ `--chi-o` để chỉ đọc thẻ có ô số WC hay số phòng ngủ: ô khác chưa vào lô nên đọc chưa dùng tới. Thời gian và tiền ở
`ap-may-thu.md` bước 3.

Ước cỡ lô số WC: 150–220 đề xuất (237 nhân khoảng tin cậy trên). Lô số phòng ngủ chỉ khoảng 8 dòng.

## 3. Bốn lựa chọn chính

1. **Đơn vị của lô là đề xuất, không phải thẻ.** Một thẻ có thể mang ba ô. Route hiện có quyết cả thẻ, nên nếu lô theo thẻ thì duyệt số WC kéo
   theo cả loại hình. Thẻ chỉ đóng khi không còn đề xuất chờ và không còn đối chiếu chưa xét.
2. **Dòng đã soát ghi «người xác nhận», dòng ngoài mẫu ghi bậc của model.** `apply_enrichment` đã phân hai bậc theo tiền tố người gọi:
   `hitl:` ra bậc người, còn lại ra bậc nguồn. Gọi hai lần trong một giao dịch: mẫu bằng `hitl:<người>`, phần còn lại bằng `lo:<mã lô>`. Không
   sửa hàm ấy, nhưng bọc nó, vì nó không tự kiểm ô trống và chỉ khoá dòng đề xuất (063:35–60): hàm mới `approve_enrichment_batch` khoá mọi tin
   chung bài, xét lại đủ điều kiện vào lô, chụp trạng thái trước, gọi hàm cũ, rồi rút phát biểu của đề xuất nào ra `skipped`. Lối kia (ghi tất cả là người) làm hơn trăm giá trị chưa ai nhìn đứng trên mọi nguồn khác, và về sau không lần đọc nào thắng được.
3. **Rút lô trả về ảnh chụp trước khi chấp thuận.** `revert_enrichment` đưa ô trên tin về trống nhưng để đề xuất ở `reverted`, giữ `decided_by` cũ
   (lần sau dòng ấy sẽ mang bậc người dù không ai soát), và xoá ô của căn kể cả khi căn đã có giá trị ấy từ trước (063:177–182). Hàm mới làm cùng việc gỡ ấy
   một lần cho cả lô (sửa 02/01: gọi hàm cũ cho từng dòng mất 317 giây với lô 200, đo trên bản chép DB máy thu), rồi trả đúng ảnh chụp: trọn dòng đề xuất, trọn dòng thẻ, ô của căn (trừ khi tin sống khác của căn còn mang số ấy). Lịch sử «bị đánh sai» khớp theo bài, ô và giá trị, vì đối
   soát đêm có thể xoá mã đề xuất. Tin đã có thẻ chờ mới thì gắn đề xuất sang thẻ ấy. Dòng nào đã có người sửa
   sau thì không đè, in ra danh sách. Máy thu đang chạy thân 063, DB dựng từ migration chạy 066: phép đo chạy cả hai.
4. **Mẫu do máy chủ rút một lần và ghi lại trước khi hiện.** Mở lại lô thấy đúng mẫu cũ. Lô bị trả hay bị rút thì các đề xuất ấy không vào lô mới khi phiên
   bản đọc chưa đổi; dòng người đã đánh sai thì không bao giờ vào lô nữa. Thiếu hai rào này thì mở đi mở lại sẽ có lần rút được mẫu sạch.

Một lô gồm mọi đề xuất đủ điều kiện của cùng một ô và cùng một phiên bản đọc.

Lô không dùng `ghi_tam_lo` (NB10): lô ấy tự rút sau 14 ngày nếu chưa đo bù, còn lô ở đây đã có người soát.

## 4. Dữ liệu

Migration `195_lo_bo_sung_tin.sql` (số giám sát cấp 30/12), chỉ máy thu, không DDL cloud:
- `enrichment_shadow_reads`: kết quả hai lần đọc theo đề xuất (kết cục, hai giá trị, câu trích, căn cứ, model, phiên bản lời nhắc, băm chữ bài).
- `enrichment_batches`: mã lô, ô, trạng thái (`pending` · `approved` · `returned` · `withdrawn`, cùng bộ với lô nhãn NB2), nấc, phiên bản đọc, cỡ mẫu, số lỗi,
  số thẻ cài và số bắt được, người, giờ mở, giờ chốt, giờ quyết, người và giờ rút.
- `enrichment_batch_rows`: đề xuất, tin, ô, giá trị, trang, có trong mẫu không, có phải thẻ cài không, giá trị hiện ra, dấu Sai (người, giờ), kết quả ghi, ảnh chụp trước
  (tin, căn, đề xuất, thẻ). Không khoá ngoại cứng sang đề xuất: đối soát đêm xoá hay chuyển đề xuất khi gộp tin (101:67–82), khoá cứng sẽ làm vỡ lượt nạp.
- Hàm `approve_enrichment_batch(mã, người)` và `withdraw_enrichment_batch(mã, người, lý do)`.

Bảng vận hành nội bộ, không phải field tin hay căn, nên không vào `mappings.yaml` (ADR-0011).

Ai đóng thẻ: thẻ có dòng trong mẫu ghi mã người duyệt; thẻ chỉ có dòng ngoài mẫu ghi `lo:<mã lô>`. Vị từ «thẻ do người quyết» của NB9 (hai bản chép ở
`review-dau-trang.ts` và `scripts/bao-cao-ngay.mjs`) thêm `lo:%` vào danh sách loại, nên lô 186 dòng không thành 186 lượt người bấm.

Sổ nấc: một danh sách riêng cho Hàng duyệt trong `app/src/lib/autonomy-levels.ts`, không thêm vào `LEVEL_2_CELLS` vì danh sách ấy đang mở quyền nộp nhãn của NB2.
Mỗi dòng là một chữ ký; dòng số WC trỏ tới tệp số đo ở mục 8.

## 5. Đường chạy

NB1 ghi thêm băm chữ bài vào từng dòng kết quả (khoá hiện có gộp cả tập ô của thẻ nên không dùng được để biết bài đổi chữ). Tệp chấm bóng → lệnh nạp vào `enrichment_shadow_reads` → máy chủ tính lô lúc mở màn → `POST …/ops/review/batches` (mở lô, rút mẫu) →
`GET …/batches` (danh sách lô, ngoài lô) · `GET …/batches/:id` (trang dòng) · `GET …/batches/:id/rows/:n/post` (bài gốc) → `PUT …/batches/:id/pages/:n` (lưu dấu Sai và trang đã soát) → `POST …/batches/:id/close` (máy chủ tự đếm) → `POST …/batches/:id/approve` hay tự `returned` → `POST …/batches/:id/withdraw`.
Mọi đường, kể cả ba đường đọc, đòi quyền `review.decide`, như route quyết từng thẻ.

Thẻ cài lỗi: 9% cỡ mẫu, làm tròn, ít nhất một thẻ; mẫu 75 thêm 7 dòng, tức 8,5% của 82. Sinh bằng luật: lấy đề xuất khớp ngoài mẫu, đổi số đi một, giữ nguyên câu trích, đổi cùng số ấy trong câu căn cứ (không đổi được gọn thì chọn đề xuất khác). Đây là loại «suy luận sai
từ trích đúng». Ngưỡng ghép cả số dòng sai lẫn số thẻ cài bắt được, để độ đúng tối thiểu (khoảng tin cậy
95%, lấy số sai chia tỉ lệ bắt) luôn từ 90%:

| Dòng sai trên 75 | Bắt 5/7 | Bắt 6/7 | Bắt 7/7 |
|---|---|---|---|
| 0 | 95,1% | 95,1% | 95,1% |
| 1 | 92,0% | 92,5% | 92,8% |
| 2 | 89,3%, soát lại | 90,1% | 90,8% |
| 3 | trả lô | trả lô | trả lô (88,9%) |

Bảy thẻ cài là ít: người chỉ bắt được một nửa số lỗi vẫn đạt 5/7 ở khoảng 23% số lần. Vì vậy mỗi lô đều cài lại, và số bắt được cộng dồn qua các lô cho NB7, NB3.
Soát lại dùng mẫu mới, rút từ dòng chưa soát: giữ mẫu cũ thì dòng nào mới xuất hiện chính là thẻ cài. Vòng hai xét riêng; dòng đã đánh sai ở vòng một vẫn bị loại. Loại «trích thiếu» đi với NB7. Lô không đủ đề xuất ngoài mẫu thì lấy từ đề xuất đã khớp ngoài lô (số phòng ngủ: 47 dòng trùng giá trị đang có, đọc trước khi NB9 đóng chúng), không cài trên
bản sao của dòng trong mẫu vì câu trích lặp sẽ tự lộ. Lối mở bài chỉ hiện chữ bài và ảnh, không hiện giá trị của thẻ.
Phản hồi của máy chủ khi mở lô không mang dấu nào cho biết dòng nào là thẻ cài.

## 6. NB12

`phanNhom` của `pipeline/lib/dong-the-bo-sung-tin.mjs` thêm một điều kiện: thẻ có `evidence.doi_chieu` khác rỗng thì không thuộc nhóm hai. Câu đếm độc
lập đổi theo. Lượt đóng thật của NB9 (đã ký 27/11, bị rào chờ NB12) chạy sau khi hàng này gộp và sau lượt đọc hai lần (mục 8).

## 7. Phần tách sang NB14

Quyết theo nhóm cho đề xuất lệch giá trị đang có và thẻ đối chiếu là hàng NB14 `quyet-de-xuat-lech-theo-nhom`, làm ngay sau (giám sát phán 30/12). Hai tiêu
chí viết sẵn nằm ở `ghi_chu` của hàng ấy trong `docs/plan/lo-trinh.json`. NB14 dùng lại khung lô, thẻ cài và rút lô ở đây.

<!-- <<<UX-SPEC-TEMPLATE -->
## Đặc tả UX

### 1. Luồng

- Suôn sẻ: Hàng duyệt, hạng mục Bổ sung tin → tab Theo lô → Soát lô → ba trang dòng → Chốt soát → Chấp thuận → lô nằm ở «Lô đã quyết», có nút Rút cả lô
- Biên: không lô nào; lô dưới 75 dòng thì soát hết; thẻ bị người khác quyết trong lúc soát
- Lỗi & quay lại: quá ngưỡng → lô bị trả, không ghi gì; bắt thiếu thẻ cài → soát lại một vòng, mẫu mới; tải lại trang → còn nguyên dấu; mất mạng lúc chốt → giữ dấu đã đánh, nút Thử lại; máy chủ không ở máy thu → thông báo có sẵn

### 2. Kiểm kê màn

| Màn | MỘT việc của màn | Vào từ / ra tới |
|---|---|---|
| Các lô | Chọn lô để soát, thấy phần nào không vào lô và vì sao | Hàng duyệt / Soát lô |
| Soát lô | Tìm dòng không khớp bài | Các lô / Các lô |

### 3. Bảng trạng thái

<!-- <<<UX-STATE-TABLE -->
| Trạng thái | Màn | Hiển thị gì | Người làm gì tiếp |
|---|---|---|---|
| ST-lo-loading | Các lô | Khung chờ đúng bố cục bảng | Chờ |
| ST-lo-empty | Các lô | «Không còn lô nào chờ soát» và bảng Ngoài lô | Sang tab Từng thẻ |
| ST-lo-error | Các lô | «Không tải được các lô» | Thử lại |
| ST-soat-mo | Soát lô | Trang dòng, số đã soát, số đánh sai | Đánh Sai, bấm Soát xong trang này |
| ST-soat-dat | Soát lô | Số dòng sai, số thẻ cài bắt được, các dòng ấy | Chấp thuận hoặc để sau |
| ST-soat-lai | Soát lô | «Chưa đủ để chấp thuận», bắt được mấy trên mấy, không lộ dòng sót | Soát lại mẫu mới |
| ST-khong-nguon | Các lô | Lô không mở được vì thiếu dòng để cài lỗi | Sang tab Từng thẻ |
| ST-soat-tra | Soát lô | «Lô bị trả», số dòng sai, ngưỡng | Về các lô |
| ST-lo-daduyet | Các lô | Số giá trị đã ghi, số bỏ qua kèm lý do, người, giờ | Rút cả lô nếu cần |
<!-- UX-STATE-TABLE>>> -->

### 4. Khuôn IA đã chọn + căn cứ

Khuôn hàng duyệt đang có (cột hạng mục bên trái, bảng bên phải) thêm một tab. Căn cứ: mục 61 đòi «dựng theo bảng này, không thêm nút duyệt hết lên màn
từng thẻ».
<!-- UX-SPEC-TEMPLATE>>> -->

## 8. Áp lên máy thu

Tờ áp: `_acceptance/chap-thuan-lo-bo-sung-tin/ap-may-thu.md`. Thứ tự: migration 195 → một lượt đọc hai lần (thẻ có ô số, kèm các bài người ghi
«không nêu» số WC) → nạp kết quả → NB9 chạy thật → mở lô. NB9 đứng sau vì nó đóng 47 dòng phòng ngủ trùng giá trị, là nguồn thẻ cài của lô phòng ngủ.

Số đo mở lô số WC. Tập bài: đúng 36 bài của lượt soát 24/11, dựng lại bằng chính câu đếm hôm ấy: bài ở ba lát nhãn `s03-theo-nhom`, `hai-khu-ghep-b`,
`hai-khu-ghep-c` có nhãn «không nêu» số WC mà lời nhắc đọc gộp cũ `dg3-s03-v3` từng điền một số. Đếm lại 02/01 trên bản chép 30/12 khớp từng số với hôm ấy (160 nhãn,
112 bài có đọc gộp, 20 bài người có số, 36 bài), cả 36 bài còn chữ. Cả 36 nhãn nằm ở lát `hai-khu-ghep-c`, do trợ lý gắn rồi Mạnh duyệt theo lô, nên sổ xuất xứ ghi `machine`.
Sai là khi hai lần đọc cùng ra một số; đếm này chặt hơn lô thật, vì lô còn đòi số ấy trùng đề xuất. Bài đọc lỗi không tính vào mẫu số và in riêng. Sai
không quá 1 trên 12 (3 trên 36) thì mở; dưới 30 bài đọc đủ thì không kết luận, lô số WC để đóng. Đây là phép lọc thô: 3 trên 36 còn cho tỉ lệ sai thật tới 22%;
chốt chặn thật vẫn là mẫu 75 dòng của từng lô. Bài đo không có thẻ nằm ở tệp riêng của lượt, lệnh nạp không đọc tệp ấy. Kết quả là tệp `app/src/lib/ops/bathrooms-measurement.json` (số bài, số sai, mã lượt, phiên bản lời nhắc), dòng số WC của sổ nấc trỏ tới nó; tệp là `null` hay
tệp không đạt thì máy chủ không mở lô số WC.
