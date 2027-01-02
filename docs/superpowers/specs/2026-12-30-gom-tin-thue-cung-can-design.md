# GT21 gom tin thuê cùng căn — thiết kế

Nối GT19 (`2026-12-26-gia-tot-khong-lap-can-design.md`), vốn chỉ gom tin bán. Hồ sơ: `_acceptance/gom-tin-thue-cung-can/`.
Số trong tài liệu này đếm từ DB máy thu, chỉ đọc, lúc 08:11 (tin, chữ) và 08:17 (mã băm ảnh) ngày 30/12/2026, trên tin S03 mang nhãn giá tốt đang hiện ở `/ops/deals`.

## 1. Vấn đề

| | Tin | Dòng hôm nay | Dòng nhìn giống hệt nhau |
|---|---|---|---|
| Thuê | 1.788 | 1.788 | 384 |
| Bán (GT19 đã gom) | 720 | 544 | 12 |

«Giống hệt» là cùng người rao, cùng chỗ, số phòng ngủ, m², giá và mọi trường màn có: toà, mã căn, tầng, hướng, tầm nhìn, nội thất, phòng tắm.

**Giống hệt trên màn không có nghĩa là cùng một căn.** Trong 1.788 tin thuê chỉ 187 tin có m², 28 có tầng, 8 có mã căn, 368 có nội thất, 0 có số phòng tắm. Màn không có gì để phân biệt, nên hai căn khác nhau
hiện ra như nhau. Trong 641 cặp giống hệt có 547 cặp chữ bài gần như không giống (dưới 0,3) và 163 cặp trái nhau về mã, toà hay khu ngay trong chữ.
Phiên thợ đọc 40 cụm lấy ngẫu nhiên trong phần mà mã và chữ không gom được (lúc đọc chưa xét ảnh):
khoảng 17 cụm rõ ràng là căn khác nhau, ví dụ nhà trống với bếp rèm, 2PN1WC với 2PN+, toà S10 với S2.

## 2. Tin thuê khác tin bán ở đâu

1. **Thiếu m²**: 1.601 trên 1.788 tin. Luật GT19 đòi m² ở cả hai bên nên chỉ gom được 7 dòng.
2. **Chữ ngắn**: bài thuê thường 5–15 từ (số phòng, tên toà, giá). Hai người viết giống nhau chưa chắc cùng căn, một người viết khác đi chưa chắc khác căn.
3. **Mã toà viết liền**: «S1003» là toà S10.03, không phải mã căn; 14 trên 2.594 tin thuê có nhãn. GT19 coi dạng này là mã căn đầy đủ, dùng nguyên cho tin thuê thì gộp nhầm cả toà.
4. **Mã tin môi giới**: dạng ba chữ và năm số, 127 lượt ở 2.594 tin thuê có nhãn. 41 mã có từ hai tin: 0 mã lệch số phòng, 2 mã lệch giá quá 5%. Dùng làm bằng chứng được.
5. **Giá tháng**: giữ biên 5% của GT19. Ở mức 6 triệu, 5% là 300 nghìn.
6. **Ảnh**: 731 trên 1.788 tin thuê có ảnh đã tải. Hai tin có cùng một tệp ảnh (cùng mã băm) là bằng chứng mạnh, và chưa ai dùng.

### Ảnh có đáng tin không

137 cặp tin thuê trên màn chung ít nhất một tệp ảnh:

| Cặp chung ảnh | Cùng người | Khác người |
|---|---|---|
| Khớp dự án, số phòng, giá, m², không trái dấu nào | 58 | 65 |
| Giá lệch quá 5% | 7 | 3 |
| Trái mã, toà hay phân khu | 3 | 0 |
| Khác số phòng (và lệch giá) | 1 | 0 |

Bốn cặp trái mã, toà, khu hay số phòng đều bị dấu loại chặn. 2,9% (4/137) là mức sai **tối thiểu** của riêng dấu ảnh: phần lớn tin không có tầng hay mã căn nên chỗ trái không lộ ra. Tính cả lệch giá là 10,2%.
Ví dụ một ảnh trống dùng cho cả S3.01 và S3.05. Vì vậy người đọc ở AC-4 phải mở ảnh, không chỉ đọc chữ.

Ảnh cũng cho thấy **mô tả nhà không đủ làm bằng chứng**: 72 cặp giống hệt có mô tả nhà khớp (nội thất, loại căn, WC, toà, khu) và cả hai đều có ảnh, chỉ 40 cặp chung ảnh.

## 3. Luật đề nghị

