# HT95 che tên nguồn trong chữ bài: thiết kế

## Việc

Luật 6 của kho: ngoài `/ops/sources`, tên nguồn thật chỉ hiện bằng mã `S0x`, ở cả cloud lẫn máy thu. Bốn trang Ops còn in nguyên chữ do người
đăng viết, nên bài, nhóm hay địa chỉ nào có tên nguồn thì người mở trang đọc thấy. HT94 đã bịt kênh gỡ lỗi của bản phát triển và chuyển phần chữ
hiện trên màn sang hàng này.

## Bảng phủ ca

Trang × loại chữ. Cột cuối là nơi đọc đầu ra phía sau, tức chỗ có thể hỏng khi chữ đổi.

| Trang | Chữ | Hôm nay ở máy thu | Trên cloud | Ai đọc phía sau |
|---|---|---|---|---|
| Dòng chảy dữ liệu | bài gốc trong hồ sơ tin | nguyên văn, cắt 600 ký tự | không có bài | chỉ hiện |
| Dòng chảy dữ liệu | tên nhóm trong hồ sơ tin | nguyên văn | không có | chỉ hiện |
| Dòng chảy dữ liệu | tên nhóm ở bảng «Theo nhóm thu» | nguyên văn | bản tin bị chặn gửi khi có tên nguồn | chỉ hiện |
| Gắn nhãn, lượt một | chữ bài, tên nhóm | nguyên văn | trang không đọc nhãn | người gắn chép vào ô |
| Gắn nhãn, lượt một | nháp máy | nguyên văn | như trên | điền sẵn vào ô rồi lưu |
| Gắn nhãn, lượt một | tên người đăng | đã che | như trên | chỉ hiện |
| Gắn nhãn, chọn nhóm và bảng trường hợp | tên nhóm | nguyên văn | như trên | chỉ hiện, khoá là mã nhóm |
| Gắn nhãn, lượt hai | chữ bài, tên nhóm, thẻ nhóm, giá trị máy đọc, nhãn đã lưu, ghi chép | nguyên văn | như trên | bảng so hai cột trên màn |
| Căn giá tốt | chữ bài, tên nhóm, tên người bán | đã che | đã che lúc đẩy | chỉ hiện |
| Căn giá tốt | toà, tầng, căn, số nhà, đường, khu vực | nguyên văn | đã che lúc đẩy (HT26) | căn cùng tiêu chí, câu «Chỉ biết phường» |
| Thu thập | tên nhóm ở bảng nhóm S03 | nguyên văn | theo bản tin, xem mục «Ngoài phạm vi» | khoá ghép nhật ký cổng và danh bạ tài khoản |

Trạng thái sổ tên nguồn: có tên (che) · sổ rỗng hoặc vắng bảng · câu đọc lỗi. Nơi chạy: máy thu · cloud. Vai: dưới Vận hành không nhận chữ bài từ trước,
vòng này không đổi quyền nào.

## Số đo trước vòng

Đếm trên bản chép DB máy thu ở M5, dữ liệu tới 17:14 ngày 25/12 giờ VN, sổ tên 42 mục. Lệnh `probes/dem-ban-chep.mjs`, chỉ đọc, chỉ in số.

| Chữ | Giá trị | Có chỗ khớp tên nguồn |
|---|---|---|
| bài S03 | 566.659 | 18.461 |
| bài S03 có tên nằm vắt qua ký tự 600 | | 6 |
| bài trong các lát gắn nhãn | 2.171 | 62 |
| ô nháp máy đang hiện | 6.383 | 0 |
| nhãn đã lưu | 5.253 | 0 |
| thẻ nhóm | 19 | 0 |
| tên nhóm S03 (phần gói gửi cloud đọc từ DB) | 92 | 0 |
| tên nhóm ở bảng «Theo nhóm thu» | 71 | 0 |
| toà · tầng · đường · khu vực của tin rao | 17.100 · 10.318 · 225.923 · 233.014 | 0 · 0 · 0 · 0 |
| mã căn của tin rao | 8.317 | 0 |
| số nhà của tin rao | 48.463 | 391 |

Phân loại chỗ khớp (`--oan`):

