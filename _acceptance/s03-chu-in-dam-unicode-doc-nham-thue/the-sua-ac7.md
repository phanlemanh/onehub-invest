# Thẻ sửa lời AC-7 — PL46 (chờ Mạnh)

**Đây là sửa tiêu chí SAU KHI đã thấy số đo.** Hợp đồng, evals và ngưỡng trong mã chưa đổi; chờ anh chọn.

Chạy thử E7 ngày 30/11 08:13–08:19Z, mã ở 67d51d59b, trên một bản chép DB máy thu, kết thúc exit 1. Mọi ngưỡng khác đều đạt:

| Chỉ số | Kết quả |
|---|---|
| Tin S03 | +84 (khoảng nhận 40–140) |
| Tin thuê có bài bán chữ kiểu | 7 → 0 |
| ORIGAMI | 1 → 0 |
| Tin rò | 66 → 65 |
| «Giá tốt» rò | 7 → 7 |
| `offer_id` của bài thường đổi | 1 (trần là 5) |

Có hai chỗ đỏ, và cả hai đều chạm vào lời của AC-7.

## Câu hỏi 1. Khoảng số bài chữ kiểu là Yêu cầu

- **Lời AC-7 ghi 250–330.** Khoảng này đặt ở S1 (29/11) theo ước 307 bài, đo trên main ab58833a6 với 1.565 bài có chữ kiểu.
- **Số đo thật là 347.** Số này đếm từ đầu ra của transform (`bai_yeu_cau`). Đọc lại cùng tập bài bằng parser NFKC cũng ra đúng 347, nên hai đường đếm độc lập khớp nhau.
- **Ngưỡng trong mã đang là 283–373.** Nó được đặt ở commit 1621f5dd8, lúc 30/11 00:54Z (dòng sổ `d-20261130T005413Z-16`). Commit này đến **SAU** lần đầu thấy số 347: số 347 đo ngay trước đó, cũng sáng 30/11, trên luật PL43 + PL44. Cách đặt là lấy 347 làm tâm rồi giữ tỉ lệ cũ 0,814–1,075. Căn cứ được ghi là mục Phụ thuộc của hợp đồng («ngưỡng AC-7 lấy luật ấy làm gốc»). Dù vậy, về thực chất đây là **vẽ đích sau khi bắn**, và lời hợp đồng chưa từng được sửa theo.
- Số tăng so với ước vì hai lẽ. Dữ liệu có thêm 44 bài chữ kiểu (1.565 → 1.609). Luật PL43 nhận thêm câu tìm, và trên luật cũ con số đã là 323.

## Câu hỏi 2. Ô G (bài đang nằm trong tin mà đọc NFKC thì là câu tìm)

- **S1 đếm được 3 bài**, đo trên main ab58833a6, trước PL43 và PL44. Lần đo lại 30/11 không tách riêng ô G.
- **Trên DB máy thu hôm nay, ô G có 0 bài.** Em tra chỉ đọc ngày 30/11: có 353 bài chữ kiểu đọc NFKC là câu tìm. Không bài nào nằm trong bất kỳ dòng `sale_offer_records` nào của S03, kể cả tin đã nghỉ. Lượt «trước» của thước cũng ra 0.
- **Nguyên nhân là dữ liệu và luật trên main trôi, không phải mã vòng 2.** Hai PR đã gộp vào main trước S3 của PL46: PL43 (#610, 30/11 04:09 +07) và PL44 (#614, 07:14 +07, «câu tìm về Yêu cầu»). Chúng đã đưa câu tìm ra khỏi tin. Vòng 2 không đổi cách xếp ô G, chỉ thêm rào `o_g_tong ≥ 1`. Rào đó làm lộ ra rằng ở vòng 1, rào `oGTran = 0` đã «đạt» trên một tập rỗng.
- **Giới hạn của lần tra:** em không lấy lại được mã của 3 bài thuộc S1, vì probe S1 cũ không lưu mã bài.

## Anh chọn một

**Đề bài:** khoảng Yêu cầu của AC-7 nên đo thế nào?

- **(A)** Đổi lời AC-7 thành khoảng 283–373 cho khớp với mã.
- **(B)** Bỏ khoảng tuyệt đối. Thay bằng phép đối chiếu: hai đường đếm độc lập (transform và parser NFKC) phải bằng nhau trong ±2%, và cả hai phải > 250.
- **(C)** Không sửa gì. Coi E7 là trượt và điều tra thêm.

**GS khuyên (B).** Lý do: khoảng 283–373 được đặt sau khi đã thấy số 347.

**Kèm theo phần ô G** (đi cùng A hoặc B). Thay vế «ba bài của ô G không còn trong tin nào» bằng lời sau: «mọi bài ô G tại lúc đo (kể cả 0) không còn trong tin nào; ô G rỗng thì ghi số và căn cứ». Rào `oGTongTu` sẽ đổi theo cho khớp: ô G rỗng thì in số và căn cứ, không thoát 1.

Trả lời mẫu:

```text
AC-7: B; ô G: theo đề nghị
```