Khung GT19 giữ nguyên: chung dự án (chưa có thì chung phường), loại nhà, số phòng ngủ không khác, giá lệch tới 5%, bảy dấu loại, tin chỉ vào nhóm khi hợp với mọi tin trong nhóm. Đổi ở ba chỗ:

- **Dấu nhận mới, cho cả bán và thuê: chung ảnh.** Hai tin có cùng mã băm của một tệp ảnh. Ảnh nằm ở hơn sáu tin, hoặc ở hai tin khác số phòng ngủ, không làm bằng chứng (ảnh quảng cáo, ảnh mẫu).
  Số tin mang ảnh đếm trên **mọi tin S03**, bán và thuê, có nhãn hay không; số phòng trống không tính là khác. Đo 30/12 mới đếm trong tin có nhãn; số trên mọi tin đo lại ở bước dựng, trước khi chấm.
- **Tin thiếu m²:**
  - cả hai cùng thiếu: nhận khi chung mã căn, chung mã tin môi giới, chung ảnh, hoặc cùng người rao mà mọi trường hiện ra giống hệt và chữ giống từ 0,8. Hai tin đều có ảnh mà không chung tấm nào thì chữ giống không đủ (đo 30/12: 0 cặp);
  - một bên thiếu: chỉ nhận khi chung ảnh;
  - chữ giống mà khác người: không gom.
- **Tin bán, cùng người, mọi trường giống hệt, chung mã trục có tên toà** («C3L2.xx05»): nhận dù chữ viết khác nhau. «XX05» đứng một mình không nhận.

Ở tin thuê:

- Mã toà viết liền quy về dạng có chấm trước khi so: S503 là S5.03, S1003 là S10.03, BS1003 là BS10.03. Hôm nay S503 và S5.03 bị coi là trái nhau.
- Mã tin môi giới tách khỏi mã toà, mã căn: chung mã môi giới là dấu nhận, nhưng khác toà hay khác căn vẫn là trái. Hôm nay một mã khớp là đủ hết trái.

Bán và thuê không bao giờ chung nhóm. Hai luật này không đổi con số nào ở mục 4.

### Sửa 02/01/2027, sau đọc tay vòng 1 (Mạnh cho phép cả ba)

- **Tin thuê bỏ dấu chữ giống**, chỉ còn mã và ảnh. 16 nhóm chỉ dựa vào chữ có 8 và 7 nhóm sai theo hai người đọc, phần lớn là bài gom nhiều căn; nhóm ảnh 0/90, nhóm mã 0/6.
- **Tin bán bỏ dấu chung ảnh.** 9 nhóm bán mới chỉ dựa vào ảnh có 4 nhóm sai: ảnh chung là mặt bằng hay tờ quảng cáo.
- **So mọi bản chữ của mỗi tin**, không dừng ở bốn bản đầu: bài đăng lại lần thứ năm trở đi bị bỏ qua, để sót một dòng bán lặp.

Số ở mục 4 đo theo luật trước lần sửa này.

## 4. So các mức

Đếm trên 1.788 tin thuê.

| Mức | Dòng | Còn giống hệt | Nhận xét |
|---|---|---|---|
| Hôm nay | 1.788 | 384 | |
| Luật GT19 y nguyên | 1.781 | 380 | m² chặn gần hết |
| Mã, và chữ của cùng người | 1.735 | 346 | |
| **Đề nghị: thêm chung ảnh** | **1.679** | **323** | mỗi nhóm có một bằng chứng gọi tên được |
| Thêm mô tả nhà khớp, có nêu toà | 1.648 | 292 | chưa có cách chứng minh; một người có nhiều căn cùng kiểu |
| Gom mọi dòng giống hệt cùng người | 1.446 | 64 | gộp nhầm nhiều căn, xem mục 1 |

Tin bán: 544 còn 527 dòng, giống hệt 12 còn 5.

**12 dòng bán còn lặp vì sao:** cùng người viết lại bài bằng khuôn khác nên chữ giống dưới 0,8, mà mã căn bị che tầng («xx05») nên GT19 không coi là mã đầy đủ. Bảy dòng gom được nhờ mã trục và ảnh.
Năm dòng còn lại không đủ bằng chứng: một cặp ghi hai mã khác nhau (một mã ghi đủ tầng, một mã che tầng), bốn cặp không có mã.

## 5. Thước để đóng MS4