- **62 bài gắn nhãn:** 28 bài có tên trong đường link; 44 bài có chỗ khớp đứng riêng một từ; 55 bài chỉ khớp ở từ dài tới 4 ký tự.
- **391 ô số nhà:** cùng một từ ngắn, 390 ô có kèm chữ số, tức một mẩu địa chỉ. Đọc theo hình dạng thì đây không phải tên nguồn.

Vậy trong 44 bài kia có bài bị đổi oan một từ ngắn. Bao nhiêu bài thì phép đếm không phân biệt được, vì phải đọc từng bài.

Lệnh `do-ten-nguon-cloud.mjs --chi-may-thu` (0 lời gọi cloud): 4.003 ô ở máy thu mang tên nguồn trước bước che của đường đẩy, không ô nào ở `sale_offers`.

Chữ bài là chỗ đang lộ. Tên nhóm và địa chỉ hôm nay không có ca nào; che ở đó là để ca đầu tiên không lộ. Tên nhóm chỉ xuất hiện trong nhật ký cổng của
máy thu thì bản chép không có, nên chưa đếm.

## Cách làm

Dùng lại bộ che `maskSourceNames` đang chạy ở Căn giá tốt. Che ở máy chủ, trước khi dữ liệu xuống trình duyệt. Không thêm bộ che mới, không đổi câu SQL ghi.

1. **Dòng chảy dữ liệu.** Che ở `data-flow-content.tsx`, chỗ đang xoá bài gốc theo vai: chữ bài, tên nhóm, tên ở bảng nhóm. Che trong `getDataFlow` thì phải thêm
   câu đọc vào danh sách câu cho phép của bản cloud. Câu đọc lấy 800 ký tự thay 600; che xong mới cắt còn 600, vì cắt trước thì một tên nằm vắt
   qua mốc 600 chỉ còn nửa đầu và bộ che không nhận ra. Cắt đếm theo ký tự như Postgres, không theo đơn vị mã của JavaScript, để bài có biểu tượng cảm xúc
   vẫn hiện đúng đoạn như trước. Bảng «Theo nhóm thu» đang lấy tên nhóm làm khoá dòng ở `quality-rows.ts`; dòng trùng tên thêm số thứ tự vào
   khoá, vì hai nhóm có thể che ra cùng một tên.
2. **Gắn nhãn (theo khuyến nghị, chờ Mạnh chọn).** Che ở ba hàm trả dữ liệu ra màn và API: `tinKe`, `nhomCuaLat` ở `labels-queries.ts`, `doiChieu` cùng `bangTruongHop` ở
   `labels-luot-hai.ts`. Hàm `baiDeGhi` vẫn đọc chữ gốc để kiểm và lưu. Ô nháp máy có tên nguồn thì bỏ khỏi nháp, để ô trống cho người điền:
   nếu điền sẵn chữ đã che thì bấm Lưu sẽ ghi mã `S0x` vào nhãn. Ở lượt hai, che cả nhãn đã lưu lẫn giá trị máy đọc, để hai cột vẫn so khớp như cũ;
   hai cách viết khác nhau của cùng một nguồn sẽ thành khớp, chấp nhận vì hôm nay không nhãn hay nháp nào mang tên nguồn.
3. **Căn giá tốt.** Thêm bốn trường toà, tầng, đường, khu vực vào `hoanTat` ở `deals.ts`, cửa chung của danh sách, thẻ căn, căn cùng tiêu chí. Không che số nhà
   và mã căn: 391 ô số nhà khớp đều là chữ địa chỉ, che là làm hỏng số nhà thật.
4. **Thu thập.** Che tên nhóm ở cuối `getZaloGroups`, sau khi ghép xong nhật ký cổng và tài khoản, vì tên gốc là khoá ghép.
   Tệp `collections-queries.ts` đang thuộc HT102 phễu S03 (`pheu-s03-bo-dong-nhip-do`), nên phần này viết sau khi hàng ấy vào main.