Đề nghị dùng **dòng lặp có bằng chứng**: hai dòng có một dấu nhận **và không có lý do để tách** (bốn lý do ở AC-3). Thuê 109 về 0, bán 17 về 0, đếm bằng phép đếm viết riêng.
Còn lại các cặp cố ý giữ hai dòng, in riêng kèm lý do. Thuê 15 cặp: 10 lệch giá quá 5%, 3 trái toà hay khu, 1 khác số phòng, 1 bị chặn vì trái với tin khác trong nhóm.
Bán 23 cặp: 14 lệch giá, 5 bị chặn vì nhóm, 4 trái mã, hướng hay số phòng.
«Dòng nhìn giống hệt» không về 0 được bằng cách gom: 323 dòng thuê còn lại là căn khác nhau, hoặc không có gì để biết. Trong 560 cặp ấy, 159 cặp cả hai có ảnh mà khác ảnh, 153 cặp trái mã, toà, khu hay hướng trong chữ.

Cách làm các dòng ấy thôi trông như lặp là hiện chỗ khác nhau. Nếu dòng hiện thêm nội thất, loại căn, số WC và toà đọc từ chữ bài, số giống hệt còn khoảng 116 (chỉ thêm nội thất: 208). Đây là hàng GT23, giám sát cấp mã 30/12, chưa mở, vì phải thêm trường vào bước đọc tin.

## 6. Bảng phủ ca (cặp tin thuê giống hệt cùng người, 641 cặp)

| Chữ giống | Không trái dấu nào | Trái mã, toà hay khu |
|---|---|---|
| từ 0,8 | 32 → gom | 1 → tách |
| 0,5 tới 0,8 | 24 → chỉ khi chung mã hay ảnh | 9 → tách |
| 0,3 tới 0,5 | 22 → chỉ khi chung mã hay ảnh | 6 → tách |
| dưới 0,3 | 400 → chỉ khi chung mã hay ảnh | 147 → tách |

| m² | Tin thuê | Xử lý |
|---|---|---|
| có | 187 | như GT19 |
| thiếu | 1.601 | mục 3 |

Một bài chỉ thuộc một tin (0 trên 22.699 bài thuộc từ hai tin), nên hai tin không thể chung ảnh vì chung bài.

**Ai đọc đầu ra này phía sau:** danh sách, số trên tab, số cạnh ô lọc, cây vị trí, trang theo toà và mục «Tin cùng căn» của `/ops/deals` đều đã đọc cột nhóm cho mọi loại tin; lượt đẩy cloud mang cột ấy đi nguyên.
Cổng Invest, thước giá, bậc dữ liệu không đọc cột này.

GT22 «tin S03 ngừng rao sau 21 ngày» cùng sửa `pipeline/xep-hang-gia.mjs` và ghép sau hàng này. Mọi số ở đây đo khi chưa áp luật ngừng rao.

## 7. Chỗ sửa

- `pipeline/lib/nhom-cung-can.mjs`: dấu ảnh, luật thiếu m², mã trục, mã toà viết liền.
- `pipeline/lib/doc-tin-cung-can.mjs`: đọc cả tin thuê, thêm người rao, mã băm ảnh, các trường hiện ra.
- `pipeline/xep-hang-gia.mjs`: gom bán và gom thuê ở hai điểm lưu riêng, một bên hỏng thì bên kia vẫn ghi; dòng nhật ký ghi riêng bán và thuê. Thiếu cột ảnh thì chỉ bỏ dấu ảnh.
- `app/src/components/ops/deal-cung-can.tsx`: câu «Máy gom theo mã hoặc chữ bài giống nhau» thêm «ảnh».
- `CONTEXT.md` mục «Tin cùng căn».
- Phép đo của GT19: `probes/viec.mjs` (đòi mọi nhóm là tin bán), `probes/kiem-nhom.mjs` (coi thiếu m² là trái), `app/tests/deals-tin-cung-can.test.tsx` (ghim câu chữ cũ). Hai probe thu về tin bán, ca test nhận câu mới; ngưỡng đã ký không đổi.

Không migration, không đổi cột, không sửa `transform-zalo.mjs`, `sync-cloud.mjs`, `dvhc.mjs`.

## 8. Áp và lùi

Cột nhóm đã có trên máy thu và cloud. Lượt nạp S03 kế tiếp sau khi `main` ở máy thu có mã mới sẽ tự ghi lại cột, nên **gộp chính là áp**. Cột này máy tính lại mỗi lượt, không phải dữ liệu gốc.
Lùi: hoàn lại commit gộp; lượt nạp kế ghi lại theo luật cũ, diễn tập trên bản chép ở AC-7. Trước khi kéo `main` về máy thu: sao lưu `offer_price_rank`. Sau lượt nạp đầu: đếm tin và dòng trên DB máy thu, chép DB sang M5 rồi chạy phép đếm của AC-3 ở đó, đặt cạnh số chạy thử.