**Không có sổ tên thì không hiện chữ gốc.** Ở Dòng chảy dữ liệu và Gắn nhãn: sổ rỗng, vắng bảng hay đọc lỗi thì trang hiện khối lỗi có nút Thử lại
đang có sẵn. Để trống lặng lẽ thì người gắn nhãn tưởng bài không có chữ và lưu nhãn sai. Ở Dòng chảy dữ liệu còn một lối nhẹ hơn là
chỉ báo lỗi ở ô chữ; chọn khối lỗi cả trang vì sổ tên hỏng là sự cố phải thấy ngay, và trang ấy đã có sẵn khối lỗi. Căn giá tốt giữ nếp đang có: thiếu sổ thì ô trống, lỗi khác hiện khối lỗi.
Thu thập: thiếu sổ thì tên nhóm để trống, các số vẫn hiện.

**Cloud không đổi.** Cloud không có sổ tên, nên gọi bộ che ở đó sẽ xoá sạch chữ. Bốn chỗ chỉ che khi chạy ở máy thu.

**Tốc độ.** Đo bằng dữ liệu giả, 42 tên: 450 bài 1.500 ký tự mất 33 ms; 1.000 căn, sáu ô mỗi căn (nay còn bốn), mất 17 ms.

## Câu cho Mạnh: trang Gắn nhãn

| | Che (khuyến nghị) | Giữ nguyên |
|---|---|---|
| Luật 6 | đúng luật đang có | phải sửa luật 6, thêm một ngoại lệ |
| Người gắn thấy | mã `S0x` ở chỗ khớp tên nguồn, chữ khác nguyên vẹn | đúng bài gốc |
| Bao nhiêu bài | 62 trong 2.171 bài đã đưa vào gắn nhãn | 0 |
| Nhãn | 24 ô nhãn không ô nào hỏi tên nguồn | như cũ |
| Cái giá | có tên nguồn trùng một từ ngắn hay gặp trong địa chỉ, nên tối đa 44 bài có thể mất một từ thật; trong 5.253 nhãn đã lưu không nhãn nào chứa từ ấy; ô nháp có tên nguồn để trống (hôm nay 0 trong 6.383 ô); chép mã `S0x` vào nhãn với căn cứ «Chữ bài» thì trang báo lỗi, căn cứ khác thì vẫn lưu được | tên nguồn vẫn hiện trên một trang Ops |

Model đọc tin vẫn nhận bài nguyên văn theo luật 06/11, nên người gắn và model lệch nhau đúng ở chỗ có tên nguồn.

## Cách không chọn

- **Che lúc nạp vào `stg_*`.** Mất chữ gốc, model đọc tin và phép kiểm nhãn đều cần nó.
- **Che ở trình duyệt.** Tên vẫn xuống máy người xem.
- **Bỏ hẳn chữ bài khỏi hai trang.** Mất việc chính của trang.

## Đo bản chữ trên cloud (mới thiết kế, chưa chạy)

Bảng bài gốc `stg_*` không được đẩy lên cloud. Chữ địa chỉ của `sale_offers` có lên, qua bộ che HT26. Lệnh `scripts/do-ten-nguon-cloud.mjs` đang có đếm đúng việc
này: chỉ SELECT, đọc theo trang, soát ở máy, in số đếm theo cột. Cách chạy: trước hết `--chi-may-thu` trên bản chép ở M5, không gọi cloud; sau đó, khi giám sát xếp giờ, chạy một lượt
trên cloud ngoài khung đẩy dữ liệu. Kết quả cần ghi: số ô còn tên theo từng cột, chỉ số đếm. Khác 0 thì mở hàng riêng, vòng này không ghi gì lên cloud.

## Ngoài phạm vi, đã thấy khi đọc mã

Cả hai chuyển hàng HT104 che tên nguồn ở nốt trang Ops, giám sát cấp mã 25/12:

- **Hàng duyệt** và **Thẻ địa chỉ nhóm** cũng in nguyên chữ bài, tên nhóm.
- **Tên nhóm S03 trong bản tin gửi cloud** được miễn soát tên nguồn. Đếm hôm nay: 0 trong 92 tên đọc từ DB.

## Đặc tả UX

Không màn mới, không đổi bố cục, không thêm thành phần hay câu chữ. Chỉ đổi đúng chỗ tên nguồn thành mã `S0x`, và khối lỗi đang có hiện thêm ở ca thiếu sổ tên.
Kế hoạch dùng lại: `_acceptance/che-ten-nguon-trong-chu-bai/reuse-plan.md`.
